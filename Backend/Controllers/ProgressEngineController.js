const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const integrationService = require('../services/integrationService');
const progressEngine = require('../services/progressEngine');

async function buildProjectBreakdown(project, mode = 'weighted', taskOverrides = null) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [tasksRes, recentReports] = await Promise.all([
    integrationService.getTasks(project.id),
    ProgressReport.find({
      projectId: String(project.id),
      reportDate: { $gte: sevenDaysAgo },
    }).lean(),
  ]);

  const reportIds = recentReports.map((r) => r._id);
  const recentActivities = reportIds.length
    ? await ReportActivity.find({ reportId: { $in: reportIds } }).lean()
    : [];

  let tasks = tasksRes.tasks || [];
  if (Array.isArray(taskOverrides) && taskOverrides.length > 0) {
    const overrideMap = new Map(taskOverrides.map((o) => [String(o.id), o]));
    tasks = tasks.map((t) => {
      const ov = overrideMap.get(String(t.id));
      if (!ov) return t;
      return {
        ...t,
        status: ov.status || t.status,
        progress:
          ov.progress !== undefined ? Number(ov.progress) : t.progress,
        weight: ov.weight !== undefined ? Number(ov.weight) : t.weight,
      };
    });
  }

  const breakdown = progressEngine.calculateProjectProgressBreakdown({
    tasks,
    activities: recentActivities,
    dailyReports: recentReports,
    mode,
  });

  return {
    projectId: project.id,
    projectCode: project.projectId,
    projectName: project.name,
    projectStatus: project.status,
    plannedProgress: project.plannedProgress ?? 50,
    isSampleData: Boolean(project.isSampleData || tasksRes.isSampleData),
    recentReportsCount: recentReports.length,
    ...breakdown,
  };
}

/**
 * GET /api/progress-engine/projects?mode=weighted|simple
 */
exports.getAllProjectsProgress = async (req, res) => {
  try {
    const mode = req.query.mode === 'simple' ? 'simple' : 'weighted';
    const { projects, isSampleData } = await integrationService.getProjects();

    const summaries = await Promise.all(
      projects.map((p) => buildProjectBreakdown(p, mode))
    );

    return res.status(200).json({
      success: true,
      calculationMode: mode,
      isSampleData,
      projects: summaries,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate project progress metrics',
      error: err.message,
    });
  }
};

/**
 * GET /api/progress-engine/projects/:projectId?mode=weighted|simple
 */
exports.getProjectProgressDetail = async (req, res) => {
  try {
    const { projectId } = req.params;
    const mode = req.query.mode === 'simple' ? 'simple' : 'weighted';

    const project = await integrationService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const breakdown = await buildProjectBreakdown(project, mode);
    return res.status(200).json({
      success: true,
      ...breakdown,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate project progress breakdown',
      error: err.message,
    });
  }
};

/**
 * POST /api/progress-engine/projects/:projectId/recalculate
 * Recalculates project, task, and weekly progress (and syncs Member 1 Project.completion when persisted).
 */
exports.recalculateProjectProgress = async (req, res) => {
  try {
    const { projectId } = req.params;
    const mode = req.body?.mode === 'simple' ? 'simple' : 'weighted';
    const taskOverrides = Array.isArray(req.body?.taskOverrides)
      ? req.body.taskOverrides
      : null;

    const project = await integrationService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const breakdown = await buildProjectBreakdown(project, mode, taskOverrides);
    const syncResult = await progressEngine.syncProjectCompletionIfPersisted(
      project.id,
      breakdown.projectCompletionPercentage
    );

    // Update progress snapshots on any non-sample daily reports for this project if no overrides
    if (!taskOverrides) {
      await ProgressReport.updateMany(
        { projectId: String(project.id) },
        {
          $set: {
            'progressSnapshot.projectCompletionPercentage':
              breakdown.projectCompletionPercentage,
          },
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Progress recalculated successfully',
      syncResult,
      ...breakdown,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to recalculate project progress',
      error: err.message,
    });
  }
};
