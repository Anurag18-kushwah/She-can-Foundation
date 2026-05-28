const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { authMiddleware } = require('../middleware/auth');

router.post('/', (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message)
    return res.status(400).json({ error: 'Name, email and message are required' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: 'Invalid email address' });
  let user_id = null;
  const token = req.cookies?.token;
  if (token) {
    try { const { JWT_SECRET } = require('../middleware/auth'); const jwt = require('jsonwebtoken'); const d = jwt.verify(token, JWT_SECRET); user_id = d.id; } catch {}
  }
  const result = db.prepare('INSERT INTO messages (name, email, subject, message, user_id) VALUES (?, ?, ?, ?, ?)').run(name, email, subject || null, message, user_id);
  res.status(201).json({ message: 'Message sent successfully', id: result.lastInsertRowid });
});

router.get('/mine', authMiddleware, (req, res) => {
  const messages = db.prepare('SELECT id, name, email, subject, message, status, created_at FROM messages WHERE user_id = ?').all(req.user.id);
  res.json(messages);
});

module.exports = router;
