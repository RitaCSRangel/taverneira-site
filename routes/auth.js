const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../utils/db');

// --- MIDDLEWARES ---
const requireAuth = async (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Não autenticado' });
  const user = await db.getJogador(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Sessão inválida' });
  req.user = user;
  next();
};

const requireAdmin = async (req, res, next) => {
  await requireAuth(req, res, () => {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Acesso negado' });
    next();
  });
};

// --- ROTAS DE AUTENTICAÇÃO ---

// Rota de Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await db.getJogadorPorNome(username);
  
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Usuário ou senha incorretos' });
  }
  
  req.session.userId = user.id;
  res.json({ success: true, isAdmin: user.isAdmin });
});

// Rota de Cadastro
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Preencha todos os campos.' });
  }

  try {
    // 1. Verifica se o nome de usuário já existe
    const userExists = await db.getJogadorPorNome(username);
    if (userExists) {
      return res.status(400).json({ error: 'Este nome de usuário já está em uso.' });
    }

    // 2. Criptografa a senha
    const hash = await bcrypt.hash(password, 10);
    
    // 3. Cria o jogador no banco (isAdmin = false por padrão)
    const userId = await db.criarJogador(username, hash, false);

    // 4. Já loga o jogador automaticamente após o cadastro
    req.session.userId = userId;
    res.json({ success: true });
    
  } catch (error) {
    console.error('Erro ao registrar:', error);
    res.status(500).json({ error: 'Erro interno ao criar a ficha.' });
  }
});

// Rota de Logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

module.exports = router;
module.exports.requireAuth = requireAuth;
module.exports.requireAdmin = requireAdmin;