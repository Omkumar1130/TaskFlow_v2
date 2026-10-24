const express = require('express');
const ActivityController = require('./activity.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate);
router.use(requireWorkspaceMember);

// /api/v1/tasks/:taskId/activities
router.get(
  '/tasks/:taskId/activities',
  requirePermission('activity:view'),
  ActivityController.getTaskActivities
);

// /api/v1/projects/:projectId/activities
router.get(
  '/projects/:projectId/activities',
  requirePermission('activity:view'),
  ActivityController.getProjectActivities
);

// /api/v1/workspaces/activities
router.get(
  '/workspaces/activities',
  requirePermission('activity:view'),
  ActivityController.getWorkspaceActivities
);

module.exports = router;
