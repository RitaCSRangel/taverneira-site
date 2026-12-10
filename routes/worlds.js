const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db } = require('../utils/db');
const { requireAdmin } = require('./auth');

// Usar a pasta raiz do projeto para salvar uploads (evita erro de permissão no Zentex)
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Configura o multer para salvar na memória e depois gravarmos com o nome certo
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

router.use(requireAdmin);

// Função para garantir que o mundo tenha todas as listas e não quebre a tela
function prepararMundo(m) {
  let dadosParseados = m.dados;
  if (typeof m.dados === 'string') {
    try { dadosParseados = JSON.parse(m.dados); } catch(e) { dadosParseados = {}; }
  }
  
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

// --- ROTAS DE UPLOAD ---
// Colocamos as rotas de upload primeiro para que o Express não confunda "upload" com um ID de mundo

router.post('/upload', upload.any(), (req, res) => {
  try {
    const file = req.files && req.files.length > 0 ? req.files[0] : null;
    if (!file) return res.status(400).json({ error: 'Sem imagem' });
    
    const fileName = Date.now() + path.extname(file.originalname);
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, file.buffer);
    
    res.json({ url: `/uploads/${fileName}` });
  } catch (err) { 
    console.error("Erro no upload genérico:", err);
    res.status(500).json({ error: 'Erro no upload' }); 
  }
});

router.post('/:id/upload', upload.any(), async (req, res) => {
  try {
    const file = req.files && req.files.length > 0 ? req.files[0] : null;
    if (!file) return res.status(400).json({ error: 'Nenhum arquivo recebido' });

    const fileName = Date.now() + path.extname(file.originalname);
    const filePath = path.join(uploadDir, fileName);
    fs.writeFileSync(filePath, file.buffer);

    const imageUrl = `/uploads/${fileName}`;
    
    // Salva a URL da imagem dentro do JSON do mundo no banco
    try {
      const [rows] = await db.pool.execute('SELECT dados FROM mundos WHERE id = ?', [req.params.id]);
      if (rows.length > 0) {
        let dados = typeof rows[0].dados === 'string' ? JSON.parse(rows[0].dados) : rows[0].dados;
        dados.mapaUrl = imageUrl; 
        await db.pool.execute('UPDATE mundos SET dados = ? WHERE id = ?', [JSON.stringify(dados), req.params.id]);
      }
    } catch(e) { console.error("Erro ao salvar URL no banco:", e); }

    res.json({ url: imageUrl });
  } catch (err) {
    console.error("ERRO NO UPLOAD COM ID:", err);
    res.status(500).json({ error: 'Erro no upload' });
  }
});

// --- ROTAS DE MUNDOS ---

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
    const dados = req.body; 
    const nome = dados.nome || 'Mundo Sem Nome';
    await db.salvarMundo(nome, dados);
    res.json({ success: true, message: 'Mundo salvo com sucesso!' });
  } catch (err) { 
    console.error("Erro ao criar mundo:", err);
    res.status(500).json({ error: 'Erro interno ao salvar o mundo' }); 
  }
});

// Atualizar um mundo existente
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

module.exports = router;