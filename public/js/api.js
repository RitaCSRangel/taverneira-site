async function api(path, opts = {}) {
  const res = await fetch('/api' + path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    credentials: 'same-origin',
    ...opts
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Erro na requisição');
  return res.json();
}

function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  if (!el) return alert(msg);
  el.textContent = msg;
  el.className = 'fixed bottom-6 right-6 px-6 py-3 rounded-lg shadow-2xl border z-50 text-white font-bold transition-all duration-300';
  
  if (type === 'error') el.classList.add('bg-red-900', 'border-red-700');
  else if (type === 'success') el.classList.add('bg-emerald-900', 'border-emerald-700');
  else el.classList.add('bg-stone-800', 'border-stone-600');
  
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 3000);
}
