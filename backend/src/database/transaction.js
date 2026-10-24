const pool = require('../config/db');

/**
 * Executes a callback inside a managed MySQL transaction
 * @param {Function} callback - async (connection) => { ... }
 * @returns {Promise<any>}
 */
const withTransaction = async (callback) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

module.exports = withTransaction;
