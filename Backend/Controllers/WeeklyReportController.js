const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const WeeklyReport = require('../Model/WeeklyReportModel');
const integrationService = require('../services/integrationService');
const progressEngine = require('../services/progressEngine');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const isMeaningfulText = (val) => {
  const s = String(val || '').trim();
  return s.length > 0 && !['none', 'n/a', 'nil', '-'].includes(s.toLowerCase());
};

/**
 * POST /api/weekly-reports/generate
 * Auto-generates a Weekly Progress Report from Daily Reports and Task data
 * for the chosen project and reporting week.
 */
exports.generateWeeklyReport = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { projectId, startDate, endDate, plannedProgress, customSummary } = req.body;

    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be on or after start date.',
      });
    }

    const project = await integrationService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Selected project not found',
      });
    }

    const [dailyReports, tasksResult] = await Promise.all([
      ProgressReport.find({
        projectId: String(project.id),
        reportDate: { $gte: start, $lte: end },
      })
        .sort({ reportDate: 1 })
        .lean(),
      integrationService.getTasks(String(project.id)),
    ]);

    const dailyReportIds = dailyReports.map((r) => r._id);
    const periodActivities = dailyReportIds.length
      ? await ReportActivity.find({ reportId: { $in: dailyReportIds } }).lean()
      : [];

    const tasks = tasksResult.tasks || [];
    const breakdown = progressEngine.calculateProjectProgressBreakdown({
      tasks,
      activities: periodActivities,
      dailyReports,
      mode: 'weighted',
    });

    const reportDateById = new Map(
      dailyReports.map((r) => [String(r._id), r.reportDate])
    );

    // Summarize completed activities from period daily reports + completed tasks
    const completedActivities = [];
    const seenCompleted = new Set();

    for (const act of periodActivities) {
      if (act.status === 'Completed' || Number(act.completionPercentage) >= 100) {
        const key = `${act.activityName}::${act.description || ''}`;
        if (!seenCompleted.has(key)) {
          seenCompleted.add(key);
          completedActivities.push({
            activityName: act.activityName,
            description: act.description || 'Completed in daily report',
            reportDate: reportDateById.get(String(act.reportId)) || end,
          });
        }
      }
    }

    for (const t of tasks) {
      if (t.status === 'Completed' && !seenCompleted.has(`${t.title}::${t.description || ''}`)) {
        completedActivities.push({
          activityName: t.title,
          description: t.description || 'Completed project task',
          reportDate: t.dueDate || end,
        });
      }
    }

    // Summarize pending / in-progress activities & tasks
    const pendingActivities = [];
    const seenPending = new Set();

    for (const act of periodActivities) {
      if (act.status !== 'Completed' && Number(act.completionPercentage) < 100) {
        seenPending.add(act.activityName);
        pendingActivities.push({
          activityName: act.activityName,
          description: act.description || '',
          status: act.status,
          completionPercentage: act.completionPercentage ?? 0,
        });
      }
    }

    for (const t of tasks) {
      if (t.status !== 'Completed' && !seenPending.has(t.title)) {
        pendingActivities.push({
          activityName: t.title,
          description: t.description || '',
          status: t.status === 'Assigned' ? 'Pending' : t.status,
          completionPercentage: t.progress ?? 0,
        });
      }
    }

    // Extract reported delays and challenges from daily reports in range
    const delaysAndChallenges = dailyReports
      .filter((r) => isMeaningfulText(r.challenges) || isMeaningfulText(r.delays))
      .map((r) => ({
        reportDate: r.reportDate,
        reportCode: r.reportCode,
        challenges: isMeaningfulText(r.challenges) ? r.challenges : 'None',
        delays: isMeaningfulText(r.delays) ? r.delays : 'None',
      }));

    const totalWorkersLogged = dailyReports.reduce(
      (sum, r) => sum + (Number(r.workersInvolved) || 0),
      0
    );
    const totalHoursLogged = dailyReports.reduce(
      (sum, r) => sum + (Number(r.totalWorkHours) || 0),
      0
    );

    const resolvedPlanned =
      plannedProgress !== undefined && plannedProgress !== ''
        ? progressEngine.clampPercent(plannedProgress)
        : progressEngine.clampPercent(project.plannedProgress ?? 50);

    const actualProgress = breakdown.projectCompletionPercentage;
    const weeklyProgress = breakdown.weeklyProgressPercentage;

    const completedTasksCount = breakdown.completedTasks;
    const pendingTasksCount = breakdown.pendingTasks + breakdown.inProgressTasks;

    const autoSummary =
      customSummary && String(customSummary).trim().length > 0
        ? String(customSummary).trim()
        : `Weekly progress report for ${project.name} (${start.toLocaleDateString()} – ${end.toLocaleDateString()}): Compiled from ${dailyReports.length} daily report(s) logging ${totalWorkersLogged} worker-shifts and ${totalHoursLogged} total hours. Overall project completion stands at ${actualProgress}% against ${resolvedPlanned}% planned (${weeklyProgress}% weekly activity progress), with ${completedTasksCount} completed task(s) and ${pendingTasksCount} pending/in-progress task(s).`;

    const weeklyReport = await WeeklyReport.create({
      projectId: String(project.id),
      projectName: project.name,
      startDate: start,
      endDate: end,
      summary: autoSummary,
      completedActivities,
      pendingActivities,
      delaysAndChallenges,
      completedTasksCount,
      pendingTasksCount,
      totalWorkersLogged,
      totalHoursLogged,
      plannedProgress: resolvedPlanned,
      actualProgress,
      weeklyProgress,
      dailyReportIds,
      generatedBy: {
        userId: req.user?._id || null,
        name: req.user?.name || 'Project Manager',
        role: req.user?.role || 'Project Manager',
      },
      isSampleData: false,
    });

    return res.status(201).json({
      success: true,
      message: 'Weekly progress report generated successfully',
      weeklyReport,
      dailyReports,
      project,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate weekly progress report',
      error: err.message,
    });
  }
};

/**
 * GET /api/weekly-reports
 * List previous weekly progress reports with optional project filter and pagination.
 */
exports.listWeeklyReports = async (req, res) => {
  try {
    const { projectId = '', page = 1, limit = 15 } = req.query;
    const query = {};
    if (projectId && projectId !== 'all') {
      query.projectId = String(projectId).trim();
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));

    const [total, weeklyReports] = await Promise.all([
      WeeklyReport.countDocuments(query),
      WeeklyReport.find(query)
        .sort({ endDate: -1, createdAt: -1 })
        .skip((pageNum - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      weeklyReports,
      pagination: {
        page: pageNum,
        limit: pageLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageLimit)),
      },
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to list weekly reports',
      error: err.message,
    });
  }
};

/**
 * GET /api/weekly-reports/:id
 * Fetch full details of a saved weekly report including linked daily reports.
 */
exports.getWeeklyReportById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid weekly report ID' });
    }

    const weeklyReport = await WeeklyReport.findById(id).lean();
    if (!weeklyReport) {
      return res.status(404).json({ success: false, message: 'Weekly report not found' });
    }

    const [dailyReports, project] = await Promise.all([
      ProgressReport.find({
        _id: { $in: weeklyReport.dailyReportIds || [] },
      })
        .sort({ reportDate: 1 })
        .lean(),
      integrationService.getProjectById(weeklyReport.projectId),
    ]);

    return res.status(200).json({
      success: true,
      weeklyReport,
      dailyReports,
      project,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch weekly report',
      error: err.message,
    });
  }
};
