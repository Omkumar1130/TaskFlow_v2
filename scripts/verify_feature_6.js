/**
 * Automated Verification Script for Feature 6 (Views & Global Search)
 * Run using: node scripts/verify_feature_6.js
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });
const pool = require('../backend/src/config/db');
const SearchService = require('../backend/src/modules/search/search.service');

async function runFeature6Tests() {
  console.log('======================================================');
  console.log('   TaskFlow: Feature 6 (Views & Search) Verification');
  console.log('======================================================\n');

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

    // Step 1: Context setup
    console.log('[1/4] Setting up test search records...');
    const [users] = await connection.query(`SELECT id FROM users LIMIT 1`);
    const userId = users[0].id;

    const [workspaces] = await connection.query(`SELECT id FROM workspaces LIMIT 1`);
    const workspaceId = workspaces[0].id;

    // Create a searchable project
    const projName = `Alpha Search Project ${Date.now()}`;
    const [pRes] = await connection.query(
      `INSERT INTO projects (workspace_id, name, description, created_by, is_open_to_workspace)
       VALUES (?, ?, 'Special searchable description query123', ?, TRUE)`,
      [workspaceId, projName, userId]
    );
    const projectId = pRes.insertId;

    // Create a default status
    const [sRes] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_default)
       VALUES (?, ?, 'Search Todo', '#64748b', 0, TRUE)`,
      [workspaceId, projectId]
    );
    const statusId = sRes.insertId;

    // Create searchable tasks
    const taskTitle1 = `Fix Search Algorithmic Performance ${Date.now()}`;
    const [tRes1] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, reporter_id, position)
       VALUES (?, ?, ?, ?, 'Optimize database indexing for fulltext', 'HIGH', ?, 0)`,
      [workspaceId, projectId, statusId, taskTitle1, userId]
    );

    const taskTitle2 = `Write Global Search UI Modal ${Date.now()}`;
    const [tRes2] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, reporter_id, position)
       VALUES (?, ?, ?, ?, 'Implement Ctrl+K shortcut and debounced inputs', 'URGENT', ?, 1)`,
      [workspaceId, projectId, statusId, taskTitle2, userId]
    );

    // Step 2: Test SearchService Global Search
    console.log('\n[2/4] Testing Global Search query matching...');
    const searchRes1 = await SearchService.globalSearch({
      workspaceId,
      userId,
      userRole: 'Owner',
      query: 'Alpha Search',
    });

    assert(searchRes1.projects.some((p) => p.id === projectId), 'Global search matched project by name.');

    const searchRes2 = await SearchService.globalSearch({
      workspaceId,
      userId,
      userRole: 'Owner',
      query: 'Algorithmic',
    });

    assert(searchRes2.tasks.some((t) => t.id === tRes1.insertId), 'Global search matched task by title.');

    const searchRes3 = await SearchService.globalSearch({
      workspaceId,
      userId,
      userRole: 'Owner',
      query: 'debounced',
    });

    assert(searchRes3.tasks.some((t) => t.id === tRes2.insertId), 'Global search matched task by description.');

    // Step 3: Test Security Isolation (Layer 6 & Layer 3)
    console.log('\n[3/4] Testing Search Security & Access Layer Isolation...');
    // Create another user not assigned to private project
    const [otherUserRes] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('External Member', 'ext@taskflow.dev', 'hash')`
    );
    const extUserId = otherUserRes.insertId;

    // Create private project
    const [privProjRes] = await connection.query(
      `INSERT INTO projects (workspace_id, name, created_by, is_open_to_workspace)
       VALUES (?, 'Secret Private Search Project', ?, FALSE)`,
      [workspaceId, userId]
    );
    const privProjectId = privProjRes.insertId;

    // Search as unassigned Member
    const memberSearch = await SearchService.globalSearch({
      workspaceId,
      userId: extUserId,
      userRole: 'Member',
      query: 'Secret Private',
    });

    assert(
      !memberSearch.projects.some((p) => p.id === privProjectId),
      'Private project is hidden (invisible) from unassigned member search results.'
    );

    // Step 4: Cleanup
    console.log('\n[4/4] Cleaning up test search data...');
    await connection.query(`DELETE FROM tasks WHERE id IN (?, ?)`, [tRes1.insertId, tRes2.insertId]);
    await connection.query(`DELETE FROM project_statuses WHERE id = ?`, [statusId]);
    await connection.query(`DELETE FROM projects WHERE id IN (?, ?)`, [projectId, privProjectId]);
    await connection.query(`DELETE FROM users WHERE id = ?`, [extUserId]);
    assert(true, 'Test records cleaned up.');

  } catch (err) {
    console.error('\n[FATAL ERROR] Search verification failed:', err);
    failed++;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }

  console.log('\n======================================================');
  console.log(`   Verification Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================');

  if (failed === 0) {
    console.log('\n🎉 ALL CHECKS PASSED for Feature 6 (Views & Global Search)!\n');
    process.exit(0);
  } else {
    console.error('\n❌ SOME CHECKS FAILED!\n');
    process.exit(1);
  }
}

runFeature6Tests();
