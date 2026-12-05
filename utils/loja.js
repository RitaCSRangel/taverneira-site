const { db } = require('./db');

function getTodosItens() { return db.getTodosItens(); }
function getItemPorId(id) { return db.getItemPorId(id); }
function getItemPorNome(nome) { return db.getItemPorNome(nome); }

module.exports = { getTodosItens, getItemPorId, getItemPorNome };