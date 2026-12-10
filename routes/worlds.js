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

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Todas as rotas exigem Admin
router.use(requireAdmin);

// LISTAR MUNDOS
router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos); // Envia um Array puro, consertando o erro .map() no frontend
  } catch (error) {
    console.error('Erro ao listar mundos:', error);
    res.status(500).json({ error: 'Erro ao carregar mundos.' });
  }
});

// BUSCAR UM MUNDO
router.get('/:id', async (req, res) => {
  try {
    const mundo = await db.getMundoPorId(req.params.id);
    if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(mundo);
  } catch (error) {
    console.error('Erro ao buscar mundo:', error);
    res.status(500).json({ error: 'Erro ao carregar o mundo.' });
  }
});

// CRIAR MUNDO
router.post('/', async (req, res) => {
  try {
    const { nome, ...dados } = req.body;
    if (!nome) return res.status(400).json({ error: 'O nome do mundo é obrigatório.' });
    
    const id = await db.criarMundo(nome, dados);
    res.json({ id, success: true });
  } catch (error) {
    console.error('❌ ERRO AO CRIAR MUNDO NO BANCO:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um mundo com esse nome. Escolha outro.' });
    }
    res.status(500).json({ error: 'Erro interno ao criar o mundo.' });
  }
});

// ATUALIZAR MUNDO (Salvar alterações)
router.put('/:id', async (req, res) => {
  try {
    const { nome, ...dados } = req.body;
    if (!nome) return res.status(400).json({ error: 'O nome do mundo é obrigatório.' });
    
    await db.atualizarMundo(req.params.id, nome, dados);
    res.json({ success: true });
  } catch (error) {
    console.error('❌ ERRO AO ATUALIZAR MUNDO NO BANCO:', error);
    res.status(500).json({ error: 'Erro interno ao salvar o mundo.' });
  }
});

// DELETAR MUNDO
router.delete('/:id', async (req, res) => {
  try {
    await db.deletarMundo(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Erro ao deletar mundo:', error);
    res.status(500).json({ error: 'Erro ao deletar o mundo.' });
  }
});

// UPLOAD DE IMAGEM (Aceita com ou sem ID do mundo)
const uploadHandler = (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Nenhuma imagem enviada' });
    res.json({ url: `/uploads/${req.file.filename}` });
  } catch (error) {
    console.error('Erro no upload:', error);
    res.status(500).json({ error: 'Erro ao fazer upload da imagem.' });
  }
};

router.post('/upload', upload.single('image'), uploadHandler);
router.post('/:id/upload', upload.single('image'), uploadHandler);

module.exports = router;