let campanhaAtual = null;
let abaCampanhaAtual = 'dashboard';
let charEditando = null;
let charIndexAtual = -1;
let arcoIndexAtual = -1;
let questIndexAtual = -1;
let sessaoIndexAtual = -1;

let abaRelatorioAtual = 'proxima';
let buscaQuest = '';
let buscaPersonagem = ''; // NOVA VARIÁVEL DE BUSCA
let filtroPrioridade = 'todas';
let filtroNivel = 'todos';
let ordenacaoQuest = 'nome';

function buscarComFoco(inputId, variavel, valor) {
  window[variavel] = valor;
  renderizarAbaMundo();
  setTimeout(() => {
    const el = document.getElementById(inputId);
    if (el) {
      el.focus();
      // Coloca o cursor no final do texto
      if (el.setSelectionRange) {
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }
  }, 10);
}

function formatarData(dataStr) {
  if (!dataStr) return 'Não definida';
  const apenasData = dataStr.split('T')[0];
  const parts = apenasData.split('-');
  if (parts.length !== 3) return dataStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function calcularDuracao(inicioStr) {
  if (!inicioStr) return 'Desconhecido';
  const inicio = new Date(inicioStr);
  const agora = new Date();
  const diffTime = Math.abs(agora - inicio);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 30) return `${diffDays} dia${diffDays !== 1 ? 's' : ''}`;
  if (diffDays < 365) {
    const meses = Math.floor(diffDays / 30);
    const dias = diffDays % 30;
    return `${meses} mês${meses !== 1 ? 'es' : ''} e ${dias} dia${dias !== 1 ? 's' : ''}`;
  }
  const anos = Math.floor(diffDays / 365);
  const restoDias = diffDays % 365;
  const meses = Math.floor(restoDias / 30);
  return `${anos} ano${anos !== 1 ? 's' : ''} e ${meses} mês${meses !== 1 ? 'es' : ''}`;
}

function getStatusBadgeClass(status) {
  const s = String(status || '').trim().toLowerCase();
  const base = 'inline-flex items-center no-underline decoration-0';
  if (s === 'completo') return `${base} bg-emerald-900/50 text-emerald-400 border border-emerald-800`;
  if (s === 'nao_iniciado' || s === 'nao iniciado' || s === 'não iniciado') {
    return `${base} bg-slate-800 text-slate-400 border border-slate-600`;
  }
  return `${base} bg-amber-900/50 text-amber-400 border border-amber-800`;
}

function getStatusBorderClass(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'completo') return 'border-l-emerald-500';
  if (s === 'nao_iniciado' || s === 'nao iniciado' || s === 'não iniciado') return 'border-l-slate-500';
  return 'border-l-amber-500';
}

function getStatusLabel(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'completo') return 'COMPLETO';
  if (s === 'nao_iniciado' || s === 'nao iniciado' || s === 'não iniciado') return 'NÃO INICIADO';
  return 'EM ANDAMENTO';
}

function resetarEstadoCampanha() {
  campanhaAtual = null;
  abaCampanhaAtual = 'dashboard';
  charEditando = null;
  charIndexAtual = -1;
  arcoIndexAtual = -1;
  questIndexAtual = -1;
  sessaoIndexAtual = -1;
  abaRelatorioAtual = 'proxima';
  buscaQuest = '';
  buscaPersonagem = '';
  filtroPrioridade = 'todas';
  filtroNivel = 'todos';
  ordenacaoQuest = 'nome';
}
window.resetarEstadoCampanha = resetarEstadoCampanha;

function abrirCampanhaMundo(index) {
  if (!mundoAtual || !mundoAtual.campanhas || !mundoAtual.campanhas[index]) {
    return toast('Campanha não encontrada neste mundo.', 'error');
  }

  campanhaAtual = mundoAtual.campanhas[index];
  campanhaAtual._index = index;
  campanhaAtual._mundoId = mundoAtual.id ?? mundoAtual.nome;

  if (campanhaAtual.aventuras && !campanhaAtual.arcos) {
    campanhaAtual.arcos = [];
    campanhaAtual.aventuras.forEach(av => {
      if (av.arcos) av.arcos.forEach(ar => { ar.status = ar.status || 'em andamento'; campanhaAtual.arcos.push(ar); });
    });
  }
  if (!campanhaAtual.arcos) campanhaAtual.arcos = [];

  buscaQuest = ''; buscaPersonagem = ''; filtroPrioridade = 'todas'; filtroNivel = 'todos'; ordenacaoQuest = 'nome';
  mudarAbaCampanha('dashboard');
}

function fecharCampanha() {
  resetarEstadoCampanha();
  renderizarAbaMundo();
} function mudarAbaCampanha(aba) { abaCampanhaAtual = aba; renderizarAbaMundo(); }

function renderizarAbaCampanha(c) {

  if (!mundoAtual || !campanhaAtual) {
    resetarEstadoCampanha();
    if (typeof renderizarAbaMundo === 'function') renderizarAbaMundo();
    return;
  }

  const mundoIdAtual = mundoAtual.id ?? mundoAtual.nome;

  // Se já tem _mundoId, compara com o mundo atual
  if (campanhaAtual._mundoId !== undefined) {
    if (String(campanhaAtual._mundoId) !== String(mundoIdAtual)) {
      resetarEstadoCampanha();
      if (typeof renderizarAbaMundo === 'function') renderizarAbaMundo();
      return;
    }
  } else {
    // Fallback para campanhas abertas antes dessa correção existir
    const camps = mundoAtual.campanhas || [];
    if (!camps.includes(campanhaAtual)) {
      resetarEstadoCampanha();
      if (typeof renderizarAbaMundo === 'function') renderizarAbaMundo();
      return;
    }
    campanhaAtual._mundoId = mundoIdAtual;
  }

  const header = `
    <div class="flex justify-between items-center mb-6 bg-black/20 p-4 rounded-xl border border-white/5">
      <div class="flex items-center gap-4">
        ${campanhaAtual.capa ? `<img src="${campanhaAtual.capa}" class="w-14 h-14 rounded-xl object-cover border border-white/20 shadow-lg">` : ''}
        <div>
          <h2 class="text-2xl font-serif text-white">${campanhaAtual.nome}</h2>
          <p class="text-xs text-blue-400 uppercase tracking-widest mt-1">
            Campanha Ativa ${campanhaAtual.temNivel ? `· Nível ${campanhaAtual.nivel || '?'}` : ''}
          </p>
        </div>
      </div>
      <div class="flex gap-3">
        <button class="text-sm text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg border border-white/10 transition" onclick="abrirConfigCampanha()">Alterar Campanha</button>
        <button class="text-sm text-red-400 hover:text-red-300 transition px-2" onclick="fecharCampanha()">Voltar para Campanhas</button>
      </div>
    </div>`;

  const abas = `
    <div class="flex gap-2 mb-6 flex-wrap">
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'dashboard' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('dashboard')">Painel de Controle</button>
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'personagens' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('personagens')">Personagens</button>
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'arcos' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('arcos')">Arcos</button>
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'quests' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('quests')">Quests</button>
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'sessoes' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('sessoes')">Sessões</button>
      <button class="aba-campanha px-4 py-2 rounded-lg text-sm font-medium ${abaCampanhaAtual === 'relatorios' ? 'text-white bg-blue-600/20 border border-blue-500/30' : 'text-[#94a3b8] hover:text-white bg-white/5'} transition" onclick="mudarAbaCampanha('relatorios')">Relatórios</button>
    </div>`;

  let conteudo = '';
  if (abaCampanhaAtual === 'dashboard') conteudo = getHTMLDashCampanha();
  if (abaCampanhaAtual === 'personagens') conteudo = getHTMLPersonagensCampanha();
  if (abaCampanhaAtual === 'arcos') conteudo = getHTMLArcos();
  if (abaCampanhaAtual === 'quests') conteudo = getHTMLQuests();
  if (abaCampanhaAtual === 'sessoes') conteudo = getHTMLSessoes();
  if (abaCampanhaAtual === 'relatorios') conteudo = getHTMLRelatorios();

  c.innerHTML = header + abas + `<div>${conteudo}</div>`;

  if (abaCampanhaAtual === 'arcos') {
    setTimeout(() => { if (typeof initDragArcos === 'function') initDragArcos(); }, 50);
  }

  if (abaCampanhaAtual === 'relatorios' && abaRelatorioAtual === 'favoritos') {
    setTimeout(renderCharts, 50);
  }
}

function abrirConfigCampanha() {
  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Capa da Campanha</label>
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10 flex items-center justify-center">
            ${campanhaAtual.capa ? `<img id="camp-img-preview" src="${campanhaAtual.capa}" class="w-full h-full object-cover">` : `<span id="camp-img-preview" class="text-[10px] text-[#94a3b8]">Sem Capa</span>`}
          </div>
          <div class="flex-1 space-y-2">
            <input type="file" id="camp-img-file" accept="image/*" onchange="uploadImgCampanha(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer">
            <input type="text" id="camp-img-url" value="${campanhaAtual.capa || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="URL da Imagem...">
          </div>
        </div>
      </div>
      <div class="border-t border-white/10 pt-4 mt-2">
        <label class="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" id="camp-tem-nivel" ${campanhaAtual.temNivel ? 'checked' : ''} class="w-5 h-5 rounded bg-black/30 border-white/10 text-blue-500 focus:ring-0" onchange="document.getElementById('camp-nivel-box').classList.toggle('hidden', !this.checked)">
          <span class="text-sm text-white font-medium">Esta campanha possui Nível (Tier)?</span>
        </label>
        <p class="text-[10px] text-[#94a3b8] mt-1 ml-8">Habilita o controle de nível para Arcos e Quests.</p>
      </div>
      <div id="camp-nivel-box" class="${campanhaAtual.temNivel ? '' : 'hidden'} pl-8">
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nível Atual da Campanha</label>
        <input type="number" id="camp-nivel" value="${campanhaAtual.nivel || 1}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
    </div>`;
  abrirModal('Alterar Campanha', html, () => {
    campanhaAtual.capa = document.getElementById('camp-img-url').value;
    campanhaAtual.temNivel = document.getElementById('camp-tem-nivel').checked;
    campanhaAtual.nivel = parseInt(document.getElementById('camp-nivel').value) || 1;
    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });
}

async function uploadImgCampanha(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('camp-img-url').value = data.url;
    document.getElementById('camp-img-preview').outerHTML = `<img id="camp-img-preview" src="${data.url}" class="w-full h-full object-cover">`;
    toast('Imagem carregada!', 'success');
  }
}

function getInfoAcessoRapido() {
  const arcos = campanhaAtual.arcos || [];
  let ultimaSessao = null;
  for (let i = arcos.length - 1; i >= 0; i--) {
    const sessoes = arcos[i].sessoes || [];
    if (sessoes.length > 0) { ultimaSessao = { sessao: sessoes[sessoes.length - 1], arco: arcos[i], arIndex: i }; break; }
  }
  const arcoAtivo = arcos.find(a => a.status === 'em andamento') || null;
  let questAtiva = null;
  for (let i = 0; i < arcos.length; i++) {
    if ((arcos[i].status || '').toLowerCase() === 'completo') continue;
    const quests = arcos[i].quests || [];
    for (let j = 0; j < quests.length; j++) {
      const st = (quests[j].status || 'ativa').trim().toLowerCase();
      if (st === 'ativa') {
        questAtiva = { quest: quests[j], arc: arcos[i], arIndex: i, qIndex: j };
        break;
      }
    }
    if (questAtiva) break;
  }
  return { ultimaSessao, arcoAtivo, questAtiva };
}

function getHTMLDashCampanha() {
  const arcos = campanhaAtual.arcos || [];
  const arcosCompletos = arcos.filter(a => a.status === 'completo').length;
  const totalSessoes = arcos.reduce((acc, a) => acc + (a.sessoes || []).length, 0);
  const info = getInfoAcessoRapido();
  const questsAtivas = [];
  arcos.forEach((a, arIndex) => {
    const statusArco = (a.status || '').toLowerCase();
    if (statusArco !== 'completo' && a.quests) {
      a.quests.forEach((q, qIndex) => {
        const statusQuest = (q.status || 'ativa').trim().toLowerCase();
        if (statusQuest === 'ativa') {
          questsAtivas.push({ quest: q, arc: a, arIndex, qIndex });
        }
      });
    }
  });

  const todosPersonagens = mundoAtual.personagens || [];
  const jogadoresAtivos = todosPersonagens.filter(p => p.is_jogador == 1 || p.is_jogador === true || p.is_jogador === '1');
  const npcsAtivos = todosPersonagens.filter(p => p.is_jogador != 1 && p.is_jogador !== true && p.is_jogador !== '1');

  const duracao = calcularDuracao(campanhaAtual.dataInicio);
  const dataInicioFormatada = formatarData(campanhaAtual.dataInicio);

  return `
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="glass p-5 border-t-2 border-t-blue-500 relative group cursor-pointer hover:border-blue-500/50 transition" onclick="editarDataInicio()" title="Clique para alterar a data">
        <div class="flex justify-between items-start"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold mb-1">Início da Campanha</p></div>
        <p class="text-xl font-serif text-white">${dataInicioFormatada}</p>
      </div>
      <div class="glass p-5 border-t-2 border-t-emerald-500"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold mb-1">Tempo de Jogo</p><p class="text-xl font-serif text-emerald-400">${duracao}</p></div>
      <div class="glass p-5 border-t-2 border-t-amber-500"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold mb-1">Arcos Concluídos</p><p class="text-2xl font-serif text-amber-400">${arcosCompletos}<span class="text-sm text-[#94a3b8] font-normal"> / ${arcos.length}</span></p></div>
      <div class="glass p-5 border-t-2 border-t-purple-500"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold mb-1">Sessões Realizadas</p><p class="text-2xl font-serif text-purple-300">${totalSessoes}</p></div>
    </div>
    <h3 class="text-xs text-[#94a3b8] uppercase tracking-widest font-bold mb-3">Acesso Rápido</h3>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <div class="glass p-5 border-l-4 border-l-emerald-500 ${info.ultimaSessao ? 'cursor-pointer hover:border-emerald-500/50' : 'opacity-60'} transition group" ${info.ultimaSessao ? `onclick="mudarAbaCampanha('sessoes')"` : ''}>
        <div class="flex justify-between items-start mb-2"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold">Última Sessão</p></div>
        ${info.ultimaSessao ? `<h4 class="font-serif text-white text-lg truncate">${info.ultimaSessao.sessao.nome}</h4><p class="text-xs text-emerald-400 mt-1 truncate">${info.ultimaSessao.arco.nome}</p><p class="text-[11px] text-[#94a3b8] mt-2 line-clamp-2">${(info.ultimaSessao.sessao.anotacoes || 'Sem anotações.').replace(/<[^>]*>?/gm, '')}</p>` : `<p class="text-sm text-[#94a3b8] italic mt-2">Nenhuma sessão registrada.</p>`}
      </div>
      <div class="glass p-5 border-l-4 border-l-amber-500 ${info.arcoAtivo ? 'cursor-pointer hover:border-amber-500/50' : 'opacity-60'} transition group" ${info.arcoAtivo ? `onclick="mudarAbaCampanha('arcos')"` : ''}>
        <div class="flex justify-between items-start mb-2"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold">Arco Ativo</p></div>
        ${info.arcoAtivo ? `<h4 class="font-serif text-white text-lg truncate">${info.arcoAtivo.nome}</h4><p class="text-xs text-amber-400 mt-1 line-clamp-2">${info.arcoAtivo.objetivoGeral || info.arcoAtivo.descricao || 'Sem objetivo.'}</p><p class="text-[11px] text-[#94a3b8] mt-2">${(info.arcoAtivo.quests || []).length} quests · ${(info.arcoAtivo.sessoes || []).length} sessões</p>` : `<p class="text-sm text-[#94a3b8] italic mt-2">Nenhum arco em andamento.</p>`}
      </div>
      <div class="glass p-5 border-l-4 border-l-blue-500 ${info.questAtiva ? 'cursor-pointer hover:border-blue-500/50' : 'opacity-60'} transition group" ${info.questAtiva ? `onclick="abrirVisualQuest(${info.questAtiva.arIndex}, ${info.questAtiva.qIndex})"` : ''}>
        <div class="flex justify-between items-start mb-2"><p class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold">Quest Ativa</p></div>
        ${info.questAtiva ? `<div class="flex items-center gap-2 flex-wrap"><h4 class="font-serif text-white text-lg truncate">${info.questAtiva.quest.nome}</h4>${campanhaAtual.temNivel && info.questAtiva.quest.nivel ? `<span class="text-[9px] bg-purple-900/40 text-purple-400 px-1.5 py-0.5 rounded border border-purple-800 uppercase font-bold shrink-0">Nível ${info.questAtiva.quest.nivel}</span>` : ''}</div><p class="text-xs text-blue-400 mt-1 truncate">${info.questAtiva.arc.nome}</p><p class="text-[11px] text-[#94a3b8] mt-2 line-clamp-2">${info.questAtiva.quest.objetivoGeral || 'Sem detalhes.'}</p>` : `<p class="text-sm text-[#94a3b8] italic mt-2">Nenhuma quest ativa.</p>`}
      </div>
    </div>

    ${jogadoresAtivos.length > 0 ? `
    <h3 class="text-xs text-emerald-400 uppercase tracking-widest font-bold mb-3 mt-8 flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Jogadores em Destaque
    </h3>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      ${jogadoresAtivos.map((p) => {
    const idx = todosPersonagens.indexOf(p);
    const t = p.timer || null;
    const rodando = !!(t && t.running && t.endAt);
    const restante = rodando
      ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000))
      : (t ? (t.remaining || 0) : 0);
    const temTimer = !!t;
    const finalizado = temTimer && !rodando && restante <= 0;

    return `
        <div class="glass p-4 border-t-2 ${rodando ? 'border-t-amber-400' : (finalizado ? 'border-t-red-500' : 'border-t-emerald-500')} relative group cursor-pointer hover:border-emerald-500/50 transition flex flex-col justify-between" onclick="abrirVisualPersonagemCampanha(${idx})">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-full bg-black/50 overflow-hidden border border-emerald-500/30 shrink-0">
              ${p.imagem ? `<img src="${p.imagem}" class="w-full h-full object-cover">` : `<div class="w-full h-full flex items-center justify-center text-[10px] text-emerald-400 font-bold">PJ</div>`}
            </div>
            <div class="flex-1 min-w-0">
              <h4 class="font-serif text-white text-lg truncate">${p.nome}</h4>
              <p class="text-[10px] text-[#94a3b8] truncate">${p.funcao || 'Aventureiro'}</p>
            </div>
          </div>

          <div class="mt-3 pt-3 border-t border-white/10" onclick="event.stopPropagation()">
            ${temTimer ? `
              <div class="flex items-center justify-between gap-2 mb-2">
                <span class="text-[10px] uppercase tracking-widest text-[#94a3b8] truncate" title="${t.label || 'Timer'}">${t.label || 'Timer'}</span>
                <span id="timer-display-${idx}" class="font-mono text-lg font-bold ${finalizado ? 'text-red-400' : (rodando ? 'text-amber-300' : 'text-white')}">${formatarTempoTimer(restante)}</span>
              </div>
              <div class="flex gap-1.5">
                ${rodando
          ? `<button onclick="pausarTimerJogador(${idx})" class="flex-1 text-[11px] bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/30 py-1.5 px-2 rounded transition">Pausar</button>`
          : `<button onclick="iniciarTimerJogador(${idx})" class="flex-1 text-[11px] bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/30 py-1.5 px-2 rounded transition">${restante <= 0 ? 'Reiniciar' : 'Iniciar'}</button>`
        }
                <button onclick="abrirModalTimerJogador(${idx})" class="text-[11px] bg-white/5 hover:bg-white/10 text-white border border-white/10 py-1.5 px-2.5 rounded transition" title="Configurar tempo">⚙</button>
                <button onclick="resetarTimerJogador(${idx})" class="text-[11px] bg-white/5 hover:bg-red-500/20 text-red-300 border border-white/10 py-1.5 px-2.5 rounded transition" title="Zerar timer">↺</button>
              </div>
            ` : `
              <button onclick="abrirModalTimerJogador(${idx})" class="w-full text-[11px] bg-white/5 hover:bg-white/10 text-[#cbd5e1] border border-white/10 py-1.5 px-3 rounded transition flex items-center justify-center gap-1.5">
                ⏱ Definir Timer
              </button>
            `}
          </div>
        </div>
        `;
  }).join('')}
    </div>
    ` : ''}

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="glass p-5 flex flex-col max-h-[500px]">
        <h3 class="text-sm font-serif text-white mb-4 uppercase tracking-widest flex justify-between items-center border-b border-white/10 pb-3">Quests Ativas <span class="bg-blue-600/20 text-blue-400 text-xs px-2 py-0.5 rounded border border-blue-500/30 normal-case">${questsAtivas.length}</span></h3>
        <div class="overflow-y-auto pr-2 space-y-2 flex-1">
          ${questsAtivas.map(q => `<div class="bg-black/20 p-3 rounded-lg border border-white/5 hover:border-blue-500/30 hover:bg-white/5 cursor-pointer transition" onclick="abrirVisualQuest(${q.arIndex}, ${q.qIndex})"><div class="flex justify-between items-start gap-2"><div class="flex items-center gap-2 flex-wrap flex-1 min-w-0"><h4 class="text-sm font-medium text-white truncate">${q.quest.nome}</h4>${campanhaAtual.temNivel && q.quest.nivel ? `<span class="text-[9px] bg-purple-900/40 text-purple-400 px-1.5 py-0.5 rounded border border-purple-800 uppercase font-bold shrink-0">Nível ${q.quest.nivel}</span>` : ''}</div><span class="text-[9px] bg-white/5 text-[#94a3b8] px-2 py-0.5 rounded border border-white/10 whitespace-nowrap shrink-0">${q.arc.nome}</span></div><p class="text-xs text-[#94a3b8] mt-1 line-clamp-2">${q.quest.objetivoGeral || 'Sem detalhes.'}</p></div>`).join('') || '<p class="text-xs text-[#94a3b8] italic text-center py-8">Nenhuma quest ativa no momento.</p>'}
        </div>
      </div>
      <div class="glass p-5 flex flex-col max-h-[500px]">
        <h3 class="text-sm font-serif text-white mb-4 uppercase tracking-widest flex justify-between items-center border-b border-white/10 pb-3">NPCs no Mundo <span class="bg-blue-600/20 text-blue-400 text-xs px-2 py-0.5 rounded border border-blue-500/30 normal-case">${npcsAtivos.length}</span></h3>
        <div class="overflow-y-auto pr-2 space-y-2 flex-1">
          ${npcsAtivos.map((p, i) => `<div class="flex items-center gap-3 bg-black/20 p-2 rounded-lg border border-white/5 hover:border-blue-500/30 hover:bg-white/5 cursor-pointer transition" onclick="abrirVisualPersonagemCampanha(${todosPersonagens.indexOf(p)})">
            <div class="w-10 h-10 rounded-full bg-black/50 overflow-hidden border border-white/10 shrink-0">
              ${p.imagem ? `<img src="${p.imagem}" class="w-full h-full object-cover">` : `<div class="w-full h-full flex items-center justify-center text-[10px] text-[#94a3b8]">NPC</div>`}
            </div>
            <div class="flex-1 min-w-0"><h4 class="text-sm font-medium text-white truncate">${p.nome}</h4><p class="text-[10px] text-[#94a3b8] truncate">${p.objetivo || 'Objetivo desconhecido'}</p></div><span class="text-[#94a3b8] text-xs">›</span>
          </div>`).join('') || '<p class="text-xs text-[#94a3b8] italic text-center py-8">Nenhum personagem criado.</p>'}
        </div>
      </div>
    </div>
  `;
}

function editarDataInicio() {
  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Data de Início da Campanha</label><input type="date" id="camp-data-inicio" value="${campanhaAtual.dataInicio || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div><p class="text-xs text-[#94a3b8] italic">Defina quando a campanha começou para calcular a duração.</p></div>`;
  abrirModal('Data de Início', html, () => { campanhaAtual.dataInicio = document.getElementById('camp-data-inicio').value || null; salvarMundo(); fecharModal(); renderizarAbaMundo(); });
}

// ==========================================
// TIMERS DOS JOGADORES
// ==========================================
function formatarTempoTimer(totalSegundos) {
  const s = Math.max(0, Math.floor(Number(totalSegundos) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
}

function tocarSomAlertaTimer() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach(delay => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.2);
    });
  } catch (e) { }
}

function notificarTimerJogador(nomeJogador, label) {
  const msg = label
    ? `O tempo de "${nomeJogador}" (${label}) acabou!`
    : `O tempo de "${nomeJogador}" acabou!`;

  toast(msg, 'success');
  tocarSomAlertaTimer();

  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification('Timer Finalizado', { body: msg });
    } catch (e) { }
  }
}

function solicitarPermissaoNotificacao() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => { });
  }
}

function abrirModalTimerJogador(charIndex) {
  const p = mundoAtual.personagens[charIndex];
  if (!p) return;

  solicitarPermissaoNotificacao();

  const t = p.timer || { duration: 600, remaining: 600, running: false, label: '' };
  const total = t.running && t.endAt
    ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000))
    : (t.remaining != null ? t.remaining : (t.duration || 600));

  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  const html = `
    <div class="space-y-4">
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome / Descrição do Timer (Opcional)</label>
        <input type="text" id="timer-label" value="${(t.label || '').replace(/"/g, '&quot;')}" placeholder="Ex: Descanso Longo, Veneno, Buff..." class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500">
      </div>
      <div class="grid grid-cols-3 gap-3">
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Horas</label>
          <input type="number" id="timer-h" min="0" max="99" value="${h}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-center">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Minutos</label>
          <input type="number" id="timer-m" min="0" max="59" value="${m}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-center">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Segundos</label>
          <input type="number" id="timer-s" min="0" max="59" value="${s}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-center">
        </div>
      </div>
      <label class="flex items-center gap-3 pt-2 cursor-pointer">
        <input type="checkbox" id="timer-autostart" checked class="w-4 h-4 rounded bg-black/30 border-white/10 text-emerald-500 focus:ring-0">
        <span class="text-sm text-white">Iniciar imediatamente ao salvar</span>
      </label>
      <p class="text-[11px] text-[#94a3b8] italic">Ao finalizar, o sistema envia um aviso na tela, toca um som e dispara notificação do navegador (caso permitido).</p>
    </div>
  `;

  abrirModal('Configurar Timer — ' + p.nome, html, () => {
    const hh = parseInt(document.getElementById('timer-h').value, 10) || 0;
    const mm = parseInt(document.getElementById('timer-m').value, 10) || 0;
    const ss = parseInt(document.getElementById('timer-s').value, 10) || 0;
    const totalSeg = hh * 3600 + mm * 60 + ss;
    if (totalSeg <= 0) return toast('Defina um tempo maior que zero.', 'error');

    const autostart = document.getElementById('timer-autostart').checked;
    const label = document.getElementById('timer-label').value.trim();

    p.timer = {
      label,
      duration: totalSeg,
      remaining: totalSeg,
      running: autostart,
      endAt: autostart ? Date.now() + totalSeg * 1000 : null,
      notified: false
    };

    salvarMundo();
    fecharModal();
    renderizarAbaMundo();
    toast(autostart ? 'Timer iniciado!' : 'Timer salvo.', 'success');
  });
}

function iniciarTimerJogador(charIndex) {
  const p = mundoAtual.personagens[charIndex];
  if (!p || !p.timer) return;

  solicitarPermissaoNotificacao();

  if (!p.timer.remaining || p.timer.remaining <= 0) {
    p.timer.remaining = p.timer.duration || 60;
  }

  p.timer.running = true;
  p.timer.endAt = Date.now() + p.timer.remaining * 1000;
  p.timer.notified = false;

  salvarMundo();
  renderizarAbaMundo();
  toast('Timer iniciado!', 'success');
}

function pausarTimerJogador(charIndex) {
  const p = mundoAtual.personagens[charIndex];
  if (!p || !p.timer) return;

  if (p.timer.running && p.timer.endAt) {
    p.timer.remaining = Math.max(0, Math.ceil((p.timer.endAt - Date.now()) / 1000));
  }
  p.timer.running = false;
  p.timer.endAt = null;

  salvarMundo();
  renderizarAbaMundo();
  toast('Timer pausado.', 'info');
}

function resetarTimerJogador(charIndex) {
  const p = mundoAtual.personagens[charIndex];
  if (!p || !p.timer) return;

  p.timer.remaining = p.timer.duration || 0;
  p.timer.running = false;
  p.timer.endAt = null;
  p.timer.notified = false;

  salvarMundo();
  renderizarAbaMundo();
  toast('Timer zerado.', 'info');
}

// Loop global que atualiza os timers a cada segundo
setInterval(() => {
  if (!campanhaAtual || abaCampanhaAtual !== 'dashboard') return;
  const personagens = mundoAtual.personagens || [];
  let algumFinalizou = false;

  personagens.forEach((p, idx) => {
    if (!p.timer || !p.timer.running || !p.timer.endAt) return;

    const restante = Math.max(0, Math.ceil((p.timer.endAt - Date.now()) / 1000));
    const el = document.getElementById(`timer-display-${idx}`);
    if (el) el.textContent = formatarTempoTimer(restante);

    if (restante <= 0 && !p.timer.notified) {
      p.timer.running = false;
      p.timer.remaining = 0;
      p.timer.endAt = null;
      p.timer.notified = true;
      algumFinalizou = true;
      notificarTimerJogador(p.nome, p.timer.label);
    }
  });

  if (algumFinalizou) {
    salvarMundo();
    renderizarAbaMundo();
  }
}, 1000);

// ==========================================
// ABA: PERSONAGENS (COM BUSCA)
// ==========================================
function getHTMLPersonagensCampanha() {
  return `
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6" style="padding-right: 40px;">
      <h3 class="text-lg font-serif text-white shrink-0">Todos os Personagens</h3>
      
      <div class="flex flex-col md:flex-row gap-3 w-full max-w-2xl justify-end">
        <div class="flex-1 relative">
         <input type="text" id="input-busca-personagem" oninput="atualizarListaPersonagens()" value="${buscaPersonagem}" 
  placeholder="Buscar por nome, raça ou local..." 
  class="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500 text-sm">
        </div>
        <div class="flex gap-2 shrink-0">
          <button class="bg-emerald-600 hover:bg-emerald-500 text-white text-sm py-2.5 px-4 rounded-lg transition shadow-lg shadow-emerald-900/50" onclick="abrirGeradorNPC()">Gerar NPC</button>
          <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2.5 px-4 rounded-lg transition" onclick="editarPersonagemCampanha()">+ Novo Personagem</button>
        </div>
      </div>
    </div>    
    
    <div id="lista-personagens-container" class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4" style="padding-right: 40px;">
      ${gerarHTMLListaPersonagens()}
    </div>`;
}

function gerarHTMLListaPersonagens() {
  let personagens = mundoAtual.personagens || [];

  if (buscaPersonagem) {
    const termo = buscaPersonagem.toLowerCase();
    personagens = personagens.filter(p =>
      (p.nome || '').toLowerCase().includes(termo) ||
      (p.raca || '').toLowerCase().includes(termo) ||
      (p.local || '').toLowerCase().includes(termo)
    );
  }

  return personagens.map((p) => {
    const realIndex = mundoAtual.personagens.findIndex(orig => orig.nome === p.nome && orig.imagem === p.imagem);
    return `
    <div class="relative group h-60 rounded-xl overflow-hidden cursor-pointer shadow-lg border ${(p.is_jogador == 1 || p.is_jogador === true || p.is_jogador === '1') ? 'border-emerald-500/50' : 'border-white/10'} hover:border-blue-500/50 transition-all duration-300 bg-black/40" onclick="abrirVisualPersonagemCampanha(${realIndex})" oncontextmenu="abrirMenuContexto(event, 'personagem', ${realIndex})">
      ${p.imagem ? `<div class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" style="background-image: url('${p.imagem}');"></div>` : ''}
      <div class="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent"></div>
      <div class="absolute inset-0 p-4 flex flex-col justify-end">
        
        <div class="flex items-center gap-2 mb-1">
          <h4 class="font-serif text-lg text-white drop-shadow-md truncate">${p.nome}</h4>
          ${(p.is_jogador == 1 || p.is_jogador === true || p.is_jogador === '1') ? '<span class="text-[8px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold uppercase tracking-wider shrink-0 shadow-lg shadow-emerald-900/50">Jogador</span>' : ''}
        </div>
        
        ${p.funcao ? `<p class="text-[10px] text-amber-400 font-bold uppercase tracking-widest truncate mt-0.5">${p.funcao}</p>` : ''}
        
        <p class="text-[11px] text-blue-300 font-medium mt-1.5 line-clamp-2 leading-tight">Objetivo: ${p.objetivo || 'Desconhecido'}</p>
        
        <div class="flex flex-wrap gap-1 mt-2.5">
          ${(p.relacoes || []).slice(0, 1).map(r => `<span class="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-white border border-white/20 whitespace-nowrap truncate max-w-full">${r.alvo}</span>`).join('')}
          ${(p.relacoes || []).length > 1 ? `<span class="text-[9px] text-[#94a3b8]">+${p.relacoes.length - 1}</span>` : ''}
          ${!(p.relacoes && p.relacoes.length > 0) ? `<span class="text-[9px] text-[#94a3b8] italic">Sem relações</span>` : ''}
        </div>
        
      </div>
    </div>
  `}).join('') || '<p class="text-[#94a3b8] italic text-sm col-span-full text-center py-8">Nenhum personagem encontrado.</p>';
}

window.atualizarListaPersonagens = function () {
  const input = document.getElementById('input-busca-personagem');
  if (input) buscaPersonagem = input.value;

  const container = document.getElementById('lista-personagens-container');
  if (container) container.innerHTML = gerarHTMLListaPersonagens();
};

function fecharVisualPersonagem(skipBack = false) {
  const el = document.getElementById('modal-view-personagem');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicao() {
  window._modalNavStack = [];
  fecharVisualPersonagem(true);
  editarPersonagemCampanha(charIndexAtual);
}

async function uploadImgTempCampanha(input) {
  if (!input.files || input.files.length === 0) return;
  const formData = new FormData(); formData.append('image', input.files[0]);
  const res = await fetch(`/admin/worlds/upload`, { method: 'POST', body: formData });
  if (res.ok) {
    const data = await res.json();
    document.getElementById('p-img-url').value = data.url;
    document.getElementById('p-img-preview').outerHTML = `<img id="p-img-preview" src="${data.url}" class="w-full h-full object-cover">`;
    toast('Imagem carregada!', 'success');
  }
}

function renderListasPersonagemCampanha() {
  const divRel = document.getElementById('lista-relacoes');
  if (divRel) {
    divRel.innerHTML = (charEditando.relacoes || []).map((r, i) => {
      const existeNoMundo = (mundoAtual.personagens || []).some(
        p => (p.nome || '').trim().toLowerCase() === (r.alvo || '').trim().toLowerCase()
      );
      const ehStubNovo = (charEditando._novosPersonagens || []).some(
        p => (p.nome || '').trim().toLowerCase() === (r.alvo || '').trim().toLowerCase()
      );
      const icone = existeNoMundo ? '🔗' : (ehStubNovo ? '✨' : '');
      const title = existeNoMundo
        ? 'Personagem existente vinculado'
        : (ehStubNovo ? 'Novo personagem criado a partir desta relação' : '');

      return `
        <div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white">
          <span>
            <span class="text-blue-400 font-medium">${r.alvo}</span> - ${r.tipo}
            ${icone ? `<span title="${title}" class="ml-1 text-[10px]">${icone}</span>` : ''}
          </span>
          <button onclick="removerLista('relacoes', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button>
        </div>
      `;
    }).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma relação registrada.</span>';
  }

  const divProj = document.getElementById('lista-projetos');
  if (divProj) divProj.innerHTML = (charEditando.projetos || []).map((p, i) => `<div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white"><div class="flex-1"><div class="flex justify-between"><span class="font-medium">${p.nome}</span><span class="text-xs text-blue-400">${p.progresso}%</span></div><p class="text-xs text-[#94a3b8]">${p.detalhes || ''}</p></div><button onclick="removerLista('projetos', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-3">X</button></div>`).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum projeto em andamento.</span>';

  const divDiv = document.getElementById('lista-dividas');
  if (divDiv) divDiv.innerHTML = (charEditando.dividas || []).map((d, i) => `<div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white"><span>${d}</span><button onclick="removerLista('dividas', ${i})" class="text-red-400 hover:text-red-300 font-bold ml-2">X</button></div>`).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhuma dívida registrada.</span>';
}

function buscarPersonagemPorNome(nome) {
  const norm = (nome || '').trim().toLowerCase();
  if (!norm) return null;

  // 1) Personagens já existentes no mundo
  const existente = (mundoAtual.personagens || []).find(
    p => (p.nome || '').trim().toLowerCase() === norm
  );
  if (existente) return existente;

  // 2) Stubs criados nesta mesma edição (ainda não salvos)
  if (charEditando && charEditando._novosPersonagens) {
    const stub = charEditando._novosPersonagens.find(
      p => (p.nome || '').trim().toLowerCase() === norm
    );
    if (stub) return stub;
  }

  return null;
}

function addRelacao() {
  const alvoInput = document.getElementById('rel-alvo').value.trim();
  const tipo = document.getElementById('rel-tipo').value.trim();
  if (!alvoInput || !tipo) return toast('Preencha o personagem e o tipo.', 'error');

  // Nome atual do personagem sendo editado (evita criar stub do próprio personagem)
  const nomeAtualInput = (document.getElementById('p-nome')?.value || charEditando.nome || '').trim();
  const isSelf = nomeAtualInput && alvoInput.toLowerCase() === nomeAtualInput.toLowerCase();

  let existente = buscarPersonagemPorNome(alvoInput);
  let nomeCanonico = alvoInput;
  let criadoAgora = false;

  if (existente) {
    nomeCanonico = existente.nome;
  } else if (!isSelf) {
    // Cria um personagem stub só com o nome
    const stub = {
      nome: alvoInput,
      funcao: '', genero: '', raca: '', idade: '', objetivo: '', defeito: '',
      pais: '', membros_familia: '', memorias_infancia: '', estilo_vida: '',
      gostos: '', desgostos: '', segredo: '', historia: '',
      notas: 'Criado automaticamente a partir de uma relação.',
      imagem: '', is_jogador: false,
      relacoes: [], projetos: [], dividas: [],
      eventos_marcantes: [], tracos_positivos: [], tracos_negativos: []
    };
    if (!charEditando._novosPersonagens) charEditando._novosPersonagens = [];
    charEditando._novosPersonagens.push(stub);
    nomeCanonico = stub.nome;
    criadoAgora = true;
  }

  // Evita duplicar a mesma relação (mesmo alvo + mesmo tipo)
  const jaExiste = (charEditando.relacoes || []).some(
    r => (r.alvo || '').trim().toLowerCase() === nomeCanonico.trim().toLowerCase() && r.tipo === tipo
  );
  if (jaExiste) return toast('Essa relação já foi adicionada.', 'error');

  charEditando.relacoes.push({ alvo: nomeCanonico, tipo });

  document.getElementById('rel-alvo').value = '';
  document.getElementById('rel-tipo').value = '';
  renderListasPersonagemCampanha();

  if (criadoAgora) {
    toast(`Personagem "${nomeCanonico}" criado automaticamente e vinculado.`, 'success');
  } else if (!isSelf) {
    toast(`Relação vinculada ao personagem existente "${nomeCanonico}".`, 'success');
  }
}

function addProjeto() { const nome = document.getElementById('proj-nome').value.trim(); const detalhes = document.getElementById('proj-desc').value.trim(); const progresso = document.getElementById('proj-prog').value || 0; if (!nome) return toast('O nome do projeto é obrigatório.', 'error'); charEditando.projetos.push({ nome, detalhes, progresso }); document.getElementById('proj-nome').value = ''; document.getElementById('proj-desc').value = ''; document.getElementById('proj-prog').value = ''; renderListasPersonagemCampanha(); }
function addDivida() { const desc = document.getElementById('div-desc').value.trim(); if (!desc) return; charEditando.dividas.push(desc); document.getElementById('div-desc').value = ''; renderListasPersonagemCampanha(); }
function removerLista(tipo, index) {
  if (tipo === 'relacoes') {
    const rel = charEditando.relacoes[index];
    charEditando.relacoes.splice(index, 1);

    // Se era um stub criado nesta edição e não é mais referenciado, descarta
    if (rel && charEditando._novosPersonagens) {
      const aindaReferenciado = charEditando.relacoes.some(
        r => (r.alvo || '').trim().toLowerCase() === (rel.alvo || '').trim().toLowerCase()
      );
      if (!aindaReferenciado) {
        const idxStub = charEditando._novosPersonagens.findIndex(
          p => (p.nome || '').trim().toLowerCase() === (rel.alvo || '').trim().toLowerCase()
        );
        if (idxStub !== -1) charEditando._novosPersonagens.splice(idxStub, 1);
      }
    }
  } else {
    charEditando[tipo].splice(index, 1);
  }

  renderListasPersonagemCampanha();
}
function mudarParaEdicao() { fecharVisualPersonagem(); editarPersonagemCampanha(charIndexAtual); }

function excluirPersonagemCampanha(index) {
  if (index === undefined || index === null || index < 0) return;
  if (!confirm('Tem certeza que deseja excluir este personagem? Ele será removido permanentemente.')) return;
  mundoAtual.personagens.splice(index, 1);
  if (typeof fecharVisualPersonagem === 'function') fecharVisualPersonagem();
  salvarMundo();
  renderizarAbaMundo();
  toast('Personagem excluído com sucesso!', 'success');
}

function getHTMLArcos() {
  const arcos = campanhaAtual.arcos || [];
  return `
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-lg font-serif text-white">Arcos da Campanha</h3>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="editarArco()">+ Novo Arco</button>
    </div>
    <div id="lista-arcos-container" class="space-y-4">
      ${arcos.map((ar, i) => `
        <div class="arco-item glass p-5 border-l-4 ${getStatusBorderClass(ar.status)} hover:bg-white/5 transition cursor-grab active:cursor-grabbing group" draggable="true" data-index="${i}" onclick="abrirVisualArco(${i})">
          <div class="flex justify-between items-start mb-2 gap-4 flex-wrap">
            <div class="flex-1 min-w-[200px]">
              <div class="flex items-center gap-3 flex-wrap">
                <h4 class="font-serif text-white text-xl group-hover:text-blue-400 transition-colors">${ar.nome}</h4>
                <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded ${getStatusBadgeClass(ar.status)}" style="text-decoration: none !important;">${getStatusLabel(ar.status)}</span>
                ${campanhaAtual.temNivel && ar.nivelMin ? `<span class="text-[10px] bg-purple-900/40 text-purple-400 px-2 py-0.5 rounded border border-purple-800 font-bold">Nível ${ar.nivelMin} - ${ar.nivelMax}</span>` : ''}
                <span class="text-[10px] text-[#94a3b8] bg-white/5 px-2 py-0.5 rounded border border-white/10">${(ar.quests || []).length} quests</span>
                <span class="text-[10px] text-[#94a3b8] bg-white/5 px-2 py-0.5 rounded border border-white/10">${(ar.sessoes || []).length} sessões</span>
              </div>
              <p class="text-sm text-[#94a3b8] mt-3 line-clamp-2 italic">${ar.objetivoGeral || ar.descricao || 'Nenhum objetivo geral definido.'}</p>
            </div>
            <div class="flex gap-2 shrink-0 flex-wrap">
              <button class="text-xs text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded border border-white/10 transition" onclick="event.stopPropagation(); editarArco(${i})">Editar</button>
              <button class="text-xs text-red-400 border border-red-500/30 px-3 py-1.5 rounded bg-red-500/10 hover:bg-red-500/20 transition" onclick="event.stopPropagation(); excluirArco(${i})">Excluir</button>
            </div>
          </div>
        </div>
      `).join('') || '<p class="text-[#94a3b8] italic text-sm text-center py-8">Nenhum arco criado.</p>'}
    </div>
  `;
}

function editarArco(index = -1) {
  const isNovo = index === -1;
  const ar = isNovo ? { nome: '', objetivoGeral: '', premissa: '', conflito: '', conclusao: '', status: 'em andamento', quests: [], sessoes: [] } : campanhaAtual.arcos[index];

  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome do Arco</label><input type="text" id="ar-nome" value="${ar.nome}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Objetivo Geral</label><textarea id="ar-objetivo" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-20 resize-none">${ar.objetivoGeral || ar.descricao || ''}</textarea></div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Premissa</label><textarea id="ar-premissa" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none">${ar.premissa || ''}</textarea></div>
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Conflito</label><textarea id="ar-conflito" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-24 resize-none">${ar.conflito || ''}</textarea></div>
      </div>
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Conclusão</label><textarea id="ar-conclusao" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-20 resize-none">${ar.conclusao || ''}</textarea></div>
      
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Status</label>
          <select id="ar-status" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
            <option value="nao_iniciado" ${ar.status === 'nao_iniciado' ? 'selected' : ''}>Não Iniciado</option>
            <option value="em andamento" ${ar.status === 'em andamento' ? 'selected' : ''}>Em Andamento</option>
            <option value="completo" ${ar.status === 'completo' ? 'selected' : ''}>Completo</option>
          </select>
        </div>
        ${campanhaAtual.temNivel ? `
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nível Mínimo</label>
          <input type="number" id="ar-nivel-min" value="${ar.nivelMin || 1}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nível Máximo</label>
          <input type="number" id="ar-nivel-max" value="${ar.nivelMax || 5}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>` : ''}
      </div>
    </div>`;

  abrirModal(isNovo ? 'Novo Arco' : 'Editar Arco', html, () => {
    if (!campanhaAtual.arcos) campanhaAtual.arcos = [];
    const novo = {
      nome: document.getElementById('ar-nome').value,
      objetivoGeral: document.getElementById('ar-objetivo').value,
      premissa: document.getElementById('ar-premissa').value,
      conflito: document.getElementById('ar-conflito').value,
      conclusao: document.getElementById('ar-conclusao').value,
      status: document.getElementById('ar-status').value,
      nivelMin: campanhaAtual.temNivel ? parseInt(document.getElementById('ar-nivel-min').value) : null,
      nivelMax: campanhaAtual.temNivel ? parseInt(document.getElementById('ar-nivel-max').value) : null,
      quests: ar.quests || [],
      sessoes: ar.sessoes || []
    };
    if (isNovo) campanhaAtual.arcos.push(novo);
    else campanhaAtual.arcos[index] = novo;
    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });
}

function excluirArco(arIndex) { if (!confirm('Excluir este arco e todas as suas quests e sessões?')) return; campanhaAtual.arcos.splice(arIndex, 1); salvarMundo(); renderizarAbaMundo(); }

// ==========================================
// DRAG & DROP DE ARCOS
// ==========================================
let draggedArcoItem = null;

window.initDragArcos = function () {
  const container = document.getElementById('lista-arcos-container');
  if (!container) return;

  const items = container.querySelectorAll('.arco-item');
  items.forEach(item => {
    item.removeEventListener('dragstart', handleArcoDragStart);
    item.removeEventListener('dragend', handleArcoDragEnd);
    item.removeEventListener('dragover', handleArcoDragOver);

    item.addEventListener('dragstart', handleArcoDragStart);
    item.addEventListener('dragend', handleArcoDragEnd);
    item.addEventListener('dragover', handleArcoDragOver);
  });
};

function handleArcoDragStart(e) {
  // Impede iniciar arrasto quando o clique começou em um botão
  if (e.target.closest('button')) {
    e.preventDefault();
    return;
  }
  draggedArcoItem = this;
  setTimeout(() => this.classList.add('opacity-50', 'border-blue-500', 'border-dashed'), 0);
  e.dataTransfer.effectAllowed = 'move';
}

function handleArcoDragEnd(e) {
  this.classList.remove('opacity-50', 'border-blue-500', 'border-dashed');
  draggedArcoItem = null;

  const container = document.getElementById('lista-arcos-container');
  if (!container) return;

  const novaOrdemElementos = Array.from(container.querySelectorAll('.arco-item'));
  const arcosReordenados = novaOrdemElementos.map(el => {
    const originalIdx = parseInt(el.getAttribute('data-index'));
    return campanhaAtual.arcos[originalIdx];
  });

  // Segurança: se algum arco não foi encontrado, aborta
  if (arcosReordenados.some(a => !a)) return;

  campanhaAtual.arcos = arcosReordenados;

  // Atualiza os atributos data-index e os handlers onclick dos cards e botões
  novaOrdemElementos.forEach((el, newIdx) => {
    el.setAttribute('data-index', newIdx);
    el.setAttribute('onclick', `abrirVisualArco(${newIdx})`);

    const btnEditar = el.querySelector('button[onclick*="editarArco"]');
    if (btnEditar) btnEditar.setAttribute('onclick', `event.stopPropagation(); editarArco(${newIdx})`);

    const btnExcluir = el.querySelector('button[onclick*="excluirArco"]');
    if (btnExcluir) btnExcluir.setAttribute('onclick', `event.stopPropagation(); excluirArco(${newIdx})`);
  });

  salvarMundo();
  toast('Ordem dos arcos atualizada!', 'success');
}

function handleArcoDragOver(e) {
  e.preventDefault();
  if (!draggedArcoItem || draggedArcoItem === this) return;

  const rect = this.getBoundingClientRect();
  const depois = e.clientY > rect.top + rect.height / 2;

  if (depois) {
    this.parentNode.insertBefore(draggedArcoItem, this.nextSibling);
  } else {
    this.parentNode.insertBefore(draggedArcoItem, this);
  }
}

function abrirVisualArco(index) {
  const ar = campanhaAtual.arcos[index];
  arcoIndexAtual = index;

  document.getElementById('va-nome').textContent = ar.nome;
  document.getElementById('va-objetivo').textContent = ar.objetivoGeral || ar.descricao || 'Nenhum objetivo definido.';
  document.getElementById('va-premissa').textContent = ar.premissa || 'Não informada.';
  document.getElementById('va-conflito').textContent = ar.conflito || 'Não informado.';
  document.getElementById('va-conclusao').textContent = ar.conclusao || 'Não informada.';

  const statusEl = document.getElementById('va-status');
  statusEl.textContent = getStatusLabel(ar.status);
  statusEl.style.textDecoration = 'none';
  statusEl.className = `text-[10px] uppercase font-bold px-2 py-0.5 rounded ${getStatusBadgeClass(ar.status)}`;

  // ADICIONADO O DRAGGABLE E O DATA-ORIGINAL-INDEX
  // Também adicionado o badge de NÍVEL da quest (quando a campanha tem nível)
  document.getElementById('va-lista-quests').innerHTML = (ar.quests || []).map((q, qi) => `
    <div class="quest-item bg-black/30 p-3 rounded-lg border border-white/5 hover:border-blue-500/30 hover:bg-white/5 cursor-grab active:cursor-grabbing transition flex justify-between items-start gap-3" draggable="true" data-original-index="${qi}" onclick="navegarParaConexao('quest', [${index}, ${qi}])">
      <div class="flex-1 pointer-events-none">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-sm font-medium text-white group-hover:text-blue-400">${q.nome}</span>
          <span class="text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${getStatusBadgeClass(q.status)}" style="text-decoration: none !important;">${getStatusLabel(q.status)}</span>
          <span class="text-[9px] bg-blue-900/30 text-blue-300 px-1.5 py-0.5 rounded border border-blue-800/50 uppercase">${q.tipo || 'individual'}</span>
          ${campanhaAtual.temNivel && q.nivel ? `<span class="text-[9px] bg-purple-900/40 text-purple-400 px-1.5 py-0.5 rounded border border-purple-800 uppercase font-bold">Nível ${q.nivel}</span>` : ''}
        </div>
        <p class="text-xs text-[#94a3b8] mt-1 line-clamp-2">${q.objetivoGeral || q.descricao || 'Sem detalhes.'}</p>
      </div>
      <button onclick="event.stopPropagation(); removerQuestVisual(${qi})" class="text-red-400 hover:text-red-300 text-xs shrink-0 px-2 py-1 bg-red-400/10 rounded z-10 relative">X</button>
    </div>
  `).join('') || '<p class="text-xs text-[#94a3b8] italic">Nenhuma quest adicionada a este arco.</p>';

  document.getElementById('modal-view-arco').classList.remove('hidden');
  document.getElementById('modal-view-arco').classList.add('flex');

  // INICIA O DRAG AND DROP ASSIM QUE O MODAL ABRE
  initDragQuests();
}

function fecharVisualArco(skipBack = false) {
  const el = document.getElementById('modal-view-arco');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicaoArco() {
  window._modalNavStack = [];
  fecharVisualArco(true);
  editarArco(arcoIndexAtual);
}

function removerQuestVisual(qIndex) {
  if(!confirm('Excluir esta quest?')) return;
  campanhaAtual.arcos[arcoIndexAtual].quests.splice(qIndex, 1);
  salvarMundo(); 
  abrirVisualArco(arcoIndexAtual, true); 
  renderizarAbaMundo(); 
}

// ==========================================
// ABA: QUESTS (COM BUSCA)
// ==========================================
function getHTMLQuests() {
  const niveisUnicos = [...new Set((campanhaAtual.arcos || []).flatMap(ar => (ar.quests || []).map(q => q.nivel)).filter(n => n))].sort((a, b) => a - b);

  return `
    <div class="flex justify-between items-center mb-4 flex-wrap gap-3">
      <h3 class="text-lg font-serif text-white">Todas as Quests</h3>
      <div class="flex gap-2 shrink-0">
        <button class="bg-emerald-600 hover:bg-emerald-500 text-white text-sm py-2 px-4 rounded-lg transition shadow-lg shadow-emerald-900/50" onclick="abrirGeradorQuest()">Gerar Quest</button>
        <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg transition" onclick="abrirModalEscolherArcoNovaQuest()">+ Nova Quest</button>
      </div>
    </div>

    <div class="flex flex-col md:flex-row gap-4 mb-6">
      <div class="flex-1 relative">
        <input type="text" id="input-busca-quest" oninput="atualizarListaQuests()" value="${buscaQuest}" 
          placeholder="Buscar quest por nome, objetivo ou arco..." 
          class="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
      </div>
      
      ${campanhaAtual.temNivel ? `
      <select onchange="filtroNivel = this.value; atualizarListaQuests()" class="bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
        <option value="todos" ${filtroNivel === 'todos' ? 'selected' : ''}>Todos os Níveis</option>
        ${niveisUnicos.map(n => `<option value="${n}" ${filtroNivel == n ? 'selected' : ''}>Nível ${n}</option>`).join('')}
      </select>` : ''}

      <select onchange="filtroPrioridade = this.value; atualizarListaQuests()" class="bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
        <option value="todas" ${filtroPrioridade === 'todas' ? 'selected' : ''}>Todas as Prioridades</option>
        <option value="muito_alta" ${filtroPrioridade === 'muito_alta' ? 'selected' : ''}>Muito Alta</option>
        <option value="alta" ${filtroPrioridade === 'alta' ? 'selected' : ''}>Alta</option>
        <option value="media" ${filtroPrioridade === 'media' ? 'selected' : ''}>Média</option>
        <option value="baixa" ${filtroPrioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
      </select>
      
      <select onchange="ordenacaoQuest = this.value; atualizarListaQuests()" class="bg-black/30 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-blue-500">
        <option value="nome" ${ordenacaoQuest === 'nome' ? 'selected' : ''}>Ordem Alfabética</option>
        <option value="prioridade" ${ordenacaoQuest === 'prioridade' ? 'selected' : ''}>Por Prioridade</option>
        ${campanhaAtual.temNivel ? `<option value="nivel" ${ordenacaoQuest === 'nivel' ? 'selected' : ''}>Por Nível</option>` : ''}
      </select>
    </div>

    <div id="lista-quests-container" class="space-y-3">
      ${gerarHTMLListaQuests()}
    </div>
  `;
}

function gerarHTMLListaQuests() {
  let allQuests = [];
  (campanhaAtual.arcos || []).forEach((ar, arIndex) => {
    (ar.quests || []).forEach((q, qIndex) => {
      allQuests.push({ ...q, arIndex, qIndex, arcoNome: ar.nome });
    });
  });

  if (filtroPrioridade !== 'todas') allQuests = allQuests.filter(q => q.prioridade === filtroPrioridade);
  if (filtroNivel !== 'todos') allQuests = allQuests.filter(q => q.nivel == filtroNivel);

  if (buscaQuest) {
    const termo = buscaQuest.toLowerCase();
    allQuests = allQuests.filter(q =>
      (q.nome || '').toLowerCase().includes(termo) ||
      (q.objetivoGeral || '').toLowerCase().includes(termo) ||
      (q.arcoNome || '').toLowerCase().includes(termo)
    );
  }

  allQuests.sort((a, b) => {
    if (ordenacaoQuest === 'nome') return a.nome.localeCompare(b.nome);
    if (ordenacaoQuest === 'nivel') return (b.nivel || 0) - (a.nivel || 0);
    if (ordenacaoQuest === 'prioridade') {
      const pMap = { 'muito_alta': 4, 'alta': 3, 'media': 2, 'baixa': 1 };
      return (pMap[b.prioridade] || 2) - (pMap[a.prioridade] || 2);
    }
    return 0;
  });

  const getPriorityBadge = (p) => {
    if (p === 'muito_alta') return '<span class="text-[9px] bg-red-900/40 text-red-400 px-2 py-0.5 rounded border border-red-800 uppercase font-bold">Muito Alta</span>';
    if (p === 'alta') return '<span class="text-[9px] bg-amber-900/40 text-amber-400 px-2 py-0.5 rounded border border-amber-800 uppercase font-bold">Alta</span>';
    if (p === 'baixa') return '<span class="text-[9px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700 uppercase font-bold">Baixa</span>';
    return '<span class="text-[9px] bg-blue-900/40 text-blue-400 px-2 py-0.5 rounded border border-blue-800 uppercase font-bold">Média</span>';
  };

  return allQuests.map(q => `
    <div class="bg-black/20 p-4 rounded-xl border border-white/5 hover:border-blue-500/30 transition cursor-pointer group flex flex-col gap-2" onclick="abrirVisualQuest(${q.arIndex}, ${q.qIndex})">
      <div class="flex justify-between items-start gap-3">
        <div class="flex items-center gap-3 flex-wrap">
          <h4 class="text-lg font-serif text-white group-hover:text-blue-400 transition">${q.nome}</h4>
          ${getPriorityBadge(q.prioridade)}
          ${campanhaAtual.temNivel && q.nivel ? `<span class="text-[9px] bg-purple-900/40 text-purple-400 px-2 py-0.5 rounded border border-purple-800 uppercase font-bold">Nível ${q.nivel}</span>` : ''}
          <span class="text-[9px] bg-white/5 text-[#94a3b8] px-2 py-0.5 rounded border border-white/10 uppercase font-bold">${q.arcoNome}</span>
        </div>
      </div>
      <p class="text-sm text-[#94a3b8] line-clamp-2">${q.objetivoGeral || 'Sem objetivo definido.'}</p>
    </div>
  `).join('') || '<p class="text-[#94a3b8] italic text-center py-8">Nenhuma quest encontrada com esses filtros.</p>';
}

window.atualizarListaQuests = function () {
  const input = document.getElementById('input-busca-quest');
  if (input) buscaQuest = input.value;

  const container = document.getElementById('lista-quests-container');
  if (container) container.innerHTML = gerarHTMLListaQuests();
};

function editarQuest(arIndex, qIndex = -1, dadosGerados = null) {
  const isNovo = qIndex === -1;
  const ar = campanhaAtual.arcos[arIndex];
  if (!ar) return toast('Erro: Arco não encontrado.', 'error');

  const q = isNovo
    ? (dadosGerados ? dadosGerados : { nome: '', objetivoGeral: '', premissa: '', conflito: '', status: 'ativa', tipo: 'individual', prioridade: 'media', conexoes: {} })
    : JSON.parse(JSON.stringify(ar.quests[qIndex]));

  if (!q.conexoes) q.conexoes = {};
  if (!q.conexoes.personagens) q.conexoes.personagens = [];
  if (!q.conexoes.locais) q.conexoes.locais = [];
  if (!q.conexoes.faccoes) q.conexoes.faccoes = [];
  if (!q.conexoes.lendas) q.conexoes.lendas = [];

  const arcoParentIndex = (window._modalNavStack && window._modalNavStack.length > 0 && window._modalNavStack[window._modalNavStack.length - 1].tipo === 'arco')
    ? window._modalNavStack[window._modalNavStack.length - 1].args[0]
    : -1;
  const modalArco = document.getElementById('modal-view-arco');
  if (modalArco) { modalArco.classList.add('hidden'); modalArco.classList.remove('flex'); }

  const arcOptions = (campanhaAtual.arcos || []).map((a, i) =>
    `<option value="${i}" ${i === arIndex ? 'selected' : ''}>${a.nome}</option>`
  ).join('');

  const html = `
    <div class="space-y-4">
      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Quest</label><input type="text" id="q-nome" value="${q.nome || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"></div>

      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Arco Relacionado</label>
        <select id="q-arco" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
          ${arcOptions}
        </select>
      </div>
      
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Tipo</label><select id="q-tipo" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"><option value="individual" ${q.tipo === 'individual' ? 'selected' : ''}>Individual</option><option value="grupo" ${q.tipo === 'grupo' ? 'selected' : ''}>Grupo</option><option value="especial" ${q.tipo === 'especial' ? 'selected' : ''}>Especial</option></select></div>
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Status</label><select id="q-status" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white"><option value="nao_iniciado" ${q.status === 'nao_iniciado' ? 'selected' : ''}>Não Iniciado</option><option value="ativa" ${q.status === 'ativa' ? 'selected' : ''}>Ativa</option><option value="completo" ${q.status === 'completo' ? 'selected' : ''}>Completa</option></select></div>
      </div>
      
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Prioridade</label>
          <select id="q-prioridade" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
            <option value="baixa" ${q.prioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
            <option value="media" ${q.prioridade === 'media' || !q.prioridade ? 'selected' : ''}>Média</option>
            <option value="alta" ${q.prioridade === 'alta' ? 'selected' : ''}>Alta</option>
            <option value="muito_alta" ${q.prioridade === 'muito_alta' ? 'selected' : ''}>Muito Alta</option>
          </select>
        </div>
        ${campanhaAtual.temNivel ? `
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nível da Quest</label>
          <input type="number" id="q-nivel" value="${q.nivel || campanhaAtual.nivel || 1}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>` : '<div></div>'}
      </div>
      
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Data Prevista (Próxima Sessão)</label>
        <input type="date" id="q-data" value="${q.dataPrevista || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
      </div>

      <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Objetivo Geral</label><textarea id="q-objetivo" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-16 resize-none">${q.objetivoGeral || q.descricao || ''}</textarea></div>
      
      <div class="grid grid-cols-2 gap-4">
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Premissa</label><textarea id="q-premissa" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-20 resize-none">${q.premissa || ''}</textarea></div>
        <div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Conflito</label><textarea id="q-conflito" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white h-20 resize-none">${q.conflito || ''}</textarea></div>
      </div>

      <div class="border-t border-white/10 pt-4 mt-2">
        <h3 class="text-sm font-serif text-blue-400 mb-3">Conexões</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${renderBadgeSelect('q-conn-personagens', 'Personagens', mundoAtual.personagens, q.conexoes.personagens)}
          ${renderBadgeSelect('q-conn-locais', 'Locais', mundoAtual.locais, q.conexoes.locais)}
          ${renderBadgeSelect('q-conn-faccoes', 'Facções', mundoAtual.faccoes, q.conexoes.faccoes)}
          ${renderBadgeSelect('q-conn-lendas', 'Lendas', mundoAtual.lendas, q.conexoes.lendas)}
        </div>
      </div>
    </div>`;

  abrirModal(isNovo ? 'Nova Quest' : 'Editar Quest', html, () => {
    const novoArcoIndex = parseInt(document.getElementById('q-arco').value);

    const novaQuest = {
      nome: document.getElementById('q-nome').value,
      tipo: document.getElementById('q-tipo').value,
      status: document.getElementById('q-status').value,
      prioridade: document.getElementById('q-prioridade').value,
      nivel: campanhaAtual.temNivel ? parseInt(document.getElementById('q-nivel').value) : null,
      dataPrevista: document.getElementById('q-data').value,
      objetivoGeral: document.getElementById('q-objetivo').value,
      premissa: document.getElementById('q-premissa').value,
      conflito: document.getElementById('q-conflito').value,
      conexoes: {
        personagens: getSelectedValues('q-conn-personagens'),
        locais: getSelectedValues('q-conn-locais'),
        faccoes: getSelectedValues('q-conn-faccoes'),
        lendas: getSelectedValues('q-conn-lendas')
      }
    };

    if (novoArcoIndex === arIndex) {
      if (!ar.quests) ar.quests = [];
      if (isNovo) ar.quests.push(novaQuest);
      else ar.quests[qIndex] = novaQuest;
    } else {
      const arcoDestino = campanhaAtual.arcos[novoArcoIndex];
      if (!arcoDestino) return toast('Erro: Arco de destino não encontrado.', 'error');
      if (!isNovo) ar.quests.splice(qIndex, 1);
      if (!arcoDestino.quests) arcoDestino.quests = [];
      arcoDestino.quests.push(novaQuest);
      toast(`Quest movida para o arco "${arcoDestino.nome}".`, 'success');
    }

    salvarMundo();
    fecharModal();

    if (arcoParentIndex !== -1) {
      window._modalNavStack.pop();
      abrirVisualArco(novoArcoIndex, true);
    } else {
      renderizarAbaMundo();
    }
  });
}

function abrirVisualQuest(arIndex, qIndex) {
  const ar = campanhaAtual.arcos[arIndex];
  const q = ar.quests[qIndex];
  arcoIndexAtual = arIndex;
  questIndexAtual = qIndex;

  document.getElementById('vq-nome').textContent = q.nome;
  document.getElementById('vq-objetivo').textContent = q.objetivoGeral || q.descricao || 'Nenhum objetivo definido.';
  document.getElementById('vq-premissa').textContent = q.premissa || 'Não informada.';
  document.getElementById('vq-conflito').textContent = q.conflito || 'Não informado.';

  const statusEl = document.getElementById('vq-status');
  statusEl.textContent = getStatusLabel(q.status);
  statusEl.style.textDecoration = 'none';
  statusEl.className = `text-[10px] uppercase font-bold px-2 py-0.5 rounded ${getStatusBadgeClass(q.status)}`;

  document.getElementById('vq-tipo').textContent = q.tipo || 'individual';

  // Badge de NÍVEL no modal de visualização (se o elemento existir no HTML do modal)
  const nivelEl = document.getElementById('vq-nivel');
  if (nivelEl) {
    if (campanhaAtual.temNivel && q.nivel) {
      nivelEl.textContent = `Nível ${q.nivel}`;
      nivelEl.classList.remove('hidden');
    } else {
      nivelEl.classList.add('hidden');
    }
  }

  const renderBadges = (arr, tipo) => (arr || []).map(nome => renderLinkBadge(tipo, nome, 'text-[10px]')).join('') || '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
  
  if (q.conexoes) {
    document.getElementById('vq-links-personagens').innerHTML = renderBadges(q.conexoes.personagens, 'personagem');
    document.getElementById('vq-links-locais').innerHTML = renderBadges(q.conexoes.locais, 'local');
    document.getElementById('vq-links-faccoes').innerHTML = renderBadges(q.conexoes.faccoes, 'faccao');
    document.getElementById('vq-links-lendas').innerHTML = renderBadges(q.conexoes.lendas, 'lenda');
  } else {
    document.getElementById('vq-links-personagens').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vq-links-locais').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vq-links-faccoes').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vq-links-lendas').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
  }

  document.getElementById('modal-view-quest').classList.remove('hidden');
  document.getElementById('modal-view-quest').classList.add('flex');
}

function fecharVisualQuest(skipBack = false) {
  const el = document.getElementById('modal-view-quest');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function mudarParaEdicaoQuest() {
  fecharVisualQuest(true);
  editarQuest(arcoIndexAtual, questIndexAtual);
}

function getHTMLSessoes() {
  const arcos = campanhaAtual.arcos || [];
  const totalSessoes = arcos.reduce((acc, a) => acc + (a.sessoes || []).length, 0);
  const arcosComSessoes = arcos.filter(a => (a.sessoes || []).length > 0);

  return `
    <div class="flex justify-between items-center mb-4">
      <div>
        <h3 class="text-lg font-serif text-white">Sessões da Campanha</h3>
        <p class="text-xs text-[#94a3b8] mt-1">${totalSessoes} sessão(ões) em ${arcosComSessoes.length} arco(s)</p>
      </div>
      <button class="bg-blue-600 hover:bg-blue-500 text-white text-sm py-2 px-4 rounded-lg" onclick="abrirModalEscolherArcoSessao()">+ Nova Sessão</button>
    </div>
    <div class="space-y-6">
      ${arcos.map((ar, arIndex) => (ar.sessoes || []).length > 0 ? `
        <div class="glass p-5 border-l-4 ${getStatusBorderClass(ar.status)}">
          <h4 class="text-sm font-serif text-blue-400 mb-3 border-b border-white/10 pb-2 flex justify-between items-center">
            <span>${ar.nome}</span>
            <span class="text-[10px] text-[#94a3b8] normal-case font-sans">${(ar.sessoes || []).length} sessão(ões)</span>
          </h4>
          <div class="space-y-2">
            ${(ar.sessoes || []).map((s, sIndex) => `
              <div class="bg-black/30 p-4 rounded-lg border border-white/5 hover:border-blue-500/30 transition cursor-pointer group" onclick="abrirVisualSessao(${arIndex}, ${sIndex})">
                <div class="flex justify-between items-start gap-3">
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                      <h5 class="text-sm font-medium text-white group-hover:text-blue-400 transition-colors">${s.nome}</h5>
                        ${s.data ? `<span class="text-[9px] text-[#94a3b8] bg-white/5 px-2 py-0.5 rounded border border-white/10">${s.data.split('-').reverse().join('/')}</span>` : ''}
                        ${s.dias ? `<span class="text-[9px] text-blue-300 bg-blue-900/30 px-2 py-0.5 rounded border border-blue-800/50">Dias: ${s.dias}</span>` : ''}
                    </div>
                    <p class="text-xs text-[#94a3b8] line-clamp-2">${(s.anotacoes || 'Sem anotações.').replace(/<[^>]*>?/gm, '')}</p>
                  </div>
                  <div class="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button class="text-xs text-white bg-white/5 hover:bg-white/10 px-2 py-1 rounded border border-white/10" onclick="event.stopPropagation(); editarSessao(${arIndex}, ${sIndex})">Editar</button>
                    <button class="text-xs text-red-400 bg-white/5 hover:bg-red-400/10 px-2 py-1 rounded border border-white/10" onclick="event.stopPropagation(); removerSessao(${arIndex}, ${sIndex})">X</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '').join('') || '<p class="text-[#94a3b8] italic text-sm text-center py-8">Nenhuma sessão registrada ainda.</p>'}
    </div>
  `;
}

function abrirModalEscolherArcoSessao() {
  const arcos = campanhaAtual.arcos || [];
  if (arcos.length === 0) return toast('Crie um arco primeiro.', 'error');
  if (arcos.length === 1) return editarSessao(0);
  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Em qual arco?</label><select id="s-arco-select" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">${arcos.map((a, i) => `<option value="${i}">${a.nome}</option>`).join('')}</select></div></div>`;
  abrirModal('Escolher Arco', html, () => { const idx = Number(document.getElementById('s-arco-select').value); fecharModal(); editarSessao(idx); });
}

// ==========================================
// GERADOR DE QUESTS (mesma premissa do gerador de NPCs)
// ==========================================

function abrirModalEscolherArcoNovaQuest() {
  const arcos = campanhaAtual.arcos || [];
  if (arcos.length === 0) return toast('Crie um arco primeiro.', 'error');
  if (arcos.length === 1) return editarQuest(0);
  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Em qual arco?</label><select id="nq-arco-select" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">${arcos.map((a, i) => `<option value="${i}">${a.nome}</option>`).join('')}</select></div></div>`;
  abrirModal('Escolher Arco', html, () => { const idx = Number(document.getElementById('nq-arco-select').value); fecharModal(); editarQuest(idx); });
}

function salvarPreferenciaGeradorQuest(campoId, valorSelecionado) {
  const prefs = JSON.parse(localStorage.getItem('gerador_quest_prefs')) || {};
  prefs[campoId] = valorSelecionado;
  localStorage.setItem('gerador_quest_prefs', JSON.stringify(prefs));
}

function abrirGeradorQuest() {
  const arcos = campanhaAtual.arcos || [];
  if (arcos.length === 0) return toast('Crie um arco primeiro.', 'error');
  if (arcos.length === 1) return _abrirGeradorQuestModal(0);

  const html = `<div class="space-y-4"><div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Em qual arco?</label><select id="gq-arco-select" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">${arcos.map((a, i) => `<option value="${i}">${a.nome}</option>`).join('')}</select></div></div>`;
  abrirModal('Escolher Arco', html, () => {
    const idx = Number(document.getElementById('gq-arco-select').value);
    fecharModal();
    _abrirGeradorQuestModal(idx);
  });
}

function _abrirGeradorQuestModal(arIndex) {
  tabelasGeradorCache = {};

  const savedTabelas = localStorage.getItem('tabelasRolagem');
  if (savedTabelas) {
    try {
      const parsed = JSON.parse(savedTabelas);
      parsed.forEach(t => { tabelasGeradorCache[t.nome] = t.entradas; });
    } catch (e) { console.error('Erro ao ler tabelas locais', e); }
  }

  // Fallbacks específicos para quests (só adiciona se ainda não existirem)
  const questDefaults = {
    'Nomes de Quest': ["O Segredo Perdido", "A Fúria do Dragão", "O Resgate do Prisioneiro", "A Maldição Antiga", "A Promessa Quebrada", "O Confronto Final", "A Jornada Sombria", "O Despertar do Mal"],
    'Objetivos de Quest': ["Recuperar o artefato perdido", "Derrotar o líder inimigo", "Escoltar o mercador até a capital", "Investigar as ruínas antigas", "Resgatar o prisioneiro das masmorras", "Encontrar o traidor infiltrado", "Proteger a vila dos saqueadores", "Desvendar o mistério da torre"],
    'Premissas de Quest': ["Um rumor chegou à taverna local", "Um mensageiro ferido implora por ajuda", "Uma carta misteriosa foi encontrada", "O ancião da vila convocou os heróis", "Um grito ecoou pela noite", "Uma recompensa tentadora foi oferecida", "Um antigo mapa foi descoberto", "A colheita foi atacada por criaturas"],
    'Conflitos de Quest': ["Um traidor na guilda", "O tempo está acabando", "O inimigo tem reféns", "A região é perigosa e inexplorada", "Um aliado inesperado aparece", "A corrupção se espalha pela cidade", "Uma tempestade se aproxima", "O recurso está escasso"]
  };
  Object.entries(questDefaults).forEach(([k, v]) => {
    if (!tabelasGeradorCache[k]) tabelasGeradorCache[k] = v;
  });

  const prefsSalvas = JSON.parse(localStorage.getItem('gerador_quest_prefs')) || {};

  const camposParaGerar = [
    { id: 'nome', label: 'Nome da Quest' },
    { id: 'objetivo', label: 'Objetivo Geral' },
    { id: 'premissa', label: 'Premissa' },
    { id: 'conflito', label: 'Conflito' }
  ];

  const html = `
    <div class="space-y-3">
      ${camposParaGerar.map(campo => {
    const prefSalva = prefsSalvas[campo.id] || '';
    return `
          <div>
            <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${campo.label}</label>
            <select id="mapq-${campo.id}" onchange="salvarPreferenciaGeradorQuest('${campo.id}', this.value)" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
              <option value="" ${prefSalva === '' ? 'selected' : ''}>-- Padrão / Aleatório --</option>
              ${Object.keys(tabelasGeradorCache).map(cat => `<option value="${cat}" ${prefSalva === cat ? 'selected' : ''}>${cat}</option>`).join('')}
            </select>
          </div>
        `;
  }).join('')}
      
      <div class="border-t border-white/10 pt-3 mt-3">
        <p class="text-xs text-[#94a3b8] italic">O status inicial será <span class="text-slate-400 font-bold">Não Iniciado</span>. Conexões aleatórias com personagens, locais, facções e lendas serão sugeridas com base no mundo atual. Após gerar, você poderá revisar e editar todos os campos.</p>
      </div>
    </div>
  `;

  abrirModal('Gerar Quest', html, () => {
    const novoQuest = _gerarDadosQuest(arIndex);
    fecharModal();
    editarQuest(arIndex, -1, novoQuest);
  });
}

function _gerarDadosQuest(arIndex) {
  const getRandom = (arr) => {
    if (!arr || !arr.length) return '';
    const item = arr[Math.floor(Math.random() * arr.length)];
    return (typeof item === 'object' && item !== null && item.texto !== undefined) ? item.texto : item;
  };

  const pegarValor = (campoId) => {
    const select = document.getElementById('mapq-' + campoId);
    if (!select) return '';
    const categoria = select.value;
    if (categoria && tabelasGeradorCache[categoria]) {
      return getRandom(tabelasGeradorCache[categoria]);
    }
    return '';
  };

  // Sorteia conexões a partir dos dados reais do mundo
  const pickRandom = (arr, max = 1) => {
    if (!arr || !arr.length) return [];
    const qtd = Math.floor(Math.random() * (max + 1));
    const picked = [];
    for (let i = 0; i < qtd; i++) {
      const p = arr[Math.floor(Math.random() * arr.length)];
      const nome = p && (p.nome || (typeof p === 'string' ? p : null));
      if (nome && !picked.includes(nome)) picked.push(nome);
    }
    return picked;
  };

  // Nível sorteado dentro do range do arco (se a campanha tem nível)
  let nivelSorteado = null;
  if (campanhaAtual.temNivel) {
    const arco = campanhaAtual.arcos[arIndex];
    const min = (arco && arco.nivelMin) ? arco.nivelMin : 1;
    const max = (arco && arco.nivelMax) ? arco.nivelMax : (campanhaAtual.nivel || 5);
    nivelSorteado = Math.floor(Math.random() * (max - min + 1)) + min;
  }

  return {
    nome: pegarValor('nome') || 'Quest Sem Nome',
    objetivoGeral: pegarValor('objetivo'),
    premissa: pegarValor('premissa'),
    conflito: pegarValor('conflito'),
    tipo: 'individual',
    status: 'nao_iniciado',
    prioridade: 'media',
    nivel: nivelSorteado,
    dataPrevista: '',
    conexoes: {
      personagens: pickRandom(mundoAtual.personagens, 2),
      locais: pickRandom(mundoAtual.locais, 1),
      faccoes: pickRandom(mundoAtual.faccoes, 1),
      lendas: pickRandom(mundoAtual.lendas, 1)
    }
  };
}

function ensureSessaoQuestLinksBlock() {
  if (document.getElementById('vs-links-quests')) return;

  const lendasEl = document.getElementById('vs-links-lendas');
  if (!lendasEl) return;

  // Wrapper da coluna "LENDAS" (pai direto do container de badges)
  const lendasWrapper = lendasEl.parentElement;
  if (!lendasWrapper || !lendasWrapper.parentElement) return;

  // Evita duplicar caso já exista uma coluna marcada como quests
  if (lendasWrapper.parentElement.querySelector('[data-quests-col="true"]')) return;

  // Cria uma nova coluna simples com o mesmo alinhamento dos outros cards
  const questWrapper = document.createElement('div');
  questWrapper.setAttribute('data-quests-col', 'true');
  questWrapper.className = lendasWrapper.className || 'flex flex-col gap-2';
  questWrapper.innerHTML = `
    <h4 class="text-[10px] uppercase text-[#94a3b8] tracking-widest font-bold mb-1">QUESTS</h4>
    <div id="vs-links-quests" class="flex flex-wrap gap-1.5 min-h-[28px]"></div>
  `;

  // Insere logo após a coluna de Lendas (mesmo grid)
  lendasWrapper.parentElement.appendChild(questWrapper);
}

function abrirVisualSessao(arIndex, sIndex, fromStack = false) {
  if (!fromStack && typeof window !== 'undefined' && window._modalNavStack) window._modalNavStack = [];

  const ar = campanhaAtual.arcos[arIndex];
  if (!ar || !ar.sessoes || !ar.sessoes[sIndex]) return;

  const s = ar.sessoes[sIndex];
  arcoIndexAtual = arIndex;
  sessaoIndexAtual = sIndex;

  document.getElementById('vs-nome').textContent = s.nome;

  const dataFormatada = s.data ? s.data.split('-').reverse().join('/') : 'Data não registrada';
  const dataEl = document.getElementById('vs-data');
  if (dataEl) {
    const arcoLink = (typeof renderLinkBadge === 'function')
      ? renderLinkBadge('arco', ar.nome, 'text-[10px] ml-2')
      : `<span class="text-[10px] text-blue-300 ml-2">Arco: ${(typeof escapeHtml === 'function' ? escapeHtml(ar.nome) : ar.nome)}</span>`;

    dataEl.innerHTML = `<span>${dataFormatada}${s.dias ? ` · Dias: ${s.dias}` : ''}</span> ${arcoLink}`;
  }

  document.getElementById('vs-anotacoes').innerHTML = s.anotacoes || '<span class="italic text-[#94a3b8]">Nenhuma anotação registrada.</span>';

  ensureSessaoQuestLinksBlock();

  const renderBadges = (arr, tipo) => {
    if (!arr || !arr.length) return '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    if (typeof renderLinkBadge === 'function') {
      return arr.map(nome => renderLinkBadge(tipo, nome, 'text-[10px]')).join('');
    }
    return arr.map(nome => `<span class="bg-white/10 px-2 py-1 rounded-md text-[10px] text-white border border-white/20 whitespace-nowrap">${nome}</span>`).join('');
  };

  if (s.conexoes) {
    document.getElementById('vs-links-personagens').innerHTML = renderBadges(s.conexoes.personagens, 'personagem');
    document.getElementById('vs-links-locais').innerHTML = renderBadges(s.conexoes.locais, 'local');
    document.getElementById('vs-links-faccoes').innerHTML = renderBadges(s.conexoes.faccoes, 'faccao');
    document.getElementById('vs-links-lendas').innerHTML = renderBadges(s.conexoes.lendas, 'lenda');

    const qEl = document.getElementById('vs-links-quests');
    if (qEl) qEl.innerHTML = renderBadges(s.conexoes.quests, 'quest');
  } else {
    document.getElementById('vs-links-personagens').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vs-links-locais').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vs-links-faccoes').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
    document.getElementById('vs-links-lendas').innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';

    const qEl = document.getElementById('vs-links-quests');
    if (qEl) qEl.innerHTML = '<span class="text-[10px] text-[#94a3b8] italic">Nenhum(a).</span>';
  }

  document.getElementById('modal-view-sessao').classList.remove('hidden');
  document.getElementById('modal-view-sessao').classList.add('flex');
}
function editarSessao(arIndex, sIndex = -1) {
  const isNovo = sIndex === -1;
  const ar = campanhaAtual.arcos[arIndex];
  if (!ar) return;

  const s = isNovo
    ? { nome: '', data: new Date().toISOString().split('T')[0], dias: '', anotacoes: '', conexoes: { personagens: [], locais: [], faccoes: [], lendas: [], quests: [] } }
    : JSON.parse(JSON.stringify(ar.sessoes[sIndex]));

  if (!s.conexoes) s.conexoes = { personagens: [], locais: [], faccoes: [], lendas: [], quests: [] };
  if (!s.conexoes.quests) s.conexoes.quests = [];

  // Lista todos os arcos para o select
  const arcosOptions = (campanhaAtual.arcos || []).map((a, i) =>
    `<option value="${i}" ${i === arIndex ? 'selected' : ''}>${(typeof escapeHtml === 'function' ? escapeHtml(a.nome) : a.nome)}</option>`
  ).join('');

  // Lista todas as quests da campanha para vincular como conexão
  const todasQuests = (campanhaAtual.arcos || []).flatMap(a =>
    (a.quests || []).map(q => ({ nome: q.nome }))
  );

  const html = `
    <div class="space-y-4">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="md:col-span-1">
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Nome da Sessão</label>
          <input type="text" id="s-nome" value="${s.nome || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Data</label>
          <input type="date" id="s-data" value="${s.data || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Dias (ex: 1, 2-3)</label>
          <input type="text" id="s-dias" value="${s.dias || ''}" placeholder="1, 2-3" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
        </div>
        <div>
          <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Arco Pertence</label>
          <select id="s-arco" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
            ${arcosOptions}
          </select>
        </div>
      </div>

      <div class="flex flex-col">
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">Anotações da Sessão</label>
        <div class="flex gap-1 bg-black/50 p-1.5 rounded-t-lg border border-white/10 border-b-0">
          <button type="button" onclick="document.execCommand('bold', false, null)" class="px-3 py-1 text-white hover:bg-white/10 rounded font-bold transition">B</button>
          <button type="button" onclick="document.execCommand('italic', false, null)" class="px-3 py-1 text-white hover:bg-white/10 rounded italic transition">I</button>
          <button type="button" onclick="document.execCommand('underline', false, null)" class="px-3 py-1 text-white hover:bg-white/10 rounded underline transition">U</button>
          <div class="w-px bg-white/20 mx-1"></div>
          <button type="button" onclick="document.execCommand('insertUnorderedList', false, null)" class="px-3 py-1 text-white hover:bg-white/10 rounded transition">• Lista</button>
          <button type="button" onclick="document.execCommand('removeFormat', false, null)" class="px-3 py-1 text-white hover:bg-white/10 rounded transition text-xs">Limpar Formato</button>
        </div>
        <div id="s-anotacoes" contenteditable="true" class="w-full bg-black/30 border border-white/10 rounded-b-lg px-4 py-3 text-white min-h-[160px] focus:outline-none focus:border-blue-500 overflow-y-auto prose prose-invert max-w-none text-sm leading-relaxed">${s.anotacoes || ''}</div>
      </div>

      <div class="border-t border-white/10 pt-4 mt-2">
        <h3 class="text-sm font-serif text-blue-400 mb-3">Conexões</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${renderBadgeSelect('s-conn-personagens', 'Personagens', mundoAtual.personagens, s.conexoes.personagens)}
          ${renderBadgeSelect('s-conn-locais', 'Locais de Interesse', mundoAtual.locais, s.conexoes.locais)}
          ${renderBadgeSelect('s-conn-faccoes', 'Facções', mundoAtual.faccoes, s.conexoes.faccoes)}
          ${renderBadgeSelect('s-conn-lendas', 'Lendas', mundoAtual.lendas, s.conexoes.lendas)}
          ${renderBadgeSelect('s-conn-quests', 'Quests', todasQuests, s.conexoes.quests)}
        </div>
      </div>
    </div>`;

  abrirModal(isNovo ? 'Nova Sessão' : 'Editar Sessão', html, () => {
    const novoArcoIndex = parseInt(document.getElementById('s-arco').value, 10);
    const destino = campanhaAtual.arcos[novoArcoIndex];
    if (!destino) return toast('Arco de destino não encontrado.', 'error');

    const novaSessao = {
      nome: document.getElementById('s-nome').value,
      data: document.getElementById('s-data').value,
      dias: document.getElementById('s-dias').value.trim(),
      anotacoes: document.getElementById('s-anotacoes').innerHTML,
      conexoes: {
        personagens: getSelectedValues('s-conn-personagens'),
        locais: getSelectedValues('s-conn-locais'),
        faccoes: getSelectedValues('s-conn-faccoes'),
        lendas: getSelectedValues('s-conn-lendas'),
        quests: getSelectedValues('s-conn-quests')
      }
    };

    let targetIndex = sIndex;

    if (novoArcoIndex === arIndex) {
      if (!ar.sessoes) ar.sessoes = [];
      if (isNovo) {
        ar.sessoes.push(novaSessao);
        targetIndex = ar.sessoes.length - 1;
      } else {
        ar.sessoes[sIndex] = novaSessao;
      }
    } else {
      if (!isNovo) ar.sessoes.splice(sIndex, 1);
      if (!destino.sessoes) destino.sessoes = [];
      destino.sessoes.push(novaSessao);
      targetIndex = destino.sessoes.length - 1;
      toast(`Sessão movida para o arco "${destino.nome}".`, 'success');
    }

    salvarMundo();
    fecharModal();

    if (window._sessaoEditandoDoModal) {
      window._sessaoEditandoDoModal = false;
      abrirVisualSessao(novoArcoIndex, targetIndex, true);
    } else {
      renderizarAbaMundo();
    }
  });
}

function mudarParaEdicaoSessao() {
  window._sessaoEditandoDoModal = true;
  if (window._modalNavStack) window._modalNavStack = [];
  fecharVisualSessao(true);
  editarSessao(arcoIndexAtual, sessaoIndexAtual);
}

function fecharVisualSessao(skipBack = false) {
  const el = document.getElementById('modal-view-sessao');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (!skipBack && typeof tentarVoltarModalAnterior === 'function') tentarVoltarModalAnterior();
}

function removerSessao(arIndex, sIndex) {
  if (!confirm('Excluir esta sessão?')) return;
  campanhaAtual.arcos[arIndex].sessoes.splice(sIndex, 1);
  salvarMundo(); renderizarAbaMundo();
}

function renderBadgeSelect(id, label, items, selected) {
  const allItems = (items || []).map(i => i.nome || i);
  const safeSelected = selected || [];

  const badgesHtml = safeSelected.map(val => `
    <span class="inline-flex items-center gap-1.5 bg-[#1a1816] border border-white/20 text-white text-[11px] px-2.5 py-1 rounded-md">
      ${val} 
      <button onclick="removeBadgeSelect('${id}', '${String(val).replace(/'/g, "\\'")}', this)" class="text-red-400 hover:text-red-300 transition text-[10px]">X</button>
    </span>
  `).join('');

  return `
    <div class="bg-black/20 border border-white/5 p-3 rounded-xl flex flex-col gap-2">
      <label class="block text-[10px] uppercase text-[#94a3b8] tracking-widest font-bold mb-1">${label}</label>
      <div id="badges-${id}" class="flex flex-wrap gap-1.5 min-h-[28px]">
        ${badgesHtml || '<span class="text-[10px] text-[#94a3b8] italic py-1">Nenhum selecionado.</span>'}
      </div>
      <select onchange="addBadgeSelect('${id}', this)" data-items='${JSON.stringify(allItems)}' class="w-full bg-black/40 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 cursor-pointer mt-1">
        <option value="" disabled selected>+ Adicionar ${label}...</option>
        ${allItems.filter(x => !safeSelected.includes(x)).map(x => `<option value="${x}">${x}</option>`).join('')}
      </select>
      <input type="hidden" id="${id}" value='${JSON.stringify(safeSelected).replace(/'/g, "&apos;")}'>
    </div>
  `;
}

window.addBadgeSelect = function (id, selectEl) {
  const val = selectEl.value;
  if (!val) return;
  const input = document.getElementById(id);
  let arr = JSON.parse(input.value || "[]");
  if (!arr.includes(val)) {
    arr.push(val);
    input.value = JSON.stringify(arr).replace(/'/g, "&apos;");
    updateBadgesUI(id);
  }
  selectEl.value = "";
};

window.removeBadgeSelect = function (id, val, btnEl) {
  const input = document.getElementById(id);
  let arr = JSON.parse(input.value || "[]");
  arr = arr.filter(x => x !== val);
  input.value = JSON.stringify(arr).replace(/'/g, "&apos;");
  updateBadgesUI(id);
};

window.updateBadgesUI = function (id) {
  const input = document.getElementById(id);
  const container = document.getElementById(`badges-${id}`);
  const select = document.querySelector(`select[onchange="addBadgeSelect('${id}', this)"]`);
  const arr = JSON.parse(input.value || "[]");

  container.innerHTML = arr.map(val => `
    <span class="inline-flex items-center gap-1.5 bg-[#1a1816] border border-white/20 text-white text-[11px] px-2.5 py-1 rounded-md">
      ${val} 
      <button onclick="removeBadgeSelect('${id}', '${val.replace(/'/g, "\\'")}', this)" class="text-red-400 hover:text-red-300 transition text-[10px]">X</button>
    </span>
  `).join('') || '<span class="text-[10px] text-[#94a3b8] italic py-1">Nenhum selecionado.</span>';

  const allItems = select.dataset.items ? JSON.parse(select.dataset.items) : [];
  select.innerHTML = `<option value="" disabled selected>+ Adicionar...</option>` + allItems.filter(x => !arr.includes(x)).map(x => `<option value="${x}">${x}</option>`).join('');
};

function getSelectedValues(containerId) {
  const input = document.getElementById(containerId);
  if (!input || !input.value) return [];
  try { return JSON.parse(input.value); } catch (e) { return []; }
}

function calcularDiasEmJogo() {
  const arcos = campanhaAtual.arcos || [];
  const diasSet = new Set();
  let maiorDia = 0;

  arcos.forEach(ar => {
    (ar.sessoes || []).forEach(s => {
      const texto = String(s.dias || '').trim();
      if (!texto) return;

      texto.split(/[,;]+/).forEach(parte => {
        parte = parte.trim();
        if (!parte) return;

        const rangeMatch = parte.match(/^(\d+)\s*(?:-|–|a|até)\s*(\d+)$/i);
        if (rangeMatch) {
          const min = parseInt(rangeMatch[1], 10);
          const max = parseInt(rangeMatch[2], 10);
          if (!isNaN(min) && !isNaN(max) && max >= min) {
            const limite = Math.min(max, min + 3650);
            for (let d = min; d <= limite; d++) diasSet.add(d);
            if (max > maiorDia) maiorDia = max;
          }
        } else {
          const single = parseInt(parte, 10);
          if (!isNaN(single)) {
            diasSet.add(single);
            if (single > maiorDia) maiorDia = single;
          }
        }
      });
    });
  });

  return { totalDias: diasSet.size, maiorDia };
}

function getHTMLRelatorios() {
  const abasRelatorio = `
    <div class="flex gap-2 mb-6 bg-black/20 p-1.5 rounded-lg w-max border border-white/5">
      <button class="${abaRelatorioAtual === 'proxima' ? 'bg-white/10 text-white shadow-sm' : 'text-[#94a3b8] hover:text-white'} px-6 py-2 rounded-md text-sm font-medium transition" onclick="abaRelatorioAtual = 'proxima'; renderizarAbaMundo();">Próxima Sessão</button>
      <button class="${abaRelatorioAtual === 'favoritos' ? 'bg-white/10 text-white shadow-sm' : 'text-[#94a3b8] hover:text-white'} px-6 py-2 rounded-md text-sm font-medium transition" onclick="abaRelatorioAtual = 'favoritos'; renderizarAbaMundo();">Favoritos</button>
    </div>
  `;

  if (abaRelatorioAtual === 'proxima') {
    let proxiQuests = [];
    (campanhaAtual.arcos || []).forEach((ar, arIndex) => {
      (ar.quests || []).forEach((q, qIndex) => {
        if (q.dataPrevista && q.status !== 'completo') {
          proxiQuests.push({ ...q, arIndex, qIndex, arcoNome: ar.nome });
        }
      });
    });
    proxiQuests.sort((a, b) => new Date(a.dataPrevista) - new Date(b.dataPrevista));

    return abasRelatorio + `
      <div class="space-y-4">
        <h3 class="text-lg font-serif text-white mb-4">Quests Programadas</h3>
        ${proxiQuests.map(q => `
          <div class="glass p-5 border-l-4 border-l-blue-500 hover:bg-white/5 transition cursor-pointer flex justify-between items-center" onclick="abrirVisualQuest(${q.arIndex}, ${q.qIndex})">
            <div>
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <h4 class="text-lg font-serif text-white">${q.nome}</h4>
                ${campanhaAtual.temNivel && q.nivel ? `<span class="text-[9px] bg-purple-900/40 text-purple-400 px-1.5 py-0.5 rounded border border-purple-800 uppercase font-bold">Nível ${q.nivel}</span>` : ''}
                <span class="text-[10px] text-[#94a3b8] bg-white/5 px-2 py-0.5 rounded border border-white/10 uppercase">${q.arcoNome}</span>
              </div>
              <p class="text-sm text-[#94a3b8] line-clamp-1">${q.objetivoGeral || 'Sem detalhes.'}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="text-xs text-blue-400 font-bold uppercase tracking-widest">Data Prevista</p>
              <p class="text-lg text-white font-serif">${q.dataPrevista.split('-').reverse().join('/')}</p>
            </div>
          </div>
        `).join('') || '<p class="text-[#94a3b8] italic text-center py-8">Nenhuma quest programada com data.</p>'}
      </div>
    `;
  }

  const diasInfo = calcularDiasEmJogo();

  return abasRelatorio + `
    <div class="mb-6">
      <div class="glass p-4 inline-flex flex-col border-l-4 border-l-blue-500 rounded-xl">
        <span class="text-[10px] text-[#94a3b8] uppercase tracking-widest font-bold">Dias em Jogo</span>
        <span class="text-2xl font-serif text-white mt-1">
          ${diasInfo.totalDias}
          <span class="text-xs text-[#94a3b8] font-sans font-normal">
            ${diasInfo.maiorDia > diasInfo.totalDias ? `(até o dia ${diasInfo.maiorDia})` : 'dia(s)'}
          </span>
        </span>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="glass p-5 flex flex-col h-[350px] overflow-hidden">
        <h3 class="text-sm font-serif text-blue-400 mb-4 uppercase tracking-widest text-center">Personagens em Sessões</h3>
        <div class="flex-1 relative w-full min-h-0"><canvas id="chart-personagens"></canvas></div>
      </div>
      <div class="glass p-5 flex flex-col h-[350px] overflow-hidden">
        <h3 class="text-sm font-serif text-emerald-400 mb-4 uppercase tracking-widest text-center">Locais Mais Visitados</h3>
        <div class="flex-1 relative w-full min-h-0"><canvas id="chart-locais"></canvas></div>
      </div>
      <div class="glass p-5 flex flex-col h-[350px] overflow-hidden">
        <h3 class="text-sm font-serif text-amber-400 mb-4 uppercase tracking-widest text-center">Lendas Mais Presentes</h3>
        <div class="flex-1 relative w-full min-h-0"><canvas id="chart-lendas"></canvas></div>
      </div>
      <div class="glass p-5 flex flex-col h-[350px] overflow-hidden">
        <h3 class="text-sm font-serif text-purple-400 mb-4 uppercase tracking-widest text-center">Facções em Destaque</h3>
        <div class="flex-1 relative w-full min-h-0"><canvas id="chart-faccoes"></canvas></div>
      </div>
    </div>
  `;
}

function renderCharts() {
  if (typeof Chart === 'undefined') return console.error('Chart.js não carregado.');
  const arcos = campanhaAtual.arcos || [];
  const stats = { personagens: {}, locais: {}, lendas: {}, faccoes: {} };

  arcos.forEach(ar => {
    (ar.sessoes || []).forEach(s => {
      if (s.conexoes) {
        (s.conexoes.personagens || []).forEach(p => stats.personagens[p] = (stats.personagens[p] || 0) + 1);
        (s.conexoes.locais || []).forEach(l => stats.locais[l] = (stats.locais[l] || 0) + 1);
        (s.conexoes.lendas || []).forEach(l => stats.lendas[l] = (stats.lendas[l] || 0) + 1);
        (s.conexoes.faccoes || []).forEach(f => stats.faccoes[f] = (stats.faccoes[f] || 0) + 1);
      }
    });
  });

  const topData = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const createPieChart = (canvasId, dataArray, bgColors) => {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    if (window.charts && window.charts[canvasId]) window.charts[canvasId].destroy();
    const hasData = dataArray.length > 0;
    window.charts = window.charts || {};
    window.charts[canvasId] = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: hasData ? dataArray.map(x => x[0]) : ['Sem dados nas sessões'],
        datasets: [{
          data: hasData ? dataArray.map(x => x[1]) : [1],
          backgroundColor: hasData ? bgColors : ['#2a2a2e'],
          borderColor: '#12100E',
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { color: hasData ? '#cbd5e1' : '#666', font: { size: 11 }, boxWidth: 12 }
          }
        }
      }
    });
  };

  const colors1 = ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'];
  const colors2 = ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0', '#d1fae5'];
  const colors3 = ['#f59e0b', '#fbbf24', '#fcd34d', '#fde68a', '#fef3c7'];
  const colors4 = ['#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe', '#ede9fe'];

  createPieChart('chart-personagens', topData(stats.personagens), colors1);
  createPieChart('chart-locais', topData(stats.locais), colors2);
  createPieChart('chart-lendas', topData(stats.lendas), colors3);
  createPieChart('chart-faccoes', topData(stats.faccoes), colors4);
}

function addListaGenerica(arrayName, inputId) {
  const val = document.getElementById(inputId).value.trim();
  if (!val) return;
  charEditando[arrayName].push(val);
  document.getElementById(inputId).value = '';
  renderListaGenerica(arrayName, 'lista-' + arrayName.replace(/_/g, '-'));
}

function renderListaGenerica(arrayName, containerId) {
  const div = document.getElementById(containerId);
  if (!div) return;
  div.innerHTML = charEditando[arrayName].map((item, i) => `<div class="flex justify-between items-center bg-black/30 px-3 py-2 rounded-lg border border-white/5 text-sm text-white"><span>${item}</span><button onclick="charEditando['${arrayName}'].splice(${i}, 1); renderListaGenerica('${arrayName}', '${containerId}')" class="text-red-400 font-bold ml-2">X</button></div>`).join('') || '<span class="text-xs text-[#94a3b8] italic">Nenhum registro.</span>';
}

function abrirVisualPersonagemCampanha(index, fromStack = false) {
  if (!fromStack) window._modalNavStack = [];
  const p = mundoAtual.personagens[index];
  if (!p) return;
  charIndexAtual = index;

  const isJog = (p.is_jogador == 1 || p.is_jogador === true || p.is_jogador === '1');

  const renderBadges = (arr) => (arr || []).length
    ? arr.map(t => `<span class="bg-white/10 px-2.5 py-1 rounded-md text-xs text-white border border-white/20">${t}</span>`).join('')
    : '<span class="text-xs text-[#94a3b8] italic">Nenhum.</span>';

  const modal = document.getElementById('modal-view-personagem');

  modal.innerHTML = `
    <div class="w-full max-w-5xl h-[88vh] max-h-[800px] bg-[#12100E] border border-white/10 rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden relative" onclick="event.stopPropagation()">
      
      <!-- BOTÃO FECHAR (TOPO DIREITO) -->
      <button onclick="fecharVisualPersonagem()" class="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center transition" title="Fechar">✕</button>

      <!-- LADO ESQUERDO: FOTO PREENCHENDO TUDO -->
      <div class="md:w-80 lg:w-96 shrink-0 bg-black relative overflow-hidden border-b md:border-b-0 md:border-r border-white/10 h-64 md:h-full">
        ${p.imagem
      ? `<img src="${p.imagem}" class="w-full h-full object-cover">`
      : `<div class="w-full h-full flex flex-col items-center justify-center text-[#94a3b8] gap-2">
               <span class="text-4xl opacity-40">👤</span>
               <span class="text-xs uppercase tracking-widest">Sem Foto</span>
             </div>`
    }
      </div>

      <!-- LADO DIREITO: CABEÇALHO + CARD DE DETALHES COM ROLAGEM -->
      <div class="flex-1 flex flex-col min-h-0 bg-[#12100E]">
        
        <div class="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
          
          <!-- Cabeçalho com Nome e Função -->
          <div class="pr-10 border-b border-white/10 pb-4">
            <div class="flex items-center gap-3 flex-wrap mb-1">
              <h2 id="vp-nome" class="font-serif text-3xl md:text-4xl text-white leading-tight">${p.nome}</h2>
              ${isJog ? `<span class="text-[10px] bg-emerald-600 text-white px-2.5 py-0.5 rounded font-bold uppercase tracking-wider shadow-lg shadow-emerald-900/50">Jogador</span>` : ''}
            </div>
            <p id="vp-funcao" class="text-xs text-amber-400 font-bold uppercase tracking-widest">
              ${p.funcao ? `Função: ${p.funcao}` : 'Sem função definida'}
            </p>
          </div>

          <!-- Principal -->
          <div>
            <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest border-b border-white/10 pb-2 mb-4">Principal</h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-3.5">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Gênero</span>
                <span id="vp-genero" class="text-sm text-white">${p.genero || 'Não informado'}</span>
              </div>
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-3.5">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Raça</span>
                <span id="vp-raca" class="text-sm text-white">${p.raca || 'Não informada'}</span>
              </div>
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-3.5">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Idade</span>
                <span id="vp-idade" class="text-sm text-white">${p.idade ? `${p.idade} anos` : 'Desconhecida'}</span>
              </div>
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-3.5 sm:col-span-3">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Defeito</span>
                <span id="vp-defeito" class="text-sm text-white">${p.defeito || 'Nenhum'}</span>
              </div>
            </div>

            <div class="bg-white/[0.03] border border-white/5 rounded-xl p-4 mb-3">
              <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Objetivo</span>
              <p id="vp-objetivo" class="text-sm text-white">${p.objetivo || p.desejo || 'Nenhum objetivo.'}</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Segredo</span>
                <p id="vp-segredo" class="text-sm text-white italic">${p.segredo || 'Nenhum segredo conhecido.'}</p>
              </div>
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Gostos</span>
                <p id="vp-gostos" class="text-sm text-emerald-300">${p.gostos || 'Não informado.'}</p>
              </div>
              <div class="bg-white/[0.03] border border-white/5 rounded-xl p-4">
                <span class="block text-[10px] text-[#94a3b8] uppercase tracking-widest mb-1">Desgostos</span>
                <p id="vp-desgostos" class="text-sm text-amber-300">${p.desgostos || 'Não informado.'}</p>
              </div>
            </div>
          </div>

          <!-- Família & Origem -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest border-b border-white/10 pb-1.5">Família</h3>
              <p class="text-xs text-[#cbd5e1]"><strong class="text-[#94a3b8]">PAÍS:</strong> <span id="vp-pais">${p.pais || 'Não informado.'}</span></p>
              <p class="text-xs text-[#cbd5e1]"><strong class="text-[#94a3b8]">MEMBROS:</strong> <span id="vp-familia">${p.membros_familia || 'Não informado.'}</span></p>
            </div>
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4 space-y-2">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest border-b border-white/10 pb-1.5">Origem</h3>
              <p class="text-xs text-[#cbd5e1]"><strong class="text-[#94a3b8]">ESTILO DE VIDA:</strong> <span id="vp-estilo">${p.estilo_vida || 'Não informado.'}</span></p>
              <p class="text-xs text-[#cbd5e1]"><strong class="text-[#94a3b8]">MEMÓRIAS DE INFÂNCIA:</strong> <span id="vp-memorias">${p.memorias_infancia || 'Nenhuma memória registrada.'}</span></p>
            </div>
          </div>

          <!-- Traços -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2.5">Traços Positivos</h3>
              <div id="vp-tracos-pos" class="flex flex-wrap gap-1.5">${renderBadges(p.tracos_positivos)}</div>
            </div>
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2.5">Traços Negativos</h3>
              <div id="vp-tracos-neg" class="flex flex-wrap gap-1.5">${renderBadges(p.tracos_negativos)}</div>
            </div>
          </div>

          <!-- Eventos Marcantes -->
          <div>
            <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2.5">Eventos Marcantes</h3>
            <div id="vp-eventos-marcantes" class="space-y-2">
              ${(p.eventos_marcantes || []).length
      ? p.eventos_marcantes.map(ev => `<div class="bg-white/[0.03] p-2.5 rounded-lg border border-white/5 text-sm text-[#cbd5e1]">${ev}</div>`).join('')
      : '<span class="text-xs text-[#94a3b8] italic">Nenhum evento registrado.</span>'
    }
            </div>
          </div>

          <!-- História e Notas -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">História</h3>
              <p id="vp-historia" class="text-sm text-[#cbd5e1] whitespace-pre-wrap leading-relaxed">${p.historia || 'Nenhuma história registrada.'}</p>
            </div>
            <div class="bg-white/[0.02] border border-white/5 rounded-xl p-4">
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">História / Notas</h3>
              <p id="vp-notas" class="text-sm text-[#cbd5e1] whitespace-pre-wrap italic leading-relaxed">${p.notas || 'Nenhuma nota.'}</p>
            </div>
          </div>

          <!-- Relações, Projetos e Dívidas -->
          <div class="space-y-4">
            <div>
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">Relações</h3>
              <div id="vp-lista-relacoes" class="space-y-1.5">
              ${(p.relacoes || []).length
                ? p.relacoes.map(r => `<div class="bg-black/30 p-2.5 rounded-lg border border-white/5 text-sm text-white flex justify-between items-center gap-2"><button type="button" data-nome="${escapeHtml(r.alvo)}" onclick="abrirConexaoPorNome('personagem', this.dataset.nome)" class="font-medium text-blue-400 hover:text-blue-300 cursor-pointer text-left">${escapeHtml(r.alvo)}</button><span class="text-[#94a3b8] text-xs">${escapeHtml(r.tipo)}</span></div>`).join('')
                : '<span class="text-xs text-[#94a3b8] italic">Nenhuma relação.</span>'
              }
              </div>
            </div>

            <div>
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">Projetos</h3>
              <div id="vp-lista-projetos" class="space-y-2">
                ${(p.projetos || []).length
      ? p.projetos.map(proj => `<div class="bg-black/30 p-3 rounded-lg border border-white/5 text-sm text-white"><div class="flex justify-between mb-1"><span class="font-medium">${proj.nome}</span><span class="text-xs text-blue-400 font-bold">${proj.progresso}%</span></div><p class="text-xs text-[#94a3b8]">${proj.detalhes || ''}</p></div>`).join('')
      : '<span class="text-xs text-[#94a3b8] italic">Nenhum projeto.</span>'
    }
              </div>
            </div>

            <div>
              <h3 class="text-xs font-bold text-blue-400 uppercase tracking-widest mb-2">Dívidas</h3>
              <div id="vp-lista-dividas" class="flex flex-wrap gap-2">
                ${(p.dividas || []).length
      ? p.dividas.map(d => `<span class="bg-red-900/30 text-red-200 border border-red-900/50 px-3 py-1 rounded-full text-xs">${d}</span>`).join('')
      : '<span class="text-xs text-[#94a3b8] italic">Nenhuma dívida.</span>'
    }
              </div>
            </div>
          </div>

        </div>

        <!-- RODAPÉ DE AÇÕES -->
        <div class="p-4 md:px-8 border-t border-white/10 bg-black/40 flex justify-between items-center gap-3 shrink-0">
          <button id="btn-excluir-npc" onclick="excluirPersonagemCampanha(${index})" class="bg-red-600 hover:bg-red-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition shadow-lg shadow-red-900/30">
            Excluir NPC
          </button>
          <div class="flex gap-2">
            <button onclick="fecharVisualPersonagem()" class="bg-white/5 hover:bg-white/10 text-white border border-white/10 text-sm font-medium px-4 py-2 rounded-lg transition">
              Fechar
            </button>
            <button onclick="mudarParaEdicao()" class="bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
              Editar
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function editarPersonagemCampanha(index = -1, dadosGerados = null) {
  const isNovo = index === -1;
  if (isNovo) {
    charEditando = dadosGerados ? dadosGerados : { nome: '', funcao: '', genero: '', raca: '', idade: '', objetivo: '', defeito: '', pais: '', membros_familia: '', memorias_infancia: '', estilo_vida: '', gostos: '', desgostos: '', segredo: '', historia: '', notas: '', imagem: '', relacoes: [], projetos: [], dividas: [], eventos_marcantes: [], tracos_positivos: [], tracos_negativos: [], is_jogador: false };
  } else {
    charEditando = JSON.parse(JSON.stringify(mundoAtual.personagens[index]));
    ['relacoes', 'projetos', 'dividas', 'eventos_marcantes', 'tracos_positivos', 'tracos_negativos'].forEach(k => { if (!charEditando[k]) charEditando[k] = []; });
    if (!charEditando.objetivo && charEditando.desejo) charEditando.objetivo = charEditando.desejo;
    if (charEditando.is_jogador === undefined) charEditando.is_jogador = false;
  }

  const input = (id, label, val, type = 'text') => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><input type="${type}" id="${id}" value="${val || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"></div>`;
  const textarea = (id, label, val) => `<div><label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${label}</label><textarea id="${id}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 h-20 resize-none">${val || ''}</textarea></div>`;

  const html = `
    <div class="flex items-center gap-4 mb-6 bg-black/20 p-4 rounded-lg border border-white/5">
      <div class="w-20 h-20 rounded-lg bg-black/50 overflow-hidden shrink-0 border border-white/10 flex items-center justify-center">
        ${charEditando.imagem ? `<img id="p-img-preview" src="${charEditando.imagem}" class="w-full h-full object-cover">` : `<span id="p-img-preview" class="text-[10px] text-[#94a3b8]">Sem Foto</span>`}
      </div>
      <div class="flex-1 space-y-2">
        <div><label class="block text-[10px] text-[#94a3b8] mb-1 uppercase tracking-widest">Upload de Foto</label><input type="file" id="p-img-file" accept="image/*" onchange="uploadImgTempCampanha(this)" class="text-xs text-white block w-full file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"></div>
        <div><input type="text" id="p-img-url" value="${charEditando.imagem || ''}" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-1 text-xs text-white focus:outline-none focus:border-blue-500" placeholder="Ou cole uma URL..."></div>
      </div>
    </div>

    <h3 class="text-sm font-serif text-blue-400 mb-3 border-b border-white/10 pb-1 mt-6">Principal</h3>
    <div class="grid grid-cols-2 gap-4">
      ${input('p-nome', 'Nome', charEditando.nome)}
      ${input('p-funcao', 'Função', charEditando.funcao)}
      
      <div class="col-span-2 bg-black/20 p-3 rounded-lg border border-white/5">
        <label class="block text-xs text-emerald-400 mb-1 uppercase tracking-widest font-bold">Tipo de Personagem</label>
        <select id="p-is-jogador" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500">
          <option value="0" ${!charEditando.is_jogador ? 'selected' : ''}>NPC (Controlado pelo Mestre)</option>
          <option value="1" ${charEditando.is_jogador ? 'selected' : ''}>Jogador (Personagem de Jogador)</option>
        </select>
      </div>

      ${input('p-genero', 'Gênero', charEditando.genero)}
      ${input('p-raca', 'Raça', charEditando.raca)}
      ${input('p-idade', 'Idade', charEditando.idade, 'number')}
      ${input('p-defeito', 'Defeito', charEditando.defeito)}
      ${input('p-gostos', 'Gostos', charEditando.gostos)}
      ${input('p-desgostos', 'Desgostos', charEditando.desgostos)}
      ${input('p-segredo', 'Segredo', charEditando.segredo)}
      <div class="col-span-2">${textarea('p-objetivo', 'Objetivo', charEditando.objetivo)}</div>
    </div>

    <h3 class="text-sm font-serif text-blue-400 mb-3 border-b border-white/10 pb-1 mt-6">Família & Origem</h3>
    <div class="grid grid-cols-2 gap-4">
      ${input('p-pais', 'Pais', charEditando.pais)}
      ${input('p-familia', 'Membros da Família', charEditando.membros_familia)}
      ${input('p-estilo', 'Estilo de Vida', charEditando.estilo_vida)}
      <div class="col-span-2">${textarea('p-memorias', 'Memórias de Infância', charEditando.memorias_infancia)}</div>
    </div>

    <h3 class="text-sm font-serif text-blue-400 mb-3 border-b border-white/10 pb-1 mt-6">Personalidade</h3>
    <div class="grid grid-cols-2 gap-4">
      ${textarea('p-tracos-pos', 'Traços Positivos (1 por linha)', charEditando.tracos_positivos.join('\n'))}
      ${textarea('p-tracos-neg', 'Traços Negativos (1 por linha)', charEditando.tracos_negativos.join('\n'))}
    </div>

    <h3 class="text-sm font-serif text-blue-400 mb-3 border-b border-white/10 pb-1 mt-6">História e Notas</h3>
    <div class="grid grid-cols-1 gap-4">
      ${textarea('p-historia', 'História', charEditando.historia)}
      ${textarea('p-notas', 'Notas do Mestre', charEditando.notas)}
    </div>

    <div class="mt-6 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Eventos Marcantes</h3>
      <div id="lista-eventos-marcantes" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="evento-desc" placeholder="Descrição do evento" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <button onclick="addListaGenerica('eventos_marcantes', 'evento-desc')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
      </div>
    </div>

    <div class="mt-6 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Relações</h3>
      <div id="lista-relacoes" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="rel-alvo" placeholder="Personagem" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <input type="text" id="rel-tipo" placeholder="Tipo (amor, rival...)" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <button onclick="addRelacao()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
      </div>
    </div>

    <div class="mt-6 border-t border-white/10 pt-4">
      <h3 class="text-sm font-serif text-white mb-3">Projetos</h3>
      <div id="lista-projetos" class="mb-3 space-y-2"></div>
      <div class="space-y-2">
        <input type="text" id="proj-nome" placeholder="Nome do projeto" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <input type="text" id="proj-desc" placeholder="Detalhes" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <div class="flex gap-2">
          <input type="number" id="proj-prog" min="0" max="100" placeholder="Progresso %" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
          <button onclick="addProjeto()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
        </div>
      </div>
    </div>

    <div class="mt-6 border-t border-white/10 pt-4 mb-2">
      <h3 class="text-sm font-serif text-white mb-3">Dívidas</h3>
      <div id="lista-dividas" class="mb-3 space-y-2"></div>
      <div class="flex gap-2">
        <input type="text" id="div-desc" placeholder="Descrição da dívida" class="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-sm text-white">
        <button onclick="addDivida()" class="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 rounded-lg">+</button>
      </div>
    </div>`;

  abrirModal(isNovo ? 'Novo Personagem' : 'Editar Personagem', html, () => {
    charEditando.nome = document.getElementById('p-nome').value;
    charEditando.funcao = document.getElementById('p-funcao').value;
    charEditando.is_jogador = document.getElementById('p-is-jogador').value === '1';
    charEditando.genero = document.getElementById('p-genero').value;
    charEditando.raca = document.getElementById('p-raca').value;
    charEditando.idade = document.getElementById('p-idade').value;
    charEditando.objetivo = document.getElementById('p-objetivo').value;
    charEditando.defeito = document.getElementById('p-defeito').value;
    charEditando.pais = document.getElementById('p-pais').value;
    charEditando.membros_familia = document.getElementById('p-familia').value;
    charEditando.memorias_infancia = document.getElementById('p-memorias').value;
    charEditando.estilo_vida = document.getElementById('p-estilo').value;
    charEditando.gostos = document.getElementById('p-gostos').value;
    charEditando.desgostos = document.getElementById('p-desgostos').value;
    charEditando.segredo = document.getElementById('p-segredo').value;
    charEditando.historia = document.getElementById('p-historia').value;
    charEditando.notas = document.getElementById('p-notas').value;
    charEditando.imagem = document.getElementById('p-img-url').value;

    charEditando.tracos_positivos = document.getElementById('p-tracos-pos').value.split('\n').filter(t => t.trim() !== '');
    charEditando.tracos_negativos = document.getElementById('p-tracos-neg').value.split('\n').filter(t => t.trim() !== '');

    if (!mundoAtual.personagens) mundoAtual.personagens = [];

    // 1) Persiste os stubs criados durante a edição (se ainda não existirem no mundo)
    if (charEditando._novosPersonagens && charEditando._novosPersonagens.length) {
      charEditando._novosPersonagens.forEach(novo => {
        const jaExiste = mundoAtual.personagens.some(
          p => (p.nome || '').trim().toLowerCase() === (novo.nome || '').trim().toLowerCase()
        );
        if (!jaExiste) mundoAtual.personagens.push(novo);
      });
    }
    delete charEditando._novosPersonagens;

    // 2) Salva o personagem principal (novo ou editado)
    if (isNovo) mundoAtual.personagens.push(charEditando);
    else mundoAtual.personagens[index] = charEditando;

    salvarMundo(); fecharModal(); renderizarAbaMundo();
  });

  setTimeout(() => {
    renderListasPersonagemCampanha();
    renderListaGenerica('eventos_marcantes', 'lista-eventos-marcantes');
  }, 30);
}

let tabelasGeradorCache = {};

function salvarPreferenciaGerador(campoId, valorSelecionado) {
  const prefs = JSON.parse(localStorage.getItem('gerador_npc_prefs')) || {};
  prefs[campoId] = valorSelecionado;
  localStorage.setItem('gerador_npc_prefs', JSON.stringify(prefs));
}

async function abrirGeradorNPC() {
  tabelasGeradorCache = {};

  try {
    const res = await fetch('/admin/worlds/tabelas');
    if (!res.ok) throw new Error('Falha ao buscar tabelas no servidor');

    const data = await res.json();

    if (data.tabelas && data.tabelas.length > 0) {
      data.tabelas.forEach(t => {
        tabelasGeradorCache[t.nome] = (t.entradas || []).map(e =>
          typeof e === 'string' ? e : (e.texto || e.valor || '')
        ).filter(Boolean);
      });
    } else if (data.rows && data.rows.length > 0) {
      // Fallback caso o backend retorne apenas as linhas cruas
      data.rows.forEach(r => {
        if (!tabelasGeradorCache[r.categoria]) tabelasGeradorCache[r.categoria] = [];
        if (r.valor) tabelasGeradorCache[r.categoria].push(r.valor);
      });
    }
  } catch (err) {
    console.error('Erro ao carregar tabelas do banco:', err);
    toast('Erro ao carregar tabelas do banco.', 'error');
    return;
  }

  if (Object.keys(tabelasGeradorCache).length === 0) {
    toast('Nenhuma tabela cadastrada no banco. Cadastre tabelas primeiro.', 'error');
    return;
  }

  const prefsSalvas = JSON.parse(localStorage.getItem('gerador_npc_prefs')) || {};

  const camposParaGerar = [
    { id: 'nome', label: 'Nome' },
    { id: 'funcao', label: 'Função' },
    { id: 'genero', label: 'Gênero' },
    { id: 'raca', label: 'Raça' },
    { id: 'objetivo', label: 'Objetivo' },
    { id: 'gostos', label: 'Gostos' },
    { id: 'desgostos', label: 'Desgostos' },
    { id: 'segredo', label: 'Segredo' },
    { id: 'defeito', label: 'Defeito' },
    { id: 'pais', label: 'Pais' },
    { id: 'membros_familia', label: 'Membros da Família' },
    { id: 'memorias_infancia', label: 'Memórias de Infância' },
    { id: 'estilo_vida', label: 'Estilo de Vida' },
    { id: 'tracos_positivos', label: 'Traços Positivos (1-2)' },
    { id: 'tracos_negativos', label: 'Traços Negativos (1-2)' },
    { id: 'eventos_marcantes', label: 'Eventos Marcantes (1-2)' },
    { id: 'historia', label: 'História' }
  ];

  const html = camposParaGerar.map(campo => {
    const prefSalva = prefsSalvas[campo.id] || '';
    return `
      <div>
        <label class="block text-xs text-[#94a3b8] mb-1 uppercase tracking-widest">${campo.label}</label>
        <select id="map-${campo.id}" onchange="salvarPreferenciaGerador('${campo.id}', this.value)" class="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white">
          <option value="" ${prefSalva === '' ? 'selected' : ''}>-- Padrão / Aleatório --</option>
          ${Object.keys(tabelasGeradorCache).map(cat => `<option value="${cat}" ${prefSalva === cat ? 'selected' : ''}>${cat}</option>`).join('')}
        </select>
      </div>
    `;
  }).join('');

  document.getElementById('gerador-campos').innerHTML = html;
  document.getElementById('modal-gerador-npc').classList.remove('hidden');
  document.getElementById('modal-gerador-npc').classList.add('flex');
}

function executarGeracaoNPC() {
  const getRandom = (arr) => {
    if (!arr || !arr.length) return '';
    const item = arr[Math.floor(Math.random() * arr.length)];
    return (typeof item === 'object' && item !== null && item.texto !== undefined) ? item.texto : item;
  };

  const pegarValor = (campoId) => {
    const select = document.getElementById('map-' + campoId);
    const categoria = select.value;
    if (categoria && tabelasGeradorCache[categoria]) {
      return getRandom(tabelasGeradorCache[categoria]);
    }
    return '';
  };

  const pegarArray = (campoId, maxItens = 2) => {
    const select = document.getElementById('map-' + campoId);
    const categoria = select.value;
    if (categoria && tabelasGeradorCache[categoria]) {
      const qtd = Math.floor(Math.random() * maxItens) + 1;
      let resultado = [];
      for (let i = 0; i < qtd; i++) {
        resultado.push(getRandom(tabelasGeradorCache[categoria]));
      }
      return [...new Set(resultado)];
    }
    return [];
  };

  const novoNPC = {
    nome: pegarValor('nome'),
    funcao: pegarValor('funcao'),
    genero: pegarValor('genero'),
    raca: pegarValor('raca'),
    idade: Math.floor(Math.random() * (80 - 18 + 1)) + 18,
    objetivo: pegarValor('objetivo'),
    gostos: pegarValor('gostos'),
    desgostos: pegarValor('desgostos'),
    segredo: pegarValor('segredo'),
    defeito: pegarValor('defeito'),
    pais: pegarValor('pais'),
    membros_familia: pegarValor('membros_familia'),
    memorias_infancia: pegarValor('memorias_infancia'),
    estilo_vida: pegarValor('estilo_vida'),
    historia: pegarValor('historia'),
    notas: '',
    imagem: '',
    is_jogador: false,
    relacoes: [], projetos: [], dividas: [],
    tracos_positivos: pegarArray('tracos_positivos'),
    tracos_negativos: pegarArray('tracos_negativos'),
    eventos_marcantes: pegarArray('eventos_marcantes')
  };

  document.getElementById('modal-gerador-npc').classList.add('hidden');

  editarPersonagemCampanha(-1, novoNPC);
  toast('NPC Gerado com sucesso!', 'success');
}

// ==========================================
// NOVA FUNCIONALIDADE: DRAG & DROP DE QUESTS
// ==========================================
function initDragQuests() {
  const lista = document.getElementById('va-lista-quests');
  if (!lista) return;

  let draggedItem = null;

  lista.querySelectorAll('.quest-item').forEach(item => {
    // Limpa eventos antigos para evitar duplicação caso a função seja chamada várias vezes
    item.removeEventListener('dragstart', handleQuestDragStart);
    item.removeEventListener('dragend', handleQuestDragEnd);
    item.removeEventListener('dragover', handleQuestDragOver);

    item.addEventListener('dragstart', handleQuestDragStart);
    item.addEventListener('dragend', handleQuestDragEnd);
    item.addEventListener('dragover', handleQuestDragOver);
  });

  function handleQuestDragStart(e) {
    draggedItem = this;
    setTimeout(() => this.classList.add('opacity-50', 'border-blue-500', 'border-dashed'), 0);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleQuestDragEnd(e) {
    this.classList.remove('opacity-50', 'border-blue-500', 'border-dashed');
    draggedItem = null;

    const arco = campanhaAtual.arcos[arcoIndexAtual];
    if (arco && arco.quests) {
      // Pega todos os itens baseados na nova ordem do DOM
      const novaOrdemElementos = Array.from(lista.querySelectorAll('.quest-item'));

      // Cria a nova array de quests baseada na ordem visual
      const questsReordenadas = novaOrdemElementos.map(el => {
        const originalIdx = parseInt(el.getAttribute('data-original-index'));
        return arco.quests[originalIdx];
      });

      // Atualiza o array na memória
      arco.quests = questsReordenadas;

      // Atualiza os atributos (data-index) e eventos de clique para não bugar
      novaOrdemElementos.forEach((el, newIdx) => {
        el.setAttribute('data-original-index', newIdx);
        el.setAttribute('onclick', `navegarParaConexao('quest', [${arcoIndexAtual}, ${newIdx}])`);
        const btnExcluir = el.querySelector('button');
        if (btnExcluir) btnExcluir.setAttribute('onclick', `event.stopPropagation(); removerQuestVisual(${newIdx})`);
      });

      salvarMundo(); // Salva no backend (que irá reordenar no banco)
      toast('Ordem das quests atualizada!', 'success');
    }
  }

  function handleQuestDragOver(e) {
    e.preventDefault();
    if (!draggedItem || draggedItem === this) return;

    const rect = this.getBoundingClientRect();
    const depois = e.clientY > rect.top + rect.height / 2;

    if (depois) {
      this.parentNode.insertBefore(draggedItem, this.nextSibling);
    } else {
      this.parentNode.insertBefore(draggedItem, this);
    }
  }
}