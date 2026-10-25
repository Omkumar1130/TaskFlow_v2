const NotificationService = require('./notification.service');
const { successResponse } = require('../../utils/apiResponse');

class NotificationController {
  async getNotifications(req, res, next) {
    try {
      const { limit = 20, offset = 0, unread } = req.query;
      const notifications = await NotificationService.getNotifications(req.user.id, {
        limit,
        offset,
        unreadOnly: unread === 'true' || unread === '1',
      });
      return successResponse(res, notifications);
    } catch (err) {
      next(err);
    }
  }

  async getUnreadCount(req, res, next) {
    try {
      const count = await NotificationService.getUnreadCount(req.user.id);
      return successResponse(res, { unreadCount: count });
    } catch (err) {
      next(err);
    }
  }

  async markAsRead(req, res, next) {
    try {
      const { id } = req.params;
      const notification = await NotificationService.markAsRead(id, req.user.id);
      return successResponse(res, notification);
    } catch (err) {
      next(err);
    }
  }

  async markAllAsRead(req, res, next) {
    try {
      const updatedCount = await NotificationService.markAllAsRead(req.user.id);
      return successResponse(res, { updatedCount });
    } catch (err) {
      next(err);
    }
  }

  async getPreferences(req, res, next) {
    try {
      const prefs = await NotificationService.getPreferences(req.user.id);
      return successResponse(res, prefs);
    } catch (err) {
      next(err);
    }
  }

  async updatePreferences(req, res, next) {
    try {
      const prefs = await NotificationService.updatePreferences(req.user.id, req.body);
      return successResponse(res, prefs);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new NotificationController();
