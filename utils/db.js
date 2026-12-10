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
  load: async () => {
    try {
      const conn = await pool.getConnection();
      console.log('✅ Conectado ao MariaDB com sucesso!');
      conn.release();
    } catch (err) {
      console.error('❌ Erro fatal no banco. Detalhes:', err); 
      throw err;
    }
  },

  // --- JOGADORES ---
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

  // --- RP E TRANSAÇÕES ---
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
  
  // --- ITENS E LOJA ---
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
  
  // --- MOCHILA ---
  getMochila: async (jogadorId) => {
    const [rows] = await pool.execute('SELECT m.id as id_mochila, i.* FROM mochila m JOIN itens i ON m.item_id = i.id WHERE m.jogador_id = ?', [jogadorId]);
    return rows;
  },
  addItemMochila: async (jogadorId, itemId) => {
    await pool.execute('INSERT INTO mochila (jogador_id, item_id) VALUES (?, ?)', [jogadorId, itemId]);
  },
  removeItemMochilaPorNome: async (jogadorId, itemNome) => {
    const [rows] = await pool.execute('SELECT m.id FROM mochila m JOIN itens i ON m.item_id = i.id WHERE m.jogador_id = ? AND i.nome = ? LIMIT 1', [jogadorId, itemNome]);
    if (rows.length > 0) await pool.execute('DELETE FROM mochila WHERE id = ?', [rows[0].id]);
  },
  contarItensJogador: async (jogadorId, itemId) => {
    const [rows] = await pool.execute('SELECT COUNT(*) as qtd FROM mochila WHERE jogador_id = ? AND item_id = ?', [jogadorId, itemId]);
    return rows[0].qtd;
  },
  
  // --- DASHBOARD ADMIN ---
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

  // --- MUNDOS (CORRIGIDO PARA EVITAR ERRO DE JSON DUPLICADO) ---
  getMundos: async () => {
    const [rows] = await pool.execute('SELECT * FROM mundos');
    return rows.map(r => {
      let dadosObj = r.dados;
      // Se o banco retornar string, a gente converte. Se já for objeto, usa direto.
      if (typeof dadosObj === 'string') {
        try { dadosObj = JSON.parse(dadosObj); } catch(e) { dadosObj = {}; }
      }
      return { id: r.id, ...dadosObj };
    });
  },
  getMundoPorId: async (id) => {
    const [rows] = await pool.execute('SELECT * FROM mundos WHERE id = ?', [id]);
    if (!rows[0]) return null;
    
    let dadosObj = rows[0].dados;
    if (typeof dadosObj === 'string') {
      try { dadosObj = JSON.parse(dadosObj); } catch(e) { dadosObj = {}; }
    }
    return { id: rows[0].id, ...dadosObj };
  },
  criarMundo: async (nome, dados) => {
    dados.nome = nome;
    const [res] = await pool.execute('INSERT INTO mundos (nome, dados) VALUES (?, ?)', [nome, JSON.stringify(dados)]);
    return res.insertId;
  },
  atualizarMundo: async (id, nome, dados) => {
    dados.nome = nome;
    await pool.execute('UPDATE mundos SET nome = ?, dados = ? WHERE id = ?', [nome, JSON.stringify(dados), id]);
  },
  deletarMundo: async (id) => {
    await pool.execute('DELETE FROM mundos WHERE id = ?', [id]);
  },
  
  pool
};

module.exports = { db };