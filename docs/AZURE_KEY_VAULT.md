# Azure Key Vault Integration & Secrets Management

This document explains how to integrate Azure Key Vault for secure secrets management in the User Onboarding Approval System.

## 🔐 Overview

Azure Key Vault provides centralized, secure storage for:
- Database connection strings
- JWT secrets
- API keys
- Certificates
- Other sensitive configuration data

## 🚀 Setup Guide

### 1. Create Azure Key Vault

```bash
# Login to Azure
az login

# Create resource group
az group create --name user-onboarding-rg --location eastus

# Create Key Vault
az keyvault create \
  --name user-onboarding-kv \
  --resource-group user-onboarding-rg \
  --location eastus \
  --sku standard
```

### 2. Store Secrets in Key Vault

```bash
# Store database secrets
az keyvault secret set --vault-name user-onboarding-kv --name "db-server" --value "your-server.database.windows.net"
az keyvault secret set --vault-name user-onboarding-kv --name "db-username" --value "your-username"
az keyvault secret set --vault-name user-onboarding-kv --name "db-password" --value "your-secure-password"

# Store JWT secrets (generate secure random strings)
az keyvault secret set --vault-name user-onboarding-kv --name "jwt-secret" --value "$(openssl rand -hex 32)"
az keyvault secret set --vault-name user-onboarding-kv --name "jwt-refresh-secret" --value "$(openssl rand -hex 32)"

# Store Azure Service Bus connection string
az keyvault secret set --vault-name user-onboarding-kv --name "service-bus-connection" --value "your-service-bus-connection-string"

# Store SMTP configuration
az keyvault secret set --vault-name user-onboarding-kv --name "smtp-user" --value "your-email@gmail.com"
az keyvault secret set --vault-name user-onboarding-kv --name "smtp-password" --value "your-app-password"
```

### 3. Create Service Principal (for App Authentication)

```bash
# Create service principal
az ad sp create-for-rbac --name user-onboarding-sp --role contributor --scopes /subscriptions/{subscription-id}/resourceGroups/user-onboarding-rg

# Note the output:
# {
#   "appId": "your-client-id",
#   "displayName": "user-onboarding-sp",
#   "password": "your-client-secret",
#   "tenant": "your-tenant-id"
# }
```

### 4. Grant Key Vault Access

```bash
# Grant access to service principal
az keyvault set-policy \
  --name user-onboarding-kv \
  --spn "your-client-id" \
  --secret-permissions get list
```

## 💻 Code Integration

### Installation

```javascript
// Install Azure Key Vault SDK
npm install @azure/keyvault-secrets @azure/identity
```

### Key Vault Service Implementation

```javascript
// services/keyVaultService.js
const { SecretClient } = require('@azure/keyvault-secrets');
const { DefaultAzureCredential, ClientSecretCredential } = require('@azure/identity');

class KeyVaultService {
  constructor() {
    this.vaultUrl = process.env.AZURE_KEY_VAULT_URL;
    this.credential = this.getCredential();
    this.client = new SecretClient(this.vaultUrl, this.credential);
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  getCredential() {
    if (process.env.USE_MANAGED_IDENTITY === 'true') {
      // Use Managed Identity in production
      return new DefaultAzureCredential();
    } else {
      // Use Service Principal for local/CI/CD
      return new ClientSecretCredential(
        process.env.AZURE_TENANT_ID,
        process.env.AZURE_CLIENT_ID,
        process.env.AZURE_CLIENT_SECRET
      );
    }
  }

  async getSecret(secretName) {
    try {
      // Check cache first
      const cacheKey = secretName;
      const cached = this.cache.get(cacheKey);
      
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.value;
      }

      // Fetch from Key Vault
      const secret = await this.client.getSecret(secretName);
      
      // Cache the result
      this.cache.set(cacheKey, {
        value: secret.value,
        timestamp: Date.now()
      });

      return secret.value;
    } catch (error) {
      console.error(`Error fetching secret ${secretName}:`, error.message);
      
      // Fallback to environment variable
      const fallbackValue = process.env[secretName.toUpperCase().replace(/-/g, '_')];
      if (fallbackValue) {
        console.warn(`Using fallback environment variable for ${secretName}`);
        return fallbackValue;
      }
      
      throw error;
    }
  }

  async getSecrets(secretNames) {
    try {
      const promises = secretNames.map(name => this.getSecret(name));
      const values = await Promise.all(promises);
      
      return secretNames.reduce((acc, name, index) => {
        acc[name] = values[index];
        return acc;
      }, {});
    } catch (error) {
      console.error('Error fetching multiple secrets:', error.message);
      throw error;
    }
  }

  clearCache() {
    this.cache.clear();
  }
}

module.exports = new KeyVaultService();
```

### Configuration Service

```javascript
// config/secrets.js
const keyVaultService = require('../services/keyVaultService');

class SecretsConfig {
  constructor() {
    this.secrets = {};
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      console.log('🔐 Initializing secrets from Azure Key Vault...');
      
      const secretNames = [
        'db-server',
        'db-username', 
        'db-password',
        'jwt-secret',
        'jwt-refresh-secret',
        'service-bus-connection',
        'smtp-user',
        'smtp-password'
      ];

      this.secrets = await keyVaultService.getSecrets(secretNames);
      this.initialized = true;
      
      console.log('✅ Secrets loaded successfully from Key Vault');
    } catch (error) {
      console.error('❌ Failed to load secrets from Key Vault:', error.message);
      console.log('🔄 Falling back to environment variables...');
      
      // Fallback to environment variables
      this.loadFromEnvironment();
      this.initialized = true;
    }
  }

  loadFromEnvironment() {
    this.secrets = {
      'db-server': process.env.DB_SERVER,
      'db-username': process.env.DB_USERNAME,
      'db-password': process.env.DB_PASSWORD,
      'jwt-secret': process.env.JWT_SECRET,
      'jwt-refresh-secret': process.env.JWT_REFRESH_SECRET,
      'service-bus-connection': process.env.AZURE_SERVICE_BUS_CONNECTION_STRING,
      'smtp-user': process.env.SMTP_USER,
      'smtp-password': process.env.SMTP_PASSWORD
    };
  }

  getSecret(name) {
    if (!this.initialized) {
      throw new Error('Secrets not initialized. Call initialize() first.');
    }
    return this.secrets[name];
  }

  getDatabaseConfig() {
    return {
      server: this.getSecret('db-server'),
      database: process.env.DB_DATABASE,
      user: this.getSecret('db-username'),
      password: this.getSecret('db-password'),
      port: parseInt(process.env.DB_PORT) || 1433,
      options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true'
      }
    };
  }

  getJWTConfig() {
    return {
      secret: this.getSecret('jwt-secret'),
      refreshSecret: this.getSecret('jwt-refresh-secret'),
      expiresIn: process.env.JWT_EXPIRES_IN || '15m',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d'
    };
  }
}

module.exports = new SecretsConfig();
```

### Application Integration

```javascript
// app.js - Modified startup
const express = require('express');
const secretsConfig = require('./config/secrets');

async function startServer() {
  try {
    // Initialize secrets before starting server
    await secretsConfig.initialize();
    
    const app = express();
    
    // Use secrets in database configuration
    const dbConfig = secretsConfig.getDatabaseConfig();
    await initializeDatabase(dbConfig);
    
    // Use JWT secrets
    const jwtConfig = secretsConfig.getJWTConfig();
    setupJWTMiddleware(app, jwtConfig);
    
    // Start server
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
```

## 🐳 Docker Integration

### Environment Variables for Key Vault

```dockerfile
# Dockerfile - Add Key Vault environment variables
ENV AZURE_KEY_VAULT_URL=""
ENV AZURE_CLIENT_ID=""
ENV AZURE_CLIENT_SECRET=""
ENV AZURE_TENANT_ID=""
ENV USE_MANAGED_IDENTITY="false"
```

### Docker Compose Configuration

```yaml
# docker-compose.yml
services:
  backend:
    environment:
      # Azure Key Vault configuration
      - AZURE_KEY_VAULT_URL=${AZURE_KEY_VAULT_URL}
      - AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
      - AZURE_CLIENT_SECRET=${AZURE_CLIENT_SECRET}
      - AZURE_TENANT_ID=${AZURE_TENANT_ID}
      - USE_MANAGED_IDENTITY=${USE_MANAGED_IDENTITY:-false}
```

## ☁️ Production Deployment Options

### 1. Azure Container Instances with Managed Identity

```bash
# Create user-assigned managed identity
az identity create --name user-onboarding-identity --resource-group user-onboarding-rg

# Get identity details
IDENTITY_ID=$(az identity show --name user-onboarding-identity --resource-group user-onboarding-rg --query id -o tsv)
CLIENT_ID=$(az identity show --name user-onboarding-identity --resource-group user-onboarding-rg --query clientId -o tsv)

# Grant Key Vault access to managed identity
az keyvault set-policy \
  --name user-onboarding-kv \
  --object-id $(az identity show --name user-onboarding-identity --resource-group user-onboarding-rg --query principalId -o tsv) \
  --secret-permissions get list

# Deploy container with managed identity
az container create \
  --resource-group user-onboarding-rg \
  --name user-onboarding-app \
  --image your-registry/user-onboarding:latest \
  --assign-identity $IDENTITY_ID \
  --environment-variables \
    AZURE_KEY_VAULT_URL=https://user-onboarding-kv.vault.azure.net/ \
    USE_MANAGED_IDENTITY=true
```

### 2. Azure App Service with Managed Identity

```bash
# Create App Service with managed identity
az webapp create \
  --resource-group user-onboarding-rg \
  --plan user-onboarding-plan \
  --name user-onboarding-app \
  --deployment-container-image-name your-registry/user-onboarding:latest \
  --assign-identity [system]

# Get system identity
PRINCIPAL_ID=$(az webapp identity show --name user-onboarding-app --resource-group user-onboarding-rg --query principalId -o tsv)

# Grant Key Vault access
az keyvault set-policy \
  --name user-onboarding-kv \
  --object-id $PRINCIPAL_ID \
  --secret-permissions get list

# Configure app settings
az webapp config appsettings set \
  --name user-onboarding-app \
  --resource-group user-onboarding-rg \
  --settings \
    AZURE_KEY_VAULT_URL=https://user-onboarding-kv.vault.azure.net/ \
    USE_MANAGED_IDENTITY=true
```

## 🔄 Secret Rotation

### Automated Secret Rotation

```javascript
// services/secretRotation.js
const keyVaultService = require('./keyVaultService');
const cron = require('node-cron');

class SecretRotationService {
  constructor() {
    this.rotationSchedule = '0 2 * * 0'; // Every Sunday at 2 AM
  }

  start() {
    console.log('🔄 Starting secret rotation service...');
    
    cron.schedule(this.rotationSchedule, async () => {
      await this.rotateSecrets();
    });
  }

  async rotateSecrets() {
    try {
      console.log('🔄 Starting secret rotation...');
      
      // Clear cache to force refresh
      keyVaultService.clearCache();
      
      // Reload configuration
      const secretsConfig = require('../config/secrets');
      secretsConfig.initialized = false;
      await secretsConfig.initialize();
      
      console.log('✅ Secret rotation completed');
    } catch (error) {
      console.error('❌ Secret rotation failed:', error);
    }
  }
}

module.exports = new SecretRotationService();
```

## 🛡️ Security Best Practices

### 1. Access Control
- Use least privilege principle
- Separate Key Vaults for different environments
- Regular access reviews

### 2. Network Security
- Enable Key Vault firewall
- Use private endpoints in production
- VNet integration for container services

### 3. Monitoring & Auditing
- Enable Key Vault logging
- Monitor access patterns
- Set up alerts for unusual activity

### 4. Backup & Recovery
- Enable soft delete and purge protection
- Regular backup verification
- Document recovery procedures

## 📊 Monitoring Key Vault Usage

```javascript
// monitoring/keyVaultMetrics.js
const { DefaultAzureCredential } = require('@azure/identity');
const { MonitorQueryClient } = require('@azure/monitor-query');

class KeyVaultMonitoring {
  constructor() {
    this.credential = new DefaultAzureCredential();
    this.client = new MonitorQueryClient(this.credential);
  }

  async getKeyVaultMetrics() {
    const resourceId = `/subscriptions/${process.env.AZURE_SUBSCRIPTION_ID}/resourceGroups/user-onboarding-rg/providers/Microsoft.KeyVault/vaults/user-onboarding-kv`;
    
    const metrics = await this.client.queryMetrics(
      resourceId,
      ['ServiceApiHit', 'ServiceApiLatency', 'ServiceApiResult'],
      {
        timespan: { duration: 'PT1H' }, // Last hour
        interval: 'PT5M', // 5-minute intervals
        aggregations: ['Average', 'Count']
      }
    );

    return metrics;
  }
}
```

## 🚨 Troubleshooting

### Common Issues

1. **Authentication Errors**
   ```bash
   # Check service principal permissions
   az keyvault show --name user-onboarding-kv
   az role assignment list --assignee your-client-id
   ```

2. **Network Access Issues**
   ```bash
   # Check firewall rules
   az keyvault network-rule list --name user-onboarding-kv
   ```

3. **Secret Not Found**
   ```bash
   # List all secrets
   az keyvault secret list --vault-name user-onboarding-kv
   ```

### Fallback Strategy

The implementation includes automatic fallback to environment variables if Key Vault is unavailable, ensuring application resilience.

## 📝 Summary

Azure Key Vault integration provides:
- ✅ Centralized secrets management
- ✅ Automatic secret rotation capability  
- ✅ Audit logging and monitoring
- ✅ High availability and security
- ✅ Managed identity support
- ✅ Fallback to environment variables

This ensures your User Onboarding Approval System maintains security best practices while remaining operational even during Key Vault unavailability.