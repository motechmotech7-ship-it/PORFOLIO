const $ = (s) => document.querySelector(s);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const forms = {
  projects: ['title', 'description', 'technologies', 'live_url', 'github_url', 'image'],
  skills: ['name', 'category'],
  experience: ['role', 'organisation', 'period', 'description', 'sort_order'],
};
let csrf = '';

async function api(url, method = 'GET', body) {
  const res = await fetch('/admin/api' + url, { method, body, headers: { 'x-csrf-token': csrf } });
  if (res.status === 401) location.href = '/admin/login';
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
const run = async (action) => {
  try { $('#status').textContent = ''; await action(); } catch (e) { $('#status').textContent = e.message; }
};
const button = (text, onClick) => {
  const b = el('button', text);
  b.type = 'button';
  b.onclick = () => run(onClick);
  return b;
};

async function showItems(table) {
  const items = await (await fetch('/api/' + table)).json();
  const form = el('form', '', 'card');
  const heading = el('h3', 'Add new');
  form.append(heading);
  let editing = null;
  for (const name of forms[table]) {
    const label = el('label', name.replace('_', ' '));
    const input = el(name === 'description' ? 'textarea' : 'input');
    input.name = name;
    if (name === 'image') { input.type = 'file'; input.accept = 'image/jpeg,image/png,image/webp'; }
    label.append(input);
    form.append(label);
  }
  form.append(el('button', 'Save', 'btn'));
  form.onsubmit = (e) => {
    e.preventDefault();
    run(async () => {
      await api(`/${table}${editing ? '/' + editing : ''}`, editing ? 'PUT' : 'POST', new FormData(form));
      await showItems(table);
    });
  };
  const list = items.map((item) => {
    const card = el('article', '', 'card');
    card.append(
      el('h3', item.title || item.name || item.role),
      button('Edit', () => {
        editing = item.id;
        heading.textContent = 'Edit item';
        forms[table].forEach((n) => { if (n !== 'image') form.elements[n].value = item[n] ?? ''; });
        form.scrollIntoView();
      }),
      button('Delete', async () => {
        if (!confirm('Delete this item?')) return;
        await api(`/${table}/${item.id}`, 'DELETE');
        await showItems(table);
      }),
    );
    return card;
  });
  $('#panel').replaceChildren(form, ...list);
}

async function showMessages() {
  const messages = await api('/messages');
  $('#panel').replaceChildren(...messages.map((m) => {
    const card = el('article', '', 'card');
    card.append(
      el('h3', `${m.is_read ? '' : '● New: '}${m.subject}`),
      el('p', `${m.name} <${m.email}> · ${m.created_at} UTC`, 'muted'),
      el('p', m.message),
      button('Mark as read', async () => { await api('/messages/' + m.id, 'PATCH'); await showMessages(); }),
      button('Delete', async () => {
        if (!confirm('Delete this message?')) return;
        await api('/messages/' + m.id, 'DELETE');
        await showMessages();
      }),
    );
    return card;
  }));
  if (!messages.length) $('#panel').textContent = 'No messages yet.';
}

run(async () => {
  csrf = (await api('/token')).csrf;
  ['messages', ...Object.keys(forms)].forEach((name) => {
    $('#tabs').append(button(name, () => (name === 'messages' ? showMessages() : showItems(name))));
  });
  await showMessages();
});
$('#logout').onclick = () => run(async () => { await api('/logout', 'POST'); location.href = '/admin/login'; });
