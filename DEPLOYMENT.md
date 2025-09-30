# User Onboarding Approval System - Deployment Guide

This guide covers the complete deployment of the User Onboarding Approval System using Docker.

## 🏗️ Architecture Overview

The system consists of three main services:
- **Backend API**: Node.js/Express server with JWT authentication
- **Frontend**: React application with Nginx server
- **Worker**: Background service for message processing
- **Redis**: Caching and session storage (optional)

## 📋 Prerequisites

1. **Docker & Docker Compose** installed
2. **Azure SQL Database** (or compatible SQL Server)
3. **Azure Service Bus** (optional, for message queuing)
4. **Node.js 18+** (for local development)

## 🚀 Quick Start

### 1. Environment Configuration

Create a `.env` file in the root directory:

```bash
# Database Configuration
DB_SERVER=your-azure-sql-server.database.windows.net
DB_DATABASE=UserOnboardingDB
DB_USERNAME=your-username
DB_PASSWORD=your-password
DB_PORT=1433

# JWT Configuration (generate secure random strings)
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars

# Azure Service Bus (optional)
AZURE_SERVICE_BUS_CONNECTION_STRING=your-service-bus-connection-string
AZURE_SERVICE_BUS_QUEUE_NAME=user-events

# Email Configuration (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourcompany.com

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
LOGIN_RATE_LIMIT_MAX=5
REGISTER_RATE_LIMIT_MAX=3
```

### 2. Database Setup

Run the database initialization script on your Azure SQL Database:

```sql
-- See database/init.sql for complete schema
-- Key tables: Users, AuditLogs
-- Includes indexes for performance
```

### 3. Build and Deploy

```bash
# Build and start all services
docker-compose up --build -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### 4. Access the Application

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **API Health**: http://localhost:3000/health
- **Frontend Health**: http://localhost:3001/health

## 🔧 Service Configuration

### Frontend Configuration

The React frontend is configured via environment variables in `/frontend/.env`:

```bash
# API Configuration
VITE_API_URL=http://localhost:3000
VITE_API_TIMEOUT=10000

# Application Configuration
VITE_APP_NAME=User Onboarding System
VITE_APP_VERSION=1.0.0

# Security Configuration
VITE_ENABLE_HTTPS=false
VITE_JWT_STORAGE_KEY=uo_auth_token
VITE_REFRESH_TOKEN_KEY=uo_refresh_token

# Feature Flags
VITE_ENABLE_REGISTRATION=true
VITE_ENABLE_ADMIN_FEATURES=true
VITE_ENABLE_USER_STATUS=true

# UI Configuration
VITE_ITEMS_PER_PAGE=10
VITE_TOAST_DURATION=5000
```

### Backend Configuration

Key backend environment variables:

```bash
# Server Configuration
NODE_ENV=production
PORT=3000

# CORS Configuration (update for production)
CORS_ORIGIN=http://localhost:3001,https://yourdomain.com

# Security
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
```

## 🔐 Security Considerations

### 1. JWT Secrets
Generate secure random strings for JWT secrets:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Database Security
- Use Azure SQL Database with TLS encryption
- Implement network security groups
- Use managed identity for authentication (recommended)

### 3. CORS Configuration
Update `CORS_ORIGIN` in production to include only trusted domains.

### 4. Rate Limiting
The system includes built-in rate limiting:
- General API: 100 requests per 15 minutes
- Login attempts: 5 per 15 minutes
- Registration: 3 per 15 minutes

## 📊 Monitoring & Health Checks

### Health Check Endpoints

- **Backend**: `GET /health`
- **Frontend**: `GET /health`

### Docker Health Checks

All services include Docker health checks:
```bash
# Check container health
docker ps

# View health check logs
docker inspect --format='{{json .State.Health}}' container_name
```

### Logging

Logs are mounted to `./logs` directory:
- Application logs
- Error logs
- Access logs (nginx)

## 🚀 Production Deployment

### 1. Environment-Specific Configurations

Create separate `.env` files for different environments:
- `.env.development`
- `.env.staging`
- `.env.production`

### 2. SSL/TLS Configuration

For production with HTTPS:

1. Update frontend nginx.conf for SSL
2. Mount SSL certificates
3. Update CORS configuration
4. Set `VITE_ENABLE_HTTPS=true`

### 3. Cloud Deployment Options

#### Azure Container Instances (ACI)
```bash
# Create resource group
az group create --name user-onboarding-rg --location eastus

# Deploy with docker-compose
az container create --resource-group user-onboarding-rg --file docker-compose.yml
```

#### Azure App Service
- Deploy backend as App Service
- Deploy frontend as Static Web App
- Configure environment variables in Azure portal

#### Docker Swarm/Kubernetes
- Use provided docker-compose.yml as base
- Create Kubernetes manifests for orchestration
- Implement horizontal pod autoscaling

## 🛠️ Development Setup

### Local Development

1. **Backend Development**:
```bash
cd UserOnboardingApprovalSystem
npm install
npm run dev
```

2. **Frontend Development**:
```bash
cd frontend
npm install
npm run dev
```

3. **Database Development**:
- Use local SQL Server or Azure SQL Database
- Run migrations from `database/` folder
- Seed test data if needed

### Hot Reloading

Both backend and frontend support hot reloading in development mode.

## 📋 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `GET /api/auth/status` - Get user status

### Admin Endpoints (JWT Required)
- `GET /api/admin/pending-users` - List pending users
- `POST /api/admin/approve/:userId` - Approve user
- `POST /api/admin/reject/:userId` - Reject user
- `GET /api/admin/stats` - Dashboard statistics

### User Endpoints (JWT Required)
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Issues**:
   - Verify Azure SQL firewall rules
   - Check connection string format
   - Ensure TLS/SSL configuration

2. **CORS Errors**:
   - Update `CORS_ORIGIN` environment variable
   - Check frontend API URL configuration

3. **JWT Token Issues**:
   - Verify JWT secrets are set
   - Check token expiration settings
   - Clear browser local storage

4. **Docker Build Issues**:
   - Check .dockerignore files
   - Verify Node.js version compatibility
   - Clear Docker build cache: `docker system prune -a`

### Debugging Commands

```bash
# View container logs
docker-compose logs backend
docker-compose logs frontend
docker-compose logs worker

# Execute commands in containers
docker-compose exec backend sh
docker-compose exec frontend sh

# Restart specific services
docker-compose restart backend
docker-compose restart frontend

# Rebuild specific service
docker-compose up --build backend
```

## 📈 Performance Optimization

### Frontend Optimization
- Built with Vite for fast builds
- Code splitting and lazy loading
- Asset optimization with nginx
- Gzip compression enabled

### Backend Optimization
- Connection pooling for database
- JWT token caching
- Rate limiting implementation
- Async/await for better performance

### Database Optimization
- Proper indexing on frequently queried columns
- Connection pooling
- Query optimization

## 🔄 Backup and Recovery

### Database Backup
```bash
# Azure SQL Database automated backups are enabled by default
# Point-in-time restore available for up to 35 days
```

### Application Backup
- Store environment configurations securely
- Backup Docker images to container registry
- Version control all code changes

## 📝 License & Support

This is a production-ready user onboarding system with admin approval workflows.

For issues and questions:
1. Check the troubleshooting section
2. Review Docker and application logs
3. Verify environment configuration
4. Test with minimal configuration

---

**Security Note**: This system includes JWT authentication, rate limiting, input validation, and audit logging. Regularly update dependencies and monitor for security vulnerabilities.