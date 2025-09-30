const express = require('express');
const { db } = require('../config/database');
const messageQueueService = require('../services/messageQueueService');
const { authenticateToken, requireAdmin, validateRequest, rateLimits } = require('../middleware/index');
const Joi = require('joi');
const router = express.Router();

// Apply authentication and admin role requirement to all routes
router.use(authenticateToken);
router.use(requireAdmin);
router.use(rateLimits.admin);

// Validation schemas
const approvalSchema = Joi.object({
  reason: Joi.string().max(500).optional()
});

const rejectionSchema = Joi.object({
  reason: Joi.string().max(500).required()
});

/**
 * GET /pending-users
 * Fetch all users with status PENDING
 */
router.get('/pending-users', async (req, res) => {
  try {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    // Validate sort parameters
    const allowedSortFields = ['createdAt', 'username', 'email', 'firstName', 'lastName'];
    const allowedSortOrders = ['ASC', 'DESC'];
    
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const safeSortOrder = allowedSortOrders.includes(sortOrder?.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    // Get pending users with pagination
    const result = await db.query(`
      SELECT id, username, email, firstName, lastName, status, createdAt,
             DATEDIFF(day, createdAt, GETDATE()) as daysPending
      FROM Users 
      WHERE status = 'PENDING' AND isActive = 1
      ORDER BY ${safeSortBy} ${safeSortOrder}
      OFFSET @offset ROWS
      FETCH NEXT @limit ROWS ONLY
    `, { 
      offset: parseInt(offset), 
      limit: parseInt(limit) 
    });

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total 
      FROM Users 
      WHERE status = 'PENDING' AND isActive = 1
    `);

    const total = countResult.recordset[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      users: result.recordset,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalUsers: total,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching pending users:', error);
    res.status(500).json({ 
      message: 'Failed to fetch pending users', 
      error: 'FETCH_PENDING_FAILED'
    });
  }
});

/**
 * GET /all-users
 * Fetch all users (admin only)
 */
router.get('/all-users', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      status, 
      role, 
      sortBy = 'createdAt', 
      sortOrder = 'DESC',
      search 
    } = req.query;
    
    const offset = (page - 1) * limit;

    // Build dynamic query
    let whereConditions = ['u.isActive = 1'];
    const params = { offset: parseInt(offset), limit: parseInt(limit) };

    if (status) {
      whereConditions.push('u.status = @status');
      params.status = status;
    }

    if (role) {
      whereConditions.push('r.roleName = @role');
      params.role = role;
    }

    if (search) {
      whereConditions.push('(u.username LIKE @search OR u.email LIKE @search OR u.firstName LIKE @search OR u.lastName LIKE @search)');
      params.search = `%${search}%`;
    }

    const whereClause = whereConditions.join(' AND ');

    // Validate sort parameters
    const allowedSortFields = ['createdAt', 'username', 'email', 'firstName', 'lastName', 'status'];
    const allowedSortOrders = ['ASC', 'DESC'];
    
    const safeSortBy = allowedSortFields.includes(sortBy) ? `u.${sortBy}` : 'u.createdAt';
    const safeSortOrder = allowedSortOrders.includes(sortOrder?.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    const result = await db.query(`
      SELECT u.id, u.username, u.email, u.firstName, u.lastName, u.status, u.createdAt,
             u.approvedAt, r.roleName as role,
             approver.username as approverUsername,
             DATEDIFF(day, u.createdAt, GETDATE()) as daysSinceRegistration
      FROM Users u
      LEFT JOIN UserRoleAssignments ura ON u.id = ura.userId
      LEFT JOIN UserRoles r ON ura.roleId = r.id
      LEFT JOIN Users approver ON u.approvedBy = approver.id
      WHERE ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}
      OFFSET @offset ROWS
      FETCH NEXT @limit ROWS ONLY
    `, params);

    // Get total count
    const countResult = await db.query(`
      SELECT COUNT(*) as total 
      FROM Users u
      LEFT JOIN UserRoleAssignments ura ON u.id = ura.userId
      LEFT JOIN UserRoles r ON ura.roleId = r.id
      WHERE ${whereClause}
    `, { ...params, offset: undefined, limit: undefined });

    const total = countResult.recordset[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      users: result.recordset,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalUsers: total,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      },
      filters: { status, role, search }
    });
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ 
      message: 'Failed to fetch users', 
      error: 'FETCH_USERS_FAILED'
    });
  }
});

/**
 * POST /approve/:userId
 * Approve a pending user
 */
router.post('/approve/:userId', validateRequest(approvalSchema), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.validatedData;
    const adminId = req.user.id;

    if (!userId || isNaN(userId)) {
      return res.status(400).json({ 
        message: 'Invalid user ID',
        error: 'INVALID_USER_ID'
      });
    }

    // Get user details
    const userResult = await db.query(`
      SELECT id, username, email, firstName, lastName, status
      FROM Users 
      WHERE id = @userId AND isActive = 1
    `, { userId: parseInt(userId) });

    if (userResult.recordset.length === 0) {
      return res.status(404).json({ 
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    const user = userResult.recordset[0];

    if (user.status !== 'PENDING') {
      return res.status(400).json({ 
        message: `User status is already ${user.status}`,
        error: 'INVALID_STATUS',
        currentStatus: user.status
      });
    }

    // Update user status to APPROVED
    await db.query(`
      UPDATE Users 
      SET status = 'APPROVED', 
          approvedAt = GETDATE(), 
          approvedBy = @adminId,
          updatedAt = GETDATE()
      WHERE id = @userId
    `, { userId: parseInt(userId), adminId });

    // Assign default USER role if no role exists
    const roleCheck = await db.query(`
      SELECT COUNT(*) as count 
      FROM UserRoleAssignments 
      WHERE userId = @userId
    `, { userId: parseInt(userId) });

    if (roleCheck.recordset[0].count === 0) {
      // Get USER role ID
      const userRoleResult = await db.query(`
        SELECT id FROM UserRoles WHERE roleName = 'User'
      `);

      if (userRoleResult.recordset.length > 0) {
        await db.query(`
          INSERT INTO UserRoleAssignments (userId, roleId, assignedBy, assignedAt)
          VALUES (@userId, @roleId, @adminId, GETDATE())
        `, { 
          userId: parseInt(userId), 
          roleId: userRoleResult.recordset[0].id,
          adminId 
        });
      }
    }

    // Send approval event to message queue
    try {
      await messageQueueService.sendUserApprovalEvent(user, req.user);
    } catch (error) {
      console.error('Failed to send approval event:', error);
      // Continue with response even if queue fails
    }

    res.json({
      message: 'User approved successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        status: 'APPROVED',
        approvedBy: req.user.username,
        approvedAt: new Date().toISOString(),
        ...(reason && { approvalReason: reason })
      }
    });
  } catch (error) {
    console.error('User approval error:', error);
    res.status(500).json({ 
      message: 'Failed to approve user', 
      error: 'APPROVAL_FAILED'
    });
  }
});

/**
 * POST /reject/:userId
 * Reject a pending user
 */
router.post('/reject/:userId', validateRequest(rejectionSchema), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.validatedData;
    const adminId = req.user.id;

    if (!userId || isNaN(userId)) {
      return res.status(400).json({ 
        message: 'Invalid user ID',
        error: 'INVALID_USER_ID'
      });
    }

    // Get user details
    const userResult = await db.query(`
      SELECT id, username, email, firstName, lastName, status
      FROM Users 
      WHERE id = @userId AND isActive = 1
    `, { userId: parseInt(userId) });

    if (userResult.recordset.length === 0) {
      return res.status(404).json({ 
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    const user = userResult.recordset[0];

    if (user.status !== 'PENDING') {
      return res.status(400).json({ 
        message: `User status is already ${user.status}`,
        error: 'INVALID_STATUS',
        currentStatus: user.status
      });
    }

    // Update user status to REJECTED
    await db.query(`
      UPDATE Users 
      SET status = 'REJECTED', 
          approvedBy = @adminId,
          rejectionReason = @reason,
          updatedAt = GETDATE()
      WHERE id = @userId
    `, { userId: parseInt(userId), adminId, reason });

    // Send rejection event to message queue
    try {
      await messageQueueService.sendUserRejectionEvent(user, req.user, reason);
    } catch (error) {
      console.error('Failed to send rejection event:', error);
      // Continue with response even if queue fails
    }

    res.json({
      message: 'User rejected successfully',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        status: 'REJECTED',
        rejectedBy: req.user.username,
        rejectedAt: new Date().toISOString(),
        rejectionReason: reason
      }
    });
  } catch (error) {
    console.error('User rejection error:', error);
    res.status(500).json({ 
      message: 'Failed to reject user', 
      error: 'REJECTION_FAILED'
    });
  }
});

/**
 * GET /stats
 * Get admin dashboard statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        COUNT(*) as totalUsers,
        SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pendingUsers,
        SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) as approvedUsers,
        SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejectedUsers,
        SUM(CASE WHEN DATEDIFF(day, createdAt, GETDATE()) <= 7 THEN 1 ELSE 0 END) as newUsersThisWeek,
        SUM(CASE WHEN DATEDIFF(day, createdAt, GETDATE()) <= 30 THEN 1 ELSE 0 END) as newUsersThisMonth
      FROM Users 
      WHERE isActive = 1
    `);

    const recentActivity = await db.query(`
      SELECT TOP 10 
        u.id, u.username, u.email, u.firstName, u.lastName, u.status,
        u.createdAt, u.approvedAt,
        approver.username as approverUsername
      FROM Users u
      LEFT JOIN Users approver ON u.approvedBy = approver.id
      WHERE u.isActive = 1 AND u.status IN ('APPROVED', 'REJECTED')
      ORDER BY COALESCE(u.approvedAt, u.updatedAt) DESC
    `);

    res.json({
      statistics: stats.recordset[0],
      recentActivity: recentActivity.recordset
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ 
      message: 'Failed to fetch statistics', 
      error: 'STATS_FETCH_FAILED'
    });
  }
});

module.exports = router;