let tabelasViewCache = [];

// ==========================================
// CARREGAR E RENDERIZAR (DO BANCO)
// ==========================================
async function renderTabelasView() {
  const container = document.getElementById('tabelas-lista') || document.getElementById('view-tabelas');
  if (!container) return;

  container.innerHTML = '<p class="text-[#94a3b8] italic text-sm">Carregando tabelas do banco...</p>';

  try {
    const res = await fetch('/admin/worlds/tabelas');
    if (!res.ok) throw new Error('Erro ao buscar tabelas');
    const data = await res.json();

    tabelasViewCache = (data.tabelas || []).map(t => {
      const listaRaw = (t.entradas || []).map(e =>
        typeof e === 'string' ? e : (e.texto || e.valor || '')
      ).filter(Boolean);

      const entradas = listaRaw.map((raw, i) => {
        const parsed = parsearEntrada(raw);
        if (parsed.min === null && parsed.max === null) {
          return { min: i + 1, max: i + 1, texto: parsed.texto, raw: raw, temRange: false };
        }
        return { ...parsed, raw: raw, temRange: true };
      });

      // Se a tabela não tem ranges definidos, define o dado como d(total)
      const temRange = entradas.some(e => e.temRange);
      const maxRange = entradas.reduce((m, e) => Math.max(m, e.max || 0), 0);

      return {
        id: t.nome,
        nome: t.nome,
        dado: temRange ? `d${maxRange || entradas.length}` : `d${entradas.length || 1}`,
        temRange,
        entradas
      };
    });

    desenharCardsTabelas(container);
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p class="text-red-400 italic text-sm">Erro ao carregar tabelas do banco.</p>';
  }
}

function desenharCardsTabelas(container) {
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
      `).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-full">Nenhuma tabela cadastrada no banco.</p>'}
    </div>
  `;

  container.innerHTML = html;
}

// ==========================================
// PARSER DE TEXTO PARA RANGE
// ==========================================
function parsearEntrada(linha) {
  linha = String(linha || '').trim();
  if (!linha) return null;

  // Padrões: "1 a 4: Texto", "1-4: Texto", "1 até 4 - Texto"
  let match = linha.match(/^(\d+)\s*(?:-|a|até|to)\s*(\d+)\s*[:\-]?\s*(.+)$/i);
  if (match) {
    return { min: parseInt(match[1], 10), max: parseInt(match[2], 10), texto: match[3].trim() };
  }

  // Padrão: "1: Texto"
  match = linha.match(/^(\d+)\s*[:\-]\s*(.+)$/);
  if (match) {
    const num = parseInt(match[1], 10);
    return { min: num, max: num, texto: match[2].trim() };
  }

  // Texto puro (sem número)
  return { min: null, max: null, texto: linha };
}

// ==========================================
// ROLAR TABELA (NO CARD)
// ==========================================
function rolarTabelaView(idx) {
  const t = tabelasViewCache[idx];
  if (!t || !t.entradas.length) return;

  let escolha;
  let detalhe = 'Sorteio Aleatório';

  if (t.temRange) {
    const maxDado = t.entradas.reduce((m, e) => Math.max(m, e.max || 0), 0) || t.entradas.length;
    const roll = Math.floor(Math.random() * maxDado) + 1;
    detalhe = `Rolou ${roll} em d${maxDado}`;

    escolha = t.entradas.find(e => roll >= e.min && roll <= e.max);
    if (!escolha) escolha = { texto: 'Nada acontece (nenhum resultado para este número)' };
  } else {
    escolha = t.entradas[Math.floor(Math.random() * t.entradas.length)];
  }

  const el = document.getElementById(`roll-result-${idx}`);
  if (el) el.textContent = `${detalhe}: ${escolha.texto}`;
}

// ==========================================
// SALVAR NO BANCO (PUT /admin/worlds/tabelas)
// ==========================================
async function salvarTabelasNoBanco() {
  const payload = {
    tabelas: tabelasViewCache.map(t => ({
      nome: t.nome,
      entradas: t.entradas.map(e => {
        if (e.raw) return e.raw;
        if (e.temRange && e.min !== null && e.max !== null) {
          return e.min === e.max ? `${e.min}: ${e.texto}` : `${e.min} a ${e.max}: ${e.texto}`;
        }
        return e.texto;
      })
    }))
  };

  const res = await fetch('/admin/worlds/tabelas', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    toast('Erro ao salvar tabelas: ' + (err.error || res.status), 'error');
    return false;
  }
  toast('Tabelas salvas no banco!', 'success');
  return true;
}

// ==========================================
// CRIAR / EDITAR / EXCLUIR TABELA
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
        <p class="text-[10px] text-[#94a3b8] mt-1 italic">Use o formato "1 a 4: Texto" ou "1-4: Texto". Se não colocar números, será sorteio aleatório.</p>
      </div>
    </div>
  `;

  abrirModal('Nova Tabela', html, async () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');

    const linhas = textoEntradas.split('\n').map(l => l.trim()).filter(Boolean);
    if (linhas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');

    const entradas = linhas.map((raw, i) => {
      const parsed = parsearEntrada(raw);
      if (parsed.min === null && parsed.max === null) {
        return { min: i + 1, max: i + 1, texto: parsed.texto, raw, temRange: false };
      }
      return { ...parsed, raw, temRange: true };
    });

    const temRange = entradas.some(e => e.temRange);
    const maxRange = entradas.reduce((m, e) => Math.max(m, e.max || 0), 0);

    tabelasViewCache.push({
      id: nome,
      nome,
      dado: dado || (temRange ? `d${maxRange}` : `d${entradas.length}`),
      temRange,
      entradas
    });

    const ok = await salvarTabelasNoBanco();
    if (!ok) {
      tabelasViewCache.pop();
      return;
    }

    fecharModal();
    renderTabelasView();
  });
}

function editarTabelaView(idx) {
  const t = tabelasViewCache[idx];
  if (!t) return;

  const textoOriginal = t.entradas.map(e => {
    if (e.raw) return e.raw;
    if (e.temRange && e.min !== null && e.max !== null) {
      return e.min === e.max ? `${e.min}: ${e.texto}` : `${e.min} a ${e.max}: ${e.texto}`;
    }
    return e.texto;
  }).join('\n');

  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Tabela</label>
        <input type="text" id="tab-nome" value="${t.nome.replace(/"/g, '&quot;')}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Dado (Opcional)</label>
        <input type="text" id="tab-dado" value="${(t.dado || '').replace(/"/g, '&quot;')}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Entradas (Uma por linha)</label>
        <textarea id="tab-entradas" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-48 resize-none">${textoOriginal.replace(/</g, '&lt;')}</textarea>
        <p class="text-[10px] text-[#94a3b8] mt-1 italic">Use o formato "1 a 4: Texto" ou "1-4: Texto".</p>
      </div>
    </div>
  `;

  abrirModal('Editar Tabela', html, async () => {
    const nome = document.getElementById('tab-nome').value.trim();
    const dado = document.getElementById('tab-dado').value.trim();
    const textoEntradas = document.getElementById('tab-entradas').value;

    if (!nome) return toast('O nome é obrigatório.', 'error');

    const linhas = textoEntradas.split('\n').map(l => l.trim()).filter(Boolean);
    if (linhas.length === 0) return toast('Adicione pelo menos uma entrada.', 'error');

    const entradas = linhas.map((raw, i) => {
      const parsed = parsearEntrada(raw);
      if (parsed.min === null && parsed.max === null) {
        return { min: i + 1, max: i + 1, texto: parsed.texto, raw, temRange: false };
      }
      return { ...parsed, raw, temRange: true };
    });

    const temRange = entradas.some(e => e.temRange);
    const maxRange = entradas.reduce((m, e) => Math.max(m, e.max || 0), 0);

    const backup = JSON.parse(JSON.stringify(t));

    tabelasViewCache[idx] = {
      id: nome,
      nome,
      dado: dado || (temRange ? `d${maxRange}` : `d${entradas.length}`),
      temRange,
      entradas
    };

    const ok = await salvarTabelasNoBanco();
    if (!ok) {
      tabelasViewCache[idx] = backup;
      return;
    }

    fecharModal();
    renderTabelasView();
  });
}

async function excluirTabelaView(idx) {
  if (!confirm('Excluir esta tabela do banco?')) return;
  const backup = tabelasViewCache[idx];
  tabelasViewCache.splice(idx, 1);
  const ok = await salvarTabelasNoBanco();
  if (!ok) {
    tabelasViewCache.splice(idx, 0, backup);
    return;
  }
  renderTabelasView();
}

// Compatibilidade com chamadas antigas (caso algum outro script chame)
function abrirTabelaNova() { abrirModalNovaTabela(); }
function editarTabela(idx) { editarTabelaView(idx); }
function deletarTabela(idx) { excluirTabelaView(idx); }
function rolarTabelaPorId(idx) { rolarTabelaView(idx); }