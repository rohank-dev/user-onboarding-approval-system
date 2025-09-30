const { db, sql } = require('../config/database');
const PasswordUtils = require('../utils/passwordUtils');
const Joi = require('joi');

// Validation schemas
const userCreateSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().min(1).max(50).required(),
  lastName: Joi.string().min(1).max(50).required()
});

const userUpdateSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30),
  email: Joi.string().email(),
  firstName: Joi.string().min(1).max(50),
  lastName: Joi.string().min(1).max(50)
});

// User controller with Azure SQL Database integration
class UserController {
  static async getAllUsers(req, res) {
    try {
      const result = await db.query(`
        SELECT id, username, email, firstName, lastName, createdAt, isActive
        FROM Users 
        WHERE isActive = 1
        ORDER BY createdAt DESC
      `);
      
      res.json({ 
        users: result.recordset,
        count: result.recordset.length
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ 
        message: 'Error fetching users', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }

  static async getUserById(req, res) {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      const result = await db.query(`
        SELECT id, username, email, firstName, lastName, createdAt, isActive
        FROM Users 
        WHERE id = @id AND isActive = 1
      `, { id: parseInt(id) });

      if (result.recordset.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ user: result.recordset[0] });
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({ 
        message: 'Error fetching user', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }

  static async createUser(req, res) {
    try {
      // Validate input
      const { error, value } = userCreateSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ 
          message: 'Validation error', 
          errors: error.details.map(detail => detail.message)
        });
      }

      const { username, email, password, firstName, lastName } = value;

      // Validate password strength
      const passwordValidation = PasswordUtils.validatePassword(password);
      if (!passwordValidation.isValid) {
        return res.status(400).json({
          message: 'Password does not meet requirements',
          errors: passwordValidation.errors
        });
      }

      // Check if user already exists
      const existingUser = await db.query(`
        SELECT id FROM Users 
        WHERE username = @username OR email = @email
      `, { username, email });

      if (existingUser.recordset.length > 0) {
        return res.status(409).json({ message: 'Username or email already exists' });
      }

      // Hash password
      const hashedPassword = await PasswordUtils.hashPassword(password);

      // Insert user into database
      const result = await db.query(`
        INSERT INTO Users (username, email, passwordHash, firstName, lastName, createdAt, isActive)
        OUTPUT INSERTED.id, INSERTED.username, INSERTED.email, INSERTED.firstName, INSERTED.lastName, INSERTED.createdAt
        VALUES (@username, @email, @passwordHash, @firstName, @lastName, GETDATE(), 1)
      `, {
        username,
        email,
        passwordHash: hashedPassword,
        firstName,
        lastName
      });

      res.status(201).json({
        message: 'User created successfully',
        user: result.recordset[0]
      });
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ 
        message: 'Error creating user', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }

  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      // Validate input
      const { error, value } = userUpdateSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ 
          message: 'Validation error', 
          errors: error.details.map(detail => detail.message)
        });
      }

      // Check if user exists
      const userExists = await db.query(`
        SELECT id FROM Users WHERE id = @id AND isActive = 1
      `, { id: parseInt(id) });

      if (userExists.recordset.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Build dynamic update query
      const updateFields = [];
      const params = { id: parseInt(id) };

      Object.keys(value).forEach(key => {
        if (value[key] !== undefined) {
          updateFields.push(`${key} = @${key}`);
          params[key] = value[key];
        }
      });

      if (updateFields.length === 0) {
        return res.status(400).json({ message: 'No fields to update' });
      }

      const result = await db.query(`
        UPDATE Users 
        SET ${updateFields.join(', ')}, updatedAt = GETDATE()
        OUTPUT INSERTED.id, INSERTED.username, INSERTED.email, INSERTED.firstName, INSERTED.lastName, INSERTED.updatedAt
        WHERE id = @id AND isActive = 1
      `, params);

      res.json({
        message: 'User updated successfully',
        user: result.recordset[0]
      });
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ 
        message: 'Error updating user', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }

  static async deleteUser(req, res) {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(id)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }

      // Soft delete - set isActive to false
      const result = await db.query(`
        UPDATE Users 
        SET isActive = 0, updatedAt = GETDATE()
        WHERE id = @id AND isActive = 1
      `, { id: parseInt(id) });

      if (result.rowsAffected[0] === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ 
        message: 'Error deleting user', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }

  static async authenticateUser(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
      }

      // Get user from database
      const result = await db.query(`
        SELECT id, username, email, passwordHash, firstName, lastName, isActive
        FROM Users 
        WHERE (username = @username OR email = @username) AND isActive = 1
      `, { username });

      if (result.recordset.length === 0) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const user = result.recordset[0];

      // Compare password
      const isValidPassword = await PasswordUtils.comparePassword(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      // Remove password hash from response
      delete user.passwordHash;

      res.json({
        message: 'Authentication successful',
        user
      });
    } catch (error) {
      console.error('Error authenticating user:', error);
      res.status(500).json({ 
        message: 'Error authenticating user', 
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      });
    }
  }
}

module.exports = UserController;