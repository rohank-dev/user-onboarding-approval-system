const JWTUtils = require('../utils/jwtUtils');
const { db } = require('../config/database');
const rateLimit = require('express-rate-limit');

/**
 * JWT Authentication Middleware
 * Validates JWT token and attaches user info to request
 * Supports stateless operation for multiple instances
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        message: 'Access token required',
        error: 'MISSING_TOKEN'
      });
    }

    // Verify token (stateless with blacklist support)
    const decoded = await JWTUtils.verifyToken(token, 'access');
    
    // Check if token was issued before user revocation
    if (!JWTUtils.isTokenValidAfterRevocation(decoded)) {
      return res.status(401).json({
        message: 'Token has been revoked',
        error: 'TOKEN_REVOKED'
      });
    }
    
    // Fetch current user data from database
    const userResult = await db.query(`
      SELECT u.id, u.username, u.email, u.firstName, u.lastName, u.status, u.isActive,
             r.roleName as role
      FROM Users u
      LEFT JOIN UserRoleAssignments ura ON u.id = ura.userId
      LEFT JOIN UserRoles r ON ura.roleId = r.id
      WHERE u.id = @userId AND u.isActive = 1
    `, { userId: decoded.userId });

    if (userResult.recordset.length === 0) {
      return res.status(401).json({ 
        message: 'User not found or inactive',
        error: 'INVALID_USER'
      });
    }

    // Attach user info and token metadata to request
    req.user = userResult.recordset[0];
    req.tokenInfo = {
      jti: decoded.jti,
      sessionId: decoded.sessionId,
      instanceId: decoded.instanceId,
      issuedAt: decoded.iat,
      expiresAt: decoded.exp
    };
    
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ 
      message: error.message || 'Invalid token',
      error: 'AUTH_FAILED'
    });
  }
};

/**
 * Role-based Access Control Middleware
 * Requires specific roles to access the route
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required',
        error: 'NOT_AUTHENTICATED'
      });
    }

    const userRole = req.user.role || 'USER';
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        message: 'Insufficient permissions',
        error: 'INSUFFICIENT_PERMISSIONS',
        required: allowedRoles,
        current: userRole
      });
    }

    next();
  };
};

/**
 * Admin Only Middleware
 * Shortcut for admin-only routes
 */
const requireAdmin = requireRole('Admin');

/**
 * Status-based Access Control
 * Requires specific user status
 */
const requireStatus = (...allowedStatuses) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required',
        error: 'NOT_AUTHENTICATED'
      });
    }

    const userStatus = req.user.status;
    
    if (!allowedStatuses.includes(userStatus)) {
      return res.status(403).json({ 
        message: 'User status does not allow this action',
        error: 'INVALID_STATUS',
        required: allowedStatuses,
        current: userStatus
      });
    }

    next();
  };
};

/**
 * Rate Limiting Middleware
 */
const createRateLimiter = (windowMs = 15 * 60 * 1000, max = 100) => {
  return rateLimit({
    windowMs, // 15 minutes default
    max, // limit each IP to max requests per windowMs
    message: {
      message: 'Too many requests from this IP',
      error: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};

// Pre-configured rate limiters
const generalRateLimit = createRateLimiter(15 * 60 * 1000, 100); // 100 requests per 15 minutes
const authRateLimit = createRateLimiter(15 * 60 * 1000, 10);     // 10 auth attempts per 15 minutes
const adminRateLimit = createRateLimiter(15 * 60 * 1000, 50);    // 50 admin actions per 15 minutes

/**
 * Request Validation Middleware
 */
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        message: 'Validation error', 
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        })),
        error: 'VALIDATION_FAILED'
      });
    }
    req.validatedData = value;
    next();
  };
};

/**
 * Error Handling Middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ 
      message: 'Invalid token',
      error: 'INVALID_TOKEN'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ 
      message: 'Token expired',
      error: 'TOKEN_EXPIRED'
    });
  }

  // Database errors
  if (err.code === 'EREQUEST') {
    return res.status(500).json({ 
      message: 'Database error',
      error: 'DATABASE_ERROR'
    });
  }

  // Default error
  res.status(500).json({ 
    message: 'Internal server error',
    error: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
};

/**
 * Refresh Token Authentication Middleware
 * Validates refresh token for token renewal
 */
const authenticateRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ 
        message: 'Refresh token required',
        error: 'MISSING_REFRESH_TOKEN'
      });
    }

    // Verify refresh token
    const decoded = await JWTUtils.verifyToken(refreshToken, 'refresh');
    
    // Check if token was issued before user revocation
    if (!JWTUtils.isTokenValidAfterRevocation(decoded)) {
      return res.status(401).json({
        message: 'Refresh token has been revoked',
        error: 'TOKEN_REVOKED'
      });
    }
    
    // Fetch current user data from database
    const userResult = await db.query(`
      SELECT u.id, u.username, u.email, u.firstName, u.lastName, u.status, u.isActive,
             r.roleName as role
      FROM Users u
      LEFT JOIN UserRoleAssignments ura ON u.id = ura.userId
      LEFT JOIN UserRoles r ON ura.roleId = r.id
      WHERE u.id = @userId AND u.isActive = 1
    `, { userId: decoded.userId });

    if (userResult.recordset.length === 0) {
      return res.status(401).json({ 
        message: 'User not found or inactive',
        error: 'INVALID_USER'
      });
    }

    // Attach user info and refresh token info to request
    req.user = userResult.recordset[0];
    req.refreshTokenInfo = {
      jti: decoded.jti,
      sessionId: decoded.sessionId,
      instanceId: decoded.instanceId,
      issuedAt: decoded.iat,
      expiresAt: decoded.exp
    };
    
    next();
  } catch (error) {
    console.error('Refresh token authentication error:', error);
    return res.status(401).json({ 
      message: error.message || 'Invalid refresh token',
      error: 'REFRESH_AUTH_FAILED'
    });
  }
};

module.exports = {
  authenticateToken,
  authenticateRefreshToken,
  requireRole,
  requireAdmin,
  requireStatus,
  validateRequest,
  errorHandler,
  rateLimits: {
    general: generalRateLimit,
    auth: authRateLimit,
    admin: adminRateLimit
  }
};