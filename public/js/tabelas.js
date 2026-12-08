let tabelasRolagem = [];

function abrirTabelasRolagem() {
  if (typeof navGlobal === 'function') navGlobal('tabelas');
}

function carregarTabelas() {
  const saved = localStorage.getItem('tabelasRolagem');
  if (saved) {
    try { tabelasRolagem = JSON.parse(saved); } catch (e) { tabelasRolagem = []; }
  }
  if (!Array.isArray(tabelasRolagem)) tabelasRolagem = [];
  if (tabelasRolagem.length === 0 && !localStorage.getItem('tabelasRolagem')) {
    tabelasRolagem = [{
      id: 'encontros', nome: 'Encontros Aleatórios', dado: 'd20',
      entradas: [
        'Nada acontece. O caminho segue tranquilo.', 'Um viajante solitário pede informações.',
        'Um animal selvagem cruza o caminho.', 'Uma tempestade repentina se forma.',
        'Um mercador ambulante oferece produtos raros.', 'Um grupo de bandidos bloqueia a estrada.',
        'Uma carroça quebrada abandonada na estrada.', 'Um mensageiro exausto procurando abrigo.',
        'Ruínas antigas com inscrições estranhas.', 'Um santuário esquecido com oferendas.',
        'Um bando de corvos sobrevoa em círculos.', 'Um cavaleiro misterioso em uma armadura negra.',
        'Um mendigo que parece saber demais.', 'Uma emboscada preparada por goblins.',
        'Um acampamento abandonado com fogueira acesa.', 'Uma ponte quebrada sobre um rio violento.',
        'Uma criança perdida chamando pelos pais.', 'Um mago idoso testando um feitiço instável.',
        'Um dragão é avistado no horizonte.', 'Um portal mágico brilhante se abre por segundos.'
      ]
    }];
    salvarTabelas();
  }
}

function salvarTabelas() { localStorage.setItem('tabelasRolagem', JSON.stringify(tabelasRolagem)); }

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
        <div class="glass p-5 flex flex-col">
          <div class="flex justify-between items-start mb-3">
            <div class="min-w-0">
              <h3 class="font-serif text-white text-lg truncate">${t.nome}</h3>
              <p class="text-xs text-[#94a3b8]">${t.entradas.length} entradas · ${t.dado || 'aleatório'}</p>
            </div>
            <div class="flex gap-1 shrink-0">
              <button class="text-xs text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/10" onclick="editarTabela(${i})" title="Editar">✏️</button>
              <button class="text-xs text-red-400 bg-white/5 hover:bg-red-400/10 px-2 py-1 rounded border border-white/10" onclick="excluirTabela(${i})" title="Excluir">🗑</button>
            </div>
          </div>
          <div id="resultado-tabela-${i}" class="bg-black/30 rounded-lg p-4 mb-3 border border-white/5 min-h-[100px] flex items-center justify-center text-center">
            <span class="text-[#94a3b8] italic text-sm">Clique em rolar para ver o resultado</span>
          </div>
          <button class="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 rounded-lg transition flex items-center justify-center gap-2" onclick="rolarTabela(${i})">
            <span>🎲</span> Rolar ${t.dado || ''}
          </button>
        </div>
      `).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-3 text-center py-8">Nenhuma tabela criada. Clique em "+ Nova Tabela".</p>'}
    </div>`;
}

function rolarTabela(index) {
  const t = tabelasRolagem[index];
  if (!t || !t.entradas || t.entradas.length === 0) return;
  const resultado = t.entradas[Math.floor(Math.random() * t.entradas.length)];
  const el = document.getElementById(`resultado-tabela-${index}`);
  if (!el) return;
  el.innerHTML = `<span class="text-white font-serif text-lg animate-enter">${resultado}</span>`;
}

function abrirModalNovaTabela() {
  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label><input type="text" id="tab-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white" placeholder="Ex: Encontros na Floresta"></div><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Tipo de Dado</label><select id="tab-dado" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"><option value="d4">d4</option><option value="d6">d6</option><option value="d8">d8</option><option value="d10">d10</option><option value="d12">d12</option><option value="d20" selected>d20</option><option value="d100">d100</option></select></div><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (uma por linha)</label><textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-40 resize-none" placeholder="Entrada 1&#10;Entrada 2&#10;Entrada 3..."></textarea></div></div>`;
  abrirModal('Nova Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value;
    const entradas = document.getElementById('tab-entradas').value.split('\n').map(s => s.trim()).filter(s => s.length > 0);
    if (!nome) return toast('Dê um nome à tabela.', 'error');
    if (entradas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');
    tabelasRolagem.push({ id: 'tab_' + Date.now(), nome, dado, entradas });
    salvarTabelas(); fecharModal(); renderTabelasView();
    toast('Tabela criada!', 'success');
  });
}

function editarTabela(index) {
  const t = tabelasRolagem[index];
  if (!t) return;
  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label><input type="text" id="tab-nome" value="${t.nome}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Tipo de Dado</label><select id="tab-dado" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">${['d4','d6','d8','d10','d12','d20','d100'].map(d => `<option value="${d}" ${t.dado === d ? 'selected' : ''}>${d}</option>`).join('')}</select></div><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (uma por linha)</label><textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-40 resize-none">${t.entradas.join('\n')}</textarea></div></div>`;
  abrirModal('Editar Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value;
    const entradas = document.getElementById('tab-entradas').value.split('\n').map(s => s.trim()).filter(s => s.length > 0);
    if (!nome) return toast('Dê um nome à tabela.', 'error');
    if (entradas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');
    tabelasRolagem[index] = { ...t, nome, dado, entradas };
    salvarTabelas(); fecharModal(); renderTabelasView();
    toast('Tabela atualizada!', 'success');
  });
}

function excluirTabela(index) {
  if (!confirm('Excluir esta tabela?')) return;
  tabelasRolagem.splice(index, 1);
  salvarTabelas(); renderTabelasView();
  toast('Tabela excluída.', 'success');
}