-- Migration 006: Projects Visibility, Project Members, and Default Workflow Statuses

-- 1. Add is_open_to_workspace column to projects
ALTER TABLE projects
  ADD COLUMN is_open_to_workspace BOOLEAN NOT NULL DEFAULT FALSE AFTER icon;

-- 2. Create project_members table for private project assignments
CREATE TABLE IF NOT EXISTS project_members (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_members_project
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_project_members_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uq_project_member (project_id, user_id),
  INDEX idx_project_members_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Add workspace_id and is_default columns to project_statuses
ALTER TABLE project_statuses ADD COLUMN workspace_id BIGINT UNSIGNED NOT NULL AFTER id;
ALTER TABLE project_statuses ADD COLUMN is_default BOOLEAN NOT NULL DEFAULT FALSE AFTER is_completed_status;
ALTER TABLE project_statuses ADD INDEX idx_project_statuses_workspace (workspace_id);
ALTER TABLE project_statuses ADD CONSTRAINT fk_project_statuses_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
