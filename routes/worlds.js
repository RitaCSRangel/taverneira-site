const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

// Upload configurado para a pasta raiz
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage() });

router.use(requireAdmin);

// Garante que o mundo tenha todas as listas para não quebrar a tela
function prepararMundo(m) {
  let dadosParseados = m.dados;
  if (typeof m.dados === 'string') {
    try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
  }
  return { 
    id: m.id, nome: m.nome, ...dadosParseados,
    locais: dadosParseados.locais || [],
    faccoes: dadosParseados.faccoes || [],
    lendas: dadosParseados.lendas || [],
    personagens: dadosParseados.personagens || [],
    campanhas: dadosParseados.campanhas || [],
    mapa: dadosParseados.mapa || { pins: [] },
    mapaUrl: dadosParseados.mapaUrl || null,
    linhaTempo: dadosParseados.linhaTempo || []
  };
}

// Rota de upload de imagem
router.post('/upload', upload.any(), (req, res) => {
  try {
    const file = req.files && req.files.length > 0 ? req.files[0] : null;
    if (!file) return res.status(400).json({ error: 'Sem imagem' });
    const fileName = Date.now() + path.extname(file.originalname);
    fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);
    res.json({ url: `/uploads/${fileName}` });
  } catch (err) { 
    console.error("Erro no upload:", err);
    res.status(500).json({ error: 'Erro no upload' }); 
  }
});

// Buscar todos os mundos
router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos.map(prepararMundo));
  } catch (err) { 
    console.error("Erro ao buscar mundos:", err);
    res.status(500).json({ error: 'Erro ao buscar mundos' }); 
  }
});

// Buscar um mundo específico
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.pool.execute('SELECT * FROM mundos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(prepararMundo(rows[0]));
  } catch (err) { 
    console.error("Erro ao buscar mundo:", err);
    res.status(500).json({ error: 'Erro ao buscar o mundo' }); 
  }
});

// Criar um novo mundo
router.post('/', async (req, res) => {
  try {
    await db.salvarMundo(req.body.nome || 'Mundo Sem Nome', req.body);
    res.json({ success: true });
  } catch (err) { 
    console.error("Erro ao criar mundo:", err);
    res.status(500).json({ error: 'Erro ao salvar' }); 
  }
});

// Atualizar um mundo existente (Onde os itens são salvos e apagados)
router.put('/:id', async (req, res) => {
  try {
    await db.pool.execute('UPDATE mundos SET nome = ?, dados = ? WHERE id = ?', [req.body.nome, JSON.stringify(req.body), req.params.id]);
    res.json({ success: true });
  } catch (err) { 
    console.error("Erro ao atualizar mundo:", err);
    res.status(500).json({ error: 'Erro ao atualizar' }); 
  }
});

module.exports = router;