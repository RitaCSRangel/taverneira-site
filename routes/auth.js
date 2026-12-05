const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../utils/db');
const config = require('../config');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: 'Preencha usuário e senha.' });
  if (username.length < 3 || username.length > 24)
    return res.status(400).json({ error: 'Usuário deve ter entre 3 e 24 caracteres.' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Senha de no mínimo 6 caracteres.' });
  if (db.getJogadorPorNome(username))
    return res.status(409).json({ error: 'Este usuário já existe.' });

  const isAdmin =
    config.adminUsernames.includes(username.toLowerCase()) ||
    (config.adminUsernames.length === 0 && Object.keys(db.jogadores).length === 0);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = db.criarJogador(username, passwordHash, isAdmin);

  req.session.userId = user.id;
  res.json({ ok: true, id: user.id, username: user.username, isAdmin: user.isAdmin });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: 'Preencha usuário e senha.' });

  const user = db.getJogadorPorNome(username);
  if (!user) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Usuário ou senha inválidos.' });

  req.session.userId = user.id;
  res.json({ ok: true, id: user.id, username: user.username, isAdmin: user.isAdmin });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

module.exports = router;
