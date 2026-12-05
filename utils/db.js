const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Jogador } = require('./jogador');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FILES = {
  jogadores: path.join(DATA_DIR, 'jogadores.json'),
  itens: path.join(DATA_DIR, 'itens.json'),
  minigames: path.join(DATA_DIR, 'minigames.json')
};

class DB {
  constructor() {
    this.jogadores = {};
    this.itens = { permanentes: [], mes: [], especiais: [] };
    this.minigames = [];
    this._queue = Promise.resolve();
  }

  async load() {
    await fs.mkdir(DATA_DIR, { recursive: true });
    this.jogadores = await this._read(FILES.jogadores, {});
    
    const itensLidos = await this._read(FILES.itens, { permanentes: [], mes: [], especiais: [] });
    this.itens = {
      permanentes: itensLidos.permanentes || [],
      mes: itensLidos.mes || [],
      especiais: itensLidos.especiais || []
    };
    
    this.minigames = await this._read(FILES.minigames, []);

    for (const id of Object.keys(this.jogadores)) {
      this.jogadores[id] = new Jogador(this.jogadores[id]);
    }
  }

  async _read(file, fallback) {
    try { return JSON.parse(await fs.readFile(file, 'utf-8')); }
    catch { return fallback; }
  }

  save() {
    this._queue = this._queue.then(async () => {
      const jogadoresRaw = {};
      for (const [id, j] of Object.entries(this.jogadores)) jogadoresRaw[id] = j.toJSON();

      await fs.writeFile(FILES.jogadores, JSON.stringify(jogadoresRaw, null, 2));
      await fs.writeFile(FILES.itens, JSON.stringify(this.itens, null, 2));
      await fs.writeFile(FILES.minigames, JSON.stringify(this.minigames, null, 2));
    });
    return this._queue;
  }

  getJogador(id) { return this.jogadores[id] || null; }

  getJogadorPorNome(username) {
    const alvo = username.toLowerCase();
    return Object.values(this.jogadores).find(j => j.username.toLowerCase() === alvo) || null;
  }

  criarJogador(username, passwordHash, isAdmin = false) {
    const id = crypto.randomUUID();
    this.jogadores[id] = new Jogador({
      id, username, passwordHash, isAdmin,
      bolsinha: 0, faltas: 0, mochila: [], historicoRPs: [], historicoItens: []
    });
    this.save();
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
    this.itens[tipo].push(item);
    this.save();
    return item;
  }

  updateItem(id, updates) {
    for (const tipo of ['permanentes', 'mes', 'especiais']) {
      const list = this.itens[tipo];
      const idx = list.findIndex(i => String(i.id) === String(id));
      if (idx !== -1) {
        Object.assign(list[idx], updates);
        this.save();
        return list[idx];
      }
    }
    return null;
  }

  deleteItem(id) {
    for (const tipo of ['permanentes', 'mes', 'especiais']) {
      const list = this.itens[tipo];
      const idx = list.findIndex(i => String(i.id) === String(id));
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
