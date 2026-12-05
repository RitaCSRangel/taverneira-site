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
      document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('btn-primary'); b.classList.add('btn-ghost'); });
      btn.classList.add('btn-primary'); btn.classList.remove('btn-ghost');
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
    <tr class="border-b hover:bg-slate-50">
      <td class="p-2">${j.username}</td>
      <td class="p-2 text-center font-bold">${j.bolsinha}</td>
      <td class="p-2 text-center">${j.totalItens}</td>
      <td class="p-2 text-center">${j.faltas}</td>
      <td class="p-2 text-center">
        <button class="text-xs px-2 py-1 bg-green-100 rounded mr-1" onclick="ajustarRP('${j.id}', 'add')">+ RP</button>
        <button class="text-xs px-2 py-1 bg-red-100 rounded mr-1" onclick="ajustarRP('${j.id}', 'remove')">− RP</button>
        <button class="text-xs px-2 py-1 bg-amber-100 rounded mr-1" onclick="marcarFalta('${j.id}', 1)">+ Falta</button>
        <button class="text-xs px-2 py-1 bg-slate-100 rounded" onclick="marcarFalta('${j.id}', -1)">− Falta</button>
      </td>
    </tr>`).join('');
}

// NOVO: Carrega o extrato global
async function carregarTransacoes() {
  const t = await fetch('/admin/transactions?limit=30').then(r => r.json());
  document.getElementById('tabela-transacoes').innerHTML = t.map(tx => `
    <tr class="border-b hover:bg-slate-50">
      <td class="p-2 text-slate-500 whitespace-nowrap">${new Date(tx.data).toLocaleString('pt-BR')}</td>
      <td class="p-2 font-semibold">${tx.username}</td>
      <td class="p-2">
        <span class="text-xs px-2 py-1 rounded uppercase ${tx.tipo === 'add' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}">
          ${tx.tipo === 'add' ? 'Adição' : 'Remoção'}
        </span>
      </td>
      <td class="p-2 text-slate-600 max-w-xs truncate" title="${tx.descricao}">${tx.descricao}</td>
      <td class="p-2 text-center font-bold ${tx.tipo === 'add' ? 'text-green-600' : 'text-red-600'}">
        ${tx.tipo === 'add' ? '+' : '-'}${tx.valor} RP
      </td>
      <td class="p-2 text-center text-slate-500">${tx.saldo} RP</td>
    </tr>`).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-400">Nenhuma transação registrada.</td></tr>';
}

async function ajustarRP(userId, tipo) {
  const valor = prompt(`Quantidade de RP para ${tipo === 'add' ? 'adicionar' : 'remover'}:`);
  if (!valor) return;
  const motivo = prompt('Motivo:') || 'Ajuste admin';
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
    <tr class="border-b hover:bg-slate-50">
      <td class="p-2">${i.nome}</td>
      <td class="p-2 text-center">${i.preco} RP</td>
      <td class="p-2 text-center">${i.peso || 'normal'}</td>
      <td class="p-2 text-center">${i._cat}</td>
      <td class="p-2 text-center">${i._cat === 'Do Mês' ? (MESES[i.mes] || 'Todos') : '-'}</td>
      <td class="p-2 text-center">
        <button class="text-xs px-2 py-1 bg-slate-100 rounded mr-1" onclick="editarItem(${i.id})">✏️</button>
        <button class="text-xs px-2 py-1 bg-red-100 rounded" onclick="deletarItem(${i.id})">🗑️</button>
      </td>
    </tr>`).join('');
}

function novoItem() {
  document.getElementById('modal-title').textContent = 'Novo Item';
  ['f-id','f-nome','f-preco','f-desc','f-restr'].forEach(id => document.getElementById(id).value = '');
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
  const payload = {
    nome: document.getElementById('f-nome').value,
    preco: Number(document.getElementById('f-preco').value),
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
