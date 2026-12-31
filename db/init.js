// Creates the tables and adds starting content (only into empty tables).
require('dotenv').config({ quiet: true });
const db = require('./index');

const empty = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n === 0;
const insert = (table, columns, rows) => {
  if (!empty(table)) return;
  const stmt = db.prepare(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`);
  db.transaction(() => rows.forEach((r) => stmt.run(...r)))();
};

insert('projects', ['title', 'description', 'technologies'], [
  ['Hospital Management System', 'Manages patient records and appointment scheduling.', 'PHP, MySQL'],
  ['Hotel and POS Management System', 'Handles bookings, client records and billing.', 'PHP, MySQL'],
  ['E-commerce Website', 'Online store with product listings and a shopping cart.', 'PHP, MySQL, JavaScript'],
  ['Portfolio Website', 'Search-optimised showcase of projects and skills.', 'HTML, CSS, Bootstrap'],
]);
const skills = {
  'Web Development': ['HTML', 'CSS', 'JavaScript', 'PHP', 'Node.js', 'React', 'Bootstrap', 'Tailwind CSS'],
  Databases: ['MySQL', 'MongoDB', 'Schema Design'],
  'IT Support': ['Computer and printer setup', 'Troubleshooting', 'Wi-Fi and internet', 'User accounts'],
  Tools: ['Git', 'GitHub', 'VS Code', 'XAMPP', 'cPanel', 'Render', 'Vercel'],
};
insert('skills', ['category', 'name'], Object.entries(skills).flatMap(([c, names]) => names.map((n) => [c, n])));
insert('experience', ['role', 'organisation', 'period', 'description', 'sort_order'], [
  ['Computer Instructor and Web Developer', 'Samtech Digitals, Oyo', '2019 – Present', 'Teach computer fundamentals and web development, build client websites and provide IT support.', 1],
  ['Ad-hoc Staff, Business Development', 'Access ARM Pensions Limited, Calabar', 'May 2026 – July 2026', 'Supported administrative and customer-facing duties and maintained client records.', 2],
  ['NYSC Corps Member', 'Cheril Hill Nursery and Primary School / Christian Science College, Calabar', '2025 – 2026', 'Delivered digital literacy classes and supported the school’s IT needs.', 3],
  ['Data Entry Specialist', 'Free Community Based Specialist, Lagos', '2024 – 2025', 'Processed data for community health initiatives.', 4],
  ['Media and Editorial Coordinator', 'RCF, EAUED Chapter, Oyo', '2023 – 2025', 'Managed media production, publishing and digital content.', 5],
]);
console.log('Database ready.');
