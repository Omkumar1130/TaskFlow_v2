const CommentRepository = require('./comment.repository');
const ActivityService = require('../activity/activity.service');
const NotificationService = require('../notifications/notification.service');
const pool = require('../../config/db');
const AppError = require('../../utils/AppError');

class CommentService {
  async getCommentsByTaskId(taskId, workspaceId) {
    // Verify task belongs to workspace
    const [tasks] = await pool.query(
      `SELECT id FROM tasks WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL`,
      [taskId, workspaceId]
    );
    if (tasks.length === 0) {
      throw new AppError(404, 'Task not found in this workspace.');
    }

    return CommentRepository.findByTaskId(taskId);
  }

  async createComment({ taskId, workspaceId, userId, userRole, content }) {
    if (!content || !content.trim()) {
      throw new AppError(400, 'Comment content cannot be empty.');
    }

    // Get task and project info
    const [tasks] = await pool.query(
      `SELECT id, project_id, title, workspace_id FROM tasks WHERE id = ? AND workspace_id = ? AND deleted_at IS NULL`,
      [taskId, workspaceId]
    );
    if (tasks.length === 0) {
      throw new AppError(404, 'Task not found in this workspace.');
    }
    const task = tasks[0];

    // Fetch author details
    const [authors] = await pool.query(`SELECT full_name FROM users WHERE id = ?`, [userId]);
    const authorName = authors[0]?.full_name || 'Team member';

    // Insert comment
    const comment = await CommentRepository.createComment({
      taskId,
      userId,
      content: content.trim(),
    });

    // Parse @mentions
    // Matches @Name or @email or @username
    const mentionMatches = content.match(/@([a-zA-Z0-9._-]+)/g) || [];
    if (mentionMatches.length > 0) {
      const handles = mentionMatches.map((m) => m.substring(1).toLowerCase());

      // Query workspace members matching full_name, email, or handle
      const [members] = await pool.query(
        `SELECT u.id, u.full_name, u.email
         FROM workspace_members wm
         JOIN users u ON wm.user_id = u.id
         WHERE wm.workspace_id = ?`,
        [workspaceId]
      );

      const notifiedUserIds = new Set();
      for (const member of members) {
        const namePart = member.full_name.toLowerCase().replace(/\s+/g, '');
        const emailPrefix = member.email.toLowerCase().split('@')[0];

        const isMentioned = handles.some(
          (h) => namePart.includes(h) || emailPrefix === h || member.email.toLowerCase() === h
        );

        if (isMentioned && member.id !== userId && !notifiedUserIds.has(member.id)) {
          notifiedUserIds.add(member.id);
          try {
            await NotificationService.notifyMention({
              workspaceId,
              userId: member.id,
              actorId: userId,
              actorName: authorName,
              taskTitle: task.title,
              taskId: task.id,
              projectId: task.project_id,
            });
          } catch (notifErr) {
            console.error('[Notification Error] Failed to send mention notification:', notifErr);
          }
        }
      }
    }

    // Log Activity
    try {
      await ActivityService.log({
        workspaceId,
        projectId: task.project_id,
        taskId: task.id,
        userId,
        action: 'COMMENT_ADDED',
        details: { commentId: comment.id, authorName },
      });
    } catch (logErr) {
      console.error('[Activity Log Error] Failed to record comment activity:', logErr);
    }

    return comment;
  }

  async updateComment({ commentId, workspaceId, userId, content }) {
    if (!content || !content.trim()) {
      throw new AppError(400, 'Comment content cannot be empty.');
    }

    const comment = await CommentRepository.findById(commentId);
    if (!comment) {
      throw new AppError(404, 'Comment not found.');
    }

    if (comment.user_id !== userId) {
      throw new AppError(403, 'You can only edit your own comments.');
    }

    if (comment.deleted_at) {
      throw new AppError(400, 'Cannot edit a deleted comment.');
    }

    return CommentRepository.updateComment(commentId, content.trim());
  }

  async deleteComment({ commentId, workspaceId, userId, userRole }) {
    const comment = await CommentRepository.findById(commentId);
    if (!comment) {
      throw new AppError(404, 'Comment not found.');
    }

    const isAuthor = comment.user_id === userId;
    const isModerator = ['Owner', 'Admin'].includes(userRole);

    if (!isAuthor && !isModerator) {
      throw new AppError(403, 'You do not have permission to delete this comment.');
    }

    const byModerator = !isAuthor && isModerator;
    const deletedComment = await CommentRepository.softDelete(commentId, { byModerator });

    // Log Activity
    try {
      // Find task to get project_id
      const [tasks] = await pool.query(`SELECT project_id FROM tasks WHERE id = ?`, [comment.task_id]);
      await ActivityService.log({
        workspaceId,
        projectId: tasks[0]?.project_id || null,
        taskId: comment.task_id,
        userId,
        action: byModerator ? 'COMMENT_MODERATED' : 'COMMENT_DELETED',
        details: { commentId },
      });
    } catch (logErr) {
      console.error('[Activity Log Error] Failed to record comment deletion activity:', logErr);
    }

    return deletedComment;
  }
}

module.exports = new CommentService();
