require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  sessionSecret: process.env.SESSION_SECRET || 'dev-secret-nao-use-em-producao',
  adminUsernames: (process.env.ADMIN_USERNAMES || '')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
  mochilaMaxEspacos: 5,
  cores: { info: '#2b6cb0', sucesso: '#38a169', aviso: '#d69e2e', ouro: '#d4af37' }
};