import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../workspaces/context/WorkspaceContext';
import { usePinned } from '../../../hooks/usePinned';
import FolderPocketCard from '../../../components/ui/FolderPocketCard';

export default function ProjectCard({
  project,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
  onManageMembers,
  isActive = false,
  onSelect,
}) {
  const navigate = useNavigate();
  const { currentRole } = useWorkspace();
  const { isProjectPinned, togglePinProject } = usePinned();

  const isOwner = currentRole === 'Owner';
  const isAdmin = currentRole === 'Admin';
  const canManage = isOwner || isAdmin;
  const isPinned = isProjectPinned(project.id);

  // Build full action menu items including Pin / Unpin
  const menuItems = [
    {
      label: 'Open Project',
      icon: '📂',
      onClick: () => navigate(`/projects/${project.id}`),
    },
    {
      label: isPinned ? 'Unpin from Navbar' : 'Pin to Navbar',
      icon: isPinned ? '★' : '☆',
      color: '#f59e0b',
      onClick: () => togglePinProject(project),
    },
    canManage && onEdit && {
      label: 'Edit Details',
      icon: '⚙️',
      onClick: () => onEdit(project),
    },
    canManage && !project.is_open_to_workspace && onManageMembers && {
      label: 'Project Members',
      icon: '👥',
      onClick: () => onManageMembers(project),
    },
    canManage && !project.is_archived && onArchive && {
      label: 'Archive Project',
      icon: '📦',
      color: '#667085',
      onClick: () => onArchive(project),
    },
    canManage && project.is_archived && onRestore && {
      label: 'Restore Project',
      icon: '♻️',
      color: '#10b981',
      onClick: () => onRestore(project),
    },
    canManage && project.is_archived && isOwner && onDelete && {
      label: 'Delete Project',
      icon: '🗑️',
      danger: true,
      onClick: () => onDelete(project),
    },
  ].filter(Boolean);

  return (
    <FolderPocketCard
      title={project.name}
      description={project.description}
      taskCount={project.task_count}
      completedCount={project.completed_task_count}
      tag={project.is_archived ? 'Archived' : project.is_open_to_workspace ? 'Open' : 'Private'}
      tagColor={
        project.is_archived
          ? 'rgba(100, 116, 139, 0.15)'
          : project.is_open_to_workspace
            ? 'rgba(59, 130, 246, 0.1)'
            : 'rgba(245, 158, 11, 0.1)'
      }
      icon={project.icon || '📁'}
      creatorName={project.creator_name}
      memberCount={project.assigned_member_count}
      isArchived={project.is_archived}
      isActive={isActive}
      onClick={() => {
        if (onSelect) {
          onSelect(project);
        } else {
          navigate(`/projects/${project.id}`);
        }
      }}
      menuItems={menuItems}
    />
  );
}
