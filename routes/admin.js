const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

router.use(requireAdmin);

router.get('/dashboard', async (req, res) => {
  res.json(await db.getDashboardAdmin());
});

router.get('/transactions', async (req, res) => {
  res.json(await db.getTransacoesAdmin());
});

router.delete('/transactions/:userId/:dataUrl', async (req, res) => {
  await db.pool.execute('DELETE FROM transacoes WHERE id = ?', [req.params.dataUrl]);
  res.json({ success: true });
});

router.post('/players', async (req, res) => {
  const { username, password, isAdmin } = req.body;
  try {
    const hash = await bcrypt.hash(password, 10);
    await db.criarJogador(username, hash, isAdmin ? 1 : 0);
    res.json({ success: true });
  } catch (e) { res.status(400).json({ error: 'Nome já existe' }); }
});

router.delete('/players/:userId', async (req, res) => {
  await db.deletarJogador(req.params.userId);
  res.json({ success: true });
});

router.post('/players/:userId/admin', async (req, res) => {
  await db.toggleAdmin(req.params.userId, req.body.isAdmin ? 1 : 0);
  res.json({ success: true });
});

router.post('/rp', async (req, res) => {
  const { userId, valor, motivo, tipo } = req.body;
  await db.ajustarRP(userId, Number(valor), tipo, motivo);
  res.json({ success: true });
});

router.post('/faltas', async (req, res) => {
  await db.registrarFalta(req.body.userId, Number(req.body.delta));
  res.json({ success: true });
});

// Inventário no painel Admin
router.get('/players/:userId/inventory', async (req, res) => {
  const mochila = await db.getMochila(req.params.userId);
  const itens = await db.getItens();
  res.json({ mochila: mochila.map(i => ({ item: i })), itensDisponiveis: { permanentes: itens } });
});

router.post('/players/:userId/inventory', async (req, res) => {
  await db.addItemMochila(req.params.userId, req.body.itemId);
  const mochila = await db.getMochila(req.params.userId);
  res.json({ mochila: mochila.map(i => ({ item: i })) });
});

router.post('/players/:userId/inventory/remove', async (req, res) => {
  await db.removeItemMochilaPorNome(req.params.userId, req.body.itemName);
  const mochila = await db.getMochila(req.params.userId);
  res.json({ mochila: mochila.map(i => ({ item: i })) });
});

// Gestão de itens da loja
router.get('/itens', async (req, res) => {
  const itens = await db.getItens();
  res.json({ permanentes: itens.filter(i => i.tipo === 'permanente'), especiais: itens.filter(i => i.tipo === 'especial'), mes: itens.filter(i => i.tipo === 'mes') });
});

router.post('/itens', async (req, res) => {
  await db.criarItem(req.body);
  res.json({ success: true });
});

router.put('/itens/:id', async (req, res) => {
  await db.editarItem(req.params.id, req.body);
  res.json({ success: true });
});

router.delete('/itens/:id', async (req, res) => {
  await db.deletarItem(req.params.id);
  res.json({ success: true });
});

module.exports = router;