const state = { page: 'home' };
let rpTipoAtual = 'add';

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const res = await fetch('/api/me');
    if (!res.ok) return location.href = '/';
    const me = await res.json();
    document.getElementById('username').textContent = me.username;
    if (me.isAdmin) document.getElementById('admin-link').classList.remove('hidden');
  } catch { return location.href = '/'; }

  document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => setPage(btn.dataset.page));
  });
  document.getElementById('logout').onclick = async () => {
    await fetch('/auth/logout', { method: 'POST' });
    location.href = '/';
  };

  await setPage('home');
});

function setPage(p) {
  state.page = p;
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.querySelector(`[data-view="${p}"]`)?.classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === p));
  
  // Atualiza a borda e cor ativa na sidebar
  document.querySelectorAll('.nav-btn').forEach(b => {
    if (b.classList.contains('active')) {
      b.classList.add('border-blue-500', 'text-white', 'bg-white/5');
      b.classList.remove('border-transparent', 'text-[#94a3b8]');
    } else {
      b.classList.remove('border-blue-500', 'text-white', 'bg-white/5');
      b.classList.add('border-transparent', 'text-[#94a3b8]');
    }
  });

  const loaders = { home: loadHome, mochila: loadMochila, loja: loadLoja, historico: loadHistorico, minigames: loadMinigames };
  loaders[p]?.();
}

async function loadHome() {
  const [perfil, hist] = await Promise.all([api('/perfil'), api('/historico?limit=5')]);
  document.getElementById('saldo').textContent = perfil.bolsinha;
  document.getElementById('total-itens').textContent = perfil.totalItens;
  document.getElementById('faltas').textContent = perfil.faltas;
  const el = document.getElementById('ultimas');
  el.innerHTML = hist.rps.map(t => `
    <div class="flex justify-between border-b border-white/5 pb-2">
      <span class="text-[#94a3b8] text-xs">${new Date(t.data).toLocaleString('pt-BR')}</span>
      <span class="${t.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'} font-medium">
        ${t.tipo === 'add' ? '+' : '-'}${t.valor} RP
      </span>
    </div>`).join('') || '<p class="text-[#94a3b8] italic text-xs">Nenhuma transação registrada.</p>';
}

function gerenciarRP(tipo) {
  rpTipoAtual = tipo;
  document.getElementById('rp-valor').value = '';
  document.getElementById('rp-motivo').value = '';
  
  const title = document.getElementById('modal-rp-title');
  const btn = document.getElementById('btn-salvar-rp');

  if (tipo === 'add') {
    title.textContent = 'Minde RPs';
    btn.textContent = 'Adicionar';
    btn.className = 'px-6 py-2 rounded-lg text-sm font-medium bg-[#059669] text-white hover:bg-[#10b981] transition-colors';
  } else {
    title.textContent = 'Adios RPs';
    btn.textContent = 'Remover';
    btn.className = 'px-6 py-2 rounded-lg text-sm font-medium bg-[#b91c1c] text-white hover:bg-[#dc2626] transition-colors';
  }

  document.getElementById('modal-rp').classList.remove('hidden');
  document.getElementById('modal-rp').classList.add('flex');
}

function fecharModalRP() {
  document.getElementById('modal-rp').classList.add('hidden');
  document.getElementById('modal-rp').classList.remove('flex');
}

async function salvarRP() {
  const valor = Number(document.getElementById('rp-valor').value);
  const descricao = document.getElementById('rp-motivo').value;

  if (isNaN(valor) || valor <= 0) return toast('Digite uma quantidade válida.', 'error');
  if (!descricao || descricao.trim().length < 3) return toast('Descreva o motivo.', 'error');

  try {
    const res = await api('/rp', {
      method: 'POST',
      body: JSON.stringify({ valor, descricao, tipo: rpTipoAtual })
    });
    toast(`Agora você tem ${res.bolsinha} RP!`, 'success');
    fecharModalRP();
    loadHome();
  } catch (e) { toast(e.message, 'error'); }
}

async function loadMochila() {
  const data = await api('/mochila');
  document.getElementById('espacos').textContent = `${data.espacosOcupados}/${data.maxEspacos}`;
  const grupos = data.grupos;
  const todos = [];
  for (const cat of ['normal', 'pesado', 'leve']) {
    for (const [nome, info] of Object.entries(grupos[cat])) {
      todos.push({ nome, qtd: info.qtd, item: info.item, categoria: cat });
    }
  }
  document.getElementById('mochila-grid').innerHTML = todos.map(t => `
    <div class="bg-black/20 rounded-lg p-5 border border-white/5 hover:border-white/10 transition flex flex-col">
      <div class="flex justify-between items-start mb-2">
        <h4 class="font-medium text-white text-sm">${t.nome} <span class="text-blue-400">x${t.qtd}</span></h4>
        <span class="text-[10px] px-2 py-0.5 rounded bg-white/5 text-[#94a3b8] uppercase tracking-wider">${t.categoria}</span>
      </div>
      <p class="text-xs text-[#94a3b8] flex-1 leading-relaxed">${t.item.descricao || ''}</p>
      <button class="bg-white/5 hover:bg-white/10 text-white border border-white/10 font-medium py-2 rounded-lg mt-4 w-full text-xs transition-colors" onclick="usarItem('${t.nome.replace(/'/g,"\\'")}')">Usar Item</button>
    </div>`).join('') || '<p class="text-[#94a3b8] italic text-sm">Sua mochila está vazia.</p>';
}

async function usarItem(nome) {
  try {
    await api('/mochila/usar', { method: 'POST', body: JSON.stringify({ itemNome: nome }) });
    toast(`Você usou ${nome}!`, 'success');
    loadMochila();
  } catch (e) { toast(e.message, 'error'); }
}

async function loadLoja() {
  const { permanentes, mes, especiais } = await api('/loja');
  
  const render = (arr, el) => el.innerHTML = arr.map(item => {
    const isLimit = item.limiteAtingido;
    const btnClass = isLimit 
      ? 'bg-white/5 text-[#94a3b8] cursor-not-allowed border-white/5' 
      : 'bg-blue-600 hover:bg-blue-500 text-white';
    const btnText = isLimit ? 'Limite Atingido' : 'Comprar';
    const onClick = isLimit ? '' : `onclick="comprar(${item.id})"`;

    return `
    <div class="bg-black/20 rounded-lg border border-white/5 flex flex-col h-[280px] hover:border-white/10 transition group">
      <div class="p-5 flex-1 flex flex-col overflow-hidden">
        <div class="flex justify-between items-start gap-2 mb-2">
          <h4 class="font-serif text-base text-white leading-tight">${item.nome}</h4>
          <span class="bg-blue-500/10 text-blue-400 text-xs font-semibold px-2 py-1 rounded border border-blue-500/20 whitespace-nowrap">${item.preco} RP</span>
        </div>
        <div class="flex flex-wrap gap-1 mb-3">
          ${item.peso === 'leve' ? '<span class="text-[9px] uppercase font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded border border-emerald-400/20">Leve</span>' : ''}
          ${item.peso === 'pesado' ? '<span class="text-[9px] uppercase font-bold text-orange-400 bg-orange-400/10 px-1.5 py-0.5 rounded border border-orange-400/20">Pesado</span>' : ''}
          ${item.limite ? `<span class="text-[9px] uppercase font-bold text-[#94a3b8] bg-white/5 px-1.5 py-0.5 rounded border border-white/10">Limite: ${item.limite}</span>` : ''}
        </div>
        <p class="text-xs text-[#94a3b8] flex-1 overflow-y-auto scroll-fino pr-2 leading-relaxed">${item.descricao || 'Sem descrição.'}</p>
        ${item.restricoes ? `<div class="mt-3 bg-red-900/20 text-red-300 text-[10px] p-2 rounded border border-red-900/30"><strong>Restrição:</strong> ${item.restricoes}</div>` : ''}
      </div>
      <div class="p-4 border-t border-white/5 bg-black/20 rounded-b-lg">
        <button class="w-full font-medium py-2 rounded-lg transition-colors border border-transparent ${btnClass}" ${onClick} ${isLimit ? 'disabled' : ''}>
          ${btnText}
        </button>
      </div>
    </div>`;
  }).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-3">Nenhum item disponível.</p>';
  
  render(permanentes, document.getElementById('loja-permanentes'));
  render(especiais || [], document.getElementById('loja-especiais'));
  render(mes, document.getElementById('loja-mes'));
}

async function comprar(id) {
  try {
    await api('/loja/comprar', { method: 'POST', body: JSON.stringify({ itemId: id }) });
    toast('Compra realizada!', 'success');
    loadLoja();
  } catch (e) { toast(e.message, 'error'); }
}

async function loadHistorico() {
  const { rps, itens } = await api('/historico?limit=25');

  document.getElementById('hist-rp').innerHTML = rps.map(t => `
    <div class="border-b border-white/5 pb-3">
      <div class="flex justify-between">
        <span class="text-[#94a3b8] text-xs">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="${t.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'} font-medium">${t.tipo === 'add' ? '+' : '-'}${t.valor} RP</span>
      </div>
      <p class="text-[#cbd5e1] mt-1 text-sm">${t.descricao}</p>
      <p class="text-[10px] text-[#94a3b8] mt-1">Saldo: ${t.saldo} RP</p>
    </div>`).join('') || '<p class="text-[#94a3b8] italic text-xs">Nenhuma movimentação de RP.</p>';

  document.getElementById('hist-itens').innerHTML = itens.map(t => {
    const isUso = String(t.acao || '').toLowerCase() === 'uso';
    const badgeColor = isUso
      ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
      : 'bg-white/5 text-[#94a3b8]';

    return `
    <div class="border-b border-white/5 pb-3">
      <div class="flex justify-between">
        <span class="text-[#94a3b8] text-xs">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="text-[10px] px-2 py-0.5 rounded uppercase tracking-wider ${badgeColor}">${isUso ? 'Uso' : t.acao}</span>
      </div>
      <p class="text-white mt-1 text-sm">${isUso ? `Usou: ${t.item}` : t.item}</p>
      <p class="text-[10px] text-[#94a3b8] mt-1">
        ${t.preco ? `Gasto: ${t.preco} RP · ` : ''}Saldo: ${t.saldo_rp ?? 0} RP
      </p>
    </div>`;
  }).join('') || '<p class="text-[#94a3b8] italic text-xs">Nenhum item registrado.</p>';
}

async function loadMinigames() {
  const games = await api('/minigames');
  document.getElementById('minigames-grid').innerHTML = games.map(g => `
    <div class="bg-black/20 rounded-lg p-5 border border-white/5">
      <h4 class="font-serif text-white">${g.nome}</h4>
      <p class="text-xs text-[#94a3b8] mt-2 leading-relaxed">${g.descricao}</p>
      <div class="mt-4 flex gap-2 items-center">
        <input type="number" id="bet-${g.id}" min="${g.minAposta}" max="${g.maxAposta}" value="${g.minAposta}" class="bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 w-20 text-sm text-white focus:outline-none focus:border-blue-500">
        <button class="bg-blue-600 hover:bg-blue-500 text-white font-medium py-1.5 rounded-lg flex-1 text-sm transition-colors" onclick="jogar('${g.id}')">Jogar</button>
      </div>
    </div>`).join('');
}

async function jogar(gameId) {
  const aposta = Number(document.getElementById('bet-' + gameId).value);
  try {
    const res = await api('/minigames/jogar', { method: 'POST', body: JSON.stringify({ gameId, aposta }) });
    toast(res.mensagem, res.ganhou ? 'success' : 'error');
  } catch (e) { toast(e.message, 'error'); }
}
