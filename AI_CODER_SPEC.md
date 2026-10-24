# TaskFlow — AI Coder Architecture Specification

> This file is the single source of truth for every architectural, security, and permission decision in this codebase.
> Every module built MUST conform to this spec before being considered complete.

---

## 3. Role Architecture & The 4 Access Layers

**No Platform Super Admin in V1:** The highest role is Owner, scoped strictly to their own workspace.

**System-Defined Workspace Roles:** Stored in `workspace_members`.

| Role | Rank Weight | Count | Responsibility |
|---|---|---|---|
| Owner | 100 | Exactly 1 per workspace | Controls workspace existence, ownership transfer, and role changes |
| Admin | 50 | 0, 1, or many | Operational manager (people, projects, workflow columns) |
| Member | 10 | Many | Executes work (tasks, subtasks, comments) |

> **Note:** Rank weights (100, 50, 10) are stored as a MySQL `GENERATED ALWAYS` column so future roles (e.g., Project Lead = 30, Viewer = 5, Guest = 1) can be inserted without renumbering.

**Project Visibility (`projects.is_open_to_workspace`):**
- **Private (FALSE — Default):** Visible ONLY to Owner, Admin, and explicitly assigned Members (in `project_members`). Completely invisible (404) to unassigned Members.
- **Open (TRUE):** Every workspace Member automatically has the same access as an assigned project member.
- Owner and Admin have **implicit access** to ALL projects in their workspace without needing rows in `project_members`.

**Item Relationship (Derived):** `tasks.created_by` and `comments.author_id` govern "own item" rules for Members.

---

## 4. The 6-Layer Enforcement Pipeline & Two Gates

Every API request must pass through these gates in strict order:

### Layer 1 — Authentication (`auth.middleware.js`)
- Verifies JWT Access Token. Attaches `req.user = { id }`.
- **CRITICAL RULE:** Never store or trust workspace roles inside the JWT payload.
- Failure returns `401 Unauthorized`.

### Layer 2 — Gate 1: Workspace Membership (`workspace.middleware.js`)
- Queries `workspace_members` fresh on **EVERY** request using `(workspace_id, req.user.id)`.
- If not a member (or workspace doesn't exist), return `404 Not Found` (never 403, to prevent workspace ID enumeration).
- Attaches `req.workspace = { id, role, weight }`.

### Layer 3 — Gate 2: Project Access (`project.middleware.js`)
- First verifies the project exists AND belongs to `req.workspace.id`. If not, return `404 Not Found`.
- If `req.workspace.role` is `'Owner'` or `'Admin'`, grant access.
- If `'Member'`, check if `project.is_open_to_workspace === true` OR user exists in `project_members`.
- If neither, return `404 Not Found` (private projects must appear not to exist to unassigned members).
- If `project.is_archived === true` and the request attempts any mutation other than restoring the project, return `409 Conflict`.

### Layer 4 — Permission Check (`rbac.middleware.js`)
- Checks `requirePermission('domain:action')` against the role's permission bundle in `policies/permissions.js`.
- **Never hardcode** `if (role === 'Admin')` in routes.
- Failure returns `403 Forbidden`.

### Layer 5 — Policy & Hierarchy Check (`policies/*.policy.js`)
- Checks rank laws (`actor.weight > target.weight`) and item ownership (`task.created_by === req.user.id`).
- Hierarchy or ownership failure returns `403 Forbidden`.
- Business rule failure (e.g., deleting a column that still has tasks) returns `422 Unprocessable Entity`.

### Layer 6 — Repository Isolation (`*.repository.js`)
- Every SQL `SELECT`, `UPDATE`, and `DELETE` query across **all tables** MUST include `WHERE workspace_id = ?`.

---

## 5. Hierarchy Laws & Cascading Offboarding Rules

### The 7 Hierarchy Laws

1. **Only Act Downward:** A user can modify or remove only members whose `role_weight` is strictly less than their own (`actor.weight > target.weight`). An Admin (50) cannot remove another Admin (50) or the Owner (100).

2. **Only Grant Downward:** A user can grant only roles strictly below their own. Only Owner can invite or promote someone to Admin.

3. **No Self-Role Modification:** No user (including Owner) can change their own role directly (`actor.id !== target.id`).

4. **Last Owner Lock:** A workspace must always have exactly one Owner (never 0, never 2). The Owner cannot leave the workspace or delete their account without first transferring ownership or deleting the workspace.

5. **Two-Step Atomic Ownership Transfer:**
   - Step 1: Owner re-authenticates with their password and creates a `pending_ownership_transfers` record for an existing workspace member.
   - Step 2: When the target member accepts, a single SQL transaction (`BEGIN...COMMIT`) demotes the old Owner to Admin and promotes the target to Owner simultaneously. If declined or expired, nothing changes.

6. **Invite Link Ceiling:** Shareable invite links can ONLY ever grant the `Member` role, never Admin.

7. **Invite Token Security:** Invite tokens must be hashed (SHA-256) in the database, expire after 7 days, and can be revoked. Email invites can only be accepted by the matching email account. Accepting an invite **never** overwrites an existing member's role.

---

### Cascading Effects When Removed or Demoted (Execute in SQL Transaction)

**Member Removed from Workspace:**
- Delete from `workspace_members` and `project_members`.
- Set `tasks.assignee_id = NULL` for all tasks assigned to them in that workspace.
- Keep their comments intact, but display author as "Removed user" when `author_id` is no longer in `workspace_members`.
- Clear their notifications for that workspace.

**Member Removed from One Project:**
- Delete from `project_members`.
- Set `tasks.assignee_id = NULL` for tasks in that project.

**Admin Demoted to Member:**
- Update role to `'Member'`.
- Immediately unassign (`assignee_id = NULL`) any tasks assigned to them inside private projects where they do not have an explicit row in `project_members`.

**User Deletes Account:**
- Blocked (`409 Conflict`) if they are the Owner of any workspace.
- Otherwise, remove from all workspaces, unassign tasks, and set `comments.author_id = NULL` (anonymized as "Removed user").

---

## 6. Complete RBAC Permission Matrix

**Legend:**
- ✅ = Allowed
- ❌ = Forbidden (403 if visible, 404 if hidden private project)
- ⚙️ = Conditional (Enforced in Layer 5 Policy)

| Category | Action | Permission Key | Owner (100) | Admin (50) | Project Member (10) | Unassigned Member (10) |
|---|---|---|:---:|:---:|:---:|:---:|
| **Workspace** | View workspace basic info & member directory | `workspace:view` | ✅ | ✅ | ✅ | ✅ |
| **Workspace** | View member email addresses in directory | `member:view_emails` | ✅ | ✅ | ❌ | ❌ |
| **Workspace** | Rename workspace / change settings | `workspace:edit` | ✅ | ✅ | ❌ | ❌ |
| **Workspace** | Delete workspace (requires password + name confirmation) | `workspace:delete` | ✅ | ❌ | ❌ | ❌ |
| **Workspace** | Initiate ownership transfer | `workspace:transfer` | ✅ | ❌ | ❌ | ❌ |
| **Workspace** | Export full workspace data (CSV/JSON) | `workspace:export` | ✅ | ✅ | ❌ | ❌ |
| **Workspace** | View security audit log | `audit:view` | ✅ | ✅ | ❌ | ❌ |
| **Workspace** | Leave workspace | `workspace:leave` | ❌ (Must transfer first) | ✅ | ✅ | ✅ |
| **People** | Invite user as Member (email or shareable link) | `member:invite` | ✅ | ✅ | ❌ | ❌ |
| **People** | Invite user as Admin (email only) | `member:invite_admin` | ✅ | ❌ | ❌ | ❌ |
| **People** | View / revoke pending invites & links | `member:manage_invites` | ✅ | ✅ | ❌ | ❌ |
| **People** | Promote Member → Admin or Demote Admin → Member | `member:change_role` | ✅ | ❌ | ❌ | ❌ |
| **People** | Remove Member from workspace | `member:remove` | ✅ | ✅ | ❌ | ❌ |
| **People** | Remove Admin from workspace | `member:remove_admin` | ✅ | ❌ | ❌ | ❌ |
| **Projects** | See project in sidebar, lists, search & view overview | `project:view` | ✅ | ✅ | ✅ | ❌ (404 Hidden) |
| **Projects** | Create project | `project:create` | ✅ | ✅ | ❌ | ❌ |
| **Projects** | Edit project (name, description, color, icon, open/private toggle) | `project:edit` | ✅ | ✅ | ❌ | ❌ |
| **Projects** | Add or remove project members | `project:manage_members` | ✅ | ✅ | ❌ | ❌ |
| **Projects** | Archive or restore project | `project:archive` | ✅ | ✅ | ❌ | ❌ |
| **Projects** | Permanently delete project (must be archived first) | `project:delete` | ✅ | ❌ | ❌ | ❌ |
| **Workflow** | View statuses / columns | `workflow:view` | ✅ | ✅ | ✅ | ❌ (404) |
| **Workflow** | Create, rename, reorder statuses, or delete empty custom status | `workflow:manage` | ✅ | ✅ | ❌ | ❌ |
| **Workflow** | Delete default statuses (To Do, In Progress, Done) | Hard Deny | ❌ | ❌ | ❌ | ❌ |
| **Tasks** | View, create, quick-add, edit fields, move status, reorder, assign | `task:mutate` | ✅ | ✅ | ✅ | ❌ (404) |
| **Tasks** | Create / edit / toggle subtasks & checklist items | `subtask:mutate` | ✅ | ✅ | ✅ | ❌ (404) |
| **Tasks** | Archive, restore, soft-delete (trash), or restore from trash | `task:archive_delete` | ✅ (Any) | ✅ (Any) | ⚙️ (Own created only) | ❌ (404) |
| **Tasks** | Permanently purge task from trash immediately | `task:purge` | ✅ | ❌ | ❌ | ❌ |
| **Tasks** | Move task to another project | `task:move_project` | ✅ | ✅ | ⚙️ (Must have access to both projects) | ❌ |
| **Collab** | Write comment & @mention project members | `comment:create` | ✅ | ✅ | ✅ | ❌ (404) |
| **Collab** | Edit comment text | `comment:edit` | ⚙️ (Own only) | ⚙️ (Own only) | ⚙️ (Own only) | ❌ (404) |
| **Collab** | Delete comment (leaves "deleted by moderator" if not author) | `comment:delete` | ✅ (Any) | ✅ (Any) | ⚙️ (Own only) | ❌ (404) |
| **Collab** | View task & project activity log | `activity:view` | ✅ | ✅ | ✅ | ❌ (404) |
| **Collab** | Edit or delete activity log entries | Hard Deny | ❌ | ❌ | ❌ | ❌ |
| **Views** | My Tasks, Personal Dashboard, Export own assigned tasks | `personal:view` | ✅ | ✅ | ✅ | ✅ |
| **Views** | Workspace-wide member workload view | `dashboard:workspace_workload` | ✅ | ✅ | ❌ | ❌ |
| **Views** | Project-level teammate workload view | `dashboard:project_workload` | ✅ | ✅ | ✅ | ❌ (404) |
| **Views** | Global search (SQL-scoped by accessible projects) | `search:global` | ✅ (All) | ✅ (All) | ⚙️ (Accessible projects only) | ⚙️ (Open projects only) |

---

## 7. HTTP Response Code Contract

Every error response MUST follow `{ success: false, error: { code: 'STRING_CODE', message: 'Human readable' } }` and use these exact HTTP status codes:

| Code | When to use |
|---|---|
| `400 Bad Request` | Malformed JSON, missing required fields, or express-validator input errors |
| `401 Unauthorized` | Missing, invalid, or expired JWT Access/Refresh token |
| `403 Forbidden` | Authenticated, allowed to see resource, but lacks permission or rank for the action |
| `404 Not Found` | Resource does not exist OR user is not a member OR unassigned Member accessing private project/task |
| `409 Conflict` | Action conflicts with current state (mutating archived project, deleting unarchived project, Owner leaving without transfer, expired invite) |
| `422 Unprocessable Entity` | Valid syntax but breaks domain rule (deleting status column with tasks, assigning task to user without project access) |
| `429 Too Many Requests` | Rate limit exceeded |

---

## 8. Database Schema Requirements (MySQL 8.0)

When generating migrations in `backend/src/database/migrations/`, enforce these structural rules:

### Tenant Isolation Column
`projects`, `project_members`, `workflow_statuses`, `tasks`, `subtasks`, `comments`, `activity_logs`, `invites`, and `audit_logs` MUST all have:
```sql
workspace_id INT NOT NULL
```
With a **composite index starting with `workspace_id`**.

### Generated Rank Column on `workspace_members`
```sql
role ENUM('Owner', 'Admin', 'Member') NOT NULL DEFAULT 'Member',
role_weight INT GENERATED ALWAYS AS (
  CASE
    WHEN role = 'Owner' THEN 100
    WHEN role = 'Admin' THEN 50
    WHEN role = 'Member' THEN 10
    ELSE 0
  END
) STORED
```

### Soft Deletes & Archiving
- **projects:** `is_open_to_workspace BOOLEAN DEFAULT FALSE`, `is_archived BOOLEAN DEFAULT FALSE`
- **tasks:** `is_archived BOOLEAN DEFAULT FALSE`, `deleted_at TIMESTAMP NULL` (30-day trash retention)
- **comments:** `author_id INT NULL (ON DELETE SET NULL)`, `deleted_at TIMESTAMP NULL`, `deleted_by_moderator BOOLEAN DEFAULT FALSE`

### Kanban Ordering
- **workflow_statuses:** `position INT NOT NULL`, `is_default BOOLEAN DEFAULT FALSE` (blocks deletion of To Do, In Progress, Done)
- **tasks:** `position DOUBLE NOT NULL` (fractional index for smooth drag-and-drop reordering within a status column)

### Security & Governance Tables
- **invites:** `token_hash VARCHAR(64) UNIQUE`, `role ENUM('Member', 'Admin')`, `email VARCHAR(255) NULL`, `expires_at`, `accepted_at`, `revoked_at`
- **ownership_transfers:** `workspace_id`, `from_user_id`, `to_user_id`, `token_hash`, `expires_at`, `accepted_at`, `declined_at`
- **audit_logs & activity_logs:** Strictly append-only tables (no update/delete repository methods allowed)

---

## 9. Sequential Build & Testing Execution Order

When asked to build features, follow this exact sequence:

| Step | Module | Key Deliverables |
|---|---|---|
| **Step 1** ✅ | Foundation & Auth | DB pool, AppError, apiResponse, Auth module (Register, Login, OAuth, Refresh Token rotation, Logout all devices), Layer 1 `auth.middleware.js` |
| **Step 2** | Workspaces, RBAC & Invites | workspaces module, Layer 2 `workspace.middleware.js`, Layer 4 `rbac.middleware.js`, `hierarchy.policy.js`, hashed Invites, Two-step Ownership Transfer, `audit_logs` |
| **Step 3** | Projects & Workflows | projects and workflows modules, Layer 3 `project.middleware.js`, private vs. open visibility, default statuses (To Do, In Progress, Done), archive locks (409) |
| **Step 4** | Tasks & Subtasks | tasks module, `task.policy.js` (own-task archive/trash rules, assignee project-access validation), due-date status logic |
| **Step 5** | Kanban Board & Views | Drag-and-drop status/position updates, React `useOptimisticKanban` hook with automatic rollback on failure, List view, My Tasks view, Filters & SQL-scoped Global Search |
| **Step 6** | Collaboration & Notifications | Comments, @mention parser (restricted to project members), immutable Activity Log via eventBus, In-App Notification Center |
| **Step 7** | Dashboard, Export & Polish | Dashboard metrics, Scoped Workload views, CSV/JSON Export, Keyboard shortcuts (`useKeyboardShortcuts.js`) |

---

## How to Use This File

When prompting the AI coder to build a module, say:
> *"Read `AI_CODER_SPEC.md`. Implement **Step N** following the exact layer order, schema rules, and HTTP response contract defined in the spec."*

The AI must read this file before writing any code for any module in Steps 2–7.
