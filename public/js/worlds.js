// --- GERENCIADOR DE MUNDOS ---
let mundoAtual = null;
let abaMundoAtual = 'locais';

// Carrega a lista de mundos na tela principal
async function carregarMundos() {
  const res = await fetch('/admin/worlds');
  const mundos = await res.json();
  const container = document.getElementById('lista-mundos');
  
  if (!container) return; // Evita erro se não estiver na tela certa

  container.innerHTML = mundos.map(m => `
    <div class="glass p-4 rounded-xl cursor-pointer hover:border-blue-500/50 transition relative group" onclick="abrirMundo(${m.id})">
      <div class="h-40 bg-black/50 rounded-lg mb-3 overflow-hidden">
        ${m.capa ? `<img src="${m.capa}" class="w-full h-full object-cover">` : `<div class="w-full h-full flex items-center justify-center text-xs text-[#94a3b8]">Sem Capa</div>`}
      </div>
      <h3 class="font-serif text-white text-xl">${m.nome}</h3>
      <p class="text-xs text-[#94a3b8] line-clamp-2">${m.descricao || 'Nenhuma descrição.'}</p>
    </div>
  `).join('') || '<p class="text-[#94a3b8] italic">Nenhum mundo criado.</p>';
}

// Abre o mundo selecionado
async function abrirMundo(id) {
  const res = await fetch(`/admin/worlds/${id}`);
  mundoAtual = await res.json();
  
  document.getElementById('view-mundos').classList.add('hidden');
  document.getElementById('mundo-header').classList.remove('hidden');
  document.getElementById('mundo-abas').classList.remove('hidden');
  document.getElementById('mundo-nome-titulo').textContent = mundoAtual.nome;
  
  mudarAbaMundo('locais');
}

// Fecha o mundo e volta para a lista
function fecharMundo() {
  mundoAtual = null;
  document.getElementById('view-mundos').classList.remove('hidden');
  document.getElementById('mundo-header').classList.add('hidden');
  document.getElementById('mundo-abas').classList.add('hidden');
  document.getElementById('conteudo-mundo').innerHTML = '';
  carregarMundos();
}

// Salva o mundo no banco (chamado após apagar ou adicionar algo)
async function salvarMundo() {
  if (!mundoAtual) return;
  await fetch(`/admin/worlds/${mundoAtual.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mundoAtual)
  });
}

// Muda entre as abas (Locais, Facções, etc)
function mudarAbaMundo(aba) {
  abaMundoAtual = aba;
  
  // Atualiza o botão ativo
  document.querySelectorAll('.aba-mundo').forEach(b => {
    b.className = 'aba-mundo px-4 py-2 rounded-lg text-sm font-medium text-[#94a3b8] hover:text-white bg-white/5 transition';
  });
  const btnAtivo = document.querySelector(`.aba-mundo[data-aba="${aba}"]`);
  if (btnAtivo) btnAtivo.className = 'aba-mundo px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600/20 border border-blue-500/30 transition';

  const container = document.getElementById('conteudo-mundo');
  let html = '';

  if (aba === 'locais') {
    html = `
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-serif text-white">Locais</h2>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="addItemSimples('locais')">+ Novo Local</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${(mundoAtual.locais || []).map((l, i) => `
          <div class="glass p-4 rounded-xl border border-white/10 flex flex-col h-48 cursor-context-menu" oncontextmenu="abrirMenuContexto(event, 'locais', ${i})">
            <h3 class="font-serif text-lg text-white">${l.nome}</h3>
            <p class="text-xs text-[#94a3b8] mt-2 line-clamp-3">${l.descricao || 'Sem descrição.'}</p>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic">Nenhum local.</p>'}
      </div>
    `;
  } 
  else if (aba === 'faccoes') {
    html = `
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-serif text-white">Facções</h2>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="addItemSimples('faccoes')">+ Nova Facção</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${(mundoAtual.faccoes || []).map((f, i) => `
          <div class="glass p-4 rounded-xl border border-white/10 flex flex-col h-48 cursor-context-menu" oncontextmenu="abrirMenuContexto(event, 'faccoes', ${i})">
            <h3 class="font-serif text-lg text-white">${f.nome}</h3>
            <p class="text-xs text-[#94a3b8] mt-2 line-clamp-3">${f.descricao || 'Sem descrição.'}</p>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic">Nenhuma facção.</p>'}
      </div>
    `;
  }
  else if (aba === 'lendas') {
    html = `
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-serif text-white">Lendas</h2>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="addItemSimples('lendas')">+ Nova Lenda</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${(mundoAtual.lendas || []).map((l, i) => `
          <div class="glass p-4 rounded-xl border border-white/10 flex flex-col h-48 cursor-context-menu" oncontextmenu="abrirMenuContexto(event, 'lendas', ${i})">
            <h3 class="font-serif text-lg text-white">${l.nome}</h3>
            <p class="text-xs text-[#94a3b8] mt-2 line-clamp-3">${l.descricao || 'Sem descrição.'}</p>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic">Nenhuma lenda.</p>'}
      </div>
    `;
  }
  else if (aba === 'linhaTempo') {
    html = `
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-serif text-white">Linha do Tempo</h2>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="addItemSimples('linhaTempo')">+ Novo Evento</button>
      </div>
      <div class="space-y-4">
        ${(mundoAtual.linhaTempo || []).map((e, i) => `
          <div class="glass p-4 rounded-xl border border-white/10 cursor-context-menu" oncontextmenu="abrirMenuContexto(event, 'linhaTempo', ${i})">
            <span class="text-xs text-blue-400 font-bold">${e.data || 'Data não definida'}</span>
            <h3 class="font-serif text-lg text-white mt-1">${e.titulo}</h3>
            <p class="text-xs text-[#94a3b8] mt-2">${e.descricao || ''}</p>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic">Nenhum evento.</p>'}
      </div>
    `;
  }
  else if (aba === 'campanhas') {
    html = `
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-serif text-white">Campanhas</h2>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="criarCampanha()">+ Nova Campanha</button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${(mundoAtual.campanhas || []).map((c, i) => `
          <div class="glass p-4 rounded-xl border border-white/10 cursor-pointer hover:border-blue-500/50 transition" onclick="abrirCampanhaMundo(${i})">
            <h3 class="font-serif text-xl text-white">${c.nome}</h3>
            <p class="text-xs text-blue-400 mt-1">Campanha</p>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic">Nenhuma campanha.</p>'}
      </div>
    `;
  }
  else if (aba === 'mapa') {
    html = `
      <div class="glass p-4 rounded-xl border border-white/10 text-center">
        <h2 class="text-xl font-serif text-white mb-4">Mapa do Mundo</h2>
        ${mundoAtual.mapaUrl ? `<img src="${mundoAtual.mapaUrl}" class="max-w-full h-auto mx-auto rounded-lg">` : '<p class="text-[#94a3b8] italic">Nenhum mapa enviado.</p>'}
      </div>
    `;
  }

  container.innerHTML = html;
}

// Adiciona um item simples (apenas pede o nome por prompt para facilitar)
async function addItemSimples(tipo) {
  const nome = prompt(`Nome do novo item (${tipo}):`);
  if (!nome) return;

  if (!mundoAtual[tipo]) mundoAtual[tipo] = [];
  mundoAtual[tipo].push({ nome: nome, descricao: '' });
  
  await salvarMundo();
  mudarAbaMundo(abaMundoAtual);
}

// MENU DE BOTÃO DIREITO E EXCLUSÃO
let menuAtivo = false;
function abrirMenuContexto(e, tipo, index) {
  e.preventDefault();
  const menu = document.getElementById('menu-contexto');
  menu.style.left = `${e.pageX}px`;
  menu.style.top = `${e.pageY}px`;
  menu.classList.remove('hidden');
  menuAtivo = true;

  document.getElementById('btn-apagar-item').onclick = async () => {
    if (!confirm('Tem certeza que deseja apagar este item?')) return;
    
    if (mundoAtual && mundoAtual[tipo]) {
      mundoAtual[tipo].splice(index, 1); // Remove do array
      await salvarMundo(); // Salva no banco
      mudarAbaMundo(abaMundoAtual); // Redesenha a tela
    }
    menu.classList.add('hidden');
    menuAtivo = false;
  };
}

// Fecha o menu se clicar em qualquer outro lugar
document.addEventListener('click', (e) => {
  const menu = document.getElementById('menu-contexto');
  if (menu && !menu.contains(e.target) && menuAtivo) {
    menu.classList.add('hidden');
    menuAtivo = false;
  }
});