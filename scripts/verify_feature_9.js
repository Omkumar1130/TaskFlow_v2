/**
 * Automated Verification Script for Feature 9 (Dashboard)
 * Run using: node scripts/verify_feature_9.js
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });
const pool = require('../backend/src/config/db');
const DashboardService = require('../backend/src/modules/dashboard/dashboard.service');

async function runFeature9Tests() {
  console.log('================================================================');
  console.log('  TaskFlow: Feature 9 (Dashboard Metrics & Workload) QA');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  let connection;
  try {
    connection = await pool.getConnection();

    // 1. Setup
    console.log('[1/4] Setting up test dashboard records...');
    const [uRes] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('Dashboard QA User', 'dash_${Date.now()}@taskflow.dev', 'hash')`
    );
    const userId = uRes.insertId;

    const [wRes] = await connection.query(
      `INSERT INTO workspaces (name, slug, owner_id) VALUES ('Dash Workspace ${Date.now()}', 'dash-${Date.now()}', ?)`,
      [userId]
    );
    const workspaceId = wRes.insertId;

    await connection.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Owner')`,
      [workspaceId, userId]
    );

    const [pRes] = await connection.query(
      `INSERT INTO projects (workspace_id, name, created_by, is_open_to_workspace)
       VALUES (?, 'Dashboard Test Project', ?, TRUE)`,
      [workspaceId, userId]
    );
    const projectId = pRes.insertId;

    // Statuses
    const [s1] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, position, is_default)
       VALUES (?, ?, 'To Do', 0, TRUE)`,
      [workspaceId, projectId]
    );
    const todoStatusId = s1.insertId;

    const [s2] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, position, is_default)
       VALUES (?, ?, 'Done', 1, TRUE)`,
      [workspaceId, projectId]
    );
    const doneStatusId = s2.insertId;

    // Tasks: 1 overdue, 1 done
    const [t1] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, reporter_id, assignee_id, due_date, priority)
       VALUES (?, ?, ?, 'Overdue QA Task', ?, ?, '2020-01-01', 'URGENT')`,
      [workspaceId, projectId, todoStatusId, userId, userId]
    );
    const [t2] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, reporter_id, assignee_id, due_date, priority)
       VALUES (?, ?, ?, 'Completed QA Task', ?, ?, '2026-12-31', 'LOW')`,
      [workspaceId, projectId, doneStatusId, userId, userId]
    );

    // 2. Test Overview API
    console.log('\n[2/4] Testing Dashboard Overview calculations...');
    const overview = await DashboardService.getOverview({
      workspaceId,
      userId,
      userRole: 'Owner',
    });

    assert(overview && overview.summary, 'Overview returned summary metrics.');
    assert(overview.summary.totalAssigned === 2, 'Summary calculated 2 total assigned tasks.');
    assert(overview.summary.overdueCount === 1, 'Summary detected 1 overdue task.');
    assert(overview.summary.completedCount === 1, 'Summary detected 1 completed task.');

    // 3. Test Due Soon & Progress
    console.log('\n[3/4] Testing Due Soon list and Project Progress...');
    assert(overview.dueSoonOrOverdue.length === 1, 'Due soon/overdue list filtered out completed task.');
    assert(overview.dueSoonOrOverdue[0].id === t1.insertId, 'Overdue task appears at top of due list.');

    const projProg = overview.projectProgress.find((p) => p.id === projectId);
    assert(Boolean(projProg), 'Project progress entry found for test project.');
    assert(projProg.totalTasks === 2, 'Total tasks count is 2.');
    assert(projProg.completedTasks === 1, 'Completed tasks count is 1.');
    assert(projProg.completionPercent === 50, 'Completion percentage accurately calculated as 50%.');

    // 4. Test Workload
    console.log('\n[4/4] Testing Member Workload breakdown...');
    const userWorkload = overview.memberWorkload.find((m) => m.userId === userId);
    assert(Boolean(userWorkload), 'Member workload entry found for user.');
    assert(userWorkload.assignedTasksCount === 2, 'Workload assigned tasks count matches (2).');
    assert(userWorkload.overdueCount === 1, 'Workload overdue count matches (1).');

    // Cleanup
    console.log('\nCleaning up test dashboard data...');
    await connection.query(`DELETE FROM tasks WHERE id IN (?, ?)`, [t1.insertId, t2.insertId]);
    await connection.query(`DELETE FROM project_statuses WHERE id IN (?, ?)`, [todoStatusId, doneStatusId]);
    await connection.query(`DELETE FROM projects WHERE id = ?`, [projectId]);
    await connection.query(`DELETE FROM workspace_members WHERE workspace_id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM workspaces WHERE id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM users WHERE id = ?`, [userId]);
    assert(true, 'Test records cleaned up.');

  } catch (err) {
    console.error('\n[FATAL ERROR] Dashboard QA failed:', err);
    failed++;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`   QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed === 0) {
    console.log('\n🎉 ALL CHECKS PASSED for Feature 9 (Dashboard)!\n');
    process.exit(0);
  } else {
    console.error('\n❌ SOME CHECKS FAILED!\n');
    process.exit(1);
  }
}

runFeature9Tests();
