const express = require('express');
const session = require('express-session');
const path = require('path');
const config = require('./config');
const { db } = require('./utils/db');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  // Cookie de 30 dias
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 * 30 } 
}));

// Rota de Health Check exigida pelo fly.toml
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth',  require('./routes/auth'));
app.use('/api',   require('./routes/api'));
app.use('/admin', require('./routes/admin'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

(async () => {
  await db.load();
  // O Fly.io exige que o servidor escute em 0.0.0.0
  app.listen(config.port, '0.0.0.0', () => console.log('🌐 Rodando na porta ' + config.port));
})();
