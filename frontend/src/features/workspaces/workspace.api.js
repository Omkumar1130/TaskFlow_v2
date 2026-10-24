import axiosClient from '../../api/axiosClient';
import { API_ENDPOINTS } from '../../api/endpoints';

export const workspaceApi = {
  // Get all user workspaces
  getUserWorkspaces: async () => {
    const res = await axiosClient.get(API_ENDPOINTS.WORKSPACES.BASE);
    return res.data;
  },

  // Create workspace
  createWorkspace: async (name) => {
    const res = await axiosClient.post(API_ENDPOINTS.WORKSPACES.BASE, { name });
    return res.data;
  },

  // Get workspace details and members
  getWorkspaceDetails: async (workspaceId) => {
    const res = await axiosClient.get(API_ENDPOINTS.WORKSPACES.DETAIL(workspaceId));
    return res.data;
  },

  // Get workspace members with live stats
  getWorkspaceMembers: async (workspaceId) => {
    const res = await axiosClient.get(API_ENDPOINTS.WORKSPACES.MEMBERS(workspaceId));
    return res.data;
  },

  // Update workspace name
  updateWorkspace: async (workspaceId, { name }) => {
    const res = await axiosClient.patch(API_ENDPOINTS.WORKSPACES.DETAIL(workspaceId), { name });
    return res.data;
  },

  // Delete workspace (Owner only)
  deleteWorkspace: async (workspaceId, { password, confirmName }) => {
    const res = await axiosClient.delete(API_ENDPOINTS.WORKSPACES.DETAIL(workspaceId), {
      data: { password, confirmName },
    });
    return res.data;
  },

  // Leave workspace (non-owners)
  leaveWorkspace: async (workspaceId) => {
    const res = await axiosClient.post(API_ENDPOINTS.WORKSPACES.LEAVE(workspaceId));
    return res.data;
  },

  // Create invite (email or shareable link)
  createInvite: async (workspaceId, { role = 'Member', email = null, isPublicLink = false }) => {
    const res = await axiosClient.post(API_ENDPOINTS.WORKSPACES.INVITES(workspaceId), {
      role,
      email,
      isPublicLink,
    });
    return res.data;
  },

  // List active invites
  listInvites: async (workspaceId) => {
    const res = await axiosClient.get(API_ENDPOINTS.WORKSPACES.INVITES(workspaceId));
    return res.data;
  },

  // Revoke invite
  revokeInvite: async (workspaceId, inviteId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.WORKSPACES.REVOKE_INVITE(workspaceId, inviteId));
    return res.data;
  },

  // Public preview of invite
  getInviteDetails: async (token) => {
    const res = await axiosClient.get(API_ENDPOINTS.INVITES.DETAIL(token));
    return res.data;
  },

  // Accept invite
  acceptInvite: async (token) => {
    const res = await axiosClient.post(API_ENDPOINTS.INVITES.ACCEPT(token));
    return res.data;
  },

  // Change member role (Owner only)
  changeMemberRole: async (workspaceId, memberId, role) => {
    const res = await axiosClient.patch(API_ENDPOINTS.WORKSPACES.MEMBER_ROLE(workspaceId, memberId), { role });
    return res.data;
  },

  // Remove member
  removeMember: async (workspaceId, memberId) => {
    const res = await axiosClient.delete(API_ENDPOINTS.WORKSPACES.REMOVE_MEMBER(workspaceId, memberId));
    return res.data;
  },

  // Step 1: Initiate ownership transfer
  initiateOwnershipTransfer: async (workspaceId, { targetUserId, password }) => {
    const res = await axiosClient.post(API_ENDPOINTS.WORKSPACES.TRANSFER_OWNERSHIP(workspaceId), {
      targetUserId,
      password,
    });
    return res.data;
  },

  // Step 2: Accept ownership transfer
  acceptOwnershipTransfer: async (token) => {
    const res = await axiosClient.post(API_ENDPOINTS.WORKSPACES.ACCEPT_TRANSFER, { token });
    return res.data;
  },

  // View audit logs
  getAuditLogs: async (workspaceId, limit = 50, offset = 0) => {
    const res = await axiosClient.get(`${API_ENDPOINTS.WORKSPACES.AUDIT_LOGS(workspaceId)}?limit=${limit}&offset=${offset}`);
    return res.data;
  },

  // Export full workspace data (JSON or CSV)
  exportWorkspace: async (workspaceId, format = 'json') => {
    return await axiosClient.get(`${API_ENDPOINTS.WORKSPACES.EXPORT(workspaceId)}?format=${format}`, {
      responseType: format === 'csv' ? 'text' : 'json',
    });
  },
};

