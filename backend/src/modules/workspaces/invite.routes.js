const express = require('express');
const router = express.Router();
const WorkspaceController = require('./workspace.controller');
const authenticate = require('../../middlewares/auth.middleware');

// Public preview of invite info (validates token existence, expiration, and status)
router.get('/:token', WorkspaceController.getInviteDetails);

// Accept invite (requires authentication)
router.post('/:token/accept', authenticate, WorkspaceController.acceptInvite);

module.exports = router;
