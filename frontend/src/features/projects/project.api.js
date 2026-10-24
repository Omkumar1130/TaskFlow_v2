import axiosClient from '../../api/axiosClient';
import { API_ENDPOINTS } from '../../api/endpoints';

export const projectApi = {
  // Get projects in a workspace (with optional archive filter)
  getProjects: async (workspaceId, isArchived = false) => {
    const res = await axiosClient.get(API_ENDPOINTS.PROJECTS.BY_WORKSPACE(workspaceId), {
      params: { is_archived: isArchived },
    });
    return res.data;
  },

  // Get single project details (including statuses and members)
  getProject: async (projectId) => {
    const res = await axiosClient.get(API_ENDPOINTS.PROJECTS.DETAIL(projectId));
    return res.data;
  },

  // Create project
  createProject: async (workspaceId, { name, description, color, icon, is_open_to_workspace }) => {
    const res = await axiosClient.post(API_ENDPOINTS.PROJECTS.BY_WORKSPACE(workspaceId), {
      name,
      description,
      color,
      icon,
      is_open_to_workspace,
    });
    return res.data;
  },

  // Update project
  updateProject: async (projectId, fields) => {
    const res = await axiosClient.patch(API_ENDPOINTS.PROJECTS.DETAIL(projectId), fields);
    return res.data;
  },

  // Archive project
  archiveProject: async (projectId) => {
    const res = await axiosClient.post(API_ENDPOINTS.PROJECTS.ARCHIVE(projectId));
    return res;
  },

  // Restore project
  restoreProject: async (projectId) => {
    const res = await axiosClient.post(API_ENDPOINTS.PROJECTS.RESTORE(projectId));
    return res;
  },

  // Permanently delete project (Owner only, must be archived first)
  deleteProject: async (projectId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.PROJECTS.DETAIL(projectId));
    return res;
  },

  // Project Members
  getMembers: async (projectId) => {
    const res = await axiosClient.get(API_ENDPOINTS.PROJECTS.MEMBERS(projectId));
    return res.data;
  },

  addMember: async (projectId, userId) => {
    const res = await axiosClient.post(API_ENDPOINTS.PROJECTS.MEMBERS(projectId), { userId });
    return res.data;
  },

  removeMember: async (projectId, userId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.PROJECTS.REMOVE_MEMBER(projectId, userId));
    return res.data;
  },

  // Workflow Statuses
  getStatuses: async (projectId) => {
    const res = await axiosClient.get(API_ENDPOINTS.PROJECTS.STATUSES(projectId));
    return res.data;
  },

  createStatus: async (projectId, statusData) => {
    const res = await axiosClient.post(API_ENDPOINTS.PROJECTS.STATUSES(projectId), statusData);
    return res.data;
  },

  updateStatus: async (projectId, statusId, statusData) => {
    const res = await axiosClient.patch(API_ENDPOINTS.PROJECTS.STATUS_DETAIL(projectId, statusId), statusData);
    return res.data;
  },

  deleteStatus: async (projectId, statusId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.PROJECTS.STATUS_DETAIL(projectId, statusId));
    return res;
  },

  reorderStatuses: async (projectId, statuses) => {
    const res = await axiosClient.put(API_ENDPOINTS.PROJECTS.REORDER_STATUSES(projectId), { statuses });
    return res.data;
  },
};
