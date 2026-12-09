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
  
  // Estilo base para o toast
  el.className = 'fixed bottom-6 right-6 px-6 py-3 rounded-lg shadow-2xl border z-50 text-white font-medium transition-all duration-300 glass animate-enter';
  
  // Remove classes antigas de cor
  el.classList.remove('text-emerald-400', 'text-red-400');
  
  if (type === 'error') {
    el.classList.add('border-red-500/50', 'text-red-200');
    el.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.2)';
  } else if (type === 'success') {
    el.classList.add('border-emerald-500/50', 'text-emerald-200');
    el.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.2)';
  } else {
    el.classList.add('border-white/20', 'text-white');
    el.style.boxShadow = '0 8px 32px 0 rgba(0, 0, 0, 0.4)';
  }
  
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 3000);
}
