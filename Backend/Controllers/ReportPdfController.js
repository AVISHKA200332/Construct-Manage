const mongoose = require('mongoose');
const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const ReportPhoto = require('../Model/ReportPhotoModel');
const WeeklyReport = require('../Model/WeeklyReportModel');
const integrationService = require('../services/integrationService');
const progressEngine = require('../services/progressEngine');
const pdfReportService = require('../services/pdfReportService');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

function sendPdfResponse(res, buffer, filename) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  return res.status(200).send(buffer);
}

/**
 * GET /api/reports/:id/pdf
 * Download Daily Progress Report PDF.
 */
exports.downloadDailyReportPdf = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const report = await ProgressReport.findById(id).lean();
    if (!report) {
      return res.status(404).json({ success: false, message: 'Progress report not found' });
    }

    const [activities, photos, project, tasksRes] = await Promise.all([
      ReportActivity.find({ reportId: report._id }).lean(),
      ReportPhoto.find({ reportId: report._id }).lean(),
      integrationService.getProjectById(report.projectId),
      integrationService.getTasks(report.projectId),
    ]);

    const buffer = await pdfReportService.generateDailyReportPdf({
      report,
      activities,
      photos,
      project,
      tasks: tasksRes.tasks || [],
    });

    return sendPdfResponse(res, buffer, `${report.reportCode || 'daily-report'}.pdf`);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate daily report PDF',
      error: err.message,
    });
  }
};

/**
 * GET /api/weekly-reports/:id/pdf
 * Download Weekly Progress Report PDF.
 */
exports.downloadWeeklyReportPdf = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid weekly report ID' });
    }

    const weeklyReport = await WeeklyReport.findById(id).lean();
    if (!weeklyReport) {
      return res.status(404).json({ success: false, message: 'Weekly report not found' });
    }

    const dailyIds = weeklyReport.dailyReportIds || [];
    const [dailyReports, photos, project] = await Promise.all([
      ProgressReport.find({ _id: { $in: dailyIds } }).sort({ reportDate: 1 }).lean(),
      dailyIds.length ? ReportPhoto.find({ reportId: { $in: dailyIds } }).lean() : [],
      integrationService.getProjectById(weeklyReport.projectId),
    ]);

    const buffer = await pdfReportService.generateWeeklyReportPdf({
      weeklyReport,
      dailyReports,
      photos,
      project,
    });

    return sendPdfResponse(res, buffer, `${weeklyReport.weeklyCode || 'weekly-report'}.pdf`);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate weekly report PDF',
      error: err.message,
    });
  }
};

/**
 * GET /api/projects/:projectId/progress-summary/pdf
 * Download Project Progress Summary PDF.
 */
exports.downloadProjectSummaryPdf = async (req, res) => {
  try {
    const { projectId } = req.params;
    const project = await integrationService.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const [tasksRes, dailyReports, weeklyReports, photos, expensesSummary] = await Promise.all([
      integrationService.getTasks(project.id),
      ProgressReport.find({ projectId: String(project.id) }).sort({ reportDate: -1 }).lean(),
      WeeklyReport.find({ projectId: String(project.id) }).sort({ endDate: -1 }).lean(),
      ReportPhoto.find({ projectId: String(project.id) }).sort({ uploadedAt: -1 }).limit(6).lean(),
      integrationService.getMaterialsAndExpensesSummary(project.id),
    ]);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentReports = dailyReports.filter((r) => new Date(r.reportDate) >= sevenDaysAgo);
    const recentIds = recentReports.map((r) => r._id);
    const recentActs = recentIds.length
      ? await ReportActivity.find({ reportId: { $in: recentIds } }).lean()
      : [];

    const breakdown = progressEngine.calculateProjectProgressBreakdown({
      tasks: tasksRes.tasks || [],
      activities: recentActs,
      dailyReports: recentReports,
      mode: 'weighted',
    });

    const buffer = await pdfReportService.generateProjectSummaryPdf({
      project,
      breakdown,
      dailyReports,
      weeklyReports,
      photos,
      expensesSummary,
    });

    const safeName = String(project.projectId || project.name || 'project')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    return sendPdfResponse(res, buffer, `${safeName}-progress-summary.pdf`);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to generate project summary PDF',
      error: err.message,
    });
  }
};
