let campanhaAtual = null;
let mundoDaCampanha = null;
let abaCampanhaAtual = 'dashboard';

// Variáveis para o editor de personagens
let charEditando = null;
let charIndexAtual = -1;

async function carregarCampanhasView() {
  if (campanhaAtual) return;
  
  const res = await fetch('/admin/worlds');
  const mundos = await res.json();
  
  document.getElementById('seletor-campanhas').classList.remove('hidden');
  document.getElementById('campanha-header').classList.add('hidden');
  document.getElementById('campanha-abas').classList.add('hidden');
  document.getElementById('campanha-conteudo').classList.add('hidden');

  const container = document.getElementById('lista-mundos-campanha');
  container.innerHTML = mundos.map(m => `
    <div class="bg-black/20 rounded-lg p-4 border border-white/5 hover:border-blue-500/50 cursor-pointer transition text-center" onclick="selecionarMundoCampanha('${m.id}')">
      <span class="font-serif text-white">${m.nome}</span>
    </div>
  `).join('');
}

async function selecionarMundoCampanha(id) {
  const res = await fetch(`/admin/worlds/${id}`);
  mundoDaCampanha = await res.json();
  if (!mundoDaCampanha.personagens) mundoDaCampanha.personagens = []; // Garante array
  
  document.getElementById('campanha-mundo-nome').textContent = `Mundo: ${mundoDaCampanha.nome}`;
  document.getElementById('seletor-campanhas').innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-xl font-serif text-white">Campanhas de ${mundoDaCampanha.nome}</h2>
      <button class="bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-lg" onclick="criarNovaCampanha()">+ Nova Campanha</button>
    </div>
    <div id="lista-camps" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
  `;
  
  renderizarListaCampanhas();
}

function renderizarListaCampanhas() {
  const container = document.getElementById('lista-camps');
  if (!mundoDaCampanha.campanhas || mundoDaCampanha.campanhas.length === 0) {
    container.innerHTML = '<p class="text-[#94a3b8] italic text-sm">Nenhuma campanha criada neste mundo.</p>';
    return;
  }
  
  container.innerHTML = mundoDaCampanha.campanhas.map((c, i) => `
    <div class="bg-black/20 rounded-lg p-5 border border-white/5 hover:border-blue-500/50 cursor-pointer transition" onclick="abrirCampanha(${i})">
      <h3 class="font-serif text-white text-lg">${c.nome}</h3>
      <p class="text-xs text-[#94a3b8] mt-1">${c.aventuras ? c.aventuras.length : 0} Aventuras</p>
    </div>
  `).join('');
}

function criarNovaCampanha() {
  const nome = prompt("Nome da nova Campanha:");
  if (!nome) return;
  
  if (!mundoDaCampanha.campanhas) mundoDaCampanha.campanhas = [];
  mundoDaCampanha.campanhas.push({ id: Date.now().toString(), nome, aventuras: [] });
  salvarMundoCampanha();
  renderizarListaCampanhas();
}

async function salvarMundoCampanha() {
  const res = await fetch(`/admin/worlds/${mundoDaCampanha.id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mundoDaCampanha)
  });
  if (res.ok) toast('Campanha salva!', 'success');
}

function abrirCampanha(index) {
  campanhaAtual = mundoDaCampanha.campanhas[index];
  campanhaAtual._index = index;
  
  document.getElementById('seletor-campanhas').classList.add('hidden');
  document.getElementById('campanha-header').classList.remove('hidden');
  document.getElementById('campanha-abas').classList.remove('hidden');
  document.getElementById('campanha-conteudo').classList.remove('hidden');
  
  document.getElementById('campanha-nome-titulo').textContent = campanhaAtual.nome;
  mudarAbaCampanha('dashboard');
}

function fecharCampanha() {
  campanhaAtual = null;
  mundoDaCampanha = null;
  document.getElementById('seletor-campanhas').innerHTML = ''; 
  carregarCampanhasView();
}

function mudarAbaCampanha(aba) {
  abaCampanhaAtual = aba;
  document.querySelectorAll('.aba-campanha').forEach(b => {
    b.className = 'aba-campanha px-4 py-2 rounded-lg text-sm font-medium text-[#94a3b8] hover:text-white bg-white/5 transition';
  });
  const btnAtivo = document.querySelector(`.aba-campanha[data-aba="${aba}"]`);
  if(btnAtivo) btnAtivo.className = 'aba-campanha px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600/20 border border-blue-500/30 transition';

  renderizarAbaCampanha();
}

function renderizarAbaCampanha() {
  const c = document.getElementById('campanha-conteudo');
  c.innerHTML = '';
  
  if (abaCampanhaAtual === 'dashboard') renderDashCampanha(c);
  if (abaCampanhaAtual === 'personagens') renderPersonagensCampanha(c);
  if (abaCampanhaAtual === 'aventuras') renderAventuras(c);
}

// --- PAINEL DA CAMPANHA (DASHBOARD) ---
function renderDashCampanha(c) {
  const totalAventuras = campanhaAtual.aventuras ? campanhaAtual.aventuras.length : 0;
  const totalArcos = campanhaAtual.aventuras ? campanhaAtual.aventuras.reduce((acc, av) => acc + (av.arcos ? av.arcos.length : 0), 0) : 0;
  const totalNpcs = mundoDaCampanha.personagens ? mundoDaCampanha.personagens.length : 0;
  
  c.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div class="glass p-6"><p class="text-[11px] text-[#94a3b8] uppercase tracking-widest font-semibold mb-1">NPCs Criados</p><p class="text-3xl font-serif text-white">${totalNpcs}</p></div>
      <div class="glass p-6"><p class="text-[11px] text-[#94a3b8] uppercase tracking-widest font-semibold mb-1">Aventuras</p><p class="text-3xl font-serif text-white">${totalAventuras}</p></div>
      <div class="glass p-6"><p class="text-[11px] text-[#94a3b8] uppercase tracking-widest font-semibold mb-1">Arcos Totais</p><p class="text-3xl font-serif text-blue-400">${totalArcos}</p></div>
    </div>
    <div class="glass p-6">
      <h3 class="font-serif text-white text-lg mb-4">Ferramentas Rápidas</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white font-medium py-2 px-4 rounded-lg" onclick="abrirTabelasRolagem()">Abrir Tabelas de Rolagem</button>
    </div>
  `;
}

// --- PERSONAGENS NA CAMPANHA ---
function renderPersonagensCampanha(c) {
  const fallbackImg = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0iIzEyMTAwRSIvPjxwYXRoIGQ9Ik0xMiAxMmMyLjIxIDAgNC0xLjc5IDQtNHMtMS43OS00LTQtNC00IDEuNzktNCA0IDEuNzkgNCA0IDR6bTAgMmMtMi42NyAwLTggMS4zNC04IDR2MmgxNnYtMmMwLTIuNjYtNS4zMy00LTgtNHoiLz48L3N2Zz4=';
  const personagens = mundoDaCampanha.personagens || [];
  
  c.innerHTML = `
    <div class="flex justify-between items-center mb-6">
      <h3 class="text-lg font-serif text-white">Personagens (NPCs)</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg transition" onclick="editarPersonagemCampanha()">+ Novo Personagem</button>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${personagens.length === 0 ? '<p class="text-[#94a3b8] italic text-sm col-span-3">Nenhum personagem criado. Clique em "+ Novo Personagem".</p>' : ''}
      
      ${personagens.map((p, i) => `
        <div class="relative group h-72 rounded-xl overflow-hidden cursor-pointer shadow-lg border border-white/10 hover:border-blue-500/50 transition-all duration-300" onclick="abrirVisualPersonagemCampanha(${i})">
          <div class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" style="background-image: url('${p.imagem || fallbackImg}');"></div>
          <div class="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent"></div>
          <div class="absolute inset-0 p-5 flex flex-col justify-end">
            <h4 class="font-serif text-2xl text-white drop-shadow-md">${p.nome}</h4>
            <p class="text-xs text-blue-300 font-medium mt-1">Desejo: ${p.desejo || 'Desconhecido'}</p>
            <div class="flex flex-wrap gap-1 mt-3">
               ${(p.relacoes || []).slice(0,2).map(r => `<span class="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white border border-white/20 whitespace-nowrap">${r.alvo}</span>`).join('')}
               ${(p.relacoes || []).length > 2 ? `<span class="text-[10px] text-[#94a3b8]">+${p.relacoes.length - 2}</span>` : ''}
               ${!(p.relacoes && p.relacoes.length > 0) ? `<span class="text-[10px] text-[#94a3b8] italic">Sem relações</span>` : ''}
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function abrirVisualPersonagemCampanha(index) {
  const p = mundoDaCampanha.personagens[index];
  charIndexAtual = index;
  const fallbackImg = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0iIzEyMTAwRSIvPjxwYXRoIGQ9Ik0xMiAxMmMyLjIxIDAgNC0xLjc5IDQtNHMtMS43OS00LTQtNC00IDEuNzktNCA0IDEuNzkgNCA0IDR6bTAgMmMtMi42NyAwLTggMS4zNC04IDR2MmgxNnYtMmMwLTIuNjYtNS4zMy00LTgtNHoiLz48L3N2Zz4=';
  
  document.getElementById('vp-img').src = p.imagem || fallbackImg;
  document.getElementById('vp-nome').textContent = p.nome;
  document.getElementById('vp-desejo').textContent = p.desejo ? `Desejo: ${p.desejo}` : '';
  document.getElementById('vp-segredo').textContent = p.segredo || 'Nenhum segredo conhecido.';
  document.getElementById('vp-gostos').textContent = p.gostos || 'Não informado.';
  document.getElementById('vp-desgostos').textContent = p.desgostos || 'Não informado.';
  document.getElementById('vp-historia').textContent = p.historia || 'Nenhuma história registrada.';
  document.getElementById('vp-notas').textContent = p.notas || 'Nenhuma nota.';
  
  document.getElementById('vp-lista-relacoes').innerHTML = (p.relacoes || []).map(r => `
    <div class="bg-black/30 p-2 rounded border border-white/5 text-sm text-white flex justify-between">
      <span class="font-medium text-blue-400">${r.alvo}</span>
      <span class="text-[#94a3b8] text-xs">${r.tipo}</span>
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma relação.</span>';

  document.getElementById('vp-lista-projetos').innerHTML = (p.projetos || []).map(proj => `
    <div class="bg-black/30 p-3 rounded border border-white/5 text-sm text-white">
      <div class="flex justify-between mb-1">
        <span class="font-medium">${proj.nome}</span>
        <span class="text-xs text-blue-400 font-bold">${proj.progresso}%</span>
      </div>
      <p class="text-xs text-[#94a3b8]">${proj.detalhes || ''}</p>
    </div>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum projeto.</span>';

  document.getElementById('vp-lista-dividas').innerHTML = (p.dividas || []).map(d => `
    <span class="bg-red-900/30 text-red-200 border border-red-900/50 px-3 py-1 rounded-full text-xs">${d}</span>
  `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma dívida.</span>';

  document.getElementById('modal-view-personagem').classList.remove('hidden');
  document.getElementById('modal-view-personagem').classList.add('flex');
}

function fecharVisualPersonagem() {
  document.getElementById('modal-view-personagem').classList.add('hidden');
  document.getElementById('modal-view-personagem').classList.remove('flex');
}

function mudarParaEdicao() {
  fecharVisualPersonagem();
  editarPersonagemCampanha(charIndexAtual);
}

function editarPersonagemCampanha(index = -1) {
  const isNovo = index === -1;
  
  if (isNovo) {
    charEditando = { nome:'', historia:'', desejo:'', segredo:'', gostos:'', desgostos:'', notas:'', imagem:'', relacoes:[], projetos:[], dividas:[] };
  } else {
    charEditando = JSON.parse(JSON.stringify(mundoDaCampanha.personagens[index]));
    if (!charEditando.relacoes) charEditando.relacoes = [];
    if (!charEditando.projetos) charEditando.projetos = [];
    if (!charEditando.dividas) charEditando.dividas = [];
  }

  const input = (id, label, val, type='text') => `
    <div>
      <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label>
      <input type="${type}" id="${id}" value="${val || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
    </div>`;
  const textarea = (id, label, val) => `
    <div>
      <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label>
      <textarea id="${id}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-20 resize-none">${val || ''}</textarea>
    </div>`;

  const outrosPersonagens = (mundoDaCampanha.personagens || []).filter((p, i) => i !== index);

  const html = `
    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-lg border border-white/5">
      <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10">
        <img id="p-img-preview" src="${charEditando.imagem || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0id2hpdGUiPjxyZWN0IHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgZmlsbD0iIzEyMTAwRSIvPjxwYXRoIGQ9Ik0xMiAxMmMyLjIxIDAgNC0xLjc5IDQtNHMtMS43OS00LTQtNC00IDEuNzktNCA0IDEuNzkgNCA0IDR6bTAgMmMtMi42NyAwLTggMS4zNC04IDR2MmgxNnYtMmMwLTIuNjYtNS4zMy00LTgtNHoiLz48L3N2Zz4='}" class="w-full h-full object-cover">
      </div>
      <div class="flex-1 space-y-2">
        <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Foto</label><input type="file" id="p-img-file" accept="image/*" onchange="uploadImgTempCampanha(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
        <div><input type="text" id="p-img-url" value="${charEditando.imagem || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL de imagem..."></div>
      </div>
    </div>
    <div class="grid grid-cols-2 gap-4">
      ${input('p-nome', 'Nome', charEditando.nome)}
      ${input('p-desejo', 'Desejo', charEditando.desejo)}
      ${input('p-segredo', 'Segredo', charEditando.segredo)}
      ${input('p-gostos', 'Gostos', charEditando.gostos)}
      ${input('p-desgostos', 'Desgostos', charEditando.desgostos)}
    </div>
    <div class="grid grid-cols-1 gap-4 mt-4">
      ${textarea('p-historia', 'História', charEditando.historia)}
      ${textarea('p-notas', 'Notas do Mestre', charEditando.notas)}
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Relações</h3>
      <div id="lista-relacoes" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <select id="rel-alvo" class="w-1/2 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
          <option value="">Selecione um personagem...</option>
          ${outrosPersonagens.map(p => `<option value="${p.nome}">${p.nome}</option>`).join('')}
        </select>
        <input type="text" id="rel-tipo" placeholder="Tipo (ex: Inimigo)" class="w-1/2 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addRelacao()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg transition">+</button>
      </div>
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Projetos</h3>
      <div id="lista-projetos" class="mb-3 space-y-2"></div>
      <div class="flex flex-col gap-2 p-3 bg-black/20 rounded-lg border border-white/5">
        <div class="flex gap-2">
          <input type="text" id="proj-nome" placeholder="Nome do projeto" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
          <input type="number" id="proj-prog" placeholder="0%" min="0" max="100" class="w-20 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        </div>
        <input type="text" id="proj-desc" placeholder="Detalhes" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addProjeto()" class="bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-1.5 rounded-lg transition text-xs self-end mt-1">Adicionar</button>
      </div>
    </div>
    <div class="mt-8 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Dívidas</h3>
      <div id="lista-dividas" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="div-desc" placeholder="Descrição da dívida" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
        <button onclick="addDivida()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg transition">+</button>
      </div>
    </div>
  `;

  abrirModal(isNovo ? 'Novo Personagem' : 'Editar Personagem', html, () => {
    charEditando.nome = document.getElementById('p-nome').value;
    charEditando.desejo = document.getElementById('p-desejo').value;
    charEditando.segredo = document.getElementById('p-segredo').value;
    charEditando.gostos = document.getElementById('p-gostos').value;
    charEditando.desgostos = document.getElementById('p-desgostos').value;
    charEditando.historia = document.getElementById('p-historia').value;
    charEditando.notas = document.getElementById('p-notas').value;
    charEditando.imagem = document.getElementById('p-img-url').value;

    if (!mundoDaCampanha.personagens) mundoDaCampanha.personagens = [];
    if (isNovo) mundoDaCampanha.personagens.push(charEditando);
    else mundoDaCampanha.personagens[index] = charEditando;
    
    salvarMundoCampanha(); fecharModal(); renderizarAbaCampanha();
  });

  renderListasPersonagemCampanha();
}

async function uploadImgTempCampanha(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData();
  formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('p-img-url').value = data.url;
    document.getElementById('p-img-preview').src = data.url;
    toast('Imagem carregada!', 'success');
  }
}

function renderListasPersonagemCampanha() {
  const divRel = document.getElementById('lista-relacoes');
  if (divRel) {
    divRel.innerHTML = charEditando.relacoes.map((r, i) => `
      <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
        <span><span class="text-blue-400 font-medium">${r.alvo}</span> - ${r.tipo}</span>
        <button onclick="removerLista('relacoes', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button>
      </div>
    `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma relação registrada.</span>';
  }
  const divProj = document.getElementById('lista-projetos');
  if (divProj) {
    divProj.innerHTML = charEditando.projetos.map((p, i) => `
      <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
        <div class="flex-1">
          <div class="flex justify-between"><span class="font-medium">${p.nome}</span><span class="text-xs text-blue-400">${p.progresso}%</span></div>
          <p class="text-xs text-[#94a3b8]">${p.detalhes}</p>
        </div>
        <button onclick="removerLista('projetos', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-3">X</button>
      </div>
    `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum projeto em andamento.</span>';
  }
  const divDiv = document.getElementById('lista-dividas');
  if (divDiv) {
    divDiv.innerHTML = charEditando.dividas.map((d, i) => `
      <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
        <span>${d}</span>
        <button onclick="removerLista('dividas', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button>
      </div>
    `).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma dívida registrada.</span>';
  }
}

function addRelacao() {
  const alvo = document.getElementById('rel-alvo').value;
  const tipo = document.getElementById('rel-tipo').value.trim();
  if (!alvo || !tipo) return toast('Preencha o personagem e o tipo de relação.', 'error');
  charEditando.relacoes.push({ alvo, tipo });
  document.getElementById('rel-alvo').value = ''; document.getElementById('rel-tipo').value = '';
  renderListasPersonagemCampanha();
}

function addProjeto() {
  const nome = document.getElementById('proj-nome').value.trim();
  const detalhes = document.getElementById('proj-desc').value.trim();
  const progresso = document.getElementById('proj-prog').value || 0;
  if (!nome) return toast('O nome do projeto é obrigatório.', 'error');
  charEditando.projetos.push({ nome, detalhes, progresso });
  document.getElementById('proj-nome').value = ''; document.getElementById('proj-desc').value = ''; document.getElementById('proj-prog').value = '';
  renderListasPersonagemCampanha();
}

function addDivida() {
  const desc = document.getElementById('div-desc').value.trim();
  if (!desc) return;
  charEditando.dividas.push(desc);
  document.getElementById('div-desc').value = '';
  renderListasPersonagemCampanha();
}

function removerLista(tipo, index) {
  charEditando[tipo].splice(index, 1);
  renderListasPersonagemCampanha();
}

// --- AVENTURAS E ARCOS ---
function renderAventuras(c) {
  if (!campanhaAtual.aventuras) campanhaAtual.aventuras = [];
  
  c.innerHTML = `
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-serif text-white">Aventuras & Arcos</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="editarAventura()">+ Nova Aventura</button>
    </div>
    <div class="space-y-6">
      ${campanhaAtual.aventuras.map((av, i) => `
        <div class="bg-black/20 rounded-lg p-5 border border-white/5">
          <div class="flex justify-between items-start mb-4">
            <div>
              <h4 class="font-serif text-white text-xl">${av.nome}</h4>
              <p class="text-xs text-[#94a3b8] mt-1">${av.descricao}</p>
            </div>
            <button class="text-xs text-blue-400 hover:text-blue-300 border border-blue-500/30 px-3 py-1 rounded bg-blue-500/10" onclick="editarArco(${i})">+ Adicionar Arco</button>
          </div>
          <div class="pl-4 border-l border-white/10 space-y-4">
            ${(av.arcos || []).map((ar, j) => `
              <div class="bg-black/30 p-4 rounded border border-white/5">
                <div class="flex justify-between items-center mb-2">
                  <h5 class="text-sm font-medium text-blue-400">${ar.nome}</h5>
                  <div class="space-x-2">
                    <button class="text-[10px] bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/10 transition" onclick="editarQuest(${i}, ${j})">+ Quest</button>
                    <button class="text-[10px] bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/10 transition" onclick="editarSessao(${i}, ${j})">+ Sessão</button>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2 mt-3">
                  <div>
                    <h6 class="text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Quests</h6>
                    ${(ar.quests || []).map(q => `<div class="text-xs text-white mb-1 border-l-2 border-emerald-500 pl-2">${q.nome}</div>`).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma.</span>'}
                  </div>
                  <div>
                    <h6 class="text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Sessões</h6>
                    ${(ar.sessoes || []).map(s => `<div class="text-xs text-white mb-1 border-l-2 border-blue-500 pl-2">${s.nome}</div>`).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma.</span>'}
                  </div>
                </div>
              </div>
            `).join('') || '<p class="text-[#94a3b8] italic text-xs">Nenhum arco criado.</p>'}
          </div>
        </div>
      `).join('') || '<p class="text-[#94a3b8] italic text-sm">Nenhuma aventura criada.</p>'}
    </div>
  `;
}

function editarAventura() {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Aventura</label><input type="text" id="av-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição</label><textarea id="av-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24"></textarea></div>
    </div>
  `;
  abrirModal('Nova Aventura', html, () => {
    campanhaAtual.aventuras.push({ nome: document.getElementById('av-nome').value, descricao: document.getElementById('av-desc').value, arcos: [] });
    salvarMundoCampanha(); fecharModal(); renderizarAbaCampanha();
  });
}

function editarArco(avIndex) {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Arco</label><input type="text" id="ar-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Descrição</label><textarea id="ar-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24"></textarea></div>
    </div>
  `;
  abrirModal('Novo Arco', html, () => {
    campanhaAtual.aventuras[avIndex].arcos.push({ nome: document.getElementById('ar-nome').value, descricao: document.getElementById('ar-desc').value, quests: [], sessoes: [] });
    salvarMundoCampanha(); fecharModal(); renderizarAbaCampanha();
  });
}

function editarQuest(avIndex, arIndex) {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Quest</label><input type="text" id="q-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Detalhes</label><textarea id="q-desc" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24"></textarea></div>
    </div>
  `;
  abrirModal('Nova Quest', html, () => {
    campanhaAtual.aventuras[avIndex].arcos[arIndex].quests.push({ nome: document.getElementById('q-nome').value, descricao: document.getElementById('q-desc').value });
    salvarMundoCampanha(); fecharModal(); renderizarAbaCampanha();
  });
}

function editarSessao(avIndex, arIndex) {
  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome / Número da Sessão</label><input type="text" id="s-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Anotações</label><textarea id="s-notas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-32"></textarea></div>
    </div>
  `;
  abrirModal('Nova Sessão', html, () => {
    campanhaAtual.aventuras[avIndex].arcos[arIndex].sessoes.push({ nome: document.getElementById('s-nome').value, anotacoes: document.getElementById('s-notas').value });
    salvarMundoCampanha(); fecharModal(); renderizarAbaCampanha();
  });
}
