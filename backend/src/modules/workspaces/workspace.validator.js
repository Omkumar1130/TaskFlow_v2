const { body, param, query } = require('express-validator');

const createWorkspaceValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Workspace name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Workspace name must be between 2 and 100 characters.'),
];

const updateWorkspaceValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Workspace name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Workspace name must be between 2 and 100 characters.'),
];

const deleteWorkspaceValidator = [
  body('password')
    .notEmpty()
    .withMessage('Password is required to delete workspace.'),
  body('confirmName')
    .trim()
    .notEmpty()
    .withMessage('Workspace name confirmation is required.'),
];

const createInviteValidator = [
  body('role')
    .optional()
    .isIn(['Member', 'Admin'])
    .withMessage('Role must be either Member or Admin.'),
  body('email')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('isPublicLink')
    .optional()
    .isBoolean()
    .withMessage('isPublicLink must be a boolean.'),
];

const changeMemberRoleValidator = [
  body('role')
    .notEmpty()
    .withMessage('Role is required.')
    .isIn(['Admin', 'Member'])
    .withMessage('Role must be either Admin or Member.'),
];

const transferOwnershipValidator = [
  body('targetUserId')
    .notEmpty()
    .withMessage('Target user ID is required.')
    .isInt({ min: 1 })
    .withMessage('Invalid target user ID.'),
  body('password')
    .notEmpty()
    .withMessage('Password is required to transfer ownership.'),
];

const acceptTransferValidator = [
  body('token')
    .trim()
    .notEmpty()
    .withMessage('Transfer token is required.'),
];

module.exports = {
  createWorkspaceValidator,
  updateWorkspaceValidator,
  deleteWorkspaceValidator,
  createInviteValidator,
  changeMemberRoleValidator,
  transferOwnershipValidator,
  acceptTransferValidator,
};
