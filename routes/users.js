const express = require('express');
const { get, all } = require('../database/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', requireAuth, async (req, res) => {
  try {
    const user = await get('SELECT id, name, email, role, is_active FROM users WHERE id = ?', [req.session.user.id]);
    res.json({ user });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

router.get('/students', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    const students = await all('SELECT id, name, email, is_active FROM users WHERE role = ? ORDER BY name ASC', ['student']);
    res.json(students);
  } catch (error) {
    console.error('Students fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch students' });
  }
});

module.exports = router;
