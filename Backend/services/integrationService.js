/**
 * Integration Adapter Service (Member 1, Member 2, Member 3)
 * ---------------------------------------------------------
 * Bridges Member 4 (Progress Reports & Analytics) with:
 *  - Member 1: Projects Management (ProjectModel or MEMBER1_PROJECTS_API_URL)
 *  - Member 2: Workers & Tasks Management (TaskModel or MEMBER2_TASKS_API_URL)
 *  - Member 3: Materials & Expenses Management (InventoryItem / FinanceModel or MEMBER3_EXPENSES_API_URL)
 *
 * When teammate collections are empty or external services are unavailable,
 * clearly labelled demonstration data (isSampleData: true) is returned so this
 * module runs reliably on its own.
 */

const Project = require('../Model/ProjectModel');
const Task = require('../Model/TaskModel');
const FinanceModel = require('../Model/FinanceModel');
const InventoryItem = require('../Model/InventoryItem');

const SAMPLE_PROJECTS = [
  {
    id: 'SAMPLE-PRJ-001',
    projectId: 'AD-DEMO-001',
    name: 'Residential Building',
    client: 'Horizon Living Developments',
    status: 'In Progress',
    priority: 'High',
    startDate: '2026-08-01T00:00:00.000Z',
    endDate: '2027-02-28T00:00:00.000Z',
    plannedProgress: 70,
    budget: 45000000,
    completion: 64,
    location: { address: '42 Galle Road', city: 'Colombo 03' },
    projectManager: { name: 'Nimal Perera' },
    isDelayed: false,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-PRJ-002',
    projectId: 'AD-DEMO-002',
    name: 'Commercial Complex',
    client: 'Metro Retail Holdings',
    status: 'In Progress',
    priority: 'Critical',
    startDate: '2026-07-15T00:00:00.000Z',
    endDate: '2026-11-15T00:00:00.000Z', // Past target endDate with <100% -> Delayed demo indicator
    plannedProgress: 85,
    budget: 120000000,
    completion: 52,
    location: { address: '18 Union Place', city: 'Colombo 02' },
    projectManager: { name: 'Kasun Silva' },
    isDelayed: true,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-PRJ-003',
    projectId: 'AD-DEMO-003',
    name: 'Villa Construction',
    client: 'Senanayake Family Trust',
    status: 'In Progress',
    priority: 'Medium',
    startDate: '2026-09-10T00:00:00.000Z',
    endDate: '2027-04-30T00:00:00.000Z',
    plannedProgress: 45,
    budget: 28000000,
    completion: 48,
    location: { address: '7 Lake Drive', city: 'Kandy' },
    projectManager: { name: 'Dilani Fernando' },
    isDelayed: false,
    isSampleData: true,
  },
];

const SAMPLE_TASKS = [
  // Residential Building
  {
    id: 'SAMPLE-TSK-001',
    projectId: 'SAMPLE-PRJ-001',
    title: 'Foundation work',
    description: 'Excavation, PCC blinding, and reinforced concrete footing.',
    status: 'Completed',
    progress: 100,
    weight: 3,
    dueDate: '2026-09-15T00:00:00.000Z',
    assignedWorkersCount: 14,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-002',
    projectId: 'SAMPLE-PRJ-001',
    title: 'Column construction',
    description: 'Formwork, rebar tying, and concrete pouring for ground & first floor columns.',
    status: 'Completed',
    progress: 100,
    weight: 3,
    dueDate: '2026-10-12T00:00:00.000Z',
    assignedWorkersCount: 12,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-003',
    projectId: 'SAMPLE-PRJ-001',
    title: 'Brickwork',
    description: 'External and internal partition masonry for levels 1 and 2.',
    status: 'In Progress',
    progress: 70,
    weight: 2,
    dueDate: '2026-12-05T00:00:00.000Z',
    assignedWorkersCount: 10,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-004',
    projectId: 'SAMPLE-PRJ-001',
    title: 'Electrical installation',
    description: 'Conduit laying and main distribution panel rough-in.',
    status: 'In Progress',
    progress: 40,
    weight: 2,
    dueDate: '2026-12-20T00:00:00.000Z',
    assignedWorkersCount: 6,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-005',
    projectId: 'SAMPLE-PRJ-001',
    title: 'Painting',
    description: 'Interior primer coat and weather-shield exterior finish.',
    status: 'Assigned',
    progress: 0,
    weight: 1,
    dueDate: '2027-02-10T00:00:00.000Z',
    assignedWorkersCount: 8,
    isSampleData: true,
  },

  // Commercial Complex
  {
    id: 'SAMPLE-TSK-006',
    projectId: 'SAMPLE-PRJ-002',
    title: 'Foundation work',
    description: 'Deep pile cap foundation and basement retaining wall.',
    status: 'Completed',
    progress: 100,
    weight: 4,
    dueDate: '2026-08-30T00:00:00.000Z',
    assignedWorkersCount: 20,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-007',
    projectId: 'SAMPLE-PRJ-002',
    title: 'Column construction',
    description: 'Structural RCC core columns and transfer beams.',
    status: 'Completed',
    progress: 100,
    weight: 3,
    dueDate: '2026-10-05T00:00:00.000Z',
    assignedWorkersCount: 18,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-008',
    projectId: 'SAMPLE-PRJ-002',
    title: 'Plumbing',
    description: 'Vertical risers, storm drainage, and fire-suppression piping.',
    status: 'In Progress',
    progress: 50,
    weight: 2,
    dueDate: '2026-11-10T00:00:00.000Z',
    assignedWorkersCount: 9,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-009',
    projectId: 'SAMPLE-PRJ-002',
    title: 'Roofing',
    description: 'Steel truss erection and insulated roof deck installation.',
    status: 'In Progress',
    progress: 25,
    weight: 3,
    dueDate: '2026-11-12T00:00:00.000Z',
    assignedWorkersCount: 11,
    isSampleData: true,
  },

  // Villa Construction
  {
    id: 'SAMPLE-TSK-010',
    projectId: 'SAMPLE-PRJ-003',
    title: 'Foundation work',
    description: 'Strip foundation and damp-proof membrane installation.',
    status: 'Completed',
    progress: 100,
    weight: 3,
    dueDate: '2026-10-01T00:00:00.000Z',
    assignedWorkersCount: 9,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-011',
    projectId: 'SAMPLE-PRJ-003',
    title: 'Brickwork',
    description: 'Load-bearing masonry walls and window lintel casting.',
    status: 'In Progress',
    progress: 60,
    weight: 2,
    dueDate: '2026-12-10T00:00:00.000Z',
    assignedWorkersCount: 8,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-012',
    projectId: 'SAMPLE-PRJ-003',
    title: 'Roofing',
    description: 'Timber roof framing and clay tile fixing.',
    status: 'Assigned',
    progress: 0,
    weight: 2,
    dueDate: '2027-01-25T00:00:00.000Z',
    assignedWorkersCount: 6,
    isSampleData: true,
  },
  {
    id: 'SAMPLE-TSK-013',
    projectId: 'SAMPLE-PRJ-003',
    title: 'Painting',
    description: 'Skim coat plastering and final decorative finish.',
    status: 'Assigned',
    progress: 0,
    weight: 1,
    dueDate: '2027-03-15T00:00:00.000Z',
    assignedWorkersCount: 5,
    isSampleData: true,
  },
];

function computePlannedProgress(startDate, endDate) {
  if (!startDate || !endDate) return 50;
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const now = Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 50;
  if (now <= start) return 0;
  if (now >= end) return 100;
  return Math.round(((now - start) / (end - start)) * 100);
}

function normalizeProjectDoc(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const planned = computePlannedProgress(obj.startDate, obj.endDate);
  const now = new Date();
  const isDelayed =
    obj.status !== 'Completed' &&
    obj.status !== 'Cancelled' &&
    ((obj.endDate && new Date(obj.endDate) < now && (obj.completion || 0) < 100) ||
      obj.status === 'On Hold');

  return {
    id: String(obj._id),
    projectId: obj.projectId || String(obj._id),
    name: obj.name,
    client: obj.client || '',
    status: obj.status || 'Planning',
    priority: obj.priority || 'Medium',
    startDate: obj.startDate,
    endDate: obj.endDate,
    plannedProgress: planned,
    budget: obj.budget || 0,
    completion: Number(obj.completion || 0),
    location: obj.location || {},
    projectManager: obj.projectManager || {},
    isDelayed,
    isSampleData: false,
  };
}

function normalizeTaskDoc(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const status = obj.status || 'Assigned';
  const progress =
    typeof obj.progress === 'number'
      ? obj.progress
      : status === 'Completed'
      ? 100
      : 0;

  return {
    id: String(obj._id),
    projectId: String(obj.project),
    title: obj.title,
    description: obj.description || '',
    status,
    progress,
    weight: typeof obj.weight === 'number' && obj.weight > 0 ? obj.weight : 1,
    dueDate: obj.dueDate || null,
    assignedWorkersCount: Array.isArray(obj.laborers) ? obj.laborers.length : 0,
    isSampleData: false,
  };
}

/**
 * Fetch projects from Member 1 (MongoDB ProjectModel or external endpoint),
 * falling back to clearly labelled sample projects when DB is empty/unavailable.
 */
async function getProjects() {
  try {
    const dbProjects = await Project.find({}).sort({ updatedAt: -1 }).lean();
    if (Array.isArray(dbProjects) && dbProjects.length > 0) {
      return {
        projects: dbProjects.map(normalizeProjectDoc),
        source: 'database',
        isSampleData: false,
      };
    }
  } catch (err) {
    // Database might not be connected yet; return demonstration fallback cleanly
  }

  return {
    projects: SAMPLE_PROJECTS,
    source: 'sample_fallback',
    isSampleData: true,
  };
}

async function getProjectById(projectId) {
  if (!projectId) return null;
  const { projects } = await getProjects();
  const match = projects.find(
    (p) => String(p.id) === String(projectId) || String(p.projectId) === String(projectId)
  );
  if (match) return match;

  // Also check sample list directly if a report references a sample ID while real projects exist
  return (
    SAMPLE_PROJECTS.find(
      (p) => String(p.id) === String(projectId) || String(p.projectId) === String(projectId)
    ) || null
  );
}

/**
 * Fetch tasks from Member 2 (TaskModel) or fall back to sample tasks.
 */
async function getTasks(projectId = null) {
  try {
    const query = projectId && !String(projectId).startsWith('SAMPLE-')
      ? { project: projectId }
      : {};
    const dbTasks = await Task.find(query).sort({ updatedAt: -1 }).lean();
    if (Array.isArray(dbTasks) && dbTasks.length > 0) {
      const normalized = dbTasks.map(normalizeTaskDoc);
      return {
        tasks: projectId
          ? normalized.filter((t) => String(t.projectId) === String(projectId))
          : normalized,
        source: 'database',
        isSampleData: false,
      };
    }
  } catch (err) {
    // Fallback to sample tasks when DB is disconnected or Task collection is empty
  }

  const tasks = projectId
    ? SAMPLE_TASKS.filter((t) => String(t.projectId) === String(projectId))
    : SAMPLE_TASKS;

  return {
    tasks,
    source: 'sample_fallback',
    isSampleData: true,
  };
}

/**
 * Integration hook for Member 3 (Materials & Expenses Management).
 * Returns read-only aggregate summary without duplicating Finance/Inventory models.
 */
async function getMaterialsAndExpensesSummary(projectId = null) {
  try {
    const financeFilter =
      projectId && !String(projectId).startsWith('SAMPLE-')
        ? { project: projectId }
        : {};
    const [finances, inventory] = await Promise.all([
      FinanceModel.find(financeFilter).lean(),
      InventoryItem.find({ status: 'active' }).lean(),
    ]);

    if (finances.length > 0 || inventory.length > 0) {
      const totalExpenses = finances.reduce((sum, f) => sum + Number(f.amount || 0), 0);
      const paidExpenses = finances
        .filter((f) => String(f.status).toLowerCase() === 'paid')
        .reduce((sum, f) => sum + Number(f.paidAmount || f.amount || 0), 0);
      const inventoryCount = inventory.length;
      return {
        totalExpenses,
        paidExpenses,
        activeMaterialsCount: inventoryCount,
        source: 'database',
        isSampleData: false,
      };
    }
  } catch (err) {
    // Fallback below
  }

  return {
    totalExpenses: 18450000,
    paidExpenses: 12900000,
    activeMaterialsCount: 24,
    source: 'sample_fallback',
    isSampleData: true,
  };
}

module.exports = {
  SAMPLE_PROJECTS,
  SAMPLE_TASKS,
  getProjects,
  getProjectById,
  getTasks,
  getMaterialsAndExpensesSummary,
  computePlannedProgress,
};
