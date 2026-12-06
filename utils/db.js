const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { Jogador } = require('./jogador');

// Em produção usa DATA_DIR (montado pelo Fly Volume em /data).
// Em dev, cai no ./data local.
const DATA_DIR =
  process.env.DATA_DIR ||
  (process.env.NODE_ENV === 'production'
    ? '/data'
    : path.join(__dirname, '..', 'data'));

// Arquivos de seed (fora do volume, "assados" na imagem Docker)
const SEED_DIR = path.join(__dirname, '..', 'assets');
const SEED_FILES = {
  itens: path.join(SEED_DIR, 'itens.seed.json')
};

const FILES = {
  jogadores: path.join(DATA_DIR, 'jogadores.json'),
  itens:     path.join(DATA_DIR, 'itens.json'),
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
    // 1) Garante que o diretório existe (cria ./data em dev, /data já existe em prod)
    await fs.mkdir(DATA_DIR, { recursive: true });

    // 2) Em produção, avisa alto se o volume não foi montado
    if (process.env.NODE_ENV === 'production' && process.env.DATA_DIR) {
      try {
        await fs.access(process.env.DATA_DIR);
      } catch {
        console.error(`⚠️  [db] Volume NÃO montado em ${process.env.DATA_DIR}! Dados serão perdidos.`);
      }
    }

    // 3) Seed de itens na primeira execução (volume vazio)
    if (!(await this._exists(FILES.itens)) && (await this._exists(SEED_FILES.itens))) {
      try {
        await fs.copyFile(SEED_FILES.itens, FILES.itens);
        console.log('[db] itens.json inicializado a partir do seed.');
      } catch (err) {
        console.error('[db] falha ao copiar seed de itens:', err);
      }
    }

    // 4) Carrega os dados
    this.jogadores = await this._read(FILES.jogadores, {});

    const itensLidos = await this._read(FILES.itens, { permanentes: [], mes: [], especiais: [] });
    this.itens = {
      permanentes: itensLidos.permanentes || [],
      mes:         itensLidos.mes         || [],
      especiais:   itensLidos.especiais   || []
    };

    this.minigames = await this._read(FILES.minigames, []);

    for (const id of Object.keys(this.jogadores)) {
      this.jogadores[id] = new Jogador(this.jogadores[id]);
    }

    console.log(`[db] carregado de ${DATA_DIR} — ${Object.keys(this.jogadores).length} jogador(es).`);
  }

  async _exists(file) {
    try { await fs.access(file); return true; } catch { return false; }
  }

  async _read(file, fallback) {
    try {
      return JSON.parse(await fs.readFile(file, 'utf-8'));
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.error(`[db._read] erro lendo ${file}:`, err);
        throw err; // não mascara corrupção / permissão
      }
      return fallback; // primeira execução, ok
    }
  }

  async _writeAtomic(file, data) {
    const tmp = file + '.tmp';
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, file);
  }

  save() {
    const run = this._queue.then(async () => {
      const jogadoresRaw = {};
      for (const [id, j] of Object.entries(this.jogadores)) {
        jogadoresRaw[id] = j.toJSON();
      }

      await this._writeAtomic(FILES.jogadores, JSON.stringify(jogadoresRaw, null, 2));
      await this._writeAtomic(FILES.itens,     JSON.stringify(this.itens,     null, 2));
      await this._writeAtomic(FILES.minigames, JSON.stringify(this.minigames, null, 2));
    });

    // Quem não dá await em save() não derruba o processo (só loga).
    // Quem dá await ainda recebe a rejeição.
    this._queue = run.catch((err) => {
      console.error(`[db.save] falha ao gravar em ${DATA_DIR}:`, err);
    });

    return run;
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
      mes:         this.itens.mes         || [],
      especiais:   this.itens.especiais   || []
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
