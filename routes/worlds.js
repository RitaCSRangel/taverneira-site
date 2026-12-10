const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ storage: multer.memoryStorage() });

router.use(requireAdmin);

function prepararMundo(m) {
  let dadosParseados = {};
  
  if (m.dados) {
    if (typeof m.dados === 'string') {
      try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
    } else if (typeof m.dados === 'object') {
      dadosParseados = m.dados;
    }
  }
  
  if (!dadosParseados || typeof dadosParseados !== 'object') dadosParseados = {};
  
  return { 
    ...dadosParseados,
    id: m.id, 
    nome: m.nome, 
    locais: dadosParseados.locais || [],
    faccoes: dadosParseados.faccoes || [],
    lendas: dadosParseados.lendas || [],
    personagens: dadosParseados.personagens || [],
    campanhas: dadosParseados.campanhas || [],
    mapa: dadosParseados.mapa || { pins: [] },
    mapaUrl: dadosParseados.mapaUrl || null, // Protege o mapa de ser apagado
    linhaTempo: dadosParseados.linhaTempo || []
  };
}

router.post('/upload', upload.any(), (req, res) => {
  try {
    const file = req.files && req.files.length > 0 ? req.files[0] : null;
    if (!file) return res.status(400).json({ error: 'Sem imagem' });
    const fileName = Date.now() + path.extname(file.originalname);
    fs.writeFileSync(path.join(uploadDir, fileName), file.buffer);
    res.json({ url: `/uploads/${fileName}` });
  } catch (err) { 
    res.status(500).json({ error: 'Erro no upload' }); 
  }
});

router.get('/', async (req, res) => {
  try {
    const mundos = await db.getMundos();
    res.json(mundos.map(prepararMundo));
  } catch (err) { res.status(500).json({ error: 'Erro ao buscar mundos' }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.pool.execute('SELECT * FROM mundos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(prepararMundo(rows[0]));
  } catch (err) { res.status(500).json({ error: 'Erro ao buscar o mundo' }); }
});

router.post('/', async (req, res) => {
  try {
    await db.salvarMundo(req.body.nome || 'Mundo Sem Nome', req.body);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erro ao salvar' }); }
});

router.put('/:id', async (req, res) => {
  try {
    await db.pool.execute('UPDATE mundos SET nome = ?, dados = ? WHERE id = ?', [req.body.nome, JSON.stringify(req.body), req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: 'Erro ao atualizar' }); }
});

module.exports = router;