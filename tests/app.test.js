const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-'));
Object.assign(process.env, { DB_PATH: path.join(dir, 'test.db'), UPLOAD_DIR: path.join(dir, 'uploads'), NODE_ENV: 'test',
  ADMIN_USERNAME: 'tester', ADMIN_PASSWORD: 'a-long-test-password' });
require('../db/init');
require('../scripts/create-admin');
const app = require('../app');
let server, base;
before(() => new Promise((done) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; done(); }); }));
after(() => server.close());
const json = (url, body, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });

test('public pages and API respond', async () => {
  for (const url of ['/', '/api/health', '/api/projects', '/api/skills', '/api/experience', '/files/cv.pdf', '/robots.txt', '/sitemap.xml']) {
    assert.strictEqual((await fetch(base + url)).status, 200, url);
  }
  assert.strictEqual((await fetch(base + '/nothing')).status, 404);
});
test('contact form validates and saves', async () => {
  assert.strictEqual((await json('/api/messages', { name: 'A' })).status, 400);
  assert.strictEqual((await json('/api/messages', { name: 'Ada', email: 'ada@example.com', subject: 'Hi', message: 'I need a website.' })).status, 201);
});
test('admin is protected, and login, CSRF, editing and upload checks work', async () => {
  assert.strictEqual((await fetch(base + '/admin/api/messages')).status, 401);
  assert.strictEqual((await json('/admin/api/login', { username: 'tester', password: 'wrong' })).status, 401);
  const login = await json('/admin/api/login', { username: 'tester', password: 'a-long-test-password' });
  assert.strictEqual(login.status, 200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const get = async (url) => (await fetch(base + url, { headers: { cookie } })).json();
  assert.strictEqual((await get('/admin/api/messages')).length, 1);
  const { csrf } = await get('/admin/api/token');
  const skill = { name: 'SQLite', category: 'Databases' };
  assert.strictEqual((await json('/admin/api/skills', skill, { cookie })).status, 403);
  const form = (data) => { const f = new FormData(); Object.entries(data).forEach(([k, v]) => f.append(k, v)); return f; };
  const send = (url, data) => fetch(base + url, { method: 'POST', headers: { cookie, 'x-csrf-token': csrf }, body: form(data) });
  assert.strictEqual((await send('/admin/api/skills', skill)).status, 201);
  const fake = new Blob(['<script>'], { type: 'image/png' });
  assert.strictEqual((await send('/admin/api/projects', { title: 'T', description: 'D', image: fake })).status, 400);
  assert.strictEqual((await send('/admin/api/projects', { title: 'T', description: 'D', live_url: 'javascript:alert(1)' })).status, 400);
});
