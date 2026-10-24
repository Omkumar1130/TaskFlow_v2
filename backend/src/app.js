const express = require('express');
const helmet = require('helmet');
const corsMiddleware = require('./config/cors');
const requestIdMiddleware = require('./middlewares/requestId.middleware');
const errorMiddleware = require('./middlewares/error.middleware');
const AppError = require('./utils/AppError');
const logger = require('./utils/logger');

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configuration
app.use(corsMiddleware);

// Request ID tracing
app.use(requestIdMiddleware);

// Log incoming HTTP requests
app.use((req, res, next) => {
  logger.info(`📥 ${req.method} ${req.originalUrl}`);
  next();
});

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'taskflow-backend',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Root welcome route
app.get('/', (req, res) => {
  res.json({
    name: 'TaskFlow REST API',
    version: '1.0.0',
    documentation: '/docs',
    status: 'online',
  });
});

// Feature Domain API Routes
const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/user.routes');
const workspaceRoutes = require('./modules/workspaces/workspace.routes');
const inviteRoutes = require('./modules/workspaces/invite.routes');
const { workspaceProjectRouter, projectRouter } = require('./modules/projects/project.routes');
const { projectTaskRouter, taskRouter } = require('./modules/tasks/task.routes');
const TaskController = require('./modules/tasks/task.controller');
const authenticate = require('./middlewares/auth.middleware');
const { requireWorkspaceMember } = require('./middlewares/workspace.middleware');

const searchRoutes = require('./modules/search/search.routes');
const notificationRoutes = require('./modules/notifications/notification.routes');
const commentRoutes = require('./modules/comments/comment.routes');
const activityRoutes = require('./modules/activity/activity.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/workspaces/:workspaceId/projects', workspaceProjectRouter);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/invites', inviteRoutes);
app.use('/api/v1/projects/:projectId/tasks', projectTaskRouter);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1/tasks/:taskId/comments', commentRoutes);
app.use('/api/v1/comments', commentRoutes);
app.use('/api/v1/tasks', taskRouter);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);

// Handle unknown API routes (404)
app.all('*', (req, res, next) => {
  next(new AppError(`Cannot find ${req.method} ${req.originalUrl} on this server`, 404));
});

// Global error handling middleware
app.use(errorMiddleware);

module.exports = app;
