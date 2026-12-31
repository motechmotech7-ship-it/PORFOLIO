// Keeps login sessions in SQLite, so they survive a server restart.
const { Store } = require('express-session');
const db = require('./index');

module.exports = class SqliteStore extends Store {
  get(sid, cb) {
    try {
      const row = db.prepare('SELECT data FROM sessions WHERE sid = ? AND expires > ?').get(sid, Date.now());
      cb(null, row ? JSON.parse(row.data) : null);
    } catch (e) { cb(e); }
  }
  set(sid, session, cb) {
    try {
      const expires = session.cookie.expires ? new Date(session.cookie.expires).getTime() : Date.now() + 7200000;
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
      db.prepare('INSERT OR REPLACE INTO sessions (sid, data, expires) VALUES (?, ?, ?)').run(sid, JSON.stringify(session), expires);
      cb?.(null);
    } catch (e) { cb?.(e); }
  }
  destroy(sid, cb) {
    try { db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid); cb?.(null); } catch (e) { cb?.(e); }
  }
};
