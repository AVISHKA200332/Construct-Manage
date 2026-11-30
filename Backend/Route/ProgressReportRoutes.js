const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const ctrl = require('../Controllers/ProgressReportController');
const photoCtrl = require('../Controllers/ReportPhotoController');
const { uploadMiddleware } = require('../services/photoStorageService');

router.use(optionalProgressAuth);

const createValidation = [
  body('projectId').trim().notEmpty().withMessage('Project is required'),
  body('reportDate').isISO8601().withMessage('Valid report date is required'),
  body('workDescription')
    .trim()
    .isLength({ min: 5, max: 3000 })
    .withMessage('Work description must be between 5 and 3000 characters'),
  body('workersInvolved')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Workers involved must be 0 or greater'),
  body('totalWorkHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total work hours must be 0 or greater'),
];

const updateValidation = [
  body('projectId').optional().trim().notEmpty().withMessage('Project cannot be empty'),
  body('reportDate').optional().isISO8601().withMessage('Valid report date is required'),
  body('workDescription')
    .optional()
    .trim()
    .isLength({ min: 5, max: 3000 })
    .withMessage('Work description must be between 5 and 3000 characters'),
  body('workersInvolved')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Workers involved must be 0 or greater'),
  body('totalWorkHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total work hours must be 0 or greater'),
];

function handlePhotoUploadMiddleware(req, res, next) {
  uploadMiddleware.array('photos', 10)(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid image upload request',
      });
    }
    return next();
  });
}

// Photo management endpoints (placed before /:id where applicable)
router.delete('/photos/:photoId', photoCtrl.deleteReportPhoto);
router.post('/:id/photos', handlePhotoUploadMiddleware, photoCtrl.uploadReportPhotos);
router.get('/:id/photos', photoCtrl.getReportPhotos);

// Daily Progress Report CRUD endpoints
router.post('/', createValidation, ctrl.createProgressReport);
router.get('/', ctrl.listProgressReports);
router.get('/:id', ctrl.getProgressReportById);
router.put('/:id', updateValidation, ctrl.updateProgressReport);
router.delete('/:id', ctrl.deleteProgressReport);

module.exports = router;
