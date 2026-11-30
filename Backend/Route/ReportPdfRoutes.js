const express = require('express');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const ctrl = require('../Controllers/ReportPdfController');

router.use(optionalProgressAuth);

router.get('/reports/:id/pdf', ctrl.downloadDailyReportPdf);
router.get('/weekly-reports/:id/pdf', ctrl.downloadWeeklyReportPdf);
router.get('/projects/:projectId/progress-summary/pdf', ctrl.downloadProjectSummaryPdf);

module.exports = router;
