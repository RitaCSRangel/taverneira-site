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
const baseDir = process.env.DATA_DIR ? process.env.DATA_DIR : path.join(__dirname, '..');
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

// Aceita QUALQUER nome de campo (image, mapa, foto, etc.)
const uploadMiddleware = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      console.error('❌ ERRO NO MULTER (Upload):', err);
      return res.status(500).json({ error: 'Falha ao salvar imagem: ' + err.message });
    }
    next();
  });
};

// ==========================================
// ROTAS DO SISTEMA
// ==========================================

router.use(requireAdmin);

// LISTAR MUNDOS
router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos);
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

// ATUALIZAR MUNDO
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

// UPLOAD DE IMAGEM (Agora lê a lista de arquivos do upload.any())
const uploadHandler = (req, res) => {
  try {
    // Quando usamos upload.any(), os arquivos ficam em req.files (um array)
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Nenhuma imagem enviada.' });
    }
    
    const file = req.files[0]; // Pega o primeiro arquivo enviado
    res.json({ url: `/uploads/${file.filename}` });
  } catch (error) {
    console.error('Erro no upload:', error);
    res.status(500).json({ error: 'Erro ao processar a imagem.' });
  }
};

// Aceita /upload e /:id/upload
router.post('/upload', uploadMiddleware, uploadHandler);
router.post('/:id/upload', uploadMiddleware, uploadHandler);

module.exports = router;