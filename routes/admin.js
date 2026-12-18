const express = require('express');
const { get, all, run } = require('../database/database');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    const totalComplaints = await get('SELECT COUNT(*) AS total FROM complaints');
    const openComplaints = await get('SELECT COUNT(*) AS total FROM complaints WHERE status != ? AND status != ?', ['Resolved', 'Closed']);
    const resolvedComplaints = await get('SELECT COUNT(*) AS total FROM complaints WHERE status = ?', ['Resolved']);
    const pendingUsers = await get('SELECT COUNT(*) AS total FROM users WHERE is_active = 1');

    const byCategory = await all('SELECT category, COUNT(*) AS total FROM complaints GROUP BY category ORDER BY total DESC');
    const byStatus = await all('SELECT status, COUNT(*) AS total FROM complaints GROUP BY status ORDER BY total DESC');

    res.json({
      totals: {
        totalComplaints: totalComplaints.total,
        openComplaints: openComplaints.total,
        resolvedComplaints: resolvedComplaints.total,
        activeUsers: pendingUsers.total,
      },
      byCategory,
      byStatus,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Failed to load dashboard stats' });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    const users = await all('SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC');
    res.json(users);
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

router.patch('/users/:id/toggle-status', requireAdmin, async (req, res) => {
  try {
    const user = await get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const newStatus = user.is_active === 1 ? 0 : 1;
    await run('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, req.params.id]);

    res.json({ message: 'User status updated', is_active: newStatus });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ message: 'Failed to update user status' });
  }
});

router.patch('/complaints/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status, note } = req.body;
    if (!status) return res.status(400).json({ message: 'Status is required' });

    const complaint = await get('SELECT * FROM complaints WHERE id = ?', [req.params.id]);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });

    await run('UPDATE complaints SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, req.params.id]);
    await run('INSERT INTO complaint_updates (complaint_id, user_id, message) VALUES (?, ?, ?)', [complaint.id, req.session.user.id, note || `Status updated to ${status}.`]);

    const userId = complaint.user_id;
    await run('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)', [userId, complaint.id, `Your complaint #${complaint.id} status is now ${status}.`]);

    res.json({ message: 'Complaint status updated', status });
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ message: 'Failed to update complaint status' });
  }
});

module.exports = router;
