const express = require('express');
const bcrypt = require('bcryptjs');
const { requireAdmin } = require('../middleware/auth');
const { db } = require('../utils/db');

const router = express.Router();
router.use(requireAdmin);

// Helper: converte bool com segurança (aceita true/"true"/1 e false/"false"/0)
function toBool(v) {
  return v === true || v === 'true' || v === 1 || v === '1';
}

router.get('/dashboard', (req, res) => {
  const jogadores = Object.values(db.jogadores).map(j => ({
    id: j.id, username: j.username, isAdmin: j.isAdmin,
    bolsinha: j.bolsinha, faltas: j.faltas,
    totalItens: j.mochila.length,
    ultimaAtividade: j.historicoRPs[j.historicoRPs.length - 1]?.data || null
  }));
  const totalRP = jogadores.reduce((s, j) => s + j.bolsinha, 0);
  const totalItens = jogadores.reduce((s, j) => s + j.totalItens, 0);
  res.json({
    jogadores,
    resumo: { totalJogadores: jogadores.length, totalRP, totalItens }
  });
});

router.post('/players', async (req, res) => {
  const { username, password, isAdmin } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
  if (db.getJogadorPorNome(username)) return res.status(409).json({ error: 'Este usuário já existe.' });

  const hash = await bcrypt.hash(password, 10);
  db.criarJogador(username, hash, toBool(isAdmin));
  res.json({ ok: true });
});

router.post('/players/:id/admin', (req, res) => {
  const j = db.getJogador(req.params.id);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  j.isAdmin = toBool(req.body.isAdmin);
  db.save();
  res.json({ ok: true, id: j.id, username: j.username, isAdmin: j.isAdmin });
});

router.delete('/players/:id', (req, res) => {
  const idParaExcluir = req.params.id;
  
  if (idParaExcluir === req.user.id) {
    return res.status(400).json({ error: 'Você não pode excluir a sua própria conta de Mestre.' });
  }

  if (!db.jogadores[idParaExcluir]) {
    return res.status(404).json({ error: 'Jogador não encontrado.' });
  }

  delete db.jogadores[idParaExcluir];
  db.save();
  res.json({ ok: true });
});

router.get('/transactions', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const todas = [];

  Object.values(db.jogadores).forEach(j => {
    j.historicoRPs.forEach(t => {
      todas.push({ ...t, username: j.username, userId: j.id });
    });
  });

  todas.sort((a, b) => new Date(b.data) - new Date(a.data));
  res.json(todas.slice(0, limit));
});

router.post('/rp', (req, res) => {
  const { userId, valor, motivo, tipo } = req.body;
  const j = db.getJogador(userId);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) return res.status(400).json({ error: 'Valor inválido.' });
  if (tipo === 'remove') {
    if (!j.removerRP(n, motivo || 'Remoção (admin)'))
      return res.status(400).json({ error: 'Saldo insuficiente.' });
  } else {
    j.adicionarRP(n, motivo || 'Adição (admin)');
  }
  db.save();
  res.json({ ok: true, bolsinha: j.bolsinha });
});

router.post('/faltas', (req, res) => {
  const { userId, delta } = req.body;
  const j = db.getJogador(userId);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  j.faltas = Math.max(0, j.faltas + Number(delta || 1));
  db.save();
  res.json({ ok: true, faltas: j.faltas });
});

router.get('/itens', (req, res) => res.json(db.getTodosItens()));

router.post('/itens', (req, res) => {
  const { tipo, nome, preco, tipoItem, descricao, restricoes, peso, tag, mes, limite } = req.body;
  
  // CORREÇÃO AQUI: Verifica se o preço foi enviado, em vez de checar se é 0.
  // O "isNaN" garante que se mandarem texto sem ser número, a gente bloqueia.
  if (!nome || preco === undefined || preco === null || preco === '' || isNaN(Number(preco))) {
    return res.status(400).json({ error: 'Nome e preço válido são obrigatórios.' });
  }
  
  if (!['permanentes', 'mes', 'especiais'].includes(tipo)) return res.status(400).json({ error: 'Tipo inválido.' });

  const item = {
    nome, preco: Number(preco),
    tipo: tipoItem || 'geral',
    descricao: descricao || '', restricoes: restricoes || null,
    peso: peso || 'normal', tag: tag || null,
    mes: tipo === 'mes' ? Number(mes) : null,
    limite: limite ? Number(limite) : null
  };
  db.addItem(item, tipo);
  res.json({ ok: true, item });
});

router.put('/itens/:id', (req, res) => {
  const updates = req.body;
  if (updates.limite !== undefined) updates.limite = updates.limite ? Number(updates.limite) : null;
  if (updates.preco !== undefined) updates.preco = Number(updates.preco);

  const updated = db.updateItem(req.params.id, updates);
  if (!updated) return res.status(404).json({ error: 'Item não encontrado.' });
  res.json({ ok: true, item: updated });
});

router.delete('/itens/:id', (req, res) => {
  if (!db.deleteItem(req.params.id)) return res.status(404).json({ error: 'Item não encontrado.' });
  res.json({ ok: true });
});

module.exports = router;
