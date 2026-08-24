const db = require('../config/db');

// Get current user's notifications
const getNotifications = async (req, res) => {
  try {
    const list = await db.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 AND is_read = false
       ORDER BY created_at DESC 
       LIMIT 100`,
      [req.user.id]
    );
    res.json(list.rows);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error listing notifications' });
  }
};

// Mark a single notification as read
const markAsRead = async (req, res) => {
  const { id } = req.params;

  try {
    // Check if notification exists and belongs to user
    const checkRes = await db.query('SELECT * FROM notifications WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await db.query('UPDATE notifications SET is_read = true WHERE id = $1', [id]);
    res.json({ message: 'Notification marked as read.' });

  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Server error marking notification as read' });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [req.user.id]);
    res.json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Server error marking notifications' });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
