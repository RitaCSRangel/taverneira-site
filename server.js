const express = require('express');
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const path = require('path');
const config = require('./config');
const { db } = require('./utils/db');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Define a pasta de sessões (dentro do volume persistente em produção)
const SESSION_DIR = process.env.DATA_DIR 
  ? path.join(process.env.DATA_DIR, 'sessions') 
  : path.join(__dirname, 'data', 'sessions');

app.use(session({
  store: new FileStore({
    path: SESSION_DIR,
    ttl: 30 * 24 * 60 * 60, // 30 dias em segundos
    retries: 0,
    logFn: function() {} // Silencia avisos de arquivos
  }),
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 * 30 } // 30 dias
}));

// Rota de Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth',  require('./routes/auth'));
app.use('/api',   require('./routes/api'));
app.use('/admin', require('./routes/admin'));
app.use('/admin', require('./routes/admin'));
app.use('/admin/worlds', require('./routes/worlds')); // NOVA ROTA
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

(async () => {
  await db.load();
  app.listen(config.port, '0.0.0.0', () => console.log('🌐 Rodando na porta ' + config.port));
})();
