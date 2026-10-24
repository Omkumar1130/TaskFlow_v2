const express = require('express');
const SearchController = require('./search.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');
const { requirePermission } = require('../../middlewares/rbac.middleware');

const router = express.Router();

router.use(authenticate);
router.use(requireWorkspaceMember);

router.get(
  '/',
  requirePermission('search:global'),
  SearchController.globalSearch
);

module.exports = router;
