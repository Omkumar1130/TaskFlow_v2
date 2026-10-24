import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { workspaceApi } from '../workspace.api';
import { useAuth } from '../../auth/context/AuthContext';

const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [currentWorkspace, setCurrentWorkspaceState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const setCurrentWorkspace = useCallback((ws) => {
    setCurrentWorkspaceState(ws);
    if (ws && ws.id) {
      localStorage.setItem('taskflow_current_workspace_id', String(ws.id));
    } else {
      localStorage.removeItem('taskflow_current_workspace_id');
    }
  }, []);

  const refreshWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setCurrentWorkspace(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const list = await workspaceApi.getUserWorkspaces();
      setWorkspaces(list || []);

      if (list && list.length > 0) {
        const savedId = localStorage.getItem('taskflow_current_workspace_id');
        const matched = list.find((w) => String(w.id) === savedId);
        setCurrentWorkspace(matched || list[0]);
      } else {
        setCurrentWorkspace(null);
      }
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    } finally {
      setLoading(false);
    }
  }, [user, setCurrentWorkspace]);

  useEffect(() => {
    refreshWorkspaces();
  }, [refreshWorkspaces]);

  const isOwner = currentWorkspace?.role === 'Owner';
  const isAdmin = currentWorkspace?.role === 'Admin';
  const isMember = currentWorkspace?.role === 'Member';
  const canManageMembers = isOwner || isAdmin;
  const canInvite = isOwner || isAdmin;
  const canEditWorkspace = isOwner || isAdmin;
  const canDeleteWorkspace = isOwner;

  const value = {
    workspaces,
    currentWorkspace,
    currentRole: currentWorkspace?.role || 'Member',
    loading,
    setCurrentWorkspace,
    refreshWorkspaces,
    isOwner,
    isAdmin,
    isMember,
    canManageMembers,
    canInvite,
    canEditWorkspace,
    canDeleteWorkspace,
    isCreateModalOpen,
    setIsCreateModalOpen,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
