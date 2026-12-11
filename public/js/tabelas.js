let tabelasRolagem = [];

// ==========================================
// INICIALIZAÇÃO E SALVAMENTO
// ==========================================
function carregarTabelas() {
  const saved = localStorage.getItem('tabelasRolagem');
  if (saved) {
    try { tabelasRolagem = JSON.parse(saved); } catch (e) { tabelasRolagem = []; }
  }
  if (!Array.isArray(tabelasRolagem)) tabelasRolagem = [];
  
  // Tabela padrão de exemplo, caso não exista nenhuma
  if (tabelasRolagem.length === 0 && !localStorage.getItem('tabelasRolagem')) {
    tabelasRolagem = [{
      id: 'encontros',
      nome: 'Encontros Aleatórios',
      dado: 'd20',
      entradas: [
        'Nada acontece. O caminho segue tranquilo.',
        'Um viajante solitário pede informações.',
        'Um animal selvagem cruza o caminho.',
        'Uma tempestade repentina se forma.',
        'Um mercador ambulante oferece produtos raros.',
        'Um grupo de bandidos bloqueia a estrada.'
      ]
    }];
    salvarTabelas();
  }
}

function salvarTabelas() {
  localStorage.setItem('tabelasRolagem', JSON.stringify(tabelasRolagem));
}

// ==========================================
// RENDERIZAÇÃO DA TELA
// ==========================================
function renderTabelasView() {
  carregarTabelas();
  const container = document.getElementById('view-tabelas');
  if (!container) return;

  container.innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-2xl font-serif text-white">Tabelas de Rolagem</h1>
        <p class="text-xs text-[#94a3b8] mt-1">Crie tabelas e role resultados aleatórios durante a sessão.</p>
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg transition" onclick="abrirModalNovaTabela()">+ Nova Tabela</button>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${tabelasRolagem.map((t, i) => `
        <div class="glass p-5 flex flex-col h-64">
          <div class="flex justify-between items-start mb-3">
            <div class="min-w-0">
              <h3 class="font-serif text-white text-lg truncate">${t.nome}</h3>
              <p class="text-xs text-[#94a3b8]">${t.entradas.length} entradas · ${t.dado || 'aleatório'}</p>
            </div>
            <div class="flex gap-1 shrink-0">
              <button class="text-xs text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/10" onclick="editarTabela(${i})" title="Editar">✏️</button>
              <button class="text-xs text-red-400 bg-white/5 hover:bg-red-400/10 px-2 py-1 rounded border border-white/10" onclick="deletarTabela(${i})" title="Excluir">🗑️</button>
            </div>
          </div>
          
          <div class="flex-1 overflow-y-auto space-y-1 pr-2 mb-3">
            ${t.entradas.slice(0, 5).map(e => `<p class="text-xs text-[#cbd5e1] border-b border-white/5 pb-1 truncate">${e}</p>`).join('')}
            ${t.entradas.length > 5 ? `<p class="text-xs text-[#94a3b8] italic mt-2">+ ${t.entradas.length - 5} entradas...</p>` : ''}
          </div>
          
          <button class="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 rounded-lg text-sm transition-colors" onclick="rolarTabelaPorId(${i})">🎲 Rolar</button>
        </div>
      `).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-3">Nenhuma tabela criada.</p>'}
    </div>
  `;
}

// ==========================================
// CRUD DAS TABELAS
// ==========================================
function abrirModalNovaTabela() {
  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label>
        <input type="text" id="tab-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Ex: Encontros na Floresta">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Dado (Opcional)</label>
        <input type="text" id="tab-dado" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Ex: d20, d100">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (Uma por linha)</label>
        <textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-48 resize-none" placeholder="Item 1&#10;Item 2&#10;Item 3..."></textarea>
        <p class="text-[10px] text-[#94a3b8] mt-1 italic">Cole sua lista aqui. Cada quebra de linha será uma opção da tabela.</p>
      </div>
    </div>
  `;
  
  abrirModal('Nova Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');
    
    // Transforma o texto em array, separando por quebra de linha
    const entradas = textoEntradas.split('\n').map(e => e.trim()).filter(e => e !== '');

    if (entradas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');

    tabelasRolagem.push({
      id: Date.now().toString(),
      nome: nome,
      dado: dado || 'aleatório',
      entradas: entradas
    });

    salvarTabelas();
    fecharModal();
    renderTabelasView();
    toast('Tabela criada com sucesso!', 'success');
  });
}

function editarTabela(index) {
  const t = tabelasRolagem[index];
  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label>
        <input type="text" id="tab-nome" value="${t.nome}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Dado (Opcional)</label>
        <input type="text" id="tab-dado" value="${t.dado || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (Uma por linha)</label>
        <textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-48 resize-none">${t.entradas.join('\n')}</textarea>
      </div>
    </div>
  `;
  
  abrirModal('Editar Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');
    
    const entradas = textoEntradas.split('\n').map(e => e.trim()).filter(e => e !== '');

    if (entradas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');

    tabelasRolagem[index] = {
      ...t,
      nome: nome,
      dado: dado || 'aleatório',
      entradas: entradas
    };

    salvarTabelas();
    fecharModal();
    renderTabelasView();
    toast('Tabela atualizada!', 'success');
  });
}

function deletarTabela(index) {
  if (!confirm('Tem certeza que deseja excluir esta tabela?')) return;
  tabelasRolagem.splice(index, 1);
  salvarTabelas();
  renderTabelasView();
  toast('Tabela excluída.', 'success');
}

// ==========================================
// ROLAGEM
// ==========================================
function rolarTabelaPorId(index) {
  const t = tabelasRolagem[index];
  const resultado = t.entradas[Math.floor(Math.random() * t.entradas.length)];
  
  // Usa o modal dinâmico para mostrar o resultado de forma bonita
  const html = `
    <div class="text-center py-10">
      <p class="text-sm text-[#94a3b8] mb-4 uppercase tracking-widest font-bold">Resultado de ${t.dado || 'Rolagem'}</p>
      <p class="text-3xl font-serif text-blue-400 leading-tight">${resultado}</p>
    </div>
  `;
  
  const modal = document.getElementById('modal-dinamico');
  document.getElementById('modal-dinamico-titulo').textContent = t.nome;
  document.getElementById('modal-dinamico-conteudo').innerHTML = html;
  
  // Transforma o botão de salvar em um botão de fechar
  const btn = document.getElementById('modal-dinamico-btn');
  btn.textContent = 'Fechar';
  btn.onclick = () => fecharModal();
  
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}