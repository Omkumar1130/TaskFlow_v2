import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext';

export default function WorkspaceSwitcher() {
  const { workspaces, currentWorkspace, setCurrentWorkspace, setIsCreateModalOpen } = useWorkspace();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getRoleBadge = (role) => {
    if (role === 'Owner') {
      return (
        <span
          style={{
            fontSize: '0.65rem',
            padding: '2px 6px',
            borderRadius: '4px',
            backgroundColor: 'rgba(234, 179, 8, 0.15)',
            color: '#eab308',
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}
        >
          OWNER
        </span>
      );
    }
    if (role === 'Admin') {
      return (
        <span
          style={{
            fontSize: '0.65rem',
            padding: '2px 6px',
            borderRadius: '4px',
            backgroundColor: 'rgba(99, 102, 241, 0.15)',
            color: '#6366f1',
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}
        >
          ADMIN
        </span>
      );
    }
    return (
      <span
        style={{
          fontSize: '0.65rem',
          padding: '2px 6px',
          borderRadius: '4px',
          backgroundColor: 'rgba(148, 163, 184, 0.15)',
          color: '#94a3b8',
          fontWeight: 600,
        }}
      >
        MEMBER
      </span>
    );
  };

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderRadius: '8px',
          backgroundColor: 'var(--bg-surface-hover, rgba(255, 255, 255, 0.06))',
          border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.1))',
          color: 'inherit',
          cursor: 'pointer',
          fontSize: '0.85rem',
          fontWeight: 600,
          transition: 'all 0.15s ease',
        }}
      >
        <span style={{ fontSize: '1rem' }}>🏢</span>
        <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {currentWorkspace ? currentWorkspace.name : 'Select Workspace'}
        </span>
        {currentWorkspace && getRoleBadge(currentWorkspace.role)}
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted, #94a3b8)', marginLeft: '2px' }}>▼</span>
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            minWidth: '240px',
            backgroundColor: 'var(--bg-surface, #ffffff)',
            color: 'var(--text-main, #0f172a)',
            borderRadius: '12px',
            border: '1px solid var(--border-subtle, rgba(0, 0, 0, 0.1))',
            boxShadow: '0 12px 30px -10px rgba(0, 0, 0, 0.25)',
            zIndex: 100,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '10px 14px 6px',
              fontSize: '0.75rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              color: 'var(--text-muted, #64748b)',
              letterSpacing: '0.05em',
            }}
          >
            Workspaces ({workspaces.length})
          </div>

          <div style={{ maxHeight: '200px', overflowY: 'auto', padding: '4px 0' }}>
            {workspaces.map((ws) => {
              const isSelected = currentWorkspace && currentWorkspace.id === ws.id;
              return (
                <div
                  key={ws.id}
                  onClick={() => {
                    setCurrentWorkspace(ws);
                    setIsOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 14px',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    backgroundColor: isSelected ? 'var(--primary-50, rgba(99, 102, 241, 0.1))' : 'transparent',
                    color: isSelected ? 'var(--primary-600, #4f46e5)' : 'inherit',
                    fontWeight: isSelected ? 600 : 400,
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>
                    {ws.name}
                  </span>
                  {getRoleBadge(ws.role)}
                </div>
              );
            })}
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle, rgba(0, 0, 0, 0.06))', padding: '6px' }}>
            {currentWorkspace && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  navigate('/workspace-settings');
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  background: 'none',
                  border: 'none',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: '0.825rem',
                  textAlign: 'left',
                }}
              >
                <span>⚙️</span>
                <span>Workspace Settings</span>
              </button>
            )}

            <button
              onClick={() => {
                setIsOpen(false);
                setIsCreateModalOpen(true);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '6px',
                background: 'none',
                border: 'none',
                color: 'var(--primary-600, #4f46e5)',
                cursor: 'pointer',
                fontSize: '0.825rem',
                fontWeight: 600,
                textAlign: 'left',
              }}
            >
              <span>➕</span>
              <span>Create New Workspace</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
