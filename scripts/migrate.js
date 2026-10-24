const fs = require('fs');
const path = require('path');

// Allow require to find packages from backend/node_modules
module.paths.push(path.resolve(__dirname, '../backend/node_modules'));

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'taskflow_db',
  multipleStatements: true,
};

async function runMigrations() {
  console.log(`[Migrate] Connecting to MySQL at ${DB_CONFIG.host}:${DB_CONFIG.port}...`);

  // First connect without database to ensure DB exists
  const rootConn = await mysql.createConnection({
    host: DB_CONFIG.host,
    port: DB_CONFIG.port,
    user: DB_CONFIG.user,
    password: DB_CONFIG.password,
  });

  await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_CONFIG.database}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await rootConn.end();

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

    await connection.query(sql);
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
