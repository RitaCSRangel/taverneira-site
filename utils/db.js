const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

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

  // ==========================================
  // LER DO BANCO E MONTAR O JSON PARA O FRONTEND
  // ==========================================
  getMundoCompleto: async (mundoId) => {
    const [mRows] = await pool.execute('SELECT * FROM mundos WHERE id = ?', [mundoId]);
    if (mRows.length === 0) return null;
    
    const mundo = mRows[0];
    mundo.mapa = typeof mundo.mapa === 'string' ? JSON.parse(mundo.mapa) : mundo.mapa || { imagem: "", pins: [] };
    mundo.linhaTempo = typeof mundo.linhaTempo === 'string' ? JSON.parse(mundo.linhaTempo) : mundo.linhaTempo || [];

    // Buscar Entidades Básicas
    const [personagens] = await pool.execute('SELECT * FROM personagens WHERE mundo_id = ?', [mundoId]);
    const [locais] = await pool.execute('SELECT * FROM locais WHERE mundo_id = ?', [mundoId]);
    const [faccoes] = await pool.execute('SELECT * FROM faccoes WHERE mundo_id = ?', [mundoId]);
    const [lendas] = await pool.execute('SELECT * FROM lendas WHERE mundo_id = ?', [mundoId]);

    mundo.personagens = personagens.map(p => ({ ...p, relacoes: typeof p.relacoes === 'string' ? JSON.parse(p.relacoes) : p.relacoes, projetos: typeof p.projetos === 'string' ? JSON.parse(p.projetos) : p.projetos, dividas: typeof p.dividas === 'string' ? JSON.parse(p.dividas) : p.dividas }));
    mundo.locais = locais.map(l => ({ ...l, eventos: typeof l.eventos === 'string' ? JSON.parse(l.eventos) : l.eventos, personagens: [], locaisInteresse: [], faccoes: [], lendas: [] }));
    mundo.faccoes = faccoes.map(f => ({ ...f, objetivos: typeof f.objetivos === 'string' ? JSON.parse(f.objetivos) : f.objetivos, membros: [], locais: [] }));
    mundo.lendas = lendas.map(l => ({ ...l, locais: [] }));

    // Buscar Campanhas, Arcos, Quests e Sessões
    const [campanhas] = await pool.execute('SELECT * FROM campanhas WHERE mundo_id = ?', [mundoId]);
    mundo.campanhas = [];

    for (let camp of campanhas) {
      camp.temNivel = camp.tem_nivel === 1;
      const [arcos] = await pool.execute('SELECT * FROM arcos WHERE campanha_id = ?', [camp.id]);
      camp.arcos = [];

      for (let arco of arcos) {
        const [quests] = await pool.execute('SELECT * FROM quests WHERE arco_id = ?', [arco.id]);
        arco.quests = [];

        for (let q of quests) {
          q.conexoes = { personagens: [], locais: [], faccoes: [], lendas: [] };
          const [conns] = await pool.execute('SELECT tipo, nome_entidade FROM quests_conexoes WHERE quest_id = ?', [q.id]);
          conns.forEach(c => { if (q.conexoes[c.tipo]) q.conexoes[c.tipo].push(c.nome_entidade); });
          arco.quests.push(q);
        }

        const [sessoes] = await pool.execute('SELECT * FROM sessoes WHERE arco_id = ?', [arco.id]);
        arco.sessoes = [];
        for (let s of sessoes) {
          s.conexoes = { personagens: [], locais: [], faccoes: [], lendas: [] };
          const [conns] = await pool.execute('SELECT tipo, nome_entidade FROM sessoes_conexoes WHERE sessao_id = ?', [s.id]);
          conns.forEach(c => { if (s.conexoes[c.tipo]) s.conexoes[c.tipo].push(c.nome_entidade); });
          arco.sessoes.push(s);
        }
        camp.arcos.push(arco);
      }
      mundo.campanhas.push(camp);
    }

    return mundo;
  },

  // ==========================================
  // SALVAR O JSON DO FRONTEND NAS TABELAS
  // ==========================================
  syncMundoCompleto: async (mundoId, mundoData) => {
    const conn = await pool.getConnection();
    await conn.beginTransaction();

    try {
      // 1. Atualiza os dados do Mundo
      await conn.execute(
        'UPDATE mundos SET nome = ?, descricao = ?, capa = ?, mapa = ?, linhaTempo = ? WHERE id = ?',
        [mundoData.nome, mundoData.descricao, mundoData.capa, JSON.stringify(mundoData.mapa || {}), JSON.stringify(mundoData.linhaTempo || []), mundoId]
      );

      // 2. Deleta os dados antigos para recriar do zero (Isso garante que itens excluídos sumam)
      await conn.execute('DELETE FROM campanhas WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM personagens WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM locais WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM faccoes WHERE mundo_id = ?', [mundoId]);
      await conn.execute('DELETE FROM lendas WHERE mundo_id = ?', [mundoId]);

      // 3. Insere NPCs, Locais, Facções, Lendas
      for (let p of (mundoData.personagens || [])) {
        await conn.execute(
          'INSERT INTO personagens (mundo_id, nome, historia, desejo, segredo, gostos, desgostos, notas, imagem, relacoes, projetos, dividas) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
          [mundoId, p.nome, p.historia, p.desejo, p.segredo, p.gostos, p.desgostos, p.notas, p.imagem, JSON.stringify(p.relacoes || []), JSON.stringify(p.projetos || []), JSON.stringify(p.dividas || [])]
        );
      }

      for (let l of (mundoData.locais || [])) {
        await conn.execute(
          'INSERT INTO locais (mundo_id, nome, descricao, imagem, eventos) VALUES (?,?,?,?,?)',
          [mundoId, l.nome, l.descricao, l.imagem, JSON.stringify(l.eventos || [])]
        );
      }

      for (let f of (mundoData.faccoes || [])) {
        await conn.execute(
          'INSERT INTO faccoes (mundo_id, nome, descricao, imagem, objetivos) VALUES (?,?,?,?,?)',
          [mundoId, f.nome, f.descricao, f.imagem, JSON.stringify(f.objetivos || [])]
        );
      }

      for (let le of (mundoData.lendas || [])) {
        await conn.execute(
          'INSERT INTO lendas (mundo_id, nome, descricao, imagem) VALUES (?,?,?,?)',
          [mundoId, le.nome, le.descricao, le.imagem]
        );
      }

      // 4. Insere Campanhas, Arcos, Quests e Sessões
      for (let c of (mundoData.campanhas || [])) {
        const [campRes] = await conn.execute(
          'INSERT INTO campanhas (mundo_id, nome, descricao, capa, tem_nivel, nivel, data_inicio) VALUES (?,?,?,?,?,?,?)',
          [mundoId, c.nome, c.descricao, c.capa, c.temNivel ? 1 : 0, c.nivel || 1, c.dataInicio || null]
        );
        const campId = campRes.insertId;

        for (let a of (c.arcos || [])) {
          const [arcoRes] = await conn.execute(
            'INSERT INTO arcos (campanha_id, nome, objetivo_geral, premissa, conflito, conclusao, status, nivel_min, nivel_max) VALUES (?,?,?,?,?,?,?,?,?)',
            [campId, a.nome, a.objetivoGeral, a.premissa, a.conflito, a.conclusao, a.status, a.nivelMin, a.nivelMax]
          );
          const arcoId = arcoRes.insertId;

          for (let q of (a.quests || [])) {
            const [questRes] = await conn.execute(
              'INSERT INTO quests (arco_id, nome, tipo, status, prioridade, nivel, data_prevista, objetivo_geral, premissa, conflito) VALUES (?,?,?,?,?,?,?,?,?,?)',
              [arcoId, q.nome, q.tipo, q.status, q.prioridade, q.nivel, q.dataPrevista || null, q.objetivoGeral, q.premissa, q.conflito]
            );
            const questId = questRes.insertId;

            if (q.conexoes) {
              for (let tipo of ['personagens', 'locais', 'faccoes', 'lendas']) {
                for (let nomeEnt of (q.conexoes[tipo] || [])) {
                  await conn.execute('INSERT IGNORE INTO quests_conexoes (quest_id, tipo, nome_entidade) VALUES (?,?,?)', [questId, tipo, nomeEnt]);
                }
              }
            }
          }

          for (let s of (a.sessoes || [])) {
            const [sessaoRes] = await conn.execute(
              'INSERT INTO sessoes (arco_id, nome, data, anotacoes) VALUES (?,?,?,?)',
              [arcoId, s.nome, s.data || null, s.anotacoes]
            );
            const sessaoId = sessaoRes.insertId;

            if (s.conexoes) {
              for (let tipo of ['personagens', 'locais', 'faccoes', 'lendas']) {
                for (let nomeEnt of (s.conexoes[tipo] || [])) {
                  await conn.execute('INSERT IGNORE INTO sessoes_conexoes (sessao_id, tipo, nome_entidade) VALUES (?,?,?)', [sessaoId, tipo, nomeEnt]);
                }
              }
            }
          }
        }
      }

      await conn.commit();
      return true;
    } catch (err) {
      await conn.rollback();
      console.error('❌ Erro ao sincronizar mundo:', err);
      throw err;
    } finally {
      conn.release();
    }
  },

  // Manter as outras funções (jogadores, loja, etc) intactas...
  getJogador: async (id) => { const [r] = await pool.execute('SELECT * FROM jogadores WHERE id = ?', [id]); return r[0] || null; },
  getJogadorPorNome: async (username) => { const [r] = await pool.execute('SELECT * FROM jogadores WHERE username = ?', [username]); return r[0] || null; },
  criarJogador: async (u, p, a) => { const [r] = await pool.execute('INSERT INTO jogadores (username, password, isAdmin) VALUES (?,?,?)', [u, p, a]); return r.insertId; },
  // ... (mantenha as funções de Itens, Mochila, Transações e Minigames que já estavam funcionando)
};

module.exports = { db };