const express = require('express');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const integrationService = require('../services/integrationService');

router.use(optionalProgressAuth);

/**
 * GET /api/integration/projects
 * Returns projects from Member 1 (ProjectModel) or clearly marked sample projects.
 */
router.get('/projects', async (req, res) => {
  try {
    const result = await integrationService.getProjects();
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to load integration projects',
      error: err.message,
    });
  }
});

/**
 * GET /api/integration/tasks?projectId=...
 * Returns tasks from Member 2 (TaskModel) or clearly marked sample tasks.
 */
router.get('/tasks', async (req, res) => {
  try {
    const { projectId } = req.query;
    const result = await integrationService.getTasks(projectId || null);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to load integration tasks',
      error: err.message,
    });
  }
});

/**
 * GET /api/integration/context?projectId=...
 * Combined readiness payload (Projects + Tasks + Materials/Expenses summary).
 */
router.get('/context', async (req, res) => {
  try {
    const { projectId } = req.query;
    const [projectsData, tasksData, expensesData] = await Promise.all([
      integrationService.getProjects(),
      integrationService.getTasks(projectId || null),
      integrationService.getMaterialsAndExpensesSummary(projectId || null),
    ]);

    res.status(200).json({
      success: true,
      projects: projectsData.projects,
      tasks: tasksData.tasks,
      materialsAndExpenses: expensesData,
      sources: {
        projects: projectsData.source,
        tasks: tasksData.source,
        materialsAndExpenses: expensesData.source,
      },
      hasSampleData:
        projectsData.isSampleData ||
        tasksData.isSampleData ||
        expensesData.isSampleData,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to load integration context',
      error: err.message,
    });
  }
});

module.exports = router;
