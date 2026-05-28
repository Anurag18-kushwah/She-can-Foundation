const express = require('express');
const router = express.Router();
const db = require('../models/db');

router.post('/', (req, res) => {
  const { name, email, amount, cause, message } = req.body;
  if (!name || !email || !amount)
    return res.status(400).json({ error: 'Name, email and amount are required' });
  if (isNaN(amount) || Number(amount) <= 0)
    return res.status(400).json({ error: 'Amount must be positive' });
  let user_id = null;
  const token = req.cookies?.token;
  if (token) {
    try { const { JWT_SECRET } = require('../middleware/auth'); const jwt = require('jsonwebtoken'); const d = jwt.verify(token, JWT_SECRET); user_id = d.id; } catch {}
  }
  const result = db.prepare('INSERT INTO donations (name, email, amount, cause, message, user_id) VALUES (?, ?, ?, ?, ?, ?)').run(name, email, Number(amount), cause || 'general', message || null, user_id);
  res.status(201).json({ message: 'Thank you for your donation!', id: result.lastInsertRowid });
});

router.get('/stats', (req, res) => {
  const rows = db.prepare('SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count FROM donations').all();
  res.json(rows[0] || { total: 0, count: 0 });
});

module.exports = router;
