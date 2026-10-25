import axiosClient from '../../api/axiosClient';

export const notificationApi = {
  getNotifications: async (params = {}) => {
    const res = await axiosClient.get('/api/v1/notifications', { params });
    return res.data;
  },

  getUnreadCount: async () => {
    const res = await axiosClient.get('/api/v1/notifications/unread-count');
    return res.data.unreadCount;
  },

  markAsRead: async (id) => {
    const res = await axiosClient.patch(`/api/v1/notifications/${id}/read`);
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await axiosClient.post('/api/v1/notifications/mark-all-read');
    return res.data;
  },

  getPreferences: async () => {
    const res = await axiosClient.get('/api/v1/notifications/preferences');
    return res.data;
  },

  updatePreferences: async (prefs) => {
    const res = await axiosClient.put('/api/v1/notifications/preferences', prefs);
    return res.data;
  },
};
