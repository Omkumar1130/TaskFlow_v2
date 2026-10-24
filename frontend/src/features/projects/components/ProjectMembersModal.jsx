import React, { useState, useEffect } from 'react';
import { projectApi } from '../project.api';
import { workspaceApi } from '../../workspaces/workspace.api';
import { useWorkspace } from '../../workspaces/context/WorkspaceContext';

export default function ProjectMembersModal({ isOpen, project, onClose }) {
  const { currentWorkspace } = useWorkspace();
  const [projectMembers, setProjectMembers] = useState([]);
  const [allWorkspaceMembers, setAllWorkspaceMembers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen && project) {
      loadData();
    }
  }, [isOpen, project]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [members, wsDetails] = await Promise.all([
        projectApi.getMembers(project.id),
        workspaceApi.getWorkspaceDetails(currentWorkspace.id),
      ]);
      setProjectMembers(members);
      setAllWorkspaceMembers(wsDetails.members || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load project members.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !project) return null;

  const assignedUserIds = new Set(projectMembers.map((m) => Number(m.user_id)));
  const unassignedWorkspaceMembers = allWorkspaceMembers.filter(
    (wm) => !assignedUserIds.has(Number(wm.id))
  );

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;

    try {
      setActionLoading(true);
      setError(null);
      const updatedList = await projectApi.addMember(project.id, parseInt(selectedUserId, 10));
      setProjectMembers(updatedList);
      setSelectedUserId('');
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to assign member.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      setActionLoading(true);
      setError(null);
      const updatedList = await projectApi.removeMember(project.id, userId);
      setProjectMembers(updatedList);
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to remove member.');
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
          maxWidth: '560px',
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
              Project Members: {project.name}
            </h2>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
              Assign workspace teammates to grant access to this private project.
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

          {/* Add Member Row */}
          <form onSubmit={handleAddMember} style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              disabled={unassignedWorkspaceMembers.length === 0 || actionLoading}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontSize: 'var(--text-sm)',
                outline: 'none',
              }}
            >
              <option value="">
                {unassignedWorkspaceMembers.length === 0
                  ? 'All workspace members are already assigned'
                  : 'Select teammate to assign...'}
              </option>
              {unassignedWorkspaceMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.email})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!selectedUserId || actionLoading}
              style={{
                padding: '10px 18px',
                borderRadius: 'var(--radius-md)',
                border: 'none',
                backgroundColor: 'var(--primary-600)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: 'var(--text-sm)',
                cursor: !selectedUserId || actionLoading ? 'not-allowed' : 'pointer',
                opacity: !selectedUserId || actionLoading ? 0.6 : 1,
                whiteSpace: 'nowrap',
              }}
            >
              Add Member
            </button>
          </form>

          {/* Member List */}
          <div>
            <h4 style={{ fontSize: 'var(--text-xs)', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 'var(--space-3)' }}>
              Assigned Members ({projectMembers.length})
            </h4>

            {loading ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                Loading member roster...
              </div>
            ) : projectMembers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                No members assigned yet. Use the selector above to assign teammates.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {projectMembers.map((m) => (
                  <div
                    key={m.id}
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
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          backgroundColor: 'var(--primary-500)',
                          color: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 600,
                          fontSize: 'var(--text-xs)',
                        }}
                      >
                        {m.full_name ? m.full_name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {m.full_name}
                        </div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                          {m.email}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleRemoveMember(m.user_id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 600,
                        padding: '4px 8px',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      Remove
                    </button>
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
