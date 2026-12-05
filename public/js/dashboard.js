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
    <div class="flex justify-between border-b border-stone-700 pb-1">
      <span class="text-stone-400">${new Date(t.data).toLocaleString('pt-BR')}</span>
      <span class="${t.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'} font-bold">
        ${t.tipo === 'add' ? '+' : '-'}${t.valor} RP
      </span>
    </div>`).join('') || '<p class="text-stone-500 italic">Nenhuma transação registrada.</p>';
}

function gerenciarRP(tipo) {
  rpTipoAtual = tipo;
  document.getElementById('rp-valor').value = '';
  document.getElementById('rp-motivo').value = '';
  
  const title = document.getElementById('modal-rp-title');
  const btn = document.getElementById('btn-salvar-rp');

  if (tipo === 'add') {
    title.textContent = 'Adicionar RPs';
    title.className = 'text-2xl font-serif font-bold text-emerald-500 mb-6';
    btn.textContent = 'Adicionar';
    btn.className = 'btn-success px-6';
  } else {
    title.textContent = 'Remover RPs';
    title.className = 'text-2xl font-serif font-bold text-red-500 mb-6';
    btn.textContent = 'Remover';
    btn.className = 'btn-danger px-6';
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
    <div class="bg-stone-800 rounded-xl p-5 shadow-lg border border-stone-700 flex flex-col">
      <div class="flex justify-between items-start mb-2">
        <h4 class="font-bold text-stone-100">${t.nome} <span class="text-amber-500">x${t.qtd}</span></h4>
        <span class="text-[10px] px-2 py-1 rounded bg-stone-900 text-stone-400 border border-stone-700 uppercase">${t.categoria}</span>
      </div>
      <p class="text-sm text-stone-400 flex-1">${t.item.descricao || ''}</p>
      <button class="btn-primary mt-4 text-sm" onclick="usarItem('${t.nome.replace(/'/g,"\\'")}')">Usar Item</button>
    </div>`).join('') || '<p class="text-stone-500 italic">Sua mochila está vazia.</p>';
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
    // Verifica se o limite foi atingido
    const isLimit = item.limiteAtingido;
    
    // Define a classe e o texto do botão
    const btnClass = isLimit 
      ? 'bg-stone-700 text-stone-500 cursor-not-allowed border-stone-600' 
      : 'bg-amber-700 hover:bg-amber-600 text-white border-amber-500/30';
    const btnText = isLimit ? 'Limite Atingido' : 'Comprar';
    const onClick = isLimit ? '' : `onclick="comprar(${item.id})"`;

    return `
    <div class="bg-stone-800 rounded-xl shadow-lg border border-stone-700 flex flex-col h-[320px] transition hover:border-amber-600/50">
      <div class="p-5 flex-1 flex flex-col overflow-hidden">
        <div class="flex justify-between items-start gap-2 mb-2">
          <h4 class="font-serif font-bold text-lg text-stone-100 leading-tight">${item.nome}</h4>
          <span class="bg-amber-950 text-amber-500 text-sm font-bold px-2 py-1 rounded border border-amber-900/50 whitespace-nowrap">${item.preco} RP</span>
        </div>
        <div class="flex flex-wrap gap-1 mb-3">
          ${item.peso === 'leve' ? '<span class="text-[10px] uppercase font-bold text-blue-400 bg-blue-950/50 px-2 py-0.5 rounded border border-blue-900">Leve</span>' : ''}
          ${item.peso === 'pesado' ? '<span class="text-[10px] uppercase font-bold text-orange-400 bg-orange-950/50 px-2 py-0.5 rounded border border-orange-900">Pesado</span>' : ''}
          ${item.limite ? `<span class="text-[10px] uppercase font-bold text-stone-400 bg-stone-900 px-2 py-0.5 rounded border border-stone-700">Limite: ${item.limite}</span>` : ''}
        </div>
        <p class="text-sm text-stone-300 flex-1 overflow-y-auto scroll-fino pr-2">${item.descricao || 'Sem descrição.'}</p>
        ${item.restricoes ? `<div class="mt-3 bg-red-950/40 text-red-300 text-xs p-2 rounded border border-red-900/50"><strong>⚠ Restrição:</strong> ${item.restricoes}</div>` : ''}
      </div>
      <div class="p-4 border-t border-stone-700 bg-stone-900/50 rounded-b-xl">
        <button class="w-full font-bold py-2 px-4 rounded-lg transition border ${btnClass}" ${onClick} ${isLimit ? 'disabled' : ''}>
          ${btnText}
        </button>
      </div>
    </div>`;
  }).join('') || '<p class="text-stone-500 italic">Nenhum item à venda.</p>';
  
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
    <div class="border-b border-stone-700 pb-3">
      <div class="flex justify-between">
        <span class="text-stone-500">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="${t.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'} font-bold">${t.tipo === 'add' ? '+' : '-'}${t.valor} RP</span>
      </div>
      <p class="text-stone-300 mt-1">${t.descricao}</p>
      <p class="text-xs text-stone-500 mt-1">Saldo: ${t.saldo} RP</p>
    </div>`).join('') || '<p class="text-stone-500 italic">Nenhuma transação.</p>';

  document.getElementById('hist-itens').innerHTML = itens.map(t => `
    <div class="border-b border-stone-700 pb-3">
      <div class="flex justify-between">
        <span class="text-stone-500">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="text-xs px-2 py-1 rounded bg-stone-900 text-stone-400 border border-stone-700 uppercase">${t.acao}</span>
      </div>
      <p class="text-stone-200 mt-1"><strong>${t.item}</strong></p>
      ${t.preco ? `<p class="text-xs text-stone-500 mt-1">Gasto: ${t.preco} RP | Saldo: ${t.saldo_rp} RP</p>` : ''}
    </div>`).join('') || '<p class="text-stone-500 italic">Nenhum item.</p>';
}

async function loadMinigames() {
  const games = await api('/minigames');
  document.getElementById('minigames-grid').innerHTML = games.map(g => `
    <div class="bg-stone-800 rounded-xl p-5 border border-stone-700">
      <h4 class="font-serif font-bold text-lg text-stone-100">${g.nome}</h4>
      <p class="text-sm text-stone-400 mt-2">${g.descricao}</p>
      <div class="mt-4 flex gap-2 items-center">
        <input type="number" id="bet-${g.id}" min="${g.minAposta}" max="${g.maxAposta}" value="${g.minAposta}" class="border rounded px-3 py-2 w-24">
        <button class="btn-primary flex-1" onclick="jogar('${g.id}')">Jogar</button>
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
