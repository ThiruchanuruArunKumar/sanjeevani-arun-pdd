const db = require('../config/db');

// List audit logs (Admin only)
const getAuditLogs = async (req, res) => {
  try {
    const logs = await db.query(
      `SELECT al.*, u.email as user_email 
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.timestamp DESC
       LIMIT 200`
    );
    res.json(logs.rows);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ message: 'Server error listing audit logs.' });
  }
};

module.exports = {
  getAuditLogs
};
