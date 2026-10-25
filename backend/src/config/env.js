const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const requiredVars = [
  // Fallbacks provided for dev, but listed for sanity check
];

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 5000,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',

  DB: {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT, 10) || 3306,
    USER: process.env.DB_USER || 'root',
    PASSWORD: process.env.DB_PASSWORD || '',
    NAME: process.env.DB_NAME || 'taskflow_db',
    CONNECTION_LIMIT: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 10,
    SSL: process.env.DB_SSL === 'true' || process.env.DB_SSL === '1',
  },

  JWT: {
    ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'dev_access_secret_taskflow_secure_key',
    ACCESS_EXPIRES_IN: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_taskflow_secure_key',
    REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  RATE_LIMIT: {
    WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 mins
    MAX: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
    AUTH_MAX: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
  },

  OAUTH: {
    GITHUB: {
      CLIENT_ID: process.env.GITHUB_CLIENT_ID || '',
      CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET || '',
      REDIRECT_URI: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/v1/auth/github/callback`,
    },
    GOOGLE: {
      CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
      CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
      REDIRECT_URI: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/v1/auth/google/callback`,
    },
  },

  BREVO: {
    API_KEY: process.env.BREVO_API_KEY || '',
    SENDER_EMAIL: process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || 'support@taskflow.com',
    SENDER_NAME: process.env.BREVO_SENDER_NAME || 'TaskFlow',
  },

  SMTP: {
    HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
    PORT: parseInt(process.env.SMTP_PORT, 10) || 587,
    USER: process.env.SMTP_USER || '',
    PASS: process.env.SMTP_PASS || '',
    FROM: process.env.SMTP_FROM || process.env.SMTP_USER || 'TaskFlow <support@taskflow.com>',
  },
};

module.exports = env;
