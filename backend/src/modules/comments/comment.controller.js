const CommentService = require('./comment.service');
const { apiResponse } = require('../../utils/apiResponse');

class CommentController {
  async getComments(req, res, next) {
    try {
      const { taskId } = req.params;
      const comments = await CommentService.getCommentsByTaskId(taskId, req.workspace.id);
      return apiResponse.success(res, 200, comments);
    } catch (err) {
      next(err);
    }
  }

  async createComment(req, res, next) {
    try {
      const { taskId } = req.params;
      const { content } = req.body;
      const comment = await CommentService.createComment({
        taskId,
        workspaceId: req.workspace.id,
        userId: req.user.id,
        userRole: req.membership.role,
        content,
      });
      return apiResponse.success(res, 201, comment);
    } catch (err) {
      next(err);
    }
  }

  async updateComment(req, res, next) {
    try {
      const { id } = req.params;
      const { content } = req.body;
      const updated = await CommentService.updateComment({
        commentId: id,
        workspaceId: req.workspace.id,
        userId: req.user.id,
        content,
      });
      return apiResponse.success(res, 200, updated);
    } catch (err) {
      next(err);
    }
  }

  async deleteComment(req, res, next) {
    try {
      const { id } = req.params;
      const result = await CommentService.deleteComment({
        commentId: id,
        workspaceId: req.workspace.id,
        userId: req.user.id,
        userRole: req.membership.role,
      });
      return apiResponse.success(res, 200, result);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new CommentController();
