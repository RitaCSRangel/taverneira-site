const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const config = require('./config');
const { db } = require('./utils/db');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const SESSION_DIR = process.env.DATA_DIR ? path.join(process.env.DATA_DIR, 'sessions') : path.join(__dirname, 'data', 'sessions');
app.use(session({
  store: new FileStore({ path: SESSION_DIR, ttl: 2592000, retries: 0, logFn: () => {} }),
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 2592000000 }
}));

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

// Rotas
app.use('/auth', require('./routes/auth'));
app.use('/api', require('./routes/api'));
app.use('/admin', require('./routes/admin')); // Removida a duplicata
app.use('/admin/worlds', require('./routes/worlds'));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

(async () => {
  try {
    await db.load(); // Testa a conexão antes de ligar o site
    app.listen(config.port, '0.0.0.0', () => console.log('🌐 Rodando na porta ' + config.port));
  } catch (err) {
    console.error("Site não pôde iniciar devido a erro no banco.");
  }
})();