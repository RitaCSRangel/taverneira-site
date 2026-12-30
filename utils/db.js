const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true
});

// ==========================================
// HELPERS
// ==========================================
async function limparCampanhasDoMundo(conn, mundoId) {
  const [camps] = await conn.execute('SELECT id FROM campanhas WHERE mundo_id = ?', [mundoId]);
  const campIds = camps.map(c => c.id);
  if (campIds.length === 0) return;

  const campPh = campIds.map(() => '?').join(',');
  const [arcos] = await conn.execute(`SELECT id FROM arcos WHERE campanha_id IN (${campPh})`, campIds);
  const arcoIds = arcos.map(a => a.id);

  if (arcoIds.length > 0) {
    const arcoPh = arcoIds.map(() => '?').join(',');

    const [quests] = await conn.execute(`SELECT id FROM quests WHERE arco_id IN (${arcoPh})`, arcoIds);
    const questIds = quests.map(q => q.id);
    if (questIds.length > 0) {
      const qPh = questIds.map(() => '?').join(',');
      await conn.execute(`DELETE FROM quests_conexoes WHERE quest_id IN (${qPh})`, questIds);
      await conn.execute(`DELETE FROM quests WHERE id IN (${qPh})`, questIds);
    }

    const [sessoes] = await conn.execute(`SELECT id FROM sessoes WHERE arco_id IN (${arcoPh})`, arcoIds);
    const sessaoIds = sessoes.map(s => s.id);
    if (sessaoIds.length > 0) {
      const sPh = sessaoIds.map(() => '?').join(',');
      await conn.execute(`DELETE FROM sessoes_conexoes WHERE sessao_id IN (${sPh})`, sessaoIds);
      await conn.execute(`DELETE FROM sessoes WHERE id IN (${sPh})`, sessaoIds);
    }

    await conn.execute(`DELETE FROM arcos WHERE id IN (${arcoPh})`, arcoIds);
  }

  await conn.execute(`DELETE FROM campanhas WHERE id IN (${campPh})`, campIds);
}

const toIntOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
};

const toDateOrNull = (v) => {
  if (!v) return null;
  const s = String(v).trim();
  if (!s || s === 'Invalid Date') return null;
  return s;
};

const parseJsonSafe = (val, fallback) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  try { return JSON.parse(trimmed); } catch (e) { return fallback; }
};

const db = {
  pool,
  load: async () => {
    try {
      const conn = await pool.getConnection();
      console.log('✅ Conectado ao MariaDB (Modelo Relacional) com sucesso!');
      conn.release();
    } catch (err) {
      console.error('❌ Erro fatal no banco:', err.message);
      throw err;
    }
  },

  getJogador: async (id) => {
    const [rows] = await pool.execute('SELECT * FROM jogadores WHERE id = ?', [id]);
    return rows[0] || null;
  },
  getJogadorPorNome: async (username) => {
    const [rows] = await pool.execute('SELECT * FROM jogadores WHERE username = ?', [username]);
    return rows[0] || null;
  },
  criarJogador: async (username, password, isAdmin) => {
    const [res] = await pool.execute('INSERT INTO jogadores (username, password, isAdmin) VALUES (?, ?, ?)', [username, password, isAdmin]);
    return res.insertId;
  },
  deletarJogador: async (id) => {
    await pool.execute('DELETE FROM jogadores WHERE id = ?', [id]);
  },
  toggleAdmin: async (id, isAdmin) => {
    await pool.execute('UPDATE jogadores SET isAdmin = ? WHERE id = ?', [isAdmin, id]);
  },
  ajustarRP: async (id, valor, tipo, descricao) => {
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      const [rows] = await conn.execute('SELECT bolsinha FROM jogadores WHERE id = ? FOR UPDATE', [id]);
      let novoSaldo = rows[0].bolsinha + (tipo === 'add' ? valor : -valor);
      if (novoSaldo < 0) novoSaldo = 0;

      await conn.execute('UPDATE jogadores SET bolsinha = ? WHERE id = ?', [novoSaldo, id]);
      await conn.execute('INSERT INTO transacoes (jogador_id, tipo, descricao, valor, saldo) VALUES (?, ?, ?, ?, ?)', [id, tipo, descricao, valor, novoSaldo]);
      await conn.commit();
      return novoSaldo;
    } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
  },
  registrarFalta: async (id, delta) => {
    await pool.execute('UPDATE jogadores SET faltas = faltas + ? WHERE id = ?', [delta, id]);
  },
  getItens: async () => {
    const [rows] = await pool.execute('SELECT * FROM itens');
    return rows;
  },
  criarItem: async (i) => {
    const [res] = await pool.execute('INSERT INTO itens (nome, preco, peso, limite, tipo, mes, descricao, restricoes, tipoItem) VALUES (?,?,?,?,?,?,?,?,?)', [i.nome, i.preco, i.peso, i.limite, i.tipo, i.mes, i.descricao, i.restricoes, i.tipoItem]);
    return res.insertId;
  },
  editarItem: async (id, i) => {
    await pool.execute('UPDATE itens SET nome=?, preco=?, peso=?, limite=?, tipo=?, mes=?, descricao=?, restricoes=? WHERE id=?', [i.nome, i.preco, i.peso, i.limite, i.tipo, i.mes, i.descricao, i.restricoes, id]);
  },
  deletarItem: async (id) => {
    await pool.execute('DELETE FROM itens WHERE id = ?', [id]);
  },
  getMochila: async (jogadorId) => {
    const [rows] = await pool.execute('SELECT m.id as id_mochila, i.* FROM mochila m JOIN itens i ON m.item_id = i.id WHERE m.jogador_id = ?', [jogadorId]);
    return rows;
  },
  addItemMochila: async (jogadorId, itemId) => {
    await pool.execute('INSERT INTO mochila (jogador_id, item_id) VALUES (?, ?)', [jogadorId, itemId]);
  },
  removeItemMochilaPorNome: async (jogadorId, itemNome) => {
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      const [rows] = await conn.execute(
        'SELECT m.id, i.nome, i.preco FROM mochila m JOIN itens i ON m.item_id = i.id WHERE m.jogador_id = ? AND i.nome = ? LIMIT 1',
        [jogadorId, itemNome]
      );
      if (rows.length === 0) {
        await conn.rollback();
        return false;
      }

      await conn.execute('DELETE FROM mochila WHERE id = ?', [rows[0].id]);

      const [jRows] = await conn.execute('SELECT bolsinha FROM jogadores WHERE id = ?', [jogadorId]);
      const saldo = jRows[0] ? jRows[0].bolsinha : 0;

      await conn.execute(
        'INSERT INTO historico_itens (jogador_id, acao, item, preco, saldo_rp) VALUES (?, ?, ?, ?, ?)',
        [jogadorId, 'uso', rows[0].nome, 0, saldo]
      );

      await conn.commit();
      return true;
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },
  contarItensJogador: async (jogadorId, itemId) => {
    const [rows] = await pool.execute('SELECT COUNT(*) as qtd FROM mochila WHERE jogador_id = ? AND item_id = ?', [jogadorId, itemId]);
    return rows[0].qtd;
  },
  getDashboardAdmin: async () => {
    const [jogadores] = await pool.execute(`
      SELECT j.id, j.username, j.isAdmin, j.bolsinha, j.faltas, COUNT(m.id) as totalItens 
      FROM jogadores j LEFT JOIN mochila m ON j.id = m.jogador_id GROUP BY j.id
    `);
    const [totais] = await pool.execute('SELECT SUM(bolsinha) as totalRP FROM jogadores');
    const [itens] = await pool.execute('SELECT COUNT(*) as totalItens FROM mochila');
    return { jogadores, resumo: { totalJogadores: jogadores.length, totalRP: totais[0].totalRP || 0, totalItens: itens[0].totalItens || 0 } };
  },
  getTransacoesAdmin: async () => {
    const [rows] = await pool.execute('SELECT t.*, j.username FROM transacoes t JOIN jogadores j ON t.jogador_id = j.id ORDER BY t.data DESC LIMIT 50');
    return rows;
  },
  deletarTransacao: async (id) => {
    await pool.execute('DELETE FROM transacoes WHERE id = ?', [id]);
  },

  getMundoCompleto: async (mundoId) => {
    const [mRows] = await pool.execute('SELECT * FROM mundos WHERE id = ?', [mundoId]);
    if (mRows.length === 0) return null;

    const mundo = mRows[0];

    mundo.mapa = parseJsonSafe(mundo.mapa, { imagem: "", pins: [] });
    mundo.linhaTempo = parseJsonSafe(mundo.linhaTempo, []);

    const [personagens] = await pool.execute('SELECT * FROM personagens WHERE mundo_id = ?', [mundoId]);
    const [locais] = await pool.execute('SELECT * FROM locais WHERE mundo_id = ?', [mundoId]);
    const [faccoes] = await pool.execute('SELECT * FROM faccoes WHERE mundo_id = ?', [mundoId]);
    const [lendas] = await pool.execute('SELECT * FROM lendas WHERE mundo_id = ?', [mundoId]);

    mundo.personagens = personagens.map(p => ({
      ...p,
      timer: parseJsonSafe(p.timer, null),
      relacoes: parseJsonSafe(p.relacoes, []),
      projetos: parseJsonSafe(p.projetos, []),
      dividas: parseJsonSafe(p.dividas, []),
      eventos_marcantes: parseJsonSafe(p.eventos_marcantes, []),
      tracos_positivos: parseJsonSafe(p.tracos_positivos, []),
      tracos_negativos: parseJsonSafe(p.tracos_negativos, [])
    }));

    // Mapa id -> nome dos locais principais para garantir local_principal_nome nos POIs
    const locaisPorId = {};
    locais.forEach(l => { locaisPorId[l.id] = l; });

    mundo.locais = locais.map(l => {
      let local_principal_nome = l.local_principal_nome || null;
      if ((l.tipo === 'interesse') && l.principal_id && locaisPorId[l.principal_id]) {
        local_principal_nome = local_principal_nome || locaisPorId[l.principal_id].nome;
      }
      return {
        ...l,
        local_principal_nome,
        eventos: parseJsonSafe(l.eventos, []),
        personagens: [],
        locaisInteresse: [],
        faccoes: [],
        lendas: []
      };
    });

    mundo.faccoes = faccoes.map(f => ({
      ...f,
      objetivos: parseJsonSafe(f.objetivos, []),
      membros: [],
      locais: []
    }));

    mundo.lendas = lendas.map(l => ({ ...l, locais: [] }));

    const [campanhas] = await pool.execute('SELECT * FROM campanhas WHERE mundo_id = ?', [mundoId]);
    mundo.campanhas = [];

    for (let camp of (campanhas || [])) {
      camp.temNivel = camp.tem_nivel === 1;
      camp.dataInicio = camp.data_inicio;
      if (!camp.capa && camp.imagem) camp.capa = camp.imagem;

      const [arcos] = await pool.execute('SELECT * FROM arcos WHERE campanha_id = ? ORDER BY id ASC', [camp.id]);
      camp.arcos = [];

      for (let arco of (arcos || [])) {
        arco.objetivoGeral = arco.objetivo_geral;
        arco.nivelMin = arco.nivel_min;
        arco.nivelMax = arco.nivel_max;

        const [quests] = await pool.execute('SELECT * FROM quests WHERE arco_id = ? ORDER BY ordem ASC, id ASC', [arco.id]);
        arco.quests = [];

        for (let q of (quests || [])) {
          q.objetivoGeral = q.objetivo_geral;
          q.dataPrevista = q.data_prevista;
          q.conexoes = { personagens: [], locais: [], faccoes: [], lendas: [] };

          const [conns] = await pool.execute('SELECT tipo, nome_entidade FROM quests_conexoes WHERE quest_id = ?', [q.id]);
          for (let c of (conns || [])) {
            if (q.conexoes[c.tipo] && Array.isArray(q.conexoes[c.tipo]) && c.nome_entidade) {
              q.conexoes[c.tipo].push(c.nome_entidade);
            }
          }
          arco.quests.push(q);
        }

        const [sessoes] = await pool.execute('SELECT * FROM sessoes WHERE arco_id = ?', [arco.id]);
        arco.sessoes = [];

        for (let s of (sessoes || [])) {
          s.conexoes = { personagens: [], locais: [], faccoes: [], lendas: [], quests: [] };

          const [conns] = await pool.execute('SELECT tipo, nome_entidade FROM sessoes_conexoes WHERE sessao_id = ?', [s.id]);
          for (let c of (conns || [])) {
            if (s.conexoes[c.tipo] && Array.isArray(s.conexoes[c.tipo]) && c.nome_entidade) {
              s.conexoes[c.tipo].push(c.nome_entidade);
            }
          }
          arco.sessoes.push(s);
        }

        camp.arcos.push(arco);
      }
      mundo.campanhas.push(camp);
    }

    return mundo;
  },

  deletarMundoCompleto: async (mundoId) => {
    const conn = await pool.getConnection();
    await conn.beginTransaction();
    try {
      await limparCampanhasDoMundo(conn, mundoId);
      await conn.execute('UPDATE locais SET principal_id = NULL WHERE mundo_id = ?', [mundoId]).catch(() => { });
      await conn.execute('DELETE FROM personagens WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM locais WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM faccoes WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM lendas WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM mundos WHERE id = ?', [mundoId]);
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  },

  syncMundoCompleto: async (mundoId, mundoData) => {
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      try {
        await conn.execute(
          'UPDATE mundos SET nome = ?, descricao = ?, capa = ?, mapa = ?, linhaTempo = ? WHERE id = ?',
          [mundoData.nome, mundoData.descricao || '', mundoData.capa || '', JSON.stringify(mundoData.mapa || {}), JSON.stringify(mundoData.linhaTempo || []), mundoId]
        );
      } catch (colErr) {
        if (colErr.code === 'ER_BAD_FIELD_ERROR') {
          await conn.execute(
            'UPDATE mundos SET nome = ?, descricao = ?, capa = ?, mapa = ?, linha_tempo = ? WHERE id = ?',
            [mundoData.nome, mundoData.descricao || '', mundoData.capa || '', JSON.stringify(mundoData.mapa || {}), JSON.stringify(mundoData.linhaTempo || []), mundoId]
          );
        } else {
          throw colErr;
        }
      }

      await limparCampanhasDoMundo(conn, mundoId);

      await conn.execute('DELETE FROM personagens WHERE mundo_id = ?', [mundoId]);

      const [oldLocais] = await conn.execute('SELECT id, nome FROM locais WHERE mundo_id = ?', [mundoId]);
      const oldIdToNome = {};
      oldLocais.forEach(l => { oldIdToNome[l.id] = l.nome; });

      await conn.execute('UPDATE locais SET principal_id = NULL WHERE mundo_id = ?', [mundoId]).catch(() => {});
      await conn.execute('DELETE FROM locais WHERE mundo_id = ?', [mundoId]);

      await conn.execute('DELETE FROM faccoes WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM lendas WHERE mundo_id = ?', [mundoId]);

      // PERSONAGENS: 26 colunas / 26 placeholders / 26 valores
      for (let p of (mundoData.personagens || [])) {
        if (!p || !p.nome) continue;
        await conn.execute(
          'INSERT INTO personagens (mundo_id, nome, is_jogador, funcao, genero, raca, idade, objetivo, defeito, pais, membros_familia, memorias_infancia, estilo_vida, gostos, desgostos, segredo, historia, notas, imagem, timer, relacoes, projetos, dividas, eventos_marcantes, tracos_positivos, tracos_negativos) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            mundoId,
            p.nome,
            p.is_jogador ? 1 : 0,
            p.funcao || '',
            p.genero || '',
            p.raca || '',
            toIntOrNull(p.idade),
            p.objetivo || '',
            p.defeito || '',
            p.pais || '',
            p.membros_familia || '',
            p.memorias_infancia || '',
            p.estilo_vida || '',
            p.gostos || '',
            p.desgostos || '',
            p.segredo || '',
            p.historia || '',
            p.notas || '',
            p.imagem || '',
            p.timer ? JSON.stringify(p.timer) : null,
            JSON.stringify(p.relacoes || []),
            JSON.stringify(p.projetos || []),
            JSON.stringify(p.dividas || []),
            JSON.stringify(p.eventos_marcantes || []),
            JSON.stringify(p.tracos_positivos || []),
            JSON.stringify(p.tracos_negativos || [])
          ]
        );
      }

      // LOCAIS
      const locaisArr = mundoData.locais || [];
      const incomingIdToNome = {};
      locaisArr.forEach(l => {
        if (l && (l.tipo || 'principal') === 'principal' && l.id != null) {
          incomingIdToNome[String(l.id)] = l.nome;
        }
      });

      const mapaIdsLocais = {};

      for (let l of locaisArr.filter(x => (x.tipo || 'principal') === 'principal')) {
        if (!l || !l.nome) continue;
        // 6 colunas / 6 placeholders / 6 valores
        const [res] = await conn.execute(
          'INSERT INTO locais (mundo_id, nome, regiao, tipo, descricao, eventos) VALUES (?,?,?,?,?,?)',
          [mundoId, l.nome, l.regiao || null, 'principal', l.descricao || '', JSON.stringify(l.eventos || [])]
        );
        mapaIdsLocais[l.nome] = res.insertId;
        l.id = res.insertId;
        l.local_principal_nome = null;
      }

      for (let l of locaisArr.filter(x => x.tipo === 'interesse')) {
        if (!l || !l.nome) continue;
        const principalNome =
          (l.local_principal_nome && mapaIdsLocais[l.local_principal_nome] ? l.local_principal_nome : null) ||
          oldIdToNome[l.principal_id] ||
          incomingIdToNome[String(l.principal_id)] ||
          (typeof l.principal_id === 'string' && mapaIdsLocais[l.principal_id] ? l.principal_id : null) ||
          null;

        const pid = principalNome ? (mapaIdsLocais[principalNome] || null) : null;

        // 8 colunas / 8 placeholders / 8 valores
        const [res] = await conn.execute(
          'INSERT INTO locais (mundo_id, nome, regiao, tipo, principal_id, local_principal_nome, descricao, eventos) VALUES (?,?,?,?,?,?,?,?)',
          [mundoId, l.nome, l.regiao || null, 'interesse', pid, principalNome, l.descricao || '', JSON.stringify(l.eventos || [])]
        );
        l.id = res.insertId;
        l.principal_id = pid;
        l.local_principal_nome = principalNome;
      }

      // FACÇÕES: 4 colunas / 4 placeholders / 4 valores
      for (let f of (mundoData.faccoes || [])) {
        if (!f || !f.nome) continue;
        await conn.execute(
          'INSERT INTO faccoes (mundo_id, nome, descricao, objetivos) VALUES (?,?,?,?)',
          [mundoId, f.nome, f.descricao || '', JSON.stringify(f.objetivos || [])]
        );
      }

      // LENDAS: 3 colunas / 3 placeholders / 3 valores
      for (let le of (mundoData.lendas || [])) {
        if (!le || !le.nome) continue;
        await conn.execute(
          'INSERT INTO lendas (mundo_id, nome, descricao) VALUES (?,?,?)',
          [mundoId, le.nome, le.descricao || '']
        );
      }

      // CAMPANHAS / ARCOS / QUESTS / SESSÕES
      for (let c of (mundoData.campanhas || [])) {
        if (!c || !c.nome) continue;
        // 7 colunas / 7 placeholders / 7 valores
        const [campRes] = await conn.execute(
          'INSERT INTO campanhas (mundo_id, nome, descricao, capa, tem_nivel, nivel, data_inicio) VALUES (?,?,?,?,?,?,?)',
          [mundoId, c.nome, c.descricao || '', c.capa || c.imagem || null, c.temNivel ? 1 : 0, toIntOrNull(c.nivel) || 1, toDateOrNull(c.dataInicio)]
        );
        const campId = campRes.insertId;

        for (let a of (c.arcos || [])) {
          if (!a || !a.nome) continue;
          // 9 colunas / 9 placeholders / 9 valores
          const [arcoRes] = await conn.execute(
            'INSERT INTO arcos (campanha_id, nome, objetivo_geral, premissa, conflito, conclusao, status, nivel_min, nivel_max) VALUES (?,?,?,?,?,?,?,?,?)',
            [campId, a.nome, a.objetivoGeral || '', a.premissa || '', a.conflito || '', a.conclusao || '', a.status || 'em andamento', toIntOrNull(a.nivelMin), toIntOrNull(a.nivelMax)]
          );
          const arcoId = arcoRes.insertId;

          const arrQuests = a.quests || [];
          let ordemCount = 0;

          for (let i = 0; i < arrQuests.length; i++) {
            let q = arrQuests[i];
            if (!q || !q.nome) continue;

            // 11 colunas / 11 placeholders / 11 valores
            const [questRes] = await conn.execute(
              'INSERT INTO quests (arco_id, nome, tipo, status, prioridade, nivel, data_prevista, objetivo_geral, premissa, conflito, ordem) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
              [arcoId, q.nome, q.tipo || 'individual', q.status || 'ativa', q.prioridade || 'media', toIntOrNull(q.nivel), toDateOrNull(q.dataPrevista), q.objetivoGeral || '', q.premissa || '', q.conflito || '', ordemCount++]
            );
            const questId = questRes.insertId;
            q.id = questId;

            if (q.conexoes) {
              for (let tipo of ['personagens', 'locais', 'faccoes', 'lendas']) {
                for (let nomeEnt of (q.conexoes[tipo] || [])) {
                  if (nomeEnt) await conn.execute('INSERT IGNORE INTO quests_conexoes (quest_id, tipo, nome_entidade) VALUES (?,?,?)', [questId, tipo, nomeEnt]);
                }
              }
            }
          }

          // SESSÕES: 5 colunas (arco_id, nome, data, dias, anotacoes) / 5 placeholders / 5 valores
          for (let s of (a.sessoes || [])) {
            if (!s || !s.nome) continue;
            const [sessaoRes] = await conn.execute(
              'INSERT INTO sessoes (arco_id, nome, data, dias, anotacoes) VALUES (?,?,?,?,?)',
              [arcoId, s.nome, toDateOrNull(s.data), s.dias || null, s.anotacoes || '']
            );
            const sessaoId = sessaoRes.insertId;
            s.id = sessaoId;

            if (s.conexoes) {
              // Inclui 'quests' nas conexões da sessão
              for (let tipo of ['personagens', 'locais', 'faccoes', 'lendas', 'quests']) {
                for (let nomeEnt of (s.conexoes[tipo] || [])) {
                  if (nomeEnt) await conn.execute(
                    'INSERT IGNORE INTO sessoes_conexoes (sessao_id, tipo, nome_entidade) VALUES (?,?,?)',
                    [sessaoId, tipo, nomeEnt]
                  );
                }
              }
            }
          }
        }
      }

      await conn.commit();
      return mundoData;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
};

module.exports = { db };