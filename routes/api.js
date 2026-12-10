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
  const limit = parseInt(req.query.limit) || 25;
  const [rps] = await db.pool.execute('SELECT * FROM transacoes WHERE jogador_id = ? ORDER BY data DESC LIMIT ?', [req.user.id, limit]);
  res.json({ rps: rps, itens: [] }); 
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
  
  for (let i of itens) {
    // Verifica se o jogador já atingiu o limite de compra deste item
    if (i.limite) {
      const qtdAtual = await db.contarItensJogador(req.user.id, i.id);
      i.limiteAtingido = qtdAtual >= i.limite;
    } else {
      i.limiteAtingido = false;
    }

    if (i.tipo === 'especial') resData.especiais.push(i);
    else if (i.tipo === 'mes') resData.mes.push(i);
    else resData.permanentes.push(i);
  }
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

// Minigames básicos apenas para o painel não quebrar
router.get('/minigames', requireAuth, (req, res) => {
  res.json([{ id: 'dados', nome: 'Dados da Sorte', descricao: 'Aposte e tente a sorte.', minAposta: 10, maxAposta: 100 }]);
});

router.post('/minigames/jogar', requireAuth, async (req, res) => {
  const { aposta } = req.body;
  if (req.user.bolsinha < aposta) return res.status(400).json({ error: 'Saldo insuficiente' });
  const ganhou = Math.random() > 0.5;
  if (ganhou) {
    await db.ajustarRP(req.user.id, aposta, 'add', `Ganhou no Minigame`);
    res.json({ ganhou: true, mensagem: `Você ganhou ${aposta} RPs!` });
  } else {
    await db.ajustarRP(req.user.id, aposta, 'remove', `Perdeu no Minigame`);
    res.json({ ganhou: false, mensagem: `Você perdeu ${aposta} RPs.` });
  }
});

module.exports = router;