const MESES = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

document.addEventListener('DOMContentLoaded', async () => {
  const res = await fetch('/api/me');
  if (!res.ok) return location.href = '/';
  const me = await res.json();
  if (!me.isAdmin) return location.href = '/dashboard.html';

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('[data-tab-view]').forEach(v => v.classList.add('hidden'));
      document.querySelector(`[data-tab-view="${btn.dataset.tab}"]`).classList.remove('hidden');
      
      document.querySelectorAll('.tab-btn').forEach(b => {
        b.className = 'tab-btn px-4 py-2 rounded-t-lg font-bold text-stone-400 hover:text-stone-200 transition border-b-2 border-transparent';
      });
      btn.className = 'tab-btn px-4 py-2 rounded-t-lg font-bold text-amber-500 bg-stone-800 border-b-2 border-amber-500';

      if (btn.dataset.tab === 'transacoes') carregarTransacoes();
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
    <tr class="hover:bg-stone-700/50 transition">
      <td class="p-4 font-bold text-stone-200">
        ${j.username} ${j.isAdmin ? '<span class="text-[10px] ml-1 bg-amber-900 text-amber-300 px-1.5 py-0.5 rounded border border-amber-700 uppercase">GM</span>' : ''}
      </td>
      <td class="p-4 text-center font-bold text-amber-500">${j.bolsinha}</td>
      <td class="p-4 text-center text-stone-400">${j.totalItens}</td>
      <td class="p-4 text-center text-red-400 font-bold">${j.faltas}</td>
      <td class="p-4 text-center space-x-1 whitespace-nowrap">
        <button class="text-xs px-2 py-1 bg-emerald-900/50 text-emerald-400 border border-emerald-800 rounded hover:bg-emerald-800" onclick="ajustarRP('${j.id}', 'add')">+ RP</button>
        <button class="text-xs px-2 py-1 bg-red-900/50 text-red-400 border border-red-800 rounded hover:bg-red-800" onclick="ajustarRP('${j.id}', 'remove')">− RP</button>
        <button class="text-xs px-2 py-1 bg-amber-900/50 text-amber-400 border border-amber-800 rounded hover:bg-amber-800" onclick="marcarFalta('${j.id}', 1)">+ Falta</button>
        <button class="text-xs px-2 py-1 bg-stone-700 text-stone-300 border border-stone-600 rounded hover:bg-stone-600" onclick="marcarFalta('${j.id}', -1)">− Falta</button>
        
        <!-- Botão de tornar/remover Admin -->
        <button class="text-xs px-2 py-1 ${j.isAdmin ? 'bg-amber-600 text-white border-amber-500' : 'bg-stone-800 text-stone-400 border-stone-600 hover:bg-stone-700'} border rounded ml-2 transition" onclick="toggleAdmin('${j.id}', ${!j.isAdmin})" title="${j.isAdmin ? 'Remover Admin' : 'Tornar Admin'}">👑</button>
        
        <!-- Botão de Excluir -->
        <button class="text-xs px-2 py-1 bg-red-900 text-red-300 border border-red-700 rounded hover:bg-red-700 transition" onclick="deletarJogador('${j.id}', '${j.username}')" title="Excluir Jogador">🗑️</button>
      </td>
    </tr>`).join('');
}

// NOVO: Alternar permissão de Admin
async function toggleAdmin(userId, isAdmin) {
  const res = await fetch(`/admin/players/${userId}/admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isAdmin })
  });
  
  if (!res.ok) {
    const data = await res.json();
    return toast(data.error || 'Erro ao alterar permissão', 'error');
  }
  
  toast('Permissão atualizada!', 'success');
  carregarDashboard();
}

// NOVO: Excluir Jogador
async function deletarJogador(userId, username) {
  if (!confirm(`Tem CERTEZA que deseja excluir o aventureiro "${username}"?\n\nIsso apagará permanentemente todos os RPs, itens e históricos dele.`)) {
    return;
  }

  const res = await fetch(`/admin/players/${userId}`, { method: 'DELETE' });
  
  if (!res.ok) {
    const data = await res.json();
    return toast(data.error || 'Erro ao excluir jogador', 'error');
  }

  toast('Aventureiro excluído com sucesso.', 'success');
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
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, isAdmin })
  });

  if (!res.ok) {
    const data = await res.json();
    return toast(data.error || 'Erro ao criar jogador', 'error');
  }

  document.getElementById('modal-jogador').classList.add('hidden');
  document.getElementById('modal-jogador').classList.remove('flex');
  toast('Ficha criada com sucesso!', 'success');
  carregarDashboard();
}

async function carregarTransacoes() {
  const t = await fetch('/admin/transactions?limit=30').then(r => r.json());
  document.getElementById('tabela-transacoes').innerHTML = t.map(tx => `
    <tr class="hover:bg-stone-700/50 transition">
      <td class="p-4 text-stone-400 whitespace-nowrap">${new Date(tx.data).toLocaleString('pt-BR')}</td>
      <td class="p-4 font-bold text-stone-200">${tx.username}</td>
      <td class="p-4">
        <span class="text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider border ${tx.tipo === 'add' ? 'bg-emerald-900/30 text-emerald-400 border-emerald-800' : 'bg-red-900/30 text-red-400 border-red-800'}">
          ${tx.tipo === 'add' ? 'Adição' : 'Remoção'}
        </span>
      </td>
      <td class="p-4 text-stone-400 max-w-xs truncate" title="${tx.descricao}">${tx.descricao}</td>
      <td class="p-4 text-right font-bold ${tx.tipo === 'add' ? 'text-emerald-400' : 'text-red-400'}">
        ${tx.tipo === 'add' ? '+' : '-'}${tx.valor} RP
      </td>
      <td class="p-4 text-right text-stone-500">${tx.saldo} RP</td>
    </tr>`).join('') || '<tr><td colspan="6" class="p-6 text-center text-stone-500 italic">O livro caixa está vazio.</td></tr>';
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

let itensCache = [];
async function carregarItens() {
  const data = await fetch('/admin/itens').then(r => r.json());
  itensCache = [
    ...data.permanentes.map(i => ({ ...i, _cat: 'Permanente' })), 
    ...(data.especiais || []).map(i => ({ ...i, _cat: 'Especial' })),
    ...data.mes.map(i => ({ ...i, _cat: 'Do Mês' }))
  ];

  document.getElementById('tabela-itens').innerHTML = itensCache.map(i => `
    <tr class="hover:bg-stone-700/50 transition">
      <td class="p-4 font-bold text-stone-200">${i.nome}</td>
      <td class="p-4 text-center font-bold text-amber-500">${i.preco} RP</td>
      <td class="p-4 text-center text-stone-400 uppercase text-xs">${i.peso || 'normal'}</td>
      <td class="p-4 text-center text-stone-300 font-bold">${i.limite ? i.limite : '-'}</td>
      <td class="p-4 text-center text-stone-300">${i._cat}</td>
      <td class="p-4 text-center text-stone-400">${i._cat === 'Do Mês' ? (MESES[i.mes] || 'Todos') : '-'}</td>
      <td class="p-4 text-center space-x-1">
        <button class="text-xs px-2 py-1 bg-stone-700 text-stone-300 border border-stone-600 rounded hover:bg-stone-600" onclick="editarItem(${i.id})">✏️</button>
        <button class="text-xs px-2 py-1 bg-red-900/50 text-red-400 border border-red-800 rounded hover:bg-red-800" onclick="deletarItem(${i.id})">🗑️</button>
      </td>
    </tr>`).join('');
}

function novoItem() {
  document.getElementById('modal-title').textContent = 'Forjar Novo Item';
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
