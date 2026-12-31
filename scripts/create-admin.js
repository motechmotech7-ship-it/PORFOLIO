// Creates the admin account, or changes its password.
require('dotenv').config({ quiet: true });
const bcrypt = require('bcryptjs');
const db = require('../db');

const { ADMIN_USERNAME: user, ADMIN_PASSWORD: pass } = process.env;
if (!user || !pass || pass.length < 10) {
  console.error('Set ADMIN_USERNAME and ADMIN_PASSWORD (10 or more characters) in .env first.');
  process.exit(1);
}
db.transaction(() => {
  db.prepare('DELETE FROM users').run();
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(user, bcrypt.hashSync(pass, 12));
  db.prepare('DELETE FROM sessions').run();
})();
console.log(`Admin "${user}" saved. You can now remove ADMIN_PASSWORD from .env.`);
