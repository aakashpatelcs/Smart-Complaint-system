const express = require('express');
const { get, all, run } = require('../database/database');
const { requireAuth, requireStudent } = require('../middleware/auth');
const { detectPriority } = require('../utils/priorityDetector');
const { detectDuplicate } = require('../utils/duplicateDetector');

const router = express.Router();

router.post('/', requireStudent, async (req, res) => {
  try {
    const { title, description, category, location } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ message: 'Title, description, and category are required' });
    }

    const complaintHistory = await all('SELECT id, title, description FROM complaints WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [req.session.user.id]);
    const duplicateResult = detectDuplicate(title, description, complaintHistory);

    const priorityResult = detectPriority(title, description);

    const result = await run(
      'INSERT INTO complaints (user_id, title, description, category, location, priority, duplicate_of, duplicate_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        req.session.user.id,
        title.trim(),
        description.trim(),
        category,
        location || '',
        priorityResult.priority,
        duplicateResult ? duplicateResult.complaint.id : null,
        duplicateResult ? duplicateResult.score : 0,
      ]
    );

    await run('INSERT INTO complaint_updates (complaint_id, user_id, message) VALUES (?, ?, ?)', [result.id, req.session.user.id, 'Complaint submitted successfully.']);

    if (duplicateResult) {
      await run('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)', [req.session.user.id, result.id, `Possible duplicate detected similar to complaint #${duplicateResult.complaint.id}.`]);
    }

    const complaint = await get('SELECT * FROM complaints WHERE id = ?', [result.id]);
    return res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint,
      detectedPriority: priorityResult,
      duplicateWarning: duplicateResult ? { complaintId: duplicateResult.complaint.id, score: duplicateResult.score } : null,
    });
  } catch (error) {
    console.error('Submit complaint error:', error);
    return res.status(500).json({ message: 'Failed to submit complaint' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const rows = req.session.user.role === 'admin'
      ? await all('SELECT c.*, u.name AS student_name FROM complaints c JOIN users u ON u.id = c.user_id ORDER BY c.created_at DESC')
      : await all('SELECT * FROM complaints WHERE user_id = ? ORDER BY created_at DESC', [req.session.user.id]);

    res.json(rows);
  } catch (error) {
    console.error('Get complaints error:', error);
    res.status(500).json({ message: 'Failed to fetch complaints' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const complaint = await get('SELECT c.*, u.name AS student_name FROM complaints c JOIN users u ON u.id = c.user_id WHERE c.id = ?', [req.params.id]);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (req.session.user.role !== 'admin' && complaint.user_id !== req.session.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this complaint' });
    }

    const updates = await all('SELECT cu.*, u.name AS user_name FROM complaint_updates cu JOIN users u ON u.id = cu.user_id WHERE complaint_id = ? ORDER BY cu.created_at ASC', [complaint.id]);
    const feedback = await all('SELECT f.*, u.name AS user_name FROM feedback f JOIN users u ON u.id = f.user_id WHERE complaint_id = ? ORDER BY created_at DESC', [complaint.id]);

    res.json({ complaint, updates, feedback });
  } catch (error) {
    console.error('Get complaint detail error:', error);
    res.status(500).json({ message: 'Failed to fetch complaint detail' });
  }
});

router.post('/:id/feedback', requireStudent, async (req, res) => {
  try {
    const complaintId = Number(req.params.id);
    const { rating, comment } = req.body;

    const complaint = await get('SELECT * FROM complaints WHERE id = ?', [complaintId]);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found' });
    if (complaint.user_id !== req.session.user.id) return res.status(403).json({ message: 'Only complaint owner can add feedback' });

    const result = await run('INSERT INTO feedback (complaint_id, user_id, rating, comment) VALUES (?, ?, ?, ?)', [complaintId, req.session.user.id, Number(rating), comment || '']);

    await run('INSERT INTO notifications (user_id, complaint_id, message) VALUES (?, ?, ?)', [req.session.user.id, complaintId, 'Feedback submitted for this complaint.']);

    res.status(201).json({ message: 'Feedback submitted successfully', id: result.id });
  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({ message: 'Failed to submit feedback' });
  }
});

module.exports = router;
