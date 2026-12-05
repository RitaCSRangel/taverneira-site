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
    <div class="flex justify-between border-b pb-1">
      <span>${new Date(t.data).toLocaleString('pt-BR')}</span>
      <span class="${t.tipo === 'add' ? 'text-green-600' : 'text-red-600'} font-semibold">
        ${t.tipo === 'add' ? '+' : '-'}${t.valor} RP
      </span>
    </div>`).join('') || '<p class="text-slate-400">Nenhuma transação.</p>';
}

// --- Lógica do Modal de RP ---
function gerenciarRP(tipo) {
  rpTipoAtual = tipo;
  
  // Limpa os campos
  document.getElementById('rp-valor').value = '';
  document.getElementById('rp-motivo').value = '';
  
  const title = document.getElementById('modal-rp-title');
  const btn = document.getElementById('btn-salvar-rp');

  // Muda a cor e o texto dependendo da ação
  if (tipo === 'add') {
    title.textContent = 'Adicionar RPs';
    btn.textContent = 'Adicionar';
    btn.className = 'bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition';
  } else {
    title.textContent = 'Remover RPs';
    btn.textContent = 'Remover';
    btn.className = 'bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition';
  }

  // Mostra o modal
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
// -----------------------------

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
    <div class="card">
      <div class="flex justify-between items-start">
        <h4 class="font-semibold">${t.nome} <span class="text-slate-400">x${t.qtd}</span></h4>
        <span class="text-xs px-2 py-1 rounded bg-slate-100 uppercase">${t.categoria}</span>
      </div>
      <p class="text-sm text-slate-500 mt-1">${t.item.descricao || ''}</p>
      <button class="btn-primary mt-3 text-sm" onclick="usarItem('${t.nome.replace(/'/g,"\\'")}')">Usar</button>
    </div>`).join('') || '<p class="text-slate-400">Mochila vazia.</p>';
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
  
  const render = (arr, el) => el.innerHTML = arr.map(item => `
    <div class="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[320px] transition hover:shadow-md">
      <div class="p-5 flex-1 flex flex-col overflow-hidden">
        <div class="flex justify-between items-start gap-2 mb-2">
          <h4 class="font-bold text-lg text-slate-800 leading-tight">${item.nome}</h4>
          <span class="bg-purple-100 text-purple-800 text-sm font-bold px-2 py-1 rounded-md whitespace-nowrap">${item.preco} RP</span>
        </div>
        <div class="flex flex-wrap gap-1 mb-3">
          ${item.peso === 'leve' ? '<span class="text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">Leve</span>' : ''}
          ${item.peso === 'pesado' ? '<span class="text-[10px] uppercase font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">Pesado</span>' : ''}
        </div>
        <p class="text-sm text-slate-600 flex-1 overflow-y-auto scroll-fino pr-2">${item.descricao || 'Sem descrição.'}</p>
        ${item.restricoes ? `<div class="mt-3 bg-amber-50 text-amber-800 text-xs p-2 rounded border border-amber-100"><strong>⚠ Restrição:</strong> ${item.restricoes}</div>` : ''}
      </div>
      <div class="p-4 border-t border-slate-100 bg-slate-50 rounded-b-xl">
        <button class="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition" onclick="comprar(${item.id})">Comprar</button>
      </div>
    </div>`).join('') || '<p class="text-slate-400">Nenhum item disponível.</p>';
  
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
    <div class="border-b pb-2">
      <div class="flex justify-between">
        <span class="text-slate-500">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="${t.tipo === 'add' ? 'text-green-600' : 'text-red-600'} font-bold">${t.tipo === 'add' ? '+' : '-'}${t.valor} RP</span>
      </div>
      <p class="text-slate-600">${t.descricao}</p>
      <p class="text-xs text-slate-400">Saldo: ${t.saldo} RP</p>
    </div>`).join('') || '<p class="text-slate-400">Nada.</p>';

  document.getElementById('hist-itens').innerHTML = itens.map(t => `
    <div class="border-b pb-2">
      <div class="flex justify-between">
        <span class="text-slate-500">${new Date(t.data).toLocaleString('pt-BR')}</span>
        <span class="text-xs px-2 py-1 rounded bg-slate-100 uppercase">${t.acao}</span>
      </div>
      <p class="text-slate-700"><strong>${t.item}</strong></p>
      ${t.preco ? `<p class="text-xs">Gasto: ${t.preco} RP | Saldo: ${t.saldo_rp} RP</p>` : ''}
    </div>`).join('') || '<p class="text-slate-400">Nada.</p>';
}

async function loadMinigames() {
  const games = await api('/minigames');
  document.getElementById('minigames-grid').innerHTML = games.map(g => `
    <div class="card">
      <h4 class="font-bold text-lg">${g.nome}</h4>
      <p class="text-sm text-slate-500 mt-1">${g.descricao}</p>
      <div class="mt-3 flex gap-2 items-center">
        <input type="number" id="bet-${g.id}" min="${g.minAposta}" max="${g.maxAposta}" value="${g.minAposta}" class="border rounded px-3 py-2 w-24">
        <button class="btn-primary" onclick="jogar('${g.id}')">Jogar</button>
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
