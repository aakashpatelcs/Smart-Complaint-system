const express = require('express');
const { all, run } = require('../database/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const notifications = await all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [req.session.user.id]);
    res.json(notifications);
  } catch (error) {
    console.error('Fetch notifications error:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    await run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Read notification error:', error);
    res.status(500).json({ message: 'Failed to update notification' });
  }
});

module.exports = router;
