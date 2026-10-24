const express = require('express');
const DashboardController = require('./dashboard.controller');
const TaskController = require('../tasks/task.controller');
const authenticate = require('../../middlewares/auth.middleware');
const { requireWorkspaceMember } = require('../../middlewares/workspace.middleware');

const router = express.Router();

router.use(authenticate);
router.use(requireWorkspaceMember);

router.get('/overview', DashboardController.getOverview);
router.get('/my-tasks', TaskController.getMyTasks);

module.exports = router;
