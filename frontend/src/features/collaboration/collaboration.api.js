import axiosClient from '../../api/axiosClient';

export const collaborationApi = {
  getComments: async (taskId) => {
    const res = await axiosClient.get(`/tasks/${taskId}/comments`);
    return res.data;
  },

  createComment: async (taskId, content) => {
    const res = await axiosClient.post(`/tasks/${taskId}/comments`, { content });
    return res.data;
  },

  updateComment: async (commentId, content) => {
    const res = await axiosClient.patch(`/comments/${commentId}`, { content });
    return res.data;
  },

  deleteComment: async (commentId) => {
    const res = await axiosClient.delete(`/comments/${commentId}`);
    return res.data;
  },

  getTaskActivities: async (taskId) => {
    const res = await axiosClient.get(`/activities/tasks/${taskId}/activities`);
    return res.data;
  },

  getProjectActivities: async (projectId) => {
    const res = await axiosClient.get(`/activities/projects/${projectId}/activities`);
    return res.data;
  },
};
