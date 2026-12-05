const { db } = require('../utils/db');

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Não autenticado' });
  const user = db.getJogador(req.session.userId);
  if (!user) return res.status(401).json({ error: 'Sessão inválida' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user.isAdmin) return res.status(403).json({ error: 'Acesso negado' });
    next();
  });
}

module.exports = { requireAuth, requireAdmin };