const express = require('express');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const ctrl = require('../Controllers/ProgressEngineController');

router.use(optionalProgressAuth);

router.get('/projects', ctrl.getAllProjectsProgress);
router.get('/projects/:projectId', ctrl.getProjectProgressDetail);
router.post('/projects/:projectId/recalculate', ctrl.recalculateProjectProgress);

module.exports = router;
