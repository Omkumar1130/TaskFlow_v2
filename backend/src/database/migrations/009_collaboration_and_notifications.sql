-- Migration 009: Collaboration (Comments soft-delete, Notifications, and Notification Preferences)

-- 1. Enhance comments table for soft-delete and moderation
ALTER TABLE comments ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL AFTER content;
ALTER TABLE comments ADD COLUMN deleted_by_moderator BOOLEAN NOT NULL DEFAULT FALSE AFTER deleted_at;

-- 2. Create in-app notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workspace_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  actor_id BIGINT UNSIGNED NULL,
  type ENUM('MENTION', 'TASK_ASSIGNED', 'STATUS_CHANGED', 'DUE_DATE', 'SYSTEM') NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NULL,
  link VARCHAR(255) NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_workspace
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_actor
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_notifications_user_read (user_id, is_read, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Create notification_preferences table
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id BIGINT UNSIGNED NOT NULL,
  notify_mentions BOOLEAN NOT NULL DEFAULT TRUE,
  notify_assignments BOOLEAN NOT NULL DEFAULT TRUE,
  notify_status_changes BOOLEAN NOT NULL DEFAULT TRUE,
  notify_due_dates BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_notif_pref_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
