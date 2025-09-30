const { ServiceBusClient } = require('@azure/service-bus');

class MessageQueueService {
  constructor() {
    this.connectionString = process.env.AZURE_SERVICE_BUS_CONNECTION_STRING;
    this.queueName = process.env.ONBOARDING_QUEUE_NAME || 'onboarding-events';
    this.client = null;
    this.sender = null;
  }

  /**
   * Initialize Service Bus connection
   */
  async initialize() {
    try {
      if (!this.connectionString) {
        console.warn('Azure Service Bus connection string not configured. Messages will be logged instead.');
        return;
      }

      this.client = new ServiceBusClient(this.connectionString);
      this.sender = this.client.createSender(this.queueName);
      console.log(`Connected to Azure Service Bus queue: ${this.queueName}`);
    } catch (error) {
      console.error('Failed to initialize Service Bus:', error);
      throw error;
    }
  }

  /**
   * Send message to queue
   * @param {Object} messageData - Message payload
   */
  async sendMessage(messageData) {
    try {
      const message = {
        body: messageData,
        messageId: messageData.messageId || require('uuid').v4(),
        contentType: 'application/json',
        timeToLive: 24 * 60 * 60 * 1000, // 24 hours
        applicationProperties: {
          eventType: messageData.eventType,
          userId: messageData.userId,
          timestamp: new Date().toISOString(),
          instanceId: process.env.INSTANCE_ID || `instance-${process.pid}`,
          source: 'user-onboarding-system',
          environment: process.env.NODE_ENV || 'development'
        }
      };

      if (this.sender) {
        await this.sender.sendMessages(message);
        console.log(`Message sent to queue: ${messageData.eventType} for user ${messageData.userId}`);
      } else {
        // Fallback: log message if Service Bus not configured
        console.log('Service Bus not configured. Message would be sent:', message);
      }
    } catch (error) {
      console.error('Failed to send message to queue:', error);
      throw error;
    }
  }

  /**
   * Send user registration event
   */
  async sendUserRegistrationEvent(user) {
    const messageData = {
      eventType: 'USER_REGISTERED',
      messageId: require('uuid').v4(),
      userId: user.id,
      timestamp: new Date().toISOString(),
      data: {
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        status: user.status
      }
    };

    await this.sendMessage(messageData);
  }

  /**
   * Send user approval event
   */
  async sendUserApprovalEvent(user, approvedBy) {
    const messageData = {
      eventType: 'USER_APPROVED',
      messageId: require('uuid').v4(),
      userId: user.id,
      timestamp: new Date().toISOString(),
      data: {
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        approvedBy: approvedBy.id,
        approverUsername: approvedBy.username
      }
    };

    await this.sendMessage(messageData);
  }

  /**
   * Send user rejection event
   */
  async sendUserRejectionEvent(user, rejectedBy, reason) {
    const messageData = {
      eventType: 'USER_REJECTED',
      messageId: require('uuid').v4(),
      userId: user.id,
      timestamp: new Date().toISOString(),
      data: {
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        rejectedBy: rejectedBy.id,
        rejecterUsername: rejectedBy.username,
        reason: reason
      }
    };

    await this.sendMessage(messageData);
  }

  /**
   * Send password reset event
   */
  async sendPasswordResetEvent(user) {
    const messageData = {
      eventType: 'PASSWORD_RESET_REQUESTED',
      messageId: require('uuid').v4(),
      userId: user.id,
      timestamp: new Date().toISOString(),
      data: {
        username: user.username,
        email: user.email
      }
    };

    await this.sendMessage(messageData);
  }

  /**
   * Close Service Bus connection
   */
  async close() {
    try {
      if (this.sender) {
        await this.sender.close();
      }
      if (this.client) {
        await this.client.close();
      }
      console.log('Service Bus connection closed');
    } catch (error) {
      console.error('Error closing Service Bus connection:', error);
    }
  }

  /**
   * Create message receiver for processing events
   */
  createReceiver() {
    if (!this.client) {
      throw new Error('Service Bus client not initialized');
    }
    return this.client.createReceiver(this.queueName);
  }
}

// Singleton instance
const messageQueueService = new MessageQueueService();

// Initialize on module load
messageQueueService.initialize().catch(error => {
  console.error('Failed to initialize message queue service:', error);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await messageQueueService.close();
});

process.on('SIGTERM', async () => {
  await messageQueueService.close();
});

module.exports = messageQueueService;