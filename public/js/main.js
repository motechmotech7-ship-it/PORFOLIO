const $ = (s) => document.querySelector(s);
// textContent only: database text is never treated as HTML.
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
async function load(url, box, render) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error();
    const data = await res.json();
    box.replaceChildren();
    if (data.length) render(data, box); else box.textContent = 'Nothing here yet.';
  } catch {
    box.textContent = 'Could not load this section. Please refresh.';
  }
}

load('/api/skills', $('#skill-list'), (skills, box) => {
  const groups = {};
  skills.forEach((s) => (groups[s.category] ||= []).push(s.name));
  for (const [category, names] of Object.entries(groups)) {
    const card = el('article', '', 'card');
    card.append(el('h3', category), el('p', names.join(' · ')));
    box.append(card);
  }
});

load('/api/experience', $('#experience-list'), (items, box) => {
  items.forEach((x) => {
    const card = el('article', '', 'card');
    card.append(el('h3', x.role), el('p', `${x.organisation} · ${x.period}`, 'muted'), el('p', x.description));
    box.append(card);
  });
});

load('/api/projects', $('#project-list'), (projects, box) => {
  const techs = (p) => p.technologies.split(',').map((t) => t.trim()).filter(Boolean);
  const show = (filter) => {
    box.replaceChildren();
    projects.filter((p) => filter === 'All' || techs(p).includes(filter)).forEach((p) => {
      const card = el('article', '', 'card');
      if (p.image) {
        const img = el('img');
        img.src = p.image; img.alt = `Screenshot of ${p.title}`; img.loading = 'lazy';
        card.append(img);
      }
      card.append(el('h3', p.title), el('p', p.description), el('p', p.technologies, 'muted'));
      for (const [url, label] of [[p.live_url, 'Live site'], [p.github_url, 'GitHub']]) {
        if (!url) continue;
        const a = el('a', label, 'btn alt');
        a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        card.append(a);
      }
      box.append(card);
    });
  };
  ['All', ...new Set(projects.flatMap(techs))].forEach((name, i) => {
    const b = el('button', name);
    b.setAttribute('aria-pressed', i === 0);
    b.onclick = () => {
      $('#filters').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      show(name);
    };
    $('#filters').append(b);
  });
  show('All');
});

$('#contact-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target, status = $('#status'), button = form.querySelector('button');
  button.disabled = true;
  status.textContent = 'Sending...';
  try {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();
    status.textContent = res.ok ? 'Thank you. Your message has been sent.' : data.error;
    if (res.ok) form.reset();
  } catch {
    status.textContent = 'Network problem. Please try again.';
  }
  button.disabled = false;
});

$('#menu').onclick = () => $('#menu').setAttribute('aria-expanded', $('#links').classList.toggle('open'));
$('#links').addEventListener('click', (e) => { if (e.target.tagName === 'A') $('#links').classList.remove('open'); });
$('#theme').onclick = () => {
  const dark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
};
