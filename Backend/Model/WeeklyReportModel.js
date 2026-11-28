const mongoose = require('mongoose');
const { Schema } = mongoose;

const weeklyReportSchema = new Schema(
  {
    weeklyCode: {
      type: String,
      unique: true,
      required: true,
      default: function () {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const rand = Math.floor(1000 + Math.random() * 9000);
        return `WPR-${y}${m}${day}-${rand}`;
      },
    },
    projectId: {
      type: String,
      required: [true, 'Project ID is required'],
      trim: true,
      index: true,
    },
    projectName: {
      type: String,
      trim: true,
      default: '',
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    summary: {
      type: String,
      trim: true,
      maxlength: [4000, 'Summary cannot exceed 4000 characters'],
      default: '',
    },
    completedActivities: [
      {
        activityName: String,
        description: String,
        reportDate: Date,
      },
    ],
    pendingActivities: [
      {
        activityName: String,
        description: String,
        status: String,
        completionPercentage: Number,
      },
    ],
    delaysAndChallenges: [
      {
        reportDate: Date,
        reportCode: String,
        challenges: String,
        delays: String,
      },
    ],
    completedTasksCount: { type: Number, min: 0, default: 0 },
    pendingTasksCount: { type: Number, min: 0, default: 0 },
    totalWorkersLogged: { type: Number, min: 0, default: 0 },
    totalHoursLogged: { type: Number, min: 0, default: 0 },
    plannedProgress: { type: Number, min: 0, max: 100, default: 0 },
    // Distinct metrics: overall project completion vs weekly progress
    actualProgress: { type: Number, min: 0, max: 100, default: 0 },
    weeklyProgress: { type: Number, min: 0, max: 100, default: 0 },
    dailyReportIds: [{ type: Schema.Types.ObjectId, ref: 'ProgressReport' }],
    generatedBy: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: 'Project Manager' },
      role: { type: String, trim: true, default: 'Project Manager' },
    },
    isSampleData: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: 'weekly_reports',
    timestamps: true,
  }
);

weeklyReportSchema.index({ projectId: 1, startDate: -1, endDate: -1 });

module.exports = mongoose.model('WeeklyReport', weeklyReportSchema);
