const NotificationRepository = require('./notification.repository');

class NotificationService {
  async getNotifications(userId, { limit, offset, unreadOnly } = {}) {
    return NotificationRepository.findByUser(userId, { limit, offset, unreadOnly });
  }

  async getUnreadCount(userId) {
    return NotificationRepository.countUnread(userId);
  }

  async markAsRead(id, userId) {
    return NotificationRepository.markAsRead(id, userId);
  }

  async markAllAsRead(userId) {
    return NotificationRepository.markAllAsRead(userId);
  }

  async getPreferences(userId) {
    return NotificationRepository.getPreferences(userId);
  }

  async updatePreferences(userId, prefs) {
    return NotificationRepository.updatePreferences(userId, prefs);
  }

  async notifyMention({ workspaceId, userId, actorId, actorName, taskTitle, taskId, projectId }) {
    if (userId === actorId) return; // Do not notify oneself

    const prefs = await NotificationRepository.getPreferences(userId);
    if (!prefs.notify_mentions) return;

    return NotificationRepository.createNotification({
      workspaceId,
      userId,
      actorId,
      type: 'MENTION',
      title: `${actorName || 'A team member'} mentioned you`,
      message: `You were mentioned in a comment on task "${taskTitle}"`,
      link: `/projects/${projectId}?task=${taskId}`,
    });
  }

  async notifyAssignment({ workspaceId, userId, actorId, actorName, taskTitle, taskId, projectId }) {
    if (userId === actorId) return;

    const prefs = await NotificationRepository.getPreferences(userId);
    if (!prefs.notify_assignments) return;

    return NotificationRepository.createNotification({
      workspaceId,
      userId,
      actorId,
      type: 'TASK_ASSIGNED',
      title: 'Task Assigned',
      message: `${actorName || 'Someone'} assigned you to "${taskTitle}"`,
      link: `/projects/${projectId}?task=${taskId}`,
    });
  }

  async notifyStatusChange({ workspaceId, userId, actorId, actorName, taskTitle, taskId, projectId, newStatusName }) {
    if (!userId || userId === actorId) return;

    const prefs = await NotificationRepository.getPreferences(userId);
    if (!prefs.notify_status_changes) return;

    return NotificationRepository.createNotification({
      workspaceId,
      userId,
      actorId,
      type: 'STATUS_CHANGED',
      title: 'Task Status Updated',
      message: `${actorName || 'Someone'} moved "${taskTitle}" to "${newStatusName}"`,
      link: `/projects/${projectId}?task=${taskId}`,
    });
  }
}

module.exports = new NotificationService();
