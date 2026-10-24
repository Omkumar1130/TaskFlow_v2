const { body, param } = require('express-validator');

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required.')
    .isLength({ min: 1, max: 100 })
    .withMessage('Project name must be between 1 and 100 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters.'),
  body('color')
    .optional()
    .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    .withMessage('Color must be a valid hex code (e.g., #4f46e5).'),
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon identifier cannot exceed 50 characters.'),
  body('is_open_to_workspace')
    .optional()
    .isBoolean()
    .withMessage('is_open_to_workspace must be a boolean.')
    .toBoolean(),
];

const updateProjectValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Project name cannot be empty.')
    .isLength({ min: 1, max: 100 })
    .withMessage('Project name must be between 1 and 100 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters.'),
  body('color')
    .optional()
    .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    .withMessage('Color must be a valid hex code (e.g., #4f46e5).'),
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Icon identifier cannot exceed 50 characters.'),
  body('is_open_to_workspace')
    .optional()
    .isBoolean()
    .withMessage('is_open_to_workspace must be a boolean.')
    .toBoolean(),
];

const addMemberValidator = [
  body('userId')
    .notEmpty()
    .withMessage('User ID is required.')
    .isInt({ min: 1 })
    .withMessage('User ID must be a valid positive integer.')
    .toInt(),
];

const createStatusValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Status name is required.')
    .isLength({ min: 1, max: 50 })
    .withMessage('Status name must be between 1 and 50 characters.'),
  body('color')
    .optional()
    .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    .withMessage('Color must be a valid hex code.'),
  body('position')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Position must be a non-negative integer.')
    .toInt(),
  body('is_completed_status')
    .optional()
    .isBoolean()
    .withMessage('is_completed_status must be a boolean.')
    .toBoolean(),
];

const updateStatusValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Status name cannot be empty.')
    .isLength({ min: 1, max: 50 })
    .withMessage('Status name must be between 1 and 50 characters.'),
  body('color')
    .optional()
    .matches(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
    .withMessage('Color must be a valid hex code.'),
  body('is_completed_status')
    .optional()
    .isBoolean()
    .withMessage('is_completed_status must be a boolean.')
    .toBoolean(),
];

const reorderStatusesValidator = [
  body('statuses')
    .isArray({ min: 1 })
    .withMessage('Statuses array is required and must not be empty.'),
  body('statuses.*.id')
    .isInt({ min: 1 })
    .withMessage('Status ID must be a valid positive integer.'),
  body('statuses.*.position')
    .isInt({ min: 0 })
    .withMessage('Status position must be a non-negative integer.'),
];

module.exports = {
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  createStatusValidator,
  updateStatusValidator,
  reorderStatusesValidator,
};
