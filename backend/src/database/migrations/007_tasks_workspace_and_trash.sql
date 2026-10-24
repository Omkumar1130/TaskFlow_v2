-- Migration 007: Add workspace_id, is_archived, and deleted_at (trash) to tasks table

ALTER TABLE tasks
  ADD COLUMN workspace_id BIGINT UNSIGNED NOT NULL AFTER id,
  ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT FALSE AFTER position,
  ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL AFTER updated_at,
  ADD CONSTRAINT fk_tasks_workspace
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  ADD INDEX idx_tasks_workspace (workspace_id),
  ADD INDEX idx_tasks_archived (is_archived),
  ADD INDEX idx_tasks_deleted (deleted_at);
