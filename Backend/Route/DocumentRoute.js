const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Project = require('../Model/ProjectModel');
const authMiddleware = require('../middleware/authMiddleware');
const { canAccessProject } = require('../utils/accessControl');

const UPLOAD_DIR = path.join(__dirname, '../uploads/documents');

// Configure multer for file storage inside Backend/uploads/documents
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    try {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    } catch (e) {
      // ignore mkdir errors, multer will handle if directory missing
    }
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${safeName}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB limit
});

// POST /projects/:id/upload-document
router.post('/projects/:id/upload-document', authMiddleware, upload.single('document'), async (req, res) => {
  try {
    const projectId = req.params.id;
    const file = req.file;
    if (!file) return res.status(400).json({ message: 'No file uploaded' });

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this project' });
    }

    const doc = {
      filename: file.originalname,
      url: `/uploads/documents/${file.filename}`,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    };
    project.documents.push(doc);
    await project.save();
    const savedDoc = project.documents[project.documents.length - 1];
    res.status(200).json({ message: 'Document uploaded', document: savedDoc });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload document', error: err.message });
  }
});

// DELETE /projects/:id/documents/:docId
router.delete('/projects/:id/documents/:docId', authMiddleware, async (req, res) => {
  try {
    const { id, docId } = req.params;
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this project' });
    }

    const doc = project.documents.id(docId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    // Best-effort file removal from disk
    if (doc.url) {
      const filename = path.basename(doc.url);
      const filePath = path.join(UPLOAD_DIR, filename);
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, () => {});
      }
    }

    project.documents.pull(docId);
    await project.save();
    res.status(200).json({ message: 'Document deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete document', error: err.message });
  }
});

module.exports = router;
