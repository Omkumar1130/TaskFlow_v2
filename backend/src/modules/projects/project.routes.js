const express = require('express');
const ProjectController = require('./project.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');
const { requireProjectAccess } = require('../../middlewares/project.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const {
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  createStatusValidator,
  updateStatusValidator,
  reorderStatusesValidator,
} = require('./project.validator');

// Router 1: Workspace-scoped project collection (/api/v1/workspaces/:workspaceId/projects)
const workspaceProjectRouter = express.Router({ mergeParams: true });
workspaceProjectRouter.use(authenticate);
workspaceProjectRouter.use(requireWorkspaceMember);

workspaceProjectRouter.get(
  '/',
  requirePermission('project:view'),
  ProjectController.getProjects
);

workspaceProjectRouter.post(
  '/',
  requirePermission('project:create'),
  createProjectValidator,
  validate,
  ProjectController.createProject
);

// Router 2: Direct project resource routes (/api/v1/projects)
const projectRouter = express.Router({ mergeParams: true });
projectRouter.use(authenticate);

// Project Resource
projectRouter.get(
  '/:projectId',
  requireProjectAccess,
  requirePermission('project:view'),
  ProjectController.getProjectDetails
);

projectRouter.patch(
  '/:projectId',
  requireProjectAccess,
  requirePermission('project:edit'),
  updateProjectValidator,
  validate,
  ProjectController.updateProject
);

projectRouter.post(
  '/:projectId/archive',
  requireProjectAccess,
  requirePermission('project:archive'),
  ProjectController.archiveProject
);

projectRouter.post(
  '/:projectId/restore',
  requireProjectAccess,
  requirePermission('project:archive'),
  ProjectController.restoreProject
);

projectRouter.delete(
  '/:projectId',
  requireProjectAccess,
  requirePermission('project:delete'),
  ProjectController.deleteProject
);

// Project Member Management
projectRouter.get(
  '/:projectId/members',
  requireProjectAccess,
  requirePermission('project:view'),
  ProjectController.getMembers
);

projectRouter.post(
  '/:projectId/members',
  requireProjectAccess,
  requirePermission('project:manage_members'),
  addMemberValidator,
  validate,
  ProjectController.addMember
);

projectRouter.delete(
  '/:projectId/members/:userId',
  requireProjectAccess,
  requirePermission('project:manage_members'),
  ProjectController.removeMember
);

// Workflow Status Management
projectRouter.get(
  '/:projectId/statuses',
  requireProjectAccess,
  requirePermission('workflow:view'),
  ProjectController.getStatuses
);

projectRouter.post(
  '/:projectId/statuses',
  requireProjectAccess,
  requirePermission('workflow:manage'),
  createStatusValidator,
  validate,
  ProjectController.createStatus
);

projectRouter.put(
  '/:projectId/statuses/reorder',
  requireProjectAccess,
  requirePermission('workflow:manage'),
  reorderStatusesValidator,
  validate,
  ProjectController.reorderStatuses
);

projectRouter.patch(
  '/:projectId/statuses/:statusId',
  requireProjectAccess,
  requirePermission('workflow:manage'),
  updateStatusValidator,
  validate,
  ProjectController.updateStatus
);

projectRouter.delete(
  '/:projectId/statuses/:statusId',
  requireProjectAccess,
  requirePermission('workflow:manage'),
  ProjectController.deleteStatus
);

module.exports = {
  workspaceProjectRouter,
  projectRouter,
};
