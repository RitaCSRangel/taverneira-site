const MESES = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
let itensCache = [];
let jogadorMochilaAtual = null;
let todosItensLista = [];

document.addEventListener('DOMContentLoaded', async () => {
  const res = await fetch('/api/me');
  if (!res.ok) return location.href = '/';
  const me = await res.json();
  if (!me.isAdmin) return location.href = '/dashboard.html';

  document.getElementById('logout').onclick = async () => {
    await fetch('/auth/logout', { method: 'POST' });
    location.href = '/';
  };

  // Configura as abas da Taverna
  document.querySelectorAll('.tab-btn-tav').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('[data-tab-view]').forEach(v => v.classList.add('hidden'));
      document.querySelector(`[data-tab-view="${btn.dataset.tab}"]`).classList.remove('hidden');
      
      document.querySelectorAll('.tab-btn-tav').forEach(b => {
        b.className = 'tab-btn-tav px-6 py-2 rounded-lg font-medium text-sm text-[#94a3b8] hover:text-white bg-white/5 hover:bg-white/10 transition';
      });
      btn.className = 'tab-btn-tav px-6 py-2 rounded-lg font-medium text-sm text-white bg-blue-600 transition';

      if (btn.dataset.tab === 'transacoes') carregarTransacoes();
      if (btn.dataset.tab === 'itens') carregarItens();
    };
  });

  await carregarDashboard();
  await carregarItens();
});

async function carregarDashboard() {
  const d = await fetch('/admin/dashboard').then(r => r.json());
  document.getElementById('res-jog').textContent = d.resumo.totalJogadores;
  document.getElementById('res-rp').textContent = d.resumo.totalRP;
  document.getElementById('res-itens').textContent = d.resumo.totalItens;

  document.getElementById('tabela-jogadores').innerHTML = d.jogadores.map(j => `
    <tr class="hover:bg-white/5 transition" oncontextmenu="abrirMenuContexto(event, 'jogador_tabela', ${j.id})">
      <td class="p-3 font-medium text-white text-sm">
        ${j.username} ${j.isAdmin ? '<span class="text-[9px] ml-2 bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/30 uppercase tracking-wider">GM</span>' : ''}
      </td>
      <td class="p-3 text-center text-blue-400 font-semibold text-sm">${j.bolsinha}</td>
      <td class="p-3 text-center text-[#94a3b8] text-sm">${j.totalItens}</td>
      <td class="p-3 text-center text-red-400 font-medium text-sm">${j.faltas}</td>
      <td class="p-3 text-center space-x-1 whitespace-nowrap">
        <button class="text-xs px-2 py-1 bg-white/5 text-emerald-400 border border-white/10 rounded hover:bg-emerald-400/10 transition" onclick="ajustarRP('${j.id}', 'add')">+ RP</button>
        <button class="text-xs px-2 py-1 bg-white/5 text-red-400 border border-white/10 rounded hover:bg-red-400/10 transition" onclick="ajustarRP('${j.id}', 'remove')">− RP</button>
        <button class="text-xs px-2 py-1 bg-white/5 text-orange-400 border border-white/10 rounded hover:bg-orange-400/10 transition" onclick="marcarFalta('${j.id}', 1)">+ Falta</button>
        <button class="text-xs px-2 py-1 bg-white/5 text-[#94a3b8] border border-white/10 rounded hover:bg-white/10 transition" onclick="marcarFalta('${j.id}', -1)">− Falta</button>
        
        <button class="text-xs px-2 py-1 bg-white/5 text-blue-400 border border-white/10 rounded hover:bg-blue-400/10 ml-2 transition" onclick="abrirMochila('${j.id}', '${j.username}')" title="Ver Mochila">Mochila</button>
        <button class="text-xs px-2 py-1 ${j.isAdmin ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-white/5 text-[#94a3b8] border-white/10 hover:bg-white/10'} border rounded transition" onclick="toggleAdmin('${j.id}', ${!j.isAdmin})" title="${j.isAdmin ? 'Remover Admin' : 'Tornar Admin'}">Admin</button>
        <button class="text-xs px-2 py-1 bg-white/5 text-red-400 border border-white/10 rounded hover:bg-red-400/10 transition" onclick="deletarJogador('${j.id}', '${j.username}')" title="Excluir Jogador">Excluir</button>
      </td>
    </tr>`).join('');
}

async function abrirMochila(userId, username) {
  jogadorMochilaAtual = userId;
  document.getElementById('mochila-title').textContent = `Mochila de ${username}`;
  
  const data = await fetch(`/admin/players/${userId}/inventory`).then(r => r.json());
  
  todosItensLista = [
    ...(data.itensDisponiveis.permanentes || []).map(i => ({...i, _cat: 'Perm'})),
    ...(data.itensDisponiveis.especiais || []).map(i => ({...i, _cat: 'Esp'})),
    ...(data.itensDisponiveis.mes || []).map(i => ({...i, _cat: 'Mês'}))
  ];
  
  document.getElementById('add-item-select').innerHTML = '<option value="" class="bg-gray-800">Selecione um item para adicionar...</option>' + 
    todosItensLista.map(i => `<option value="${i.id}" class="bg-gray-800">${i.nome} (${i.preco} RP)</option>`).join('');

  renderizarMochilaAdmin(data.mochila);
  
  document.getElementById('modal-mochila').classList.remove('hidden');
  document.getElementById('modal-mochila').classList.add('flex');
}

function renderizarMochilaAdmin(mochila) {
  if (mochila.length === 0) {
    document.getElementById('mochila-lista').innerHTML = '<p class="text-[#94a3b8] italic text-center py-4 text-sm">Mochila vazia.</p>';
    return;
  }

  const agrupados = {};
  mochila.forEach(entry => {
    const nome = entry.item.nome;
    if (!agrupados[nome]) {
      agrupados[nome] = { qtd: 0, item: entry.item };
    }
    agrupados[nome].qtd++;
  });

  document.getElementById('mochila-lista').innerHTML = Object.values(agrupados).map(grupo => `
    <div class="flex justify-between items-center bg-black/20 p-3 rounded-lg border border-white/5">
      <div>
        <p class="font-medium text-white text-sm">${grupo.item.nome} <span class="text-blue-400">x${grupo.qtd}</span></p>
        <p class="text-[10px] text-[#94a3b8] mt-1 uppercase tracking-wider">${grupo.item.peso} | ${grupo.item.preco} RP</p>
      </div>
      <button class="text-xs px-3 py-1 bg-red-400/10 text-red-400 border border-red-400/20 rounded hover:bg-red-400/20 transition" onclick="removerItemMochila('${grupo.item.nome.replace(/'/g, "\\'")}')">Remover 1</button>
    </div>
  `).join('');
}

async function adicionarItemMochila() {
  const itemId = document.getElementById('add-item-select').value;
  if (!itemId) return toast('Selecione um item primeiro.', 'error');

  const res = await fetch(`/admin/players/${jogadorMochilaAtual}/inventory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemId })
  });
  
  if (!res.ok) return toast('Erro ao adicionar item.', 'error');
  
  const data = await res.json();
  renderizarMochilaAdmin(data.mochila);
  carregarDashboard();
  toast('Item adicionado!', 'success');
}

async function removerItemMochila(itemName) {
  if (!confirm(`Remover 1 unidade de "${itemName}" da mochila?`)) return;

  const res = await fetch(`/admin/players/${jogadorMochilaAtual}/inventory/remove`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ itemName })
  });
  
  if (!res.ok) return toast('Erro ao remover item.', 'error');
  
  const data = await res.json();
  renderizarMochilaAdmin(data.mochila);
  carregarDashboard();
  toast('Item removido!', 'success');
}

async function carregarTransacoes() {
  const t = await fetch('/admin/transactions?limit=30').then(r => r.json());
  document.getElementById('tabela-transacoes').innerHTML = t.map(tx => `
    <tr class="hover:bg-white/5 transition" oncontextmenu="abrirMenuContexto(event, 'transacao', ${tx.id})">
      <td class="p-3 text-[#94a3b8] text-xs whitespace-nowrap">${new Date(tx.data).toLocaleString('pt-BR')}</td>
      <td class="p-3 font-medium text-white text-sm">${tx.username}</td>
      <td class="p-3">
        <span class="text-[9px] px-2 py-1 rounded font-bold uppercase tracking-wider border ${tx.tipo === 'add' ? 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20' : 'bg-red-400/10 text-red-400 border-red-400/20'}">
          ${tx.tipo === 'add' ? 'Adição' : 'Remoção'}
        </span>
      </td>
      <td class="p-3 text-[#94a3b8] text-sm max-w-xs truncate" title="${tx.descricao}">${tx.descricao}</td>
      <td class="p-3 text-right font-semibold ${tx.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'} text-sm">
        ${tx.tipo === 'add' ? '+' : '-'}${tx.valor} RP
      </td>
      <td class="p-3 text-right text-[#94a3b8] text-sm">${tx.saldo} RP</td>
      <td class="p-3 text-center">
        <button class="text-xs px-2 py-1 bg-white/5 text-red-400 border border-white/10 rounded hover:bg-red-400/10 transition" onclick="deletarTransacao(${tx.id})" title="Excluir">Excluir</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="7" class="p-6 text-center text-[#94a3b8] italic text-sm">O histórico está vazio.</td></tr>';
}

async function deletarTransacao(id) {
  if (!confirm('Tem certeza que deseja apagar esta transação do histórico?\n\nAtenção: O saldo do jogador NÃO será alterado, isso apenas apaga o registro.')) return;

  const res = await fetch(`/admin/transactions/${id}`, { method: 'DELETE' });
  
  if (!res.ok) {
    const err = await res.json();
    return toast(err.error || 'Erro ao excluir', 'error');
  }
  
  toast('Transação excluída!', 'success');
  carregarTransacoes();
  carregarDashboard();
}

async function toggleAdmin(userId, isAdmin) {
  const res = await fetch(`/admin/players/${userId}/admin`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isAdmin })
  });
  if (!res.ok) return toast('Erro ao alterar permissão', 'error');
  toast('Permissão atualizada!', 'success');
  carregarDashboard();
}

async function deletarJogador(userId, username) {
  if (!confirm(`Tem CERTEZA que deseja excluir o aventureiro "${username}"?\n\nIsso apagará permanentemente todos os RPs, itens e históricos dele.`)) return;
  const res = await fetch(`/admin/players/${userId}`, { method: 'DELETE' });
  if (!res.ok) return toast('Erro ao excluir jogador', 'error');
  toast('Jogador excluído com sucesso.', 'success');
  carregarDashboard();
}

function novoJogador() {
  document.getElementById('j-nome').value = '';
  document.getElementById('j-senha').value = '';
  document.getElementById('j-admin').checked = false;
  document.getElementById('modal-jogador').classList.remove('hidden');
  document.getElementById('modal-jogador').classList.add('flex');
}

async function salvarJogador() {
  const username = document.getElementById('j-nome').value;
  const password = document.getElementById('j-senha').value;
  const isAdmin = document.getElementById('j-admin').checked;
  if (!username || !password) return toast('Preencha nome e senha.', 'error');

  const res = await fetch('/admin/players', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, isAdmin })
  });

  if (!res.ok) {
    const data = await res.json();
    return toast(data.error || 'Erro ao criar jogador', 'error');
  }
  document.getElementById('modal-jogador').classList.add('hidden');
  toast('Jogador criado com sucesso!', 'success');
  carregarDashboard();
}

async function ajustarRP(userId, tipo) {
  const valor = prompt(`Quantidade de RP para ${tipo === 'add' ? 'adicionar' : 'remover'}:`);
  if (!valor) return;
  const motivo = prompt('Motivo:') || 'Ajuste do Mestre';
  await fetch('/admin/rp', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, valor, motivo, tipo })
  });
  toast('Saldo atualizado', 'success');
  carregarDashboard();
  if (!document.querySelector('[data-tab-view="transacoes"]').classList.contains('hidden')) carregarTransacoes();
}

async function marcarFalta(userId, delta) {
  await fetch('/admin/faltas', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, delta })
  });
  carregarDashboard();
}

function toggleMesField() {
  const isMes = document.getElementById('f-tipo').value === 'mes';
  document.getElementById('f-mes').classList.toggle('hidden', !isMes);
}

async function carregarItens() {
  const data = await fetch('/admin/itens').then(r => r.json());
  itensCache = [
    ...data.permanentes.map(i => ({ ...i, _cat: 'Permanente' })), 
    ...(data.especiais || []).map(i => ({ ...i, _cat: 'Especial' })),
    ...data.mes.map(i => ({ ...i, _cat: 'Do Mês' }))
  ];

  document.getElementById('tabela-itens').innerHTML = itensCache.map(i => `
    <tr class="hover:bg-white/5 transition">
      <td class="p-3 font-medium text-white text-sm">${i.nome}</td>
      <td class="p-3 text-center text-blue-400 font-semibold text-sm">${i.preco} RP</td>
      <td class="p-3 text-center text-[#94a3b8] uppercase text-[10px] tracking-wider">${i.peso || 'normal'}</td>
      <td class="p-3 text-center text-white text-sm">${i.limite ? i.limite : '-'}</td>
      <td class="p-3 text-center text-[#94a3b8] text-sm">${i._cat}</td>
      <td class="p-3 text-center text-[#94a3b8] text-sm">${i._cat === 'Do Mês' ? (MESES[i.mes] || 'Todos') : '-'}</td>
      <td class="p-3 text-center space-x-2">
        <button class="text-xs px-2 py-1 bg-white/5 text-white border border-white/10 rounded hover:bg-white/10 transition" onclick="editarItem(${i.id})">Editar</button>
        <button class="text-xs px-2 py-1 bg-white/5 text-red-400 border border-white/10 rounded hover:bg-red-400/10 transition" onclick="deletarItem(${i.id})">Excluir</button>
      </td>
    </tr>`).join('');
}

function novoItem() {
  document.getElementById('modal-title').textContent = 'Criar Item';
  ['f-id','f-nome','f-preco','f-limite','f-desc','f-restr'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('f-tipo').value = 'permanentes';
  document.getElementById('f-mes').value = new Date().getMonth() + 1;
  toggleMesField();
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal').classList.add('flex');
}

function editarItem(id) {
  const item = itensCache.find(i => String(i.id) === String(id));
  if (!item) return;
  document.getElementById('modal-title').textContent = 'Editar Item';
  document.getElementById('f-id').value = item.id;
  document.getElementById('f-nome').value = item.nome;
  document.getElementById('f-preco').value = item.preco;
  document.getElementById('f-limite').value = item.limite || '';
  
  if (item._cat === 'Especial') document.getElementById('f-tipo').value = 'especiais';
  else if (item._cat === 'Do Mês') document.getElementById('f-tipo').value = 'mes';
  else document.getElementById('f-tipo').value = 'permanentes';

  document.getElementById('f-mes').value = item.mes || (new Date().getMonth() + 1);
  document.getElementById('f-peso').value = item.peso || 'normal';
  document.getElementById('f-desc').value = item.descricao || '';
  document.getElementById('f-restr').value = item.restricoes || '';
  toggleMesField();
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modal').classList.add('flex');
}

async function salvarItem() {
  const id = document.getElementById('f-id').value;
  const tipo = document.getElementById('f-tipo').value;
  const mes = tipo === 'mes' ? Number(document.getElementById('f-mes').value) : null;
  const limiteInput = document.getElementById('f-limite').value;
  
  const payload = {
    nome: document.getElementById('f-nome').value,
    preco: Number(document.getElementById('f-preco').value),
    limite: limiteInput ? Number(limiteInput) : null,
    tipo,
    mes,
    peso: document.getElementById('f-peso').value,
    tipoItem: 'geral',
    descricao: document.getElementById('f-desc').value,
    restricoes: document.getElementById('f-restr').value || null
  };
  
  const url = id ? `/admin/itens/${id}` : '/admin/itens';
  const method = id ? 'PUT' : 'POST';
  
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!res.ok) {
    const data = await res.json();
    return toast(data.error || 'Erro ao salvar item', 'error');
  }
  
  document.getElementById('modal').classList.add('hidden');
  toast(id ? 'Item atualizado' : 'Item criado', 'success');
  carregarItens();
}

async function deletarItem(id) {
  if (!confirm('Excluir este item?')) return;
  await fetch(`/admin/itens/${id}`, { method: 'DELETE' });
  toast('Item excluído', 'success');
  carregarItens();
}