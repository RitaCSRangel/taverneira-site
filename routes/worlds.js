const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { requireAdmin } = require('../middleware/auth');
const { db } = require('../utils/db');

const router = express.Router();
router.use(requireAdmin);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', 'public', 'uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, crypto.randomUUID() + ext);
  }
});
const upload = multer({ storage: storage });

router.post('/', (req, res) => {
  const { nome, descricao } = req.body;
  if (!nome) return res.status(400).json({ error: 'Nome é obrigatório.' });
  
  const id = crypto.randomUUID();
  db.mundos[id] = {
    id, nome, descricao: descricao || '', capa: null,
    personagens: [], locais: [], faccoes: [], lendas: [],
    mapa: { imagem: null, pins: [] }, linhaTempo: [], campanhas: []
  };
  db.save();
  res.json({ ok: true, mundo: db.mundos[id] });
});

router.get('/', (req, res) => {
  res.json(Object.values(db.mundos).map(m => ({ id: m.id, nome: m.nome, descricao: m.descricao, capa: m.capa })));
});

router.get('/:id', (req, res) => {
  const mundo = db.mundos[req.params.id];
  if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado.' });
  res.json(mundo);
});

router.put('/:id', (req, res) => {
  const mundo = db.mundos[req.params.id];
  if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado.' });
  Object.assign(mundo, req.body, { id: req.params.id });
  db.save();
  res.json({ ok: true });
});

// NOVO: Upload genérico de imagem (usado para os personagens)
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
  res.json({ ok: true, url: '/uploads/' + req.file.filename });
});

// Rotas antigas de upload (mantidas por compatibilidade)
router.post('/:id/upload', upload.single('mapa'), (req, res) => {
  const mundo = db.mundos[req.params.id];
  if (!mundo || !req.file) return res.status(400).json({ error: 'Erro no upload.' });
  mundo.mapa.imagem = '/uploads/' + req.file.filename;
  db.save();
  res.json({ ok: true, url: mundo.mapa.imagem });
});

router.post('/:id/upload-capa', upload.single('capa'), (req, res) => {
  const mundo = db.mundos[req.params.id];
  if (!mundo || !req.file) return res.status(400).json({ error: 'Erro no upload.' });
  mundo.capa = '/uploads/' + req.file.filename;
  db.save();
  res.json({ ok: true, url: mundo.capa });
});

module.exports = router;
