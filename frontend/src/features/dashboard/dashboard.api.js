import axiosClient from '../../api/axiosClient';

export const dashboardApi = {
  getOverview: async () => {
    const res = await axiosClient.get('/dashboard/overview');
    return res.data;
  },

  getMyTasks: async () => {
    const res = await axiosClient.get('/dashboard/my-tasks');
    return res.data;
  },
};
