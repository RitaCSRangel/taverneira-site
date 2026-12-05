const express = require('express');
const { requireAdmin } = require('../middleware/auth');
const { db } = require('../utils/db');

const router = express.Router();
router.use(requireAdmin);

router.get('/dashboard', (req, res) => {
  const jogadores = Object.values(db.jogadores).map(j => ({
    id: j.id, username: j.username, bolsinha: j.bolsinha, faltas: j.faltas,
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

// NOVO: Extrato global (últimas transações de todos os jogadores)
router.get('/transactions', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const todas = [];
  
  Object.values(db.jogadores).forEach(j => {
    j.historicoRPs.forEach(t => {
      todas.push({ ...t, username: j.username, userId: j.id });
    });
  });
  
  // Ordena da mais recente para a mais antiga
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

router.post('/dar-item', (req, res) => {
  const { userId, itemId } = req.body;
  const j = db.getJogador(userId);
  const item = db.getItemPorId(itemId);
  if (!j) return res.status(404).json({ error: 'Jogador não encontrado.' });
  if (!item) return res.status(404).json({ error: 'Item não encontrado.' });
  j.adicionarItem(item, `presente de ${req.user.username}`);
  db.save();
  res.json({ ok: true });
});

router.get('/itens', (req, res) => res.json(db.getTodosItens()));

router.post('/itens', (req, res) => {
  const { tipo, nome, preco, tipoItem, descricao, restricoes, peso, tag, mes } = req.body;
  if (!nome || !preco) return res.status(400).json({ error: 'Nome e preço são obrigatórios.' });
  if (!['permanentes', 'mes', 'especiais'].includes(tipo)) return res.status(400).json({ error: 'Tipo inválido.' });
  
  const item = {
    nome, preco: Number(preco),
    tipo: tipoItem || 'geral',
    descricao: descricao || '', restricoes: restricoes || null,
    peso: peso || 'normal', tag: tag || null,
    mes: tipo === 'mes' ? Number(mes) : null
  };
  db.addItem(item, tipo);
  res.json({ ok: true, item });
});

router.put('/itens/:id', (req, res) => {
  const updated = db.updateItem(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Item não encontrado.' });
  res.json({ ok: true, item: updated });
});

router.delete('/itens/:id', (req, res) => {
  if (!db.deleteItem(req.params.id)) return res.status(404).json({ error: 'Item não encontrado.' });
  res.json({ ok: true });
});

module.exports = router;
