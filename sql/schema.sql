-- Azure SQL Database Schema for User Onboarding Approval System
-- Run these commands in your Azure SQL Database

-- Create Users table with onboarding status
CREATE TABLE Users (
    id INT IDENTITY(1,1) PRIMARY KEY,
    username NVARCHAR(50) UNIQUE NOT NULL,
    email NVARCHAR(255) UNIQUE NOT NULL,
    passwordHash NVARCHAR(255) NOT NULL,
    firstName NVARCHAR(100) NOT NULL,
    lastName NVARCHAR(100) NOT NULL,
    status NVARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    isActive BIT DEFAULT 1,
    createdAt DATETIME2 DEFAULT GETDATE(),
    updatedAt DATETIME2 DEFAULT GETDATE(),
    approvedAt DATETIME2 NULL,
    approvedBy INT NULL,
    rejectionReason NVARCHAR(500) NULL,
    FOREIGN KEY (approvedBy) REFERENCES Users(id)
);

-- Create indexes for better performance
CREATE INDEX IX_Users_Username ON Users(username);
CREATE INDEX IX_Users_Email ON Users(email);
CREATE INDEX IX_Users_IsActive ON Users(isActive);

-- Create UserRoles table (for future role-based access)
CREATE TABLE UserRoles (
    id INT IDENTITY(1,1) PRIMARY KEY,
    roleName NVARCHAR(50) UNIQUE NOT NULL,
    description NVARCHAR(255),
    createdAt DATETIME2 DEFAULT GETDATE()
);

-- Insert default roles
INSERT INTO UserRoles (roleName, description) VALUES 
('Admin', 'System administrator with full access'),
('Manager', 'Manager who can approve user onboarding requests'),
('User', 'Standard user with basic access');

-- Create UserRoleAssignments table (many-to-many relationship)
CREATE TABLE UserRoleAssignments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    userId INT NOT NULL,
    roleId INT NOT NULL,
    assignedAt DATETIME2 DEFAULT GETDATE(),
    assignedBy INT,
    FOREIGN KEY (userId) REFERENCES Users(id),
    FOREIGN KEY (roleId) REFERENCES UserRoles(id),
    FOREIGN KEY (assignedBy) REFERENCES Users(id),
    UNIQUE(userId, roleId)
);

-- Create OnboardingRequests table (for the approval system)
CREATE TABLE OnboardingRequests (
    id INT IDENTITY(1,1) PRIMARY KEY,
    userId INT NOT NULL,
    requestedRoleId INT NOT NULL,
    status NVARCHAR(20) DEFAULT 'Pending', -- Pending, Approved, Rejected
    reason NVARCHAR(500),
    requestedAt DATETIME2 DEFAULT GETDATE(),
    reviewedAt DATETIME2 NULL,
    reviewedBy INT NULL,
    reviewComments NVARCHAR(500) NULL,
    FOREIGN KEY (userId) REFERENCES Users(id),
    FOREIGN KEY (requestedRoleId) REFERENCES UserRoles(id),
    FOREIGN KEY (reviewedBy) REFERENCES Users(id)
);

-- Create indexes for OnboardingRequests
CREATE INDEX IX_OnboardingRequests_Status ON OnboardingRequests(status);
CREATE INDEX IX_OnboardingRequests_UserId ON OnboardingRequests(userId);
CREATE INDEX IX_OnboardingRequests_RequestedAt ON OnboardingRequests(requestedAt);

-- Create audit log table for tracking changes
CREATE TABLE AuditLog (
    id INT IDENTITY(1,1) PRIMARY KEY,
    tableName NVARCHAR(50) NOT NULL,
    recordId INT NOT NULL,
    operation NVARCHAR(20) NOT NULL, -- INSERT, UPDATE, DELETE
    oldValues NVARCHAR(MAX) NULL,
    newValues NVARCHAR(MAX) NULL,
    changedBy INT NULL,
    changedAt DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (changedBy) REFERENCES Users(id)
);

-- Create event log table for message queue events
CREATE TABLE EventLog (
    id INT IDENTITY(1,1) PRIMARY KEY,
    eventType NVARCHAR(50) NOT NULL,
    userId INT NULL,
    eventData NVARCHAR(MAX) NULL,
    createdAt DATETIME2 DEFAULT GETDATE(),
    processedAt DATETIME2 NULL,
    FOREIGN KEY (userId) REFERENCES Users(id)
);

-- Create indexes for event log
CREATE INDEX IX_EventLog_EventType ON EventLog(eventType);
CREATE INDEX IX_EventLog_UserId ON EventLog(userId);
CREATE INDEX IX_EventLog_CreatedAt ON EventLog(createdAt);

-- Sample data (optional - for testing)
-- Note: You'll need to run the application to create users with properly hashed passwords
-- INSERT INTO Users (username, email, passwordHash, firstName, lastName) VALUES 
-- ('admin', 'admin@company.com', 'hashed_password_here', 'Admin', 'User');

PRINT 'Database schema created successfully!';