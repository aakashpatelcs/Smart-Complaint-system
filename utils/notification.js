const { db, run } = require('../database/database');

async function createNotification(userId, complaintId, message) {
  await run('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)', [userId, complaintId, message]);
  return { success: true };
}

async function getNotifications(userId) {
  return db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [userId]);
}

module.exports = {
  createNotification,
  getNotifications,
};
