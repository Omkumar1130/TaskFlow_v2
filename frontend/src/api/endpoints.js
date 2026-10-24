export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    REFRESH: '/api/v1/auth/refresh',
    LOGOUT: '/api/v1/auth/logout',
    ME: '/api/v1/auth/me',
    FORGOT_PASSWORD: '/api/v1/auth/forgot-password',
    RESET_PASSWORD: '/api/v1/auth/reset-password',
  },
  // Workspaces
  WORKSPACES: {
    BASE: '/api/v1/workspaces',
    DETAIL: (id) => `/api/v1/workspaces/${id}`,
    LEAVE: (id) => `/api/v1/workspaces/${id}/leave`,
    MEMBERS: (id) => `/api/v1/workspaces/${id}/members`,
    MEMBER_ROLE: (id, memberId) => `/api/v1/workspaces/${id}/members/${memberId}/role`,
    REMOVE_MEMBER: (id, memberId) => `/api/v1/workspaces/${id}/members/${memberId}`,
    INVITES: (id) => `/api/v1/workspaces/${id}/invites`,
    REVOKE_INVITE: (id, inviteId) => `/api/v1/workspaces/${id}/invites/${inviteId}`,
    TRANSFER_OWNERSHIP: (id) => `/api/v1/workspaces/${id}/transfer-ownership`,
    ACCEPT_TRANSFER: '/api/v1/workspaces/accept-transfer',
    AUDIT_LOGS: (id) => `/api/v1/workspaces/${id}/audit-logs`,
    EXPORT: (id) => `/api/v1/workspaces/${id}/export`,
  },
  // Invites (Public & Accept)
  INVITES: {
    DETAIL: (token) => `/api/v1/invites/${token}`,
    ACCEPT: (token) => `/api/v1/invites/${token}/accept`,
  },
  // Projects
  PROJECTS: {
    BY_WORKSPACE: (workspaceId) => `/api/v1/workspaces/${workspaceId}/projects`,
    DETAIL: (projectId) => `/api/v1/projects/${projectId}`,
    ARCHIVE: (projectId) => `/api/v1/projects/${projectId}/archive`,
    RESTORE: (projectId) => `/api/v1/projects/${projectId}/restore`,
    MEMBERS: (projectId) => `/api/v1/projects/${projectId}/members`,
    REMOVE_MEMBER: (projectId, userId) => `/api/v1/projects/${projectId}/members/${userId}`,
    STATUSES: (projectId) => `/api/v1/projects/${projectId}/statuses`,
    STATUS_DETAIL: (projectId, statusId) => `/api/v1/projects/${projectId}/statuses/${statusId}`,
    REORDER_STATUSES: (projectId) => `/api/v1/projects/${projectId}/statuses/reorder`,
  },
  // Tasks
  TASKS: {
    BY_PROJECT: (projectId) => `/api/v1/projects/${projectId}/tasks`,
    DETAIL: (taskId) => `/api/v1/tasks/${taskId}`,
    REORDER: '/api/v1/tasks/reorder',
    ARCHIVE: (taskId) => `/api/v1/tasks/${taskId}/archive`,
    RESTORE: (taskId) => `/api/v1/tasks/${taskId}/restore`,
    RESTORE_TRASH: (taskId) => `/api/v1/tasks/${taskId}/restore-trash`,
    PURGE: (taskId) => `/api/v1/tasks/${taskId}/purge`,
    SUBTASKS: (taskId) => `/api/v1/tasks/${taskId}/subtasks`,
    SUBTASK_DETAIL: (taskId, subtaskId) => `/api/v1/tasks/${taskId}/subtasks/${subtaskId}`,
    COMMENTS: (taskId) => `/api/v1/tasks/${taskId}/comments`,
    LABELS: '/api/v1/tasks/labels',
  },
  // Dashboard & Metrics
  DASHBOARD: {
    MY_TASKS: '/api/v1/dashboard/my-tasks',
    METRICS: (workspaceId) => `/api/v1/dashboard/metrics?workspaceId=${workspaceId}`,
  },
  // Global Search
  SEARCH: (query) => `/api/v1/search?q=${encodeURIComponent(query)}`,
};
