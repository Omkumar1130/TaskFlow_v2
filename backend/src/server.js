const app = require('./app');
const env = require('./config/env');
const logger = require('./utils/logger');
const pool = require('./config/db');
const autoRunMigrations = require('./config/migrateRunner');

const PORT = env.PORT;

// Run pending migrations and start HTTP server
autoRunMigrations().catch((err) => {
  logger.error('Startup migration error:', err);
});

const server = app.listen(PORT, () => {
  logger.info(`TaskFlow server running in ${env.NODE_ENV} mode on http://localhost:${PORT}`);
  logger.info(`API Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown handling
const shutdown = async (signal) => {
  logger.info(`Received ${signal}. Gracefully shutting down...`);
  server.close(async () => {
    logger.info('HTTP server closed.');
    try {
      await pool.end();
      logger.info('Database pool closed.');
      process.exit(0);
    } catch (err) {
      logger.error('Error closing database pool:', err);
      process.exit(1);
    }
  });

  // Force close after 10s if hung
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled Promise Rejection:', err);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception! Shutting down...', err);
  process.exit(1);
});
