const { db } = require('./db');

function adicionarRP(userId, valor, descricao) {
  const j = db.getJogador(userId);
  if (!j) return null;
  j.adicionarRP(valor, descricao);
  db.save();
  return j;
}

function removerRP(userId, valor, descricao) {
  const j = db.getJogador(userId);
  if (!j) return null;
  if (!j.removerRP(valor, descricao)) return null;
  db.save();
  return j;
}

module.exports = { adicionarRP, removerRP };