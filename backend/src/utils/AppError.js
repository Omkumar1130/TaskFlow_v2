class AppError extends Error {
  constructor(message, statusCode = 500, code = null, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.code = typeof code === 'string' ? code : null;
    this.errors = (typeof code === 'object' && code !== null) ? code : errors;

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

