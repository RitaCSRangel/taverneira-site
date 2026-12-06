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
  // Alterado de 7 dias para 30 dias (1000ms * 60s * 60min * 24h * 30dias)
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 * 30 } 
}));

app.use('/auth',  require('./routes/auth'));
app.use('/api',   require('./routes/api'));
app.use('/admin', require('./routes/admin'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

(async () => {
  await db.load();
  app.listen(config.port, () => console.log('🌐 http://localhost:' + config.port));
})();
