const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

// No topo do arquivo, substitua a configuração do multer por esta:
const baseDir = process.env.DATA_DIR || path.join(__dirname, '..');
const uploadDir = path.join(baseDir, 'imagens_mundos');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });

const uploadMiddleware = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      console.error('❌ ERRO NO MULTER:', err);
      return res.status(500).json({ error: 'Falha ao salvar imagem: ' + err.message });
    }
    next();
  });
};

router.use(requireAdmin);

router.get('/', async (req, res) => {
  try { res.json(await db.getMundos()); } 
  catch (error) { res.status(500).json({ error: 'Erro ao carregar mundos.' }); }
});

router.get('/:id', async (req, res) => {
  try {
    const mundo = await db.getMundoPorId(req.params.id);
    if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(mundo);
  } catch (error) { res.status(500).json({ error: 'Erro ao carregar o mundo.' }); }
});

router.post('/', async (req, res) => {
  try {
    const { nome, ...dados } = req.body;
    const id = await db.criarMundo(nome, dados);
    res.json({ id, success: true });
  } catch (error) { 
    if (error.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Já existe um mundo com esse nome.' });
    res.status(500).json({ error: 'Erro ao criar o mundo.' }); 
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { nome, ...dados } = req.body;
    await db.atualizarMundo(req.params.id, nome, dados);
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: 'Erro ao salvar o mundo.' }); }
});

router.delete('/:id', async (req, res) => {
  try { await db.deletarMundo(req.params.id); res.json({ success: true }); } 
  catch (error) { res.status(500).json({ error: 'Erro ao deletar.' }); }
});

const uploadHandler = (req, res) => {
  if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'Nenhuma imagem.' });
  res.json({ url: `/uploads/${req.files[0].filename}` });
};

router.post('/upload', uploadMiddleware, uploadHandler);
router.post('/:id/upload', uploadMiddleware, uploadHandler);

module.exports = router;