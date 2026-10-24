const WorkspaceService = require('./workspace.service');
const { successResponse } = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

class WorkspaceController {
  /**
   * POST /api/v1/workspaces
   * Create a new workspace
   */
  static createWorkspace = asyncHandler(async (req, res) => {
    const { name } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const workspace = await WorkspaceService.createWorkspace({
      name,
      userId: req.user.id,
      ipAddress,
    });

    return successResponse(res, workspace, 'Workspace created successfully', 201);
  });

  /**
   * GET /api/v1/workspaces
   * List all workspaces the user belongs to
   */
  static getUserWorkspaces = asyncHandler(async (req, res) => {
    const workspaces = await WorkspaceService.getUserWorkspaces(req.user.id);
    return successResponse(res, workspaces, 'Workspaces retrieved successfully', 200);
  });

  /**
   * GET /api/v1/workspaces/:workspaceId
   * Get workspace details and members
   */
  static getWorkspaceDetails = asyncHandler(async (req, res) => {
    const data = await WorkspaceService.getWorkspaceDetails(req.workspace.id, req.workspace.role);
    return successResponse(res, data, 'Workspace details retrieved successfully', 200);
  });

  /**
   * GET /api/v1/workspaces/:workspaceId/members
   * Get all members of the workspace with live stats
   */
  static getWorkspaceMembers = asyncHandler(async (req, res) => {
    const members = await WorkspaceService.getWorkspaceMembers(req.workspace.id, req.workspace.role);
    return successResponse(res, members, 'Workspace members retrieved successfully', 200);
  });

  /**
   * PATCH /api/v1/workspaces/:workspaceId
   * Update workspace name
   */
  static updateWorkspace = asyncHandler(async (req, res) => {
    const { name } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const updated = await WorkspaceService.updateWorkspace(
      req.workspace.id,
      req.user,
      { name },
      ipAddress
    );

    return successResponse(res, updated, 'Workspace updated successfully', 200);
  });

  /**
   * DELETE /api/v1/workspaces/:workspaceId
   * Delete workspace (Owner only)
   */
  static deleteWorkspace = asyncHandler(async (req, res) => {
    const { password, confirmName } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    await WorkspaceService.deleteWorkspace(
      req.workspace.id,
      req.user,
      { password, confirmName },
      ipAddress
    );

    return successResponse(res, null, 'Workspace deleted successfully', 200);
  });

  /**
   * POST /api/v1/workspaces/:workspaceId/leave
   * Leave workspace (Non-owners only)
   */
  static leaveWorkspace = asyncHandler(async (req, res) => {
    const ipAddress = req.ip || req.connection.remoteAddress;

    await WorkspaceService.leaveWorkspace(req.workspace.id, req.user, ipAddress);
    return successResponse(res, null, 'You have left the workspace', 200);
  });

  /**
   * POST /api/v1/workspaces/:workspaceId/invites
   * Create an email or shareable invite
   */
  static createInvite = asyncHandler(async (req, res) => {
    const { role, email, isPublicLink } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const invite = await WorkspaceService.createInvite(
      req.workspace.id,
      req.workspace,
      { role, email, isPublicLink: Boolean(isPublicLink) },
      ipAddress
    );

    return successResponse(res, invite, 'Invite created successfully', 201);
  });

  /**
   * GET /api/v1/workspaces/:workspaceId/invites
   * List active invites
   */
  static listInvites = asyncHandler(async (req, res) => {
    const invites = await WorkspaceService.listInvites(req.workspace.id);
    return successResponse(res, invites, 'Invites retrieved successfully', 200);
  });

  /**
   * DELETE /api/v1/workspaces/:workspaceId/invites/:inviteId
   * Revoke an invite
   */
  static revokeInvite = asyncHandler(async (req, res) => {
    const { inviteId } = req.params;
    const ipAddress = req.ip || req.connection.remoteAddress;

    await WorkspaceService.revokeInvite(req.workspace.id, inviteId, req.user, ipAddress);
    return successResponse(res, null, 'Invite revoked successfully', 200);
  });

  /**
   * GET /api/v1/invites/:token
   * Public preview of invite info
   */
  static getInviteDetails = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const invite = await WorkspaceService.getInviteDetails(token);
    return successResponse(res, invite, 'Invite details retrieved successfully', 200);
  });

  /**
   * POST /api/v1/invites/:token/accept
   * Accept an invite and join workspace
   */
  static acceptInvite = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const result = await WorkspaceService.acceptInvite(token, req.user, ipAddress);
    return successResponse(res, result, 'Successfully joined workspace', 200);
  });

  /**
   * PATCH /api/v1/workspaces/:workspaceId/members/:memberId/role
   * Promote or demote member (Owner only)
   */
  static changeMemberRole = asyncHandler(async (req, res) => {
    const { memberId } = req.params;
    const { role } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const result = await WorkspaceService.changeMemberRole(
      req.workspace.id,
      req.workspace,
      memberId,
      role,
      ipAddress
    );

    return successResponse(res, result, 'Member role updated successfully', 200);
  });

  /**
   * DELETE /api/v1/workspaces/:workspaceId/members/:memberId
   * Remove member from workspace
   */
  static removeMember = asyncHandler(async (req, res) => {
    const { memberId } = req.params;
    const ipAddress = req.ip || req.connection.remoteAddress;

    await WorkspaceService.removeMember(
      req.workspace.id,
      req.workspace,
      memberId,
      ipAddress
    );

    return successResponse(res, null, 'Member removed from workspace successfully', 200);
  });

  /**
   * POST /api/v1/workspaces/:workspaceId/transfer-ownership
   * Step 1 of Two-step Ownership Transfer (Owner only, requires password)
   */
  static initiateOwnershipTransfer = asyncHandler(async (req, res) => {
    const { targetUserId, password } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const result = await WorkspaceService.initiateOwnershipTransfer(
      req.workspace.id,
      req.user,
      { targetUserId, password },
      ipAddress
    );

    return successResponse(res, result, 'Ownership transfer initiated successfully', 200);
  });

  /**
   * POST /api/v1/workspaces/accept-transfer
   * Step 2 of Two-step Ownership Transfer (Target user accepts)
   */
  static acceptOwnershipTransfer = asyncHandler(async (req, res) => {
    const { token } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;

    const result = await WorkspaceService.acceptOwnershipTransfer(token, req.user, ipAddress);
    return successResponse(res, result, 'Ownership transferred successfully. You are now the Owner.', 200);
  });

  /**
   * GET /api/v1/workspaces/:workspaceId/audit-logs
   * View append-only audit logs (Owner & Admin only)
   */
  static getAuditLogs = asyncHandler(async (req, res) => {
    const { limit = 50, offset = 0 } = req.query;
    const logs = await WorkspaceService.getAuditLogs(req.workspace.id, limit, offset);
    return successResponse(res, logs, 'Audit logs retrieved successfully', 200);
  });

  /**
   * GET /api/v1/workspaces/:workspaceId/export
   * Export workspace data (Owner & Admin only)
   */
  static exportWorkspace = asyncHandler(async (req, res) => {
    const dateStr = new Date().toISOString().substring(0, 10);
    const slug = (req.workspace.slug || 'workspace').replace(/[^a-zA-Z0-9_-]/g, '-');

    if (req.query.format === 'csv') {
      const csv = await WorkspaceService.exportWorkspaceCSV(req.workspace.id);
      const filename = `taskflow-${slug}-tasks-${dateStr}.csv`;
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      return res.status(200).send(csv);
    }

    const data = await WorkspaceService.exportWorkspaceData(req.workspace.id);
    const filename = `taskflow-${slug}-backup-${dateStr}.json`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).send(JSON.stringify(data, null, 2));
  });
}

module.exports = WorkspaceController;
