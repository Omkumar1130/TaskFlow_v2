-- Migration 005: Workspaces RBAC, Generated Role Weights, Invites, Ownership Transfers, and Audit Logs

-- 1. Modify workspace_members to support Title Case roles and GENERATED ALWAYS role_weight
ALTER TABLE workspace_members
  MODIFY COLUMN role ENUM('Owner', 'Admin', 'Member') NOT NULL DEFAULT 'Member';

-- Check if role_weight column already exists, if not add it
SET @exist := (SELECT COUNT(*) FROM information_schema.columns 
               WHERE table_schema = DATABASE() 
                 AND table_name = 'workspace_members' 
                 AND column_name = 'role_weight');
SET @sqlstmt := IF(@exist = 0, 
  'ALTER TABLE workspace_members ADD COLUMN role_weight INT GENERATED ALWAYS AS (CASE WHEN role = \'Owner\' THEN 100 WHEN role = \'Admin\' THEN 50 WHEN role = \'Member\' THEN 10 ELSE 0 END) VIRTUAL',
  'SELECT "Column role_weight already exists"'
);
PREPARE stmt FROM @sqlstmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Allow invite_code to be NULL if previously required, or keep indexed
ALTER TABLE workspaces MODIFY COLUMN invite_code VARCHAR(64) NULL;

-- 3. Create invites table
CREATE TABLE IF NOT EXISTS invites (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workspace_id BIGINT UNSIGNED NOT NULL,
  invited_by BIGINT UNSIGNED NOT NULL,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  role ENUM('Member', 'Admin') NOT NULL DEFAULT 'Member',
  email VARCHAR(255) NULL,
  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP NULL,
  revoked_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_invites_workspace
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_invites_invited_by
    FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_invites_workspace (workspace_id),
  INDEX idx_invites_token (token_hash),
  INDEX idx_invites_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create pending_ownership_transfers table
CREATE TABLE IF NOT EXISTS pending_ownership_transfers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workspace_id BIGINT UNSIGNED NOT NULL,
  from_user_id BIGINT UNSIGNED NOT NULL,
  to_user_id BIGINT UNSIGNED NOT NULL,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP NULL,
  declined_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_transfers_workspace
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_transfers_from_user
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_transfers_to_user
    FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_transfers_workspace (workspace_id),
  INDEX idx_transfers_token (token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create audit_logs table (append-only)
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  workspace_id BIGINT UNSIGNED NOT NULL,
  actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  details JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_logs_workspace
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_audit_logs_actor
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_logs_workspace_created (workspace_id, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
