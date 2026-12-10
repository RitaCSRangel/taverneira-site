const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

const uploadDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

router.use(requireAdmin);

router.get('/', async (req, res) => res.json(await db.getMundos()));
router.get('/:id', async (req, res) => {
  const m = await db.getMundoPorId(req.params.id);
  if (!m) return res.status(404).json({ error: 'Mundo não encontrado' });
  res.json(m);
});

router.post('/', async (req, res) => {
  const { nome, ...dados } = req.body;
  const id = await db.criarMundo(nome, dados);
  res.json({ id, success: true });
});

router.put('/:id', async (req, res) => {
  const { nome, ...dados } = req.body;
  await db.atualizarMundo(req.params.id, nome, dados);
  res.json({ success: true });
});

router.delete('/:id', async (req, res) => {
  await db.deletarMundo(req.params.id);
  res.json({ success: true });
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem enviada' });
  res.json({ url: `/uploads/${req.file.filename}` });
});

module.exports = router;