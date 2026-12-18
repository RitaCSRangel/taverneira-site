const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

// ==========================================
// CONFIGURAÇÃO DE UPLOAD (MULTER)
// ==========================================
const baseDir = process.env.DATA_DIR || path.join(__dirname, '../data');
const uploadDir = path.join(baseDir, 'uploads');

if (!fs.existsSync(uploadDir)) {
  try {
    fs.mkdirSync(uploadDir, { recursive: true });
    console.log('📂 Pasta de uploads criada em:', uploadDir);
  } catch (e) {
    console.error('❌ ERRO CRÍTICO: Não foi possível criar a pasta de uploads.', e);
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

const uploadMiddleware = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      console.error('❌ ERRO NO MULTER (Upload):', err);
      return res.status(500).json({ error: 'Falha ao salvar imagem: ' + err.message });
    }
    next();
  });
};

// Todas as rotas abaixo exigem Admin
router.use(requireAdmin);

// ==========================================
// ROTAS DO SISTEMA (MODELO RELACIONAL)
// ==========================================

// LISTAR MUNDOS (Retorna só o básico para os cards)
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.pool.execute('SELECT id, nome, descricao, capa FROM mundos');
    res.json(rows); 
  } catch (error) {
    console.error('Erro ao listar mundos:', error);
    res.status(500).json({ error: 'Erro ao carregar mundos.' });
  }
});

// BUSCAR UM MUNDO COMPLETO (Monta o JSON para o frontend)
router.get('/:id', async (req, res) => {
  try {
    const mundo = await db.getMundoCompleto(req.params.id);
    if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(mundo);
  } catch (error) {
    console.error('Erro ao buscar mundo:', error);
    res.status(500).json({ 
      error: 'Erro ao carregar o mundo.',
      detalhes: error.message
    });
  }
});

// CRIAR MUNDO
router.post('/', async (req, res) => {
  try {
    const { nome, descricao, capa } = req.body;
    if (!nome) return res.status(400).json({ error: 'O nome do mundo é obrigatório.' });
    
    const [result] = await db.pool.execute(
      'INSERT INTO mundos (nome, descricao, capa) VALUES (?, ?, ?)',
      [nome, descricao || '', capa || '']
    );
    
    res.json({ id: result.insertId, success: true });
  } catch (error) {
    console.error('❌ ERRO AO CRIAR MUNDO:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um mundo com esse nome. Escolha outro.' });
    }
    res.status(500).json({ error: 'Erro interno ao criar o mundo.' });
  }
});

// ATUALIZAR MUNDO (O "Sync" que distribui o JSON nas tabelas)
router.put('/:id', async (req, res) => {
  try {
    await db.syncMundoCompleto(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('❌ ERRO AO ATUALIZAR MUNDO NO BANCO:', error);
    res.status(500).json({ error: 'Erro interno ao salvar o mundo.' });
  }
});

// DELETAR MUNDO
router.delete('/:id', async (req, res) => {
  try {
    await db.pool.execute('DELETE FROM mundos WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Erro ao deletar mundo:', error);
    res.status(500).json({ error: 'Erro ao deletar o mundo.' });
  }
});

// ==========================================
// ROTAS DE UPLOAD DE IMAGEM
// ==========================================
const uploadHandler = (req, res) => {
  try {
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'Nenhuma imagem enviada.' });
    res.json({ url: `/uploads/${req.files[0].filename}` });
  } catch (error) {
    console.error('Erro no upload:', error);
    res.status(500).json({ error: 'Erro ao processar a imagem.' });
  }
};

router.post('/upload', uploadMiddleware, uploadHandler);
router.post('/:id/upload', uploadMiddleware, uploadHandler);

// ==========================================
// NOVAS ROTAS: LOCAIS E QUESTS
// ==========================================

// Buscar locais do mundo
router.get('/:mundoId/locais', async (req, res) => {
  try {
    const [rows] = await db.pool.execute(
      'SELECT * FROM locais WHERE mundo_id = ? ORDER BY tipo DESC, nome ASC', 
      [req.params.mundoId]
    );
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Criar novo local
router.post('/:mundoId/locais', async (req, res) => {
  const { nome, tipo, principalId, x, y } = req.body;
  if (!nome || !['principal', 'interesse'].includes(tipo)) return res.status(400).json({ error: 'Dados inválidos' });
  if (tipo === 'interesse' && !principalId) return res.status(400).json({ error: 'Ponto de interesse precisa de um principal' });

  try {
    const [result] = await db.pool.execute(
      `INSERT INTO locais (mundo_id, nome, tipo, principal_id, x, y) VALUES (?, ?, ?, ?, ?, ?)`,
      [req.params.mundoId, nome, tipo, tipo === 'interesse' ? principalId : null, x || null, y || null]
    );
    res.json({ id: result.insertId });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Atualizar local existente
router.put('/locais/:id', async (req, res) => {
  const { nome, tipo, principalId, x, y } = req.body;
  if (tipo === 'interesse' && !principalId) return res.status(400).json({ error: 'Selecione o local principal' });

  try {
    await db.pool.execute(
      `UPDATE locais SET nome = ?, tipo = ?, principal_id = ?, x = ?, y = ? WHERE id = ?`,
      [nome, tipo, tipo === 'interesse' ? principalId : null, x || null, y || null, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Reordenar Quests (Drag & Drop)
router.post('/:mundoId/quests/reorder', async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'ids inválido' });

  try {
    const conn = await db.pool.getConnection();
    try {
      await conn.beginTransaction();
      for (let i = 0; i < ids.length; i++) {
        await conn.execute(
          `UPDATE quests SET ordem = ? WHERE id = ? AND mundo_id = ?`,
          [i, ids[i], req.params.mundoId]
        );
      }
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ==========================================
// TABELAS DE ROLAGEM (tabelas_gerador)
// ==========================================
router.get('/tabelas', async (req, res) => {
  try {
    const [rows] = await db.pool.execute(
      'SELECT id, categoria, valor FROM tabelas_gerador ORDER BY categoria ASC, id ASC'
    );

    const map = {};
    rows.forEach(r => {
      if (!map[r.categoria]) map[r.categoria] = [];
      map[r.categoria].push(r.valor);
    });

    const tabelas = Object.entries(map).map(([nome, entradas]) => ({
      nome,
      entradas: entradas.map(texto => ({ texto }))
    }));

    res.json({ tabelas, rows });
  } catch (err) {
    console.error('Erro ao buscar tabelas:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;