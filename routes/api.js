const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/index');
const router = express.Router();

// API information endpoint
router.get('/', (req, res) => {
  res.json({ 
    message: 'User Onboarding Approval System API',
    version: '2.0.0',
    endpoints: {
      authentication: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        status: 'GET /api/auth/status (authenticated)',
        profile: 'GET /api/auth/profile (authenticated)',
        refreshToken: 'POST /api/auth/refresh-token'
      },
      admin: {
        pendingUsers: 'GET /api/admin/pending-users (admin only)',
        allUsers: 'GET /api/admin/all-users (admin only)',
        approve: 'POST /api/admin/approve/:userId (admin only)',
        reject: 'POST /api/admin/reject/:userId (admin only)',
        stats: 'GET /api/admin/stats (admin only)'
      }
    },
    features: [
      'JWT Authentication',
      'Role-based Access Control',
      'Azure SQL Database Integration',
      'bcrypt Password Hashing',
      'Azure Service Bus Message Queuing',
      'Rate Limiting',
      'Comprehensive Logging',
      'Docker Support'
    ],
    security: {
      authentication: 'JWT Bearer Tokens',
      passwordHashing: 'bcrypt with 12 salt rounds',
      rateLimiting: 'Express Rate Limit',
      cors: 'Configurable CORS',
      helmet: 'Security headers'
    }
  });
});

// Test authentication endpoint
router.get('/test-auth', authenticateToken, (req, res) => {
  res.json({
    message: 'Authentication successful',
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      status: req.user.status
    }
  });
});

// Test admin endpoint
router.get('/test-admin', authenticateToken, requireAdmin, (req, res) => {
  res.json({
    message: 'Admin access granted',
    admin: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    }
  });
});

module.exports = router;