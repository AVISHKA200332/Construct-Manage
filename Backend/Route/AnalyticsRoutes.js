const express = require('express');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const ctrl = require('../Controllers/AnalyticsController');

router.use(optionalProgressAuth);

router.get('/overview', ctrl.getOverview);
router.get('/project-progress', ctrl.getProjectProgressSeries);
router.get('/weekly-progress', ctrl.getWeeklyProgressTrend);
router.get('/task-status', ctrl.getTaskStatusDistribution);
router.get('/monthly-reports', ctrl.getMonthlyReportActivity);

module.exports = router;
