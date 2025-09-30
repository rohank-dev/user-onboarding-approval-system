const messageQueueService = require('../services/messageQueueService');
const { db } = require('../config/database');

class OnboardingWorker {
  constructor() {
    this.isRunning = false;
    this.receiver = null;
  }

  /**
   * Start the worker to process onboarding events
   */
  async start() {
    try {
      console.log('Starting onboarding worker...');
      
      if (!messageQueueService.client) {
        console.warn('Message queue service not configured. Worker will not start.');
        return;
      }

      this.receiver = messageQueueService.createReceiver();
      this.isRunning = true;

      // Set up message handler
      this.receiver.subscribe({
        processMessage: async (message) => {
          await this.processMessage(message);
        },
        processError: async (error) => {
          console.error('Message processing error:', error);
        }
      });

      console.log('Onboarding worker started successfully');
    } catch (error) {
      console.error('Failed to start onboarding worker:', error);
      throw error;
    }
  }

  /**
   * Process incoming messages from the queue
   */
  async processMessage(message) {
    try {
      const messageBody = message.body;
      const eventType = messageBody.eventType;

      console.log(`Processing ${eventType} event for user ${messageBody.userId}`);

      switch (eventType) {
        case 'USER_REGISTERED':
          await this.handleUserRegistration(messageBody);
          break;
          
        case 'USER_APPROVED':
          await this.handleUserApproval(messageBody);
          break;
          
        case 'USER_REJECTED':
          await this.handleUserRejection(messageBody);
          break;
          
        case 'PASSWORD_RESET_REQUESTED':
          await this.handlePasswordReset(messageBody);
          break;
          
        default:
          console.warn(`Unknown event type: ${eventType}`);
      }

      // Complete the message
      await this.receiver.completeMessage(message);
      console.log(`Successfully processed ${eventType} event for user ${messageBody.userId}`);
      
    } catch (error) {
      console.error('Error processing message:', error);
      
      // Abandon the message so it can be retried
      await this.receiver.abandonMessage(message);
      throw error;
    }
  }

  /**
   * Handle user registration events
   */
  async handleUserRegistration(messageData) {
    try {
      // Log the registration event
      await this.logEvent('USER_REGISTERED', messageData.userId, messageData);

      // Send welcome email (simulated)
      await this.sendWelcomeEmail(messageData.data);

      // Notify admins about pending approval
      await this.notifyAdmins('New user registration pending approval', messageData.data);

      // Create audit log entry
      await this.createAuditLog('Users', messageData.userId, 'INSERT', null, messageData.data);

    } catch (error) {
      console.error('Error handling user registration:', error);
      throw error;
    }
  }

  /**
   * Handle user approval events
   */
  async handleUserApproval(messageData) {
    try {
      // Log the approval event
      await this.logEvent('USER_APPROVED', messageData.userId, messageData);

      // Send approval notification email
      await this.sendApprovalEmail(messageData.data);

      // Set up user workspace (create default settings, etc.)
      await this.setupUserWorkspace(messageData.userId);

      // Create audit log entry
      await this.createAuditLog('Users', messageData.userId, 'UPDATE', 
        { status: 'PENDING' }, 
        { status: 'APPROVED', approvedBy: messageData.data.approvedBy }
      );

    } catch (error) {
      console.error('Error handling user approval:', error);
      throw error;
    }
  }

  /**
   * Handle user rejection events
   */
  async handleUserRejection(messageData) {
    try {
      // Log the rejection event
      await this.logEvent('USER_REJECTED', messageData.userId, messageData);

      // Send rejection notification email
      await this.sendRejectionEmail(messageData.data);

      // Create audit log entry
      await this.createAuditLog('Users', messageData.userId, 'UPDATE', 
        { status: 'PENDING' }, 
        { status: 'REJECTED', rejectedBy: messageData.data.rejectedBy, reason: messageData.data.reason }
      );

    } catch (error) {
      console.error('Error handling user rejection:', error);
      throw error;
    }
  }

  /**
   * Handle password reset events
   */
  async handlePasswordReset(messageData) {
    try {
      // Log the password reset event
      await this.logEvent('PASSWORD_RESET_REQUESTED', messageData.userId, messageData);

      // Send password reset email
      await this.sendPasswordResetEmail(messageData.data);

    } catch (error) {
      console.error('Error handling password reset:', error);
      throw error;
    }
  }

  /**
   * Log events to database
   */
  async logEvent(eventType, userId, data) {
    try {
      await db.query(`
        INSERT INTO EventLog (eventType, userId, eventData, createdAt)
        VALUES (@eventType, @userId, @eventData, GETDATE())
      `, {
        eventType,
        userId,
        eventData: JSON.stringify(data)
      });
    } catch (error) {
      console.error('Error logging event:', error);
      // Don't throw - logging failure shouldn't stop processing
    }
  }

  /**
   * Create audit log entries
   */
  async createAuditLog(tableName, recordId, operation, oldValues, newValues) {
    try {
      await db.query(`
        INSERT INTO AuditLog (tableName, recordId, operation, oldValues, newValues, changedAt)
        VALUES (@tableName, @recordId, @operation, @oldValues, @newValues, GETDATE())
      `, {
        tableName,
        recordId,
        operation,
        oldValues: oldValues ? JSON.stringify(oldValues) : null,
        newValues: newValues ? JSON.stringify(newValues) : null
      });
    } catch (error) {
      console.error('Error creating audit log:', error);
      // Don't throw - audit log failure shouldn't stop processing
    }
  }

  /**
   * Send welcome email (simulated)
   */
  async sendWelcomeEmail(userData) {
    // In a real application, this would integrate with an email service
    console.log(`📧 Sending welcome email to ${userData.email}`);
    console.log(`Welcome ${userData.firstName}! Your account is pending approval.`);
  }

  /**
   * Send approval notification email (simulated)
   */
  async sendApprovalEmail(userData) {
    console.log(`📧 Sending approval email to ${userData.email}`);
    console.log(`Congratulations ${userData.firstName}! Your account has been approved by ${userData.approverUsername}.`);
  }

  /**
   * Send rejection notification email (simulated)
   */
  async sendRejectionEmail(userData) {
    console.log(`📧 Sending rejection email to ${userData.email}`);
    console.log(`Dear ${userData.firstName}, your account registration was not approved. Reason: ${userData.reason}`);
  }

  /**
   * Send password reset email (simulated)
   */
  async sendPasswordResetEmail(userData) {
    console.log(`📧 Sending password reset email to ${userData.email}`);
    console.log(`Password reset requested for ${userData.username}`);
  }

  /**
   * Notify admins about new registrations (simulated)
   */
  async notifyAdmins(subject, userData) {
    console.log(`🔔 Admin notification: ${subject}`);
    console.log(`New user: ${userData.firstName} ${userData.lastName} (${userData.email})`);
  }

  /**
   * Set up user workspace after approval
   */
  async setupUserWorkspace(userId) {
    try {
      // Create default user settings, preferences, etc.
      console.log(`🏗️ Setting up workspace for user ${userId}`);
      
      // This could include:
      // - Creating default user preferences
      // - Setting up initial data
      // - Sending onboarding materials
      // - Creating user folders/resources
      
    } catch (error) {
      console.error('Error setting up user workspace:', error);
      // Don't throw - workspace setup failure shouldn't stop processing
    }
  }

  /**
   * Stop the worker
   */
  async stop() {
    try {
      console.log('Stopping onboarding worker...');
      
      if (this.receiver) {
        await this.receiver.close();
        this.receiver = null;
      }
      
      this.isRunning = false;
      console.log('Onboarding worker stopped');
    } catch (error) {
      console.error('Error stopping worker:', error);
    }
  }

  /**
   * Get worker status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      hasReceiver: !!this.receiver
    };
  }
}

// Create and export singleton instance
const onboardingWorker = new OnboardingWorker();

// Graceful shutdown
process.on('SIGINT', async () => {
  await onboardingWorker.stop();
});

process.on('SIGTERM', async () => {
  await onboardingWorker.stop();
});

module.exports = onboardingWorker;