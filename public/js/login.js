document.querySelector('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/admin/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
  });
  if (res.ok) location.href = '/admin';
  else document.querySelector('#status').textContent = (await res.json()).error;
});
