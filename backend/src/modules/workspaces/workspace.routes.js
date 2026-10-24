const express = require('express');
const router = express.Router();
const WorkspaceController = require('./workspace.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');
const validate = require('../../middlewares/validate.middleware');
const {
  createWorkspaceValidator,
  updateWorkspaceValidator,
  deleteWorkspaceValidator,
  createInviteValidator,
  changeMemberRoleValidator,
  transferOwnershipValidator,
  acceptTransferValidator,
} = require('./workspace.validator');

// All workspace routes require authentication (Layer 1)
router.use(authenticate);

// 1. Workspace Collection Routes
router.post('/', createWorkspaceValidator, validate, WorkspaceController.createWorkspace);
router.get('/', WorkspaceController.getUserWorkspaces);
router.post('/accept-transfer', acceptTransferValidator, validate, WorkspaceController.acceptOwnershipTransfer);

// 2. Workspace-Specific Routes (Protected by Layer 2 Gate 1: requireWorkspaceMember)
router.get(
  '/:workspaceId',
  requireWorkspaceMember,
  requirePermission('workspace:view'),
  WorkspaceController.getWorkspaceDetails
);

router.patch(
  '/:workspaceId',
  requireWorkspaceMember,
  requirePermission('workspace:edit'),
  updateWorkspaceValidator,
  validate,
  WorkspaceController.updateWorkspace
);

router.delete(
  '/:workspaceId',
  requireWorkspaceMember,
  requirePermission('workspace:delete'),
  deleteWorkspaceValidator,
  validate,
  WorkspaceController.deleteWorkspace
);

router.post(
  '/:workspaceId/leave',
  requireWorkspaceMember,
  requirePermission('workspace:leave'),
  WorkspaceController.leaveWorkspace
);

// 3. Member Management Routes
router.get(
  '/:workspaceId/members',
  requireWorkspaceMember,
  requirePermission('workspace:view'),
  WorkspaceController.getWorkspaceMembers
);

router.patch(
  '/:workspaceId/members/:memberId/role',
  requireWorkspaceMember,
  requirePermission('member:change_role'),
  changeMemberRoleValidator,
  validate,
  WorkspaceController.changeMemberRole
);

router.delete(
  '/:workspaceId/members/:memberId',
  requireWorkspaceMember,
  requirePermission('member:remove'),
  WorkspaceController.removeMember
);

// 4. Invite Management Routes
router.post(
  '/:workspaceId/invites',
  requireWorkspaceMember,
  requirePermission('member:invite'),
  createInviteValidator,
  validate,
  WorkspaceController.createInvite
);

router.get(
  '/:workspaceId/invites',
  requireWorkspaceMember,
  requirePermission('member:manage_invites'),
  WorkspaceController.listInvites
);

router.delete(
  '/:workspaceId/invites/:inviteId',
  requireWorkspaceMember,
  requirePermission('member:manage_invites'),
  WorkspaceController.revokeInvite
);

// 5. Two-Step Ownership Transfer (Step 1)
router.post(
  '/:workspaceId/transfer-ownership',
  requireWorkspaceMember,
  requirePermission('workspace:transfer'),
  transferOwnershipValidator,
  validate,
  WorkspaceController.initiateOwnershipTransfer
);

// 6. Audit Logs
router.get(
  '/:workspaceId/audit-logs',
  requireWorkspaceMember,
  requirePermission('audit:view'),
  WorkspaceController.getAuditLogs
);

// 7. Workspace Export (Owner & Admin)
router.get(
  '/:workspaceId/export',
  requireWorkspaceMember,
  requirePermission('workspace:export'),
  WorkspaceController.exportWorkspace
);

module.exports = router;

