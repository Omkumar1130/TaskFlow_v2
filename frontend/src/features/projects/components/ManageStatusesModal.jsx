import React, { useState, useEffect } from 'react';
import { projectApi } from '../project.api';

const STATUS_COLORS = ['#64748b', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function ManageStatusesModal({ isOpen, project, onClose, onStatusesUpdated }) {
  const [statuses, setStatuses] = useState([]);
  const [newStatusName, setNewStatusName] = useState('');
  const [newStatusColor, setNewStatusColor] = useState('#64748b');
  const [newIsCompleted, setNewIsCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && project) {
      loadStatuses();
    }
  }, [isOpen, project]);

  const loadStatuses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectApi.getStatuses(project.id);
      setStatuses(data);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load workflow statuses.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !project) return null;

  const handleAddStatus = async (e) => {
    e.preventDefault();
    if (!newStatusName.trim()) return;

    try {
      setActionLoading(true);
      setError(null);
      await projectApi.createStatus(project.id, {
        name: newStatusName.trim(),
        color: newStatusColor,
        is_completed_status: newIsCompleted,
      });

      setNewStatusName('');
      setNewStatusColor('#64748b');
      setNewIsCompleted(false);
      await loadStatuses();
      if (onStatusesUpdated) onStatusesUpdated();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to create status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteStatus = async (statusId) => {
    if (!window.confirm('Are you sure you want to delete this custom workflow status?')) return;

    try {
      setActionLoading(true);
      setError(null);
      await projectApi.deleteStatus(project.id, statusId);
      await loadStatuses();
      if (onStatusesUpdated) onStatusesUpdated();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to delete status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= statuses.length) return;

    const newStatuses = [...statuses];
    const [moved] = newStatuses.splice(index, 1);
    newStatuses.splice(targetIndex, 0, moved);

    const reorderedPayload = newStatuses.map((s, idx) => ({
      id: s.id,
      position: idx,
    }));

    try {
      setActionLoading(true);
      setError(null);
      const updated = await projectApi.reorderStatuses(project.id, reorderedPayload);
      setStatuses(updated);
      if (onStatusesUpdated) onStatusesUpdated();
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to reorder statuses.');
      await loadStatuses();
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--space-4)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '580px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-xl)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85vh',
          animation: 'modalSlideUp 0.25s ease-out',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: 'var(--space-6)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
              Workflow Pipeline: {project.name}
            </h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Customize workflow stages, colors, and pipeline order.
            </p>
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

        {/* Content */}
        <div style={{ padding: 'var(--space-6)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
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

          {/* Add Status Form */}
          <form
            onSubmit={handleAddStatus}
            style={{
              padding: 'var(--space-4)',
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--bg-surface-secondary)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-3)',
            }}
          >
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
              Add Custom Workflow Stage
            </span>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input
                type="text"
                placeholder="Stage name (e.g., Code Review, QA)..."
                value={newStatusName}
                onChange={(e) => setNewStatusName(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: 'var(--text-sm)',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={!newStatusName.trim() || actionLoading}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  backgroundColor: 'var(--primary-600)',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 'var(--text-sm)',
                  cursor: !newStatusName.trim() || actionLoading ? 'not-allowed' : 'pointer',
                  opacity: !newStatusName.trim() || actionLoading ? 0.6 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                Add Stage
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginRight: '4px' }}>Color:</span>
                {STATUS_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewStatusColor(c)}
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      backgroundColor: c,
                      border: newStatusColor === c ? '2px solid white' : 'none',
                      boxShadow: newStatusColor === c ? `0 0 0 2px ${c}` : 'none',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={newIsCompleted}
                  onChange={(e) => setNewIsCompleted(e.target.checked)}
                />
                Marks task as completed
              </label>
            </div>
          </form>

          {/* Current Status List */}
          <div>
            <h4 style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
              Current Pipeline Stages ({statuses.length})
            </h4>

            {loading ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--text-muted)' }}>
                Loading pipeline...
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {statuses.map((status, index) => (
                  <div
                    key={status.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-lg)',
                      backgroundColor: 'var(--bg-surface-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: status.color || '#64748b',
                        }}
                      />
                      <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {status.name}
                      </span>
                      {status.is_default ? (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'rgba(59, 130, 246, 0.12)',
                            color: '#3b82f6',
                          }}
                        >
                          Core Default
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'rgba(100, 116, 139, 0.12)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          Custom
                        </span>
                      )}
                      {status.is_completed_status && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '2px 6px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                          }}
                        >
                          Completed Flag
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      {/* Move Reorder Buttons */}
                      <button
                        type="button"
                        disabled={index === 0 || actionLoading}
                        onClick={() => handleMove(index, -1)}
                        style={{
                          background: 'none',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '2px 6px',
                          cursor: index === 0 ? 'not-allowed' : 'pointer',
                          color: index === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                        title="Move Stage Left / Up"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={index === statuses.length - 1 || actionLoading}
                        onClick={() => handleMove(index, 1)}
                        style={{
                          background: 'none',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-sm)',
                          padding: '2px 6px',
                          cursor: index === statuses.length - 1 ? 'not-allowed' : 'pointer',
                          color: index === statuses.length - 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                        title="Move Stage Right / Down"
                      >
                        ▼
                      </button>

                      {/* Delete Custom Status Button */}
                      {!status.is_default ? (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleDeleteStatus(status.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontSize: 'var(--text-xs)',
                            fontWeight: 600,
                            padding: '4px 8px',
                          }}
                        >
                          Delete
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-muted)',
                            padding: '4px 8px',
                          }}
                          title="Default workflow statuses cannot be removed"
                        >
                          🔒 Protected
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: 'var(--space-4) var(--space-6)', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              backgroundColor: 'transparent',
              color: 'var(--text-primary)',
              fontWeight: 600,
              fontSize: 'var(--text-sm)',
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
