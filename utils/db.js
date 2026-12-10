const mysql = require('mysql2/promise');

// O painel do ZentexNode já define automaticamente as variáveis DB_HOST, DB_PORT, DB_USER, DB_PASSWORD e DB_NAME.
// O código abaixo apenas as utiliza para conectar.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Força o uso de IPv4 para evitar o erro "ECONNREFUSED ::1" que você viu nos logs.
  family: 4,
});

const db = {
  load: async () => {
    try {
      const connection = await pool.getConnection();
      console.log('✅ Conectado ao banco de dados MariaDB com sucesso!');
      connection.release();
    } catch (error) {
      console.error('❌ [db.load] Erro ao conectar ao MySQL:', error.message);
      throw error;
    }
  },
  
  // Exemplo de função para buscar um jogador. Você precisará adaptar as outras funções do seu sistema antigo para usar o "pool".
  getJogador: async (userId) => {
    const [rows] = await pool.execute('SELECT * FROM jogadores WHERE id = ?', [userId]);
    return rows[0] || null;
  },

  // O pool é exportado para que outras partes do código possam usá-lo, se necessário.
  pool: pool,
};

module.exports = { db, pool };