const express = require('express');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');
const router = express.Router();

router.get('/health', (req, res) => res.json({ ok: true }));
router.get('/projects', (req, res) => res.json(db.prepare('SELECT * FROM projects ORDER BY id').all()));
router.get('/skills', (req, res) => res.json(db.prepare('SELECT * FROM skills ORDER BY id').all()));
router.get('/experience', (req, res) => res.json(db.prepare('SELECT * FROM experience ORDER BY sort_order, id').all()));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { error: 'Too many messages. Please try again later.' } });
router.post('/messages', limiter, (req, res) => {
  const body = req.body || {};
  if (body.website) return res.status(201).json({ ok: true }); // hidden field filled in: a bot
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');
  const [name, email, subject, message] = ['name', 'email', 'subject', 'message'].map((k) => clean(body[k]));
  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 ||
      !subject || subject.length > 150 || message.length < 10 || message.length > 3000) {
    return res.status(400).json({ error: 'Please fill in every field correctly (message: at least 10 characters).' });
  }
  db.prepare('INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)').run(name, email, subject, message);
  res.status(201).json({ ok: true });
});
module.exports = router;
