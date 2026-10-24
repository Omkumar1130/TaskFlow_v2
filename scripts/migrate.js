const fs = require('fs');
const path = require('path');

// Allow require to find packages from backend/node_modules
module.paths.push(path.resolve(__dirname, '../backend/node_modules'));

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const isSSL = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1';

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'taskflow_db',
  multipleStatements: true,
  ssl: isSSL ? { rejectUnauthorized: false } : undefined,
};

async function runMigrations() {
  console.log(`[Migrate] Connecting to database at ${DB_CONFIG.host}:${DB_CONFIG.port}...`);

  // Ensure database exists (for local MySQL instances)
  try {
    const rootConn = await mysql.createConnection({
      host: DB_CONFIG.host,
      port: DB_CONFIG.port,
      user: DB_CONFIG.user,
      password: DB_CONFIG.password,
      ssl: DB_CONFIG.ssl,
    });
    await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await rootConn.end();
  } catch (err) {
    // In cloud providers (TiDB / Aiven), the user may not have permission to connect without DB or create databases.
    // That is normal since the DB is pre-created by the cloud dashboard.
    console.log(`[Migrate] Notice: Skipping root database creation (${err.message}). Connecting directly to "${DB_CONFIG.database}"...`);
  }

  // Connect to the specific database
  const connection = await mysql.createConnection(DB_CONFIG);
  console.log(`[Migrate] Connected to database "${DB_CONFIG.database}".`);

  // Create migrations tracker table
  await connection.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const [appliedRows] = await connection.query(`SELECT name FROM _migrations`);
  const appliedSet = new Set(appliedRows.map((r) => r.name));

  const migrationsDir = path.resolve(__dirname, '../backend/src/database/migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  console.log(`[Migrate] Found ${files.length} migration file(s).`);

  for (const file of files) {
    if (appliedSet.has(file)) {
      console.log(`[Migrate] Skipping already applied: ${file}`);
      continue;
    }

    console.log(`[Migrate] Applying ${file}...`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');

    // Split statements cleanly to handle TiDB and MySQL partial retries
    const cleanSql = sql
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

        if (isIgnorable) {
          // Already created in a prior partial run, safe to continue
          continue;
        }
        throw stmtErr;
      }
    }

    await connection.query(`INSERT INTO _migrations (name) VALUES (?)`, [file]);
    console.log(`[Migrate]  Successfully applied ${file}`);
  }

  console.log('[Migrate] All migrations up to date.');
  await connection.end();
}

runMigrations().catch((err) => {
  console.error('[Migrate Error]', err);
  process.exit(1);
});
