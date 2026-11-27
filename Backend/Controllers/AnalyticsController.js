const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const WeeklyReport = require('../Model/WeeklyReportModel');
const integrationService = require('../services/integrationService');
const progressEngine = require('../services/progressEngine');

function buildReportDateMatch({ projectId, dateFrom, dateTo }) {
  const match = {};
  if (projectId && projectId !== 'all') {
    match.projectId = String(projectId).trim();
  }
  if (dateFrom || dateTo) {
    match.reportDate = {};
    if (dateFrom) {
      const s = new Date(dateFrom);
      s.setHours(0, 0, 0, 0);
      if (!Number.isNaN(s.getTime())) match.reportDate.$gte = s;
    }
    if (dateTo) {
      const e = new Date(dateTo);
      e.setHours(23, 59, 59, 999);
      if (!Number.isNaN(e.getTime())) match.reportDate.$lte = e;
    }
    if (Object.keys(match.reportDate).length === 0) delete match.reportDate;
  }
  return match;
}

/**
 * GET /api/analytics/overview
 * Returns KPI summary cards, recent reports, recent activities, and sample-data indicator.
 */
exports.getOverview = async (req, res) => {
  try {
    const { projectId = 'all', dateFrom = '', dateTo = '' } = req.query;
    const reportMatch = buildReportDateMatch({ projectId, dateFrom, dateTo });

    const [projectsRes, tasksRes, reports, expensesSummary] = await Promise.all([
      integrationService.getProjects(),
      integrationService.getTasks(projectId !== 'all' ? projectId : null),
      ProgressReport.find(reportMatch).sort({ reportDate: -1, createdAt: -1 }).lean(),
      integrationService.getMaterialsAndExpensesSummary(
        projectId !== 'all' ? projectId : null
      ),
    ]);

    const filteredProjects =
      projectId && projectId !== 'all'
        ? (projectsRes.projects || []).filter((p) => String(p.id) === String(projectId))
        : projectsRes.projects || [];

    const allTasks = tasksRes.tasks || [];
    const perProjectBreakdowns = filteredProjects.map((proj) => {
      const projTasks = allTasks.filter(
        (t) => String(t.projectId) === String(proj.id)
      );
      const projReports = reports.filter(
        (r) => String(r.projectId) === String(proj.id)
      );
      const breakdown = progressEngine.calculateProjectProgressBreakdown({
        tasks: projTasks,
        dailyReports: projReports,
        mode: 'weighted',
      });
      return {
        project: proj,
        breakdown,
      };
    });

    const averageProjectProgress =
      perProjectBreakdowns.length > 0
        ? progressEngine.clampPercent(
            perProjectBreakdowns.reduce(
              (sum, item) => sum + item.breakdown.projectCompletionPercentage,
              0
            ) / perProjectBreakdowns.length
          )
        : 0;

    const taskSummary = progressEngine.summarizeTasks(allTasks);
    const delayedProjects = filteredProjects.filter((p) => Boolean(p.isDelayed)).length;

    const recentReportIds = reports.slice(0, 6).map((r) => r._id);
    const recentActivities = recentReportIds.length
      ? await ReportActivity.find({ reportId: { $in: recentReportIds } })
          .sort({ createdAt: -1 })
          .limit(8)
          .lean()
      : [];

    const hasSampleData =
      Boolean(projectsRes.isSampleData) ||
      Boolean(tasksRes.isSampleData) ||
      reports.some((r) => Boolean(r.isSampleData));

    return res.status(200).json({
      success: true,
      isSampleData: hasSampleData,
      summary: {
        totalProgressReports: reports.length,
        averageProjectProgress,
        completedTasks: taskSummary.completedTasks,
        pendingTasks: taskSummary.pendingTasks + taskSummary.inProgressTasks,
        delayedProjects,
        totalProjects: filteredProjects.length,
      },
      recentReports: reports.slice(0, 5),
      recentActivities,
      materialsAndExpenses: expensesSummary,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load analytics overview',
      error: err.message,
    });
  }
};

/**
 * GET /api/analytics/project-progress
 * Series for Project Progress Horizontal Bar Chart & Project Comparison Bar Chart.
 */
exports.getProjectProgressSeries = async (req, res) => {
  try {
    const { projectId = 'all', dateFrom = '', dateTo = '' } = req.query;
    const reportMatch = buildReportDateMatch({ projectId, dateFrom, dateTo });

    const [projectsRes, tasksRes, reports] = await Promise.all([
      integrationService.getProjects(),
      integrationService.getTasks(projectId !== 'all' ? projectId : null),
      ProgressReport.find(reportMatch).lean(),
    ]);

    const filteredProjects =
      projectId && projectId !== 'all'
        ? (projectsRes.projects || []).filter((p) => String(p.id) === String(projectId))
        : projectsRes.projects || [];

    const allTasks = tasksRes.tasks || [];
    const data = filteredProjects.map((proj) => {
      const projTasks = allTasks.filter(
        (t) => String(t.projectId) === String(proj.id)
      );
      const projReports = reports.filter(
        (r) => String(r.projectId) === String(proj.id)
      );
      const breakdown = progressEngine.calculateProjectProgressBreakdown({
        tasks: projTasks,
        dailyReports: projReports,
        mode: 'weighted',
      });

      return {
        projectId: proj.id,
        projectName: proj.name,
        actualProgress: breakdown.projectCompletionPercentage,
        simpleProgress: breakdown.simpleProjectCompletionPercentage,
        weightedProgress: breakdown.weightedProjectCompletionPercentage,
        plannedProgress: proj.plannedProgress ?? 50,
        weeklyProgress: breakdown.weeklyProgressPercentage,
        reportsCount: projReports.length,
        totalHours: projReports.reduce(
          (sum, r) => sum + (Number(r.totalWorkHours) || 0),
          0
        ),
        isDelayed: Boolean(proj.isDelayed),
        isSampleData: Boolean(proj.isSampleData),
      };
    });

    return res.status(200).json({
      success: true,
      isSampleData: Boolean(projectsRes.isSampleData || tasksRes.isSampleData),
      data,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load project progress chart data',
      error: err.message,
    });
  }
};

/**
 * GET /api/analytics/weekly-progress
 * Series for Weekly Progress Trend Line Chart (supports weekly/monthly granularity).
 */
exports.getWeeklyProgressTrend = async (req, res) => {
  try {
    const {
      projectId = 'all',
      dateFrom = '',
      dateTo = '',
      granularity = 'weekly',
    } = req.query;

    const weeklyMatch = {};
    if (projectId && projectId !== 'all') {
      weeklyMatch.projectId = String(projectId).trim();
    }
    if (dateFrom || dateTo) {
      weeklyMatch.endDate = {};
      if (dateFrom) weeklyMatch.endDate.$gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        weeklyMatch.endDate.$lte = end;
      }
    }

    const [weeklyReports, dailyReports] = await Promise.all([
      WeeklyReport.find(weeklyMatch).sort({ startDate: 1 }).lean(),
      ProgressReport.find(buildReportDateMatch({ projectId, dateFrom, dateTo }))
        .sort({ reportDate: 1 })
        .lean(),
    ]);

    let series = [];

    if (granularity === 'monthly') {
      const monthBuckets = new Map();
      for (const r of dailyReports) {
        const d = new Date(r.reportDate);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        if (!monthBuckets.has(key)) {
          monthBuckets.set(key, {
            key,
            periodLabel: label,
            weeklyVals: [],
            projectVals: [],
            reportsCount: 0,
          });
        }
        const bucket = monthBuckets.get(key);
        bucket.reportsCount += 1;
        if (typeof r.progressSnapshot?.weeklyProgressPercentage === 'number') {
          bucket.weeklyVals.push(r.progressSnapshot.weeklyProgressPercentage);
        }
        if (typeof r.progressSnapshot?.projectCompletionPercentage === 'number') {
          bucket.projectVals.push(r.progressSnapshot.projectCompletionPercentage);
        }
      }

      series = Array.from(monthBuckets.values()).map((b) => ({
        periodLabel: b.periodLabel,
        weeklyProgress: b.weeklyVals.length
          ? progressEngine.clampPercent(
              b.weeklyVals.reduce((a, c) => a + c, 0) / b.weeklyVals.length
            )
          : 0,
        actualProgress: b.projectVals.length
          ? progressEngine.clampPercent(
              b.projectVals.reduce((a, c) => a + c, 0) / b.projectVals.length
            )
          : 0,
        reportsCount: b.reportsCount,
      }));
    } else if (dailyReports.length > 0) {
      // Group daily reports by ISO week so the trend line shows multi-week progression cleanly
      const weekBuckets = new Map();
      for (const r of dailyReports) {
        const d = new Date(r.reportDate);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const weekStart = new Date(d.setDate(diff));
        weekStart.setHours(0, 0, 0, 0);
        const key = weekStart.toISOString().slice(0, 10);
        const label = weekStart.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });

        if (!weekBuckets.has(key)) {
          weekBuckets.set(key, {
            key,
            periodLabel: `Wk ${label}`,
            weeklyVals: [],
            projectVals: [],
            reportsCount: 0,
          });
        }
        const b = weekBuckets.get(key);
        b.reportsCount += 1;
        b.weeklyVals.push(Number(r.progressSnapshot?.weeklyProgressPercentage || 0));
        b.projectVals.push(Number(r.progressSnapshot?.projectCompletionPercentage || 0));
      }

      series = Array.from(weekBuckets.values())
        .sort((a, b) => a.key.localeCompare(b.key))
        .map((b) => ({
          periodLabel: b.periodLabel,
          weeklyProgress: progressEngine.clampPercent(
            b.weeklyVals.reduce((a, c) => a + c, 0) / Math.max(1, b.weeklyVals.length)
          ),
          actualProgress: progressEngine.clampPercent(
            b.projectVals.reduce((a, c) => a + c, 0) / Math.max(1, b.projectVals.length)
          ),
          reportsCount: b.reportsCount,
        }));
    } else if (weeklyReports.length > 0) {
      series = weeklyReports.map((w) => ({
        periodLabel: new Date(w.startDate).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        weeklyProgress: w.weeklyProgress || 0,
        actualProgress: w.actualProgress || 0,
        plannedProgress: w.plannedProgress || 0,
        reportsCount: w.dailyReportIds?.length || 0,
      }));
    }

    return res.status(200).json({
      success: true,
      granularity,
      isSampleData:
        dailyReports.some((r) => r.isSampleData) ||
        weeklyReports.some((w) => w.isSampleData),
      data: series,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load weekly progress trend',
      error: err.message,
    });
  }
};

/**
 * GET /api/analytics/task-status
 * Series for Task Status Distribution Pie Chart.
 */
exports.getTaskStatusDistribution = async (req, res) => {
  try {
    const { projectId = 'all' } = req.query;
    const tasksRes = await integrationService.getTasks(
      projectId !== 'all' ? projectId : null
    );
    const summary = progressEngine.summarizeTasks(tasksRes.tasks || []);

    const data = [
      { name: 'Completed', value: summary.completedTasks, color: '#10B981' },
      { name: 'In Progress', value: summary.inProgressTasks, color: '#F97316' },
      { name: 'Pending', value: summary.pendingTasks, color: '#0B3954' },
    ].filter((item) => item.value > 0 || summary.totalTasks === 0);

    return res.status(200).json({
      success: true,
      isSampleData: Boolean(tasksRes.isSampleData),
      totalTasks: summary.totalTasks,
      data: summary.totalTasks === 0 ? [] : data,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load task status distribution',
      error: err.message,
    });
  }
};

/**
 * GET /api/analytics/monthly-reports
 * Series for Monthly Report Activity Bar Chart.
 */
exports.getMonthlyReportActivity = async (req, res) => {
  try {
    const { projectId = 'all', dateFrom = '', dateTo = '' } = req.query;
    const match = buildReportDateMatch({ projectId, dateFrom, dateTo });
    const reports = await ProgressReport.find(match).sort({ reportDate: 1 }).lean();

    const buckets = new Map();
    for (const r of reports) {
      const d = new Date(r.reportDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });
      if (!buckets.has(key)) {
        buckets.set(key, {
          key,
          monthLabel,
          reportCount: 0,
          totalHours: 0,
          totalWorkers: 0,
        });
      }
      const b = buckets.get(key);
      b.reportCount += 1;
      b.totalHours += Number(r.totalWorkHours) || 0;
      b.totalWorkers += Number(r.workersInvolved) || 0;
    }

    const data = Array.from(buckets.values()).sort((a, b) =>
      a.key.localeCompare(b.key)
    );

    return res.status(200).json({
      success: true,
      isSampleData: reports.some((r) => r.isSampleData),
      data,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load monthly report activity',
      error: err.message,
    });
  }
};
