import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { workspaceApi } from '../workspace.api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function DeleteWorkspaceModal({ isOpen, onClose }) {
  const { currentWorkspace, refreshWorkspaces } = useWorkspace();
  const [confirmName, setConfirmName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  if (!isOpen) return null;

  const isNameMatched = confirmName.trim() === currentWorkspace?.name;

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!isNameMatched) {
      setError('Workspace name does not match.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await workspaceApi.deleteWorkspace(currentWorkspace.id, {
        password,
        confirmName: confirmName.trim(),
      });
      await refreshWorkspaces();
      onClose();
      navigate('/');
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to delete workspace.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--bg-surface, #ffffff)',
          color: 'var(--text-main, #0f172a)',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '460px',
          padding: '28px',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.4)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: '#ef4444' }}>
            ⚠️ Delete Workspace
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: 'var(--text-muted, #64748b)',
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: '0 0 16px', fontSize: '0.875rem', color: 'var(--text-muted, #64748b)', lineHeight: 1.5 }}>
          This action is permanent and cannot be undone. All projects, tasks, and data inside <strong>{currentWorkspace?.name}</strong> will be immediately deleted.
        </p>

        {error && (
          <div
            style={{
              padding: '10px 14px',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              color: '#ef4444',
              borderRadius: '8px',
              fontSize: '0.85rem',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleDelete}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
              Type <strong>{currentWorkspace?.name}</strong> to confirm:
            </label>
            <input
              type="text"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={currentWorkspace?.name}
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle, #cbd5e1)',
                backgroundColor: 'var(--bg-app, #f8fafc)',
                color: 'inherit',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
              Your Password:
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your account password"
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle, #cbd5e1)',
                backgroundColor: 'var(--bg-app, #f8fafc)',
                color: 'inherit',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle, #cbd5e1)',
                background: 'transparent',
                color: 'inherit',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !isNameMatched || !password}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#ef4444',
                color: '#ffffff',
                fontWeight: 600,
                cursor: loading || !isNameMatched || !password ? 'not-allowed' : 'pointer',
                opacity: loading || !isNameMatched || !password ? 0.6 : 1,
              }}
            >
              {loading ? 'Deleting...' : 'Delete Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
