import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../features/workspaces/context/WorkspaceContext';
import { projectApi } from '../features/projects/project.api';
import ProjectCard from '../features/projects/components/ProjectCard';
import CreateProjectModal from '../features/projects/components/CreateProjectModal';
import EditProjectModal from '../features/projects/components/EditProjectModal';
import ProjectMembersModal from '../features/projects/components/ProjectMembersModal';

export default function ProjectsPage() {
  const { currentWorkspace, currentRole } = useWorkspace();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterArchived, setFilterArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProjectId, setActiveProjectId] = useState(null);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [membersProject, setMembersProject] = useState(null);

  const isOwner = currentRole === 'Owner';
  const isAdmin = currentRole === 'Admin';
  const canCreate = isOwner || isAdmin;

  useEffect(() => {
    if (currentWorkspace?.id) {
      loadProjects();
    } else {
      setProjects([]);
      setLoading(false);
    }
  }, [currentWorkspace?.id, filterArchived]);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectApi.getProjects(currentWorkspace.id, filterArchived);
      setProjects(data || []);
      if (data && data.length > 0 && !activeProjectId) {
        setActiveProjectId(data[0].id);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  const handleArchive = async (project) => {
    try {
      await projectApi.archiveProject(project.id);
      loadProjects();
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to archive project.');
    }
  };

  const handleRestore = async (project) => {
    try {
      await projectApi.restoreProject(project.id);
      loadProjects();
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to restore project.');
    }
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Are you sure you want to permanently delete project "${project.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      await projectApi.deleteProject(project.id);
      loadProjects();
    } catch (err) {
      alert(err.response?.data?.error?.message || err.message || 'Failed to delete project.');
    }
  };

  const filteredProjects = projects.filter((p) => {
    const q = searchQuery.toLowerCase();
    return p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q));
  });

  return (
    <div
      style={{
        padding: '24px 36px 60px',
        maxWidth: '1380px',
        margin: '0 auto',
        width: '100%',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* 1. Breadcrumbs Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
            title="Back to Dashboard"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '6px 8px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#475467',
              fontSize: '16px',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            ←
          </button>

          <span style={{ color: '#d0d5dd', fontSize: '14px' }}>|</span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, color: '#475467' }}>
            <span
              style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
              onClick={() => navigate('/workspace-settings')}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <line x1="9" y1="22" x2="9" y2="2" />
              </svg>
              {currentWorkspace?.name || 'Workspace'}
            </span>

            <span style={{ color: '#98a2b3', fontSize: '12px' }}>›</span>

            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#101828', fontWeight: 600 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              Projects
            </span>
          </div>
        </div>

        {/* Right side Manage & Share */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => navigate('/workspace-settings')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '13px',
              fontWeight: 500,
              color: '#475467',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            Manage
          </button>

          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href);
                alert('Project link copied to clipboard!');
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              backgroundColor: 'transparent',
              border: 'none',
              fontSize: '13px',
              fontWeight: 500,
              color: '#475467',
              cursor: 'pointer',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#eaedf2')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
              <polyline points="16 6 12 2 8 6" />
              <line x1="12" y1="2" x2="12" y2="15" />
            </svg>
            Share
          </button>
        </div>
      </div>

      {/* 2. Main Title Row + New Project Pill Button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h1
            style={{
              fontSize: '32px',
              fontWeight: 800,
              margin: 0,
              color: '#101828',
              letterSpacing: '-0.03em',
            }}
          >
            Projects
          </h1>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              padding: '3px 10px',
              borderRadius: '9999px',
              backgroundColor: '#f2f4f7',
              color: '#475467',
              border: '1px solid #eaedf2',
            }}
          >
            {projects.length} {filterArchived ? 'Archived' : 'Active'}
          </span>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            style={{
              backgroundColor: '#0f1115',
              color: '#ffffff',
              padding: '10px 22px',
              borderRadius: '9999px',
              border: 'none',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 14px rgba(15, 17, 21, 0.25)',
              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 6px 18px rgba(15, 17, 21, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 14px rgba(15, 17, 21, 0.25)';
            }}
          >
            <span>+</span>
            <span>New Project</span>
          </button>
        )}
      </div>

      {/* 3. Control Bar: Active/Archived Tabs + Search */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '32px',
          flexWrap: 'wrap',
        }}
      >
        {/* Active vs Archived Tab Pills */}
        <div
          style={{
            display: 'flex',
            backgroundColor: '#f2f4f7',
            padding: '4px',
            borderRadius: '9999px',
            border: '1px solid #eaedf2',
          }}
        >
          <button
            type="button"
            onClick={() => setFilterArchived(false)}
            style={{
              padding: '6px 18px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: !filterArchived ? '#ffffff' : 'transparent',
              color: !filterArchived ? '#101828' : '#667085',
              fontWeight: !filterArchived ? 600 : 500,
              fontSize: '13px',
              cursor: 'pointer',
              boxShadow: !filterArchived ? '0 1px 3px rgba(16, 24, 40, 0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Active Projects
          </button>
          <button
            type="button"
            onClick={() => setFilterArchived(true)}
            style={{
              padding: '6px 18px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: filterArchived ? '#ffffff' : 'transparent',
              color: filterArchived ? '#101828' : '#667085',
              fontWeight: filterArchived ? 600 : 500,
              fontSize: '13px',
              cursor: 'pointer',
              boxShadow: filterArchived ? '0 1px 3px rgba(16, 24, 40, 0.08)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            Archived Projects
          </button>
        </div>

        {/* Rounded Pill Search Input */}
        <div style={{ position: 'relative', width: '280px' }}>
          <input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 16px 9px 38px',
              borderRadius: '9999px',
              border: '1px solid #eaedf2',
              backgroundColor: '#ffffff',
              fontSize: '13px',
              color: '#101828',
              outline: 'none',
              boxShadow: '0 1px 3px rgba(16, 24, 40, 0.04)',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#3b82f6';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59, 130, 246, 0.12)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#eaedf2';
              e.currentTarget.style.boxShadow = '0 1px 3px rgba(16, 24, 40, 0.04)';
            }}
          />
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#98a2b3"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '14px',
            color: '#ef4444',
            marginBottom: '24px',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* Loading & Empty States */}
      {loading ? (
        <div style={{ padding: '60px', textAlign: 'center', color: '#667085' }}>
          <div style={{ fontSize: '28px', marginBottom: '8px' }}>📁</div>
          Loading projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div
          style={{
            padding: '60px 24px',
            textAlign: 'center',
            backgroundColor: '#ffffff',
            border: '1px dashed #eaedf2',
            borderRadius: '24px',
            boxShadow: '0 4px 12px rgba(16, 24, 40, 0.02)',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>📁</div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px 0', color: '#101828' }}>
            {filterArchived ? 'No archived projects' : 'No projects found'}
          </h3>
          <p style={{ color: '#667085', fontSize: '14px', margin: '0 0 20px 0', maxWidth: '440px', marginInline: 'auto' }}>
            {filterArchived
              ? 'There are currently no archived projects in this workspace.'
              : searchQuery
                ? 'No projects match your search query.'
                : 'Get started by creating your first project in this workspace.'}
          </p>
          {canCreate && !filterArchived && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              style={{
                padding: '10px 22px',
                borderRadius: '9999px',
                backgroundColor: '#0f1115',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '14px',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(15, 17, 21, 0.2)',
              }}
            >
              + Create Project
            </button>
          )}
        </div>
      ) : (
        /* Real Projects rendered in 3D Folder Pocket Cards */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '28px',
          }}
        >
          {filteredProjects.map((project, index) => {
            const isActive = activeProjectId === project.id;

            return (
              <ProjectCard
                key={project.id}
                project={project}
                isActive={isActive}
                onSelect={(p) => setActiveProjectId(p.id)}
                onEdit={(p) => setEditingProject(p)}
                onArchive={handleArchive}
                onRestore={handleRestore}
                onDelete={handleDelete}
                onManageMembers={(p) => setMembersProject(p)}
              />
            );
          })}
        </div>
      )}

      {/* Modals for Create, Edit, Members */}
      <CreateProjectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onProjectCreated={() => {
          setIsCreateOpen(false);
          loadProjects();
        }}
      />

      <EditProjectModal
        isOpen={Boolean(editingProject)}
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onProjectUpdated={() => {
          setEditingProject(null);
          loadProjects();
        }}
      />

      <ProjectMembersModal
        isOpen={Boolean(membersProject)}
        project={membersProject}
        onClose={() => setMembersProject(null)}
      />
    </div>
  );
}
