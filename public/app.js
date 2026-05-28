async function api(url, method = 'GET', body) {
    const opts = {method, headers: {'Content-Type': 'application/json'}};
      if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}

function notify(elId, message, type = 'danger') {
  const el = document.getElementById(elId);
  el.className = `alert alert-${type}`;
  el.textContent = message;
  el.classList.remove('d-none');
}

async function logout() {
  await api('/api/logout', 'POST');
  location.href = '/';
}

function ruDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}