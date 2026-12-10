const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { db } = require('../utils/db');

// Middlewares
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

// Rota de Cadastro (Registro)
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Usuário e senha são obrigatórios.' });
  }

  try {
    // Verifica se o jogador já existe
    const userExists = await db.getJogadorPorNome(username);
    if (userExists) {
      return res.status(400).json({ error: 'Este nome de aventureiro já está em uso.' });
    }

    // Criptografa a senha (segurança)
    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash(password, 10);
    
    // Cria o jogador (isAdmin = false por padrão)
    await db.criarJogador(username, hash, 0);
    
    res.json({ success: true, message: 'Conta criada com sucesso!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro interno ao criar conta.' });
  }
});

// Rotas de Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await db.getJogadorPorNome(username);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Usuário ou senha incorretos' });
  }
  req.session.userId = user.id;
  res.json({ success: true, isAdmin: user.isAdmin });
});

router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

module.exports = router;
module.exports.requireAuth = requireAuth;
module.exports.requireAdmin = requireAdmin;