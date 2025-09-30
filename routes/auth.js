const express = require('express');
const { db } = require('../config/database');
const PasswordUtils = require('../utils/passwordUtils');
const JWTUtils = require('../utils/jwtUtils');
const messageQueueService = require('../services/messageQueueService');
const { authenticateToken, authenticateRefreshToken, requireRole, requireAdmin, validateRequest, rateLimits } = require('../middleware/index');
const Joi = require('joi');
const router = express.Router();

// Validation schemas
const registrationSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().min(1).max(50).required(),
  lastName: Joi.string().min(1).max(50).required()
});

const loginSchema = Joi.object({
  username: Joi.string().required(), // Can be username or email
  password: Joi.string().required()
});

// Apply rate limiting to authentication routes
router.use(rateLimits.auth);

/**
 * POST /register
 * User registration endpoint
 */
router.post('/register', validateRequest(registrationSchema), async (req, res) => {
  try {
    const { username, email, password, firstName, lastName } = req.validatedData;

    // Validate password strength
    const passwordValidation = PasswordUtils.validatePassword(password);
    if (!passwordValidation.isValid) {
      return res.status(400).json({
        message: 'Password does not meet requirements',
        errors: passwordValidation.errors,
        error: 'WEAK_PASSWORD'
      });
    }

    // Check if user already exists
    const existingUser = await db.query(`
      SELECT id FROM Users 
      WHERE username = @username OR email = @email
    `, { username, email });

    if (existingUser.recordset.length > 0) {
      return res.status(409).json({ 
        message: 'Username or email already exists',
        error: 'USER_EXISTS'
      });
    }

    // Hash password
    const hashedPassword = await PasswordUtils.hashPassword(password);

    // Insert user with PENDING status
    const result = await db.query(`
      INSERT INTO Users (username, email, passwordHash, firstName, lastName, status, createdAt, isActive)
      OUTPUT INSERTED.id, INSERTED.username, INSERTED.email, INSERTED.firstName, INSERTED.lastName, 
             INSERTED.status, INSERTED.createdAt
      VALUES (@username, @email, @passwordHash, @firstName, @lastName, 'PENDING', GETDATE(), 1)
    `, {
      username,
      email,
      passwordHash: hashedPassword,
      firstName,
      lastName
    });

    const newUser = result.recordset[0];

    // Send registration event to message queue
    try {
      await messageQueueService.sendUserRegistrationEvent(newUser);
    } catch (error) {
      console.error('Failed to send registration event:', error);
      // Continue with response even if queue fails
    }

    res.status(201).json({
      message: 'Registration successful. Your account is pending approval.',
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        status: newUser.status
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      message: 'Registration failed', 
      error: 'REGISTRATION_FAILED'
    });
  }
});

/**
 * POST /login
 * User authentication endpoint
 */
router.post('/login', validateRequest(loginSchema), async (req, res) => {
  try {
    const { username, password } = req.validatedData;

    // Get user from database (allow login with username or email)
    const result = await db.query(`
      SELECT u.id, u.username, u.email, u.passwordHash, u.firstName, u.lastName, 
             u.status, u.isActive, r.roleName as role
      FROM Users u
      LEFT JOIN UserRoleAssignments ura ON u.id = ura.userId
      LEFT JOIN UserRoles r ON ura.roleId = r.id
      WHERE (u.username = @username OR u.email = @username) AND u.isActive = 1
    `, { username });

    if (result.recordset.length === 0) {
      return res.status(401).json({ 
        message: 'Invalid credentials',
        error: 'INVALID_CREDENTIALS'
      });
    }

    const user = result.recordset[0];

    // Compare password
    const isValidPassword = await PasswordUtils.comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ 
        message: 'Invalid credentials',
        error: 'INVALID_CREDENTIALS'
      });
    }

    // Check if user is approved
    if (user.status !== 'APPROVED') {
      return res.status(403).json({ 
        message: `Account is ${user.status.toLowerCase()}. Please wait for approval or contact an administrator.`,
        error: 'ACCOUNT_NOT_APPROVED',
        status: user.status
      });
    }

    // Generate JWT tokens
    const userPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role || 'USER',
      status: user.status
    };

    const tokens = JWTUtils.generateTokenPair(userPayload);

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role || 'USER',
        status: user.status
      },
      tokens
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Login failed', 
      error: 'LOGIN_FAILED'
    });
  }
});

/**
 * GET /status
 * Get current user's onboarding status
 */
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(`
      SELECT u.id, u.username, u.email, u.firstName, u.lastName, u.status,
             u.createdAt, u.approvedAt, u.rejectionReason,
             approver.username as approverUsername
      FROM Users u
      LEFT JOIN Users approver ON u.approvedBy = approver.id
      WHERE u.id = @userId AND u.isActive = 1
    `, { userId });

    if (result.recordset.length === 0) {
      return res.status(404).json({ 
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    const user = result.recordset[0];

    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        status: user.status,
        registeredAt: user.createdAt,
        ...(user.approvedAt && { approvedAt: user.approvedAt }),
        ...(user.approverUsername && { approvedBy: user.approverUsername }),
        ...(user.rejectionReason && { rejectionReason: user.rejectionReason })
      }
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ 
      message: 'Failed to get status', 
      error: 'STATUS_CHECK_FAILED'
    });
  }
});

/**
 * POST /refresh-token
 * Refresh JWT token with enhanced stateless support
 */
router.post('/refresh-token', authenticateRefreshToken, async (req, res) => {
  try {
    const user = req.user;
    const refreshTokenInfo = req.refreshTokenInfo;

    // Blacklist the old refresh token to prevent reuse
    JWTUtils.blacklistToken(req.body.refreshToken);

    // Generate new token pair with enhanced security
    const userPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role || 'USER',
      status: user.status
    };

    // Include additional context from request
    const requestContext = {
      userAgent: req.get('User-Agent'),
      ipAddress: req.ip || req.connection.remoteAddress,
      sessionId: refreshTokenInfo.sessionId // Maintain same session
    };

    const tokens = JWTUtils.generateTokenPair(userPayload, requestContext);

    res.json({
      message: 'Token refreshed successfully',
      tokens,
      tokenInfo: {
        previousTokenId: refreshTokenInfo.jti,
        newAccessTokenExpiry: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
        newRefreshTokenExpiry: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({ 
      message: 'Token refresh failed', 
      error: 'TOKEN_REFRESH_FAILED',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /profile
 * Get user profile (authenticated users only)
 */
router.get('/profile', authenticateToken, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      role: req.user.role || 'USER',
      status: req.user.status
    }
  });
});

module.exports = router;