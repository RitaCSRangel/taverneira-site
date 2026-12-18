let tabelasRolagem = [];

// ==========================================
// INICIALIZAÇÃO E SALVAMENTO (COM MIGRAÇÃO)
// ==========================================
function carregarTabelas() {
  const saved = localStorage.getItem('tabelasRolagem');
  if (saved) {
    try { tabelasRolagem = JSON.parse(saved); } catch (e) { tabelasRolagem = []; }
  }
  if (!Array.isArray(tabelasRolagem)) tabelasRolagem = [];
  
  // Migração: Se as entradas antigas eram apenas textos, transforma em objetos
  tabelasRolagem.forEach(t => {
    if (Array.isArray(t.entradas) && typeof t.entradas[0] === 'string') {
      t.entradas = t.entradas.map(e => ({ min: null, max: null, texto: e }));
    }
  });

  // Tabela padrão de exemplo
  if (tabelasRolagem.length === 0 && !localStorage.getItem('tabelasRolagem')) {
    tabelasRolagem = [{
      id: 'exemplo',
      nome: 'Gêneros (Exemplo)',
      dado: 'd10',
      entradas: [
        { min: 1, max: 4, texto: 'Feminino' },
        { min: 5, max: 7, texto: 'Masculino' },
        { min: 8, max: 10, texto: 'Neutro' }
      ]
    }];
    salvarTabelas();
  }
}

function salvarTabelas() {
  localStorage.setItem('tabelasRolagem', JSON.stringify(tabelasRolagem));
}

// ==========================================
// PARSER DE TEXTO PARA RANGE
// ==========================================
function parsearEntrada(linha) {
  linha = linha.trim();
  if (!linha) return null;

  // Tenta encontrar padrões como "1 a 4: Texto", "1-4: Texto", "1 até 4 - Texto"
  let match = linha.match(/^(\d+)\s*(?:-|a|até|to)\s*(\d+)\s*[:\-]?\s*(.+)$/i);
  if (match) {
    return { min: parseInt(match[1]), max: parseInt(match[2]), texto: match[3].trim() };
  }
  
  // Tenta encontrar "1: Texto" (número único)
  match = linha.match(/^(\d+)\s*[:\-]?\s*(.+)$/);
  if (match) {
    const num = parseInt(match[1]);
    return { min: num, max: num, texto: match[2].trim() };
  }

  // Se não tiver número, é uma entrada aleatória (peso 1)
  return { min: null, max: null, texto: linha };
}

// ==========================================
// RENDERIZAÇÃO DA TELA
// ==========================================
function renderTabelasView() {
let tabelasViewCache = [];

async function renderTabelasView() {
  const container = document.getElementById('tabelas-lista') || document.getElementById('view-tabelas');
  if (!container) return;

  container.innerHTML = '<p class="text-[#94a3b8] italic text-sm">Carregando tabelas do banco...</p>';

  try {
    const res = await fetch('/admin/worlds/tabelas');
    if (!res.ok) throw new Error('Erro ao buscar tabelas');
    const data = await res.json();

    tabelasViewCache = (data.tabelas || []).map(t => {
      const total = (t.entradas || []).length;
      return {
        id: t.nome,
        nome: t.nome,
        dado: `d${total || 1}`,
        entradas: (t.entradas || []).map((e, i) => ({
          min: i + 1,
          max: i + 1,
          texto: typeof e === 'string' ? e : (e.texto || e.valor || '')
        }))
      };
    });

    desenharCardsTabelas(container);
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="text-red-400 italic text-sm">Erro ao carregar tabelas do banco.</p>';
  }
}

function desenharCardsTabelas(container) {
  // Mantém o cabeçalho da sua tela (Tabelas de Rolagem + botão + Nova Tabela)
  const html = `
    <div class="flex justify-between items-start mb-6">
      <div>
        <h2 class="text-2xl font-serif text-white">Tabelas de Rolagem</h2>
        <p class="text-sm text-[#94a3b8] mt-1">Crie tabelas com intervalos de dados (ex: 1 a 4: Feminino).</p>
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition" onclick="abrirModalNovaTabela()">+ Nova Tabela</button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      ${tabelasViewCache.map((t, idx) => `
        <div class="glass p-5 rounded-xl border border-white/10 flex flex-col justify-between">
          <div>
            <div class="flex justify-between items-start gap-2 mb-1">
              <h3 class="font-serif text-xl text-white">${t.nome}</h3>
              <div class="flex gap-1 shrink-0">
                <button class="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-2 py-1 rounded" onclick="editarTabelaView(${idx})">✏️</button>
                <button class="text-xs bg-white/5 hover:bg-red-500/20 border border-white/10 px-2 py-1 rounded" onclick="excluirTabelaView(${idx})">🗑️</button>
              </div>
            </div>
            <p class="text-xs text-[#94a3b8] mb-3">${t.entradas.length} entradas · ${t.dado}</p>
            <div class="space-y-1 max-h-40 overflow-y-auto pr-1">
              ${t.entradas.slice(0, 5).map(e => `
                <div class="text-xs text-[#cbd5e1] border-b border-white/5 py-1">
                  <span class="text-blue-400 font-mono">[${e.min === e.max ? e.min : `${e.min}-${e.max}`}]</span> ${e.texto}
                </div>
              `).join('')}
              ${t.entradas.length > 5 ? `<p class="text-[10px] text-[#94a3b8] italic pt-1">+ ${t.entradas.length - 5} entradas...</p>` : ''}
            </div>
          </div>
          <button class="w-full mt-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-2 rounded-lg transition" onclick="rolarTabelaView(${idx})">
            🎲 Rolar
          </button>
          <p id="roll-result-${idx}" class="text-sm text-center text-emerald-400 mt-2 min-h-[20px] font-medium"></p>
        </div>
      `).join('') || '<p class="text-[#94a3b8] italic text-sm">Nenhuma tabela cadastrada no banco.</p>'}
    </div>
  `;

  container.innerHTML = html;
}

function rolarTabelaView(idx) {
  const t = tabelasViewCache[idx];
  if (!t || !t.entradas.length) return;
  const escolha = t.entradas[Math.floor(Math.random() * t.entradas.length)];
  const el = document.getElementById(`roll-result-${idx}`);
  if (el) el.textContent = `Resultado: ${escolha.texto}`;
}

async function excluirTabelaView(idx) {
  if (!confirm('Excluir esta tabela do banco?')) return;
  tabelasViewCache.splice(idx, 1);
  await salvarTabelasNoBanco();
}

async function salvarTabelasNoBanco() {
  const payload = {
    tabelas: tabelasViewCache.map(t => ({
      nome: t.nome,
      entradas: t.entradas.map(e => e.texto)
    }))
  };

  const res = await fetch('/admin/worlds/tabelas', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    toast('Erro ao salvar tabelas no banco.', 'error');
    return false;
  }
  toast('Tabelas salvas no banco!', 'success');
  return true;
}
}

// ==========================================
// CRUD DAS TABELAS
// ==========================================
function abrirModalNovaTabela() {
  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label>
        <input type="text" id="tab-nome" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Ex: Gêneros">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Dado (Opcional)</label>
        <input type="text" id="tab-dado" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500" placeholder="Ex: d10, d20, d100">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (Uma por linha)</label>
        <textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-48 resize-none" placeholder="1 a 4: Feminino&#10;5 a 7: Masculino&#10;8 a 10: Neutro"></textarea>
        <p class="text-[10px] text-[#94a3b8] mt-1 italic">Use o formato "1 a 4: Texto" ou "1-4: Texto". Se não colocar números, será aleatório.</p>
      </div>
    </div>
  `;
  
  abrirModal('Nova Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');
    
    const linhas = textoEntradas.split('\n');
    const entradas = linhas.map(parsearEntrada).filter(e => e !== null);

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
  
  // Transforma o array de objetos de volta para texto
  const textoOriginal = t.entradas.map(e => {
    if (e.min !== null && e.max !== null) {
      return `${e.min} a ${e.max}: ${e.texto}`;
    }
    return e.texto;
  }).join('\n');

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
        <textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-48 resize-none">${textoOriginal}</textarea>
        <p class="text-[10px] text-[#94a3b8] mt-1 italic">Use o formato "1 a 4: Texto" ou "1-4: Texto".</p>
      </div>
    </div>
  `;
  
  abrirModal('Editar Tabela', html, () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');
    
    const linhas = textoEntradas.split('\n');
    const entradas = linhas.map(parsearEntrada).filter(e => e !== null);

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
// ROLAGEM INTELIGENTE
// ==========================================
function rolarTabelaPorId(index) {
  const t = tabelasRolagem[index];
  let resultado = '';
  let detalheRolagem = '';

  // Verifica se a tabela possui intervalos (min/max)
  const temIntervalos = t.entradas.some(e => e.min !== null && e.max !== null);

  if (temIntervalos) {
    // Descobre o valor máximo para rolar o dado
    let maxDado = 0;
    t.entradas.forEach(e => { if (e.max > maxDado) maxDado = e.max; });
    
    // Se o mestre não definiu um dado (ex: d20), usa o maior valor do range
    let tipoDado = t.dado;
    if (!tipoDado || tipoDado === 'aleatório') {
      tipoDado = `d${maxDado}`;
    } else {
      // Se definiu "d100", extrai o 100 para saber o limite máximo
      const match = tipoDado.match(/\d+/);
      if (match && parseInt(match[0]) > maxDado) maxDado = parseInt(match[0]);
    }

    // Rola o dado
    const roll = Math.floor(Math.random() * maxDado) + 1;
    detalheRolagem = `Rolou ${roll} em ${tipoDado}`;

    // Procura qual entrada corresponde ao número rolado
    const entradaEncontrada = t.entradas.find(e => e.min !== null && roll >= e.min && roll <= e.max);

    if (entradaEncontrada) {
      resultado = entradaEncontrada.texto;
    } else {
      resultado = 'Nada acontece (Nenhum resultado para este número)';
    }

  } else {
    // Se não tiver intervalos, faz o sorteio aleatório normal
    resultado = t.entradas[Math.floor(Math.random() * t.entradas.length)].texto;
    detalheRolagem = 'Sorteio Aleatório';
  }
  
  // Mostra o resultado no modal dinâmico
  const html = `
    <div class="text-center py-10">
      <p class="text-xs text-[#94a3b8] mb-2 uppercase tracking-widest font-bold">${detalheRolagem}</p>
      <p class="text-3xl font-serif text-blue-400 leading-tight mt-4">${resultado}</p>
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