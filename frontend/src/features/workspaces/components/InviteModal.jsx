import React, { useState } from 'react';
import { workspaceApi } from '../workspace.api';
import { useWorkspace } from '../context/WorkspaceContext';

export default function InviteModal({ isOpen, onClose, onInviteCreated }) {
  const { currentWorkspace, isOwner } = useWorkspace();
  const [inviteType, setInviteType] = useState('link'); // 'link' | 'email'
  const [role, setRole] = useState('Member');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setCopied(false);

    try {
      setLoading(true);
      const isPublic = inviteType === 'link';
      const targetRole = isPublic ? 'Member' : role;
      const targetEmail = isPublic ? null : email.trim();

      if (!isPublic && !targetEmail) {
        setError('Please enter a valid email address.');
        return;
      }

      const res = await workspaceApi.createInvite(currentWorkspace.id, {
        role: targetRole,
        email: targetEmail,
        isPublicLink: isPublic,
      });

      const fullLink = `${window.location.origin}/invite/${res.rawToken}`;
      setGeneratedLink(fullLink);
      if (onInviteCreated) onInviteCreated();
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to create invite.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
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
          maxWidth: '480px',
          padding: '28px',
          boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.3)',
          border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.1))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>Invite to {currentWorkspace?.name}</h3>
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

        {/* Tab switch */}
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--bg-app, #f1f5f9)',
            borderRadius: '8px',
            padding: '3px',
            marginBottom: '20px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setInviteType('link');
              setGeneratedLink('');
              setError('');
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: inviteType === 'link' ? 'var(--bg-surface, #ffffff)' : 'transparent',
              color: inviteType === 'link' ? 'var(--primary-600, #4f46e5)' : 'var(--text-muted, #64748b)',
              fontWeight: inviteType === 'link' ? 600 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: inviteType === 'link' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            🔗 Shareable Link
          </button>
          <button
            type="button"
            onClick={() => {
              setInviteType('email');
              setGeneratedLink('');
              setError('');
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: inviteType === 'email' ? 'var(--bg-surface, #ffffff)' : 'transparent',
              color: inviteType === 'email' ? 'var(--primary-600, #4f46e5)' : 'var(--text-muted, #64748b)',
              fontWeight: inviteType === 'email' ? 600 : 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              boxShadow: inviteType === 'email' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
            }}
          >
            ✉️ Email Invitation
          </button>
        </div>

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

        {generatedLink ? (
          <div>
            <div
              style={{
                padding: '12px 14px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.2)',
                borderRadius: '8px',
                color: '#10b981',
                fontSize: '0.85rem',
                marginBottom: '16px',
                lineHeight: 1.5,
              }}
            >
              {inviteType === 'link'
                ? '🔗 Shareable invite link created! Anyone with this link can join as a Member (valid for 7 days).'
                : `✉️ Invitation email delivered to ${email}! They will receive an email to join. You can also share the direct link below:`}
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
              <input
                type="text"
                readOnly
                value={generatedLink}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle, #cbd5e1)',
                  backgroundColor: 'var(--bg-app, #f8fafc)',
                  color: 'inherit',
                  fontSize: '0.85rem',
                }}
              />
              <button
                type="button"
                onClick={copyToClipboard}
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: copied ? '#10b981' : 'var(--primary-600, #4f46e5)',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {copied ? '✓ Copied!' : 'Copy Link'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  setGeneratedLink('');
                  setEmail('');
                  onClose();
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle, #cbd5e1)',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGenerate}>
            {inviteType === 'email' && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                  Invitee Email
                </label>
                <input
                  type="email"
                  placeholder="colleague@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
            )}

            {inviteType === 'email' && isOwner && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                  Assign Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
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
                  <option value="Member">Member (standard access)</option>
                  <option value="Admin">Admin (can manage members & projects)</option>
                </select>
              </div>
            )}

            {inviteType === 'link' && (
              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: 'rgba(99, 102, 241, 0.08)',
                  borderRadius: '8px',
                  fontSize: '0.825rem',
                  color: 'var(--text-muted, #64748b)',
                  marginBottom: '20px',
                  lineHeight: 1.5,
                }}
              >
                ℹ️ <strong>Hierarchy Law 6:</strong> Shareable invite links can only grant the <strong>Member</strong> role and expire automatically in 7 days.
              </div>
            )}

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
                disabled={loading}
                style={{
                  padding: '9px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--primary-600, #4f46e5)',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? 'Creating...' : inviteType === 'link' ? 'Generate Link' : 'Send Invite'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
