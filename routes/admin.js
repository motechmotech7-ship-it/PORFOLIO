const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const db = require('../db');

module.exports = (uploadDir) => {
  const router = express.Router();
  const view = (name) => path.join(__dirname, '..', 'views', name);
  const loggedIn = (req, res, next) => (req.session.userId ? next() : res.status(401).json({ error: 'Please log in.' }));
  const csrf = (req, res, next) =>
    req.session.csrf && req.get('x-csrf-token') === req.session.csrf ? next() : res.status(403).json({ error: 'Invalid security token. Reload the page.' });

  router.get('/admin/login', (req, res) => res.sendFile(view('login.html')));
  router.get('/admin', (req, res) => (req.session.userId ? res.sendFile(view('dashboard.html')) : res.redirect('/admin/login')));

  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: { error: 'Too many attempts. Try again later.' } });
  const dummyHash = bcrypt.hashSync('not-a-real-password', 12);
  router.post('/admin/api/login', loginLimiter, (req, res, next) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Enter username and password.' });
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    const ok = bcrypt.compareSync(password, user ? user.password_hash : dummyHash);
    if (!user || !ok) return res.status(401).json({ error: 'Wrong username or password.' });
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.csrf = crypto.randomBytes(32).toString('hex');
      res.json({ ok: true });
    });
  });

  const api = express.Router();
  api.use(loggedIn);
  api.get('/token', (req, res) => res.json({ csrf: req.session.csrf }));
  api.get('/messages', (req, res) => res.json(db.prepare('SELECT * FROM messages ORDER BY id DESC').all()));
  api.post('/logout', csrf, (req, res) => req.session.destroy(() => res.json({ ok: true })));
  api.patch('/messages/:id', csrf, (req, res) => {
    db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });
  api.delete('/messages/:id', csrf, (req, res) => {
    db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
  // Check the first bytes, so a renamed file cannot pass as a picture.
  const looksLike = (b, type) =>
    (type === 'image/jpeg' && b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ||
    (type === 'image/png' && b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) ||
    (type === 'image/webp' && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP');
  const removeImage = (url) => url && fs.rmSync(path.join(uploadDir, path.basename(url)), { force: true });

  const tables = {
    projects: { required: ['title', 'description'], fields: ['title', 'description', 'technologies', 'live_url', 'github_url'] },
    skills: { required: ['name', 'category'], fields: ['name', 'category'] },
    experience: { required: ['role', 'organisation', 'period'], fields: ['role', 'organisation', 'period', 'description', 'sort_order'] },
  };
  for (const [table, { required, fields }] of Object.entries(tables)) {
    const save = (req, res) => {
      const id = req.params.id;
      const old = id && db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
      if (id && !old) return res.status(404).json({ error: 'Item not found.' });
      const values = {};
      for (const f of fields) values[f] = String(req.body?.[f] ?? '').trim().slice(0, 1000);
      if (required.some((f) => !values[f])) return res.status(400).json({ error: `Required: ${required.join(', ')}.` });
      for (const f of ['live_url', 'github_url']) {
        if (values[f] && !/^https?:\/\//i.test(values[f])) return res.status(400).json({ error: 'Links must start with http:// or https://' });
      }
      if ('sort_order' in values) values.sort_order = parseInt(values.sort_order, 10) || 0;
      if (req.file) {
        const ext = types[req.file.mimetype];
        if (!ext || !looksLike(req.file.buffer, req.file.mimetype)) return res.status(400).json({ error: 'Image must be JPG, PNG or WebP.' });
        const name = crypto.randomUUID() + ext;
        fs.writeFileSync(path.join(uploadDir, name), req.file.buffer);
        values.image = `/uploads/${name}`;
        removeImage(old?.image);
      }
      const keys = Object.keys(values);
      if (id) db.prepare(`UPDATE ${table} SET ${keys.map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...values, id });
      else db.prepare(`INSERT INTO ${table} (${keys}) VALUES (${keys.map((k) => '@' + k)})`).run(values);
      res.status(id ? 200 : 201).json({ ok: true });
    };
    const parse = table === 'projects' ? upload.single('image') : upload.none();
    api.post(`/${table}`, csrf, parse, save);
    api.put(`/${table}/:id`, csrf, parse, save);
    api.delete(`/${table}/:id`, csrf, (req, res) => {
      if (table === 'projects') removeImage(db.prepare('SELECT image FROM projects WHERE id = ?').get(req.params.id)?.image);
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
      res.json({ ok: true });
    });
  }
  router.use('/admin/api', api);
  return router;
};
