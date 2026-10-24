const express = require('express');
const pool = require('../../config/db');
const TaskController = require('./task.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireProjectAccess } = require('../../middlewares/project.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const AppError = require('../../utils/AppError');
const {
  createTaskValidator,
  updateTaskValidator,
  reorderTasksValidator,
  createSubtaskValidator,
  updateSubtaskValidator,
} = require('./task.validator');

// Helper middleware to resolve workspace context for direct task routes
const resolveTaskWorkspace = async (req, res, next) => {
  try {
    const rawTaskId = req.params.taskId || req.params.id;
    if (!rawTaskId) {
      // Reorder route and Labels route pass workspace in header
      const wsHeader = req.headers['x-workspace-id'];
      if (wsHeader) {
        const [wmRows] = await pool.query(
          `SELECT role, role_weight FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
          [wsHeader, req.user.id]
        );
        if (wmRows && wmRows.length > 0) {
          req.workspace = {
            id: parseInt(wsHeader, 10),
            role: wmRows[0].role,
            role_weight: wmRows[0].role_weight,
          };
          return next();
        }
      }
      return next(new AppError('Workspace context required.', 400, 'MISSING_WORKSPACE_CONTEXT'));
    }

    const taskId = parseInt(rawTaskId, 10);
    if (isNaN(taskId) || taskId <= 0) {
      return next(new AppError('Task not found.', 404, 'TASK_NOT_FOUND'));
    }

    const [taskRows] = await pool.query(
      `SELECT workspace_id, project_id FROM tasks WHERE id = ? LIMIT 1`,
      [taskId]
    );

    if (!taskRows || taskRows.length === 0) {
      return next(new AppError('Task not found.', 404, 'TASK_NOT_FOUND'));
    }

    const task = taskRows[0];

    const [wmRows] = await pool.query(
      `SELECT role, role_weight FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
      [task.workspace_id, req.user.id]
    );

    if (!wmRows || wmRows.length === 0) {
      return next(new AppError('Task not found.', 404, 'TASK_NOT_FOUND'));
    }

    req.workspace = {
      id: task.workspace_id,
      role: wmRows[0].role,
      role_weight: wmRows[0].role_weight,
    };

    next();
  } catch (err) {
    next(err);
  }
};

// Router 1: Project-scoped tasks (/api/v1/projects/:projectId/tasks)
const projectTaskRouter = express.Router({ mergeParams: true });
projectTaskRouter.use(authenticate);
projectTaskRouter.use(requireProjectAccess);

projectTaskRouter.get(
  '/',
  requirePermission('task:mutate'),
  TaskController.getTasksByProject
);

projectTaskRouter.post(
  '/',
  requirePermission('task:mutate'),
  createTaskValidator,
  validate,
  TaskController.createTask
);

// Router 2: Direct task resource routes (/api/v1/tasks)
const taskRouter = express.Router({ mergeParams: true });
taskRouter.use(authenticate);
taskRouter.use(resolveTaskWorkspace);

// Workspace Labels
taskRouter.get(
  '/labels',
  requirePermission('task:mutate'),
  TaskController.getWorkspaceLabels
);

taskRouter.post(
  '/labels',
  requirePermission('task:mutate'),
  TaskController.createWorkspaceLabel
);

// Reorder tasks across columns (Kanban drag-and-drop)
taskRouter.put(
  '/reorder',
  requirePermission('task:mutate'),
  reorderTasksValidator,
  validate,
  TaskController.reorderTasks
);

// Task Details & Edit
taskRouter.get(
  '/:taskId',
  requirePermission('task:mutate'),
  TaskController.getTaskDetails
);

taskRouter.patch(
  '/:taskId',
  requirePermission('task:mutate'),
  updateTaskValidator,
  validate,
  TaskController.updateTask
);

// Archive & Restore
taskRouter.post(
  '/:taskId/archive',
  requirePermission('task:archive_delete'),
  TaskController.archiveTask
);

taskRouter.post(
  '/:taskId/restore',
  requirePermission('task:archive_delete'),
  TaskController.restoreTask
);

// Soft delete (Move to Trash)
taskRouter.delete(
  '/:taskId',
  requirePermission('task:archive_delete'),
  TaskController.trashTask
);

// Restore from Trash
taskRouter.post(
  '/:taskId/restore-trash',
  requirePermission('task:archive_delete'),
  TaskController.restoreTrashTask
);

// Permanent Purge (Owner only)
taskRouter.delete(
  '/:taskId/purge',
  requirePermission('task:purge'),
  TaskController.purgeTask
);

// Subtasks / Checklist
taskRouter.post(
  '/:taskId/subtasks',
  requirePermission('subtask:mutate'),
  createSubtaskValidator,
  validate,
  TaskController.createSubtask
);

taskRouter.patch(
  '/:taskId/subtasks/:subtaskId',
  requirePermission('subtask:mutate'),
  updateSubtaskValidator,
  validate,
  TaskController.updateSubtask
);

taskRouter.delete(
  '/:taskId/subtasks/:subtaskId',
  requirePermission('subtask:mutate'),
  TaskController.deleteSubtask
);

module.exports = {
  projectTaskRouter,
  taskRouter,
};
