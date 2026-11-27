const mongoose = require('mongoose');
const { Schema } = mongoose;

const reportActivitySchema = new Schema(
  {
    reportId: {
      type: Schema.Types.ObjectId,
      ref: 'ProgressReport',
      required: true,
      index: true,
    },
    projectId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    // Optional integration pointer to Member 2 (Task)
    taskId: {
      type: String,
      trim: true,
      default: null,
    },
    activityName: {
      type: String,
      required: [true, 'Activity name is required'],
      trim: true,
      maxlength: [200, 'Activity name cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Activity description cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'In Progress',
      index: true,
    },
    completionPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    weight: {
      type: Number,
      min: 0,
      default: 1,
    },
  },
  {
    collection: 'report_activities',
    timestamps: true,
  }
);

reportActivitySchema.index({ projectId: 1, status: 1 });

module.exports = mongoose.model('ReportActivity', reportActivitySchema);
