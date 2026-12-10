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

// Rota para buscar mundos
router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos.map(m => {
      // Garante que o dados seja um objeto JSON
      let dadosParseados = m.dados;
      if (typeof m.dados === 'string') {
        try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
      }
      return { id: m.id, nome: m.nome, ...dadosParseados };
    }));
  } catch (err) {
    console.error("Erro ao buscar mundos:", err);
    res.status(500).json({ error: 'Erro ao buscar mundos' });
  }
});

// Rota para buscar um mundo específico pelo ID
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.pool.execute('SELECT * FROM mundos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Mundo não encontrado' });
    
    const m = rows[0];
    let dadosParseados = m.dados;
    if (typeof m.dados === 'string') {
      try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
    }
    // Retorna o mundo no formato que o frontend espera
    res.json({ id: m.id, nome: m.nome, ...dadosParseados });
  } catch (err) {
    console.error("Erro ao buscar mundo específico:", err);
    res.status(500).json({ error: 'Erro ao buscar o mundo' });
  }
});

// Rota para salvar/criar mundos
router.post('/', async (req, res) => {
  try {
    // O frontend pode enviar os dados diretamente no corpo da requisição
    const dados = req.body; 
    
    // Pega o nome do mundo (se não tiver, usa um padrão)
    const nome = dados.nome || 'Mundo Sem Nome';
    
    // Salva usando a função do db
    await db.salvarMundo(nome, dados);
    
    res.json({ success: true, message: 'Mundo salvo com sucesso!' });
  } catch (err) {
    console.error("Erro crítico ao salvar mundo:", err);
    res.status(500).json({ error: 'Erro interno ao salvar o mundo' });
  }
});

// Rota de upload de imagem
router.post('/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Sem imagem' });
    const newPath = req.file.path + path.extname(req.file.originalname);
    fs.renameSync(req.file.path, newPath);
    res.json({ url: `/uploads/${req.file.filename}${path.extname(req.file.originalname)}` });
  } catch (err) {
    res.status(500).json({ error: 'Erro no upload' });
  }
});

module.exports = router;