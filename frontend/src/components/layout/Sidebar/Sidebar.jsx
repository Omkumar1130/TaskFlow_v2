import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../../features/workspaces/context/WorkspaceContext';
import { useAuth } from '../../../features/auth/context/AuthContext';
import { projectApi } from '../../../features/projects/project.api';
import { usePinned } from '../../../hooks/usePinned';
import axiosClient from '../../../api/axiosClient';
import { API_ENDPOINTS } from '../../../api/endpoints';
import UserAvatar from '../../common/UserAvatar';

export default function Sidebar() {
  const { workspaces, currentWorkspace, setCurrentWorkspace, setIsCreateModalOpen } = useWorkspace();
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [projectsExpanded, setProjectsExpanded] = useState(true);
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [isPinPickerOpen, setIsPinPickerOpen] = useState(false);
  const [isWsPinPickerOpen, setIsWsPinPickerOpen] = useState(false);

  // Inline Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ people: [], projects: [], tasks: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);

  const workspaceMenuRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  const {
    pinnedProjects,
    pinnedWorkspaces,
    isProjectPinned,
    isWorkspacePinned,
    togglePinProject,
    togglePinWorkspace,
  } = usePinned();

  // Close workspace dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (workspaceMenuRef.current && !workspaceMenuRef.current.contains(e.target)) {
        setWorkspaceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const handleClickOutsideSearch = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutsideSearch);
    return () => document.removeEventListener('mousedown', handleClickOutsideSearch);
  }, []);

  // Shortcut Ctrl+K / Cmd+K to focus inline search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isCollapsed) setIsCollapsed(false);
        searchInputRef.current?.focus();
        setIsSearchDropdownOpen(true);
      } else if (e.key === 'Escape') {
        setIsSearchDropdownOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCollapsed]);

  // Debounced search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults({ people: [], projects: [], tasks: [] });
      setSearchLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);
        const res = await axiosClient.get(API_ENDPOINTS.SEARCH(searchQuery.trim()));
        setSearchResults(res.data || { people: [], projects: [], tasks: [] });
      } catch (err) {
        console.error('Sidebar search error:', err);
      } finally {
        setSearchLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery, currentWorkspace?.id]);

  // Fetch real workspace projects
  useEffect(() => {
    if (currentWorkspace?.id) {
      projectApi
        .getProjects(currentWorkspace.id, false)
        .then((data) => {
          setProjects(data || []);
        })
        .catch(() => {
          setProjects([]);
        });
    } else {
      setProjects([]);
    }
  }, [currentWorkspace?.id]);

  const sidebarWidth = isCollapsed ? '76px' : '260px';

  return (
    <>
      <aside
        style={{
          width: sidebarWidth,
          backgroundColor: '#ffffff',
          borderRight: '1px solid #eaedf2',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'sticky',
          top: 0,
          flexShrink: 0,
          zIndex: 20,
          transition: 'width 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          fontFamily: 'var(--font-sans)',
          userSelect: 'none',
        }}
      >
        {/* 1. Header: Workspace Switcher In Navbar + Collapse Toggle */}
        <div
          ref={workspaceMenuRef}
          style={{
            position: 'relative',
            padding: isCollapsed ? '16px 8px' : '16px 14px',
            borderBottom: '1px solid #eaedf2',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'space-between',
            }}
          >
            {/* Workspace Trigger */}
            <div
              onClick={() => {
                if (isCollapsed) {
                  setIsCollapsed(false);
                  setWorkspaceMenuOpen(true);
                } else {
                  setWorkspaceMenuOpen(!workspaceMenuOpen);
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                minWidth: 0,
                flex: 1,
                padding: '4px 6px',
                borderRadius: '10px',
                transition: 'background 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f4f6fa')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              {/* Floral / Knot Logo from Screenshot */}
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: '#0f1115',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 2px 6px rgba(15, 17, 21, 0.2)',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <circle cx="7.5" cy="7.5" r="3.5" fill="#ffffff" />
                  <circle cx="16.5" cy="7.5" r="3.5" fill="#ffffff" />
                  <circle cx="7.5" cy="16.5" r="3.5" fill="#ffffff" />
                  <circle cx="16.5" cy="16.5" r="3.5" fill="#ffffff" />
                </svg>
              </div>

              {!isCollapsed && (
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#101828',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {currentWorkspace?.name || 'Taskify PM'}
                    </span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#667085" strokeWidth="2.5">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                  <div style={{ fontSize: '11px', color: '#667085', fontWeight: 500, marginTop: '-1px' }}>
                    Project Workspace
                  </div>
                </div>
              )}
            </div>

            {/* Collapse / Expand Toggle Button */}
            {!isCollapsed && (
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                title="Collapse sidebar"
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                  color: '#98a2b3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f2f4f7')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                </svg>
              </button>
            )}
          </div>

          {/* Workspace Dropdown Menu inside Navbar */}
          {workspaceMenuOpen && !isCollapsed && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: '12px',
                right: '12px',
                backgroundColor: '#ffffff',
                border: '1px solid #eaedf2',
                borderRadius: '16px',
                boxShadow: '0 12px 28px -4px rgba(16, 24, 40, 0.16)',
                zIndex: 50,
                padding: '8px',
              }}
            >
              <div style={{ padding: '6px 10px', fontSize: '11px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Your Workspaces
              </div>

              <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {workspaces.map((ws) => {
                  const isCurrent = currentWorkspace?.id === ws.id;
                  const isPinned = isWorkspacePinned(ws.id);

                  return (
                    <div
                      key={ws.id}
                      onClick={() => {
                        setCurrentWorkspace(ws);
                        setWorkspaceMenuOpen(false);
                      }}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '10px',
                        backgroundColor: isCurrent ? '#f4f6fa' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!isCurrent) e.currentTarget.style.backgroundColor = '#f8f9fa';
                      }}
                      onMouseLeave={(e) => {
                        if (!isCurrent) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '6px',
                            backgroundColor: '#0f1115',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          {(ws.name || 'W')[0].toUpperCase()}
                        </div>
                        <span
                          style={{
                            fontSize: '13px',
                            fontWeight: isCurrent ? 700 : 500,
                            color: isCurrent ? '#101828' : '#344054',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {ws.name}
                        </span>
                      </div>

                      {/* Pin Workspace Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinWorkspace(ws);
                        }}
                        title={isPinned ? 'Unpin workspace' : 'Pin workspace to navbar'}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '2px 4px',
                          color: isPinned ? '#f59e0b' : '#d0d5dd',
                          fontSize: '14px',
                        }}
                      >
                        {isPinned ? '★' : '☆'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div style={{ height: '1px', backgroundColor: '#eaedf2', margin: '6px 0' }} />

              <button
                type="button"
                onClick={() => {
                  setWorkspaceMenuOpen(false);
                  setIsCreateModalOpen(true);
                }}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#3b82f6',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f4ff')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <span>+</span>
                <span>Create New Workspace</span>
              </button>
            </div>
          )}
        </div>

        {/* 2. Embedded Inline Search Input & Dropdown */}
        {!isCollapsed && (
          <div ref={searchContainerRef} style={{ padding: '12px 14px 4px', position: 'relative' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '10px',
                backgroundColor: isSearchDropdownOpen ? '#ffffff' : '#f8f9fa',
                border: isSearchDropdownOpen ? '1px solid #3b82f6' : '1px solid #eaedf2',
                boxShadow: isSearchDropdownOpen ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isSearchDropdownOpen ? '#3b82f6' : '#98a2b3'} strokeWidth="2.5">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>

              <input
                id="sidebar-search-input"
                ref={searchInputRef}
                type="text"
                placeholder="Search people, projects, tasks..."
                value={searchQuery}
                onFocus={() => setIsSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchDropdownOpen(true);
                }}
                style={{
                  border: 'none',
                  background: 'none',
                  outline: 'none',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#101828',
                  width: '100%',
                  padding: 0,
                }}
              />

              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults({ people: [], projects: [], tasks: [] });
                    searchInputRef.current?.focus();
                  }}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: '#98a2b3',
                    cursor: 'pointer',
                    padding: '0 2px',
                    fontSize: '13px',
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              ) : (
                <kbd
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: '2px 5px',
                    borderRadius: '4px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #eaedf2',
                    color: '#98a2b3',
                    flexShrink: 0,
                  }}
                >
                  ⌘K
                </kbd>
              )}
            </div>

            {/* Inline Results Dropdown */}
            {isSearchDropdownOpen && searchQuery.trim() && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: '14px',
                  right: '14px',
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #eaedf2',
                  boxShadow: '0 8px 24px rgba(16, 24, 40, 0.12), 0 2px 6px rgba(16, 24, 40, 0.04)',
                  padding: '10px',
                  maxHeight: '380px',
                  overflowY: 'auto',
                  zIndex: 50,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                {searchLoading ? (
                  <div style={{ padding: '14px 10px', textAlign: 'center', fontSize: '12px', color: '#667085' }}>
                    Searching {currentWorkspace?.name || 'workspace'}...
                  </div>
                ) : !searchResults.people?.length && !searchResults.projects?.length && !searchResults.tasks?.length ? (
                  <div style={{ padding: '16px 10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#101828' }}>No results found</div>
                    <div style={{ fontSize: '11px', color: '#98a2b3', marginTop: '2px' }}>
                      No people, projects, or tasks match "{searchQuery}"
                    </div>
                  </div>
                ) : (
                  <>
                    {/* People Category */}
                    {searchResults.people && searchResults.people.length > 0 && (
                      <div>
                        <div style={{ padding: '4px 6px', fontSize: '10px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          People in Workspace ({searchResults.people.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {searchResults.people.map((person) => (
                            <div
                              key={person.id}
                              onClick={() => {
                                navigate('/team');
                                setIsSearchDropdownOpen(false);
                                setSearchQuery('');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '6px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'background 0.15s ease',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f4f6fa')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                            >
                              <UserAvatar
                                name={person.full_name}
                                email={person.email}
                                avatarUrl={person.avatar_url}
                                size={26}
                                borderRadius="6px"
                              />
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: '12px', fontWeight: 600, color: '#101828', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {person.full_name}
                                </div>
                                {person.email && (
                                  <div style={{ fontSize: '10px', color: '#667085', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {person.email}
                                  </div>
                                )}
                              </div>
                              <span
                                style={{
                                  fontSize: '9px',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  backgroundColor: person.role === 'Owner' ? '#fef3c7' : person.role === 'Admin' ? '#e0e7ff' : '#f1f5f9',
                                  color: person.role === 'Owner' ? '#b45309' : person.role === 'Admin' ? '#4338ca' : '#475569',
                                  flexShrink: 0,
                                }}
                              >
                                {person.role}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Projects Category */}
                    {searchResults.projects && searchResults.projects.length > 0 && (
                      <div>
                        <div style={{ padding: '4px 6px', fontSize: '10px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Projects ({searchResults.projects.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {searchResults.projects.map((proj) => (
                            <div
                              key={proj.id}
                              onClick={() => {
                                navigate(`/projects/${proj.id}`);
                                setIsSearchDropdownOpen(false);
                                setSearchQuery('');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '6px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'background 0.15s ease',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f4f6fa')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                            >
                              <div
                                style={{
                                  width: '20px',
                                  height: '20px',
                                  borderRadius: '5px',
                                  backgroundColor: proj.color || '#3b82f6',
                                  color: '#ffffff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  flexShrink: 0,
                                }}
                              >
                                {(proj.name || 'P')[0].toUpperCase()}
                              </div>
                              <span style={{ fontSize: '12px', fontWeight: 500, color: '#101828', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                                {proj.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tasks Category */}
                    {searchResults.tasks && searchResults.tasks.length > 0 && (
                      <div>
                        <div style={{ padding: '4px 6px', fontSize: '10px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          Tasks ({searchResults.tasks.length})
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {searchResults.tasks.map((task) => (
                            <div
                              key={task.id}
                              onClick={() => {
                                navigate(`/projects/${task.project_id}`);
                                setIsSearchDropdownOpen(false);
                                setSearchQuery('');
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '6px 8px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                transition: 'background 0.15s ease',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f4f6fa')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                            >
                              <div
                                style={{
                                  width: '6px',
                                  height: '6px',
                                  borderRadius: '50%',
                                  backgroundColor: task.status_color || '#3b82f6',
                                  flexShrink: 0,
                                }}
                              />
                              <span style={{ fontSize: '12px', fontWeight: 500, color: '#101828', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                                {task.title}
                              </span>
                              {task.project_name && (
                                <span style={{ fontSize: '10px', color: '#98a2b3', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75px' }}>
                                  {task.project_name}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. Scrollable Navigation Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: isCollapsed ? '12px 8px' : '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Main Menu Section */}
          <div>
            {!isCollapsed && (
              <div style={{ padding: '4px 8px 8px', fontSize: '11px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Main Menu
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {/* Dashboard */}
              <NavLink
                to="/"
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#101828' : '#475467',
                  backgroundColor: isActive ? '#ffffff' : 'transparent',
                  boxShadow: isActive ? '0 1px 3px rgba(16, 24, 40, 0.08), 0 1px 2px rgba(16, 24, 40, 0.04)' : 'none',
                  border: isActive ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
                  textDecoration: 'none',
                })}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                </svg>
                {!isCollapsed && <span>Dashboard</span>}
              </NavLink>

              {/* My Tasks */}
              <NavLink
                to="/my-tasks"
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#101828' : '#475467',
                  backgroundColor: isActive ? '#ffffff' : 'transparent',
                  boxShadow: isActive ? '0 1px 3px rgba(16, 24, 40, 0.08)' : 'none',
                  border: isActive ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
                  textDecoration: 'none',
                })}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                  {!isCollapsed && <span>My Tasks</span>}
                </div>
                {!isCollapsed && <span style={{ color: '#98a2b3', fontSize: '11px' }}>›</span>}
              </NavLink>

              {/* Projects with Expandable Tree */}
              <div>
                <div
                  onClick={() => {
                    if (isCollapsed) setIsCollapsed(false);
                    setProjectsExpanded(!projectsExpanded);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: location.pathname.startsWith('/projects') ? 600 : 500,
                    color: location.pathname.startsWith('/projects') ? '#101828' : '#475467',
                    backgroundColor: location.pathname === '/projects' && !projectsExpanded ? '#ffffff' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('/projects');
                    }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                    {!isCollapsed && <span>Projects</span>}
                  </div>
                  {!isCollapsed && (
                    <span style={{ color: '#98a2b3', fontSize: '11px', transform: projectsExpanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s ease' }}>
                      ›
                    </span>
                  )}
                </div>

                {/* Sub-tree of workspace projects */}
                {!isCollapsed && projectsExpanded && projects.length > 0 && (
                  <div
                    style={{
                      marginLeft: '18px',
                      paddingLeft: '12px',
                      borderLeft: '1.5px solid #eaedf2',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                      marginTop: '3px',
                    }}
                  >
                    {projects.slice(0, 5).map((p) => {
                      const isProjActive = location.pathname === `/projects/${p.id}`;
                      const isPinned = isProjectPinned(p.id);

                      return (
                        <div
                          key={p.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            backgroundColor: isProjActive ? '#ffffff' : 'transparent',
                            boxShadow: isProjActive ? '0 1px 3px rgba(16, 24, 40, 0.08)' : 'none',
                            border: isProjActive ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
                          }}
                        >
                          <NavLink
                            to={`/projects/${p.id}`}
                            style={{
                              fontSize: '12px',
                              fontWeight: isProjActive ? 600 : 500,
                              color: isProjActive ? '#101828' : '#475467',
                              textDecoration: 'none',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flex: 1,
                            }}
                          >
                            {p.name}
                          </NavLink>

                          {/* Quick Pin Button */}
                          <button
                            type="button"
                            onClick={() => togglePinProject(p)}
                            title={isPinned ? 'Unpin project' : 'Pin project to sidebar'}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '2px 4px',
                              color: isPinned ? '#f59e0b' : '#d0d5dd',
                              fontSize: '12px',
                            }}
                          >
                            {isPinned ? '★' : '☆'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Team & People */}
              <NavLink
                to="/team"
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#101828' : '#475467',
                  backgroundColor: isActive ? '#ffffff' : 'transparent',
                  boxShadow: isActive ? '0 1px 3px rgba(16, 24, 40, 0.08)' : 'none',
                  border: isActive ? '1px solid rgba(0,0,0,0.06)' : '1px solid transparent',
                  textDecoration: 'none',
                })}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                {!isCollapsed && <span>Team</span>}
              </NavLink>
            </div>
          </div>

          {/* 4. Pinned Workspaces Section (Placed BEFORE Pinned Projects) */}
          {!isCollapsed && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 8px 8px',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Pinned Workspace
                </span>

                {/* Add / Pin Workspace Button */}
                <button
                  type="button"
                  onClick={() => setIsWsPinPickerOpen(!isWsPinPickerOpen)}
                  title="Pin a workspace to sidebar"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#667085',
                    fontSize: '16px',
                    padding: '0 4px',
                    lineHeight: 1,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#101828')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#667085')}
                >
                  +
                </button>
              </div>

              {/* Pin Workspace Quick Picker Popup */}
              {isWsPinPickerOpen && (
                <div
                  style={{
                    marginBottom: '8px',
                    padding: '8px',
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #eaedf2',
                    borderRadius: '12px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#667085', marginBottom: '6px' }}>
                    Select workspace to pin:
                  </div>
                  {workspaces.length === 0 ? (
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>No workspaces available</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      {workspaces.map((ws) => {
                        const pinned = isWorkspacePinned(ws.id);
                        return (
                          <div
                            key={ws.id}
                            onClick={() => {
                              togglePinWorkspace(ws);
                              setIsWsPinPickerOpen(false);
                            }}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 500,
                              cursor: 'pointer',
                              backgroundColor: pinned ? '#e0f2fe' : '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>{ws.name}</span>
                            <span>{pinned ? '★' : '☆'}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Pinned Workspaces List */}
              {pinnedWorkspaces.length === 0 ? (
                <div style={{ padding: '6px 10px', fontSize: '12px', color: '#98a2b3', fontStyle: 'italic' }}>
                  No pinned workspaces
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  {pinnedWorkspaces.map((ws) => {
                    const isCurrent = currentWorkspace?.id === ws.id;

                    return (
                      <div
                        key={ws.id}
                        onClick={() => {
                          const target = workspaces.find((w) => String(w.id) === String(ws.id)) || ws;
                          setCurrentWorkspace(target);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          borderRadius: '10px',
                          backgroundColor: isCurrent ? '#f4f6fa' : 'transparent',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isCurrent) e.currentTarget.style.backgroundColor = '#f8f9fa';
                        }}
                        onMouseLeave={(e) => {
                          if (!isCurrent) e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              width: '22px',
                              height: '22px',
                              borderRadius: '6px',
                              backgroundColor: '#0f1115',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {ws.initial || (ws.name || 'W')[0].toUpperCase()}
                          </div>
                          <span
                            style={{
                              fontSize: '13px',
                              fontWeight: isCurrent ? 700 : 500,
                              color: isCurrent ? '#101828' : '#344054',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {ws.name}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinWorkspace(ws);
                          }}
                          title="Unpin workspace"
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#f59e0b',
                            fontSize: '13px',
                            padding: '2px 4px',
                          }}
                        >
                          ★
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. Pinned Projects Section (Directly Go Inside from Navbar) */}
          {!isCollapsed && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 8px 8px',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#98a2b3', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Pinned Project
                </span>

                {/* Add / Pin Project Button */}
                <button
                  type="button"
                  onClick={() => setIsPinPickerOpen(!isPinPickerOpen)}
                  title="Pin a project to sidebar"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#667085',
                    fontSize: '16px',
                    padding: '0 4px',
                    lineHeight: 1,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#101828')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#667085')}
                >
                  +
                </button>
              </div>

              {/* Pin Project Quick Picker Popup */}
              {isPinPickerOpen && (
                <div
                  style={{
                    marginBottom: '8px',
                    padding: '8px',
                    backgroundColor: '#f8f9fa',
                    border: '1px solid #eaedf2',
                    borderRadius: '12px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#667085', marginBottom: '6px' }}>
                    Select project to pin:
                  </div>
                  {projects.length === 0 ? (
                    <div style={{ fontSize: '11px', color: '#98a2b3' }}>No projects available yet</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                      {projects.map((p) => {
                        const pinned = isProjectPinned(p.id);
                        return (
                          <div
                            key={p.id}
                            onClick={() => {
                              togglePinProject(p);
                              setIsPinPickerOpen(false);
                            }}
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 500,
                              cursor: 'pointer',
                              backgroundColor: pinned ? '#e0f2fe' : '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <span>{p.name}</span>
                            <span>{pinned ? '★' : '☆'}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Pinned Projects List */}
              {pinnedProjects.length === 0 ? (
                <div style={{ padding: '6px 10px', fontSize: '12px', color: '#98a2b3', fontStyle: 'italic' }}>
                  No pinned projects
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  {pinnedProjects.map((p) => {
                    const isCurrent = location.pathname === `/projects/${p.id}`;

                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          navigate(`/projects/${p.id}`);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          borderRadius: '10px',
                          backgroundColor: isCurrent ? '#f4f6fa' : 'transparent',
                          cursor: 'pointer',
                          transition: 'background 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isCurrent) e.currentTarget.style.backgroundColor = '#f8f9fa';
                        }}
                        onMouseLeave={(e) => {
                          if (!isCurrent) e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              width: '22px',
                              height: '22px',
                              borderRadius: '6px',
                              backgroundColor: `${p.color || '#8b5cf6'}20`,
                              color: p.color || '#8b5cf6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '11px',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {p.initial || (p.name || 'P')[0].toUpperCase()}
                          </div>

                          <span
                            style={{
                              fontSize: '13px',
                              fontWeight: isCurrent ? 700 : 500,
                              color: isCurrent ? '#101828' : '#344054',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {p.name}
                          </span>
                        </div>

                        {/* Pin Star Icon */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinProject(p);
                          }}
                          title="Unpin project"
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#f59e0b',
                            fontSize: '13px',
                            padding: '2px 4px',
                          }}
                        >
                          ★
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 7. Bottom User Profile Capsule (From Screenshot) */}
        <div
          style={{
            padding: isCollapsed ? '12px 8px' : '12px 14px',
            borderTop: '1px solid #eaedf2',
          }}
        >
          <div
            onClick={() => navigate('/settings')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isCollapsed ? 'center' : 'space-between',
              padding: '6px 8px',
              borderRadius: '10px',
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f4f6fa')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
              {/* Profile Avatar / Logo */}
              <UserAvatar
                user={user}
                size={32}
                borderRadius="8px"
              />

              {!isCollapsed && (
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#101828',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user?.full_name || 'Cansaas Agency'}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#667085',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user?.email || 'cansaas.io@gmail.com'}
                  </div>
                </div>
              )}
            </div>

            {!isCollapsed && (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#98a2b3" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
