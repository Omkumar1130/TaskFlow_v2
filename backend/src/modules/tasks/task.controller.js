const TaskService = require('./task.service');

class TaskController {
  static async createTask(req, res, next) {
    try {
      const projectId = req.params.projectId || req.body.project_id;
      const { title, description, priority, status_id, assignee_id, due_date, label_ids } = req.body;

      const task = await TaskService.createTask({
        projectId: parseInt(projectId, 10),
        workspaceId: req.workspace.id,
        user: req.user,
        userRole: req.workspace.role,
        title,
        description,
        priority,
        statusId: status_id ? parseInt(status_id, 10) : undefined,
        assigneeId: assignee_id ? parseInt(assignee_id, 10) : null,
        dueDate: due_date || null,
        labelIds: Array.isArray(label_ids) ? label_ids.map(Number) : undefined,
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        data: task,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getTasksByProject(req, res, next) {
    try {
      const projectId = parseInt(req.params.projectId, 10);
      const { is_archived, is_deleted, search, priority, assignee_id, status_id, label_id } = req.query;

      const tasks = await TaskService.getTasksByProject(
        projectId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        {
          isArchived: is_archived === 'true',
          isDeleted: is_deleted === 'true',
          search,
          priority,
          assigneeId: assignee_id ? parseInt(assignee_id, 10) : undefined,
          statusId: status_id ? parseInt(status_id, 10) : undefined,
          labelId: label_id ? parseInt(label_id, 10) : undefined,
        }
      );

      res.status(200).json({
        success: true,
        data: tasks,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getTaskDetails(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const task = await TaskService.getTaskById(
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role
      );

      res.status(200).json({
        success: true,
        data: task,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getMyTasks(req, res, next) {
    try {
      const tasks = await TaskService.getMyTasks(req.user.id, req.workspace.id);
      res.status(200).json({
        success: true,
        data: tasks,
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const task = await TaskService.updateTask(
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        req.body,
        req.ip
      );

      res.status(200).json({
        success: true,
        data: task,
      });
    } catch (err) {
      next(err);
    }
  }

  static async reorderTasks(req, res, next) {
    try {
      const { tasks } = req.body;
      const result = await TaskService.reorderTasks(
        req.workspace.id,
        tasks,
        req.user,
        req.workspace.role
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  static async archiveTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const result = await TaskService.setArchiveStatus(
        taskId,
        req.workspace.id,
        true,
        req.user,
        req.workspace.role,
        req.ip
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async restoreTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const result = await TaskService.setArchiveStatus(
        taskId,
        req.workspace.id,
        false,
        req.user,
        req.workspace.role,
        req.ip
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async trashTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const result = await TaskService.softDeleteTask(
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        req.ip
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async restoreTrashTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const result = await TaskService.restoreFromTrash(
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        req.ip
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async purgeTask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const result = await TaskService.purgeTask(
        taskId,
        req.workspace.id,
        req.workspace.role,
        req.user.id,
        req.ip
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async createSubtask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const subtasks = await TaskService.createSubtask(
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        req.body.title
      );

      res.status(201).json({
        success: true,
        data: subtasks,
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateSubtask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const subtaskId = parseInt(req.params.subtaskId, 10);
      const subtasks = await TaskService.updateSubtask(
        subtaskId,
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role,
        req.body
      );

      res.status(200).json({
        success: true,
        data: subtasks,
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteSubtask(req, res, next) {
    try {
      const taskId = parseInt(req.params.taskId, 10);
      const subtaskId = parseInt(req.params.subtaskId, 10);
      const subtasks = await TaskService.deleteSubtask(
        subtaskId,
        taskId,
        req.workspace.id,
        req.user,
        req.workspace.role
      );

      res.status(200).json({
        success: true,
        data: subtasks,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getWorkspaceLabels(req, res, next) {
    try {
      const labels = await TaskService.getWorkspaceLabels(req.workspace.id);
      res.status(200).json({
        success: true,
        data: labels,
      });
    } catch (err) {
      next(err);
    }
  }

  static async createWorkspaceLabel(req, res, next) {
    try {
      const { name, color } = req.body;
      const labels = await TaskService.createWorkspaceLabel(
        req.workspace.id,
        name,
        color || '#6366f1'
      );
      res.status(201).json({
        success: true,
        data: labels,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = TaskController;
