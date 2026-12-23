let mundoAtual = null;
let abaAtual = 'locais';
let mundosLista = [];
let localEditando = null;
let localIndexAtual = -1;
let faccaoEditando = null;
let faccaoIndexAtual = -1;
let lendaEditando = null;
let lendaIndexAtual = -1;

// Variáveis para Pins e Drag&Drop
let pinEmCriacao = null;
let pinArrastando = null;
let dragStartX = 0, dragStartY = 0;
let pinStartX = 0, pinStartY = 0;
let isDragging = false;
let notaAtualId = null;

// Variáveis de Busca
let buscaLocal = '';
let filtroRegiaoLocal = 'todas';
let buscaFaccao = '';
let buscaLenda = '';

// ==========================================
// NAVEGAÇÃO ENTRE MODAIS (CONEXÕES)
// ==========================================
window._modalNavStack = [];

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLinkBadge(tipo, nome, extraClass = 'text-xs') {
  const safe = escapeHtml(nome);
  return `<button type="button" data-nome="${safe}" onclick="abrirConexaoPorNome('${tipo}', this.dataset.nome)" class="bg-white/10 hover:bg-blue-600/30 ${extraClass} text-white border border-white/20 hover:border-blue-400/50 px-2 py-1 rounded-md transition-colors cursor-pointer inline-flex items-center gap-1 break-words text-left" title="Abrir ${tipo}">${safe}</button>`;
}

function encontrarIndicePorNome(lista, nome) {
  if (!Array.isArray(lista) || !nome) return -1;
  const norm = String(nome).trim().toLowerCase();
  return lista.findIndex(item => (item && item.nome ? String(item.nome).trim().toLowerCase() : '') === norm);
}

function capturarModalAtivo() {
  const candidatos = [
    { id: 'modal-view-local', tipo: 'local', args: () => [localIndexAtual] },
    { id: 'modal-view-faccao', tipo: 'faccao', args: () => [faccaoIndexAtual] },
    { id: 'modal-view-lenda', tipo: 'lenda', args: () => [lendaIndexAtual] },
    { id: 'modal-view-personagem', tipo: 'personagem', args: () => [charIndexAtual] },
    { id: 'modal-view-quest', tipo: 'quest', args: () => [arcoIndexAtual, questIndexAtual] },
    { id: 'modal-view-sessao', tipo: 'sessao', args: () => [arcoIndexAtual, sessaoIndexAtual] },
    { id: 'modal-view-arco', tipo: 'arco', args: () => [arcoIndexAtual] }
  ];

  for (const c of candidatos) {
    const el = document.getElementById(c.id);
    if (el && el.classList.contains('flex') && !el.classList.contains('hidden')) {
      const scroller = el.querySelector('.overflow-y-auto');
      return {
        id: c.id,
        tipo: c.tipo,
        args: c.args(),
        scrollTop: scroller ? scroller.scrollTop : 0
      };
    }
  }
  return null;
}

function restaurarModalState(state) {
  if (!state) return;
  const a = state.args || [];
  if (state.tipo === 'personagem' && typeof abrirVisualPersonagemCampanha === 'function') abrirVisualPersonagemCampanha(a[0], true);
  else if (state.tipo === 'local' && typeof abrirVisualLocal === 'function') abrirVisualLocal(a[0], true);
  else if (state.tipo === 'faccao' && typeof abrirVisualFaccao === 'function') abrirVisualFaccao(a[0], true);
  else if (state.tipo === 'lenda' && typeof abrirVisualLenda === 'function') abrirVisualLenda(a[0], true);
  else if (state.tipo === 'quest' && typeof abrirVisualQuest === 'function') abrirVisualQuest(a[0], a[1], true);
  else if (state.tipo === 'sessao' && typeof abrirVisualSessao === 'function') abrirVisualSessao(a[0], a[1], true);
  else if (state.tipo === 'arco' && typeof abrirVisualArco === 'function') abrirVisualArco(a[0], true);

  setTimeout(() => {
    const el = document.getElementById(state.id);
    if (el) {
      const scroller = el.querySelector('.overflow-y-auto');
      if (scroller) scroller.scrollTop = state.scrollTop || 0;
    }
  }, 30);
}

function tentarVoltarModalAnterior() {
  if (window._modalNavStack && window._modalNavStack.length > 0) {
    const prev = window._modalNavStack.pop();
    restaurarModalState(prev);
    return true;
  }
  return false;
}

function navegarParaConexao(tipo, payload) {
  const atual = capturarModalAtivo();
  if (atual) {
    window._modalNavStack.push(atual);
    const elAtual = document.getElementById(atual.id);
    if (elAtual) {
      elAtual.classList.add('hidden');
      elAtual.classList.remove('flex');
    }
  }

  const args = Array.isArray(payload) ? payload : [payload];
  if (tipo === 'personagem' && typeof abrirVisualPersonagemCampanha === 'function') abrirVisualPersonagemCampanha(args[0], true);
  else if (tipo === 'local' && typeof abrirVisualLocal === 'function') abrirVisualLocal(args[0], true);
  else if (tipo === 'faccao' && typeof abrirVisualFaccao === 'function') abrirVisualFaccao(args[0], true);
  else if (tipo === 'lenda' && typeof abrirVisualLenda === 'function') abrirVisualLenda(args[0], true);
  else if (tipo === 'quest' && typeof abrirVisualQuest === 'function') abrirVisualQuest(args[0], args[1], true);
  else if (tipo === 'sessao' && typeof abrirVisualSessao === 'function') abrirVisualSessao(args[0], args[1], true);
  else if (tipo === 'arco' && typeof abrirVisualArco === 'function') abrirVisualArco(args[0], true);
}

function abrirConexaoPorNome(tipo, nome) {
  if (!nome) return;
  if (tipo === 'personagem') {
    const idx = encontrarIndicePorNome(mundoAtual?.personagens, nome);
    if (idx === -1) return toast(`Personagem "${nome}" não encontrado.`, 'error');
    navegarParaConexao('personagem', [idx]);
  } else if (tipo === 'local') {
    const idx = encontrarIndicePorNome(mundoAtual?.locais, nome);
    if (idx === -1) return toast(`Local "${nome}" não encontrado.`, 'error');
    navegarParaConexao('local', [idx]);
  } else if (tipo === 'faccao') {
    const idx = encontrarIndicePorNome(mundoAtual?.faccoes, nome);
    if (idx === -1) return toast(`Facção "${nome}" não encontrada.`, 'error');
    navegarParaConexao('faccao', [idx]);
  } else if (tipo === 'lenda') {
    const idx = encontrarIndicePorNome(mundoAtual?.lendas, nome);
    if (idx === -1) return toast(`Lenda "${nome}" não encontrada.`, 'error');
    navegarParaConexao('lenda', [idx]);
  } else if (tipo === 'arco') {
    const idx = encontrarIndicePorNome(campanhaAtual?.arcos, nome);
    if (idx === -1) return toast(`Arco "${nome}" não encontrado.`, 'error');
    navegarParaConexao('arco', [idx]);
  } else if (tipo === 'quest') {
    const arcos = campanhaAtual?.arcos || [];
    for (let ai = 0; ai < arcos.length; ai++) {
      const qi = encontrarIndicePorNome(arcos[ai].quests, nome);
      if (qi !== -1) return navegarParaConexao('quest', [ai, qi]);
    }
    toast(`Quest "${nome}" não encontrada.`, 'error');
  } else if (tipo === 'sessao') {
    const arcos = campanhaAtual?.arcos || [];
    for (let ai = 0; ai < arcos.length; ai++) {
      const si = encontrarIndicePorNome(arcos[ai].sessoes, nome);
      if (si !== -1) return navegarParaConexao('sessao', [ai, si]);
    }
    toast(`Sessão "${nome}" não encontrada.`, 'error');
  }
}

// --- NAVEGAÇÃO GLOBAL ---
function navGlobal(view) {
  const views = ['taverna', 'mundos', 'tabelas'];
  views.forEach(v => {
    const el = document.getElementById('view-' + v);
    if (!el) return;
    el.classList.toggle('hidden', v !== view);
    if (v === 'mundos') el.classList.toggle('flex', v === view);
  });

  const btnTav = document.getElementById('btn-nav-taverna');
  const btnMun = document.getElementById('btn-nav-mundos');
  const btnTab = document.getElementById('btn-nav-tabelas');

  const baseClass = 'nav-btn text-left px-4 py-2.5 rounded-lg text-sm font-medium text-[#94a3b8] hover:bg-white/5 hover:text-white border-l-2 border-transparent transition-all';
  const activeClass = 'nav-btn active text-left px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-white/10 border-l-2 border-blue-500 transition-all';

  if (btnTav) btnTav.className = baseClass;
  if (btnMun) btnMun.className = baseClass;
  if (btnTab) btnTab.className = baseClass;

  if (view === 'taverna') { if (btnTav) btnTav.className = activeClass; }
  if (view === 'mundos') { if (btnMun) btnMun.className = activeClass; carregarMundos(); }
  if (view === 'tabelas') { if (btnTab) btnTab.className = activeClass; if (typeof renderTabelasView === 'function') renderTabelasView(); }
}

// --- GERENCIAMENTO DE MUNDOS ---
async function carregarMundos() {
  if (mundoAtual) return;
  const res = await fetch('/admin/worlds');
  mundosLista = await res.json();

  document.getElementById('seletor-mundos').classList.remove('hidden');
  document.getElementById('mundo-header').classList.add('hidden');
  document.getElementById('mundo-abas').classList.add('hidden');
  document.getElementById('mundo-conteudo').classList.add('hidden');

  const container = document.getElementById('lista-mundos');
  if (mundosLista.length === 0) {
    container.innerHTML = '<p class="text-[#94a3b8] italic text-sm col-span-3">Nenhum mundo criado. Clique em "+ Criar Mundo" para começar.</p>';
    return;
  }

  container.innerHTML = mundosLista.map(m => `
    <div class="relative group h-56 rounded-xl overflow-hidden cursor-pointer shadow-lg border border-white/10 hover:border-blue-500/50 transition-all duration-300" onclick="abrirMundo('${m.id}')" oncontextmenu="abrirMenuContexto(event, 'mundo', '${m.id}')">
      <div class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" style="background-image: url('${m.capa || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=800&auto=format&fit=crop'}');"></div>
      <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/10"></div>
      <div class="absolute inset-0 p-6 flex flex-col justify-end">
        <h3 class="font-serif text-2xl text-white mb-2 leading-tight drop-shadow-md">${m.nome}</h3>
        <p class="text-sm text-[#cbd5e1] line-clamp-2 drop-shadow">${m.descricao || 'Nenhuma descrição fornecida.'}</p>
      </div>
    </div>
  `).join('');
}

function abrirModalNovoMundo() {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Mundo</label><input type="text" id="m-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white" placeholder="Ex: Namiria..."></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição Curta</label><textarea id="m-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none" placeholder="Uma breve introdução..."></textarea></div>
    </div>
  `;
  abrirModal('Criar Novo Mundo', html, async () => {
    const nome = document.getElementById('m-nome').value;
    const descricao = document.getElementById('m-desc').value;
    if (!nome) return toast('O nome é obrigatório.', 'error');
    const res = await fetch('/admin/worlds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome, descricao }) });
    if (res.ok) { toast('Mundo criado!', 'success'); fecharModal(); carregarMundos(); }
  });
}

async function abrirMundo(id) {
  // Limpa qualquer campanha aberta do mundo anterior
  if (typeof resetarEstadoCampanha === 'function') resetarEstadoCampanha();
  else if (typeof campanhaAtual !== 'undefined') campanhaAtual = null;

  const res = await fetch(`/admin/worlds/${id}`);
  if (!res.ok) return toast('Erro ao carregar mundo', 'error');
  mundoAtual = await res.json();
  document.getElementById('seletor-mundos').classList.add('hidden');
  document.getElementById('mundo-header').classList.remove('hidden');
  document.getElementById('mundo-abas').classList.remove('hidden');
  document.getElementById('mundo-conteudo').classList.remove('hidden');
  document.getElementById('mundo-nome-titulo').textContent = mundoAtual.nome;
  mudarAbaMundo('locais');
}

function fecharMundo() {
  if (typeof resetarEstadoCampanha === 'function') resetarEstadoCampanha();
  else if (typeof campanhaAtual !== 'undefined') campanhaAtual = null;

  mundoAtual = null;
  carregarMundos();
}
// --- ALTERAR DADOS DO MUNDO ---
function abrirModalAlterarMundo() {
  const fallbackImg = 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=200&auto=format&fit=crop';
  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Capa do Mundo</label>
        <div class="flex items-center gap-4">
          <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10">
            <img id="m-img-preview" src="${mundoAtual.capa || fallbackImg}" class="w-full h-full object-cover">
          </div>
          <div class="flex-1 space-y-2">
            <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Imagem</label><input type="file" id="m-img-file" accept="image/*" onchange="uploadImgTempMundo(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
            <div><input type="text" id="m-img-url" value="${mundoAtual.capa || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL..."></div>
          </div>
        </div>
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Mundo</label>
        <input type="text" id="m-nome-edit" value="${mundoAtual.nome || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição Curta</label>
        <textarea id="m-desc-edit" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none">${mundoAtual.descricao || ''}</textarea>
      </div>
    </div>
  `;
  abrirModal('Alterar Mundo', html, async () => {
    const novoNome = document.getElementById('m-nome-edit').value.trim();
    if (!novoNome) return toast('O nome do mundo é obrigatório.', 'error');
    mundoAtual.nome = novoNome;
    mundoAtual.descricao = document.getElementById('m-desc-edit').value;
    mundoAtual.capa = document.getElementById('m-img-url').value;
    document.getElementById('mundo-nome-titulo').textContent = mundoAtual.nome;
    await salvarMundo();
    fecharModal();
    toast('Mundo atualizado com sucesso!', 'success');
  });
}

async function uploadImgTempMundo(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('m-img-url').value = data.url;
    document.getElementById('m-img-preview').src = data.url;
    toast('Imagem carregada!', 'success');
  }
}

function mudarAbaMundo(aba) {
  abaAtual = aba;
  document.querySelectorAll('.aba-mundo').forEach(b => { b.className = 'aba-mundo px-4 py-2 rounded-lg text-sm font-medium text-[#94a3b8] hover:text-white bg-white/5 transition'; });
  const btnAtivo = document.querySelector(`.aba-mundo[data-aba="${aba}"]`);
  if (btnAtivo) btnAtivo.className = 'aba-mundo px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600/20 border border-blue-500/30 transition';
  renderizarAbaMundo();
}

async function salvarMundo() {
  try {
    const res = await fetch(`/admin/worlds/${mundoAtual.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mundoAtual)
    });
    if (res.ok) {
      toast('Salvo com sucesso!', 'success');
    } else {
      const err = await res.json().catch(() => ({}));
      toast('Erro ao salvar: ' + (err.detalhes || err.error || res.status), 'error');
    }
  } catch (e) {
    toast('Erro de conexão ao salvar.', 'error');
  }
}

function renderizarAbaMundo() {
  const c = document.getElementById('mundo-conteudo');
  c.innerHTML = '';
  if (!mundoAtual) return;
  if (abaAtual === 'locais') renderLocais(c);
  if (abaAtual === 'faccoes') renderFaccoes(c);
  if (abaAtual === 'lendas') renderLendas(c);
  if (abaAtual === 'mapa') renderMapa(c);
  if (abaAtual === 'linhaTempo') renderLinhaTempo(c);
  if (abaAtual === 'campanhas') renderCampanhasMundo(c);
}

// --- MODAL DINÂMICO E UPLOADS ---
function abrirModal(titulo, htmlConteudo, onSave) {
  document.getElementById('modal-dinamico-titulo').textContent = titulo;
  document.getElementById('modal-dinamico-conteudo').innerHTML = htmlConteudo;
  document.getElementById('modal-dinamico-btn').classList.remove('hidden');
  document.getElementById('modal-dinamico-btn').onclick = onSave;
  document.getElementById('modal-dinamico').classList.remove('hidden');
  document.getElementById('modal-dinamico').classList.add('flex');
}
function fecharModal() {
  document.getElementById('modal-dinamico').classList.add('hidden');
  document.getElementById('modal-dinamico').classList.remove('flex');
}

async function uploadCapa(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('capa', input.files[0]);
  const res = await fetch(`/admin/worlds/${mundoAtual.id}/upload-capa`, { method: 'POST', body: formData });
  if (res.ok) { const data = await res.json(); mundoAtual.capa = data.url; toast('Capa atualizada!', 'success'); }
}

async function uploadImgTempLocal(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('l-img-url').value = data.url;
    document.getElementById('l-img-preview').src = data.url;
    toast('Imagem carregada!', 'success');
  }
}

async function uploadImgTempFaccao(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('fac-img-url').value = data.url;
    document.getElementById('fac-img-preview').src = data.url;
    toast('Imagem carregada!', 'success');
  }
}

async function uploadImgTempLenda(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('lend-img-url').value = data.url;
    document.getElementById('lend-img-preview').src = data.url;
    toast('Imagem carregada!', 'success');
  }
}

// ==========================================
// ABA: LOCAIS (ATUALIZADO COM CATEGORIAS)
// ==========================================
function renderLocais(c) {
  c.innerHTML = `
    <div class="flex flex-col md:flex-row gap-4 mb-6 justify-between items-start md:items-center">
      <div class="flex flex-col md:flex-row gap-3 flex-1 w-full">
        <div class="flex-1 relative">
          <input type="text" id="input-busca-local" oninput="atualizarListaLocais()" value="${buscaLocal}" 
            placeholder="Buscar local por nome ou descrição..." 
            class="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
        </div>
        <select id="filtro-regiao-local" onchange="atualizarListaLocais()" 
          class="bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 cursor-pointer min-w-[200px]">
          <option value="todas" ${filtroRegiaoLocal === 'todas' ? 'selected' : ''}>Todas as Regiões</option>
          ${[...new Set((mundoAtual.locais || []).filter(l => l.tipo !== 'interesse').map(l => l.regiao || 'Sem Região'))].sort().map(r => `<option value="${r}" ${filtroRegiaoLocal === r ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2.5 px-4 rounded-lg whitespace-nowrap transition" onclick="editarLocal()">+ Novo Local</button>
    </div>

    <div id="lista-locais-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      ${gerarHTMLListaLocais()}
    </div>
  `;
}

function gerarHTMLListaLocais() {
  let locaisParaMostrar = [...(mundoAtual.locais || [])];

  if (filtroRegiaoLocal !== 'todas') {
    locaisParaMostrar = locaisParaMostrar.filter(l => (l.regiao || 'Sem Região') === filtroRegiaoLocal);
  }

  if (buscaLocal) {
    const termo = buscaLocal.toLowerCase();
    locaisParaMostrar = locaisParaMostrar.filter(l => 
      (l.nome || '').toLowerCase().includes(termo) || 
      (l.descricao || '').toLowerCase().includes(termo)
    );
  }

  return locaisParaMostrar.map((l) => {
    const realIndex = mundoAtual.locais.indexOf(l);
    const isPOI = l.tipo === 'interesse';

    let nomePrincipal = '';
    if (isPOI) {
      const principal = mundoAtual.locais.find(p =>
        p.id === l.principal_id ||
        (l.local_principal_nome && p.nome === l.local_principal_nome)
      );
      if (principal) nomePrincipal = principal.nome;
    }

    return `
    <div class="relative group p-5 rounded-xl cursor-pointer shadow-lg border border-white/10 hover:border-blue-500/50 bg-black/40 hover:bg-white/5 transition-all duration-300 flex flex-col justify-between min-h-[130px] ${isPOI ? 'border-l-4 border-l-amber-500' : ''}" 
         onclick="abrirVisualLocal(${realIndex})" oncontextmenu="abrirMenuContexto(event, 'local', ${realIndex})">
      <div>
        <div class="flex flex-wrap gap-1.5 mb-2">
          ${l.regiao ? `<span class="text-[9px] bg-blue-900/60 text-blue-200 border border-blue-700/50 px-2 py-0.5 rounded uppercase font-bold tracking-widest">${l.regiao}</span>` : ''}
          ${isPOI && nomePrincipal ? `<span class="text-[9px] bg-amber-900/80 text-amber-200 border border-amber-700/50 px-2 py-0.5 rounded uppercase font-bold tracking-widest">📍 ${nomePrincipal}</span>` : ''}
        </div>
        <h4 class="font-serif text-xl text-white group-hover:text-blue-400 transition-colors leading-tight">${l.nome}</h4>
        <p class="text-xs text-[#94a3b8] line-clamp-2 mt-2">${l.descricao || 'Sem descrição...'}</p>
      </div>
    </div>
    `;
  }).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-full text-center py-8">Nenhum local encontrado.</p>';
}

window.atualizarListaLocais = function () {
  const inputBusca = document.getElementById('input-busca-local');
  if (inputBusca) buscaLocal = inputBusca.value;

  const selectRegiao = document.getElementById('filtro-regiao-local');
  if (selectRegiao) filtroRegiaoLocal = selectRegiao.value;

  const container = document.getElementById('lista-locais-container');
  if (container) container.innerHTML = gerarHTMLListaLocais();
};

function abrirVisualLocal(index, fromStack = false) {
  if (!fromStack) window._modalNavStack = [];
  const l = mundoAtual.locais[index];
  if (!l) return;
  localIndexAtual = index;

  const vlImg = document.getElementById('vl-img');
  if (vlImg) vlImg.style.display = 'none';

  document.getElementById('vl-nome').textContent = l.nome;
  const regiaoEl = document.getElementById('vl-regiao');
  if (regiaoEl) regiaoEl.textContent = l.regiao ? `Região: ${l.regiao}` : '';

  document.getElementById('vl-desc').textContent = l.descricao || 'Nenhuma descrição registrada.';

  let htmlPOIs = '';
  if (l.tipo === 'principal') {
    const pois = mundoAtual.locais.filter(poi =>
      poi.tipo === 'interesse' &&
      (
        poi.principal_id === l.id ||
        (poi.local_principal_nome && poi.local_principal_nome === l.nome)
      )
    );
    if (pois.length > 0) {
      htmlPOIs = `
        <div class="mt-6 border-t border-white/10 pt-4">
          <h3 class="text-sm font-serif text-blue-400 mb-3">Pontos de Interesse</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${pois.map(poi => `
                <div class="bg-black/30 p-3 rounded-lg border border-white/5 hover:border-blue-500/50 cursor-pointer transition"
                     data-nome="${escapeHtml(poi.nome)}"
                     onclick="abrirConexaoPorNome('local', this.dataset.nome)">
                  <h5 class="text-sm font-medium text-white">${escapeHtml(poi.nome)}</h5>
                  <p class="text-xs text-[#94a3b8] line-clamp-1 mt-1">${escapeHtml(poi.descricao || 'Sem descrição')}</p>
                </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  } else if (l.tipo === 'interesse') {
    const principal = mundoAtual.locais.find(p =>
      p.id === l.principal_id ||
      (l.local_principal_nome && p.nome === l.local_principal_nome)
    );
    const principalHtml = principal
      ? renderLinkBadge('local', principal.nome, 'text-xs')
      : 'Desconhecido';
    htmlPOIs = `
      <div class="mt-4 bg-blue-900/20 p-3 rounded-lg border border-blue-500/30">
        <p class="text-xs text-blue-300"><strong>Local Principal:</strong> ${principalHtml}</p>
      </div>
    `;
  }

  const eventosHtml = (l.eventos || []).map(ev => `
    <div class="bg-black/30 p-3 rounded border border-white/5">
      <h5 class="text-sm font-medium text-blue-400 mb-1">${ev.nome || ev}</h5>
      <p class="text-xs text-[#94a3b8]">${ev.detalhes || ''}</p>
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum evento registrado.</span>';

  document.getElementById('vl-lista-eventos').innerHTML = eventosHtml + htmlPOIs;

  const renderLinks = (arr, tipo, fallback) => (arr || []).map(nome => renderLinkBadge(tipo, nome, 'text-xs')).join('') || `<span class="text-xs text-[#94a3b8] italic">${fallback}</span>`;

  document.getElementById('vl-links-personagens').innerHTML = renderLinks(l.personagens, 'personagem', 'Nenhum personagem.');
  document.getElementById('vl-links-locais').innerHTML = renderLinks(l.locaisInteresse, 'local', 'Nenhum local.');
  document.getElementById('vl-links-faccoes').innerHTML = renderLinks(l.faccoes, 'faccao', 'Nenhuma facção.');
  document.getElementById('vl-links-lendas').innerHTML = renderLinks(l.lendas, 'lenda', 'Nenhuma lenda.');

  document.getElementById('modal-view-local').classList.remove('hidden');
  document.getElementById('modal-view-local').classList.add('flex');
}

function fecharVisualLocal(skipBack = false) {
  const el = document.getElementById('modal-view-local');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicaoLocal() {
  window._modalNavStack = [];
  fecharVisualLocal(true);
  editarLocal(localIndexAtual);
}

function editarLocal(index = -1) {
  const isNovo = index === -1;

  if (isNovo) {
    localEditando = {
      id: null,
      nome: '', regiao: '', descricao: '', eventos: [], personagens: [], locaisInteresse: [], faccoes: [], lendas: [], imagem: '',
      tipo: 'principal', principal_id: null
    };
  } else {
    localEditando = JSON.parse(JSON.stringify(mundoAtual.locais[index]));
    ['eventos', 'personagens', 'locaisInteresse', 'faccoes', 'lendas'].forEach(k => { if (!localEditando[k]) localEditando[k] = []; });

    // Se for principal, carrega os POIs filhos para edição
    if (localEditando.tipo === 'principal') {
      localEditando._pois = JSON.parse(JSON.stringify(
        mundoAtual.locais.filter(l =>
          l.tipo === 'interesse' &&
          (
            l.principal_id === localEditando.id ||
            (l.local_principal_nome && l.local_principal_nome === localEditando.nome)
          )
        )
      ));
    }
  }

  // Gera as opções de locais principais para o dropdown (excluindo a si mesmo se for edição)
  const principaisOpcoes = mundoAtual.locais
    .filter(l => l.tipo === 'principal' && l.id !== localEditando.id)
    .map(l => `<option value="${l.id}" ${localEditando.principal_id === l.id ? 'selected' : ''}>${l.nome}</option>`)
    .join('');

  const html = `
    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-lg border border-white/5">
      <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10 flex items-center justify-center">
        ${localEditando.imagem ? `<img id="l-img-preview" src="${localEditando.imagem}" class="w-full h-full object-cover">` : `<span id="l-img-preview" class="text-[10px] text-[#94a3b8]">Sem Foto</span>`}
      </div>
      <div class="flex-1 space-y-2">
        <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Foto</label><input type="file" id="l-img-file" accept="image/*" onchange="uploadImgTempLocal(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
        <div><input type="text" id="l-img-url" value="${localEditando.imagem || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL..."></div>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Local</label>
        <input type="text" id="l-nome" value="${localEditando.nome || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Região</label>
        <input type="text" id="l-regiao" value="${localEditando.regiao || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Ex: Costa Leste, Norte Gelado...">
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Categoria</label>
        <select id="l-tipo" onchange="toggleTipoLocalEdit()" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
          <option value="principal" ${localEditando.tipo === 'principal' ? 'selected' : ''}>Local Principal</option>
          <option value="interesse" ${localEditando.tipo === 'interesse' ? 'selected' : ''}>Ponto de Interesse</option>
        </select>
      </div>
      <div id="container-select-principal" class="${localEditando.tipo === 'principal' ? 'hidden' : ''}">
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Pertence a qual principal?</label>
        <select id="l-principal-id" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
          <option value="">Selecione...</option>
          ${principaisOpcoes}
        </select>
      </div>
    </div>

    <div class="mt-4">
      <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição</label>
      <textarea id="l-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none focus:outline-none focus:border-blue-500">${localEditando.descricao || ''}</textarea>
    </div>

    <div class="mt-6 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Eventos</h3>
      <div id="lista-eventos" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="evento-desc" placeholder="Descrição do evento" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addEventoLocal()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
      </div>
    </div>

    <div id="container-pois-edit" class="mt-6 border-t border-white/10 pt-4 ${localEditando.tipo === 'interesse' ? 'hidden' : ''}">
      <h3 class="text-sm font-serif text-blue-400 mb-3">Pontos de Interesse (Filhos)</h3>
      <div id="lista-pois" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="poi-nome" placeholder="Nome do Ponto de Interesse..." class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addPOI()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
      </div>
    </div>

    <div class="border-t border-white/10 pt-4 mt-6 mb-2">
      <h3 class="text-sm font-serif text-blue-400 mb-3">Conexões</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${renderBadgeSelect('l-conn-personagens', 'Personagens', mundoAtual.personagens, localEditando.personagens)}
        ${renderBadgeSelect('l-conn-faccoes', 'Facções', mundoAtual.faccoes, localEditando.faccoes)}
        ${renderBadgeSelect('l-conn-lendas', 'Lendas', mundoAtual.lendas, localEditando.lendas)}
      </div>
    </div>
  `;

  abrirModal(isNovo ? 'Novo Local' : 'Editar Local', html, () => {
    localEditando.nome = document.getElementById('l-nome').value;
    localEditando.regiao = document.getElementById('l-regiao').value.trim();
    localEditando.tipo = document.getElementById('l-tipo').value;
    localEditando.descricao = document.getElementById('l-desc').value;

    if (localEditando.tipo === 'interesse') {
      const pid = parseInt(document.getElementById('l-principal-id').value);
      if (!pid) return toast('Selecione o local principal.', 'error');
      localEditando.principal_id = pid;
      const principal = mundoAtual.locais.find(p => p.id === pid || String(p.id) === String(pid));
      localEditando.local_principal_nome = principal ? principal.nome : null;
    } else {
      localEditando.principal_id = null;
      localEditando.local_principal_nome = null;
    }

    localEditando.personagens = getSelectedValues('l-conn-personagens');
    localEditando.faccoes = getSelectedValues('l-conn-faccoes');
    localEditando.lendas = getSelectedValues('l-conn-lendas');

    if (!mundoAtual.locais) mundoAtual.locais = [];

    // Se for novo, gera um ID provisório para linkar os POIs
    if (isNovo) {
      localEditando.id = Date.now(); // O backend vai sobrescrever com o ID real se usar sync, ou precisamos ajustar isso no backend
      mundoAtual.locais.push(localEditando);
    } else {
      mundoAtual.locais[index] = localEditando;
    }

    // Se for principal, processa os POIs pendentes
    if (localEditando.tipo === 'principal') {
      mundoAtual.locais = mundoAtual.locais.filter(l =>
        !(l.tipo === 'interesse' && (
          l.principal_id === localEditando.id ||
          (l.local_principal_nome && l.local_principal_nome === localEditando.nome)
        ))
      );

      if (localEditando._pois && localEditando._pois.length > 0) {
        localEditando._pois.forEach(poi => {
          poi.principal_id = localEditando.id;
          poi.local_principal_nome = localEditando.nome;
          if (!poi.id) poi.id = Date.now() + Math.random().toString(36).substr(2, 9);
          mundoAtual.locais.push(poi);
        });
      }
    }
    delete localEditando._pois;

    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });

  setTimeout(() => {
    renderEventosLocal();
    if (localEditando.tipo === 'principal') renderPOIs();
  }, 30);
}

window.toggleTipoLocalEdit = function () {
  const tipo = document.getElementById('l-tipo').value;
  document.getElementById('container-select-principal').classList.toggle('hidden', tipo === 'principal');
  document.getElementById('container-pois-edit').classList.toggle('hidden', tipo === 'interesse');
};

function addEventoLocal() {
  const val = document.getElementById('evento-desc').value.trim();
  if (!val) return;
  localEditando.eventos.push(val);
  document.getElementById('evento-desc').value = '';
  renderEventosLocal();
}

function renderEventosLocal() {
  const div = document.getElementById('lista-eventos');
  if (!div) return;
  div.innerHTML = localEditando.eventos.map((ev, i) => `
    <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
      <span>${ev.nome || ev}</span>
      <button onclick="localEditando.eventos.splice(${i}, 1); renderEventosLocal()" class="text-red-400 font-bold ml-2">X</button>
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum evento registrado.</span>';
}

function addPOI() {
  const input = document.getElementById('poi-nome');
  const nome = input.value.trim();
  if (!nome) return;
  if (!localEditando._pois) localEditando._pois = [];
  localEditando._pois.push({
    nome: nome,
    tipo: 'interesse',
    principal_id: localEditando.id || null,
    local_principal_nome: localEditando.nome || null,
    descricao: '', imagem: '', eventos: [], personagens: [], locaisInteresse: [], faccoes: [], lendas: []
  });
  input.value = '';
  renderPOIs();
}
function renderPOIs() {
  const div = document.getElementById('lista-pois');
  if (!div) return;
  if (!localEditando._pois) localEditando._pois = [];
  div.innerHTML = localEditando._pois.map((poi, i) => `
    <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
      <span>${poi.nome}</span>
      <button onclick="localEditando._pois.splice(${i}, 1); renderPOIs()" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button>
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum ponto de interesse adicionado.</span>';
}

// ==========================================
// ABA: FACÇÕES
// ==========================================
function renderFaccoes(c) {
  c.innerHTML = `
    <div class="flex flex-col md:flex-row gap-4 mb-6 justify-between items-start md:items-center">
      <div class="flex-1 w-full">
        <input type="text" id="input-busca-faccao" oninput="atualizarListaFaccoes()" value="${buscaFaccao}" 
          placeholder="Buscar facção por nome ou descrição..." 
          class="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2.5 px-4 rounded-lg whitespace-nowrap transition" onclick="editarFaccao()">+ Nova Facção</button>
    </div>
    <div id="lista-faccoes-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${gerarHTMLListaFaccoes()}
    </div>
  `;
}

function gerarHTMLListaFaccoes() {
  let faccoes = mundoAtual.faccoes || [];
  if (buscaFaccao) {
    const termo = buscaFaccao.toLowerCase();
    faccoes = faccoes.filter(f =>
      (f.nome || '').toLowerCase().includes(termo) ||
      (f.descricao || '').toLowerCase().includes(termo)
    );
  }

  return faccoes.map((f) => {
    const realIndex = mundoAtual.faccoes.indexOf(f);
    return `
    <div class="relative group p-6 rounded-xl cursor-pointer shadow-lg border border-white/10 hover:border-purple-500/50 bg-black/40 hover:bg-white/5 transition-all duration-300 flex flex-col justify-between min-h-[140px]" 
         onclick="abrirVisualFaccao(${realIndex})" oncontextmenu="abrirMenuContexto(event, 'faccao', ${realIndex})">
      <div>
        <h4 class="font-serif text-2xl text-white drop-shadow-md mb-2 group-hover:text-purple-400 transition-colors">${f.nome}</h4>
        <p class="text-sm text-[#94a3b8] line-clamp-3">${f.descricao || 'Sem descrição...'}</p>
      </div>
      <div class="mt-4">
        <span class="text-[10px] bg-purple-900/40 text-purple-300 border border-purple-800/50 px-2 py-1 rounded-md uppercase font-bold tracking-wider">Facção</span>
      </div>
    </div>
    `;
  }).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-full text-center py-8">Nenhuma facção encontrada.</p>';
}

window.atualizarListaFaccoes = function () {
  const input = document.getElementById('input-busca-faccao');
  if (input) buscaFaccao = input.value;
  const container = document.getElementById('lista-faccoes-container');
  if (container) container.innerHTML = gerarHTMLListaFaccoes();
};

function abrirVisualFaccao(index, fromStack = false) {
  if (!fromStack) window._modalNavStack = [];
  const f = mundoAtual.faccoes[index];
  if (!f) return;
  faccaoIndexAtual = index;

  const vfImg = document.getElementById('vf-img');
  if (vfImg) vfImg.style.display = 'none';

  document.getElementById('vf-nome').textContent = f.nome;
  document.getElementById('vf-desc').textContent = f.descricao || 'Nenhuma descrição registrada.';

  document.getElementById('vf-lista-objetivos').innerHTML = (f.objetivos || []).map(obj => `
    <div class="bg-black/30 p-3 rounded border border-white/5 text-sm text-[#cbd5e1] border-l-2 border-l-blue-500">
      ${obj}
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum objetivo traçado.</span>';

  const renderLinks = (arr, tipo, fallback) => (arr || []).map(nome => renderLinkBadge(tipo, nome, 'text-xs')).join('') || `<span class="text-xs text-[#94a3b8] italic">${fallback}</span>`;

  document.getElementById('vf-links-membros').innerHTML = renderLinks(f.membros, 'personagem', 'Nenhum membro.');
  document.getElementById('vf-links-locais').innerHTML = renderLinks(f.locais, 'local', 'Nenhum local.');

  document.getElementById('modal-view-faccao').classList.remove('hidden');
  document.getElementById('modal-view-faccao').classList.add('flex');
}

function fecharVisualFaccao(skipBack = false) {
  const el = document.getElementById('modal-view-faccao');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicaoFaccao() {
  window._modalNavStack = [];
  fecharVisualFaccao(true);
  editarFaccao(faccaoIndexAtual);
}

function editarFaccao(index = -1) {
  const isNovo = index === -1;
  if (isNovo) {
    faccaoEditando = { nome: '', descricao: '', imagem: '', objetivos: [], membros: [], locais: [] };
  } else {
    faccaoEditando = JSON.parse(JSON.stringify(mundoAtual.faccoes[index]));
    if (!faccaoEditando.objetivos) faccaoEditando.objetivos = [];
    if (!faccaoEditando.membros) faccaoEditando.membros = [];
    if (!faccaoEditando.locais) faccaoEditando.locais = [];
  }

  const input = (id, label, val, type = 'text') => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><input type="${type}" id="${id}" value="${val || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"></div>`;
  const textarea = (id, label, val) => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><textarea id="${id}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-20 resize-none">${val || ''}</textarea></div>`;

  const createLinkSection = (title, arrayName, optionsArray) => {
    return `
      <div class="mb-4 bg-black/20 p-4 rounded-lg border border-white/5">
        <h4 class="text-[10px] text-[#94a3b8] uppercase tracking-widest mb-2 font-bold">${title}</h4>
        <div id="lista-faccao-${arrayName}" class="mb-3 flex flex-wrap gap-2"></div>
        <div class="relative">
          <select id="select-faccao-${arrayName}" onchange="addLinkFaccao('${arrayName}')" class="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 appearance-none cursor-pointer hover:border-white/30 transition">
            <option value="">+ Adicionar ${title}...</option>
            ${optionsArray.map(opt => `<option value="${opt.nome}">${opt.nome}</option>`).join('')}
          </select>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#94a3b8]">
            <svg class="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
          </div>
        </div>
      </div>
    `;
  };

  const html = `
    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-lg border border-white/5">
      <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10">
        <img id="fac-img-preview" src="${faccaoEditando.imagem || 'https://images.unsplash.com/photo-1594122230689-45899d9e6f69?q=80&w=200&auto=format&fit=crop'}" class="w-full h-full object-cover">
      </div>
      <div class="flex-1 space-y-2">
        <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Imagem</label><input type="file" id="fac-img-file" accept="image/*" onchange="uploadImgTempFaccao(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
        <div><input type="text" id="fac-img-url" value="${faccaoEditando.imagem || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL de imagem..."></div>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-4">
      ${input('fac-nome', 'Nome da Facção', faccaoEditando.nome)}
      ${textarea('fac-desc', 'Descrição', faccaoEditando.descricao)}
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Objetivos</h3>
      <div id="fac-lista-objetivos" class="mb-3 space-y-2"></div>
      <div class="flex gap-2 p-3 bg-black/20 rounded-lg border border-white/5">
        <input type="text" id="fac-obj-desc" placeholder="Descreva um objetivo" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addObjetivoFaccao()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg transition">+</button>
      </div>
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Conexões</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${createLinkSection('Membros', 'membros', mundoAtual.personagens || [])}
        ${createLinkSection('Locais', 'locais', mundoAtual.locais || [])}
      </div>
    </div>
  `;

  abrirModal(isNovo ? 'Nova Facção' : 'Editar Facção', html, () => {
    const novoNome = document.getElementById('fac-nome').value;
    const nomeAntigo = faccaoEditando.nome;
    faccaoEditando.nome = novoNome;
    faccaoEditando.descricao = document.getElementById('fac-desc').value;

    if (!isNovo && nomeAntigo !== novoNome) {
      mundoAtual.locais.forEach(loc => {
        if (loc.faccoes) loc.faccoes = loc.faccoes.map(f => f === nomeAntigo ? novoNome : f);
      });
    }

    const originalFaccao = isNovo ? null : mundoAtual.faccoes[index];
    faccaoEditando.locais.forEach(localNome => {
      const loc = mundoAtual.locais.find(l => l.nome === localNome);
      if (loc) {
        if (!loc.faccoes) loc.faccoes = [];
        if (!loc.faccoes.includes(faccaoEditando.nome)) loc.faccoes.push(faccaoEditando.nome);
      }
    });

    if (originalFaccao && originalFaccao.locais) {
      originalFaccao.locais.forEach(localNome => {
        if (!faccaoEditando.locais.includes(localNome)) {
          const loc = mundoAtual.locais.find(l => l.nome === localNome);
          if (loc && loc.faccoes) loc.faccoes = loc.faccoes.filter(f => f !== originalFaccao.nome);
        }
      });
    }

    if (isNovo) mundoAtual.faccoes.push(faccaoEditando); else mundoAtual.faccoes[index] = faccaoEditando;
    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });
  renderListasFaccao();
}

function renderListasFaccao() {
  const divObj = document.getElementById('fac-lista-objetivos');
  if (divObj) {
    divObj.innerHTML = faccaoEditando.objetivos.map((obj, i) => `
      <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
        <span class="text-[#cbd5e1]">${obj}</span>
        <button onclick="removerListaFaccao('objetivos', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button>
      </div>
    `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum objetivo traçado.</span>';
  }
  const renderLinkList = (arrayName) => {
    const container = document.getElementById(`lista-faccao-${arrayName}`);
    if (!container) return;
    container.innerHTML = faccaoEditando[arrayName].map((nome, i) => `
      <span class="flex items-center gap-1 bg-blue-900/30 text-blue-200 px-3 py-1 rounded-full text-xs border border-blue-500/30 shadow-sm">
        ${nome} <button onclick="removerListaFaccao('${arrayName}', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-1 text-sm leading-none">&times;</button>
      </span>
    `).join('');
  };
  renderLinkList('membros');
  renderLinkList('locais');
}

function addObjetivoFaccao() {
  const desc = document.getElementById('fac-obj-desc').value.trim();
  if (!desc) return;
  faccaoEditando.objetivos.push(desc);
  document.getElementById('fac-obj-desc').value = '';
  renderListasFaccao();
}

function addLinkFaccao(arrayName) {
  const select = document.getElementById(`select-faccao-${arrayName}`);
  const valor = select.value;
  if (!valor) return;
  if (!faccaoEditando[arrayName].includes(valor)) {
    faccaoEditando[arrayName].push(valor);
    renderListasFaccao();
  } else {
    toast('Este item já está vinculado.', 'error');
  }
  select.value = '';
}

function removerListaFaccao(arrayName, index) {
  faccaoEditando[arrayName].splice(index, 1);
  renderListasFaccao();
}

// ==========================================
// ABA: LENDAS
// ==========================================
function renderLendas(c) {
  c.innerHTML = `
    <div class="flex flex-col md:flex-row gap-4 mb-6 justify-between items-start md:items-center">
      <div class="flex-1 w-full">
        <input type="text" id="input-busca-lenda" oninput="atualizarListaLendas()" value="${buscaLenda}" 
          placeholder="Buscar lenda por nome ou descrição..." 
          class="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2.5 px-4 rounded-lg whitespace-nowrap transition" onclick="editarLenda()">+ Nova Lenda</button>
    </div>
    <div id="lista-lendas-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      ${gerarHTMLListaLendas()}
    </div>
  `;
}

function gerarHTMLListaLendas() {
  let lendas = mundoAtual.lendas || [];
  if (buscaLenda) {
    const termo = buscaLenda.toLowerCase();
    lendas = lendas.filter(l => 
      (l.nome || '').toLowerCase().includes(termo) || 
      (l.descricao || '').toLowerCase().includes(termo)
    );
  }

  return lendas.map((l) => {
    const realIndex = mundoAtual.lendas.indexOf(l);
    return `
    <div class="relative group p-5 rounded-xl cursor-pointer shadow-lg border border-white/10 hover:border-amber-500/50 bg-black/40 hover:bg-white/5 transition-all duration-300 flex flex-col justify-between min-h-[130px]" 
         onclick="abrirVisualLenda(${realIndex})" oncontextmenu="abrirMenuContexto(event, 'lenda', ${realIndex})">
      <div>
        <div class="mb-2">
          <span class="text-[9px] bg-amber-900/40 text-amber-300 border border-amber-800/50 px-2 py-0.5 rounded uppercase font-bold tracking-widest">Lenda</span>
        </div>
        <h4 class="font-serif text-xl text-white group-hover:text-amber-400 transition-colors leading-tight">${l.nome}</h4>
        <p class="text-xs text-[#94a3b8] line-clamp-3 mt-2">${l.descricao || 'Sem descrição...'}</p>
      </div>
    </div>
    `;
  }).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-full text-center py-8">Nenhuma lenda encontrada.</p>';
}

window.atualizarListaLendas = function () {
  const input = document.getElementById('input-busca-lenda');
  if (input) buscaLenda = input.value;
  const container = document.getElementById('lista-lendas-container');
  if (container) container.innerHTML = gerarHTMLListaLendas();
};

function abrirVisualLenda(index, fromStack = false) {
  if (!fromStack) window._modalNavStack = [];
  const l = mundoAtual.lendas[index];
  if (!l) return;
  lendaIndexAtual = index;

  const vlendImg = document.getElementById('vlend-img');
  if (vlendImg) vlendImg.style.display = 'none';

  document.getElementById('vlend-nome').textContent = l.nome;
  document.getElementById('vlend-desc').textContent = l.descricao || 'Nenhuma descrição registrada.';

  const renderLinks = (arr, tipo, fallback) => (arr || []).map(nome => renderLinkBadge(tipo, nome, 'text-xs')).join('') || `<span class="text-xs text-[#94a3b8] italic">${fallback}</span>`;
  document.getElementById('vlend-links-locais').innerHTML = renderLinks(l.locais, 'local', 'Nenhum local.');

  document.getElementById('modal-view-lenda').classList.remove('hidden');
  document.getElementById('modal-view-lenda').classList.add('flex');
}

function fecharVisualLenda(skipBack = false) {
  const el = document.getElementById('modal-view-lenda');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicaoLenda() {
  window._modalNavStack = [];
  fecharVisualLenda(true);
  editarLenda(lendaIndexAtual);
}

function editarLenda(index = -1) {
  const isNovo = index === -1;
  if (isNovo) {
    lendaEditando = { nome: '', descricao: '', imagem: '', locais: [] };
  } else {
    lendaEditando = JSON.parse(JSON.stringify(mundoAtual.lendas[index]));
    if (!lendaEditando.locais) lendaEditando.locais = [];
  }

  const input = (id, label, val, type = 'text') => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><input type="${type}" id="${id}" value="${val || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"></div>`;
  const textarea = (id, label, val) => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><textarea id="${id}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-32 resize-none">${val || ''}</textarea></div>`;

  const createLinkSection = (title, arrayName, optionsArray) => {
    return `
      <div class="mb-4 bg-black/20 p-4 rounded-lg border border-white/5">
        <h4 class="text-[10px] text-[#94a3b8] uppercase tracking-widest mb-2 font-bold">${title}</h4>
        <div id="lend-lista-${arrayName}" class="mb-3 flex flex-wrap gap-2"></div>
        <div class="relative">
          <select id="lend-select-${arrayName}" onchange="addLinkLenda('${arrayName}')" class="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 appearance-none cursor-pointer hover:border-white/30 transition">
            <option value="">+ Adicionar ${title}...</option>
            ${optionsArray.map(opt => `<option value="${opt.nome}">${opt.nome}</option>`).join('')}
          </select>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#94a3b8]">
            <svg class="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
          </div>
        </div>
      </div>
    `;
  };

  const html = `
    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-lg border border-white/5">
      <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10">
        <img id="lend-img-preview" src="${lendaEditando.imagem || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=200&auto=format&fit=crop'}" class="w-full h-full object-cover">
      </div>
      <div class="flex-1 space-y-2">
        <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Imagem</label><input type="file" id="lend-img-file" accept="image/*" onchange="uploadImgTempLenda(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
        <div><input type="text" id="lend-img-url" value="${lendaEditando.imagem || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL de imagem..."></div>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-4">
      ${input('lend-nome', 'Nome da Lenda', lendaEditando.nome)}
      ${textarea('lend-desc', 'Descrição', lendaEditando.descricao)}
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Conexões</h3>
      <div class="grid grid-cols-1 gap-4">
        ${createLinkSection('Locais', 'locais', mundoAtual.locais || [])}
      </div>
    </div>
  `;

  abrirModal(isNovo ? 'Nova Lenda' : 'Editar Lenda', html, () => {
    const novoNome = document.getElementById('lend-nome').value;
    const nomeAntigo = lendaEditando.nome;
    lendaEditando.nome = novoNome;
    lendaEditando.descricao = document.getElementById('lend-desc').value;

    if (!isNovo && nomeAntigo !== novoNome) {
      mundoAtual.locais.forEach(loc => {
        if (loc.lendas) loc.lendas = loc.lendas.map(l => l === nomeAntigo ? novoNome : l);
      });
    }

    const originalLenda = isNovo ? null : mundoAtual.lendas[index];
    lendaEditando.locais.forEach(localNome => {
      const loc = mundoAtual.locais.find(l => l.nome === localNome);
      if (loc) {
        if (!loc.lendas) loc.lendas = [];
        if (!loc.lendas.includes(lendaEditando.nome)) loc.lendas.push(lendaEditando.nome);
      }
    });

    if (originalLenda && originalLenda.locais) {
      originalLenda.locais.forEach(localNome => {
        if (!lendaEditando.locais.includes(localNome)) {
          const loc = mundoAtual.locais.find(l => l.nome === localNome);
          if (loc && loc.lendas) loc.lendas = loc.lendas.filter(l => l !== originalLenda.nome);
        }
      });
    }

    if (isNovo) mundoAtual.lendas.push(lendaEditando); else mundoAtual.lendas[index] = lendaEditando;
    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });
  renderListasLenda();
}

function renderListasLenda() {
  const renderLinkList = (arrayName) => {
    const container = document.getElementById(`lend-lista-${arrayName}`);
    if (!container) return;
    container.innerHTML = lendaEditando[arrayName].map((nome, i) => `
      <span class="flex items-center gap-1 bg-blue-900/30 text-blue-200 px-3 py-1 rounded-full text-xs border border-blue-500/30 shadow-sm">
        ${nome} <button onclick="removerListaLenda('${arrayName}', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-1 text-sm leading-none">&times;</button>
      </span>
    `).join('');
  };
  renderLinkList('locais');
}

function addLinkLenda(arrayName) {
  const select = document.getElementById(`lend-select-${arrayName}`);
  const valor = select.value;
  if (!valor) return;
  if (!lendaEditando[arrayName].includes(valor)) {
    lendaEditando[arrayName].push(valor);
    renderListasLenda();
  } else {
    toast('Este item já está vinculado.', 'error');
  }
  select.value = '';
}

function removerListaLenda(arrayName, index) {
  lendaEditando[arrayName].splice(index, 1);
  renderListasLenda();
}

// ==========================================
// ABA: CAMPANHAS
// ==========================================
function renderCampanhasMundo(c) {
  if (campanhaAtual) {
    const campanhasDoMundo = mundoAtual.campanhas || [];
    const pertenceAoMundo = campanhasDoMundo.includes(campanhaAtual)
      || (campanhaAtual._mundoId && String(campanhaAtual._mundoId) === String(mundoAtual.id));

    if (pertenceAoMundo) {
      renderizarAbaCampanha(c);
      return;
    } else {
      // Era campanha de outro mundo — limpa para não vazar
      if (typeof resetarEstadoCampanha === 'function') resetarEstadoCampanha();
      else campanhaAtual = null;
    }
  }

  const campanhas = mundoAtual.campanhas || [];

  c.innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <h3 class="text-lg font-serif text-white">Campanhas do Mundo</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg transition" onclick="criarNovaCampanhaMundo()">+ Nova Campanha</button>
    </div>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${campanhas.length === 0 ? '<p class="text-[#94a3b8] italic text-sm col-span-3">Nenhuma campanha criada.</p>' : ''}
      
      ${campanhas.map((cp, i) => `
        <div class="relative group p-6 rounded-xl cursor-pointer shadow-lg border border-white/10 hover:border-blue-500/50 bg-black/40 hover:bg-white/5 transition-all duration-300 flex flex-col justify-between min-h-[160px]" onclick="abrirCampanhaMundo(${i})" oncontextmenu="abrirMenuContexto(event, 'campanha', ${i})">
          <div>
            <h3 class="font-serif text-2xl text-white mb-2 leading-tight drop-shadow-md group-hover:text-blue-400 transition-colors">${cp.nome}</h3>
            <p class="text-sm text-[#94a3b8] line-clamp-3">${cp.descricao || 'Nenhuma descrição fornecida.'}</p>
          </div>
          <div class="mt-4">
            <span class="text-[10px] bg-blue-900/40 text-blue-300 border border-blue-800/50 px-2 py-1 rounded-md uppercase font-bold tracking-wider">Campanha</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function criarNovaCampanhaMundo() {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Campanha</label><input type="text" id="cp-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white" placeholder="Ex: A Fúria do Dragão..."></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição Curta</label><textarea id="cp-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none" placeholder="Um breve resumo..."></textarea></div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">URL da Imagem de Fundo (Opcional)</label>
        <input type="text" id="cp-img" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-xs" placeholder="https://...">
      </div>
    </div>
  `;

  abrirModal('Criar Nova Campanha', html, async () => {
    const nome = document.getElementById('cp-nome').value;
    const descricao = document.getElementById('cp-desc').value;
    const imagem = document.getElementById('cp-img').value;
    if (!nome) return toast('O nome é obrigatório.', 'error');

    if (!mundoAtual.campanhas) mundoAtual.campanhas = [];
    mundoAtual.campanhas.push({
      id: Date.now().toString(),
      nome,
      descricao,
      capa: imagem,
      npcs: [],
      aventuras: []
    });

    await salvarMundo();
    fecharModal();
    renderizarAbaMundo();
  });
}

// ==========================================
// MAPA E LINHA DO TEMPO
// ==========================================
function renderMapa(c) {
  const pins = mundoAtual.mapa?.pins || [];

  c.innerHTML = `
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-serif text-white">Mapa do Mundo</h3>
      <div><input type="file" id="upload-mapa" class="hidden" accept="image/*" onchange="uploadMapa(this)"><button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="document.getElementById('upload-mapa').click()">Upload de Imagem</button></div>
    </div>
    
    <div class="flex gap-4 mb-2 text-xs text-[#94a3b8]">
      <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-full bg-red-500 border border-white"></span> Localização</span>
      <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-full bg-blue-500 border border-white"></span> Nota</span>
    </div>

    <div class="relative bg-black/50 rounded-lg overflow-hidden border border-white/10 min-h-[400px]" id="container-mapa" onclick="abrirModalNovoPin(event)">
      ${mundoAtual.mapa?.imagem ? `<img src="${mundoAtual.mapa.imagem}" class="w-full h-auto object-contain select-none pointer-events-none" id="img-mapa">` : '<div class="absolute inset-0 flex items-center justify-center text-[#94a3b8]">Nenhum mapa enviado.</div>'}
      
      ${pins.map((p) => {
    const cor = p.tipo === 'nota' ? 'bg-blue-500' : 'bg-red-500';
    return `
        <div class="map-pin absolute transform -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing z-10 hover:z-20 group"
             style="left: ${p.x}%; top: ${p.y}%;" 
             data-id="${p.id}"
             onmousedown="iniciarDrag(event, '${p.id}')"
             oncontextmenu="abrirMenuContexto(event, 'pin', '${p.id}')"
             onclick="event.stopPropagation(); abrirPin('${p.id}')">
          
          <div class="w-4 h-4 ${cor} border-2 border-white rounded-full shadow-lg group-hover:scale-125 transition-transform"></div>
          <div class="absolute top-full left-1/2 transform -translate-x-1/2 mt-1 bg-black/80 text-white text-[10px] px-2 py-0.5 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-40">${p.nome || p.localNome}</div>
        </div>
        `;
  }).join('')}
    </div>
  `;
}

function excluirPinContexto(event, id) {
  event.preventDefault();
  event.stopPropagation();

  if (confirm('Deseja excluir este pin do mapa?')) {
    mundoAtual.mapa.pins = mundoAtual.mapa.pins.filter(p => p.id !== id);
    salvarMundo();
    renderizarAbaMundo();
    toast('Pin excluído!', 'success');
  }
}

function abrirModalNovoPin(e) {
  if (!mundoAtual.mapa?.imagem) return;
  const rect = document.getElementById('container-mapa').getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;

  pinEmCriacao = { x, y };

  document.getElementById('pin-select-local').innerHTML = '<option value="">Selecione um local...</option>' +
    (mundoAtual.locais || []).map(l => `<option value="${l.nome}">${l.nome}</option>`).join('');

  document.querySelector('input[name="pin-tipo"][value="local"]').checked = true;
  togglePinFields();
  document.getElementById('pin-nota-titulo').value = '';
  document.getElementById('pin-nota-desc').value = '';

  resetBtnPin();

  document.getElementById('modal-pin').classList.remove('hidden');
  document.getElementById('modal-pin').classList.add('flex');
}

function togglePinFields() {
  const tipo = document.querySelector('input[name="pin-tipo"]:checked').value;
  document.getElementById('pin-campo-local').classList.toggle('hidden', tipo !== 'local');
  document.getElementById('pin-campo-nota').classList.toggle('hidden', tipo !== 'nota');
}

async function salvarPin() {
  if (!pinEmCriacao) return;
  const tipo = document.querySelector('input[name="pin-tipo"]:checked').value;

  let novoPin = { id: Date.now().toString(), x: pinEmCriacao.x, y: pinEmCriacao.y, tipo };

  if (tipo === 'local') {
    const localNome = document.getElementById('pin-select-local').value;
    if (!localNome) return toast('Selecione um local.', 'error');
    novoPin.localNome = localNome;
    novoPin.nome = localNome;
  } else {
    const titulo = document.getElementById('pin-nota-titulo').value;
    if (!titulo) return toast('Digite o título da nota.', 'error');
    novoPin.nome = titulo;
    novoPin.descricao = document.getElementById('pin-nota-desc').value;
  }

  if (!mundoAtual.mapa.pins) mundoAtual.mapa.pins = [];
  mundoAtual.mapa.pins.push(novoPin);
  await salvarMundo();

  document.getElementById('modal-pin').classList.add('hidden');
  renderizarAbaMundo();
}

function abrirPin(id) {
  if (isDragging) return;
  const pin = mundoAtual.mapa.pins.find(p => p.id === id);
  if (!pin) return;

  if (pin.tipo === 'local') {
    const index = mundoAtual.locais.findIndex(l => l.nome === pin.localNome);
    if (index !== -1) {
      abrirVisualLocal(index);
    } else {
      toast('Local não encontrado (pode ter sido deletado).', 'error');
    }
  } else {
    notaAtualId = id;
    document.getElementById('nota-titulo-view').textContent = pin.nome;
    document.getElementById('nota-desc-view').textContent = pin.descricao || 'Sem descrição.';
    document.getElementById('modal-nota').classList.remove('hidden');
    document.getElementById('modal-nota').classList.add('flex');
  }
}

function iniciarDrag(e, id) {
  if (e.button !== 0) return;
  e.stopPropagation();

  const pinEl = e.currentTarget;
  const pinData = mundoAtual.mapa.pins.find(p => p.id === id);
  if (!pinData) return;

  pinArrastando = pinData;
  const containerRect = document.getElementById('container-mapa').getBoundingClientRect();

  dragStartX = e.clientX;
  dragStartY = e.clientY;
  pinStartX = pinData.x;
  pinStartY = pinData.y;

  isDragging = false;

  function moverDrag(ev) {
    const dx = ev.clientX - dragStartX;
    const dy = ev.clientY - dragStartY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) isDragging = true;

    if (isDragging) {
      const newX = Math.max(0, Math.min(100, pinStartX + (dx / containerRect.width) * 100));
      const newY = Math.max(0, Math.min(100, pinStartY + (dy / containerRect.height) * 100));
      pinEl.style.left = `${newX}%`;
      pinEl.style.top = `${newY}%`;
      pinArrastando.x = newX;
      pinArrastando.y = newY;
    }
  }

  function finalizarDrag() {
    document.removeEventListener('mousemove', moverDrag);
    document.removeEventListener('mouseup', finalizarDrag);
    if (isDragging) {
      salvarMundo();
      setTimeout(() => { isDragging = false; }, 100);
    }
  }

  document.addEventListener('mousemove', moverDrag);
  document.addEventListener('mouseup', finalizarDrag);
}

function deletarNotaAtual() {
  if (!notaAtualId) return;
  if (!confirm('Deseja excluir esta nota?')) return;
  mundoAtual.mapa.pins = mundoAtual.mapa.pins.filter(p => p.id !== notaAtualId);
  salvarMundo();
  document.getElementById('modal-nota').classList.add('hidden');
  renderizarAbaMundo();
  toast('Nota excluída!', 'success');
}

function editarNotaAtual() {
  const pin = mundoAtual.mapa.pins.find(p => p.id === notaAtualId);
  if (!pin) return;

  document.getElementById('modal-nota').classList.add('hidden');

  pinEmCriacao = { x: pin.x, y: pin.y };
  document.querySelector('input[name="pin-tipo"][value="nota"]').checked = true;
  togglePinFields();
  document.getElementById('pin-nota-titulo').value = pin.nome;
  document.getElementById('pin-nota-desc').value = pin.descricao || '';

  const btnSalvar = document.getElementById('btn-salvar-pin');
  btnSalvar.textContent = 'Salvar Alterações';
  btnSalvar.onclick = async () => {
    pin.nome = document.getElementById('pin-nota-titulo').value;
    pin.descricao = document.getElementById('pin-nota-desc').value;
    await salvarMundo();
    document.getElementById('modal-pin').classList.add('hidden');
    renderizarAbaMundo();
    resetBtnPin();
  };

  document.getElementById('modal-pin').classList.remove('hidden');
  document.getElementById('modal-pin').classList.add('flex');
}

function resetBtnPin() {
  const btnSalvar = document.getElementById('btn-salvar-pin');
  btnSalvar.textContent = 'Adicionar Pin';
  btnSalvar.onclick = salvarPin;
}

function fecharModalPin() {
  document.getElementById('modal-pin').classList.add('hidden');
  resetBtnPin();
}

async function uploadMapa(input) {
  if (!input.files || input.files.length === 0) return;

  const formData = new FormData();
  formData.append('mapa', input.files[0]);

  try {
    const res = await fetch(`/admin/worlds/${mundoAtual.id}/upload`, {
      method: 'POST',
      body: formData
    });

    if (res.ok) {
      const data = await res.json();
      const imgElement = document.getElementById('mapa-img') || document.getElementById('img-mapa');
      if (imgElement) imgElement.src = data.url;

      if (!mundoAtual.mapa) mundoAtual.mapa = {};
      mundoAtual.mapa.imagem = data.url;

      salvarMundo();
      toast('Imagem carregada e salva!', 'success');
    } else {
      toast('Erro no servidor ao subir a imagem.', 'error');
    }
  } catch (err) {
    console.error('Erro no upload:', err);
    toast('Erro de rede ao subir imagem.', 'error');
  }
}

function renderLinhaTempo(c) {
  c.innerHTML = `
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-serif text-white">Linha do Tempo</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="editarEvento()">+ Novo Evento</button>
    </div>
    <div class="relative border-l border-white/10 ml-4 space-y-8 pb-4">
      ${mundoAtual.linhaTempo.length === 0 ? '<p class="text-[#94a3b8] italic text-sm pl-6">Nenhum evento registrado.</p>' : ''}
      ${mundoAtual.linhaTempo.map((e, i) => `
        <div class="relative pl-6 cursor-pointer group" onclick="editarEvento(${i})" oncontextmenu="abrirMenuContexto(event, 'evento', ${i})">
          <div class="absolute -left-[5px] top-1.5 w-2.5 h-2.5 bg-blue-500 rounded-full group-hover:scale-125 transition"></div>
          <span class="text-xs text-blue-400 font-mono">${e.data}</span>
          <h4 class="text-white font-serif mt-1">${e.nome}</h4>
          <p class="text-sm text-[#94a3b8] mt-1">${e.descricao}</p>
        </div>
      `).join('')}
    </div>
  `;
}

function editarEvento(index = -1) {
  const isNovo = index === -1;
  const e = isNovo ? { data: '', nome: '', descricao: '' } : mundoAtual.linhaTempo[index];
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Data / Era</label><input type="text" id="e-data" value="${e.data || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Evento</label><input type="text" id="e-nome" value="${e.nome || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição</label><textarea id="e-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24">${e.descricao || ''}</textarea></div>
    </div>
  `;
  abrirModal(isNovo ? 'Novo Evento' : 'Editar Evento', html, () => {
    const novo = { data: document.getElementById('e-data').value, nome: document.getElementById('e-nome').value, descricao: document.getElementById('e-desc').value };
    if (isNovo) mundoAtual.linhaTempo.push(novo); else mundoAtual.linhaTempo[index] = novo;
    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });
}

// --- FUNÇÕES DE EXCLUSÃO DIRETA (BOTÕES VERMELHOS) ---
function excluirLocalDefinitivo(index) {
  if (!confirm('Tem certeza que deseja excluir este Local? Ele será removido de todas as conexões.')) return;
  const localDeletado = mundoAtual.locais[index];

  // Se for um Principal, deleta os filhos também do array local
  if (localDeletado.tipo === 'principal') {
    mundoAtual.locais = mundoAtual.locais.filter(l => l.principal_id !== localDeletado.id);
  }

  mundoAtual.locais.splice(mundoAtual.locais.indexOf(localDeletado), 1);

  fecharVisualLocal();
  salvarMundo();
  renderizarAbaMundo();
  toast('Local excluído!', 'success');
}

function excluirFaccaoDefinitiva(index) {
  if (!confirm('Tem certeza que deseja excluir esta Facção?')) return;
  mundoAtual.faccoes.splice(index, 1);
  fecharVisualFaccao();
  salvarMundo();
  renderizarAbaMundo();
  toast('Facção excluída!', 'success');
}

function excluirLendaDefinitiva(index) {
  if (!confirm('Tem certeza que deseja excluir esta Lenda?')) return;
  mundoAtual.lendas.splice(index, 1);
  fecharVisualLenda();
  salvarMundo();
  renderizarAbaMundo();
  toast('Lenda excluída!', 'success');
}

// ==========================================
// FERRAMENTAS
// ==========================================
function abrirTabelasRolagem() {
  const tabelas = {
    "NPCs (Aparência)": ["Um homem alto e magro", "Uma mulher de cabelos prateados", "Um anão de barba ruiva", "Uma elfa com cicatriz no olho", "Um ser encapuzado e misterioso"],
    "Acontecimentos (Viagem)": ["Encontro com mercadores", "Emboscada de bandidos", "Tempestade repentina", "Um santuário abandonado", "Um viajante ferido pedindo ajuda"]
  };
  const html = Object.entries(tabelas).map(([nome, itens]) => `
    <div class="mb-4 bg-black/20 p-4 rounded-lg border border-white/5">
      <h4 class="font-serif text-white mb-2">${nome}</h4>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-xs py-1 px-3 rounded mb-3" onclick="rolarTabela('${nome}')">Rolar 1d${itens.length}</button>
      <p id="result-${nome.replace(/\s/g, '')}" class="text-lg text-blue-400 font-medium">...</p>
    </div>
  `).join('');
  document.getElementById('modal-dinamico-titulo').textContent = 'Tabelas de Rolagem';
  document.getElementById('modal-dinamico-conteudo').innerHTML = html;
  document.getElementById('modal-dinamico-btn').classList.add('hidden');
  document.getElementById('modal-dinamico').classList.remove('hidden');
  document.getElementById('modal-dinamico').classList.add('flex');
  window._tabelasRolagem = tabelas;
}

function rolarTabela(nome) {
  const tabela = window._tabelasRolagem[nome];
  const resultado = tabela[Math.floor(Math.random() * tabela.length)];
  document.getElementById(`result-${nome.replace(/\s/g, '')}`).textContent = resultado;
}


// ==========================================
// NOVA FUNCIONALIDADE: DRAG & DROP DE QUESTS
// ==========================================
// O modal de Arco é renderizado pelo campaigns.js. Para não precisarmos editar lá,
// vamos usar um MutationObserver para injetar a lógica assim que o modal abrir.
document.addEventListener('DOMContentLoaded', () => {
  const modalArco = document.getElementById('modal-view-arco');

  if (modalArco) {
    const observerArco = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.target.id === 'modal-view-arco' && !mutation.target.classList.contains('hidden')) {
          initQuestDrag();
        }
      });
    });
    observerArco.observe(modalArco, { attributes: true, attributeFilter: ['class'] });
  }
});

let draggedQuestItem = null;

function initQuestDrag() {
  const lista = document.getElementById('va-lista-quests');
  if (!lista) return;

  // Pega todos os itens que foram renderizados (assumindo que tenham a classe .glass)
  const items = lista.children;

  Array.from(items).forEach(item => {
    // Adicionamos o atributo draggable dinamicamente
    item.setAttribute('draggable', 'true');
    item.classList.add('cursor-grab', 'active:cursor-grabbing');

    // Remove ouvintes antigos para não duplicar
    item.removeEventListener('dragstart', handleDragStart);
    item.removeEventListener('dragend', handleDragEnd);
    item.removeEventListener('dragover', handleDragOver);

    item.addEventListener('dragstart', handleDragStart);
    item.addEventListener('dragend', handleDragEnd);
    item.addEventListener('dragover', handleDragOver);
  });
}

function handleDragStart(e) {
  draggedQuestItem = this;
  setTimeout(() => this.classList.add('opacity-50', 'border-blue-500', 'border-dashed'), 0);
}

function handleDragEnd(e) {
  this.classList.remove('opacity-50', 'border-blue-500', 'border-dashed');
  draggedQuestItem = null;
  salvarNovaOrdemQuests();
}

function handleDragOver(e) {
  e.preventDefault();
  if (!draggedQuestItem || draggedQuestItem === this) return;

  const rect = this.getBoundingClientRect();
  const depois = e.clientY > rect.top + rect.height / 2;

  // Insere no DOM
  if (depois) {
    this.parentNode.insertBefore(draggedQuestItem, this.nextSibling);
  } else {
    this.parentNode.insertBefore(draggedQuestItem, this);
  }
}

async function salvarNovaOrdemQuests() {
  const lista = document.getElementById('va-lista-quests');
  // Assume que as quests renderizadas têm um data-id ou data-index
  const novaOrdemIds = [...lista.children].map(el => el.dataset.id || el.dataset.index);

  // 1. Tenta atualizar o array local para que o salvarMundo não sobrescreva com a ordem antiga
  if (window.mundoAtual && window.arcoIndexAtual !== undefined && window.campanhaIndexAtual !== undefined) {
    const campanha = window.mundoAtual.campanhas[window.campanhaIndexAtual];
    if (campanha && campanha.arcos && campanha.arcos[window.arcoIndexAtual]) {
      const arco = campanha.arcos[window.arcoIndexAtual];
      if (arco.quests) {
        const questsReordenadas = [];
        novaOrdemIds.forEach(id => {
          const q = arco.quests.find(x => String(x.id) === String(id) || String(x.index) === String(id));
          if (q) questsReordenadas.push(q);
        });
        // Se encontrou todas, atualiza a ordem
        if (questsReordenadas.length === arco.quests.length) {
          arco.quests = questsReordenadas;
        }
      }
    }
  }

  // 2. Salva as alterações no backend (via rota sync global)
  if (typeof window.salvarMundo === 'function') {
    window.salvarMundo();
  }

  // 3. Se o backend tiver a rota dedicada com IDs do banco, chama ela também para garantir a ordem no SQL
  if (window.mundoAtual && novaOrdemIds.every(id => !isNaN(id))) {
    await fetch(`/admin/worlds/${window.mundoAtual.id}/quests/reorder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: novaOrdemIds })
    });
  }

  if (typeof window.toast === 'function') window.toast('Ordem das quests atualizada!', 'success');
}