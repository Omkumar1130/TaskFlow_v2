import { useState, useEffect, useCallback } from 'react';

const PINNED_PROJECTS_KEY = 'taskflow_pinned_projects';
const PINNED_WORKSPACES_KEY = 'taskflow_pinned_workspaces';

// Default initial seeds matching screenshot aesthetic if none saved yet
const DEFAULT_PINNED_PROJECTS = [
  { id: 'proj-ecommerce', name: 'E-Commerce Platform', color: '#8b5cf6', initial: 'E', taskCount: 93 },
  { id: 'proj-mobile', name: 'Mobile App Redesign', color: '#ec4899', initial: 'M', taskCount: 89 },
  { id: 'proj-marketing', name: 'Marketing Campaign Q2', color: '#10b981', initial: 'C', taskCount: 75 },
];

export function usePinned() {
  const [pinnedProjects, setPinnedProjects] = useState(() => {
    try {
      const saved = localStorage.getItem(PINNED_PROJECTS_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_PINNED_PROJECTS;
    } catch {
      return DEFAULT_PINNED_PROJECTS;
    }
  });

  const [pinnedWorkspaces, setPinnedWorkspaces] = useState(() => {
    try {
      const saved = localStorage.getItem(PINNED_WORKSPACES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save to localStorage whenever updated
  useEffect(() => {
    try {
      localStorage.setItem(PINNED_PROJECTS_KEY, JSON.stringify(pinnedProjects));
    } catch (e) {
      console.error('Failed to save pinned projects:', e);
    }
  }, [pinnedProjects]);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_WORKSPACES_KEY, JSON.stringify(pinnedWorkspaces));
    } catch (e) {
      console.error('Failed to save pinned workspaces:', e);
    }
  }, [pinnedWorkspaces]);

  const isProjectPinned = useCallback(
    (projectId) => pinnedProjects.some((p) => String(p.id) === String(projectId)),
    [pinnedProjects]
  );

  const isWorkspacePinned = useCallback(
    (workspaceId) => pinnedWorkspaces.some((w) => String(w.id) === String(workspaceId)),
    [pinnedWorkspaces]
  );

  const togglePinProject = useCallback((project) => {
    setPinnedProjects((prev) => {
      const exists = prev.some((p) => String(p.id) === String(project.id));
      if (exists) {
        return prev.filter((p) => String(p.id) !== String(project.id));
      }
      const initial = (project.name || 'P').trim()[0].toUpperCase();
      const colors = ['#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#3b82f6', '#06b6d4'];
      const randomColor = colors[Math.abs(String(project.id).split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % colors.length];

      return [
        ...prev,
        {
          id: project.id,
          name: project.name,
          color: project.color || randomColor,
          initial,
          taskCount: project.task_count || 0,
        },
      ];
    });
  }, []);

  const togglePinWorkspace = useCallback((workspace) => {
    setPinnedWorkspaces((prev) => {
      const exists = prev.some((w) => String(w.id) === String(workspace.id));
      if (exists) {
        return prev.filter((w) => String(w.id) !== String(workspace.id));
      }
      return [
        ...prev,
        {
          id: workspace.id,
          name: workspace.name,
          role: workspace.role || 'Member',
          initial: (workspace.name || 'W').trim()[0].toUpperCase(),
        },
      ];
    });
  }, []);

  return {
    pinnedProjects,
    pinnedWorkspaces,
    isProjectPinned,
    isWorkspacePinned,
    togglePinProject,
    togglePinWorkspace,
  };
}
