const ProjectService = require('./project.service');

class ProjectController {
  static async createProject(req, res, next) {
    try {
      const { name, description, color, icon, is_open_to_workspace } = req.body;
      const project = await ProjectService.createProject({
        workspaceId: req.workspace.id,
        name,
        description,
        color,
        icon,
        isOpenToWorkspace: is_open_to_workspace,
        userId: req.user.id,
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        data: project,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getProjects(req, res, next) {
    try {
      const isArchived = req.query.is_archived === 'true';
      const projects = await ProjectService.getProjects(req.workspace.id, {
        userId: req.user.id,
        role: req.workspace.role,
        isArchived,
      });

      res.status(200).json({
        success: true,
        data: projects,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getProjectDetails(req, res, next) {
    try {
      const project = await ProjectService.getProjectById(req.project.id, req.workspace.id);
      res.status(200).json({
        success: true,
        data: project,
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateProject(req, res, next) {
    try {
      const updated = await ProjectService.updateProject(
        req.project.id,
        req.workspace.id,
        req.body,
        req.user.id,
        req.ip
      );

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }

  static async archiveProject(req, res, next) {
    try {
      const result = await ProjectService.archiveProject(
        req.project.id,
        req.workspace.id,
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

  static async restoreProject(req, res, next) {
    try {
      const result = await ProjectService.restoreProject(
        req.project.id,
        req.workspace.id,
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

  static async deleteProject(req, res, next) {
    try {
      const result = await ProjectService.deleteProject(
        req.project.id,
        req.workspace.id,
        req.project,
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

  static async getMembers(req, res, next) {
    try {
      const members = await ProjectService.getMembers(req.project.id);
      res.status(200).json({
        success: true,
        data: members,
      });
    } catch (err) {
      next(err);
    }
  }

  static async addMember(req, res, next) {
    try {
      const members = await ProjectService.addMember(
        req.project.id,
        req.workspace.id,
        req.body.userId,
        req.user.id,
        req.ip
      );

      res.status(200).json({
        success: true,
        data: members,
      });
    } catch (err) {
      next(err);
    }
  }

  static async removeMember(req, res, next) {
    try {
      const userId = parseInt(req.params.userId, 10);
      const members = await ProjectService.removeMember(
        req.project.id,
        req.workspace.id,
        userId,
        req.user.id,
        req.ip
      );

      res.status(200).json({
        success: true,
        data: members,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getStatuses(req, res, next) {
    try {
      const statuses = await ProjectService.getStatuses(req.project.id, req.workspace.id);
      res.status(200).json({
        success: true,
        data: statuses,
      });
    } catch (err) {
      next(err);
    }
  }

  static async createStatus(req, res, next) {
    try {
      const status = await ProjectService.createStatus(
        req.project.id,
        req.workspace.id,
        req.body
      );

      res.status(201).json({
        success: true,
        data: status,
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateStatus(req, res, next) {
    try {
      const statusId = parseInt(req.params.statusId, 10);
      const status = await ProjectService.updateStatus(
        statusId,
        req.project.id,
        req.workspace.id,
        req.body
      );

      res.status(200).json({
        success: true,
        data: status,
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteStatus(req, res, next) {
    try {
      const statusId = parseInt(req.params.statusId, 10);
      const result = await ProjectService.deleteStatus(
        statusId,
        req.project.id,
        req.workspace.id
      );

      res.status(200).json({
        success: true,
        message: result.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async reorderStatuses(req, res, next) {
    try {
      const statuses = await ProjectService.reorderStatuses(
        req.project.id,
        req.workspace.id,
        req.body.statuses
      );

      res.status(200).json({
        success: true,
        data: statuses,
      });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = ProjectController;
