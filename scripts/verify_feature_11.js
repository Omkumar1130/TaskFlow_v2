/**
 * Automated Verification Script for Feature 11 (Settings & Data)
 * Run using: node scripts/verify_feature_11.js
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });
const pool = require('../backend/src/config/db');
const WorkspaceService = require('../backend/src/modules/workspaces/workspace.service');
const UserService = require('../backend/src/modules/users/user.service');

async function runFeature11Tests() {
  console.log('================================================================');
  console.log('  TaskFlow: Feature 11 (Settings, Data Export & Privacy) QA');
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
    console.log('[1/4] Setting up test data for export and deletion...');
    const [uRes1] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('Export Owner', 'owner_${Date.now()}@taskflow.dev', 'hash')`
    );
    const ownerId = uRes1.insertId;

    const [uRes2] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('Regular Member', 'member_${Date.now()}@taskflow.dev', 'hash')`
    );
    const memberId = uRes2.insertId;

    const [wRes] = await connection.query(
      `INSERT INTO workspaces (name, slug, owner_id) VALUES ('Export Workspace ${Date.now()}', 'export-${Date.now()}', ?)`,
      [ownerId]
    );
    const workspaceId = wRes.insertId;

    await connection.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Owner')`,
      [workspaceId, ownerId]
    );
    await connection.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Member')`,
      [workspaceId, memberId]
    );

    // Create project and task
    const [pRes] = await connection.query(
      `INSERT INTO projects (workspace_id, name, created_by, is_open_to_workspace)
       VALUES (?, 'Export Test Project', ?, TRUE)`,
      [workspaceId, ownerId]
    );
    const projectId = pRes.insertId;

    const [sRes] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_default)
       VALUES (?, ?, 'To Do', '#6366f1', 0, TRUE)`,
      [workspaceId, projectId]
    );
    const statusId = sRes.insertId;

    const [tRes] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, reporter_id, assignee_id, priority)
       VALUES (?, ?, ?, 'Exportable Test Task', ?, ?, 'HIGH')`,
      [workspaceId, projectId, statusId, ownerId, memberId]
    );
    const taskId = tRes.insertId;

    // 2. Test JSON Export
    console.log('\n[2/4] Testing Workspace JSON Export...');
    const jsonData = await WorkspaceService.exportWorkspaceData(workspaceId);
    assert(jsonData && jsonData.workspace, 'JSON export contains workspace metadata.');
    assert(jsonData.members.length === 2, 'JSON export contains all workspace members.');
    assert(Boolean(jsonData.exported_at), 'JSON export timestamp present.');

    // 3. Test CSV Export
    console.log('\n[3/4] Testing Workspace Tasks CSV Export...');
    const csvData = await WorkspaceService.exportWorkspaceCSV(workspaceId);
    assert(typeof csvData === 'string', 'CSV export returns formatted text.');
    assert(csvData.includes('Task ID,Project,Status,Title,Priority,Assignee,Due Date,Created At'), 'CSV contains correct header row.');
    assert(csvData.includes('Exportable Test Task'), 'CSV contains task row.');
    assert(csvData.includes('Regular Member'), 'CSV contains assignee name.');

    // 4. Test Account Deletion & Privacy Basics
    console.log('\n[4/4] Testing Account Deletion and Privacy Guardrails...');
    // Owner cannot delete account directly
    let ownerError = null;
    try {
      await UserService.deleteAccount(ownerId);
    } catch (err) {
      ownerError = err;
    }
    assert(Boolean(ownerError), 'Owner cannot delete account while owning a workspace (blocked).');
    assert(ownerError && ownerError.statusCode === 400, 'Blocked with 400 error status.');

    // Regular member can delete account
    const memberDeleteRes = await UserService.deleteAccount(memberId);
    assert(memberDeleteRes && memberDeleteRes.success, 'Regular user can delete their account.');

    const [remainingUser] = await connection.query(`SELECT id FROM users WHERE id = ?`, [memberId]);
    assert(remainingUser.length === 0, 'User record deleted from database.');

    // Cleanup
    console.log('\nCleaning up test settings data...');
    await connection.query(`DELETE FROM tasks WHERE id = ?`, [taskId]);
    await connection.query(`DELETE FROM project_statuses WHERE id = ?`, [statusId]);
    await connection.query(`DELETE FROM projects WHERE id = ?`, [projectId]);
    await connection.query(`DELETE FROM workspace_members WHERE workspace_id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM workspaces WHERE id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM users WHERE id = ?`, [ownerId]);
    assert(true, 'Test records cleaned up.');

  } catch (err) {
    console.error('\n[FATAL ERROR] Feature 11 QA failed:', err);
    failed++;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`   QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed === 0) {
    console.log('\n🎉 ALL CHECKS PASSED for Feature 11 (Settings & Data)!\n');
    process.exit(0);
  } else {
    console.error('\n❌ SOME CHECKS FAILED!\n');
    process.exit(1);
  }
}

runFeature11Tests();
