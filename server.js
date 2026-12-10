const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const config = require('./config');
const { db } = require('./utils/db');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Caminhos para os volumes persistentes
const DATA_DIR = process.env.DATA_DIR || __dirname;
const SESSION_DIR = path.join(DATA_DIR, 'sessions');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads'); // <--- ALINHADO COM O WORLDS.JS

// Sessões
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
app.use('/admin', require('./routes/admin'));
app.use('/admin/worlds', require('./routes/worlds'));

// Arquivos estáticos padrão (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// Rota para servir as imagens de onde o Multer salvou
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

(async () => {
  try {
    await db.load();
    app.listen(config.port, '0.0.0.0', () => console.log('🌐 Rodando na porta ' + config.port));
  } catch (err) {
    console.error("Site não pôde iniciar devido a erro no banco.");
  }
})();