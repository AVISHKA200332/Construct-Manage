const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const ctrl = require('../Controllers/WeeklyReportController');

router.use(optionalProgressAuth);

const generateValidation = [
  body('projectId').trim().notEmpty().withMessage('Project is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('plannedProgress')
    .optional({ nullable: true, checkFalsy: true })
    .isFloat({ min: 0, max: 100 })
    .withMessage('Planned progress must be between 0 and 100'),
];

router.post('/generate', generateValidation, ctrl.generateWeeklyReport);
router.get('/', ctrl.listWeeklyReports);
router.get('/:id', ctrl.getWeeklyReportById);

module.exports = router;
