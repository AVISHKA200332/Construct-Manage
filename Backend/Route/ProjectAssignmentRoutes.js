const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbac');
const Project = require('../Model/ProjectModel');
const User = require('../Model/UserModel');
const { canAccessProject } = require('../utils/accessControl');

router.use(auth);

// Admin assigns Project Manager to a project
router.post('/:id/assign-site-manager', requireRole('Admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const { siteManagerId } = req.body;
    const proj = await Project.findById(id);
    if (!proj) return res.status(404).json({ success: false, message: 'Project not found' });

    if (!siteManagerId) {
      proj.siteManager = null;
      await proj.save();
      return res.json({ success: true, project: proj });
    }

    const user = await User.findById(siteManagerId);
    if (!user || !['Project Manager', 'Site Manager'].includes(user.role)) {
      return res.status(400).json({ success: false, message: 'Invalid project manager' });
    }
    proj.siteManager = siteManagerId;
    await proj.save();
    await proj.populate('siteManager', 'name gmail role');
    res.json({ success: true, project: proj });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to assign site manager', error: e.message });
  }
});

// Admin & Project Manager can assign a Site Supervisor to a project
router.post('/:id/assign-supervisor', requireRole('Admin', 'Project Manager', 'Site Manager'), async (req, res) => {
  try {
    const { id } = req.params;
    const { supervisorId } = req.body;
    const proj = await Project.findById(id);
    if (!proj) return res.status(404).json({ success: false, message: 'Project not found' });
    if (!canAccessProject(req.user, proj)) {
      return res.status(403).json({ success: false, message: 'Forbidden: not your assigned project' });
    }

    const user = await User.findById(supervisorId);
    if (!user || !['Site Supervisor', 'Supervisor'].includes(user.role)) {
      return res.status(400).json({ success: false, message: 'Invalid site supervisor' });
    }

    proj.supervisors = proj.supervisors || [];
    if (!proj.supervisors.find((x) => String(x) === String(supervisorId))) {
      proj.supervisors.push(supervisorId);
    }
    await proj.save();
    await proj.populate('supervisors', 'name gmail role');
    res.json({ success: true, project: proj });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to assign supervisor', error: e.message });
  }
});

// Admin & Project Manager can remove a Site Supervisor from a project
router.delete('/:id/remove-supervisor/:supervisorId', requireRole('Admin', 'Project Manager', 'Site Manager'), async (req, res) => {
  try {
    const { id, supervisorId } = req.params;
    const proj = await Project.findById(id);
    if (!proj) return res.status(404).json({ success: false, message: 'Project not found' });
    if (!canAccessProject(req.user, proj)) {
      return res.status(403).json({ success: false, message: 'Forbidden: not your assigned project' });
    }

    proj.supervisors = (proj.supervisors || []).filter((x) => String(x) !== String(supervisorId));
    await proj.save();
    await proj.populate('supervisors', 'name gmail role');
    res.json({ success: true, project: proj });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to remove supervisor', error: e.message });
  }
});

// Admin & Project Manager can link a client user to a project (for client portal view)
router.post('/:id/add-client', requireRole('Admin', 'Project Manager'), async (req, res) => {
  try {
    const { id } = req.params;
    const { clientId } = req.body;
    const proj = await Project.findById(id);
    if (!proj) return res.status(404).json({ success: false, message: 'Project not found' });
    if (!canAccessProject(req.user, proj)) {
      return res.status(403).json({ success: false, message: 'Forbidden: not your assigned project' });
    }
    const user = await User.findById(clientId);
    if (!user || user.role !== 'Client') return res.status(400).json({ success: false, message: 'Invalid client' });
    proj.clients = proj.clients || [];
    if (!proj.clients.find((x) => String(x) === String(clientId))) proj.clients.push(clientId);
    await proj.save();
    await proj.populate('clients', 'name gmail role');
    res.json({ success: true, project: proj });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to add client to project', error: e.message });
  }
});

// Optional admin utility: backfill siteManager by matching projectManager.name
router.post('/backfill/site-managers', requireRole('Admin'), async (req, res) => {
  try {
    const managers = await User.find({ role: { $in: ['Project Manager', 'Site Manager'] } }).select('_id name');
    const nameMap = new Map(managers.map((m) => [String(m.name).toLowerCase(), m._id]));
    const projects = await Project.find({ $or: [{ siteManager: { $exists: false } }, { siteManager: null }] });
    let updated = 0;
    for (const p of projects) {
      const pmName = p?.projectManager?.name ? String(p.projectManager.name).toLowerCase() : '';
      if (pmName && nameMap.has(pmName)) {
        p.siteManager = nameMap.get(pmName);
        await p.save();
        updated++;
      }
    }
    res.json({ success: true, updated });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Backfill failed', error: e.message });
  }
});

module.exports = router;
