const bcrypt = require('bcryptjs');

const AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1528892952291-009c663ce843?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1519764622345-23439dd774f7?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1548142813-c348350df52b?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1542206395-9feb3edaa68d?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1546961329-78bef0414d7c?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=256&h=256&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=256&h=256&q=80',
];

const PEOPLE_DATA = [
  // 3 Admins
  { name: 'Alex Johnson', email: 'alex.johnson@raviarya.io', role: 'Admin', avatar: AVATARS[0] },
  { name: 'Marcus Vance', email: 'marcus.vance@raviarya.io', role: 'Admin', avatar: AVATARS[1] },
  { name: 'Elena Rostova', email: 'elena.rostova@raviarya.io', role: 'Admin', avatar: AVATARS[2] },

  // 19 Members
  { name: 'Priya Sharma', email: 'priya.sharma@raviarya.io', role: 'Member', avatar: AVATARS[3] },
  { name: 'Dev Patel', email: 'dev.patel@raviarya.io', role: 'Member', avatar: AVATARS[4] },
  { name: 'Sarah Jenkins', email: 'sarah.jenkins@raviarya.io', role: 'Member', avatar: AVATARS[5] },
  { name: 'Liam O’Connor', email: 'liam.oconnor@raviarya.io', role: 'Member', avatar: AVATARS[6] },
  { name: 'Maya Lin', email: 'maya.lin@raviarya.io', role: 'Member', avatar: AVATARS[7] },
  { name: 'Carlos Mendez', email: 'carlos.mendez@raviarya.io', role: 'Member', avatar: AVATARS[8] },
  { name: 'Aisha Khan', email: 'aisha.khan@raviarya.io', role: 'Member', avatar: AVATARS[9] },
  { name: 'Noah Kim', email: 'noah.kim@raviarya.io', role: 'Member', avatar: AVATARS[10] },
  { name: 'Zoe Campbell', email: 'zoe.campbell@raviarya.io', role: 'Member', avatar: AVATARS[11] },
  { name: 'David Zhang', email: 'david.zhang@raviarya.io', role: 'Member', avatar: AVATARS[12] },
  { name: 'Chloe Dubois', email: 'chloe.dubois@raviarya.io', role: 'Member', avatar: AVATARS[13] },
  { name: 'Jason Miller', email: 'jason.miller@raviarya.io', role: 'Member', avatar: AVATARS[14] },
  { name: 'Fatima Al-Mansoor', email: 'fatima.almansoor@raviarya.io', role: 'Member', avatar: AVATARS[15] },
  { name: 'Lucas Silva', email: 'lucas.silva@raviarya.io', role: 'Member', avatar: AVATARS[16] },
  { name: 'Emily Watson', email: 'emily.watson@raviarya.io', role: 'Member', avatar: AVATARS[17] },
  { name: 'Kevin Tran', email: 'kevin.tran@raviarya.io', role: 'Member', avatar: AVATARS[18] },
  { name: 'Anna Kowalska', email: 'anna.kowalska@raviarya.io', role: 'Member', avatar: AVATARS[19] },
  { name: 'Daniel Brooks', email: 'daniel.brooks@raviarya.io', role: 'Member', avatar: AVATARS[20] },
  { name: 'Rachel Green', email: 'rachel.green@raviarya.io', role: 'Member', avatar: AVATARS[21] },
];

const PROJECTS_DATA = [
  { name: 'Mobile App v2', description: 'Next-gen cross-platform React Native companion app', icon: '📱', color: '#3b82f6', is_open: 1 },
  { name: 'Cloud & DevOps Infrastructure', description: 'Kubernetes cluster deployment, CI/CD pipeline automation', icon: '☁️', color: '#0284c7', is_open: 1 },
  { name: 'Payment Gateway & Checkout', description: 'PCI-compliant Stripe integration, subscription billing logic', icon: '💳', color: '#10b981', is_open: 0 },
  { name: 'Design System & UI Components', description: 'Unified component library, tokens, and dark/light mode themes', icon: '🎨', color: '#8b5cf6', is_open: 1 },
  { name: 'Analytics & BI Pipeline', description: 'Data ingestion warehouse, telemetry, and live metrics pipeline', icon: '📊', color: '#f59e0b', is_open: 0 },
  { name: 'Security & SOC2 Compliance', description: 'Access control audit, token rotation, and vulnerability assessment', icon: '🛡️', color: '#ef4444', is_open: 0 },
  { name: 'Customer Support Portal', description: 'Self-service knowledge base and ticket management workflow', icon: '🎧', color: '#06b6d4', is_open: 1 },
  { name: 'Core API Platform', description: 'High-throughput GraphQL and REST endpoints with Redis caching', icon: '⚡', color: '#6366f1', is_open: 1 },
  { name: 'Q4 Growth & Marketing Launch', description: 'Promotional landing pages, referral funnels, and SEO sprint', icon: '🚀', color: '#ec4899', is_open: 0 },
  { name: 'Internal CRM & Operations', description: 'Team directory, resource allocation, and invoice reconciliation', icon: '🏢', color: '#14b8a6', is_open: 0 },
];

const LABELS_DATA = [
  { name: 'Backend-Bug', color: '#ef4444' },
  { name: 'Frontend', color: '#3b82f6' },
  { name: 'DevOps', color: '#0284c7' },
  { name: 'Design', color: '#8b5cf6' },
  { name: 'Security', color: '#dc2626' },
  { name: 'Database', color: '#f59e0b' },
  { name: 'High-Priority', color: '#ea580c' },
];

async function seedWorkspaceDemo(connection, logger) {
  try {
    logger.info('[DemoSeed] Checking Raviarya workspace demo seeding status...');

    // Hash default password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password123!', salt);

    // 1. Locate Raviarya workspace or primary workspace
    let [workspaces] = await connection.query(`SELECT id, name, owner_id FROM workspaces WHERE name LIKE '%Raviarya%' LIMIT 1`);
    if (!workspaces || workspaces.length === 0) {
      [workspaces] = await connection.query(`SELECT id, name, owner_id FROM workspaces ORDER BY id ASC LIMIT 1`);
    }

    let workspaceId;
    let ownerId;

    if (!workspaces || workspaces.length === 0) {
      logger.info('[DemoSeed] No workspace found. Creating Demo Workspace and Owner...');
      const ownerData = PEOPLE_DATA[0]; // Alex Johnson
      const [existingOwner] = await connection.query(`SELECT id FROM users WHERE email = ? LIMIT 1`, [ownerData.email]);
      if (existingOwner.length > 0) {
        ownerId = existingOwner[0].id;
      } else {
        const [ownerRes] = await connection.query(
          `INSERT INTO users (email, password_hash, full_name, avatar_url, timezone) VALUES (?, ?, ?, ?, 'UTC')`,
          [ownerData.email, passwordHash, ownerData.name, ownerData.avatar]
        );
        ownerId = ownerRes.insertId;
      }

      const [wsRes] = await connection.query(
        `INSERT INTO workspaces (name, slug, owner_id, invite_code) VALUES (?, ?, ?, ?)`,
        ['Acme Corp', 'acme-corp', ownerId, 'acme-demo-invite-1234']
      );
      workspaceId = wsRes.insertId;

      await connection.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Owner') ON DUPLICATE KEY UPDATE role = 'Owner'`,
        [workspaceId, ownerId]
      );
    } else {
      const workspace = workspaces[0];
      workspaceId = workspace.id;
      ownerId = workspace.owner_id;
      logger.info(`[DemoSeed] Found target workspace: "${workspace.name}" (ID: ${workspaceId})`);
    }

    // 3. Seed 22 Users
    const seededUsers = [];
    for (const p of PEOPLE_DATA) {
      const [existing] = await connection.query(`SELECT id FROM users WHERE email = ? LIMIT 1`, [p.email]);
      let userId;
      if (existing.length > 0) {
        userId = existing[0].id;
        await connection.query(
          `UPDATE users SET full_name = ?, avatar_url = ? WHERE id = ?`,
          [p.name, p.avatar, userId]
        );
      } else {
        const [insertRes] = await connection.query(
          `INSERT INTO users (email, password_hash, full_name, avatar_url, timezone) VALUES (?, ?, ?, ?, 'UTC')`,
          [p.email, passwordHash, p.name, p.avatar]
        );
        userId = insertRes.insertId;
      }

      // Link to workspace_members
      const [wmExist] = await connection.query(
        `SELECT id FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
        [workspaceId, userId]
      );
      if (wmExist.length === 0) {
        await connection.query(
          `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, ?)`,
          [workspaceId, userId, p.role]
        );
      } else {
        await connection.query(
          `UPDATE workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?`,
          [p.role, workspaceId, userId]
        );
      }

      seededUsers.push({ id: userId, name: p.name, email: p.email, role: p.role });
    }
    logger.info(`[DemoSeed] 22 Teammates seeded in workspace.`);

    // 4. Ensure Workspace Labels
    const labelMap = new Map();
    for (const lbl of LABELS_DATA) {
      const [existing] = await connection.query(
        `SELECT id FROM labels WHERE workspace_id = ? AND name = ? LIMIT 1`,
        [workspaceId, lbl.name]
      );
      if (existing.length > 0) {
        labelMap.set(lbl.name, existing[0].id);
      } else {
        const [res] = await connection.query(
          `INSERT INTO labels (workspace_id, name, color) VALUES (?, ?, ?)`,
          [workspaceId, lbl.name, lbl.color]
        );
        labelMap.set(lbl.name, res.insertId);
      }
    }

    // 5. Seed 10 Projects
    const seededProjects = [];
    for (const proj of PROJECTS_DATA) {
      let [existingProj] = await connection.query(
        `SELECT id FROM projects WHERE workspace_id = ? AND name = ? LIMIT 1`,
        [workspaceId, proj.name]
      );

      let projectId;
      if (existingProj.length > 0) {
        projectId = existingProj[0].id;
        await connection.query(
          `UPDATE projects SET description = ?, color = ?, icon = ?, is_open_to_workspace = ? WHERE id = ?`,
          [proj.description, proj.color, proj.icon, proj.is_open, projectId]
        );
      } else {
        const [insertRes] = await connection.query(
          `INSERT INTO projects (workspace_id, name, description, color, icon, is_open_to_workspace) VALUES (?, ?, ?, ?, ?, ?)`,
          [workspaceId, proj.name, proj.description, proj.color, proj.icon, proj.is_open]
        );
        projectId = insertRes.insertId;
      }

      // Workflow statuses
      const DEFAULT_STATUSES = [
        { name: 'To Do', color: '#64748b', position: 1, is_completed: 0, is_default: 1 },
        { name: 'In Progress', color: '#3b82f6', position: 2, is_completed: 0, is_default: 0 },
        { name: 'Code Review', color: '#8b5cf6', position: 3, is_completed: 0, is_default: 0 },
        { name: 'Done', color: '#10b981', position: 4, is_completed: 1, is_default: 0 },
      ];

      const statusMap = {};
      for (const st of DEFAULT_STATUSES) {
        let [existingStatus] = await connection.query(
          `SELECT id FROM project_statuses WHERE project_id = ? AND name = ? LIMIT 1`,
          [projectId, st.name]
        );
        if (existingStatus.length > 0) {
          statusMap[st.name] = existingStatus[0].id;
        } else {
          const [res] = await connection.query(
            `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_completed_status, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [workspaceId, projectId, st.name, st.color, st.position, st.is_completed, st.is_default]
          );
          statusMap[st.name] = res.insertId;
        }
      }

      // For Private projects, add a random subset of members (6-8 people)
      if (!proj.is_open) {
        const shuffled = [...seededUsers].sort(() => 0.5 - Math.random());
        const selected = shuffled.slice(0, 8);
        for (const u of selected) {
          await connection.query(
            `INSERT IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)`,
            [projectId, u.id]
          );
        }
      }

      seededProjects.push({ id: projectId, ...proj, statuses: statusMap });
    }
    logger.info(`[DemoSeed] 10 Projects created/verified.`);

    // 6. Check if tasks already exist for this workspace to avoid duplicate task bloat
    const [existingTasks] = await connection.query(
      `SELECT COUNT(*) AS total FROM tasks WHERE workspace_id = ?`,
      [workspaceId]
    );

    if (existingTasks[0].total >= 30) {
      logger.info(`[DemoSeed] Workspace already has ${existingTasks[0].total} tasks. Skipping task creation.`);
      return;
    }

    // Generate tasks across all 22 accounts
    const admins = seededUsers.filter((u) => u.role === 'Admin');
    const members = seededUsers.filter((u) => u.role === 'Member');

    const taskTemplates = [
      { title: 'Architect zero-trust auth token revocation logic', priority: 'URGENT', status: 'In Progress', tag: 'Security' },
      { title: 'Evaluate multi-region AWS read-replica latency', priority: 'HIGH', status: 'Code Review', tag: 'DevOps' },
      { title: 'Design database partition strategy for audit logs', priority: 'HIGH', status: 'To Do', tag: 'Database' },
      { title: 'Review pull request for end-to-end encryption pipeline', priority: 'MEDIUM', status: 'In Progress', tag: 'Security' },
      { title: 'Draft engineering design doc for real-time webhooks', priority: 'MEDIUM', status: 'Done', tag: 'Frontend' },
      { title: 'Fix CSS z-index stacking context on mobile drawer', priority: 'MEDIUM', status: 'Done', tag: 'Frontend' },
      { title: 'Optimize SQL index for composite workspace task queries', priority: 'HIGH', status: 'In Progress', tag: 'Database' },
      { title: 'Implement Stripe webhook signature verification', priority: 'URGENT', status: 'In Progress', tag: 'Backend-Bug' },
      { title: 'Redesign task priority badges to match Figma spec', priority: 'LOW', status: 'Code Review', tag: 'Design' },
      { title: 'Add Jest unit tests for avatar compression pipeline', priority: 'MEDIUM', status: 'To Do', tag: 'Frontend' },
      { title: 'Configure Prometheus alerting rules for 5xx errors', priority: 'HIGH', status: 'To Do', tag: 'DevOps' },
      { title: 'Refactor user profile modal using semantic forms', priority: 'LOW', status: 'Done', tag: 'Frontend' },
      { title: 'Audit third-party npm dependencies for CVE vulnerabilities', priority: 'HIGH', status: 'In Progress', tag: 'Security' },
      { title: 'Setup automated Redis cache invalidation on task edit', priority: 'MEDIUM', status: 'Code Review', tag: 'Database' },
      { title: 'Build responsive table view for workspace members list', priority: 'MEDIUM', status: 'Done', tag: 'Frontend' },
      { title: 'Implement CSV data export for monthly progress reports', priority: 'LOW', status: 'To Do', tag: 'Frontend' },
      { title: 'Investigate sporadic 401 token refresh race condition', priority: 'URGENT', status: 'In Progress', tag: 'Backend-Bug' },
      { title: 'Implement drag-and-drop fractional ordering persistence', priority: 'HIGH', status: 'Done', tag: 'Frontend' },
      { title: 'Add dark mode contrast adjustments for neutral gray text', priority: 'LOW', status: 'Code Review', tag: 'Design' },
      { title: 'Benchmark WebSocket memory consumption under 10k connections', priority: 'HIGH', status: 'To Do', tag: 'DevOps' },
    ];

    let taskCount = 0;
    const getDueDate = (offsetDays) => {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return d.toISOString().split('T')[0];
    };

    // Admins (4 tasks each)
    for (const admin of admins) {
      for (let i = 0; i < 4; i++) {
        const proj = seededProjects[Math.floor(Math.random() * seededProjects.length)];
        const template = taskTemplates[(admin.id + i * 3) % taskTemplates.length];
        const statusId = proj.statuses[template.status] || Object.values(proj.statuses)[0];
        const dueDate = getDueDate(Math.floor(Math.random() * 14) - 2);

        const [taskRes] = await connection.query(
          `INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, assignee_id, reporter_id, due_date, position)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            workspaceId,
            proj.id,
            statusId,
            `[${proj.name.split(' ')[0]}] ${template.title}`,
            `Milestone task for ${proj.name}. Coordinate requirements with tech leads.`,
            template.priority,
            admin.id,
            ownerId,
            dueDate,
            i * 1000,
          ]
        );
        const taskId = taskRes.insertId;
        taskCount++;

        const labelId = labelMap.get(template.tag);
        if (labelId) {
          await connection.query(`INSERT IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)`, [taskId, labelId]);
        }

        await connection.query(
          `INSERT INTO subtasks (task_id, title, is_completed, position) VALUES
           (?, 'Review requirements and RFC document', 1, 1),
           (?, 'Execute implementation & code review', ?, 2)`,
          [taskId, taskId, template.status === 'Done' ? 1 : 0]
        );
      }
    }

    // Members (2-3 tasks each)
    for (const member of members) {
      const numTasks = 2 + (member.id % 2); // 2 or 3
      for (let i = 0; i < numTasks; i++) {
        const proj = seededProjects[(member.id + i) % seededProjects.length];
        const template = taskTemplates[(member.id + i * 2) % taskTemplates.length];
        const statusId = proj.statuses[template.status] || Object.values(proj.statuses)[0];
        const dueDate = getDueDate(Math.floor(Math.random() * 10) - 1);

        const [taskRes] = await connection.query(
          `INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, assignee_id, reporter_id, due_date, position)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            workspaceId,
            proj.id,
            statusId,
            `[${proj.name.split(' ')[0]}] ${template.title}`,
            `Task assigned to ${member.name}. Ensure unit test coverage.`,
            template.priority,
            member.id,
            admins[i % admins.length].id,
            dueDate,
            i * 1000,
          ]
        );
        const taskId = taskRes.insertId;
        taskCount++;

        const labelId = labelMap.get(template.tag);
        if (labelId) {
          await connection.query(`INSERT IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)`, [taskId, labelId]);
        }

        await connection.query(
          `INSERT INTO subtasks (task_id, title, is_completed, position) VALUES
           (?, 'Complete unit testing checklist', 1, 1),
           (?, 'Perform manual QA verification', ?, 2)`,
          [taskId, taskId, template.status === 'Done' ? 1 : 0]
        );
      }
    }

    logger.info(`[DemoSeed] Created ${taskCount} realistic tasks assigned across all accounts.`);
  } catch (err) {
    logger.error('[DemoSeed] Seeding error:', err);
  }
}

module.exports = seedWorkspaceDemo;
