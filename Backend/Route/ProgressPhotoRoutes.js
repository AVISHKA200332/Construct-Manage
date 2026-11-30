const express = require('express');
const router = express.Router();
const optionalProgressAuth = require('../middleware/optionalProgressAuth');
const photoCtrl = require('../Controllers/ReportPhotoController');

router.use(optionalProgressAuth);
router.get('/', photoCtrl.listGalleryPhotos);

module.exports = router;
