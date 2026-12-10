const mysql = require('mysql2/promise');
const crypto = require('crypto');
const { Jogador } = require('./jogador');

// Conexão com o MySQL usando as variáveis do ZentenxNode
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

class DB {
  constructor() {
    this.jogadores = {};
    this.itens = { permanentes: [], mes: [], especiais: [] };
    this.minigames = [];
    this.mundos = {};
    this._queue = Promise.resolve();
  }

  async load() {
    try {
      // 1. Carrega Jogadores
      const [jogadoresRows] = await pool.query('SELECT * FROM jogadores');
      for (const row of jogadoresRows) {
        const dados = typeof row.dados === 'string' ? JSON.parse(row.dados) : row.dados;
        this.jogadores[dados.id] = new Jogador(dados);
      }

      // 2. Carrega Itens
      const [itensRows] = await pool.query('SELECT * FROM itens');
      for (const row of itensRows) {
        const dados = typeof row.dados === 'string' ? JSON.parse(row.dados) : row.dados;
        if (this.itens[row.categoria]) {
          this.itens[row.categoria].push(dados);
        }
      }

      // 3. Carrega Minigames
      const [minigamesRows] = await pool.query('SELECT * FROM minigames');
      for (const row of minigamesRows) {
        const dados = typeof row.dados === 'string' ? JSON.parse(row.dados) : row.dados;
        this.minigames.push(dados);
      }

      // 4. Carrega Mundos
      const [mundosRows] = await pool.query('SELECT * FROM mundos');
      for (const row of mundosRows) {
        const dados = typeof row.dados === 'string' ? JSON.parse(row.dados) : row.dados;
        this.mundos[dados.id] = dados;
      }

      console.log(`✅ [db] carregado do MySQL — ${Object.keys(this.jogadores).length} jogador(es), ${Object.keys(this.mundos).length} mundo(s).`);
    } catch (err) {
      console.error('❌ [db.load] Erro fatal ao carregar do MySQL:', err);
      throw err; // <--- A MÁGICA ESTÁ AQUI: Derruba o servidor se não conectar!
    }
  }

  save() {
    this._queue = this._queue.then(async () => {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();

        // 1. Salva Jogadores
        await conn.query('DELETE FROM jogadores');
        for (const j of Object.values(this.jogadores)) {
          await conn.query('INSERT INTO jogadores (id, dados) VALUES (?, ?)', [j.id, JSON.stringify(j.toJSON())]);
        }

        // 2. Salva Itens
        await conn.query('DELETE FROM itens');
        const todasCategorias = ['permanentes', 'mes', 'especiais'];
        for (const cat of todasCategorias) {
          for (const item of this.itens[cat]) {
            await conn.query('INSERT INTO itens (id, categoria, dados) VALUES (?, ?, ?)', [String(item.id), cat, JSON.stringify(item)]);
          }
        }

        // 3. Salva Minigames
        await conn.query('DELETE FROM minigames');
        for (const mg of this.minigames) {
          await conn.query('INSERT INTO minigames (id, dados) VALUES (?, ?)', [mg.id || crypto.randomUUID(), JSON.stringify(mg)]);
        }

        // 4. Salva Mundos
        await conn.query('DELETE FROM mundos');
        for (const m of Object.values(this.mundos)) {
          await conn.query('INSERT INTO mundos (id, dados) VALUES (?, ?)', [m.id, JSON.stringify(m)]);
        }

        await conn.commit();
      } catch (err) {
        await conn.rollback();
        console.error('❌ [db.save] Erro ao salvar no MySQL:', err);
      } finally {
        conn.release();
      }
    }).catch((err) => {
        console.error(`[db.save] falha na fila:`, err);
    });
    return this._queue;
  }

  getJogador(id) { return this.jogadores[id] || null; }

  getJogadorPorNome(username) {
    const alvo = username.toLowerCase();
    return Object.values(this.jogadores).find(j => j.username.toLowerCase() === alvo) || null;
  }

  // IMPORTANTE: Transformei em async para garantir que salva antes de prosseguir
  async criarJogador(username, passwordHash, isAdmin = false) {
    const id = crypto.randomUUID();
    this.jogadores[id] = new Jogador({
      id, username, passwordHash, isAdmin,
      bolsinha: 0, faltas: 0, mochila: [], historicoRPs: [], historicoItens: []
    });
    await this.save(); // <--- AGUARDA O SALVAMENTO
    return this.jogadores[id];
  }

  getTodosItens() {
    return { 
      permanentes: this.itens.permanentes || [], 
      mes: this.itens.mes || [],
      especiais: this.itens.especiais || []
    };
  }

  getItemPorId(id) {
    const todos = [...(this.itens.permanentes || []), ...(this.itens.mes || []), ...(this.itens.especiais || [])];
    return todos.find(i => String(i.id) === String(id)) || null;
  }

  getItemPorNome(nome) {
    const todos = [...(this.itens.permanentes || []), ...(this.itens.mes || []), ...(this.itens.especiais || [])];
    return todos.find(i => i.nome.toLowerCase() === nome.toLowerCase()) || null;
  }

  addItem(item, tipo) {
    item.id = this._nextItemId();
    item.tipo = tipo;
    this.itens[tipo].push(item);
    this.save();
    return item;
  }

  updateItem(id, updates) {
    let itemEncontrado = null; let tipoAntigo = null; let indexAntigo = -1;
    for (const tipo of ['permanentes', 'mes', 'especiais']) {
      const list = this.itens[tipo]; const idx = list.findIndex(i => String(i.id) === String(id));
      if (idx !== -1) { itemEncontrado = list[idx]; tipoAntigo = tipo; indexAntigo = idx; break; }
    }
    if (!itemEncontrado) return null;
    const tipoNovo = updates.tipo;
    if (tipoNovo && tipoAntigo !== tipoNovo) {
      this.itens[tipoAntigo].splice(indexAntigo, 1);
      Object.assign(itemEncontrado, updates);
      itemEncontrado.mes = tipoNovo === 'mes' ? (updates.mes ? Number(updates.mes) : null) : null;
      this.itens[tipoNovo].push(itemEncontrado);
    } else {
      Object.assign(itemEncontrado, updates);
      if (updates.mes !== undefined && tipoAntigo === 'mes') itemEncontrado.mes = updates.mes ? Number(updates.mes) : null;
    }
    this.save(); return itemEncontrado;
  }

  deleteItem(id) {
    for (const tipo of ['permanentes', 'mes', 'especiais']) {
      const list = this.itens[tipo]; const idx = list.findIndex(i => String(i.id) === String(id));
      if (idx !== -1) { list.splice(idx, 1); this.save(); return true; }
    }
    return false;
  }

  _nextItemId() {
    const todos = [...(this.itens.permanentes || []), ...(this.itens.mes || []), ...(this.itens.especiais || [])];
    return todos.length ? Math.max(...todos.map(i => Number(i.id) || 0)) + 1 : 1;
  }
}

const db = new DB();
module.exports = { db };