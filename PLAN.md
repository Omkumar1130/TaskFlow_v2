# TaskFlow V1 - Feature & Implementation Plan

## Core Promise
> "Create a task, move it through a flow, know what's next."

---

## Progress Tracker

| # | Feature Area | Status |
|---|---|---|
| 1 | Authentication & User Accounts | Completed ✅ |
| 2 | Workspaces / Teams | Completed ✅ |
| 3 | Projects | Completed ✅ |
| 4 | Tasks (Core) | Completed ✅ |
| 5 | Workflow / Statuses | Completed ✅ |
| 6 | Views (List, Board, My Tasks) | Completed ✅ |
| 7 | Collaboration | Completed ✅ |
| 8 | Notifications | Completed ✅ |
| 9 | Dashboard | Completed ✅ |
| 10 | Security & API | Completed ✅ |
| 11 | Settings & Data | Completed ✅ |
| 12 | UX & Navigation | Completed ✅ |

> A feature section gets ✅ only when every item in it is fully coded, tested, and working.

---

## 1. Authentication & User Accounts ✅
- [x] Email/password registration and login (bcrypt salt rounds = 12, input validation)
- [x] OAuth (Google + GitHub) with auto-registration and account selection prompt
- [x] JWT access tokens (15m) + refresh tokens (7d) with token rotation & DB revocation
- [x] Password reset via email with Brevo REST HTTP API (HTTPS port 443 - zero SMTP port issues on Render), 6-digit cryptographic OTP, 2-minute cooldown timer, and Gmail dot-insensitivity
- [x] Profile settings (name, avatar, timezone)
- [x] Session management + single device & logout all devices endpoints
- [x] Frosted glassmorphic auth screens with dynamic ambient background animation restricted strictly to auth pages

---

## 2. Workspaces / Teams ✅
- [x] Create and name a workspace (auto-slug generation, creator assigned as Owner with rank weight 100)
- [x] Layer 2 Gate 1 (`workspace.middleware.js`): queries membership fresh on every request; returns 404 for non-members to prevent ID enumeration
- [x] Layer 4 RBAC (`rbac.middleware.js`) with permission matrix in `policies/permissions.js`
- [x] Layer 5 Hierarchy Laws (`hierarchy.policy.js`): downward action only, no self-role modification, last owner lock
- [x] Roles: Owner (100), Admin (50), Member (10) stored as a MySQL `GENERATED ALWAYS` stored column
- [x] Invite members via email or shareable invite link (SHA-256 hashed tokens, 7-day expiration, revocable, ceiling: Member role only for links)
- [x] Two-step atomic ownership transfer: Owner re-authenticates with password, target accepts in atomic SQL transaction
- [x] Member management: promote/demote (Owner only), remove member with cascading offboarding cleanup in SQL transaction
- [x] Append-only audit logs table & repository (`audit_logs`) tracking all workspace mutations
- [x] Frontend UI: Workspace Switcher dropdown, Create Workspace Modal, Workspace Settings page (Members, Invites, General, Audit Logs, Danger Zone), and Public/Auth Accept Invite page (`/invite/:token`)


---

## 3. Projects ✅
- [x] Create, edit, archive, restore, and delete projects (Owner-only deletion enforced after archiving)
- [x] Fields: name, description, color swatches, icon picker, open/private visibility toggle
- [x] Layer 3 Gate 2 Middleware (`project.middleware.js`): private project invisibility (404 Not Found), archived project lock (409 Conflict)
- [x] Project-level member assignment for private projects (`project_members`)
- [x] Workflow pipeline management: automatic seeding of 3 core default statuses ('To Do', 'In Progress', 'Done'), custom stages, reordering, and default stage protection
- [x] Project overview & details page (`ProjectsPage.jsx`, `ProjectDetailsPage.jsx`) with task counts by status, progress metric bars, and archived filters

---

## 4. Tasks (Core) ✅
- [x] Create, edit, delete, archive, restore tasks
- [x] Fields: title, description, status, priority, assignee, due date, labels/tags
- [x] Subtasks and checklists
- [x] Due-date color coding: red = overdue, yellow = due today, normal = future
- [x] Quick-add task (global shortcut 'c')
- [x] Archive/restore

> File attachments deferred to V2 (requires cloud storage setup)

---

## 5. Workflow / Statuses ✅
- [x] Default pipeline: To Do, In Progress, Done
- [x] Drag-and-drop between columns with optimistic UI updates
- [x] Basic custom statuses/columns
- [x] Task ordering within columns

---

## 6. Views ✅
- [x] List view
- [x] Board / Kanban view
- [x] My Tasks view (tasks assigned to me across all projects)
- [x] Filters: assignee, status, priority, due date, label
- [x] Global search across projects and tasks (Ctrl+K modal)
- [x] Sort options (Default, Priority, Due Date, Title, Created)

---

## 7. Collaboration ✅
- [x] Comments on tasks (with soft-delete & moderator support)
- [x] @mentions in comments (automatic user notification dispatch)
- [x] Activity log per task and per project (append-only audit stream)
- [x] Basic in-app notification center
- [x] Empty states with clear CTAs on all blank screens

---

## 8. Notifications ✅
- [x] In-app notification center (assignments, mentions, due dates)
- [x] Basic notification preferences (toggle mentions, assignments, status changes)

> Email notifications deferred to V1.1 (requires email provider setup)

---

## 9. Dashboard ✅
- [x] My assigned tasks summary (total, overdue, due today)
- [x] Due soon / overdue tasks (prioritized list with project context)
- [x] Project progress (completion percentage & visual bars)
- [x] Simple workload view per member (tasks assigned & overdue distribution)

---

## 10. Security & API ✅
- [x] Rate limiting on all API routes (with standardized JSON error payload)
- [x] Helmet.js for HTTP security headers
- [x] Parameterized queries (SQL injection protection via mysql2 pool)
- [x] CORS configured per environment
- [x] Input validation on all endpoints (express-validator)

---

## 11. Settings & Data ✅
- [x] Workspace and project settings (Members, Invites, General, Danger Zone)
- [x] Data export (both CSV tasks format & comprehensive JSON export)
- [x] Account deletion and privacy basics (with sole ownership safety guardrails)

---

## 12. UX & Navigation ✅
- [x] Keyboard shortcuts (Quick-add task 'c', search 'Ctrl+K', navigate views 'b'/'l', shortcuts cheat-sheet '?')
- [x] Responsive web UI (mobile-friendly layout & sticky headers)
- [x] Optimistic UI on drag-and-drop (instant state update with automatic error rollback)
- [x] Due-date visual indicators across all views (overdue red, due today amber, upcoming slate)

---

## Deferred to V2

| Feature | Reason |
|---|---|
| File attachments | Needs S3 or cloud storage |
| Email notifications | Needs email provider (Resend/Nodemailer) |
| Time tracking | Scope creep |
| Gantt charts | Complex, low V1 value |
| Automation builder | Enterprise complexity |
| Native mobile apps | Separate project |
| Billing/subscriptions | Post-launch |
| Advanced analytics | Post-launch |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Styling | Vanilla CSS (custom design system) |
| Routing | React Router v6 |
| HTTP Client | Axios with interceptors |
| Backend | Node.js + Express.js |
| Database | MySQL 8.0 (mysql2/promise pool) |
| Auth | JWT (access + refresh tokens) + bcryptjs |
| Security | Helmet.js, express-rate-limit, express-validator |
| Dev Tools | Nodemon |

---

## Project Architecture & Directory Structure

```text
taskflow/
├── docker/
│   └── docker-compose.yml                   # Local MySQL 8.0, Redis, Mailpit (local email testing)
├── docs/
│   ├── architecture.md                      # System design notes & diagrams
│   ├── schema.sql                           # Master DB reference
│   └── openapi.yaml                         # REST API documentation
├── scripts/
│   ├── migrate.js                           # Runs SQL files in backend/src/database/migrations
│   ├── seed.js                              # Populates dummy data for local testing
│   └── backup-db.sh                         # Automated database dump script
│
├── backend/                                 # ================= BACKEND (Node.js + Express + MySQL) =================
│   ├── src/
│   │   ├── config/                          # Centralized config (env.js, db.js, cors.js, featureFlags.js)
│   │   ├── database/                        # Migrations, seeds, transaction helper
│   │   ├── middlewares/                     # Global HTTP pipeline & security guards
│   │   ├── modules/                         # Core feature domains (auth, users, workspaces, projects, tasks, etc.)
│   │   ├── providers/                       # Outbound 3rd-party adapters (mail, oauth, storage, cache)
│   │   ├── events/                          # Internal pub/sub event bus
│   │   ├── jobs/                            # Background workers & cron schedulers
│   │   ├── utils/                           # Shared system utilities (AppError, asyncHandler, logger, apiResponse)
│   │   ├── app.js                           # Express app initialization & middleware wiring
│   │   └── server.js                        # Main API HTTP server entry point
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
└── frontend/                                # ================= FRONTEND (React 18 + Vite + Vanilla CSS) =================
    ├── public/
    ├── src/
    │   ├── assets/                          # Static assets (icons, images)
    │   ├── config/                          # App configuration & featureFlags
    │   ├── styles/                          # Vanilla CSS design system (variables, themes, reset, utilities)
    │   ├── api/                             # Centralized HTTP layer (axiosClient, endpoints)
    │   ├── services/                        # External SDK & browser services (oauth, storage, telemetry)
    │   ├── components/                      # Reusable UI design system (ui, layout, feedback)
    │   ├── features/                        # Domain feature modules (auth, workspaces, projects, tasks, etc.)
    │   ├── hooks/                           # Global custom hooks (useKeyboardShortcuts, useDebounce, etc.)
    │   ├── pages/                           # Route-level pages
    │   ├── routes/                          # Routing & guards (AppRoutes, ProtectedRoute)
    │   ├── utils/                           # Pure frontend helpers (dateStatus, validators, formatters)
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Recommended Build Order

1. Auth (register, login, JWT refresh tokens)
2. Workspace + invite (link-based)
3. Projects
4. Tasks (CRUD, fields, subtasks)
5. Kanban board + drag-and-drop
6. My Tasks view + Dashboard
7. Comments + @mentions + Activity log
8. Notifications center
9. Search + Keyboard shortcuts
10. Security hardening + Export
