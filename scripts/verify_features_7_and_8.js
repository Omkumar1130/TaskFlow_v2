/**
 * Automated Verification Script for Feature 7 (Collaboration) and Feature 8 (Notifications)
 * Run using: node scripts/verify_features_7_and_8.js
 */

const path = require('path');
require(path.join(__dirname, '../backend/node_modules/dotenv')).config({ path: path.join(__dirname, '../backend/.env') });
const pool = require('../backend/src/config/db');
const CommentService = require('../backend/src/modules/comments/comment.service');
const NotificationService = require('../backend/src/modules/notifications/notification.service');
const ActivityService = require('../backend/src/modules/activity/activity.service');

async function runFeatures7And8Tests() {
  console.log('================================================================');
  console.log('  TaskFlow: Feature 7 & 8 (Collaboration & Notifications) QA');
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

    // Step 1: Context setup
    console.log('[1/5] Setting up test users, workspace, and task...');
    const [uRes1] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('Collab Author', 'author_${Date.now()}@taskflow.dev', 'hash')`
    );
    const authorId = uRes1.insertId;

    const [uRes2] = await connection.query(
      `INSERT INTO users (full_name, email, password_hash) VALUES ('Collab Target', 'target_${Date.now()}@taskflow.dev', 'hash')`
    );
    const targetUserId = uRes2.insertId;

    const [wRes] = await connection.query(
      `INSERT INTO workspaces (name, slug, owner_id) VALUES ('Collab Workspace ${Date.now()}', 'collab-${Date.now()}', ?)`,
      [authorId]
    );
    const workspaceId = wRes.insertId;

    // Add targetUser as member
    await connection.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Member')`,
      [workspaceId, targetUserId]
    );
    await connection.query(
      `INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (?, ?, 'Owner')`,
      [workspaceId, authorId]
    );

    // Create project
    const [pRes] = await connection.query(
      `INSERT INTO projects (workspace_id, name, created_by, is_open_to_workspace)
       VALUES (?, 'Collab Test Project', ?, TRUE)`,
      [workspaceId, authorId]
    );
    const projectId = pRes.insertId;

    // Create status
    const [sRes] = await connection.query(
      `INSERT INTO project_statuses (workspace_id, project_id, name, color, position, is_default)
       VALUES (?, ?, 'Todo', '#6366f1', 0, TRUE)`,
      [workspaceId, projectId]
    );
    const statusId = sRes.insertId;

    // Create task
    const [tRes] = await connection.query(
      `INSERT INTO tasks (workspace_id, project_id, status_id, title, reporter_id, position)
       VALUES (?, ?, ?, 'Collaboration Feature Task', ?, 0)`,
      [workspaceId, projectId, statusId, authorId]
    );
    const taskId = tRes.insertId;

    // Step 2: Test Comments and @mentions
    console.log('\n[2/5] Testing Comment creation with @mentions...');
    const commentContent = `Hey @CollabTarget please review this task! Important details here.`;
    const createdComment = await CommentService.createComment({
      taskId,
      workspaceId,
      userId: authorId,
      userRole: 'Owner',
      content: commentContent,
    });

    assert(createdComment && createdComment.id, 'Comment created successfully.');
    assert(createdComment.content === commentContent, 'Comment content saved accurately.');

    // Step 3: Test Notification Dispatch for @mention
    console.log('\n[3/5] Testing Mention Notification dispatch...');
    const targetNotifications = await NotificationService.getNotifications(targetUserId, { limit: 10 });
    assert(targetNotifications.length > 0, 'Target user received an in-app notification.');
    const mentionNotif = targetNotifications.find((n) => n.type === 'MENTION');
    assert(Boolean(mentionNotif), 'Notification type is MENTION.');
    assert(mentionNotif.title.includes('mentioned you'), 'Notification title accurately identifies mention.');

    // Test unread count
    const unreadCount = await NotificationService.getUnreadCount(targetUserId);
    assert(unreadCount === 1, 'Unread count is 1 for target user.');

    // Test mark as read
    await NotificationService.markAsRead(mentionNotif.id, targetUserId);
    const unreadAfter = await NotificationService.getUnreadCount(targetUserId);
    assert(unreadAfter === 0, 'Unread count is 0 after marking notification as read.');

    // Step 4: Test Soft Delete & Moderation of Comments
    console.log('\n[4/5] Testing Comment soft-delete and moderation...');
    const moderatedComment = await CommentService.deleteComment({
      commentId: createdComment.id,
      workspaceId,
      userId: authorId,
      userRole: 'Owner',
    });
    assert(moderatedComment.deleted_at !== null, 'Comment deleted_at is set (soft delete).');

    const taskComments = await CommentService.getCommentsByTaskId(taskId, workspaceId);
    assert(taskComments.length === 1, 'Soft deleted comment remains in list for audit/thread continuity.');
    assert(taskComments[0].is_deleted === true, 'Comment is flagged as is_deleted: true.');
    assert(
      taskComments[0].content.includes('deleted'),
      'Deleted comment text is redacted with placeholder.'
    );

    // Step 5: Test Activity Logs
    console.log('\n[5/5] Testing Activity stream recording...');
    const taskActivities = await ActivityService.getTaskActivities(taskId);
    assert(taskActivities.length >= 2, 'Activity log contains events for task (comment added + deleted).');
    const actions = taskActivities.map((a) => a.action);
    assert(actions.includes('COMMENT_ADDED'), 'Activity stream recorded COMMENT_ADDED.');
    assert(actions.includes('COMMENT_DELETED'), 'Activity stream recorded COMMENT_DELETED.');

    // Test Notification Preferences
    const prefs = await NotificationService.getPreferences(targetUserId);
    assert(prefs.notify_mentions === true, 'Default notify_mentions preference is true.');
    const updatedPrefs = await NotificationService.updatePreferences(targetUserId, { notify_mentions: false });
    assert(updatedPrefs.notify_mentions === false, 'Notification preferences updated successfully.');

    // Cleanup
    console.log('\nCleaning up test collaboration data...');
    await connection.query(`DELETE FROM notifications WHERE workspace_id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM activity_logs WHERE workspace_id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM comments WHERE task_id = ?`, [taskId]);
    await connection.query(`DELETE FROM tasks WHERE id = ?`, [taskId]);
    await connection.query(`DELETE FROM project_statuses WHERE id = ?`, [statusId]);
    await connection.query(`DELETE FROM projects WHERE id = ?`, [projectId]);
    await connection.query(`DELETE FROM workspace_members WHERE workspace_id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM workspaces WHERE id = ?`, [workspaceId]);
    await connection.query(`DELETE FROM notification_preferences WHERE user_id IN (?, ?)`, [authorId, targetUserId]);
    await connection.query(`DELETE FROM users WHERE id IN (?, ?)`, [authorId, targetUserId]);
    assert(true, 'Test records cleaned up.');

  } catch (err) {
    console.error('\n[FATAL ERROR] Collaboration/Notification QA failed:', err);
    failed++;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }

  console.log('\n================================================================');
  console.log(`   QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');

  if (failed === 0) {
    console.log('\n🎉 ALL CHECKS PASSED for Feature 7 & Feature 8!\n');
    process.exit(0);
  } else {
    console.error('\n❌ SOME CHECKS FAILED!\n');
    process.exit(1);
  }
}

runFeatures7And8Tests();
