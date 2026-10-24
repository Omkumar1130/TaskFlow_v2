import React, { useState } from 'react';
import { workspaceApi } from '../workspace.api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function TransferOwnershipModal({ isOpen, onClose, members = [] }) {
  const { currentWorkspace } = useWorkspace();
  const [targetUserId, setTargetUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [transferToken, setTransferToken] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Filter out the owner from selectable candidates
  const eligibleMembers = members.filter((m) => m.role !== 'Owner');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetUserId) {
      setError('Please select a member to transfer ownership to.');
      return;
    }
    if (!password) {
      setError('Please enter your password to confirm.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await workspaceApi.initiateOwnershipTransfer(currentWorkspace.id, {
        targetUserId: parseInt(targetUserId, 10),
        password,
      });
      setTransferToken(res.rawToken);
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to initiate transfer.');
    } finally {
      setLoading(false);
    }
  };

  const copyToken = () => {
    if (transferToken) {
      navigator.clipboard.writeText(transferToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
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
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.3)',
          border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.1))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: '#eab308' }}>
            👑 Transfer Workspace Ownership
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

        {transferToken ? (
          <div>
            <div
              style={{
                padding: '12px 14px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#10b981',
                fontSize: '0.875rem',
                marginBottom: '16px',
                lineHeight: 1.5,
              }}
            >
              ✅ Transfer initiated! Share the confirmation token with the chosen member. Once they accept, they become the Owner and you will become an Admin.
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
                Transfer Token (Valid for 48h)
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  readOnly
                  value={transferToken}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle, #cbd5e1)',
                    backgroundColor: 'var(--bg-app, #f8fafc)',
                    color: 'inherit',
                    fontSize: '0.8rem',
                  }}
                />
                <button
                  type="button"
                  onClick={copyToken}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: copied ? '#10b981' : 'var(--primary-600, #4f46e5)',
                    color: '#ffffff',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.825rem',
                  }}
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle, #cbd5e1)',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', lineHeight: 1.5 }}>
              Two-step atomic transfer: Choose an existing member and enter your password. You will be demoted to Admin when they accept.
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

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                Select New Owner
              </label>
              {eligibleMembers.length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', padding: '8px 0' }}>
                  No other members found in this workspace. Invite someone first.
                </div>
              ) : (
                <select
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle, #cbd5e1)',
                    backgroundColor: 'var(--bg-app, #f8fafc)',
                    color: 'inherit',
                    fontSize: '0.9rem',
                  }}
                >
                  <option value="">-- Select Member --</option>
                  {eligibleMembers.map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.full_name} ({m.role}) {m.email ? `- ${m.email}` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                Your Password (Confirmation)
              </label>
              <input
                type="password"
                placeholder="Enter your current password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
                disabled={loading || !targetUserId || !password}
                style={{
                  padding: '9px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#eab308',
                  color: '#000000',
                  fontWeight: 600,
                  cursor: loading || !targetUserId || !password ? 'not-allowed' : 'pointer',
                  opacity: loading || !targetUserId || !password ? 0.6 : 1,
                }}
              >
                {loading ? 'Initiating...' : 'Initiate Transfer'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
