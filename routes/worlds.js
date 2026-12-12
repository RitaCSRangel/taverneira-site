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
const baseDir = process.env.DATA_DIR || path.join(__dirname, '../data');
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

const uploadMiddleware = (req, res, next) => {
  upload.any()(req, res, (err) => {
    if (err) {
      console.error('❌ ERRO NO MULTER (Upload):', err);
      return res.status(500).json({ error: 'Falha ao salvar imagem: ' + err.message });
    }
    next();
  });
};

// Todas as rotas abaixo exigem Admin
router.use(requireAdmin);

// ==========================================
// ROTAS DO SISTEMA (MODELO RELACIONAL)
// ==========================================

// LISTAR MUNDOS (Retorna só o básico para os cards)
router.get('/', async (req, res) => {
  try {
    // Busca apenas os dados necessários para a tela inicial
    const [rows] = await db.pool.execute('SELECT id, nome, descricao, capa FROM mundos');
    res.json(rows); 
  } catch (error) {
    console.error('Erro ao listar mundos:', error);
    res.status(500).json({ error: 'Erro ao carregar mundos.' });
  }
});

// BUSCAR UM MUNDO COMPLETO (Monta o JSON para o frontend)
router.get('/:id', async (req, res) => {
  try {
    // Chama a função que faz os JOINs e monta o pacote JSON
    const mundo = await db.getMundoCompleto(req.params.id);
    if (!mundo) return res.status(404).json({ error: 'Mundo não encontrado' });
    res.json(mundo);
  } catch (error) {
    console.error('Erro ao buscar mundo:', error);
    res.status(500).json({ error: 'Erro ao carregar o mundo.' });
  }
});

// CRIAR MUNDO (Insere apenas na tabela mundos)
router.post('/', async (req, res) => {
  try {
    const { nome, descricao, capa } = req.body;
    if (!nome) return res.status(400).json({ error: 'O nome do mundo é obrigatório.' });
    
    const [result] = await db.pool.execute(
      'INSERT INTO mundos (nome, descricao, capa) VALUES (?, ?, ?)',
      [nome, descricao || '', capa || '']
    );
    
    res.json({ id: result.insertId, success: true });
  } catch (error) {
    console.error('❌ ERRO AO CRIAR MUNDO:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Já existe um mundo com esse nome. Escolha outro.' });
    }
    res.status(500).json({ error: 'Erro interno ao criar o mundo.' });
  }
});

router.put('/:id', async (req, res) => {
  const mundoId = req.params.id;
  const mundo = req.body;

  try {
    // 1. Atualiza os dados do Mundo
    await db.query(
      'UPDATE mundos SET nome = ?, descricao = ?, capa = ? WHERE id = ?',
      [mundo.nome, mundo.descricao, mundo.capa, mundoId]
    );

    // 2. Atualiza ou Insere os Locais
    if (mundo.locais && mundo.locais.length > 0) {
      for (const local of mundo.locais) {
        if (local.id) {
          // Se já tem ID, é um UPDATE
          await db.query(
            `UPDATE locais 
             SET nome = ?, regiao = ?, descricao = ?, imagem = ?, eventos = ?, tipo = ?, local_principal_nome = ? 
             WHERE id = ?`,
            [
              local.nome, 
              local.regiao || null, 
              local.descricao || '', 
              local.imagem || '', 
              JSON.stringify(local.eventos || []), // Garante que o JSON é uma string
              local.tipo || 'principal', 
              local.local_principal_nome || null, 
              local.id
            ]
          );
        } else {
          // Se não tem ID, é um INSERT (Novo Local ou Ponto de Interesse)
          const [result] = await db.query(
            `INSERT INTO locais 
             (mundo_id, nome, regiao, descricao, imagem, eventos, tipo, local_principal_nome) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              mundoId, 
              local.nome, 
              local.regiao || null, 
              local.descricao || '', 
              local.imagem || '', 
              JSON.stringify(local.eventos || []), 
              local.tipo || 'principal', 
              local.local_principal_nome || null
            ]
          );
          local.id = result.insertId; // Pega o ID gerado para o front saber
        }
      }
    }

    // 3. Remove locais que foram deletados no front-end
    // Se o front-end deletar um local, ele não virá na lista `mundo.locais`.
    // (Opcional: se quiser que o backend apague do banco os locais que o front apagou, pode adicionar a lógica aqui)

    res.json({ success: true, message: 'Mundo salvo com sucesso!' });
  } catch (error) {
    // AQUI está o segredo para você ver o erro no terminal:
    console.error("ERRO AO SALVAR MUNDO:", error); 
    res.status(500).json({ error: 'Erro ao salvar o mundo no banco de dados.' });
  }
});

// ATUALIZAR MUNDO (O "Sync" que distribui o JSON nas tabelas)
router.put('/:id', async (req, res) => {
  try {
    // Recebe o JSON inteiro do frontend e salva nas tabelas relacionais
    await db.syncMundoCompleto(req.params.id, req.body);
    res.json({ success: true });
  } catch (error) {
    console.error('❌ ERRO AO ATUALIZAR MUNDO NO BANCO:', error);
    res.status(500).json({ error: 'Erro interno ao salvar o mundo.' });
  }
});

// DELETAR MUNDO (O CASCADE do SQL apaga campanhas, npcs, etc)
router.delete('/:id', async (req, res) => {
  try {
    await db.pool.execute('DELETE FROM mundos WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Erro ao deletar mundo:', error);
    res.status(500).json({ error: 'Erro ao deletar o mundo.' });
  }
});

// ==========================================
// ROTAS DE UPLOAD DE IMAGEM
// ==========================================
const uploadHandler = (req, res) => {
  try {
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'Nenhuma imagem enviada.' });
    res.json({ url: `/uploads/${req.files[0].filename}` });
  } catch (error) {
    console.error('Erro no upload:', error);
    res.status(500).json({ error: 'Erro ao processar a imagem.' });
  }
};

// Aceita upload de capa e upload de mapa/imagens internas
router.post('/upload', uploadMiddleware, uploadHandler);
router.post('/:id/upload', uploadMiddleware, uploadHandler);

module.exports = router;