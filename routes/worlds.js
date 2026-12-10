const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

const uploadDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

router.use(requireAdmin);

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
    linhaTempo: dadosParseados.linhaTempo || []
  };
}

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
    const dados = req.body; 
    const nome = dados.nome || 'Mundo Sem Nome';
    await db.salvarMundo(nome, dados);
    res.json({ success: true, message: 'Mundo salvo com sucesso!' });
  } catch (err) { res.status(500).json({ error: 'Erro interno ao salvar o mundo' }); }
});

// NOVA ROTA AQUI:
router.put('/:id', async (req, res) => {
  try {
    const dados = req.body; 
    const id = req.params.id;
    const nome = dados.nome || 'Mundo Sem Nome';
    
    await db.pool.execute(
      'UPDATE mundos SET nome = ?, dados = ? WHERE id = ?', 
      [nome, JSON.stringify(dados), id]
    );
    
    res.json({ success: true, message: 'Mundo atualizado!' });
  } catch (err) {
    console.error("Erro ao atualizar mundo:", err);
    res.status(500).json({ error: 'Erro interno ao atualizar o mundo' });
  }
});

// Rota de upload de imagem (aceita ID opcional)
router.post('/:id/upload', upload.single('image'), async (req, res) => { // Rota específica para o mundo
  try {
    if (!req.file) return res.status(400).json({ error: 'Sem imagem' });
    const newPath = req.file.path + path.extname(req.file.originalname);
    fs.renameSync(req.file.path, newPath);
    const imageUrl = `/uploads/${req.file.filename}${path.extname(req.file.originalname)}`;
    
    // Opcional: Salvar a url do mapa direto no banco se o mundo existir
    try {
      const [rows] = await db.pool.execute('SELECT dados FROM mundos WHERE id = ?', [req.params.id]);
      if (rows.length > 0) {
        let dados = typeof rows[0].dados === 'string' ? JSON.parse(rows[0].dados) : rows[0].dados;
        dados.mapaUrl = imageUrl;
        await db.pool.execute('UPDATE mundos SET dados = ? WHERE id = ?', [JSON.stringify(dados), req.params.id]);
      }
    } catch(e) { console.error("Erro ao salvar URL do mapa no banco:", e); }

    res.json({ url: imageUrl });
  } catch (err) {
    console.error("Erro no upload:", err);
    res.status(500).json({ error: 'Erro no upload' });
  }
});

// Mantém a rota antiga caso outras partes do sistema a usem
router.post('/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Sem imagem' });
    const newPath = req.file.path + path.extname(req.file.originalname);
    fs.renameSync(req.file.path, newPath);
    res.json({ url: `/uploads/${req.file.filename}${path.extname(req.file.originalname)}` });
  } catch (err) { res.status(500).json({ error: 'Erro no upload' }); }
});

module.exports = router;