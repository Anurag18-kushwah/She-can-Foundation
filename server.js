const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const rateLimit = require('express-rate-limit');
const db = require('./models/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({ origin: true, credentials: true }));

const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 30, message: { error: 'Too many requests' } });
const contactLimiter = rateLimit({ windowMs: 60*1000, max: 10, message: { error: 'Too many submissions' } });

app.use(express.static(path.join(__dirname, '..', 'frontend', 'public')));

app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/contact', contactLimiter, require('./routes/contact'));
app.use('/api/donations', require('./routes/donations'));
app.use('/api/admin', require('./routes/admin'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Init DB then start server
db.init().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🌸 She Can Foundation running at http://localhost:${PORT}`);
    console.log(`   Admin login: admin@shecan.org / Admin@123\n`);
  });
}).catch(err => {
  console.error('Failed to initialize DB:', err);
  process.exit(1);
});
