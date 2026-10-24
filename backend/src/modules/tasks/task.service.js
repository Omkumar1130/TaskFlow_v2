const pool = require('../../config/db');
const TaskRepository = require('./task.repository');
const ProjectRepository = require('../projects/project.repository');
const AuditLogRepository = require('../workspaces/auditLog.repository');
const NotificationService = require('../notifications/notification.service');
const ActivityService = require('../activity/activity.service');
const AppError = require('../../utils/AppError');

class TaskService {
  /**
   * Helper to verify if user has access to a project
   */
  static async verifyProjectAccess(projectId, workspaceId, user, userRole) {
    const project = await ProjectRepository.findById(projectId, workspaceId);
    if (!project) {
      throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
    }

    if (userRole !== 'Owner' && userRole !== 'Admin') {
      if (!project.is_open_to_workspace) {
        const [members] = await pool.query(
          `SELECT id FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
          [projectId, user.id]
        );
        if (!members || members.length === 0) {
          throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
        }
      }
    }

    return project;
  }

  /**
   * Helper to verify if an assignee has access to the project
   */
  static async verifyAssigneeEligibility(projectId, workspaceId, assigneeId, isOpenToWorkspace) {
    if (!assigneeId) return true;

    // Check assignee is a workspace member
    const [wmRows] = await pool.query(
      `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
      [workspaceId, assigneeId]
    );

    if (!wmRows || wmRows.length === 0) {
      throw new AppError('Assignee is not a member of this workspace.', 422, 'ASSIGNEE_NOT_IN_WORKSPACE');
    }

    const assigneeRole = wmRows[0].role;
    // Owners and Admins always have access
    if (assigneeRole === 'Owner' || assigneeRole === 'Admin') return true;

    // If project is private, assignee must be in project_members
    if (!isOpenToWorkspace) {
      const [pmRows] = await pool.query(
        `SELECT id FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1`,
        [projectId, assigneeId]
      );
      if (!pmRows || pmRows.length === 0) {
        throw new AppError(
          'Cannot assign task to a member who does not have access to this private project.',
          422,
          'ASSIGNEE_NO_PROJECT_ACCESS'
        );
      }
    }

    return true;
  }

  /**
   * Create task
   */
  static async createTask({ projectId, workspaceId, user, userRole, title, description, priority, statusId, assigneeId, dueDate, labelIds, ipAddress }) {
    const project = await this.verifyProjectAccess(projectId, workspaceId, user, userRole);

    if (project.is_archived) {
      throw new AppError('Cannot create tasks in an archived project.', 409, 'PROJECT_ARCHIVED_READ_ONLY');
    }

    // Determine status
    let finalStatusId = statusId;
    if (!finalStatusId) {
      const statuses = await ProjectRepository.findStatuses(projectId, workspaceId);
      if (!statuses || statuses.length === 0) {
        throw new AppError('Project has no workflow statuses defined.', 422, 'NO_WORKFLOW_STATUSES');
      }
      finalStatusId = statuses[0].id;
    }

    // Verify assignee eligibility
    if (assigneeId) {
      await this.verifyAssigneeEligibility(projectId, workspaceId, assigneeId, project.is_open_to_workspace);
    }

    // Calculate position at end of column
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM tasks WHERE project_id = ? AND status_id = ? AND deleted_at IS NULL`,
      [projectId, finalStatusId]
    );
    const position = countRows[0].total || 0;

    const taskId = await TaskRepository.create({
      workspace_id: workspaceId,
      project_id: projectId,
      status_id: finalStatusId,
      title,
      description: description || null,
      priority: priority || 'MEDIUM',
      assignee_id: assigneeId || null,
      reporter_id: user.id,
      due_date: dueDate || null,
      position,
    });

    if (labelIds && Array.isArray(labelIds) && labelIds.length > 0) {
      await TaskRepository.setTaskLabels(taskId, labelIds);
    }

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: user.id,
      action: 'task:create',
      entity_type: 'task',
      entity_id: taskId,
      details: { title, project_id: projectId, status_id: finalStatusId },
      ip_address: ipAddress,
    });

    // Activity log
    try {
      await ActivityService.log({
        workspaceId,
        projectId,
        taskId,
        userId: user.id,
        action: 'TASK_CREATED',
        details: { title, priority: priority || 'MEDIUM' },
      });
    } catch (actErr) {
      console.error('[Activity Log Error]', actErr);
    }

    // Notification for assignee
    if (assigneeId && Number(assigneeId) !== Number(user.id)) {
      try {
        await NotificationService.notifyAssignment({
          workspaceId,
          userId: assigneeId,
          actorId: user.id,
          actorName: user.full_name,
          taskTitle: title,
          taskId,
          projectId,
        });
      } catch (notifErr) {
        console.error('[Notification Error]', notifErr);
      }
    }

    return await TaskRepository.findById(taskId, workspaceId);
  }

  /**
   * List tasks for a project
   */
  static async getTasksByProject(projectId, workspaceId, user, userRole, filters) {
    await this.verifyProjectAccess(projectId, workspaceId, user, userRole);
    return await TaskRepository.findAllByProject(projectId, workspaceId, filters);
  }

  /**
   * Get single task with subtasks
   */
  static async getTaskById(taskId, workspaceId, user, userRole) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    await this.verifyProjectAccess(task.project_id, workspaceId, user, userRole);
    const subtasks = await TaskRepository.findSubtasks(taskId);

    return {
      ...task,
      subtasks,
    };
  }

  /**
   * Get current user's assigned tasks
   */
  static async getMyTasks(userId, workspaceId) {
    return await TaskRepository.findMyTasks(userId, workspaceId);
  }

  /**
   * Update task fields
   */
  static async updateTask(taskId, workspaceId, user, userRole, fields, ipAddress) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    const project = await this.verifyProjectAccess(task.project_id, workspaceId, user, userRole);
    if (project.is_archived) {
      throw new AppError('Cannot update tasks in an archived project.', 409, 'PROJECT_ARCHIVED_READ_ONLY');
    }

    if (fields.assignee_id !== undefined && fields.assignee_id !== null) {
      await this.verifyAssigneeEligibility(task.project_id, workspaceId, fields.assignee_id, project.is_open_to_workspace);
    }

    await TaskRepository.update(taskId, workspaceId, fields);

    if (fields.label_ids !== undefined && Array.isArray(fields.label_ids)) {
      await TaskRepository.setTaskLabels(taskId, fields.label_ids);
    }

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: user.id,
      action: 'task:update',
      entity_type: 'task',
      entity_id: taskId,
      details: fields,
      ip_address: ipAddress,
    });

    // Assignment notification & activity
    if (fields.assignee_id !== undefined && Number(fields.assignee_id) !== Number(task.assignee_id)) {
      if (fields.assignee_id && Number(fields.assignee_id) !== Number(user.id)) {
        try {
          await NotificationService.notifyAssignment({
            workspaceId,
            userId: fields.assignee_id,
            actorId: user.id,
            actorName: user.full_name,
            taskTitle: task.title,
            taskId,
            projectId: task.project_id,
          });
        } catch (notifErr) {
          console.error('[Notification Error]', notifErr);
        }
      }

      try {
        await ActivityService.log({
          workspaceId,
          projectId: task.project_id,
          taskId,
          userId: user.id,
          action: 'TASK_ASSIGNED',
          details: { old_assignee_id: task.assignee_id, new_assignee_id: fields.assignee_id },
        });
      } catch (actErr) {
        console.error('[Activity Log Error]', actErr);
      }
    }

    // Status change notification & activity
    if (fields.status_id !== undefined && Number(fields.status_id) !== Number(task.status_id)) {
      const recipientId = task.assignee_id || (Number(task.reporter_id) !== Number(user.id) ? task.reporter_id : null);
      if (recipientId && Number(recipientId) !== Number(user.id)) {
        try {
          const statuses = await ProjectRepository.findStatuses(task.project_id, workspaceId);
          const newStatus = statuses.find((s) => Number(s.id) === Number(fields.status_id));
          await NotificationService.notifyStatusChange({
            workspaceId,
            userId: recipientId,
            actorId: user.id,
            actorName: user.full_name,
            taskTitle: task.title,
            taskId,
            projectId: task.project_id,
            newStatusName: newStatus?.name || 'Updated Status',
          });
        } catch (notifErr) {
          console.error('[Notification Error]', notifErr);
        }
      }

      try {
        await ActivityService.log({
          workspaceId,
          projectId: task.project_id,
          taskId,
          userId: user.id,
          action: 'STATUS_CHANGED',
          details: { old_status_id: task.status_id, new_status_id: fields.status_id },
        });
      } catch (actErr) {
        console.error('[Activity Log Error]', actErr);
      }
    }

    return await TaskRepository.findById(taskId, workspaceId);
  }

  /**
   * Reorder tasks / Move between columns in Kanban
   */
  static async reorderTasks(workspaceId, taskPositions, user, userRole) {
    if (!taskPositions || taskPositions.length === 0) return [];
    await TaskRepository.reorderTasks(workspaceId, taskPositions);
    return { success: true };
  }

  /**
   * Archive / Restore task
   */
  static async setArchiveStatus(taskId, workspaceId, isArchived, user, userRole, ipAddress) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    // Role check: Owner/Admin can archive any; Member can only archive own created task
    if (userRole === 'Member' && Number(task.reporter_id) !== Number(user.id)) {
      throw new AppError('Members can only archive their own created tasks.', 403, 'FORBIDDEN_OWN_ONLY');
    }

    await TaskRepository.setArchiveStatus(taskId, workspaceId, isArchived);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: user.id,
      action: isArchived ? 'task:archive' : 'task:restore',
      entity_type: 'task',
      entity_id: taskId,
      details: { is_archived: isArchived },
      ip_address: ipAddress,
    });

    return { message: isArchived ? 'Task archived successfully.' : 'Task restored successfully.' };
  }

  /**
   * Soft-delete task (move to trash)
   */
  static async softDeleteTask(taskId, workspaceId, user, userRole, ipAddress) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    if (userRole === 'Member' && Number(task.reporter_id) !== Number(user.id)) {
      throw new AppError('Members can only delete their own created tasks.', 403, 'FORBIDDEN_OWN_ONLY');
    }

    await TaskRepository.softDelete(taskId, workspaceId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: user.id,
      action: 'task:trash',
      entity_type: 'task',
      entity_id: taskId,
      details: { title: task.title },
      ip_address: ipAddress,
    });

    return { message: 'Task moved to trash.' };
  }

  /**
   * Restore from trash
   */
  static async restoreFromTrash(taskId, workspaceId, user, userRole, ipAddress) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    await TaskRepository.restoreFromTrash(taskId, workspaceId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: user.id,
      action: 'task:restore_trash',
      entity_type: 'task',
      entity_id: taskId,
      details: { title: task.title },
      ip_address: ipAddress,
    });

    return { message: 'Task restored from trash.' };
  }

  /**
   * Permanently purge task (Owner only)
   */
  static async purgeTask(taskId, workspaceId, userRole, userId, ipAddress) {
    if (userRole !== 'Owner') {
      throw new AppError('Only workspace Owners can permanently purge tasks.', 403, 'FORBIDDEN_OWNER_ONLY');
    }

    await TaskRepository.purge(taskId, workspaceId);

    await AuditLogRepository.log({
      workspace_id: workspaceId,
      actor_id: userId,
      action: 'task:purge',
      entity_type: 'task',
      entity_id: taskId,
      details: {},
      ip_address: ipAddress,
    });

    return { message: 'Task permanently purged.' };
  }

  /**
   * Subtasks: Create
   */
  static async createSubtask(taskId, workspaceId, user, userRole, title) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    await this.verifyProjectAccess(task.project_id, workspaceId, user, userRole);

    const existing = await TaskRepository.findSubtasks(taskId);
    const subtaskId = await TaskRepository.createSubtask(taskId, title, existing.length);
    return await TaskRepository.findSubtasks(taskId);
  }

  /**
   * Subtasks: Update / Toggle
   */
  static async updateSubtask(subtaskId, taskId, workspaceId, user, userRole, fields) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    await this.verifyProjectAccess(task.project_id, workspaceId, user, userRole);
    await TaskRepository.updateSubtask(subtaskId, taskId, fields);
    return await TaskRepository.findSubtasks(taskId);
  }

  /**
   * Subtasks: Delete
   */
  static async deleteSubtask(subtaskId, taskId, workspaceId, user, userRole) {
    const task = await TaskRepository.findById(taskId, workspaceId);
    if (!task) {
      throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    }

    await this.verifyProjectAccess(task.project_id, workspaceId, user, userRole);
    await TaskRepository.deleteSubtask(subtaskId, taskId);
    return await TaskRepository.findSubtasks(taskId);
  }

  /**
   * Workspace Labels
   */
  static async getWorkspaceLabels(workspaceId) {
    return await TaskRepository.findWorkspaceLabels(workspaceId);
  }

  static async createWorkspaceLabel(workspaceId, name, color) {
    await TaskRepository.createLabel(workspaceId, name, color);
    return await TaskRepository.findWorkspaceLabels(workspaceId);
  }
}

module.exports = TaskService;
