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

  // NOVA LÓGICA: Conta apenas os nomes únicos de itens em cada categoria
  let totalPilhas = 0;
  for (const cat of ['normal', 'pesado', 'leve']) {
    totalPilhas += Object.keys(grupos[cat]).length;
  }

  res.json({ espacosOcupados: totalPilhas, maxEspacos: 5, grupos });
});

router.post('/mochila/usar', requireAuth, async (req, res) => {
  await db.removeItemMochilaPorNome(req.user.id, req.body.itemNome);
  res.json({ success: true });
});

router.get('/loja', requireAuth, async (req, res) => {
  const itens = await db.getItens();
  const resData = { permanentes: [], especiais: [], mes: [] };
  
  // Pega o mês atual do sistema (1 = Janeiro, 12 = Dezembro)
  const mesAtual = new Date().getMonth() + 1;

  for (let i of itens) {
    // 1. REGRA DO LIMITE: Se o limite for NULL, o máximo permitido é 1.
    const maxPermitido = i.limite !== null ? i.limite : 1;
    const qtdAtual = await db.contarItensJogador(req.user.id, i.id);
    i.limiteAtingido = qtdAtual >= maxPermitido;

    // 2. SEPARAÇÃO E FILTRO DO MÊS
    if (i.tipo === 'especial') {
      resData.especiais.push(i);
    } else if (i.tipo === 'mes') {
      // A MÁGICA DO MÊS ACONTECE AQUI: Só envia se o mês do item for igual ao mês atual
      if (i.mes == mesAtual) {
        resData.mes.push(i);
      }
    } else {
      resData.permanentes.push(i);
    }
  }
  
  res.json(resData);
});

router.post('/loja/comprar', requireAuth, async (req, res) => {
  const { itemId } = req.body;
  
  // 1. Busca o item no banco
  const [item] = await db.pool.execute('SELECT * FROM itens WHERE id = ?', [itemId]);
  const itemData = item[0];
  
  if (!itemData) return res.status(400).json({ error: 'Item não encontrado.' });

  // 2. Verifica o limite na mochila
  const qtdAtual = await db.contarItensJogador(req.user.id, itemId);
  const maxPermitido = itemData.limite !== null ? itemData.limite : 1;
  
  if (qtdAtual >= maxPermitido) {
    return res.status(400).json({ error: 'Você já atingiu o limite de compra deste item.' });
  }

  // 3. Verifica se tem saldo
  if (req.user.bolsinha < itemData.preco) {
    return res.status(400).json({ error: 'Saldo insuficiente.' });
  }
  
  // 4. Executa a compra (desconta RP e adiciona na mochila)
  await db.ajustarRP(req.user.id, itemData.preco, 'remove', `Comprou: ${itemData.nome}`);
  await db.addItemMochila(req.user.id, itemId);
  
  res.json({ success: true });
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

router.get('/gerador/tabelas', requireAuth, async (req, res) => {
  try {
    const [nomes] = await db.pool.execute('SELECT nome FROM Nomes_humanos');
    const [gerador] = await db.pool.execute('SELECT categoria, valor FROM tabelas_gerador');
    
    // Agrupa as categorias do gerador
    const categorias = {};
    gerador.forEach(g => {
      if (!categorias[g.categoria]) categorias[g.categoria] = [];
      categorias[g.categoria].push(g.valor);
    });

    // Adiciona os nomes humanos à categoria 'Nome'
    categorias['Nome'] = nomes.map(n => n.nome);

    res.json(categorias);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao carregar tabelas do gerador' });
  }
});

module.exports = router;