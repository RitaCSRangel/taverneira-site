const express = require('express');
const router = express.Router();
const { db } = require('../utils/db');
const { requireAuth } = require('./auth');

router.get('/me', requireAuth, (req, res) => res.json(req.user));
router.get('/perfil', requireAuth, async (req, res) => {
  const mochila = await db.getMochila(req.user.id);
  res.json({ bolsinha: req.user.bolsinha, faltas: req.user.faltas, totalItens: mochila.length });
});

router.post('/rp', requireAuth, async (req, res) => {
  const { valor, descricao, tipo } = req.body;
  try {
    const novoSaldo = await db.ajustarRP(req.user.id, valor, tipo, descricao);
    res.json({ bolsinha: novoSaldo });
  } catch (e) { res.status(500).json({ error: 'Erro ao ajustar RP' }); }
});

router.get('/historico', requireAuth, async (req, res) => {
  const limit = req.query.limit || 25;
  const [rps] = await db.pool.execute('SELECT * FROM transacoes WHERE jogador_id = ? ORDER BY data DESC LIMIT ?', [req.user.id, String(limit)]);
  res.json({ rps: rps, itens: [] }); // 'itens' vazio para não quebrar seu dashboard
});

router.get('/mochila', requireAuth, async (req, res) => {
  const items = await db.getMochila(req.user.id);
  const grupos = { normal: {}, pesado: {}, leve: {} };
  items.forEach(i => {
    const cat = i.peso === 'pesado' ? 'pesado' : i.peso === 'leve' ? 'leve' : 'normal';
    if (!grupos[cat][i.nome]) grupos[cat][i.nome] = { qtd: 0, item: i };
    grupos[cat][i.nome].qtd++;
  });
  res.json({ espacosOcupados: items.length, maxEspacos: 5, grupos });
});

router.post('/mochila/usar', requireAuth, async (req, res) => {
  await db.removeItemMochilaPorNome(req.user.id, req.body.itemNome);
  res.json({ success: true });
});

router.get('/loja', requireAuth, async (req, res) => {
  const itens = await db.getItens();
  const resData = { permanentes: [], especiais: [], mes: [] };
  itens.forEach(i => {
    if (i.tipo === 'especial') resData.especiais.push(i);
    else if (i.tipo === 'mes') resData.mes.push(i);
    else resData.permanentes.push(i);
  });
  res.json(resData);
});

router.post('/loja/comprar', requireAuth, async (req, res) => {
  const { itemId } = req.body;
  const [item] = await db.pool.execute('SELECT * FROM itens WHERE id = ?', [itemId]);
  if (!item[0] || req.user.bolsinha < item[0].preco) return res.status(400).json({ error: 'Saldo insuficiente' });
  
  await db.ajustarRP(req.user.id, item[0].preco, 'remove', `Comprou: ${item[0].nome}`);
  await db.addItemMochila(req.user.id, itemId);
  res.json({ success: true });
});

module.exports = router;