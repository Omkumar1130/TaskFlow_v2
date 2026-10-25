import React, { useState, useEffect, useCallback } from 'react';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import { useAuth } from '../features/auth/context/AuthContext';
import { workspaceApi } from '../features/workspaces/workspace.api';
import InviteModal from '../features/workspaces/components/InviteModal';
import TransferOwnershipModal from '../features/workspaces/components/TransferOwnershipModal';
import DeleteWorkspaceModal from '../features/workspaces/components/DeleteWorkspaceModal';

export default function WorkspaceSettingsPage() {
  const { currentWorkspace, isOwner, isAdmin, refreshWorkspaces } = useWorkspace();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('members');
  const [details, setDetails] = useState(null);
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // General tab edit state
  const [workspaceName, setWorkspaceName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);

  // Load workspace details & members
  const loadWorkspaceData = useCallback(async (silent = false) => {
    if (!currentWorkspace) return;
    try {
      if (!silent) setLoading(true);
      setError('');
      const data = await workspaceApi.getWorkspaceDetails(currentWorkspace.id);
      setDetails(data.workspace);
      setWorkspaceName(data.workspace.name);
      setMembers(data.members || []);

      if (isOwner || isAdmin) {
        const invList = await workspaceApi.listInvites(currentWorkspace.id);
        setInvites(invList || []);
      }
    } catch (err) {
      if (!silent) setError(err?.message || err?.error?.message || 'Failed to load workspace settings.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [currentWorkspace, isOwner, isAdmin]);

  // Load audit logs when switching to that tab
  const loadAuditLogs = useCallback(async () => {
    if (!currentWorkspace || (!isOwner && !isAdmin)) return;
    try {
      const logs = await workspaceApi.getAuditLogs(currentWorkspace.id);
      setAuditLogs(logs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    }
  }, [currentWorkspace, isOwner, isAdmin]);

  useEffect(() => {
    loadWorkspaceData();

    // Auto-sync: automatically update members and invites on window focus or every 10 seconds
    const handleFocus = () => loadWorkspaceData(true);
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(() => loadWorkspaceData(true), 10000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (activeTab === 'audit') {
      loadAuditLogs();
    }
  }, [activeTab, loadAuditLogs]);

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  // Rename workspace
  const handleRename = async (e) => {
    e.preventDefault();
    if (!workspaceName.trim()) return;
    try {
      setIsRenaming(true);
      await workspaceApi.updateWorkspace(currentWorkspace.id, { name: workspaceName.trim() });
      await refreshWorkspaces();
      showNotification('Workspace renamed successfully.');
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to rename workspace.');
    } finally {
      setIsRenaming(false);
    }
  };

  // Change member role (Owner only)
  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      await workspaceApi.changeMemberRole(currentWorkspace.id, targetUserId, newRole);
      await loadWorkspaceData();
      showNotification('Member role updated.');
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to update member role.');
    }
  };

  // Remove member
  const handleRemoveMember = async (targetUserId, targetName) => {
    if (!window.confirm(`Are you sure you want to remove ${targetName} from this workspace?`)) return;
    try {
      await workspaceApi.removeMember(currentWorkspace.id, targetUserId);
      await loadWorkspaceData();
      showNotification(`${targetName} has been removed.`);
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to remove member.');
    }
  };

  // Revoke invite
  const handleRevokeInvite = async (inviteId) => {
    try {
      await workspaceApi.revokeInvite(currentWorkspace.id, inviteId);
      const updated = invites.filter((i) => i.id !== inviteId);
      setInvites(updated);
      showNotification('Invite revoked.');
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to revoke invite.');
    }
  };

  // Leave workspace
  const handleLeaveWorkspace = async () => {
    if (!window.confirm('Are you sure you want to leave this workspace? You will lose access to all its projects and tasks.')) return;
    try {
      await workspaceApi.leaveWorkspace(currentWorkspace.id);
      await refreshWorkspaces();
      window.location.href = '/';
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to leave workspace.');
    }
  };

  const [isExporting, setIsExporting] = useState(null); // 'json' | 'csv' | null

  // Export workspace data (JSON or CSV)
  const handleExport = (format = 'json') => {
    try {
      setIsExporting(format);
      const token = localStorage.getItem('taskflow_access_token');
      if (!token) {
        setError('Session expired. Please log in again.');
        setIsExporting(null);
        return;
      }

      const safeSlug = (details?.slug || currentWorkspace?.slug || 'workspace').replace(/[^a-zA-Z0-9_-]/g, '-');
      const dateStr = new Date().toISOString().substring(0, 10);
      const filename = format === 'csv'
        ? `taskflow-${safeSlug}-tasks-${dateStr}.csv`
        : `taskflow-${safeSlug}-backup-${dateStr}.json`;

      // Use native direct HTTP download with authenticated token query param.
      // This completely eliminates Chrome Blob UUID issues because the browser
      // downloads directly from the HTTP response with Content-Disposition headers.
      const downloadUrl = `/api/v1/workspaces/${currentWorkspace.id}/export?format=${format}&token=${encodeURIComponent(token)}`;

      const link = document.createElement('a');
      link.style.display = 'none';
      link.href = downloadUrl;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
        setIsExporting(null);
      }, 1500);

      showNotification(`Downloading ${filename}... Check your browser downloads.`);
    } catch (err) {
      setError(err?.message || 'Failed to export workspace data.');
      setIsExporting(null);
    }
  };

  if (loading && !details) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted, #64748b)' }}>
        Loading workspace settings...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700 }}>{details?.name}</h1>
            <span
              style={{
                fontSize: '0.75rem',
                padding: '3px 8px',
                borderRadius: '6px',
                backgroundColor: isOwner ? 'rgba(234, 179, 8, 0.15)' : isAdmin ? 'rgba(99, 102, 241, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                color: isOwner ? '#eab308' : isAdmin ? '#6366f1' : '#94a3b8',
                fontWeight: 700,
              }}
            >
              YOUR ROLE: {currentWorkspace?.role?.toUpperCase()}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted, #64748b)' }}>
            Workspace Slug: <code style={{ backgroundColor: 'var(--bg-app)', padding: '2px 6px', borderRadius: '4px' }}>{details?.slug}</code>
          </p>
        </div>

        {(isOwner || isAdmin) && (
          <button
            onClick={() => setIsInviteOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: 'var(--radius-lg)',
              background: 'var(--gradient-primary)',
              color: '#ffffff',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.875rem',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
              transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 18px rgba(99, 102, 241, 0.45)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 14px rgba(99, 102, 241, 0.35)';
            }}
          >
            <span>✉️</span>
            <span>Invite Members</span>
          </button>
        )}
      </div>

      {/* Notifications */}
      {successMsg && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            color: '#10b981',
            borderRadius: '8px',
            fontSize: '0.9rem',
            marginBottom: '20px',
            border: '1px solid rgba(16, 185, 129, 0.2)',
          }}
        >
          ✓ {successMsg}
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'rgba(239, 68, 68, 0.12)',
            color: '#ef4444',
            borderRadius: '8px',
            fontSize: '0.9rem',
            marginBottom: '20px',
            border: '1px solid rgba(239, 68, 68, 0.2)',
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--border-subtle, rgba(0,0,0,0.1))',
          marginBottom: '28px',
        }}
      >
        {[
          { id: 'members', label: `👥 Members (${members.length})` },
          { id: 'invites', label: `✉️ Active Invites (${invites.length})`, show: isOwner || isAdmin },
          { id: 'general', label: '⚙️ General Settings', show: isOwner || isAdmin },
          { id: 'export', label: '📦 Export & Backup', show: isOwner || isAdmin },
          { id: 'audit', label: '📜 Audit Log', show: isOwner || isAdmin },
          { id: 'danger', label: '🚨 Danger Zone' },
        ]
          .filter((t) => t.show !== false)
          .map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setError('');
              }}
              style={{
                padding: '10px 16px',
                border: 'none',
                background: 'none',
                borderBottom: activeTab === tab.id ? '2px solid var(--primary-600, #4f46e5)' : '2px solid transparent',
                color: activeTab === tab.id ? 'var(--primary-600, #4f46e5)' : 'var(--text-muted, #64748b)',
                fontWeight: activeTab === tab.id ? 600 : 500,
                fontSize: '0.9rem',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
      </div>

      {/* Tab: Members */}
      {activeTab === 'members' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle, rgba(0,0,0,0.08))',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle, rgba(0,0,0,0.06))', fontWeight: 600 }}>
            Workspace Members
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border-subtle)' }}>
                <th style={{ padding: '12px 20px', fontWeight: 600 }}>User</th>
                <th style={{ padding: '12px 20px', fontWeight: 600 }}>Role</th>
                <th style={{ padding: '12px 20px', fontWeight: 600 }}>Joined</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => {
                const isSelf = user && user.id === m.user_id;
                const canModify = isOwner && !isSelf;
                const canRemove = !isSelf && (isOwner || (isAdmin && m.role === 'Member'));

                return (
                  <tr key={m.user_id} style={{ borderBottom: '1px solid var(--border-subtle, rgba(0,0,0,0.05))' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary-100, #e0e7ff)',
                            color: 'var(--primary-700, #4338ca)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 600,
                            fontSize: '0.85rem',
                          }}
                        >
                          {m.full_name ? m.full_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {m.full_name} {isSelf && <span style={{ color: 'var(--text-muted)' }}>(You)</span>}
                          </div>
                          {m.email && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.email}</div>}
                        </div>
                      </div>
                    </td>

                    <td style={{ padding: '14px 20px' }}>
                      {canModify ? (
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.user_id, e.target.value)}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-app)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                          }}
                        >
                          <option value="Member">Member</option>
                          <option value="Admin">Admin</option>
                        </select>
                      ) : (
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: m.role === 'Owner' ? 'rgba(234, 179, 8, 0.15)' : m.role === 'Admin' ? 'rgba(99, 102, 241, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                            color: m.role === 'Owner' ? '#eab308' : m.role === 'Admin' ? '#6366f1' : '#94a3b8',
                            fontWeight: 700,
                          }}
                        >
                          {m.role}
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>
                      {new Date(m.joined_at).toLocaleDateString()}
                    </td>

                    <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                      {canRemove && (
                        <button
                          onClick={() => handleRemoveMember(m.user_id, m.full_name)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            background: 'transparent',
                            color: '#ef4444',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Invites */}
      {activeTab === 'invites' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle, rgba(0,0,0,0.08))',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', fontWeight: 600 }}>
            Active Pending Invites
          </div>

          {invites.length === 0 ? (
            <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No active invites found. Click "Invite Members" to create one.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '12px 20px' }}>Target</th>
                  <th style={{ padding: '12px 20px' }}>Role</th>
                  <th style={{ padding: '12px 20px' }}>Invited By</th>
                  <th style={{ padding: '12px 20px' }}>Expires</th>
                  <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {invites.map((inv) => (
                  <tr key={inv.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '14px 20px' }}>
                      {inv.email ? (
                        <span>✉️ {inv.email}</span>
                      ) : (
                        <span style={{ color: 'var(--primary-600)', fontWeight: 500 }}>🔗 Shareable Link</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{ fontWeight: 600 }}>{inv.role}</span>
                    </td>
                    <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>{inv.inviter_name}</td>
                    <td style={{ padding: '14px 20px', color: 'var(--text-muted)' }}>
                      {new Date(inv.expires_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleRevokeInvite(inv.id)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: '6px',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          background: 'transparent',
                          color: '#ef4444',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: General */}
      {activeTab === 'general' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            padding: '24px',
            maxWidth: '540px',
          }}
        >
          <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem' }}>General Settings</h3>
          <form onSubmit={handleRename}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '6px' }}>
                Workspace Name
              </label>
              <input
                type="text"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'inherit',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={isRenaming || !workspaceName.trim()}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--primary-600, #4f46e5)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              {isRenaming ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {/* Data Export Card */}
          <div
            style={{
              marginTop: '28px',
              paddingTop: '24px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <h4 style={{ margin: '0 0 6px', fontSize: '0.95rem', fontWeight: 600 }}>📦 Export Workspace Data</h4>
            <p style={{ margin: '0 0 14px', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              Download a complete export of your workspace metadata, members, and tasks in JSON or CSV format.
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleExport('json')}
                disabled={isExporting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'inherit',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: isExporting ? 'not-allowed' : 'pointer',
                }}
              >
                <span>📥</span>
                <span>{isExporting ? 'Exporting...' : 'Export JSON'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                disabled={isExporting}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-app)',
                  color: 'inherit',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: isExporting ? 'not-allowed' : 'pointer',
                }}
              >
                <span>📊</span>
                <span>{isExporting ? 'Exporting...' : 'Export CSV (Tasks)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Export & Backup */}
      {activeTab === 'export' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '880px' }}>
          {/* Header Info Banner */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--border-color)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                  Workspace Data Export Hub
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Download your workspace records into universal formats. Perfect for spreadsheets, team reporting, or complete offline system backups.
                </p>
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(99, 102, 241, 0.1)',
                  color: '#6366f1',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                }}
              >
                Owner & Admin Access
              </span>
            </div>

            {/* Quick Metrics Bar */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                flexWrap: 'wrap',
                paddingTop: '12px',
                borderTop: '1px solid var(--border-color)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span>🏢 Workspace: <strong style={{ color: 'var(--text-primary)' }}>{details?.name}</strong></span>
              <span>👥 Members: <strong style={{ color: 'var(--text-primary)' }}>{members.length}</strong></span>
              <span>✉️ Active Invites: <strong style={{ color: 'var(--text-primary)' }}>{invites.length}</strong></span>
              <span>📁 Projects: <strong style={{ color: 'var(--text-primary)' }}>{details?.project_count || 'All'}</strong></span>
            </div>
          </div>

          {/* Export Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {/* Card 1: Excel & Spreadsheet (CSV) */}
            <div
              className="interactive-card"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-color)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '28px' }}>📊</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Tasks Spreadsheet (.CSV)
                      </h4>
                      <span style={{ fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
                        Excel & Google Sheets Ready
                      </span>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      color: '#10b981',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                    }}
                  >
                    RFC 4180 / UTF-8
                  </span>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                  A formatted tabular spreadsheet containing all tasks in your workspace. Optimized with UTF-8 BOM so Microsoft Excel and Google Sheets open columns and special characters automatically.
                </p>

                <div
                  style={{
                    backgroundColor: 'var(--bg-surface-secondary)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px 12px',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    marginBottom: '16px',
                  }}
                >
                  <div><strong>Included Columns:</strong></div>
                  <div>• Task ID, Title, Description, Priority</div>
                  <div>• Project Name, Workflow Status</div>
                  <div>• Assignee Name & Email, Due Date</div>
                  <div>• Labels / Tags, Subtask Progress, Archived status</div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  disabled={Boolean(isExporting)}
                  style={{
                    width: '100%',
                    padding: '11px 16px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    border: 'none',
                    cursor: isExporting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <span>📊</span>
                  <span>{isExporting === 'csv' ? 'Generating CSV...' : 'Download Tasks Spreadsheet (.CSV)'}</span>
                </button>
                <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  File: <code>taskflow-{(details?.slug || 'workspace')}-tasks.csv</code>
                </div>
              </div>
            </div>

            {/* Card 2: Full System Backup (JSON) */}
            <div
              className="interactive-card"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-color)',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '28px' }}>📦</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Complete Backup (.JSON)
                      </h4>
                      <span style={{ fontSize: '0.75rem', color: '#6366f1', fontWeight: 600 }}>
                        Full System Archive
                      </span>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'rgba(99, 102, 241, 0.1)',
                      color: '#6366f1',
                      border: '1px solid rgba(99, 102, 241, 0.25)',
                    }}
                  >
                    Schema v1.0
                  </span>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 14px 0' }}>
                  A structured JSON dataset containing every entity in your workspace. Best for cold storage, complete offline backup, migrations, or software developer integrations.
                </p>

                <div
                  style={{
                    backgroundColor: 'var(--bg-surface-secondary)',
                    borderRadius: 'var(--radius-md)',
                    padding: '10px 12px',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    marginBottom: '16px',
                  }}
                >
                  <div><strong>Included Data:</strong></div>
                  <div>• Workspace metadata, Slug & Settings</div>
                  <div>• Full Member Directory & Roles</div>
                  <div>• Projects, Color Themes & Workflow Statuses</div>
                  <div>• Labels, Tasks, Subtasks & Audit Logs</div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => handleExport('json')}
                  disabled={Boolean(isExporting)}
                  style={{
                    width: '100%',
                    padding: '11px 16px',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--gradient-primary)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    border: 'none',
                    cursor: isExporting ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <span>📦</span>
                  <span>{isExporting === 'json' ? 'Generating Backup...' : 'Download Complete Backup (.JSON)'}</span>
                </button>
                <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>
                  File: <code>taskflow-{(details?.slug || 'workspace')}-backup.json</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Audit Log */}
      {activeTab === 'audit' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface, #ffffff)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle)',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', fontWeight: 600 }}>
            Security Audit Trail (Append-Only)
          </div>

          {auditLogs.length === 0 ? (
            <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No audit records found.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-app)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '12px 20px' }}>Action</th>
                  <th style={{ padding: '12px 20px' }}>Actor</th>
                  <th style={{ padding: '12px 20px' }}>Details</th>
                  <th style={{ padding: '12px 20px' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '12px 20px' }}>
                      <code style={{ backgroundColor: 'var(--bg-app)', padding: '3px 6px', borderRadius: '4px' }}>
                        {log.action}
                      </code>
                    </td>
                    <td style={{ padding: '12px 20px' }}>{log.actor_name || 'System'}</td>
                    <td style={{ padding: '12px 20px', color: 'var(--text-muted)' }}>
                      {log.details ? (typeof log.details === 'object' ? JSON.stringify(log.details) : log.details) : '-'}
                    </td>
                    <td style={{ padding: '12px 20px', color: 'var(--text-muted)' }}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab: Danger Zone */}
      {activeTab === 'danger' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Leave Workspace */}
          {!isOwner && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface, #ffffff)',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                padding: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 600 }}>Leave Workspace</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Revoke your own access to this workspace. You will need an invite to rejoin.
                </p>
              </div>
              <button
                onClick={handleLeaveWorkspace}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: '1px solid #ef4444',
                  background: 'transparent',
                  color: '#ef4444',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Leave Workspace
              </button>
            </div>
          )}

          {/* Transfer Ownership */}
          {isOwner && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface, #ffffff)',
                borderRadius: '12px',
                border: '1px solid rgba(234, 179, 8, 0.4)',
                padding: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 600, color: '#eab308' }}>
                  👑 Transfer Ownership
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Transfer the Owner role to another workspace member. You will automatically become an Admin.
                </p>
              </div>
              <button
                onClick={() => setIsTransferOpen(true)}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: '1px solid #eab308',
                  background: 'transparent',
                  color: '#eab308',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Transfer Ownership
              </button>
            </div>
          )}

          {/* Delete Workspace */}
          {isOwner && (
            <div
              style={{
                backgroundColor: 'var(--bg-surface, #ffffff)',
                borderRadius: '12px',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                padding: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 6px', fontSize: '1rem', fontWeight: 600, color: '#ef4444' }}>
                  ⚠️ Delete this Workspace
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Permanently delete this workspace, including all its projects, tasks, and data.
                </p>
              </div>
              <button
                onClick={() => setIsDeleteOpen(true)}
                style={{
                  padding: '9px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                }}
              >
                Delete Workspace
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onInviteCreated={loadWorkspaceData}
      />
      <TransferOwnershipModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        members={members}
      />
      <DeleteWorkspaceModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}
