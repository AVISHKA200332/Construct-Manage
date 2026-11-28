const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const ReportPhoto = require('../Model/ReportPhotoModel');
const integrationService = require('../services/integrationService');
const progressEngine = require('../services/progressEngine');
const photoStorageService = require('../services/photoStorageService');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Helper: build normalized activity payloads from request body.
 */
function normalizeActivitiesInput(activities = [], reportId, projectId) {
  if (!Array.isArray(activities)) return [];
  return activities
    .filter((act) => act && String(act.activityName || '').trim().length > 0)
    .map((act) => {
      const status = ['Pending', 'In Progress', 'Completed'].includes(act.status)
        ? act.status
        : 'In Progress';
      const defaultPct = status === 'Completed' ? 100 : status === 'Pending' ? 0 : 50;
      const pct =
        act.completionPercentage !== undefined && act.completionPercentage !== ''
          ? progressEngine.clampPercent(act.completionPercentage)
          : defaultPct;
      return {
        reportId,
        projectId,
        taskId: act.taskId ? String(act.taskId).trim() : null,
        activityName: String(act.activityName).trim(),
        description: String(act.description || '').trim(),
        status,
        completionPercentage: pct,
        weight: Number(act.weight) > 0 ? Number(act.weight) : 1,
      };
    });
}

/**
 * Recalculate distinct task, project, and weekly progress metrics for a report.
 */
async function computeSnapshotForReport(projectId, reportActivities = []) {
  const { tasks } = await integrationService.getTasks(projectId);
  const projectReports = await ProgressReport.find({ projectId }).lean();
  const breakdown = progressEngine.calculateProjectProgressBreakdown({
    tasks,
    activities: reportActivities,
    dailyReports: projectReports,
    mode: 'weighted',
  });

  const activitySummary = progressEngine.summarizeTasks(reportActivities);

  return {
    taskCompletionPercentage:
      reportActivities.length > 0
        ? activitySummary.averageTaskCompletionPercentage
        : breakdown.averageTaskCompletionPercentage,
    projectCompletionPercentage: breakdown.projectCompletionPercentage,
    weeklyProgressPercentage: progressEngine.calculateWeeklyProgress([], reportActivities),
  };
}

/**
 * POST /api/progress-reports
 * Create a new daily progress report with linked activities.
 */
exports.createProgressReport = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const {
      projectId,
      reportDate,
      workDescription,
      workersInvolved = 0,
      totalWorkHours = 0,
      challenges = '',
      delays = '',
      remarks = '',
      activities = [],
    } = req.body;

    const project = await integrationService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Selected project was not found',
      });
    }

    const report = new ProgressReport({
      projectId: String(project.id),
      projectRef: isValidObjectId(project.id) ? project.id : null,
      projectName: project.name,
      reportDate: new Date(reportDate),
      workDescription: String(workDescription).trim(),
      workersInvolved: Number(workersInvolved) || 0,
      totalWorkHours: Number(totalWorkHours) || 0,
      challenges: String(challenges || '').trim(),
      delays: String(delays || '').trim(),
      remarks: String(remarks || '').trim(),
      createdBy: {
        userId: req.user?._id || null,
        name: req.user?.name || 'Project Engineer',
        role: req.user?.role || 'Project Manager',
      },
      isSampleData: false,
    });

    await report.save();

    const activityDocs = normalizeActivitiesInput(activities, report._id, report.projectId);
    let savedActivities = [];
    if (activityDocs.length > 0) {
      savedActivities = await ReportActivity.insertMany(activityDocs);
    }

    report.progressSnapshot = await computeSnapshotForReport(report.projectId, savedActivities);
    await report.save();

    return res.status(201).json({
      success: true,
      message: 'Daily progress report created successfully',
      report,
      activities: savedActivities,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create daily progress report',
      error: err.message,
    });
  }
};

/**
 * GET /api/progress-reports
 * List daily progress reports with search, project/date filters, sorting, and pagination.
 */
exports.listProgressReports = async (req, res) => {
  try {
    const {
      search = '',
      projectId = '',
      date = '',
      dateFrom = '',
      dateTo = '',
      sort = 'newest',
      page = 1,
      limit = 10,
    } = req.query;

    const query = {};

    if (projectId && projectId !== 'all') {
      query.projectId = String(projectId).trim();
    }

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      query.reportDate = { $gte: start, $lte: end };
    } else if (dateFrom || dateTo) {
      query.reportDate = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        start.setHours(0, 0, 0, 0);
        query.reportDate.$gte = start;
      }
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        query.reportDate.$lte = end;
      }
    }

    if (search && String(search).trim().length > 0) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { reportCode: regex },
        { projectName: regex },
        { workDescription: regex },
        { challenges: regex },
        { delays: regex },
        { remarks: regex },
        { 'createdBy.name': regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const sortDir = sort === 'oldest' ? 1 : -1;

    const [total, reports] = await Promise.all([
      ProgressReport.countDocuments(query),
      ProgressReport.find(query)
        .sort({ reportDate: sortDir, createdAt: sortDir })
        .skip((pageNum - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),
    ]);

    const reportIds = reports.map((r) => r._id);
    const [activities, photos] = reportIds.length
      ? await Promise.all([
          ReportActivity.find({ reportId: { $in: reportIds } }).lean(),
          ReportPhoto.find({ reportId: { $in: reportIds } })
            .select('reportId imageUrl caption')
            .lean(),
        ])
      : [[], []];

    const activitiesByReport = new Map();
    for (const act of activities) {
      const key = String(act.reportId);
      if (!activitiesByReport.has(key)) activitiesByReport.set(key, []);
      activitiesByReport.get(key).push(act);
    }

    const photosByReport = new Map();
    for (const ph of photos) {
      const key = String(ph.reportId);
      if (!photosByReport.has(key)) photosByReport.set(key, []);
      photosByReport.get(key).push(ph);
    }

    const enrichedReports = reports.map((r) => {
      const key = String(r._id);
      const reportActs = activitiesByReport.get(key) || [];
      const reportPhotos = photosByReport.get(key) || [];
      const completedCount = reportActs.filter((a) => a.status === 'Completed').length;

      return {
        ...r,
        activities: reportActs,
        activitiesCount: reportActs.length,
        completedActivitiesCount: completedCount,
        photosCount: reportPhotos.length,
        previewPhotos: reportPhotos.slice(0, 3),
      };
    });

    return res.status(200).json({
      success: true,
      reports: enrichedReports,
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
      message: 'Failed to fetch daily progress reports',
      error: err.message,
    });
  }
};

/**
 * GET /api/progress-reports/:id
 * Fetch full details of a single daily progress report.
 */
exports.getProgressReportById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const report = await ProgressReport.findById(id).lean();
    if (!report) {
      return res.status(404).json({ success: false, message: 'Progress report not found' });
    }

    const [activities, photos, project] = await Promise.all([
      ReportActivity.find({ reportId: report._id }).sort({ createdAt: 1 }).lean(),
      ReportPhoto.find({ reportId: report._id }).sort({ uploadedAt: -1 }).lean(),
      integrationService.getProjectById(report.projectId),
    ]);

    return res.status(200).json({
      success: true,
      report,
      activities,
      photos,
      project,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch progress report details',
      error: err.message,
    });
  }
};

/**
 * PUT /api/progress-reports/:id
 * Update an existing daily progress report and optionally replace its activities.
 */
exports.updateProgressReport = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const report = await ProgressReport.findById(id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Progress report not found' });
    }

    const {
      projectId,
      reportDate,
      workDescription,
      workersInvolved,
      totalWorkHours,
      challenges,
      delays,
      remarks,
      activities,
    } = req.body;

    if (projectId && String(projectId) !== String(report.projectId)) {
      const project = await integrationService.getProjectById(projectId);
      if (!project) {
        return res.status(404).json({ success: false, message: 'Selected project not found' });
      }
      report.projectId = String(project.id);
      report.projectRef = isValidObjectId(project.id) ? project.id : null;
      report.projectName = project.name;
    }

    if (reportDate !== undefined) report.reportDate = new Date(reportDate);
    if (workDescription !== undefined) report.workDescription = String(workDescription).trim();
    if (workersInvolved !== undefined) report.workersInvolved = Number(workersInvolved) || 0;
    if (totalWorkHours !== undefined) report.totalWorkHours = Number(totalWorkHours) || 0;
    if (challenges !== undefined) report.challenges = String(challenges || '').trim();
    if (delays !== undefined) report.delays = String(delays || '').trim();
    if (remarks !== undefined) report.remarks = String(remarks || '').trim();

    let currentActivities = [];
    if (Array.isArray(activities)) {
      await ReportActivity.deleteMany({ reportId: report._id });
      const activityDocs = normalizeActivitiesInput(activities, report._id, report.projectId);
      if (activityDocs.length > 0) {
        currentActivities = await ReportActivity.insertMany(activityDocs);
      }
    } else {
      currentActivities = await ReportActivity.find({ reportId: report._id }).lean();
    }

    report.progressSnapshot = await computeSnapshotForReport(report.projectId, currentActivities);
    await report.save();

    return res.status(200).json({
      success: true,
      message: 'Daily progress report updated successfully',
      report,
      activities: currentActivities,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update progress report',
      error: err.message,
    });
  }
};

/**
 * DELETE /api/progress-reports/:id
 * Delete a daily progress report along with linked activities and photo records.
 */
exports.deleteProgressReport = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const report = await ProgressReport.findById(id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Progress report not found' });
    }

    const linkedPhotos = await ReportPhoto.find({ reportId: report._id }).lean();
    await Promise.all(linkedPhotos.map((p) => photoStorageService.deleteStoredPhoto(p)));

    await Promise.all([
      ReportActivity.deleteMany({ reportId: report._id }),
      ReportPhoto.deleteMany({ reportId: report._id }),
      ProgressReport.deleteOne({ _id: report._id }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Daily progress report deleted successfully',
      deletedId: id,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete progress report',
      error: err.message,
    });
  }
};
