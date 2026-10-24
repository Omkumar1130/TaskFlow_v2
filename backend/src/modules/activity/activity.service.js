const ActivityRepository = require('./activity.repository');

class ActivityService {
  async log({ workspaceId, projectId, taskId, userId, action, details }) {
    return ActivityRepository.logActivity({
      workspaceId,
      projectId,
      taskId,
      userId,
      action,
      details,
    });
  }

  async getTaskActivities(taskId, limit) {
    return ActivityRepository.findByTaskId(taskId, limit);
  }

  async getProjectActivities(projectId, limit) {
    return ActivityRepository.findByProjectId(projectId, limit);
  }

  async getWorkspaceActivities(workspaceId, limit) {
    return ActivityRepository.findByWorkspaceId(workspaceId, limit);
  }
}

module.exports = new ActivityService();
