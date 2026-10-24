const env = require('../config/env');
const logger = require('../utils/logger');

const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Log unexpected errors
  if (!err.isOperational) {
    logger.error(`[Unexpected Error] [Request: ${req.id || 'N/A'}] ${req.method} ${req.originalUrl}:`, err);
  } else {
    logger.warn(`[Handled Error] [Request: ${req.id || 'N/A'}] ${statusCode} - ${message}`);
  }

  // Handle MySQL duplicate key error (ER_DUP_ENTRY)
  let errorCode = err.code || null;
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'A record with this information already exists.';
  }

  if (!errorCode) {
    errorCode = statusCode === 400 ? 'BAD_REQUEST'
      : statusCode === 401 ? 'UNAUTHORIZED'
      : statusCode === 403 ? 'FORBIDDEN'
      : statusCode === 404 ? 'NOT_FOUND'
      : statusCode === 409 ? 'CONFLICT'
      : statusCode === 422 ? 'UNPROCESSABLE_ENTITY'
      : statusCode === 429 ? 'TOO_MANY_REQUESTS'
      : 'INTERNAL_SERVER_ERROR';
  }

  res.status(statusCode).json({
    success: false,
    message,
    error: {
      code: errorCode,
      message,
      ...(err.errors && { details: err.errors }),
    },
    errors: err.errors || null,
    requestId: req.id || null,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorMiddleware;
