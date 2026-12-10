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

// Função para garantir que o mundo tenha todas as propriedades necessárias
function prepararMundo(m) {
  let dadosParseados = m.dados;
  if (typeof m.dados === 'string') {
    try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
  }
  
  // Se o mundo não tiver as listas, criamos vazias para não quebrar a tela
  return { 
    id: m.id, 
    nome: m.nome, 
    ...dadosParseados,
    locais: dadosParseados.locais || [],
    faccoes: dadosParseados.faccoes || [],
    lendas: dadosParseados.lendas || [],
    personagens: dadosParseados.personagens || [],
    campanhas: dadosParseados.campanhas || [],
    mapa: dadosParseados.mapa || { pins: [] },
    linhaTempo: dadosParseados.linhaTempo || []
  };
}

// Rota para buscar todos os mundos (para a tela de galeria)
router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos.map(prepararMundo));
  } catch (err) {
    console.error("Erro ao buscar mundos:", err);
    res.status(500).json({ error: 'Erro ao buscar mundos' });
  }
});

// Rota para buscar um mundo específico (quando você clica nele)
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.pool.execute('SELECT * FROM mundos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(prepararMundo(rows[0]));
  } catch (err) {
    console.error("Erro ao buscar mundo específico:", err);
    res.status(500).json({ error: 'Erro ao buscar o mundo' });
  }
});

// Rota para salvar/criar mundos
router.post('/', async (req, res) => {
  try {
    const dados = req.body; 
    const nome = dados.nome || 'Mundo Sem Nome';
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