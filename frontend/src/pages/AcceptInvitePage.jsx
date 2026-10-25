import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { workspaceApi } from '../features/workspaces/workspace.api';
import { useAuth } from '../features/auth/context/AuthContext';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';

export default function AcceptInvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshWorkspaces } = useWorkspace();

  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadDetails() {
      try {
        setLoading(true);
        setError('');
        const details = await workspaceApi.getInviteDetails(token);
        setInvite(details);
      } catch (err) {
        setError(err?.message || err?.error?.message || 'Invalid or expired invite link.');
      } finally {
        setLoading(false);
      }
    }
    loadDetails();
  }, [token]);

  const handleAccept = async () => {
    try {
      setAccepting(true);
      setError('');
      const res = await workspaceApi.acceptInvite(token);
      
      // Crucial: Automatically switch user's active workspace to the newly joined workspace!
      const joinedWorkspaceId = res?.data?.workspace_id || res?.workspace_id || invite?.workspace_id;
      if (joinedWorkspaceId) {
        localStorage.setItem('taskflow_current_workspace_id', String(joinedWorkspaceId));
      }

      await refreshWorkspaces();
      setSuccess(true);
      setTimeout(() => {
        navigate('/');
      }, 1200);
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to accept invitation.');
    } finally {
      setAccepting(false);
    }
  };

  // Check if invite was intended for a different email
  const isEmailMismatch = Boolean(
    user && invite?.email &&
    user.email.toLowerCase().replace(/\./g, '') !== invite.email.toLowerCase().replace(/\./g, '')
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-app, #f8fafc)',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: 'var(--bg-surface, #ffffff)',
          borderRadius: '16px',
          padding: '36px 32px',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.1)',
          border: '1px solid var(--border-subtle, rgba(0,0,0,0.08))',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '14px',
            backgroundColor: 'var(--primary-100, #e0e7ff)',
            color: 'var(--primary-600, #4f46e5)',
            fontSize: '26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          ✉️
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted, #64748b)' }}>Verifying invitation...</p>
        ) : error ? (
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#ef4444', margin: '0 0 10px' }}>
              Invitation Unavailable
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted, #64748b)', margin: '0 0 24px' }}>
              {error}
            </p>
            <Link
              to="/"
              style={{
                display: 'inline-block',
                padding: '10px 20px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary-600, #4f46e5)',
                color: '#ffffff',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
              }}
            >
              Go to Dashboard
            </Link>
          </div>
        ) : success ? (
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#10b981', margin: '0 0 10px' }}>
              🎉 Welcome to the Team!
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted, #64748b)' }}>
              You have joined <strong>{invite?.workspace_name}</strong>. Opening your team dashboard...
            </p>
          </div>
        ) : (
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 8px' }}>
              Join {invite?.workspace_name}
            </h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted, #64748b)', margin: '0 0 24px', lineHeight: 1.5 }}>
              <strong>{invite?.inviter_name}</strong> invited you to join this workspace as a{' '}
              <span style={{ fontWeight: 600, color: 'var(--primary-600, #4f46e5)' }}>{invite?.role}</span>.
            </p>

            {user ? (
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '16px' }}>
                  Logged in as <strong>{user.full_name || user.email}</strong>
                </p>

                {isEmailMismatch && (
                  <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '0.82rem', marginBottom: '16px', textAlign: 'left' }}>
                    ⚠️ This invite was sent to <strong>{invite.email}</strong>, but you are logged in as <strong>{user.email}</strong>.
                    <div style={{ marginTop: '8px', textAlign: 'right' }}>
                      <Link to={`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`} style={{ color: '#dc2626', fontWeight: 600, textDecoration: 'underline' }}>
                        Switch Account →
                      </Link>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleAccept}
                  disabled={accepting}
                  style={{
                    width: '100%',
                    padding: '12px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--primary-600, #4f46e5)',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '1rem',
                    cursor: accepting ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(79, 70, 229, 0.3)',
                  }}
                >
                  {accepting ? 'Joining...' : 'Accept Invitation & Join'}
                </button>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #64748b)', marginBottom: '20px' }}>
                  Please sign in or create an account to accept this invitation.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <Link
                    to={`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`}
                    style={{
                      display: 'block',
                      padding: '11px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--primary-600, #4f46e5)',
                      color: '#ffffff',
                      textDecoration: 'none',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    Log In to Accept
                  </Link>
                  <Link
                    to={`/register?redirect=${encodeURIComponent(`/invite/${token}`)}`}
                    style={{
                      display: 'block',
                      padding: '11px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-subtle, #cbd5e1)',
                      color: 'inherit',
                      textDecoration: 'none',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
