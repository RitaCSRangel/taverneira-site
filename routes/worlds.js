const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

// Configuração de Upload de Imagens
const uploadDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

router.use(requireAdmin);

router.get('/', async (req, res) => {
  const mundos = await db.getMundos();
  res.json(mundos.map(m => ({ ...m, dados: JSON.parse(m.dados) })));
});

router.post('/', async (req, res) => {
  const { nome, dados } = req.body;
  await db.salvarMundo(nome, dados);
  res.json({ success: true });
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Sem imagem' });
  const newPath = req.file.path + path.extname(req.file.originalname);
  fs.renameSync(req.file.path, newPath);
  res.json({ url: `/uploads/${req.file.filename}${path.extname(req.file.originalname)}` });
});

module.exports = router;