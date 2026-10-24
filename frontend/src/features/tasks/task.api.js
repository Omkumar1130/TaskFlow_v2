import axiosClient from '../../api/axiosClient';
import { API_ENDPOINTS } from '../../api/endpoints';

export const taskApi = {
  // Get tasks for a project with optional filters
  getTasks: async (projectId, filters = {}) => {
    const res = await axiosClient.get(API_ENDPOINTS.TASKS.BY_PROJECT(projectId), {
      params: filters,
    });
    return res.data;
  },

  // Get single task details (including subtasks)
  getTask: async (taskId) => {
    const res = await axiosClient.get(API_ENDPOINTS.TASKS.DETAIL(taskId));
    return res.data;
  },

  // Create a new task
  createTask: async (projectId, taskData) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.BY_PROJECT(projectId), taskData);
    return res.data;
  },

  // Update task
  updateTask: async (taskId, fields) => {
    const res = await axiosClient.patch(API_ENDPOINTS.TASKS.DETAIL(taskId), fields);
    return res.data;
  },

  // Reorder tasks in batch (e.g. Kanban column drops)
  reorderTasks: async (tasks) => {
    const res = await axiosClient.put(API_ENDPOINTS.TASKS.REORDER, { tasks });
    return res.data;
  },

  // Archive task
  archiveTask: async (taskId) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.ARCHIVE(taskId));
    return res;
  },

  // Restore task
  restoreTask: async (taskId) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.RESTORE(taskId));
    return res;
  },

  // Soft-delete task (move to trash)
  trashTask: async (taskId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.TASKS.DETAIL(taskId));
    return res;
  },

  // Restore from trash
  restoreTrashTask: async (taskId) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.RESTORE_TRASH(taskId));
    return res;
  },

  // Purge task permanently (Owner only)
  purgeTask: async (taskId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.TASKS.PURGE(taskId));
    return res;
  },

  // Subtasks
  createSubtask: async (taskId, title) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.SUBTASKS(taskId), { title });
    return res.data;
  },

  updateSubtask: async (taskId, subtaskId, fields) => {
    const res = await axiosClient.patch(API_ENDPOINTS.TASKS.SUBTASK_DETAIL(taskId, subtaskId), fields);
    return res.data;
  },

  deleteSubtask: async (taskId, subtaskId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.TASKS.SUBTASK_DETAIL(taskId, subtaskId));
    return res.data;
  },

  // My Tasks across all projects
  getMyTasks: async () => {
    const res = await axiosClient.get(API_ENDPOINTS.DASHBOARD.MY_TASKS);
    return res.data;
  },

  // Workspace Labels
  getWorkspaceLabels: async () => {
    const res = await axiosClient.get(API_ENDPOINTS.TASKS.LABELS);
    return res.data;
  },

  createLabel: async (data) => {
    const res = await axiosClient.post(API_ENDPOINTS.TASKS.LABELS, data);
    return res.data;
  },
};
