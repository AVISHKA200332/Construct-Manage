/**
 * Photo Storage Service (Member 4)
 * ---------------------------------
 * - Supports JPG, JPEG, PNG, and WEBP up to 5 MB per image.
 * - Uses Cloudinary when CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and
 *   CLOUDINARY_API_SECRET are configured in Backend/.env.
 * - Automatically falls back to local disk storage under
 *   Backend/uploads/progress-photos when Cloudinary credentials are absent.
 */

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const LOCAL_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'progress-photos');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 10,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(
        new Error('Only JPG, JPEG, PNG, and WEBP image files are allowed.')
      );
    }
    return cb(null, true);
  },
});

function ensureLocalDir() {
  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
}

function uploadBufferToCloudinary(buffer, originalName) {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'construct-manage/progress-photos',
        resource_type: 'image',
        use_filename: true,
        unique_filename: true,
        filename_override: path.parse(originalName || 'site-photo').name,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id,
          storageProvider: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
}

async function saveBufferLocally(buffer, originalName) {
  ensureLocalDir();
  const ext = path.extname(originalName || '.jpg').toLowerCase() || '.jpg';
  const safeBase = path
    .parse(originalName || 'photo')
    .name.replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
  await fs.promises.writeFile(fullPath, buffer);
  return {
    imageUrl: `/uploads/progress-photos/${filename}`,
    publicId: filename,
    storageProvider: 'local',
  };
}

/**
 * Upload a single multer file object to Cloudinary or local fallback storage.
 */
async function storePhotoFile(file) {
  if (!file || !file.buffer) {
    throw new Error('Invalid image file payload');
  }
  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(file.buffer, file.originalname);
  }
  return saveBufferLocally(file.buffer, file.originalname);
}

/**
 * Delete stored image from Cloudinary or local disk.
 */
async function deleteStoredPhoto(photo) {
  if (!photo) return;
  try {
    if (photo.storageProvider === 'cloudinary' && photo.publicId && isCloudinaryConfigured()) {
      configureCloudinary();
      await cloudinary.uploader.destroy(photo.publicId);
      return;
    }
    if (photo.storageProvider === 'local' && photo.publicId) {
      const safeName = path.basename(photo.publicId);
      const targetPath = path.join(LOCAL_UPLOAD_DIR, safeName);
      if (fs.existsSync(targetPath)) {
        await fs.promises.unlink(targetPath);
      }
    }
  } catch (err) {
    console.error('Photo storage cleanup warning:', err.message);
  }
}

module.exports = {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  isCloudinaryConfigured,
  uploadMiddleware,
  storePhotoFile,
  deleteStoredPhoto,
};
