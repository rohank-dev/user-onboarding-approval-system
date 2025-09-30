const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { promisify } = require('util');

class JWTUtils {
  /**
   * Generate JWT token for user with enhanced security for stateless operation
   * @param {Object} payload - User data to include in token
   * @param {string} expiresIn - Token expiration time (default: 15m for access tokens)
   * @param {string} tokenType - Type of token ('access' or 'refresh')
   * @returns {string} JWT token
   */
  static generateToken(payload, expiresIn = '15m', tokenType = 'access') {
    try {
      const now = Math.floor(Date.now() / 1000);
      const jti = crypto.randomUUID(); // Unique token identifier for tracking
      
      const tokenPayload = {
        // Standard claims
        userId: payload.id,
        username: payload.username,
        email: payload.email,
        role: payload.role || 'USER',
        status: payload.status,
        
        // Enhanced security claims for stateless operation
        jti, // JWT ID for token blacklisting
        tokenType, // 'access' or 'refresh'
        iat: now, // Issued at
        instanceId: process.env.INSTANCE_ID || 'default', // For multi-instance tracking
        
        // Additional security metadata
        userAgent: payload.userAgent || null,
        ipAddress: payload.ipAddress || null,
        sessionId: payload.sessionId || crypto.randomUUID()
      };

      const secret = tokenType === 'refresh' 
        ? (process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET)
        : process.env.JWT_SECRET;

      const token = jwt.sign(
        tokenPayload,
        secret,
        { 
          expiresIn,
          issuer: process.env.JWT_ISSUER || 'user-onboarding-system',
          audience: process.env.JWT_AUDIENCE || 'user-onboarding-api',
          algorithm: 'HS256'
        }
      );
      return token;
    } catch (error) {
      console.error('Error generating JWT token:', error);
      throw new Error('Token generation failed');
    }
  }

  /**
   * Generate refresh token (longer expiration)
   * @param {Object} payload - User data to include in token
   * @returns {string} Refresh JWT token
   */
  static generateRefreshToken(payload) {
    const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
    return this.generateToken(payload, expiresIn, 'refresh');
  }

  /**
   * Verify JWT token
   * @param {string} token - JWT token to verify
   * @param {string} tokenType - Type of token ('access' or 'refresh')
   * @returns {Promise<Object>} Decoded token payload
   */
  static async verifyToken(token, tokenType = 'access') {
    try {
      // Check token blacklist
      if (this.isTokenBlacklisted(token)) {
        throw new Error('Token has been revoked');
      }

      const secret = tokenType === 'refresh' 
        ? process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
        : process.env.JWT_SECRET;
      
      const verifyAsync = promisify(jwt.verify);
      const decoded = await verifyAsync(token, secret, {
        issuer: 'user-onboarding-system',
        audience: 'user-onboarding-api'
      });
      
      // Validate token type matches
      if (decoded.type !== tokenType) {
        throw new Error(`Invalid token type. Expected ${tokenType}, got ${decoded.type}`);
      }

      return decoded;
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new Error('Token has expired');
      } else if (error.name === 'JsonWebTokenError') {
        throw new Error('Invalid token');
      } else {
        console.error('Token verification error:', error);
        throw error;
      }
    }
  }

  /**
   * Decode token without verification (for debugging)
   * @param {string} token - JWT token to decode
   * @returns {Object} Decoded token
   */
  static decodeToken(token) {
    try {
      return jwt.decode(token, { complete: true });
    } catch (error) {
      console.error('Error decoding token:', error);
      throw new Error('Token decode failed');
    }
  }

  /**
   * Check if token is expired
   * @param {string} token - JWT token to check
   * @returns {boolean} True if expired
   */
  static isTokenExpired(token) {
    try {
      const decoded = jwt.decode(token);
      if (!decoded || !decoded.exp) return true;
      
      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch (error) {
      return true;
    }
  }

  /**
   * Extract user ID from token
   * @param {string} token - JWT token
   * @returns {number|null} User ID or null if invalid
   */
  static getUserIdFromToken(token) {
    try {
      const decoded = jwt.decode(token);
      return decoded ? decoded.userId : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Generate token pair (access + refresh)
   * @param {Object} payload - User data
   * @returns {Object} Object containing access and refresh tokens
   */
  static generateTokenPair(payload) {
    return {
      accessToken: this.generateToken(payload, '15m'), // Short-lived access token
      refreshToken: this.generateRefreshToken(payload)
    };
  }

  // Token blacklist for logout/revocation (in-memory for now, should use Redis in production)
  static tokenBlacklist = new Set();

  /**
   * Add token to blacklist (logout/revoke)
   * @param {string} token - JWT token to blacklist
   * @param {number} expiresIn - Token expiration time in seconds
   */
  static blacklistToken(token) {
    try {
      const decoded = jwt.decode(token);
      if (decoded && decoded.jti) {
        this.tokenBlacklist.add(decoded.jti);
        
        // Auto-remove from blacklist after token expires
        const now = Math.floor(Date.now() / 1000);
        const timeToExpire = (decoded.exp - now) * 1000;
        
        if (timeToExpire > 0) {
          setTimeout(() => {
            this.tokenBlacklist.delete(decoded.jti);
          }, timeToExpire);
        }
      }
    } catch (error) {
      console.error('Error blacklisting token:', error);
    }
  }

  /**
   * Check if token is blacklisted
   * @param {string} token - JWT token to check
   * @returns {boolean} True if token is blacklisted
   */
  static isTokenBlacklisted(token) {
    try {
      const decoded = jwt.decode(token);
      return decoded && decoded.jti ? this.tokenBlacklist.has(decoded.jti) : false;
    } catch (error) {
      return false;
    }
  }

  /**
   * Revoke all tokens for a user (logout all sessions)
   * @param {number} userId - User ID
   */
  static revokeAllUserTokens(userId) {
    // In production, this would update a database table or Redis
    // For now, we'll add a timestamp to track when all tokens before this time are invalid
    const now = Math.floor(Date.now() / 1000);
    this.userTokenRevocationTimestamps = this.userTokenRevocationTimestamps || new Map();
    this.userTokenRevocationTimestamps.set(userId, now);
  }

  /**
   * Check if token was issued before user revocation timestamp
   * @param {Object} decoded - Decoded JWT token
   * @returns {boolean} True if token is still valid
   */
  static isTokenValidAfterRevocation(decoded) {
    if (!decoded.userId || !this.userTokenRevocationTimestamps) return true;
    
    const revocationTime = this.userTokenRevocationTimestamps.get(decoded.userId);
    if (!revocationTime) return true;
    
    return decoded.iat > revocationTime;
  }
}

module.exports = JWTUtils;