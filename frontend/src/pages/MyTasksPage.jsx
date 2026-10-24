import React, { useState, useEffect } from 'react';
import { taskApi } from '../features/tasks/task.api';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import TaskCard from '../features/tasks/components/TaskCard';
import TaskDetailModal from '../features/tasks/components/TaskDetailModal';

export default function MyTasksPage() {
  const { currentWorkspace } = useWorkspace();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    if (currentWorkspace?.id) {
      loadMyTasks();
    }
  }, [currentWorkspace?.id]);

  const loadMyTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await taskApi.getMyTasks();
      setTasks(data);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load assigned tasks.');
    } finally {
      setLoading(false);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const overdueTasks = [];
  const todayTasks = [];
  const upcomingTasks = [];
  const noDueDateTasks = [];

  tasks.forEach((t) => {
    if (!t.due_date) {
      noDueDateTasks.push(t);
      return;
    }

    const [y, m, d] = t.due_date.split('-').map(Number);
    const dueDate = new Date(y, m - 1, d);
    dueDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      overdueTasks.push(t);
    } else if (diffDays === 0) {
      todayTasks.push(t);
    } else {
      upcomingTasks.push(t);
    }
  });

  return (
    <div style={{ padding: '24px 36px 60px', maxWidth: '1280px', margin: '0 auto', width: '100%', fontFamily: 'var(--font-sans)' }}>
      {/* Breadcrumb Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '20px',
          fontSize: '13px',
          fontWeight: 500,
          color: '#475467',
        }}
      >
        <span style={{ cursor: 'pointer' }} onClick={() => window.history.back()}>←</span>
        <span style={{ color: '#d0d5dd' }}>|</span>
        <span>{currentWorkspace?.name || 'Workspace'}</span>
        <span style={{ color: '#98a2b3' }}>›</span>
        <span style={{ color: '#101828', fontWeight: 600 }}>Notes & Tasks</span>
      </div>

      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '30px', fontWeight: 800, margin: 0, color: '#101828', letterSpacing: '-0.03em' }}>
          My Tasks & Notes
        </h1>
        <p style={{ fontSize: '14px', color: '#667085', margin: '4px 0 0 0' }}>
          All tasks assigned to you across projects in {currentWorkspace?.name || 'Workspace'}.
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: 'var(--space-4)',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-lg)',
            color: '#ef4444',
            marginBottom: 'var(--space-6)',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--space-12)', color: 'var(--text-muted)' }}>
          Loading your assigned tasks...
        </div>
      ) : tasks.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--radius-2xl)',
            padding: 'var(--space-12)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: 'var(--space-2)' }}>🎉</div>
          <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: '0 0 var(--space-1) 0' }}>
            You're all caught up!
          </h3>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', margin: 0 }}>
            No tasks are currently assigned to you in this workspace.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
          {/* Overdue Section */}
          {overdueTasks.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    color: '#ef4444',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <span>🔥</span>
                  <span>Overdue ({overdueTasks.length})</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
                {overdueTasks.map((t) => (
                  <TaskCard key={t.id} task={t} onClick={() => setSelectedTask(t)} />
                ))}
              </div>
            </div>
          )}

          {/* Due Today Section */}
          {todayTasks.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.25)',
                    color: '#f59e0b',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <span>⚡</span>
                  <span>Due Today ({todayTasks.length})</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
                {todayTasks.map((t) => (
                  <TaskCard key={t.id} task={t} onClick={() => setSelectedTask(t)} />
                ))}
              </div>
            </div>
          )}

          {/* Upcoming Section */}
          {upcomingTasks.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'rgba(99, 102, 241, 0.12)',
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                    color: '#6366f1',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <span>📅</span>
                  <span>Upcoming ({upcomingTasks.length})</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
                {upcomingTasks.map((t) => (
                  <TaskCard key={t.id} task={t} onClick={() => setSelectedTask(t)} />
                ))}
              </div>
            </div>
          )}

          {/* No Due Date Section */}
          {noDueDateTasks.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'rgba(148, 163, 184, 0.12)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: 'var(--text-secondary)',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  <span>📋</span>
                  <span>No Due Date ({noDueDateTasks.length})</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
                {noDueDateTasks.map((t) => (
                  <TaskCard key={t.id} task={t} onClick={() => setSelectedTask(t)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          isOpen={Boolean(selectedTask)}
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onTaskUpdated={() => loadMyTasks()}
          onTaskDeleted={() => loadMyTasks()}
        />
      )}
    </div>
  );
}
