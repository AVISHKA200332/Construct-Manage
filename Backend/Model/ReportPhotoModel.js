const mongoose = require('mongoose');
const { Schema } = mongoose;

const reportPhotoSchema = new Schema(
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
    reportDate: {
      type: Date,
      index: true,
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    publicId: {
      type: String,
      trim: true,
      default: '',
    },
    storageProvider: {
      type: String,
      enum: ['cloudinary', 'local', 'sample'],
      default: 'local',
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [300, 'Caption cannot exceed 300 characters'],
      default: '',
    },
    originalName: {
      type: String,
      trim: true,
      default: '',
    },
    mimeType: {
      type: String,
      trim: true,
      default: 'image/jpeg',
    },
    fileSize: {
      type: Number,
      min: 0,
      default: 0,
    },
    uploadedBy: {
      userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: 'Site Supervisor' },
      role: { type: String, trim: true, default: 'Site Supervisor' },
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isSampleData: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: 'report_photos',
    timestamps: true,
  }
);

reportPhotoSchema.index({ projectId: 1, reportDate: -1 });

module.exports = mongoose.model('ReportPhoto', reportPhotoSchema);
