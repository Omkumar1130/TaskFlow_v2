const express = require('express');
const UserController = require('./user.controller');
const authenticate = require('../../middlewares/auth.middleware');

const router = express.Router();

router.use(authenticate); // All user profile routes require authentication

router.get('/profile', UserController.getProfile);
router.patch('/profile', UserController.updateProfile);
router.delete('/account', UserController.deleteAccount);

module.exports = router;
