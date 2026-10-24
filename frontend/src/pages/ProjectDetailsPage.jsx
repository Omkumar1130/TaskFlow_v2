import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { projectApi } from '../features/projects/project.api';
import { taskApi } from '../features/tasks/task.api';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import TaskCard from '../features/tasks/components/TaskCard';
import CreateTaskModal from '../features/tasks/components/CreateTaskModal';
import TaskDetailModal from '../features/tasks/components/TaskDetailModal';
import EditProjectModal from '../features/projects/components/EditProjectModal';
import ProjectMembersModal from '../features/projects/components/ProjectMembersModal';
import ManageStatusesModal from '../features/projects/components/ManageStatusesModal';

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { currentRole } = useWorkspace();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active View Tab: 'board' | 'list'
  const [viewMode, setViewMode] = useState('board');

  // Filter & Sort States
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [labelFilter, setLabelFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [workspaceLabels, setWorkspaceLabels] = useState([]);

  // Modals
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isStatusesOpen, setIsStatusesOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [createTaskStatusId, setCreateTaskStatusId] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  // Inline Quick-Add states per column
  const [quickAddColumnId, setQuickAddColumnId] = useState(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [quickAddLoading, setQuickAddLoading] = useState(false);

  const isOwner = currentRole === 'Owner';
  const isAdmin = currentRole === 'Admin';
  const canManage = isOwner || isAdmin;

  useEffect(() => {
    if (projectId) {
      loadProjectAndTasks();
    }
  }, [projectId]);

  const loadProjectAndTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const [projectData, taskList, labels] = await Promise.all([
        projectApi.getProject(projectId),
        taskApi.getTasks(projectId),
        taskApi.getWorkspaceLabels().catch(() => []),
      ]);
      setProject(projectData);
      setTasks(taskList);
      setWorkspaceLabels(labels || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  // Global Keyboard Shortcut: Press 'c' to Quick-Add task
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) {
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        if (!project?.is_archived) {
          e.preventDefault();
          const defaultStatus = project?.statuses && project.statuses.length > 0 ? project.statuses[0].id : null;
          setCreateTaskStatusId(defaultStatus);
          setIsCreateTaskOpen(true);
        }
      }
      if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey) {
        setViewMode('board');
      }
      if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey) {
        setViewMode('list');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project]);

  const handleArchiveProject = async () => {
    try {
      await projectApi.archiveProject(project.id);
      loadProjectAndTasks();
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to archive project.');
    }
  };

  const handleRestoreProject = async () => {
    try {
      await projectApi.restoreProject(project.id);
      loadProjectAndTasks();
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to restore project.');
    }
  };

  // Drag and Drop between Kanban Columns with Optimistic UI Update
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, targetStatusId) => {
    e.preventDefault();
    const taskIdStr = e.dataTransfer.getData('text/plain');
    if (!taskIdStr) return;

    const taskId = parseInt(taskIdStr, 10);
    const draggedTask = tasks.find((t) => t.id === taskId);
    if (!draggedTask || Number(draggedTask.status_id) === Number(targetStatusId)) return;

    // Optimistic Update
    const previousTasks = [...tasks];
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status_id: targetStatusId } : t))
    );

    try {
      await taskApi.updateTask(taskId, { status_id: targetStatusId });
    } catch (err) {
      // Revert if failed
      setTasks(previousTasks);
      alert(err.response?.data?.error?.message || err.message || 'Failed to move task.');
    }
  };

  // Quick Add handler
  const handleQuickAdd = async (statusId) => {
    if (!quickAddTitle.trim()) return;

    try {
      setQuickAddLoading(true);
      const newTask = await taskApi.createTask(projectId, {
        title: quickAddTitle.trim(),
        status_id: statusId,
        priority: 'MEDIUM',
      });

      setTasks((prev) => [...prev, newTask]);
      setQuickAddTitle('');
      setQuickAddColumnId(null);
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to create task.');
    } finally {
      setQuickAddLoading(false);
    }
  };

  const handleArchiveTask = async (task) => {
    try {
      await taskApi.archiveTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to archive task.');
    }
  };

  const handleTrashTask = async (task) => {
    try {
      await taskApi.trashTask(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to delete task.');
    }
  };

  // Filter Tasks
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredTasks = tasks.filter((t) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(q);
      const matchDesc = t.description && t.description.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc) return false;
    }
    if (priorityFilter && t.priority !== priorityFilter) return false;
    if (assigneeFilter) {
      if (assigneeFilter === 'unassigned') {
        if (t.assignee_id) return false;
      } else if (String(t.assignee_id) !== String(assigneeFilter)) {
        return false;
      }
    }
    if (labelFilter) {
      const hasLabel = t.labels && t.labels.some((l) => String(l.id) === String(labelFilter));
      if (!hasLabel) return false;
    }
    if (dateFilter) {
      if (dateFilter === 'no_due_date') {
        if (t.due_date) return false;
      } else if (!t.due_date) {
        return false;
      } else {
        const [y, m, d] = t.due_date.split('-').map(Number);
        const taskDate = new Date(y, m - 1, d);
        taskDate.setHours(0, 0, 0, 0);
        const diffDays = Math.round((taskDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (dateFilter === 'overdue' && diffDays >= 0) return false;
        if (dateFilter === 'today' && diffDays !== 0) return false;
        if (dateFilter === 'week' && (diffDays < 0 || diffDays > 7)) return false;
      }
    }
    return true;
  });

  const PRIORITY_ORDER = { URGENT: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };

  const displayTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_ORDER[b.priority] || 0) - (PRIORITY_ORDER[a.priority] || 0);
    }
    if (sortBy === 'due_date_asc') {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date) - new Date(b.due_date);
    }
    if (sortBy === 'due_date_desc') {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(b.due_date) - new Date(a.due_date);
    }
    if (sortBy === 'title_asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'created_desc') {
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    }
    return (a.position || 0) - (b.position || 0);
  });

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--space-16)', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '32px', marginBottom: 'var(--space-2)' }}>⏳</div>
        <div style={{ fontSize: 'var(--text-base)', fontWeight: 500 }}>Loading project board...</div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div style={{ padding: 'var(--space-8)', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
        <div
          style={{
            padding: 'var(--space-6)',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-xl)',
            color: '#ef4444',
          }}
        >
          <h2 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, margin: '0 0 var(--space-2) 0' }}>
            Project Not Found or Inaccessible
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', margin: '0 0 var(--space-4) 0' }}>
            {error || "This project either does not exist or you don't have access permissions."}
          </p>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--primary-600)',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600,
              fontSize: 'var(--text-sm)',
              cursor: 'pointer',
            }}
          >
            ← Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const statuses = project.statuses || [];
  const members = project.members || [];

  return (
    <div style={{ padding: 'var(--space-6) var(--space-8)', maxWidth: '1600px', margin: '0 auto', width: '100%' }}>
      {/* Kintsugi Breadcrumbs & Action Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            title="Go back to projects"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '6px 8px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#475467',
              fontSize: '16px',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            ←
          </button>

          <span style={{ color: '#d0d5dd', fontSize: '14px' }}>|</span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, color: '#475467' }}>
            <span
              style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
              onClick={() => navigate('/projects')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              Projects
            </span>

            <span style={{ color: '#98a2b3', fontSize: '12px' }}>›</span>

            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#101828', fontWeight: 600 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              {project.name}
            </span>
          </div>
        </div>

        {/* Right side Manage & Share */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {canManage && (
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                backgroundColor: 'transparent',
                border: 'none',
                fontSize: '13px',
                fontWeight: 500,
                color: '#475467',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
              Manage
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href);
                alert('Project link copied to clipboard!');
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '13px',
              fontWeight: 500,
              color: '#475467',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
            Share
          </button>
        </div>
      </div>

      {/* Archived Banner */}
      {project.is_archived && (
        <div
          style={{
            padding: 'var(--space-3) var(--space-5)',
            backgroundColor: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: 'var(--radius-lg)',
            color: '#d97706',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)',
            fontSize: 'var(--text-sm)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span>📦</span>
            <span>
              <strong>This project is archived and read-only.</strong> Restore the project to resume task edits.
            </span>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={handleRestoreProject}
              style={{
                padding: '4px 12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#d97706',
                color: '#ffffff',
                border: 'none',
                fontWeight: 600,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
              }}
            >
              Restore Project
            </button>
          )}
        </div>
      )}

      {/* Project Header Card */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-sm)',
          padding: 'var(--space-5) var(--space-6)',
          marginBottom: 'var(--space-6)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 'var(--radius-xl)',
            right: 'var(--radius-xl)',
            height: '3px',
            backgroundColor: project.color || 'var(--primary-500)',
            borderRadius: '0 0 2px 2px',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span
              style={{
                width: '42px',
                height: '42px',
                borderRadius: 'var(--radius-lg)',
                backgroundColor: `${project.color || '#4f46e5'}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '22px',
                border: `1px solid ${project.color || '#4f46e5'}40`,
              }}
            >
              {project.icon || '📁'}
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  {project.name}
                </h1>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: project.is_open_to_workspace ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: project.is_open_to_workspace ? '#3b82f6' : '#d97706',
                  }}
                >
                  {project.is_open_to_workspace ? 'Open' : 'Private'}
                </span>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
                {project.description || 'No description provided.'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            {!project.is_archived && (
              <button
                type="button"
                onClick={() => {
                  setCreateTaskStatusId(statuses.length > 0 ? statuses[0].id : null);
                  setIsCreateTaskOpen(true);
                }}
                style={{
                  padding: '9px 22px',
                  borderRadius: '9999px',
                  background: '#0f1115',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 'var(--text-xs)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 14px rgba(15, 17, 21, 0.25)',
                  transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 6px 18px rgba(15, 17, 21, 0.35)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(15, 17, 21, 0.25)';
                }}
              >
                <span style={{ fontSize: '14px' }}>+</span>
                <span>Add Task</span>
              </button>
            )}

            {canManage && (
              <>
                <button
                  type="button"
                  onClick={() => setIsStatusesOpen(true)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: 'var(--text-xs)',
                    cursor: 'pointer',
                  }}
                >
                  📊 Workflow Pipeline
                </button>

                {!project.is_open_to_workspace && (
                  <button
                    type="button"
                    onClick={() => setIsMembersOpen(true)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-surface-secondary)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: 'var(--text-xs)',
                      cursor: 'pointer',
                    }}
                  >
                    👥 Members ({members.length})
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontWeight: 600,
                    fontSize: 'var(--text-xs)',
                    cursor: 'pointer',
                  }}
                >
                  ⚙️
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Control Bar: View Switcher (Board vs List) & Filters */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-6)',
        }}
      >
        {/* View Switcher Tabs */}
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--bg-surface-secondary)',
            padding: '3px',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('board')}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              backgroundColor: viewMode === 'board' ? 'var(--bg-surface)' : 'transparent',
              color: viewMode === 'board' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: viewMode === 'board' ? 600 : 500,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: viewMode === 'board' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <span>📋</span>
            <span>Board</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('list')}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              backgroundColor: viewMode === 'list' ? 'var(--bg-surface)' : 'transparent',
              color: viewMode === 'list' ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: viewMode === 'list' ? 600 : 500,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: viewMode === 'list' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <span>📑</span>
            <span>List</span>
          </button>
        </div>

        {/* Filters Group */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          {/* Search Input */}
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '6px 12px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              outline: 'none',
              minWidth: '180px',
            }}
          />

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              outline: 'none',
            }}
          >
            <option value="">All Priorities</option>
            <option value="URGENT">Urgent 🔥</option>
            <option value="HIGH">High ⚡</option>
            <option value="MEDIUM">Medium 🔹</option>
            <option value="LOW">Low ⚪</option>
          </select>

          {/* Assignee Filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              outline: 'none',
            }}
          >
            <option value="">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {members.map((m) => (
              <option key={m.user_id || m.id} value={m.user_id || m.id}>
                {m.full_name || m.name || m.email}
              </option>
            ))}
          </select>

          {/* Label Filter */}
          {workspaceLabels.length > 0 && (
            <select
              value={labelFilter}
              onChange={(e) => setLabelFilter(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-xs)',
                outline: 'none',
              }}
            >
              <option value="">All Labels</option>
              {workspaceLabels.map((lbl) => (
                <option key={lbl.id} value={lbl.id}>
                  🏷️ {lbl.name}
                </option>
              ))}
            </select>
          )}

          {/* Due Date Filter */}
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              outline: 'none',
            }}
          >
            <option value="">All Dates</option>
            <option value="overdue">Overdue ⚠️</option>
            <option value="today">Due Today 📅</option>
            <option value="week">Due This Week ⏳</option>
            <option value="no_due_date">No Due Date</option>
          </select>

          {/* Sort By Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            style={{
              padding: '6px 10px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface-secondary)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              outline: 'none',
            }}
          >
            <option value="default">Sort: Default</option>
            <option value="priority">Sort: Priority (Urgent First)</option>
            <option value="due_date_asc">Sort: Due Date (Earliest)</option>
            <option value="due_date_desc">Sort: Due Date (Latest)</option>
            <option value="title_asc">Sort: Title (A-Z)</option>
            <option value="created_desc">Sort: Recently Added</option>
          </select>

          {(searchQuery || priorityFilter || assigneeFilter || labelFilter || dateFilter || sortBy !== 'default') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPriorityFilter('');
                setAssigneeFilter('');
                setLabelFilter('');
                setDateFilter('');
                setSortBy('default');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Reset Filters & Sort
            </button>
          )}
        </div>
      </div>

      {/* Main View: Board View (Kanban) */}
      {viewMode === 'board' ? (
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-4)',
            overflowX: 'auto',
            paddingBottom: 'var(--space-6)',
            alignItems: 'flex-start',
            minHeight: '500px',
          }}
        >
          {statuses.map((status) => {
            const columnTasks = displayTasks.filter((t) => Number(t.status_id) === Number(status.id));

            return (
              <div
                key={status.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, status.id)}
                style={{
                  width: '320px',
                  minWidth: '300px',
                  backgroundColor: 'var(--bg-surface-secondary)',
                  borderRadius: 'var(--radius-xl)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: 'calc(100vh - 280px)',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: 'var(--space-4)',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        backgroundColor: status.color || '#64748b',
                      }}
                    />
                    <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {status.name}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--bg-surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {columnTasks.length}
                    </span>
                  </div>

                  {!project.is_archived && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreateTaskStatusId(status.id);
                        setIsCreateTaskOpen(true);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: '16px',
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                      title="Add task to column"
                    >
                      +
                    </button>
                  )}
                </div>

                {/* Task Cards Column Body */}
                <div
                  style={{
                    padding: 'var(--space-3)',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-3)',
                    flex: 1,
                    minHeight: '120px',
                  }}
                >
                  {columnTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      onClick={(task) => setSelectedTask(task)}
                      onArchive={handleArchiveTask}
                      onTrash={handleTrashTask}
                    />
                  ))}

                  {columnTasks.length === 0 && (
                    <div
                      style={{
                        padding: 'var(--space-6)',
                        textAlign: 'center',
                        color: 'var(--text-muted)',
                        fontSize: 'var(--text-xs)',
                        border: '1px dashed var(--border-color)',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: 'var(--bg-surface)',
                      }}
                    >
                      Drop tasks here or click + to add
                    </div>
                  )}
                </div>

                {/* Inline Quick-Add Input Footer */}
                {!project.is_archived && (
                  <div style={{ padding: 'var(--space-3)', borderTop: '1px solid var(--border-color)' }}>
                    {quickAddColumnId === status.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <input
                          type="text"
                          autoFocus
                          placeholder="Task title (Enter to save)..."
                          value={quickAddTitle}
                          disabled={quickAddLoading}
                          onChange={(e) => setQuickAddTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleQuickAdd(status.id);
                            if (e.key === 'Escape') setQuickAddColumnId(null);
                          }}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--primary-500)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            fontSize: 'var(--text-xs)',
                            outline: 'none',
                          }}
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => setQuickAddColumnId(null)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-muted)',
                              fontSize: '11px',
                              cursor: 'pointer',
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdd(status.id)}
                            disabled={!quickAddTitle.trim() || quickAddLoading}
                            style={{
                              padding: '3px 8px',
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: 'var(--primary-600)',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddColumnId(status.id);
                          setQuickAddTitle('');
                        }}
                        style={{
                          width: '100%',
                          padding: '6px 10px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'transparent',
                          border: '1px dashed var(--border-color)',
                          color: 'var(--text-secondary)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>+</span>
                        <span>Quick add task</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-sm)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 80px',
              padding: 'var(--space-3) var(--space-5)',
              backgroundColor: 'var(--bg-surface-secondary)',
              borderBottom: '1px solid var(--border-color)',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: 'var(--text-secondary)',
            }}
          >
            <div>Title</div>
            <div>Status</div>
            <div>Priority</div>
            <div>Assignee</div>
            <div>Due Date</div>
            <div style={{ textAlign: 'right' }}>Actions</div>
          </div>

          {displayTasks.length === 0 ? (
            <div style={{ padding: 'var(--space-10)', textAlign: 'center', color: 'var(--text-muted)' }}>
              No tasks found. Click "Add Task" above to get started.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {displayTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTask(t)}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 80px',
                    padding: 'var(--space-3) var(--space-5)',
                    borderBottom: '1px solid var(--border-color)',
                    alignItems: 'center',
                    cursor: 'pointer',
                    fontSize: 'var(--text-xs)',
                    transition: 'background var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-surface-secondary)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.title}</div>
                  <div>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--bg-surface-secondary)',
                        color: t.status_color || 'var(--text-primary)',
                        fontWeight: 600,
                        fontSize: '11px',
                      }}
                    >
                      {t.status_name}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '11px' }}>{t.priority}</span>
                  </div>
                  <div>{t.assignee_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</div>
                  <div>{t.due_date ? t.due_date.substring(0, 10) : <span style={{ color: 'var(--text-muted)' }}>—</span>}</div>
                  <div style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTrashTask(t);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                      title="Move to trash"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CreateTaskModal
        isOpen={isCreateTaskOpen}
        projectId={project.id}
        initialStatusId={createTaskStatusId}
        statuses={statuses}
        members={members}
        onClose={() => setIsCreateTaskOpen(false)}
        onTaskCreated={() => loadProjectAndTasks()}
      />

      <TaskDetailModal
        isOpen={Boolean(selectedTask)}
        task={selectedTask}
        statuses={statuses}
        members={members}
        onClose={() => setSelectedTask(null)}
        onTaskUpdated={() => loadProjectAndTasks()}
        onTaskDeleted={(deletedId) => setTasks((prev) => prev.filter((t) => t.id !== deletedId))}
      />

      <EditProjectModal
        isOpen={isEditOpen}
        project={project}
        onClose={() => setIsEditOpen(false)}
        onProjectUpdated={() => loadProjectAndTasks()}
      />

      <ProjectMembersModal
        isOpen={isMembersOpen}
        project={project}
        onClose={() => setIsMembersOpen(false)}
      />

      <ManageStatusesModal
        isOpen={isStatusesOpen}
        project={project}
        onClose={() => setIsStatusesOpen(false)}
        onStatusesUpdated={() => loadProjectAndTasks()}
      />
    </div>
  );
}
