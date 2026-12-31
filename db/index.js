// Uses the SQLite that is built into Node, so there is nothing to compile.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const file = process.env.DB_PATH || path.join(__dirname, 'portfolio.db');
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new DatabaseSync(file);
db.exec('PRAGMA journal_mode = WAL');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// Run several changes together: all succeed, or none do.
db.transaction = (work) => () => {
  db.exec('BEGIN');
  try { work(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
};
module.exports = db;
