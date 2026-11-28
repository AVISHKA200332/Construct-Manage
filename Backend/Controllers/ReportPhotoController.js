const mongoose = require('mongoose');
const ProgressReport = require('../Model/ProgressReportModel');
const ReportPhoto = require('../Model/ReportPhotoModel');
const photoStorageService = require('../services/photoStorageService');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const AUTHORIZED_DELETE_ROLES = new Set([
  'Admin',
  'Project Manager',
  'Site Manager',
  'Site Supervisor',
  'Supervisor',
]);

/**
 * POST /api/progress-reports/:id/photos
 * Upload one or more construction site photos linked to a progress report.
 */
exports.uploadReportPhotos = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const report = await ProgressReport.findById(id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Progress report not found' });
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image file (JPG, JPEG, PNG, or WEBP).',
      });
    }

    // Optional captions JSON array or single caption string
    let captions = [];
    if (req.body.captions) {
      try {
        captions = Array.isArray(req.body.captions)
          ? req.body.captions
          : JSON.parse(req.body.captions);
      } catch {
        captions = [String(req.body.captions)];
      }
    } else if (req.body.caption) {
      captions = [String(req.body.caption)];
    }

    const createdPhotos = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const stored = await photoStorageService.storePhotoFile(file);
      const caption = captions[i] || captions[0] || '';

      const photoDoc = await ReportPhoto.create({
        reportId: report._id,
        projectId: report.projectId,
        reportDate: report.reportDate,
        imageUrl: stored.imageUrl,
        publicId: stored.publicId,
        storageProvider: stored.storageProvider,
        caption: String(caption || '').trim(),
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        uploadedBy: {
          userId: req.user?._id || null,
          name: req.user?.name || 'Site Supervisor',
          role: req.user?.role || 'Site Supervisor',
        },
        uploadedAt: new Date(),
        isSampleData: false,
      });
      createdPhotos.push(photoDoc);
    }

    return res.status(201).json({
      success: true,
      message: `${createdPhotos.length} photo(s) uploaded successfully`,
      storageMode: photoStorageService.isCloudinaryConfigured() ? 'cloudinary' : 'local',
      photos: createdPhotos,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to upload construction site photos',
      error: err.message,
    });
  }
};

/**
 * GET /api/progress-reports/:id/photos
 * Retrieve all photos linked to a specific daily progress report.
 */
exports.getReportPhotos = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid progress report ID' });
    }

    const photos = await ReportPhoto.find({ reportId: id })
      .sort({ uploadedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      storageMode: photoStorageService.isCloudinaryConfigured() ? 'cloudinary' : 'local',
      photos,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load report photos',
      error: err.message,
    });
  }
};

/**
 * GET /api/progress-photos
 * Photo gallery listing with project and date filtering.
 */
exports.listGalleryPhotos = async (req, res) => {
  try {
    const { projectId = '', date = '', dateFrom = '', dateTo = '', reportId = '' } = req.query;
    const query = {};

    if (projectId && projectId !== 'all') {
      query.projectId = String(projectId).trim();
    }
    if (reportId && isValidObjectId(reportId)) {
      query.reportId = reportId;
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

    const photos = await ReportPhoto.find(query)
      .sort({ uploadedAt: -1 })
      .populate('reportId', 'reportCode projectName reportDate')
      .lean();

    const formatted = photos.map((p) => ({
      ...p,
      reportCode: p.reportId?.reportCode || '',
      projectName: p.reportId?.projectName || '',
      reportIdValue: p.reportId?._id || p.reportId,
    }));

    return res.status(200).json({
      success: true,
      storageMode: photoStorageService.isCloudinaryConfigured() ? 'cloudinary' : 'local',
      photos: formatted,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to load photo gallery',
      error: err.message,
    });
  }
};

/**
 * DELETE /api/progress-reports/photos/:photoId
 * Authorized deletion of a construction photo from DB and storage.
 */
exports.deleteReportPhoto = async (req, res) => {
  try {
    const { photoId } = req.params;
    if (!isValidObjectId(photoId)) {
      return res.status(400).json({ success: false, message: 'Invalid photo ID' });
    }

    const photo = await ReportPhoto.findById(photoId);
    if (!photo) {
      return res.status(404).json({ success: false, message: 'Photo not found' });
    }

    const userRole = req.user?.role || '';
    const isOwner =
      req.user?._id &&
      photo.uploadedBy?.userId &&
      String(photo.uploadedBy.userId) === String(req.user._id);

    if (!AUTHORIZED_DELETE_ROLES.has(userRole) && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you are not authorized to delete site photos',
      });
    }

    await photoStorageService.deleteStoredPhoto(photo);
    await ReportPhoto.deleteOne({ _id: photo._id });

    return res.status(200).json({
      success: true,
      message: 'Photo deleted successfully',
      deletedId: photoId,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete photo',
      error: err.message,
    });
  }
};
