const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { adminMiddleware } = require('../middleware/auth');

router.use(adminMiddleware);

router.get('/stats', (req, res) => {
  const users = db.prepare("SELECT COUNT(*) as count FROM users WHERE role='user'").all()[0] || { count: 0 };
  const messages = db.prepare('SELECT COUNT(*) as count FROM messages').all()[0] || { count: 0 };
  const unread = db.prepare("SELECT COUNT(*) as count FROM messages WHERE status='unread'").all()[0] || { count: 0 };
  const donations = db.prepare('SELECT COALESCE(SUM(amount),0) as total, COUNT(*) as count FROM donations').all()[0] || { total: 0, count: 0 };
  const recentMessages = db.prepare('SELECT id,name,email,subject,status,created_at FROM messages ORDER BY rowid DESC LIMIT 5').all();
  const recentDonations = db.prepare('SELECT id,name,email,amount,cause,created_at FROM donations ORDER BY rowid DESC LIMIT 5').all();
  res.json({ users: users.count, messages: messages.count, unreadMessages: unread.count, totalDonations: donations.total, donationCount: donations.count, recentMessages, recentDonations });
});

router.get('/messages', (req, res) => {
  res.json(db.prepare('SELECT id,name,email,subject,message,status,created_at FROM messages ORDER BY rowid DESC').all());
});

router.patch('/messages/:id', (req, res) => {
  const { status } = req.body;
  if (!['read','unread'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare('UPDATE messages SET status=? WHERE id=?').run(status, req.params.id);
  res.json({ message: 'Updated' });
});

router.delete('/messages/:id', (req, res) => {
  db.prepare('DELETE FROM messages WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

router.get('/donations', (req, res) => {
  res.json(db.prepare('SELECT id,name,email,amount,cause,created_at FROM donations ORDER BY rowid DESC').all());
});

router.get('/users', (req, res) => {
  res.json(db.prepare('SELECT id,name,email,role,created_at FROM users ORDER BY rowid DESC').all());
});

router.delete('/users/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  db.prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
