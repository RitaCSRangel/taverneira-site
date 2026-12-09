const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { db } = require('../utils/db');
const loja = require('../utils/loja');
const { calcularOcupacaoMochila, podeComprar } = require('../utils/mochila');
const minigames = require('../utils/minigames');

const router = express.Router();
router.use(requireAuth);

router.get('/me', (req, res) => {
  res.json({ id: req.user.id, username: req.user.username, isAdmin: req.user.isAdmin });
});

router.get('/perfil', (req, res) => {
  const j = req.user;
  res.json({
    id: j.id, username: j.username, bolsinha: j.bolsinha, faltas: j.faltas,
    totalItens: j.mochila.length
  });
});

router.get('/historico', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const j = req.user;
  res.json({ rps: j.getUltimosRPs(limit), itens: j.getUltimosItens(limit) });
});

router.post('/rp', (req, res) => {
  const { valor, descricao, tipo } = req.body;
  const n = Number(valor);
  if (!Number.isFinite(n) || n <= 0) return res.status(400).json({ error: 'Valor inválido.' });
  if (!descricao || descricao.trim().length < 3) return res.status(400).json({ error: 'Descreva o motivo.' });

  const j = req.user;
  if (tipo === 'remove') {
    if (!j.removerRP(n, descricao)) return res.status(400).json({ error: 'Saldo insuficiente.' });
  } else {
    j.adicionarRP(n, descricao);
  }
  db.save();
  res.json({ ok: true, bolsinha: j.bolsinha });
});

router.get('/mochila', (req, res) => {
  const j = req.user;
  const { espacosOcupados, grupos } = calcularOcupacaoMochila(j.mochila);
  res.json({ itens: j.mochila, espacosOcupados, grupos, maxEspacos: 5 });
});

router.post('/mochila/usar', (req, res) => {
  const j = req.user;
  const { itemNome } = req.body;
  const entry = j.removerItem(itemNome);
  if (!entry) return res.status(404).json({ error: 'Item não encontrado na mochila.' });
  db.save();
  res.json({ ok: true, item: entry.item.nome, bolsinha: j.bolsinha });
});

router.get('/loja', (req, res) => {
  const todos = loja.getTodosItens();
  const mesAtual = new Date().getMonth() + 1;
  const j = req.user;

  // Função para verificar limite e adicionar a flag
  const processarItens = (itensArray) => {
    return (itensArray || []).map(item => {
      let limiteAtingido = false;
      if (item.limite && item.limite > 0) {
        // Conta quantos desse item o jogador tem na mochila
        const qtdAtual = j.mochila.filter(entry => entry.item.nome === item.nome).length;
        if (qtdAtual >= item.limite) {
          limiteAtingido = true;
        }
      }
      return { ...item, limiteAtingido };
    });
  };

  const itensMes = (todos.mes || []).filter(i => !i.mes || i.mes === mesAtual);
  
  res.json({ 
    permanentes: processarItens(todos.permanentes), 
    mes: processarItens(itensMes),
    especiais: processarItens(todos.especiais || [])
  });
});

router.post('/loja/comprar', (req, res) => {
  const j = req.user;
  const { itemId } = req.body;
  const item = loja.getItemPorId(itemId);
  if (!item) return res.status(404).json({ error: 'Item não encontrado.' });

  // Verificação de segurança do limite (servidor)
  if (item.limite && item.limite > 0) {
    const qtdAtual = j.mochila.filter(entry => entry.item.nome === item.nome).length;
    if (qtdAtual >= item.limite) {
      return res.status(400).json({ error: `Você já atingiu o limite máximo de ${item.limite} unidades deste item.` });
    }
  }

  const check = podeComprar(j, item);
  if (!check.permitido) return res.status(400).json({ error: check.mensagem });

  j.removerRP(item.preco, `Compra: ${item.nome}`);
  j.adicionarItem(item, 'compra própria');
  db.save();
  res.json({ ok: true, item: item.nome, saldo: j.bolsinha });
});

router.get('/minigames', (req, res) => res.json(minigames.listar()));

router.post('/minigames/jogar', (req, res) => {
  const { gameId, aposta } = req.body;
  const result = minigames.jogar(req.user.id, gameId, Number(aposta));
  if (result.erro) return res.status(400).json(result);
  res.json({ ...result, saldo: db.getJogador(req.user.id).bolsinha });
});

module.exports = router;
