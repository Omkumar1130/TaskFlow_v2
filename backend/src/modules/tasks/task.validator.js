const { body, param } = require('express-validator');

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required.')
    .isLength({ min: 1, max: 255 })
    .withMessage('Task title must be between 1 and 255 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
  body('status_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Status ID must be a valid integer.')
    .toInt(),
  body('priority')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .withMessage('Priority must be one of: LOW, MEDIUM, HIGH, URGENT.'),
  body('assignee_id')
    .optional({ nullable: true })
    .isInt({ min: 1 })
    .withMessage('Assignee ID must be a valid user integer.')
    .toInt(),
  body('due_date')
    .optional({ nullable: true })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Due date must be in YYYY-MM-DD format.'),
];

const updateTaskValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty.')
    .isLength({ min: 1, max: 255 })
    .withMessage('Task title must be between 1 and 255 characters.'),
  body('description')
    .optional({ nullable: true })
    .trim(),
  body('status_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Status ID must be a valid integer.')
    .toInt(),
  body('priority')
    .optional()
    .isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT'])
    .withMessage('Priority must be one of: LOW, MEDIUM, HIGH, URGENT.'),
  body('assignee_id')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === '') return true;
      if (!Number.isInteger(Number(val)) || Number(val) <= 0) {
        throw new Error('Assignee ID must be a valid user integer or null.');
      }
      return true;
    }),
  body('due_date')
    .optional({ nullable: true })
    .custom((val) => {
      if (val === null || val === '') return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        throw new Error('Due date must be in YYYY-MM-DD format.');
      }
      return true;
    }),
  body('position')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Position must be a non-negative number.')
    .toFloat(),
];

const reorderTasksValidator = [
  body('tasks')
    .isArray({ min: 1 })
    .withMessage('Tasks array is required and must not be empty.'),
  body('tasks.*.id')
    .isInt({ min: 1 })
    .withMessage('Task ID must be a valid positive integer.'),
  body('tasks.*.position')
    .isFloat({ min: 0 })
    .withMessage('Task position must be a non-negative number.'),
  body('tasks.*.status_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Status ID must be a valid positive integer.'),
];

const createSubtaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Subtask title is required.')
    .isLength({ min: 1, max: 255 })
    .withMessage('Subtask title must be between 1 and 255 characters.'),
];

const updateSubtaskValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Subtask title cannot be empty.')
    .isLength({ min: 1, max: 255 }),
  body('is_completed')
    .optional()
    .isBoolean()
    .withMessage('is_completed must be a boolean.')
    .toBoolean(),
  body('position')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Position must be a non-negative integer.')
    .toInt(),
];

module.exports = {
  createTaskValidator,
  updateTaskValidator,
  reorderTasksValidator,
  createSubtaskValidator,
  updateSubtaskValidator,
};
