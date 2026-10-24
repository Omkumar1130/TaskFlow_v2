const ActivityService = require('./activity.service');
const { apiResponse } = require('../../utils/apiResponse');

class ActivityController {
  async getTaskActivities(req, res, next) {
    try {
      const { taskId } = req.params;
      const { limit = 50 } = req.query;
      const activities = await ActivityService.getTaskActivities(taskId, limit);
      return apiResponse.success(res, 200, activities);
    } catch (err) {
      next(err);
    }
  }

  async getProjectActivities(req, res, next) {
    try {
      const { projectId } = req.params;
      const { limit = 50 } = req.query;
      const activities = await ActivityService.getProjectActivities(projectId, limit);
      return apiResponse.success(res, 200, activities);
    } catch (err) {
      next(err);
    }
  }

  async getWorkspaceActivities(req, res, next) {
    try {
      const workspaceId = req.workspace.id;
      const { limit = 50 } = req.query;
      const activities = await ActivityService.getWorkspaceActivities(workspaceId, limit);
      return apiResponse.success(res, 200, activities);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ActivityController();
