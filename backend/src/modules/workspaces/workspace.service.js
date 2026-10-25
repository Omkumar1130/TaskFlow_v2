const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const withTransaction = require('../../database/transaction');
const AppError = require('../../utils/AppError');
const WorkspaceRepository = require('./workspace.repository');
const InviteRepository = require('./invite.repository');
const AuditLogRepository = require('./auditLog.repository');
const UserRepository = require('../users/user.repository');
const HierarchyPolicy = require('../../policies/hierarchy.policy');
const { hasPermission, ROLES } = require('../../policies/permissions');
const { areEmailsEqual, normalizeEmail } = require('../../utils/emailHelper');
const env = require('../../config/env');
const BrevoProvider = require('../../providers/mail/brevo.provider');
const logger = require('../../utils/logger');
const pool = require('../../config/db');

class WorkspaceService {
  /**
   * Helper to generate a clean, unique slug from name
   */
  static generateSlug(name) {
    const baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'workspace';
    const randomSuffix = crypto.randomBytes(3).toString('hex');
    return `${baseSlug}-${randomSuffix}`;
  }

  /**
   * Hash a raw token with SHA-256 for secure DB storage
   */
  static hashToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  /**
   * Create a new workspace
   * The creating user automatically becomes Owner (rank 100)
   */
  static async createWorkspace({ name, userId, ipAddress = null }) {
    if (!name || !name.trim()) {
      throw new AppError('Workspace name is required.', 400, 'VALIDATION_ERROR');
    }

    const trimmedName = name.trim();
    const slug = this.generateSlug(trimmedName);

    return await withTransaction(async (conn) => {
      // 1. Create workspace
      const workspaceId = await WorkspaceRepository.create(
        { name: trimmedName, slug, owner_id: userId },
        conn
      );

      // 2. Add creator as Owner
      await WorkspaceRepository.addMember(
        { workspace_id: workspaceId, user_id: userId, role: ROLES.OWNER },
        conn
      );

      // 3. Append to audit log
      await AuditLogRepository.log(
        {
          workspace_id: workspaceId,
          actor_id: userId,
          action: 'workspace.created',
          entity_type: 'workspace',
          entity_id: workspaceId,
          details: { name: trimmedName, slug },
          ip_address: ipAddress,
        },
        conn
      );

      return {
        id: workspaceId,
        name: trimmedName,
        slug,
        owner_id: userId,
        role: ROLES.OWNER,
        role_weight: 100,
      };
    });
  }

  /**
   * List all workspaces a user belongs to
   */
  static async getUserWorkspaces(userId) {
    return await WorkspaceRepository.findUserWorkspaces(userId);
  }

  /**
   * Get workspace details and member list
   * Respects member:view_emails permission
   */
  static async getWorkspaceDetails(workspaceId, actorRole) {
    const workspace = await WorkspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND');
    }

    const members = await WorkspaceRepository.findMembers(workspaceId);
    const canViewEmails = hasPermission(actorRole, 'member:view_emails');

    const sanitizedMembers = members.map((m) => ({
      id: m.id,
      user_id: m.user_id,
      full_name: m.full_name,
      avatar_url: m.avatar_url,
      role: m.role,
      role_weight: m.role_weight,
      joined_at: m.joined_at,
      email: canViewEmails ? m.email : undefined,
    }));

    return {
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        owner_id: workspace.owner_id,
        owner_name: workspace.owner_name,
        created_at: workspace.created_at,
        updated_at: workspace.updated_at,
      },
      members: sanitizedMembers,
    };
  }

  /**
   * Get all workspace members with workload stats
   * Respects member:view_emails permission
   */
  static async getWorkspaceMembers(workspaceId, actorRole) {
    const workspace = await WorkspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND');
    }

    const members = await WorkspaceRepository.findMembersWithStats(workspaceId);
    const canViewEmails = hasPermission(actorRole, 'member:view_emails');

    return members.map((m) => ({
      id: m.id,
      user_id: m.user_id,
      full_name: m.full_name,
      avatar_url: m.avatar_url,
      role: m.role,
      role_weight: m.role_weight,
      joined_at: m.joined_at,
      email: canViewEmails ? m.email : undefined,
      total_tasks: Number(m.total_tasks || 0),
      completed_tasks: Number(m.completed_tasks || 0),
      active_tasks: Number(m.active_tasks || 0),
      projects_count: Number(m.projects_count || 0),
    }));
  }

  /**
   * Update workspace name
   */
  static async updateWorkspace(workspaceId, actor, { name }, ipAddress = null) {
    if (!name || !name.trim()) {
      throw new AppError('Workspace name is required.', 400, 'VALIDATION_ERROR');
    }

    const trimmedName = name.trim();
    await WorkspaceRepository.update(workspaceId, { name: trimmedName });

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actor.id,
      action: 'workspace.updated',
      entity_type: 'workspace',
      entity_id: workspaceId,
      details: { name: trimmedName },
      ip_address: ipAddress,
    });

    return { id: workspaceId, name: trimmedName };
  }

  /**
   * Delete workspace (Owner only)
   * Requires password confirmation and exact name match
   */
  static async deleteWorkspace(workspaceId, actor, { password, confirmName }, ipAddress = null) {
    const workspace = await WorkspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND');
    }

    if (confirmName !== workspace.name) {
      throw new AppError('Confirmation name does not match workspace name.', 400, 'NAME_MISMATCH');
    }

    // Verify Owner password
    const user = await UserRepository.findByIdWithPassword(actor.id);
    if (!user || !user.password_hash) {
      throw new AppError('Password verification failed.', 401, 'INVALID_PASSWORD');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AppError('Incorrect password. Workspace deletion cancelled.', 403, 'INCORRECT_PASSWORD');
    }

    // Append to audit log before deletion
    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actor.id,
      action: 'workspace.deleted',
      entity_type: 'workspace',
      entity_id: workspaceId,
      details: { name: workspace.name },
      ip_address: ipAddress,
    });

    await WorkspaceRepository.delete(workspaceId);
    return true;
  }

  /**
   * Leave workspace
   * Non-owners only. Owner is locked until ownership transfer (Law 4)
   */
  static async leaveWorkspace(workspaceId, actor, ipAddress = null) {
    const member = await WorkspaceRepository.findMember(workspaceId, actor.id);
    if (!member) {
      throw new AppError('You are not a member of this workspace.', 404, 'NOT_A_MEMBER');
    }

    // Hierarchy Law 4: Last Owner Lock
    HierarchyPolicy.assertCanLeave(member);

    return await withTransaction(async (conn) => {
      // 1. Cascading cleanup: unassign assigned tasks in workspace
      await WorkspaceRepository.unassignTasksForMember(workspaceId, actor.id, conn);

      // 2. Remove member
      await WorkspaceRepository.removeMember(workspaceId, actor.id, conn);

      // 3. Audit log
      await AuditLogRepository.log(
        {
          workspace_id: workspaceId,
          actor_id: actor.id,
          action: 'member.left',
          entity_type: 'user',
          entity_id: actor.id,
          details: { role: member.role },
          ip_address: ipAddress,
        },
        conn
      );

      return true;
    });
  }

  /**
   * Create an invite (email or shareable link)
   * Role can be 'Member' or 'Admin' (Admin requires member:invite_admin permission and Owner rank)
   */
  static async createInvite(workspaceId, actor, { role = ROLES.MEMBER, email = null, isPublicLink = false }, ipAddress = null) {
    // Law 6: Shareable link ceiling
    HierarchyPolicy.assertInviteLinkRole(role, isPublicLink);

    // Law 2: Only grant downward
    HierarchyPolicy.assertCanGrantRole(actor, role);

    const normalizedEmail = email ? normalizeEmail(email) : null;

    // Generate random 32-byte hex token and hash it
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    // 7-day expiration
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const inviteId = await InviteRepository.create({
      workspace_id: workspaceId,
      invited_by: actor.id,
      token_hash: tokenHash,
      role,
      email: normalizedEmail,
      expires_at: expiresAt,
    });

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actor.id,
      action: 'invite.created',
      entity_type: 'invite',
      entity_id: inviteId,
      details: { role, email: normalizedEmail, isPublicLink },
      ip_address: ipAddress,
    });

    // Send invitation email if recipient email was provided
    if (normalizedEmail) {
      try {
        const workspace = await WorkspaceRepository.findById(workspaceId);
        const inviter = await UserRepository.findById(actor.id);
        const inviteUrl = `${env.CLIENT_URL}/invite/${rawToken}`;

        await BrevoProvider.sendInviteEmail({
          toEmail: normalizedEmail,
          workspaceName: workspace?.name || 'Workspace',
          inviterName: inviter?.full_name || 'A teammate',
          role,
          inviteUrl,
        });
      } catch (mailErr) {
        logger.error(`Failed to send invite email to ${normalizedEmail}: ${mailErr.message}`);
      }
    }

    return {
      id: inviteId,
      rawToken,
      role,
      email: normalizedEmail,
      expiresAt,
    };
  }

  /**
   * List active invites for a workspace
   */
  static async listInvites(workspaceId) {
    return await InviteRepository.findActiveByWorkspace(workspaceId);
  }

  /**
   * Revoke an invite
   */
  static async revokeInvite(workspaceId, inviteId, actor, ipAddress = null) {
    const invite = await InviteRepository.findById(inviteId, workspaceId);
    if (!invite) {
      throw new AppError('Invite not found.', 404, 'INVITE_NOT_FOUND');
    }

    await InviteRepository.revoke(inviteId, workspaceId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actor.id,
      action: 'invite.revoked',
      entity_type: 'invite',
      entity_id: inviteId,
      details: { role: invite.role, email: invite.email },
      ip_address: ipAddress,
    });

    return true;
  }

  /**
   * Get invite details by raw token (public or pre-acceptance check)
   */
  static async getInviteDetails(rawToken) {
    const tokenHash = this.hashToken(rawToken);
    const invite = await InviteRepository.findByTokenHash(tokenHash);

    if (!invite) {
      throw new AppError('Invite not found or invalid.', 404, 'INVITE_NOT_FOUND');
    }

    if (invite.revoked_at) {
      throw new AppError('This invite has been revoked by a workspace administrator.', 410, 'INVITE_REVOKED');
    }

    if (invite.accepted_at && invite.email) {
      throw new AppError('This invite has already been accepted.', 409, 'INVITE_ALREADY_ACCEPTED');
    }

    if (new Date(invite.expires_at) < new Date()) {
      throw new AppError('This invite link has expired.', 410, 'INVITE_EXPIRED');
    }

    return {
      workspace_id: invite.workspace_id,
      workspace_name: invite.workspace_name,
      workspace_slug: invite.workspace_slug,
      inviter_name: invite.inviter_name,
      role: invite.role,
      email: invite.email,
      expires_at: invite.expires_at,
    };
  }

  /**
   * Accept an invite
   */
  static async acceptInvite(rawToken, user, ipAddress = null) {
    const tokenHash = this.hashToken(rawToken);
    const invite = await InviteRepository.findByTokenHash(tokenHash);

    if (!invite) {
      throw new AppError('Invite not found or invalid.', 404, 'INVITE_NOT_FOUND');
    }

    if (invite.revoked_at) {
      throw new AppError('This invite has been revoked.', 410, 'INVITE_REVOKED');
    }

    if (invite.accepted_at && invite.email) {
      throw new AppError('This invite has already been accepted.', 409, 'INVITE_ALREADY_ACCEPTED');
    }

    if (new Date(invite.expires_at) < new Date()) {
      throw new AppError('This invite has expired.', 410, 'INVITE_EXPIRED');
    }

    // If invite was bound to a specific email, verify user's email matches (honoring Gmail dot-insensitivity)
    if (invite.email && !areEmailsEqual(invite.email, user.email)) {
      throw new AppError(
        `This invite was sent specifically to ${invite.email}. Please log in with that account.`,
        403,
        'INVITE_EMAIL_MISMATCH'
      );
    }

    // Check if user is already a member of this workspace
    const existingMember = await WorkspaceRepository.findMember(invite.workspace_id, user.id);
    if (existingMember) {
      throw new AppError(
        'You are already a member of this workspace. Invites never overwrite existing roles.',
        409,
        'ALREADY_WORKSPACE_MEMBER'
      );
    }

    return await withTransaction(async (conn) => {
      // 1. Add user to workspace_members with invite.role
      await WorkspaceRepository.addMember(
        { workspace_id: invite.workspace_id, user_id: user.id, role: invite.role },
        conn
      );

      // 2. Mark invite accepted if single-target email
      if (invite.email) {
        await InviteRepository.markAccepted(invite.id, conn);
      }

      // 3. Log to audit_logs
      await AuditLogRepository.log(
        {
          workspace_id: invite.workspace_id,
          actor_id: user.id,
          action: 'invite.accepted',
          entity_type: 'invite',
          entity_id: invite.id,
          details: { role: invite.role, user_id: user.id, email: user.email },
          ip_address: ipAddress,
        },
        conn
      );

      return {
        workspace_id: invite.workspace_id,
        workspace_name: invite.workspace_name,
        workspace_slug: invite.workspace_slug,
        role: invite.role,
      };
    });
  }

  /**
   * Change member role (Owner only)
   * Enforces Hierarchy Laws
   */
  static async changeMemberRole(workspaceId, actor, targetUserId, newRole, ipAddress = null) {
    // Law 3: No self-role modification
    HierarchyPolicy.assertNotSelf(actor.id, targetUserId);

    const targetMember = await WorkspaceRepository.findMember(workspaceId, targetUserId);
    if (!targetMember) {
      throw new AppError('Member not found in this workspace.', 404, 'MEMBER_NOT_FOUND');
    }

    // Law 1: Only act downward
    HierarchyPolicy.assertCanActOnMember(actor, targetMember);

    // Law 2: Only grant downward (Owner cannot grant Owner directly - must use ownership transfer)
    if (newRole === ROLES.OWNER) {
      throw new AppError('Cannot grant Owner role directly. Use the Ownership Transfer flow.', 400, 'USE_OWNERSHIP_TRANSFER');
    }
    HierarchyPolicy.assertCanGrantRole(actor, newRole);

    return await withTransaction(async (conn) => {
      // 1. Update role
      await WorkspaceRepository.updateMemberRole(workspaceId, targetUserId, newRole, conn);

      // 2. If demoted from Admin to Member: cascading cleanups
      if (targetMember.role === ROLES.ADMIN && newRole === ROLES.MEMBER) {
        // Unassign from tasks where they might lack project access
        await WorkspaceRepository.unassignTasksForMember(workspaceId, targetUserId, conn);
      }

      // 3. Audit log
      await AuditLogRepository.log(
        {
          workspace_id: workspaceId,
          actor_id: actor.id,
          action: 'member.role_changed',
          entity_type: 'member',
          entity_id: targetUserId,
          details: { oldRole: targetMember.role, newRole },
          ip_address: ipAddress,
        },
        conn
      );

      return {
        user_id: targetUserId,
        role: newRole,
      };
    });
  }

  /**
   * Remove a member from the workspace
   */
  static async removeMember(workspaceId, actor, targetUserId, ipAddress = null) {
    // Law 3: No self-role modification
    HierarchyPolicy.assertNotSelf(actor.id, targetUserId);

    const targetMember = await WorkspaceRepository.findMember(workspaceId, targetUserId);
    if (!targetMember) {
      throw new AppError('Member not found in this workspace.', 404, 'MEMBER_NOT_FOUND');
    }

    // Law 1: Only act downward
    HierarchyPolicy.assertCanActOnMember(actor, targetMember);

    // If target is Admin, actor must have member:remove_admin permission
    if (targetMember.role === ROLES.ADMIN && !hasPermission(actor.role, 'member:remove_admin')) {
      throw new AppError('Only the Workspace Owner can remove an Admin.', 403, 'INSUFFICIENT_PERMISSIONS');
    }

    return await withTransaction(async (conn) => {
      // 1. Cascading cleanup: unassign assigned tasks in this workspace
      await WorkspaceRepository.unassignTasksForMember(workspaceId, targetUserId, conn);

      // 2. Remove member record
      await WorkspaceRepository.removeMember(workspaceId, targetUserId, conn);

      // 3. Audit log
      await AuditLogRepository.log(
        {
          workspace_id: workspaceId,
          actor_id: actor.id,
          action: 'member.removed',
          entity_type: 'member',
          entity_id: targetUserId,
          details: { role: targetMember.role },
          ip_address: ipAddress,
        },
        conn
      );

      return true;
    });
  }

  /**
   * Step 1 of Two-Step Atomic Ownership Transfer
   * Owner re-authenticates with password and specifies an existing workspace member
   */
  static async initiateOwnershipTransfer(workspaceId, actor, { targetUserId, password }, ipAddress = null) {
    // Law 3: No self-role modification
    HierarchyPolicy.assertNotSelf(actor.id, targetUserId);

    // Verify Owner password
    const user = await UserRepository.findByIdWithPassword(actor.id);
    if (!user || !user.password_hash) {
      throw new AppError('Password verification failed.', 401, 'INVALID_PASSWORD');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new AppError('Incorrect password. Ownership transfer cancelled.', 403, 'INCORRECT_PASSWORD');
    }

    // Verify target user is an active member of this workspace
    const targetMember = await WorkspaceRepository.findMember(workspaceId, targetUserId);
    if (!targetMember) {
      throw new AppError('Target user must be an existing member of this workspace.', 404, 'MEMBER_NOT_FOUND');
    }

    // Generate secure token (valid for 48 hours)
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const transferId = await WorkspaceRepository.createOwnershipTransfer({
      workspace_id: workspaceId,
      from_user_id: actor.id,
      to_user_id: targetUserId,
      token_hash: tokenHash,
      expires_at: expiresAt,
    });

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actor.id,
      action: 'ownership_transfer.initiated',
      entity_type: 'ownership_transfer',
      entity_id: transferId,
      details: { to_user_id: targetUserId, target_name: targetMember.full_name },
      ip_address: ipAddress,
    });

    return {
      transferId,
      rawToken,
      to_user_id: targetUserId,
      target_name: targetMember.full_name,
      expires_at: expiresAt,
    };
  }

  /**
   * Step 2 of Two-Step Atomic Ownership Transfer
   * Target user accepts transfer
   * In a single SQL transaction: old Owner -> Admin, target -> Owner, workspace.owner_id updated
   */
  static async acceptOwnershipTransfer(rawToken, actor, ipAddress = null) {
    const tokenHash = this.hashToken(rawToken);
    const pendingTransfer = await WorkspaceRepository.findPendingTransferByHash(tokenHash);

    if (!pendingTransfer) {
      throw new AppError('Pending transfer request not found, expired, or already processed.', 404, 'TRANSFER_NOT_FOUND');
    }

    // Only the specified target user can accept
    if (String(pendingTransfer.to_user_id) !== String(actor.id)) {
      throw new AppError('You are not the designated recipient for this ownership transfer.', 403, 'UNAUTHORIZED_RECIPIENT');
    }

    return await withTransaction(async (conn) => {
      // Execute atomic swap
      await WorkspaceRepository.executeOwnershipTransfer(
        {
          workspace_id: pendingTransfer.workspace_id,
          from_user_id: pendingTransfer.from_user_id,
          to_user_id: pendingTransfer.to_user_id,
          transfer_id: pendingTransfer.id,
        },
        conn
      );

      // Audit log
      await AuditLogRepository.log(
        {
          workspace_id: pendingTransfer.workspace_id,
          actor_id: actor.id,
          action: 'ownership_transfer.completed',
          entity_type: 'workspace',
          entity_id: pendingTransfer.workspace_id,
          details: {
            from_user_id: pendingTransfer.from_user_id,
            to_user_id: pendingTransfer.to_user_id,
          },
          ip_address: ipAddress,
        },
        conn
      );

      return {
        workspace_id: pendingTransfer.workspace_id,
        workspace_name: pendingTransfer.workspace_name,
        new_role: ROLES.OWNER,
      };
    });
  }

  /**
   * Get audit logs for a workspace
   */
  static async getAuditLogs(workspaceId, limit = 50, offset = 0) {
    return await AuditLogRepository.findByWorkspaceId(workspaceId, limit, offset);
  }

  /**
   * Export full workspace data (JSON)
   * Governed by workspace:export permission (Owner & Admin)
   */
  static async exportWorkspaceData(workspaceId) {
    const workspace = await WorkspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new AppError('Workspace not found.', 404, 'WORKSPACE_NOT_FOUND');
    }
    const members = await WorkspaceRepository.findMembers(workspaceId);
    const invites = await InviteRepository.findActiveByWorkspace(workspaceId);
    const auditLogs = await AuditLogRepository.findByWorkspaceId(workspaceId, 100, 0);

    // Fetch projects with their statuses
    const [projects] = await pool.query(
      `SELECT id, name, description, color, icon, is_open_to_workspace, is_archived, created_at, updated_at
       FROM projects
       WHERE workspace_id = ?
       ORDER BY id ASC`,
      [workspaceId]
    );

    const [statuses] = await pool.query(
      `SELECT id, project_id, name, position, color, is_completed_status, is_default
       FROM project_statuses
       WHERE workspace_id = ?
       ORDER BY project_id ASC, position ASC`,
      [workspaceId]
    );

    const projectStatusesMap = {};
    statuses.forEach((s) => {
      if (!projectStatusesMap[s.project_id]) projectStatusesMap[s.project_id] = [];
      projectStatusesMap[s.project_id].push({
        id: s.id,
        name: s.name,
        color: s.color,
        position: s.position,
        is_completed_status: Boolean(s.is_completed_status),
      });
    });

    const projectsWithStatuses = projects.map((p) => ({
      ...p,
      statuses: projectStatusesMap[p.id] || [],
    }));

    // Fetch labels
    const [labels] = await pool.query(
      `SELECT id, name, color, created_at FROM labels WHERE workspace_id = ? ORDER BY id ASC`,
      [workspaceId]
    );

    // Fetch all tasks
    const [tasks] = await pool.query(
      `SELECT
         t.id, t.project_id, p.name AS project_name,
         t.status_id, s.name AS status_name, s.color AS status_color,
         t.title, t.description, t.priority,
         t.assignee_id, u.full_name AS assignee_name, u.email AS assignee_email,
         t.reporter_id, rep.full_name AS reporter_name,
         t.due_date, t.position, t.is_archived,
         t.created_at, t.updated_at
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       JOIN project_statuses s ON t.status_id = s.id
       LEFT JOIN users u ON t.assignee_id = u.id
       LEFT JOIN users rep ON t.reporter_id = rep.id
       WHERE t.workspace_id = ? AND t.deleted_at IS NULL
       ORDER BY p.name ASC, t.position ASC, t.id ASC`,
      [workspaceId]
    );

    // Fetch task labels map
    const [taskLabels] = await pool.query(
      `SELECT tl.task_id, l.name, l.color
       FROM task_labels tl
       JOIN labels l ON tl.label_id = l.id
       WHERE l.workspace_id = ?`,
      [workspaceId]
    );
    const taskLabelsMap = {};
    taskLabels.forEach((tl) => {
      if (!taskLabelsMap[tl.task_id]) taskLabelsMap[tl.task_id] = [];
      taskLabelsMap[tl.task_id].push({ name: tl.name, color: tl.color });
    });

    // Fetch subtasks
    const [subtasks] = await pool.query(
      `SELECT st.id, st.task_id, st.title, st.is_completed, st.position
       FROM subtasks st
       JOIN tasks t ON st.task_id = t.id
       WHERE t.workspace_id = ? AND t.deleted_at IS NULL
       ORDER BY st.task_id ASC, st.position ASC`,
      [workspaceId]
    );
    const subtasksMap = {};
    subtasks.forEach((st) => {
      if (!subtasksMap[st.task_id]) subtasksMap[st.task_id] = [];
      subtasksMap[st.task_id].push({
        id: st.id,
        title: st.title,
        is_completed: Boolean(st.is_completed),
      });
    });

    const enrichedTasks = tasks.map((t) => ({
      id: t.id,
      project_id: t.project_id,
      project_name: t.project_name,
      status_name: t.status_name,
      title: t.title,
      description: t.description || '',
      priority: t.priority,
      assignee: t.assignee_name ? { id: t.assignee_id, name: t.assignee_name, email: t.assignee_email } : null,
      reporter_name: t.reporter_name || 'System',
      due_date: t.due_date ? new Date(t.due_date).toISOString().substring(0, 10) : null,
      is_archived: Boolean(t.is_archived),
      labels: (taskLabelsMap[t.id] || []).map((l) => l.name),
      subtasks: subtasksMap[t.id] || [],
      created_at: t.created_at ? new Date(t.created_at).toISOString() : null,
      updated_at: t.updated_at ? new Date(t.updated_at).toISOString() : null,
    }));

    return {
      version: '1.0',
      export_type: 'taskflow_workspace_backup',
      exported_at: new Date().toISOString(),
      summary: {
        total_projects: projects.length,
        total_tasks: tasks.length,
        total_members: members.length,
        total_labels: labels.length,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        created_at: workspace.created_at,
      },
      members: members.map((m) => ({
        id: m.user_id,
        full_name: m.full_name,
        email: m.email,
        role: m.role,
        role_weight: m.role_weight,
        joined_at: m.joined_at,
      })),
      projects: projectsWithStatuses,
      labels,
      tasks: enrichedTasks,
      active_invites: invites.map((i) => ({
        id: i.id,
        role: i.role,
        email: i.email,
        expires_at: i.expires_at,
        created_at: i.created_at,
      })),
      recent_audit_logs: auditLogs,
    };
  }

  /**
   * Export tasks as CSV format (Excel UTF-8 optimized)
   */
  static async exportWorkspaceCSV(workspaceId) {
    const [tasks] = await pool.query(
      `SELECT
         t.id, p.name AS project_name, s.name AS status_name,
         t.title, t.description, t.priority,
         u.full_name AS assignee_name, u.email AS assignee_email,
         t.due_date, t.is_archived, t.created_at,
         (
           SELECT GROUP_CONCAT(l.name SEPARATOR ', ')
           FROM task_labels tl
           JOIN labels l ON tl.label_id = l.id
           WHERE tl.task_id = t.id
         ) AS label_names,
         (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id) AS subtask_count,
         (SELECT COUNT(*) FROM subtasks WHERE task_id = t.id AND is_completed = TRUE) AS completed_subtask_count
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       JOIN project_statuses s ON t.status_id = s.id
       LEFT JOIN users u ON t.assignee_id = u.id
       WHERE t.workspace_id = ? AND t.deleted_at IS NULL
       ORDER BY p.name ASC, t.id ASC`,
      [workspaceId]
    );

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'Task ID',
      'Project',
      'Status',
      'Title',
      'Priority',
      'Assignee',
      'Due Date',
      'Created At',
      'Description',
      'Assignee Email',
      'Labels',
      'Subtasks Total',
      'Subtasks Done',
      'Is Archived',
    ];

    const rows = tasks.map((t) => [
      t.id,
      escapeCSV(t.project_name),
      escapeCSV(t.status_name),
      escapeCSV(t.title),
      escapeCSV(t.priority),
      escapeCSV(t.assignee_name || 'Unassigned'),
      escapeCSV(t.due_date ? new Date(t.due_date).toISOString().substring(0, 10) : ''),
      escapeCSV(t.created_at ? new Date(t.created_at).toISOString() : ''),
      escapeCSV(t.description || ''),
      escapeCSV(t.assignee_email || ''),
      escapeCSV(t.label_names || ''),
      t.subtask_count || 0,
      t.completed_subtask_count || 0,
      t.is_archived ? 'Yes' : 'No',
    ]);

    // Prepend UTF-8 BOM (\uFEFF) so Excel on Windows opens columns seamlessly
    return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  }
}

module.exports = WorkspaceService;
