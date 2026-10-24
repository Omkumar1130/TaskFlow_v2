const express = require('express');
const CommentController = require('./comment.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');

const router = express.Router({ mergeParams: true });

router.use(authenticate);
router.use(requireWorkspaceMember);

// Task-nested comment routes: /api/v1/tasks/:taskId/comments
router.get(
  '/',
  requirePermission('comment:create'),
  CommentController.getComments
);

router.post(
  '/',
  requirePermission('comment:create'),
  CommentController.createComment
);

// Standalone comment routes: /api/v1/comments/:id
router.patch(
  '/:id',
  requirePermission('comment:edit'),
  CommentController.updateComment
);

router.delete(
  '/:id',
  requirePermission('comment:delete'),
  CommentController.deleteComment
);

module.exports = router;
