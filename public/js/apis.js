async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    credentials: 'same-origin', // ← já estava, ok
    ...opts
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
  return res.json();
}