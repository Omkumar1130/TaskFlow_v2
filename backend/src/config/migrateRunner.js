const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('./env');
const logger = require('../utils/logger');

async function autoRunMigrations() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: env.DB.HOST,
      port: env.DB.PORT,
      user: env.DB.USER,
      password: env.DB.PASSWORD,
      database: env.DB.NAME,
      multipleStatements: true,
      ssl: env.DB.SSL ? { rejectUnauthorized: false } : undefined,
    });

    await connection.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Ensure users.avatar_url is MEDIUMTEXT so data URLs never trigger "Data too long"
    try {
      await connection.query(`ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT NULL;`);
    } catch (_) {}

    const [appliedRows] = await connection.query(`SELECT name FROM _migrations`);
    const appliedSet = new Set(appliedRows.map((r) => r.name));

    const migrationsDir = path.resolve(__dirname, '../database/migrations');
    if (!fs.existsSync(migrationsDir)) return;

    const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

    for (const file of files) {
      if (appliedSet.has(file)) continue;

      logger.info(`[AutoMigrate] Applying pending migration: ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sqlContent = fs.readFileSync(filePath, 'utf8');

      const cleanSql = sqlContent
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .map((line) => (line.trim().startsWith('--') ? '' : line))
        .join('\n');

      const statements = cleanSql
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const stmt of statements) {
        try {
          await connection.query(stmt);
        } catch (stmtErr) {
          const isIgnorable =
            stmtErr.code === 'ER_DUP_FIELDNAME' ||
            stmtErr.code === 'ER_DUP_KEYNAME' ||
            stmtErr.code === 'ER_TABLE_EXISTS_ERROR' ||
            stmtErr.code === 'ER_FK_DUP_NAME' ||
            [1060, 1061, 1050, 1826].includes(stmtErr.errno);

          if (isIgnorable) continue;
          throw stmtErr;
        }
      }

      await connection.query(`INSERT INTO _migrations (name) VALUES (?)`, [file]);
      logger.info(`[AutoMigrate] Successfully applied: ${file}`);
    }
  } catch (err) {
    logger.error('[AutoMigrate] Migration failed:', err);
  } finally {
    if (connection) await connection.end();
  }
}

module.exports = autoRunMigrations;
