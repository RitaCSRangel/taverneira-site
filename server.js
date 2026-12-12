const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const config = require('./config');
const { db } = require('./utils/db');

const app = express();

// Aumenta o limite do bodyParser para aceitar payloads maiores (ex: 10MB)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const SESSION_DIR = path.join(DATA_DIR, 'sessions');
// Define a pasta de uploads fixa
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads'); 

app.use(session({
  store: new FileStore({ path: SESSION_DIR, ttl: 2592000, retries: 0, logFn: () => {} }),
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 2592000000 }
}));

app.get('/health', (req, res) => res.status(200).json({ status: 'ok' }));

// Compressão gzip para payloads grandes
const compression = require('compression');
app.use(compression());

app.use('/auth', require('./routes/auth'));
app.use('/api', require('./routes/api'));
app.use('/admin', require('./routes/admin'));
app.use('/admin/worlds', require('./routes/worlds'));

app.use(express.static(path.join(__dirname, 'public')));

// Rota para servir a imagem exatamente de onde ela foi salva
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
