const express = require('express');
const bcrypt = require('bcryptjs');
const { requireAdmin } = require('../middleware/auth');
const { db } = require('../utils/db');

const router = express.Router();
router.use(requireAdmin);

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
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Você não pode excluir a sua própria conta.' });
  }
  if (!db.jogadores[req.params.id]) {
    return res.status(404).json({ error: 'Jogador não encontrado.' });
  }
  delete db.jogadores[req.params.id];
  db.save();
  res.json({ ok: true });
});

// --- LIVRO CAIXA ---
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

// NOVO: Excluir transação do Livro Caixa
router.delete('/transactions/:userId/:data', (req, res) => {
  const { userId, data } = req.params;
  const j = db.getJogador(userId);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });

  const decodedData = decodeURIComponent(data);
  const initialLen = j.historicoRPs.length;
  
  // Filtra a transação com a data exata
  j.historicoRPs = j.historicoRPs.filter(t => t.data !== decodedData);

  if (j.historicoRPs.length === initialLen) {
    return res.status(404).json({ error: 'Transação não encontrada.' });
  }
  
  db.save();
  res.json({ ok: true });
});

// --- INVENTÁRIO (Mochila) ---
router.get('/players/:id/inventory', (req, res) => {
  const j = db.getJogador(req.params.id);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  res.json({ mochila: j.mochila, itensDisponiveis: db.getTodosItens() });
});

// NOVO: Adicionar item à mochila via Admin
router.post('/players/:id/inventory', (req, res) => {
  const { itemId } = req.body;
  const j = db.getJogador(req.params.id);
  const item = db.getItemPorId(itemId);
  
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  if (!item) return res.status(404).json({ error: 'Item não encontrado no catálogo.' });

  j.adicionarItem(item, 'Admin (Mestre)');
  db.save();
  res.json({ ok: true, mochila: j.mochila });
});

// NOVO: Remover item da mochila via Admin
router.post('/players/:id/inventory/remove', (req, res) => {
  const { itemName } = req.body;
  const j = db.getJogador(req.params.id);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });

  const entry = j.removerItem(itemName);
  if (!entry) return res.status(404).json({ error: 'Item não encontrado na mochila.' });

  db.save();
  res.json({ ok: true, mochila: j.mochila });
});

// --- RP E FALTAS ---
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

// --- ITENS ---
router.get('/itens', (req, res) => res.json(db.getTodosItens()));

router.post('/itens', (req, res) => {
  const { tipo, nome, preco, tipoItem, descricao, restricoes, peso, tag, mes, limite } = req.body;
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
