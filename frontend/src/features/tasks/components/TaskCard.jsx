import React, { useState } from 'react';
import UserAvatar from '../../../components/common/UserAvatar';

const PRIORITY_CONFIG = {
  URGENT: { label: 'Urgent', bg: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', icon: '🔥', border: '#ef4444' },
  HIGH: { label: 'High', bg: 'rgba(249, 115, 22, 0.12)', color: '#f97316', icon: '⚡', border: '#f97316' },
  MEDIUM: { label: 'Medium', bg: 'rgba(99, 102, 241, 0.12)', color: '#6366f1', icon: '🔹', border: '#6366f1' },
  LOW: { label: 'Low', bg: 'rgba(100, 116, 139, 0.12)', color: '#64748b', icon: '⚪', border: '#64748b' },
};

export default function TaskCard({ task, onClick, onArchive, onTrash, isCompact = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Due Date Status Calculation
  let dueDateStatus = 'none';
  let formattedDueDate = null;

  if (task.due_date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [y, m, d] = task.due_date.split('-').map(Number);
    const dueDate = new Date(y, m - 1, d);
    dueDate.setHours(0, 0, 0, 0);

    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      dueDateStatus = 'overdue';
      formattedDueDate = `${Math.abs(diffDays)}d overdue`;
    } else if (diffDays === 0) {
      dueDateStatus = 'today';
      formattedDueDate = 'Due today';
    } else {
      dueDateStatus = 'future';
      formattedDueDate = dueDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }
  }

  const priorityMeta = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM;
  const subtasksTotal = Number(task.subtask_count) || 0;
  const subtasksCompleted = Number(task.completed_subtask_count) || 0;

  const handleDragStart = (e) => {
    e.dataTransfer.setData('text/plain', String(task.id));
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onClick(task)}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)',
        padding: isCompact ? 'var(--space-3)' : 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        cursor: 'grab',
        position: 'relative',
        transition: 'transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
        e.currentTarget.style.borderColor = 'var(--primary-400)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.borderColor = 'var(--border-color)';
      }}
    >
      {/* Top Header: Priority Badge & 3-Dots Menu */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          className="pill-badge"
          style={{
            backgroundColor: priorityMeta.bg,
            color: priorityMeta.color,
          }}
        >
          <span>{priorityMeta.icon}</span>
          <span>{priorityMeta.label}</span>
        </span>

        {/* Action Menu */}
        <div
          style={{ position: 'relative' }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 6px',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              fontSize: '14px',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            ⋮
          </button>

          {menuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                minWidth: '140px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 25,
                overflow: 'hidden',
              }}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onClick(task);
                }}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                }}
              >
                ✏️ Edit Task
              </button>

              {onArchive && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onArchive(task);
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 500,
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  📦 Archive
                </button>
              )}

              {onTrash && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onTrash(task);
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    textAlign: 'left',
                    background: 'none',
                    border: 'none',
                    borderTop: '1px solid var(--border-color)',
                    fontSize: 'var(--text-xs)',
                    fontWeight: 500,
                    color: '#ef4444',
                    cursor: 'pointer',
                  }}
                >
                  🗑️ Move to Trash
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Task Title */}
      <h4
        style={{
          fontSize: 'var(--text-sm)',
          fontWeight: 600,
          color: 'var(--text-primary)',
          margin: 0,
          lineHeight: 1.45,
          wordBreak: 'break-word',
        }}
      >
        {task.title}
      </h4>

      {/* Description Snippet */}
      {task.description && !isCompact && (
        <p
          style={{
            fontSize: '12px',
            color: 'var(--text-muted)',
            margin: 0,
            lineHeight: 1.4,
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {task.description}
        </p>
      )}

      {/* Labels Badges */}
      {task.labels && task.labels.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
          {task.labels.map((lbl) => (
            <span
              key={lbl.id}
              style={{
                fontSize: '10px',
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: `${lbl.color}1c`,
                color: lbl.color,
                border: `1px solid ${lbl.color}44`,
              }}
            >
              {lbl.name}
            </span>
          ))}
        </div>
      )}

      {/* Footer Info Row: Due Date, Subtasks, Assignee */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 'var(--space-2)',
          paddingTop: 'var(--space-2)',
          borderTop: '1px solid var(--border-subtle)',
          fontSize: '11px',
          color: 'var(--text-muted)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          {/* Due Date Indicator */}
          {formattedDueDate && (
            <span
              className="pill-badge"
              style={{
                color:
                  dueDateStatus === 'overdue'
                    ? '#ef4444'
                    : dueDateStatus === 'today'
                    ? '#d97706'
                    : 'var(--text-muted)',
                backgroundColor:
                  dueDateStatus === 'overdue'
                    ? 'rgba(239, 68, 68, 0.1)'
                    : dueDateStatus === 'today'
                    ? 'rgba(245, 158, 11, 0.1)'
                    : 'transparent',
              }}
              title={`Due: ${task.due_date}`}
            >
              <span>📅</span>
              <span>{formattedDueDate}</span>
            </span>
          )}

          {/* Subtasks Progress */}
          {subtasksTotal > 0 && (
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                fontWeight: 600,
                color: subtasksCompleted === subtasksTotal ? '#10b981' : 'var(--text-muted)',
              }}
            >
              <span>✓</span>
              <span>
                {subtasksCompleted}/{subtasksTotal}
              </span>
            </span>
          )}
        </div>

        {/* Assignee Avatar / Unassigned */}
        {task.assignee_name ? (
          <UserAvatar
            name={task.assignee_name}
            avatarUrl={task.assignee_avatar}
            size={24}
            borderRadius="50%"
            title={`Assigned to ${task.assignee_name}`}
          />
        ) : (
          <span
            style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              border: '1px dashed var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              color: 'var(--text-muted)',
            }}
            title="Unassigned"
          >
            👤
          </span>
        )}
      </div>
    </div>
  );
}
