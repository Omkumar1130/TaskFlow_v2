const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.DB.HOST,
  port: env.DB.PORT,
  user: env.DB.USER,
  password: env.DB.PASSWORD,
  database: env.DB.NAME,
  waitForConnections: true,
  connectionLimit: env.DB.CONNECTION_LIMIT,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  dateStrings: true,
  ssl: env.DB.SSL ? { rejectUnauthorized: false } : undefined,
});

// Test connection helper
pool.getConnection()
  .then((conn) => {
    console.log(`[Database] Connected to MySQL database "${env.DB.NAME}" at ${env.DB.HOST}:${env.DB.PORT}`);
    conn.release();
  })
  .catch((err) => {
    console.warn(`[Database Warning] MySQL connection failed: ${err.message}. Ensure MySQL is running.`);
  });

module.exports = pool;
