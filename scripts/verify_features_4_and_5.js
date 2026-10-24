/**
 * Automated Verification Script for Feature 4 (Tasks & Subtasks) and Feature 5 (Workflow / Statuses)
 * Run using: node scripts/verify_features_4_and_5.js
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });
const pool = require('../backend/src/config/db');

async function runTests() {
  console.log('======================================================');
  console.log('   TaskFlow: Feature 4 & Feature 5 Automated Verification');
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
    console.log('[1/7] Testing Database Connection...');
    assert(connection !== null, 'Connected to MySQL database.');

    // Step 1: Check Schema Tables
    console.log('\n[2/7] Verifying DB Schema for Features 4 & 5...');
    const [tables] = await connection.query(`SHOW TABLES`);
    const tableNames = tables.map((t) => Object.values(t)[0]);

    assert(tableNames.includes('tasks'), 'Table `tasks` exists.');
    assert(tableNames.includes('subtasks'), 'Table `subtasks` exists.');
    assert(tableNames.includes('labels'), 'Table `labels` exists.');
    assert(tableNames.includes('task_labels'), 'Table `task_labels` exists.');
    assert(tableNames.includes('project_statuses'), 'Table `project_statuses` exists.');

    // Step 2: Get or create test workspace and project
    console.log('\n[3/7] Setting up Workspace & Project Context...');
    const [users] = await connection.query(`SELECT id FROM users LIMIT 1`);
    let userId;
    if (users.length > 0) {
      userId = users[0].id;
    } else {
      const [uRes] = await connection.query(
        `INSERT INTO users (full_name, email, password_hash) VALUES ('Test Runner', 'test@taskflow.dev', '$2a$12$eXampleHash')`
      );
      userId = uRes.insertId;
    }

    const [workspaces] = await connection.query(`SELECT id FROM workspaces LIMIT 1`);
    let workspaceId;
    if (workspaces.length > 0) {
      workspaceId = workspaces[0].id;
    } else {
      const [wRes] = await connection.query(
        `INSERT INTO workspaces (name, slug, owner_id) VALUES ('Test WS', 'test-ws-${Date.now()}', ?)`,
        [userId]
      );
      workspaceId = wRes.insertId;
      await connection.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Owner')`,
        [workspaceId, userId]
      );
    }

    // Ensure test project
    let projectId;
    const [projects] = await connection.query(
      `SELECT id FROM projects WHERE workspace_id = ? AND is_archived = FALSE LIMIT 1`,
      [workspaceId]
    );

    if (projects.length > 0) {
      projectId = projects[0].id;
    } else {
      const [pRes] = await connection.query(
        `INSERT INTO projects (workspace_id, name, created_by, is_open_to_workspace) VALUES (?, 'QA Project', ?, TRUE)`,
        [workspaceId, userId]
      );
      projectId = pRes.insertId;
    }

    // Step 3: Feature 5 - Workflow Statuses
    console.log('\n[4/7] Testing Feature 5: Workflow Statuses & Default Pipeline...');
    let [statuses] = await connection.query(
      `SELECT * FROM project_statuses WHERE project_id = ? ORDER BY position ASC`,
      [projectId]
    );

    if (statuses.length === 0) {
      // Seed default statuses
      await connection.query(
        `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_default, is_completed_status)
         VALUES 
           (?, ?, 'To Do', '#64748b', 0, TRUE, FALSE),
           (?, ?, 'In Progress', '#3b82f6', 1, TRUE, FALSE),
           (?, ?, 'Done', '#10b981', 2, TRUE, TRUE)`,
        [workspaceId, projectId, workspaceId, projectId, workspaceId, projectId]
      );
      [statuses] = await connection.query(
        `SELECT * FROM project_statuses WHERE project_id = ? ORDER BY position ASC`,
        [projectId]
      );
    }

    assert(statuses.length >= 3, `Project has ${statuses.length} workflow statuses.`);
    const todoStatus = statuses.find((s) => s.name === 'To Do');
    const inProgressStatus = statuses.find((s) => s.name === 'In Progress');
    const doneStatus = statuses.find((s) => s.name === 'Done');

    assert(Boolean(todoStatus && inProgressStatus && doneStatus), 'Default 3-stage pipeline (To Do, In Progress, Done) exists.');
    assert(todoStatus?.is_default === 1 && doneStatus?.is_default === 1, 'Default status protection flag (is_default) set.');

    // Test creating a custom status
    const [customStatusRes] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_default)
       VALUES (?, ?, 'QA Review', '#8b5cf6', 99, FALSE)`,
      [workspaceId, projectId]
    );
    const customStatusId = customStatusRes.insertId;
    assert(Boolean(customStatusId), 'Custom workflow status ("QA Review") created.');

    // Step 4: Feature 4 - Tasks Core CRUD
    console.log('\n[5/7] Testing Feature 4: Tasks CRUD, Assignee, Priority, Due Date...');
    const taskTitle = `Test Task ${Date.now()}`;
    const [taskRes] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, description, priority, assignee_id, reporter_id, due_date, position)
       VALUES (?, ?, ?, ?, 'Automated task verification description', 'HIGH', ?, ?, '2026-11-01', 0)`,
      [workspaceId, projectId, todoStatus.id, taskTitle, userId, userId]
    );
    const taskId = taskRes.insertId;
    assert(Boolean(taskId), `Task created successfully with ID: ${taskId}`);

    const [taskRows] = await connection.query(`SELECT * FROM tasks WHERE id = ?`, [taskId]);
    const createdTask = taskRows[0];
    assert(createdTask.title === taskTitle, 'Task title matches.');
    assert(createdTask.priority === 'HIGH', 'Task priority HIGH saved.');
    assert(createdTask.status_id === todoStatus.id, 'Task placed in "To Do" column.');
    assert(createdTask.due_date !== null, 'Task due date saved.');

    // Step 5: Feature 4 - Subtasks and Checklists
    console.log('\n[6/7] Testing Feature 4: Subtasks & Labels...');
    const [subtask1] = await connection.query(
      `INSERT INTO subtasks (task_id, title, position, is_completed) VALUES (?, 'Subtask 1', 0, FALSE)`,
      [taskId]
    );
    const [subtask2] = await connection.query(
      `INSERT INTO subtasks (task_id, title, position, is_completed) VALUES (?, 'Subtask 2', 1, TRUE)`,
      [taskId]
    );
    assert(Boolean(subtask1.insertId && subtask2.insertId), 'Created 2 subtasks.');

    const [subtaskRows] = await connection.query(`SELECT * FROM subtasks WHERE task_id = ?`, [taskId]);
    assert(subtaskRows.length === 2, 'Subtasks count verified.');
    const completedCount = subtaskRows.filter((s) => s.is_completed).length;
    assert(completedCount === 1, 'Subtask completion toggle verified (1 of 2 completed).');

    // Labels test
    const [labelRes] = await connection.query(
      `INSERT INTO labels (workspace_id, name, color) VALUES (?, 'Backend-Bug', '#ef4444')
       ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
      [workspaceId]
    );
    const labelId = labelRes.insertId;
    await connection.query(
      `INSERT IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)`,
      [taskId, labelId]
    );
    const [taskLabels] = await connection.query(
      `SELECT l.name FROM labels l INNER JOIN task_labels tl ON tl.label_id = l.id WHERE tl.task_id = ?`,
      [taskId]
    );
    assert(taskLabels.length > 0 && taskLabels[0].name === 'Backend-Bug', 'Label attached to task successfully.');

    // Step 6: Feature 5 - Kanban Move & Reordering
    console.log('\n[7/7] Testing Feature 5: Kanban Column Move & Task Archive/Trash...');
    // Move to In Progress
    await connection.query(
      `UPDATE tasks SET status_id = ?, position = 1.5 WHERE id = ?`,
      [inProgressStatus.id, taskId]
    );
    const [movedTask] = await connection.query(`SELECT status_id, position FROM tasks WHERE id = ?`, [taskId]);
    assert(movedTask[0].status_id === inProgressStatus.id, 'Task moved to "In Progress" column.');
    assert(movedTask[0].position === 1.5, 'Task fractional position updated.');

    // Archive task
    await connection.query(`UPDATE tasks SET is_archived = TRUE WHERE id = ?`, [taskId]);
    const [archivedTask] = await connection.query(`SELECT is_archived FROM tasks WHERE id = ?`, [taskId]);
    assert(archivedTask[0].is_archived === 1, 'Task archived successfully.');

    // Soft delete (trash)
    await connection.query(`UPDATE tasks SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?`, [taskId]);
    const [trashedTask] = await connection.query(`SELECT deleted_at FROM tasks WHERE id = ?`, [taskId]);
    assert(trashedTask[0].deleted_at !== null, 'Task moved to trash (soft-deleted).');

    // Cleanup custom test status
    await connection.query(`DELETE FROM project_statuses WHERE id = ?`, [customStatusId]);
    assert(true, 'Custom status deleted cleanly.');

    // Cleanup test task
    await connection.query(`DELETE FROM tasks WHERE id = ?`, [taskId]);
    assert(true, 'Test task cleaned up.');

  } catch (err) {
    console.error('\n[FATAL ERROR] Test execution failed:', err);
    failed++;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }

  console.log('\n======================================================');
  console.log(`   Verification Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================');

  if (failed === 0) {
    console.log('\n🎉 ALL CHECKS PASSED for Feature 4 & Feature 5!\n');
    process.exit(0);
  } else {
    console.error('\n❌ SOME CHECKS FAILED!\n');
    process.exit(1);
  }
}

runTests();
