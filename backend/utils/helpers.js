const db = require('../config/db');

/**
 * Creates an audit log in the database
 */
const createAuditLog = async (userId, role, action, resourceType, resourceId, description) => {
  try {
    await db.query(
      `INSERT INTO audit_logs (user_id, role, action, resource_type, resource_id, description) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, role, action, resourceType, resourceId, description]
    );
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
};

/**
 * Creates a notification in the database
 */
const createNotification = async (userId, message, type, referenceId = null) => {
  try {
    await db.query(
      `INSERT INTO notifications (user_id, message, type, reference_id) 
       VALUES ($1, $2, $3, $4)`,
      [userId, message, type, referenceId]
    );
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

module.exports = {
  createAuditLog,
  createNotification
};
