const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../utils/db');
const config = require('../config');

const router = express.Router();

function isAdminUsername(username) {
  const list = (config.adminUsernames || []).map(u => String(u).toLowerCase());
  return list.includes(String(username).toLowerCase());
}

router.post('/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res.status(400).json({ error: 'Preencha usuário e senha.' });

  if (db.getJogadorPorNome(username))
    return res.status(409).json({ error: 'Este usuário já existe.' });

  // Padrão: NÃO é admin. Só vira admin se estiver no config.adminUsernames.
  const isAdmin = isAdminUsername(username);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.criarJogador(username, passwordHash, isAdmin);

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
