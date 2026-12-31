require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const session = require('express-session');
const SqliteStore = require('./db/session-store');

const production = process.env.NODE_ENV === 'production';
const secret = process.env.SESSION_SECRET;
if (production && (!secret || secret.length < 32)) throw new Error('Set SESSION_SECRET (32+ characters).');

const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'));
fs.mkdirSync(uploadDir, { recursive: true });

const app = express();
if (production) app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: production ? [] : null } } }));
app.use(express.json({ limit: '20kb' }));

app.get('/robots.txt', (req, res) => {
  res.type('text').send(`User-agent: *\nDisallow: /admin\n${process.env.SITE_URL ? `Sitemap: ${process.env.SITE_URL}/sitemap.xml\n` : ''}`);
});
app.get('/sitemap.xml', (req, res) => {
  const url = (process.env.SITE_URL || 'http://localhost:3000').replace(/[<>&"']/g, '');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}/</loc></url></urlset>`);
});
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadDir));
app.use('/api', require('./routes/api'));
app.use(session({
  store: new SqliteStore(),
  secret: secret || 'development-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: production, maxAge: 2 * 60 * 60 * 1000 },
}));
app.use(require('./routes/admin')(uploadDir));

app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'views', '404.html')));
app.use((err, req, res, next) => {
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Image is too large (maximum 2 MB).' });
  if (err.status && err.status < 500) return res.status(err.status).json({ error: 'Invalid request.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
});
module.exports = app;
