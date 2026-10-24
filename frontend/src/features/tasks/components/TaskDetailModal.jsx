import React, { useState, useEffect } from 'react';
import { taskApi } from '../task.api';
import { collaborationApi } from '../../collaboration/collaboration.api';
import { projectApi } from '../../projects/project.api';

const PRIORITIES = [
  { value: 'LOW', label: 'Low', color: '#64748b' },
  { value: 'MEDIUM', label: 'Medium', color: '#3b82f6' },
  { value: 'HIGH', label: 'High', color: '#f97316' },
  { value: 'URGENT', label: 'Urgent', color: '#ef4444' },
];

export default function TaskDetailModal({ isOpen, task, statuses = [], members = [], onClose, onTaskUpdated, onTaskDeleted }) {
  const [activeTab, setActiveTab] = useState('details'); // 'details' | 'comments' | 'activity'
  const [activeMembers, setActiveMembers] = useState(members || []);

  useEffect(() => {
    if (members && members.length > 0) {
      setActiveMembers(members);
    }
  }, [members]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [statusId, setStatusId] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Subtasks
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [availableLabels, setAvailableLabels] = useState([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [subtaskLoading, setSubtaskLoading] = useState(false);
  const [error, setError] = useState(null);

  // Collaboration: Comments & Activity
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [activities, setActivities] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);

  useEffect(() => {
    if (isOpen && task) {
      loadTaskData();
    }
  }, [isOpen, task]);

  const loadTaskData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [labels, detailed, commentsData, activityData] = await Promise.all([
        taskApi.getWorkspaceLabels().catch(() => []),
        taskApi.getTask(task.id),
        collaborationApi.getComments(task.id).catch(() => []),
        collaborationApi.getTaskActivities(task.id).catch(() => []),
      ]);
      setTitle(detailed.title || '');
      setDescription(detailed.description || '');
      setStatusId(detailed.status_id || '');
      setPriority(detailed.priority || 'MEDIUM');
      setAssigneeId(detailed.assignee_id ? String(detailed.assignee_id) : '');
      setDueDate(detailed.due_date ? detailed.due_date.substring(0, 10) : '');
      setSubtasks(detailed.subtasks || []);
      setAvailableLabels(labels || []);
      setSelectedLabelIds((detailed.labels || []).map((l) => l.id));
      setComments(commentsData || []);
      setActivities(activityData || []);

      // If members prop was empty, fetch the project's members dynamically
      if ((!members || members.length === 0) && (detailed.project_id || task.project_id)) {
        projectApi
          .getProject(detailed.project_id || task.project_id)
          .then((p) => {
            if (p && p.members && p.members.length > 0) {
              setActiveMembers(p.members);
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load task details.');
    } finally {
      setLoading(false);
    }
  };

  const toggleLabel = (labelId) => {
    setSelectedLabelIds((prev) =>
      prev.includes(labelId) ? prev.filter((id) => id !== labelId) : [...prev, labelId]
    );
  };

  if (!isOpen || !task) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title cannot be empty.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const updated = await taskApi.updateTask(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        status_id: statusId ? parseInt(statusId, 10) : undefined,
        priority,
        assignee_id: assigneeId ? parseInt(assigneeId, 10) : null,
        due_date: dueDate || null,
        label_ids: selectedLabelIds,
      });

      onTaskUpdated(updated);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to update task.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;

    try {
      setSubtaskLoading(true);
      const created = await taskApi.createSubtask(task.id, { title: newSubtaskTitle.trim() });
      setSubtasks((prev) => [...prev, created]);
      setNewSubtaskTitle('');
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to create subtask.');
    } finally {
      setSubtaskLoading(false);
    }
  };

  const handleToggleSubtask = async (subtask) => {
    try {
      const updated = await taskApi.updateSubtask(subtask.id, {
        is_completed: !subtask.is_completed,
      });
      setSubtasks((prev) => prev.map((s) => (s.id === subtask.id ? updated : s)));
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to update subtask.');
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await taskApi.deleteSubtask(subtaskId);
      setSubtasks((prev) => prev.filter((s) => s.id !== subtaskId));
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to delete subtask.');
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setCommentLoading(true);
      const created = await collaborationApi.createComment(task.id, newComment.trim());
      setComments((prev) => [...prev, created]);
      setNewComment('');

      // Refresh activity log
      collaborationApi.getTaskActivities(task.id).then(setActivities).catch(() => {});
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to post comment.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      const updated = await collaborationApi.deleteComment(commentId);
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)));
      collaborationApi.getTaskActivities(task.id).then(setActivities).catch(() => {});
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to delete comment.');
    }
  };

  const handleInsertMention = (member) => {
    const handle = member.full_name ? member.full_name.replace(/\s+/g, '') : member.email.split('@')[0];
    setNewComment((prev) => (prev ? `${prev} @${handle} ` : `@${handle} `));
  };

  const handleTrashTask = async () => {
    if (!window.confirm('Move this task to trash?')) return;
    try {
      setLoading(true);
      await taskApi.trashTask(task.id);
      onTaskDeleted(task.id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to delete task.');
    } finally {
      setLoading(false);
    }
  };

  const completedSubtasksCount = subtasks.filter((s) => s.is_completed).length;
  const subtasksPercent = subtasks.length > 0 ? Math.round((completedSubtasksCount / subtasks.length) * 100) : 0;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 'var(--space-4)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '90vh',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-2xl)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-2xl)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: 'var(--space-4) var(--space-6)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ fontSize: '18px' }}>📝</span>
            <span style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--text-primary)' }}>
              Task Details
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-4)',
            padding: '0 var(--space-6)',
            borderBottom: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('details')}
            style={{
              padding: '10px 4px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'details' ? '2px solid var(--primary-500)' : '2px solid transparent',
              color: activeTab === 'details' ? 'var(--primary-600)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'details' ? 700 : 500,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
            }}
          >
            Details & Subtasks
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            style={{
              padding: '10px 4px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'comments' ? '2px solid var(--primary-500)' : '2px solid transparent',
              color: activeTab === 'comments' ? 'var(--primary-600)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'comments' ? 700 : 500,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            Comments ({comments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            style={{
              padding: '10px 4px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'activity' ? '2px solid var(--primary-500)' : '2px solid transparent',
              color: activeTab === 'activity' ? 'var(--primary-600)' : 'var(--text-secondary)',
              fontWeight: activeTab === 'activity' ? 700 : 500,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
            }}
          >
            Activity Stream
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: 'var(--space-6)', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {error && (
            <div
              style={{
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 'var(--radius-md)',
                color: '#ef4444',
                fontSize: 'var(--text-sm)',
              }}
            >
              {error}
            </div>
          )}

          {/* TAB 1: DETAILS */}
          {activeTab === 'details' && (
            <>
              <form id="task-detail-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {/* Title */}
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: 'var(--text-sm)',
                      fontWeight: 600,
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Status, Priority, Assignee, Due Date */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 'var(--space-3)' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Status
                    </label>
                    <select
                      value={statusId}
                      onChange={(e) => setStatusId(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: 'var(--text-xs)',
                        outline: 'none',
                      }}
                    >
                      {statuses.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 600,
                        outline: 'none',
                      }}
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Assignee
                    </label>
                    <select
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: 'var(--text-xs)',
                        outline: 'none',
                      }}
                    >
                      <option value="">Unassigned</option>
                      {activeMembers.map((m) => (
                        <option key={m.user_id || m.id} value={m.user_id || m.id}>
                          {m.full_name || m.name || m.email}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                      Due Date
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '7px 10px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-color)',
                        backgroundColor: 'var(--bg-input)',
                        color: 'var(--text-primary)',
                        fontSize: 'var(--text-xs)',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                {/* Labels Section */}
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Labels / Tags
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {availableLabels.length === 0 && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No labels created in workspace.</span>
                    )}
                    {availableLabels.map((lbl) => {
                      const isSelected = selectedLabelIds.includes(lbl.id);
                      return (
                        <button
                          key={lbl.id}
                          type="button"
                          onClick={() => toggleLabel(lbl.id)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-full)',
                            border: `1px solid ${lbl.color || 'var(--primary-500)'}`,
                            backgroundColor: isSelected ? lbl.color || 'var(--primary-500)' : 'transparent',
                            color: isSelected ? '#ffffff' : (lbl.color || 'var(--text-primary)'),
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {isSelected ? '✓ ' : ''}{lbl.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Add context, acceptance criteria, notes..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: 'var(--text-sm)',
                      outline: 'none',
                      resize: 'none',
                    }}
                  />
                </div>
              </form>

              {/* Subtasks Section */}
              <div
                style={{
                  padding: 'var(--space-4)',
                  borderRadius: 'var(--radius-xl)',
                  backgroundColor: 'var(--bg-surface-secondary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                      Checklist & Subtasks
                    </span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      ({completedSubtasksCount}/{subtasks.length})
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary-600)' }}>
                    {subtasksPercent}%
                  </span>
                </div>

                {/* Progress bar */}
                {subtasks.length > 0 && (
                  <div
                    style={{
                      height: '4px',
                      backgroundColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-full)',
                      overflow: 'hidden',
                      marginBottom: 'var(--space-3)',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${subtasksPercent}%`,
                        backgroundColor: subtasksPercent === 100 ? '#10b981' : 'var(--primary-500)',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                )}

                {/* List of subtasks */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: 'var(--space-3)' }}>
                  {subtasks.map((st) => (
                    <div
                      key={st.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        backgroundColor: 'var(--bg-surface)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', flex: 1 }}>
                        <input
                          type="checkbox"
                          checked={st.is_completed}
                          onChange={() => handleToggleSubtask(st)}
                          style={{ cursor: 'pointer' }}
                        />
                        <span
                          style={{
                            fontSize: 'var(--text-xs)',
                            color: st.is_completed ? 'var(--text-muted)' : 'var(--text-primary)',
                            textDecoration: st.is_completed ? 'line-through' : 'none',
                          }}
                        >
                          {st.title}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDeleteSubtask(st.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '12px',
                          cursor: 'pointer',
                          padding: '2px 4px',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Subtask Form */}
                <form onSubmit={handleAddSubtask} style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <input
                    type="text"
                    placeholder="Add an item..."
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: 'var(--text-xs)',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!newSubtaskTitle.trim() || subtaskLoading}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--primary-600)',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 600,
                      cursor: !newSubtaskTitle.trim() || subtaskLoading ? 'not-allowed' : 'pointer',
                      opacity: !newSubtaskTitle.trim() || subtaskLoading ? 0.6 : 1,
                    }}
                  >
                    Add
                  </button>
                </form>
              </div>
            </>
          )}

          {/* TAB 2: COMMENTS */}
          {activeTab === 'comments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', flex: 1 }}>
              {/* Comments Thread */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: '350px', overflowY: 'auto' }}>
                {comments.length === 0 ? (
                  <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
                    No comments yet. Start the conversation by leaving a note or mentioning a teammate!
                  </div>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderRadius: 'var(--radius-lg)',
                        backgroundColor: c.is_deleted ? 'var(--bg-surface-secondary)' : 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 700, fontSize: 'var(--text-xs)', color: 'var(--text-primary)' }}>
                            {c.user_name || c.user_email || 'Member'}
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                            {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })},{' '}
                            {new Date(c.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        {!c.is_deleted && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            title="Delete comment"
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              fontSize: '12px',
                              padding: '2px 4px',
                            }}
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 'var(--text-xs)',
                          color: c.is_deleted ? 'var(--text-muted)' : 'var(--text-primary)',
                          fontStyle: c.is_deleted ? 'italic' : 'normal',
                          lineHeight: '1.4',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {c.content}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Input */}
              <form onSubmit={handlePostComment} style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: 'var(--space-3)' }}>
                {/* Mention shortcuts */}
                {members.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Quick Mention:</span>
                    {members.slice(0, 5).map((m) => (
                      <button
                        key={m.id || m.user_id}
                        type="button"
                        onClick={() => handleInsertMention(m)}
                        style={{
                          background: 'rgba(99, 102, 241, 0.1)',
                          border: 'none',
                          color: 'var(--primary-600)',
                          fontSize: '10px',
                          fontWeight: 600,
                          borderRadius: 'var(--radius-sm)',
                          padding: '1px 6px',
                          cursor: 'pointer',
                        }}
                      >
                        @{m.full_name ? m.full_name.split(' ')[0] : 'user'}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  rows={2}
                  placeholder="Write a comment... (e.g. @Name to notify teammate)"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-input)',
                    color: 'var(--text-primary)',
                    fontSize: 'var(--text-xs)',
                    outline: 'none',
                    resize: 'none',
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={!newComment.trim() || commentLoading}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--primary-600)',
                      color: '#ffffff',
                      border: 'none',
                      fontSize: 'var(--text-xs)',
                      fontWeight: 600,
                      cursor: !newComment.trim() || commentLoading ? 'not-allowed' : 'pointer',
                      opacity: !newComment.trim() || commentLoading ? 0.6 : 1,
                    }}
                  >
                    {commentLoading ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: ACTIVITY */}
          {activeTab === 'activity' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', maxHeight: '420px', overflowY: 'auto' }}>
              {activities.length === 0 ? (
                <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
                  No recorded activities for this task yet.
                </div>
              ) : (
                activities.map((act) => (
                  <div
                    key={act.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 'var(--space-3)',
                      padding: '8px 12px',
                      backgroundColor: 'var(--bg-surface-secondary)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div
                      style={{
                        padding: '2px 6px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-color)',
                        fontSize: '10px',
                        fontWeight: 700,
                        color: 'var(--primary-600)',
                        flexShrink: 0,
                      }}
                    >
                      {act.action}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-primary)' }}>
                        <span style={{ fontWeight: 600 }}>{act.user_name || act.user_email || 'User'}</span> performed{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>{act.action.toLowerCase().replace('_', ' ')}</span>
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })},{' '}
                        {new Date(act.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: 'var(--space-4) var(--space-6)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <button
            type="button"
            onClick={handleTrashTask}
            disabled={loading}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: 'none',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              fontWeight: 600,
              fontSize: 'var(--text-xs)',
              cursor: 'pointer',
            }}
          >
            🗑️ Delete Task
          </button>

          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
              }}
            >
              Close
            </button>
            {activeTab === 'details' && (
              <button
                type="submit"
                form="task-detail-form"
                disabled={loading}
                style={{
                  padding: '8px 20px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  backgroundColor: 'var(--primary-600)',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 'var(--text-xs)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
