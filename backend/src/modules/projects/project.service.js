const pool = require('../../config/db');
const ProjectRepository = require('./project.repository');
const WorkspaceRepository = require('../workspaces/workspace.repository');
const AuditLogRepository = require('../workspaces/auditLog.repository');
const AppError = require('../../utils/AppError');

class ProjectService {
  /**
   * Create a new project with default workflow statuses and audit logging
   */
  static async createProject({ workspaceId, name, description, color, icon, isOpenToWorkspace, userId, ipAddress }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const projectId = await ProjectRepository.create(
        {
          workspace_id: workspaceId,
          name,
          description: description || null,
          color: color || '#4f46e5',
          icon: icon || 'folder',
          is_open_to_workspace: Boolean(isOpenToWorkspace),
          created_by: userId,
        },
        connection
      );

      // Seed the 3 default statuses ('To Do', 'In Progress', 'Done')
      await ProjectRepository.seedDefaultStatuses(workspaceId, projectId, connection);

      // If private, automatically assign creator as member
      if (!isOpenToWorkspace) {
        await ProjectRepository.addMember(projectId, userId, connection);
      }

      // Record immutable audit log
      await AuditLogRepository.log(
        {
          workspace_id: workspaceId,
          actor_id: userId,
          action: 'project:create',
          entity_type: 'project',
          entity_id: projectId,
          details: { name, color, icon, is_open_to_workspace: Boolean(isOpenToWorkspace) },
          ip_address: ipAddress,
        },
        connection
      );

      await connection.commit();

      const project = await ProjectRepository.findById(projectId, workspaceId);
      const statuses = await ProjectRepository.findStatuses(projectId, workspaceId);
      return { ...project, statuses };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  /**
   * List projects accessible to current user within workspace
   */
  static async getProjects(workspaceId, { userId, role, isArchived = false }) {
    const projects = await ProjectRepository.findAllByWorkspace(workspaceId, {
      userId,
      role,
      isArchived: Boolean(isArchived),
    });
    return projects;
  }

  /**
   * Get single project details including workflow statuses and member roster
   */
  static async getProjectById(projectId, workspaceId) {
    const project = await ProjectRepository.findById(projectId, workspaceId);
    if (!project) {
      throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
    }

    const statuses = await ProjectRepository.findStatuses(projectId, workspaceId);
    let members = [];

    if (project.is_open_to_workspace) {
      // If open to workspace, all workspace members are eligible assignees
      const wsMembers = await WorkspaceRepository.findMembers(workspaceId);
      members = (wsMembers || []).map((m) => ({
        id: m.user_id,
        user_id: m.user_id,
        full_name: m.full_name,
        email: m.email,
        avatar_url: m.avatar_url,
        role: m.role,
      }));
    } else {
      // If private, assigned members + workspace owners/admins are eligible
      const projMembers = await ProjectRepository.findMembers(projectId);
      const wsMembers = await WorkspaceRepository.findMembers(workspaceId);
      const memberMap = new Map();

      (projMembers || []).forEach((m) => {
        memberMap.set(m.user_id, {
          id: m.user_id,
          user_id: m.user_id,
          full_name: m.full_name,
          email: m.email,
          avatar_url: m.avatar_url,
        });
      });

      (wsMembers || []).forEach((m) => {
        if ((m.role === 'Owner' || m.role === 'Admin') && !memberMap.has(m.user_id)) {
          memberMap.set(m.user_id, {
            id: m.user_id,
            user_id: m.user_id,
            full_name: m.full_name,
            email: m.email,
            avatar_url: m.avatar_url,
            role: m.role,
          });
        }
      });

      members = Array.from(memberMap.values());
    }

    return {
      ...project,
      statuses,
      members,
    };
  }

  /**
   * Update project fields
   */
  static async updateProject(projectId, workspaceId, fields, userId, ipAddress) {
    const updated = await ProjectRepository.update(projectId, workspaceId, fields);
    if (!updated) {
      throw new AppError('Project not found or no changes made.', 400, 'UPDATE_FAILED');
    }

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: userId,
      action: 'project:update',
      entity_type: 'project',
      entity_id: projectId,
      details: fields,
      ip_address: ipAddress,
    });

    return await ProjectRepository.findById(projectId, workspaceId);
  }

  /**
   * Archive project
   */
  static async archiveProject(projectId, workspaceId, userId, ipAddress) {
    await ProjectRepository.setArchiveStatus(projectId, workspaceId, true);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: userId,
      action: 'project:archive',
      entity_type: 'project',
      entity_id: projectId,
      details: { is_archived: true },
      ip_address: ipAddress,
    });

    return { message: 'Project archived successfully.' };
  }

  /**
   * Restore (unarchive) project
   */
  static async restoreProject(projectId, workspaceId, userId, ipAddress) {
    await ProjectRepository.setArchiveStatus(projectId, workspaceId, false);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: userId,
      action: 'project:restore',
      entity_type: 'project',
      entity_id: projectId,
      details: { is_archived: false },
      ip_address: ipAddress,
    });

    return { message: 'Project restored successfully.' };
  }

  /**
   * Permanently delete project
   * Strict Rule: Owner only AND must be archived first (409 Conflict if active)
   */
  static async deleteProject(projectId, workspaceId, project, userRole, userId, ipAddress) {
    if (userRole !== 'Owner') {
      throw new AppError('Only workspace Owners can permanently delete projects.', 403, 'FORBIDDEN_OWNER_ONLY');
    }

    if (!project.is_archived) {
      throw new AppError(
        'Project must be archived before it can be permanently deleted.',
        409,
        'PROJECT_NOT_ARCHIVED'
      );
    }

    await ProjectRepository.delete(projectId, workspaceId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: userId,
      action: 'project:delete',
      entity_type: 'project',
      entity_id: projectId,
      details: { name: project.name },
      ip_address: ipAddress,
    });

    return { message: 'Project permanently deleted.' };
  }

  /**
   * Get members assigned to private project
   */
  static async getMembers(projectId) {
    return await ProjectRepository.findMembers(projectId);
  }

  /**
   * Assign member to private project
   */
  static async addMember(projectId, workspaceId, memberUserId, actorId, ipAddress) {
    // Check that memberUserId is actually a member of this workspace
    const [wmRows] = await pool.query(
      `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
      [workspaceId, memberUserId]
    );

    if (!wmRows || wmRows.length === 0) {
      throw new AppError('User is not a member of this workspace.', 422, 'NOT_WORKSPACE_MEMBER');
    }

    await ProjectRepository.addMember(projectId, memberUserId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actorId,
      action: 'project:member_added',
      entity_type: 'project',
      entity_id: projectId,
      details: { added_user_id: memberUserId },
      ip_address: ipAddress,
    });

    return await ProjectRepository.findMembers(projectId);
  }

  /**
   * Remove member from private project
   */
  static async removeMember(projectId, workspaceId, memberUserId, actorId, ipAddress) {
    await ProjectRepository.removeMember(projectId, memberUserId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: actorId,
      action: 'project:member_removed',
      entity_type: 'project',
      entity_id: projectId,
      details: { removed_user_id: memberUserId },
      ip_address: ipAddress,
    });

    return await ProjectRepository.findMembers(projectId);
  }

  /**
   * Workflow Statuses: Get all statuses for project
   */
  static async getStatuses(projectId, workspaceId) {
    return await ProjectRepository.findStatuses(projectId, workspaceId);
  }

  /**
   * Workflow Statuses: Create custom status
   */
  static async createStatus(projectId, workspaceId, { name, color, position, is_completed_status }) {
    const existing = await ProjectRepository.findStatuses(projectId, workspaceId);
    const finalPosition = position !== undefined ? position : existing.length;

    const statusId = await ProjectRepository.createStatus({
      workspace_id: workspaceId,
      project_id: projectId,
      name,
      color: color || '#64748b',
      position: finalPosition,
      is_completed_status: Boolean(is_completed_status),
    });

    const updatedList = await ProjectRepository.findStatuses(projectId, workspaceId);
    return updatedList.find((s) => s.id === statusId) || null;
  }

  /**
   * Workflow Statuses: Update status
   */
  static async updateStatus(statusId, projectId, workspaceId, fields) {
    await ProjectRepository.updateStatus(statusId, projectId, workspaceId, fields);
    const updatedList = await ProjectRepository.findStatuses(projectId, workspaceId);
    return updatedList.find((s) => s.id === statusId) || null;
  }

  /**
   * Workflow Statuses: Delete status
   * Enforces Hard Deny on default statuses and checks task count
   */
  static async deleteStatus(statusId, projectId, workspaceId) {
    const statuses = await ProjectRepository.findStatuses(projectId, workspaceId);
    const targetStatus = statuses.find((s) => s.id === Number(statusId));

    if (!targetStatus) {
      throw new AppError('Status not found.', 404, 'STATUS_NOT_FOUND');
    }

    if (targetStatus.is_default) {
      throw new AppError(
        'Default workflow statuses (To Do, In Progress, Done) cannot be deleted.',
        403,
        'CANNOT_DELETE_DEFAULT_STATUS'
      );
    }

    if (targetStatus.task_count > 0) {
      throw new AppError(
        'Cannot delete status column containing active tasks. Move tasks to another status first.',
        422,
        'STATUS_CONTAINS_TASKS'
      );
    }

    await ProjectRepository.deleteStatus(statusId, projectId, workspaceId);
    return { message: 'Status deleted successfully.' };
  }

  /**
   * Workflow Statuses: Reorder status columns
   */
  static async reorderStatuses(projectId, workspaceId, statusPositions) {
    await ProjectRepository.updateStatusPositions(projectId, workspaceId, statusPositions);
    return await ProjectRepository.findStatuses(projectId, workspaceId);
  }
}

module.exports = ProjectService;
