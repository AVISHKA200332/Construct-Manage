const Project = require('../Model/ProjectModel');
const Task = require('../Model/TaskModel');
const { applyProjectListFilter } = require('../utils/accessControl');

// Role-based dashboard summary with live aggregations
exports.getDashboard = async (req, res) => {
  try {
    const role = req.user?.role;
    const filter = applyProjectListFilter({}, req.user);
    const projects = await Project.find(filter)
      .select('projectId name client status priority startDate endDate budget completion updatedAt createdAt')
      .sort({ updatedAt: -1 })
      .lean();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const totalProjects = projects.length;
    const byStatus = projects.reduce((acc, p) => {
      const key = p.status || 'Unknown';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const overdueProjects = projects.filter(
      (p) => p.endDate && new Date(p.endDate) < today && !['Completed', 'Cancelled'].includes(p.status)
    );

    const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
    const avgCompletion = totalProjects > 0
      ? Math.round(projects.reduce((sum, p) => sum + (Number(p.completion) || 0), 0) / totalProjects)
      : 0;

    let taskSummary = null;
    if (['Admin', 'Project Manager', 'Site Manager'].includes(role)) {
      const tasks = await Task.find().select('status progress').lean();
      taskSummary = {
        total: tasks.length,
        assigned: tasks.filter((t) => t.status === 'Assigned').length,
        inProgress: tasks.filter((t) => t.status === 'In Progress').length,
        completed: tasks.filter((t) => t.status === 'Completed').length,
      };
    } else if (['Site Supervisor', 'Supervisor'].includes(role)) {
      const tasks = await Task.find({ supervisor: req.user._id }).select('status progress').lean();
      taskSummary = {
        total: tasks.length,
        assigned: tasks.filter((t) => t.status === 'Assigned').length,
        inProgress: tasks.filter((t) => t.status === 'In Progress').length,
        completed: tasks.filter((t) => t.status === 'Completed').length,
      };
    } else if (role === 'Labor') {
      const tasks = await Task.find({ laborers: req.user._id }).select('status progress').lean();
      taskSummary = {
        total: tasks.length,
        assigned: tasks.filter((t) => t.status === 'Assigned').length,
        inProgress: tasks.filter((t) => t.status === 'In Progress').length,
        completed: tasks.filter((t) => t.status === 'Completed').length,
      };
    }

    res.json({
      success: true,
      role,
      summary: {
        totalProjects,
        byStatus,
        overdueCount: overdueProjects.length,
        totalBudget,
        avgCompletion,
      },
      taskSummary,
      recentProjects: projects.slice(0, 5),
      overdueProjects: overdueProjects.slice(0, 5),
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to load dashboard', error: err.message });
  }
};
