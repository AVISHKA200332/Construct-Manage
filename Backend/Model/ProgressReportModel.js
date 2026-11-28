const mongoose = require('mongoose');
const { Schema } = mongoose;

const progressSnapshotSchema = new Schema(
  {
    taskCompletionPercentage: { type: Number, min: 0, max: 100, default: 0 },
    projectCompletionPercentage: { type: Number, min: 0, max: 100, default: 0 },
    weeklyProgressPercentage: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const progressReportSchema = new Schema(
  {
    reportCode: {
      type: String,
      unique: true,
      required: true,
      default: function () {
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const rand = Math.floor(1000 + Math.random() * 9000);
        return `DPR-${y}${m}${day}-${rand}`;
      },
    },
    // Integration key referencing Member 1 (Project). Stored as String so both
    // Mongo ObjectIds and external/sample IDs (e.g. SAMPLE-PRJ-001) resolve cleanly.
    projectId: {
      type: String,
      required: [true, 'Project ID is required'],
      trim: true,
      index: true,
    },
    projectRef: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    projectName: {
      type: String,
      trim: true,
      default: '',
    },
    reportDate: {
      type: Date,
      required: [true, 'Report date is required'],
      index: true,
    },
    workDescription: {
      type: String,
      required: [true, 'Work description is required'],
      trim: true,
      minlength: [5, 'Work description must be at least 5 characters'],
      maxlength: [3000, 'Work description cannot exceed 3000 characters'],
    },
    workersInvolved: {
      type: Number,
      required: [true, 'Number of workers involved is required'],
      min: [0, 'Workers involved cannot be negative'],
      default: 0,
    },
    totalWorkHours: {
      type: Number,
      required: [true, 'Total work hours is required'],
      min: [0, 'Total work hours cannot be negative'],
      default: 0,
    },
    challenges: {
      type: String,
      trim: true,
      maxlength: [2000, 'Challenges cannot exceed 2000 characters'],
      default: '',
    },
    delays: {
      type: String,
      trim: true,
      maxlength: [2000, 'Delays cannot exceed 2000 characters'],
      default: '',
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: [2000, 'Remarks cannot exceed 2000 characters'],
      default: '',
    },
    progressSnapshot: {
      type: progressSnapshotSchema,
      default: () => ({}),
    },
    createdBy: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: 'Site Engineer' },
      role: { type: String, trim: true, default: 'Project Manager' },
    },
    isSampleData: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    collection: 'progress_reports',
    timestamps: true,
  }
);

progressReportSchema.index({ projectId: 1, reportDate: -1 });
progressReportSchema.index({ reportDate: -1, createdAt: -1 });

module.exports = mongoose.model('ProgressReport', progressReportSchema);
