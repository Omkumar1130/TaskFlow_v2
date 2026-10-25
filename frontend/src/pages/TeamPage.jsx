import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import { useAuth } from '../features/auth/context/AuthContext';
import { workspaceApi } from '../features/workspaces/workspace.api';
import InviteModal from '../features/workspaces/components/InviteModal';
import UserAvatar from '../components/common/UserAvatar';

export default function TeamPage() {
  const { currentWorkspace, isOwner, isAdmin } = useWorkspace();
  const { user } = useAuth();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters & Views
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Modals & Action States
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState(null);

  // Fetch members with live stats
  const fetchMembers = useCallback(async (silent = false) => {
    if (!currentWorkspace?.id) return;
    try {
      if (!silent) setLoading(true);
      setError('');
      const data = await workspaceApi.getWorkspaceMembers(currentWorkspace.id);
      setMembers(data || []);
    } catch (err) {
      if (!silent) setError(err?.message || err?.error?.message || 'Failed to load team members.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [currentWorkspace?.id]);

  useEffect(() => {
    fetchMembers();

    // Auto-sync: automatically update when returning to tab or every 10 seconds
    const handleFocus = () => fetchMembers(true);
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(() => fetchMembers(true), 10000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, [fetchMembers]);

  const showNotification = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  // Change member role
  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      setUpdatingMemberId(targetUserId);
      await workspaceApi.changeMemberRole(currentWorkspace.id, targetUserId, newRole);
      await fetchMembers();
      showNotification('Member role updated successfully.');
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to update member role.');
    } finally {
      setUpdatingMemberId(null);
    }
  };

  // Remove member
  const handleRemoveMember = async (targetUserId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this workspace?`)) return;
    try {
      setUpdatingMemberId(targetUserId);
      await workspaceApi.removeMember(currentWorkspace.id, targetUserId);
      await fetchMembers();
      showNotification(`${memberName} has been removed from the workspace.`);
    } catch (err) {
      setError(err?.message || err?.error?.message || 'Failed to remove member.');
    } finally {
      setUpdatingMemberId(null);
    }
  };

  // Filtered members
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesSearch =
        (m.full_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.role || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRole = roleFilter === 'ALL' || m.role?.toUpperCase() === roleFilter.toUpperCase();

      return matchesSearch && matchesRole;
    });
  }, [members, searchQuery, roleFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = members.length;
    const ownersAndAdmins = members.filter((m) => m.role === 'Owner' || m.role === 'Admin').length;
    const totalTasks = members.reduce((sum, m) => sum + (m.total_tasks || 0), 0);
    const completedTasks = members.reduce((sum, m) => sum + (m.completed_tasks || 0), 0);
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return { total, ownersAndAdmins, totalTasks, completionRate };
  }, [members]);

  // Role pill styling helper
  const getRoleBadge = (role) => {
    switch (role) {
      case 'Owner':
        return {
          bg: '#fef3c7',
          color: '#b45309',
          border: '1px solid #fde68a',
          label: 'Workspace Owner',
        };
      case 'Admin':
        return {
          bg: '#e0e7ff',
          color: '#4338ca',
          border: '1px solid #c7d2fe',
          label: 'Admin',
        };
      default:
        return {
          bg: '#f1f5f9',
          color: '#475569',
          border: '1px solid #e2e8f0',
          label: 'Member',
        };
    }
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '32px 36px 60px' }}>
      {/* 1. Header Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <h1
              style={{
                fontSize: '24px',
                fontWeight: 700,
                color: '#101828',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              Team & People
            </h1>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#344054',
                backgroundColor: '#f2f4f7',
                padding: '3px 10px',
                borderRadius: '999px',
              }}
            >
              {currentWorkspace?.name || 'Workspace'}
            </span>
          </div>
          <p style={{ fontSize: '14px', color: '#667085', margin: 0 }}>
            View and manage all people, roles, and assigned task workloads in this workspace.
          </p>
        </div>

        {/* Action Button */}
        {(isOwner || isAdmin) && (
          <button
            type="button"
            onClick={() => setIsInviteOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#0f1115',
              color: '#ffffff',
              border: 'none',
              padding: '10px 18px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(15, 17, 21, 0.2)',
              transition: 'transform 0.15s ease, opacity 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.9')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
            <span>Invite Team Member</span>
          </button>
        )}
      </div>

      {/* Notifications */}
      {error && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fee2e2',
            color: '#b91c1c',
            fontSize: '13px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            style={{ background: 'none', border: 'none', color: '#b91c1c', cursor: 'pointer', fontSize: '14px' }}
          >
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #d1fae5',
            color: '#047857',
            fontSize: '13px',
            marginBottom: '20px',
          }}
        >
          {successMsg}
        </div>
      )}

      {/* 2. Bento Stats Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        {/* Card 1: Total Members */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '18px 20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#eff6ff',
              color: '#3b82f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}
          >
            👥
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#667085', fontWeight: 500 }}>Total Members</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#101828' }}>{stats.total}</div>
          </div>
        </div>

        {/* Card 2: Admins & Leads */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '18px 20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#fef3c7',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}
          >
            ⭐
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#667085', fontWeight: 500 }}>Owners & Admins</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#101828' }}>{stats.ownersAndAdmins}</div>
          </div>
        </div>

        {/* Card 3: Assigned Tasks */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '18px 20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#f3e8ff',
              color: '#9333ea',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}
          >
            📋
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#667085', fontWeight: 500 }}>Assigned Tasks</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#101828' }}>{stats.totalTasks}</div>
          </div>
        </div>

        {/* Card 4: Team Completion Rate */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '18px 20px',
            border: '1px solid #eaedf2',
            boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#ecfdf5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
            }}
          >
            ⚡
          </div>
          <div>
            <div style={{ fontSize: '12px', color: '#667085', fontWeight: 500 }}>Team Completion</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#101828' }}>{stats.completionRate}%</div>
          </div>
        </div>
      </div>

      {/* 3. Controls & Filter Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          backgroundColor: '#ffffff',
          padding: '14px 18px',
          borderRadius: '16px',
          border: '1px solid #eaedf2',
          boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
          marginBottom: '24px',
        }}
      >
        {/* Search */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #eaedf2',
            borderRadius: '10px',
            padding: '8px 12px',
            minWidth: '260px',
            flex: 1,
            maxWidth: '380px',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search by name, email, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              border: 'none',
              background: 'none',
              outline: 'none',
              fontSize: '13px',
              color: '#101828',
              width: '100%',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', color: '#98a2b3', cursor: 'pointer', padding: 0 }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Role Filters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {['ALL', 'OWNER', 'ADMIN', 'MEMBER'].map((r) => {
            const active = roleFilter === r;
            const label = r === 'ALL' ? 'All Roles' : r[0] + r.slice(1).toLowerCase();

            return (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: active ? '#0f1115' : '#f2f4f7',
                  color: active ? '#ffffff' : '#475467',
                  transition: 'all 0.15s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* View Mode Toggle (Grid vs Table) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#f2f4f7',
            padding: '3px',
            borderRadius: '8px',
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title="Grid View"
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: 'none',
              background: viewMode === 'grid' ? '#ffffff' : 'transparent',
              color: viewMode === 'grid' ? '#101828' : '#667085',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              boxShadow: viewMode === 'grid' ? '0 1px 2px rgba(16, 24, 40, 0.08)' : 'none',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            title="Table View"
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              border: 'none',
              background: viewMode === 'table' ? '#ffffff' : 'transparent',
              color: viewMode === 'table' ? '#101828' : '#667085',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              boxShadow: viewMode === 'table' ? '0 1px 2px rgba(16, 24, 40, 0.08)' : 'none',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* 4. Main Body: Loading or Content */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#667085' }}>
          <div style={{ fontSize: '14px', fontWeight: 500 }}>Loading team members...</div>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px 20px',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #eaedf2',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>🔍</div>
          <div style={{ fontSize: '16px', fontWeight: 600, color: '#101828', marginBottom: '6px' }}>
            No team members found
          </div>
          <div style={{ fontSize: '13px', color: '#667085', maxWidth: '360px', margin: '0 auto 16px' }}>
            Try adjusting your search query or role filter.
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setRoleFilter('ALL');
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #eaedf2',
              backgroundColor: '#f8f9fa',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '20px',
          }}
        >
          {filteredMembers.map((m) => {
            const roleStyle = getRoleBadge(m.role);
            const isSelf = user?.id === m.user_id;
            const completionPct =
              m.total_tasks > 0 ? Math.round((m.completed_tasks / m.total_tasks) * 100) : 0;
            const isTargetOwner = m.role === 'Owner';
            const canManage = isOwner && !isTargetOwner;
            const canRemove = (isOwner && !isTargetOwner) || (isAdmin && m.role === 'Member');

            return (
              <div
                key={m.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '20px',
                  border: '1px solid #eaedf2',
                  padding: '22px',
                  boxShadow: '0 2px 6px rgba(16, 24, 40, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  position: 'relative',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 16px rgba(16, 24, 40, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#eaedf2';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 6px rgba(16, 24, 40, 0.04)';
                }}
              >
                {/* Header: Avatar, Name, Role */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
                  {/* Avatar */}
                  <UserAvatar
                    name={m.full_name}
                    email={m.email}
                    avatarUrl={m.avatar_url}
                    size={48}
                    borderRadius="14px"
                    style={{ boxShadow: '0 2px 8px rgba(15, 17, 21, 0.12)' }}
                  />

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '15px',
                          fontWeight: 700,
                          color: '#101828',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {m.full_name}
                      </span>
                      {isSelf && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#e0f2fe',
                            color: '#0369a1',
                          }}
                        >
                          YOU
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: '12px',
                        color: '#667085',
                        marginTop: '2px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {m.email || 'Member of workspace'}
                    </div>

                    <div style={{ marginTop: '8px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: roleStyle.bg,
                          color: roleStyle.color,
                          border: roleStyle.border,
                        }}
                      >
                        {roleStyle.label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', backgroundColor: '#f2f4f7' }} />

                {/* Workload Stats */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ color: '#667085', fontWeight: 500 }}>Tasks Workload</span>
                    <span style={{ color: '#101828', fontWeight: 600 }}>
                      {m.completed_tasks} / {m.total_tasks} completed ({completionPct}%)
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div
                    style={{
                      height: '6px',
                      backgroundColor: '#f2f4f7',
                      borderRadius: '999px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${completionPct}%`,
                        backgroundColor: completionPct === 100 ? '#10b981' : '#3b82f6',
                        borderRadius: '999px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: '8px',
                      fontSize: '11px',
                      color: '#98a2b3',
                    }}
                  >
                    <span>{m.active_tasks} pending</span>
                    <span>{m.projects_count} active projects</span>
                  </div>
                </div>

                {/* Actions Row */}
                {(canManage || canRemove) && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid #f2f4f7',
                      marginTop: 'auto',
                    }}
                  >
                    {/* Role Selector for Owner */}
                    {canManage ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '11px', color: '#667085', fontWeight: 500 }}>Role:</span>
                        <select
                          value={m.role}
                          disabled={updatingMemberId === m.user_id}
                          onChange={(e) => handleRoleChange(m.user_id, e.target.value)}
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            border: '1px solid #eaedf2',
                            backgroundColor: '#f8f9fa',
                            color: '#344054',
                            cursor: 'pointer',
                          }}
                        >
                          <option value="Admin">Admin</option>
                          <option value="Member">Member</option>
                        </select>
                      </div>
                    ) : (
                      <div />
                    )}

                    {/* Remove Member Button */}
                    {canRemove && (
                      <button
                        type="button"
                        disabled={updatingMemberId === m.user_id}
                        onClick={() => handleRemoveMember(m.user_id, m.full_name)}
                        title="Remove member from workspace"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '4px 6px',
                          borderRadius: '6px',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #eaedf2',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '1px solid #eaedf2' }}>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase' }}>
                  Member
                </th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase' }}>
                  Role
                </th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase' }}>
                  Email
                </th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase' }}>
                  Tasks
                </th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase' }}>
                  Completion
                </th>
                <th style={{ padding: '12px 18px', fontSize: '11px', fontWeight: 700, color: '#667085', textTransform: 'uppercase', textAlign: 'right' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((m) => {
                const roleStyle = getRoleBadge(m.role);
                const isSelf = user?.id === m.user_id;
                const completionPct =
                  m.total_tasks > 0 ? Math.round((m.completed_tasks / m.total_tasks) * 100) : 0;
                const isTargetOwner = m.role === 'Owner';
                const canManage = isOwner && !isTargetOwner;
                const canRemove = (isOwner && !isTargetOwner) || (isAdmin && m.role === 'Member');

                return (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: '1px solid #eaedf2',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f8f9fa')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#ffffff')}
                  >
                    {/* Member */}
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <UserAvatar
                          name={m.full_name}
                          email={m.email}
                          avatarUrl={m.avatar_url}
                          size={32}
                          borderRadius="8px"
                        />
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: '#101828' }}>
                            {m.full_name} {isSelf && <span style={{ fontSize: '10px', color: '#0369a1' }}>(You)</span>}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td style={{ padding: '14px 18px' }}>
                      {canManage ? (
                        <select
                          value={m.role}
                          disabled={updatingMemberId === m.user_id}
                          onChange={(e) => handleRoleChange(m.user_id, e.target.value)}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid #eaedf2',
                            backgroundColor: roleStyle.bg,
                            color: roleStyle.color,
                            cursor: 'pointer',
                          }}
                        >
                          <option value="Admin">Admin</option>
                          <option value="Member">Member</option>
                        </select>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: roleStyle.bg,
                            color: roleStyle.color,
                            border: roleStyle.border,
                          }}
                        >
                          {roleStyle.label}
                        </span>
                      )}
                    </td>

                    {/* Email */}
                    <td style={{ padding: '14px 18px', fontSize: '13px', color: '#475467' }}>
                      {m.email || '—'}
                    </td>

                    {/* Tasks */}
                    <td style={{ padding: '14px 18px', fontSize: '13px', color: '#101828', fontWeight: 500 }}>
                      {m.completed_tasks} / {m.total_tasks}
                    </td>

                    {/* Completion */}
                    <td style={{ padding: '14px 18px', width: '160px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            flex: 1,
                            height: '6px',
                            backgroundColor: '#f2f4f7',
                            borderRadius: '999px',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${completionPct}%`,
                              backgroundColor: completionPct === 100 ? '#10b981' : '#3b82f6',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: '11px', fontWeight: 600, color: '#667085' }}>{completionPct}%</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user_id, m.full_name)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: '6px',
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

      {/* 5. Invite Modal */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        onInviteCreated={() => {
          fetchMembers();
          showNotification('Invite generated successfully.');
        }}
      />
    </div>
  );
}
