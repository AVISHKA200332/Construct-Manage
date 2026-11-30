/**
 * Demonstration Seed Service for Member 4 (Progress Reports & Analytics)
 * ----------------------------------------------------------------------
 * Populates realistic sample data (12 daily reports + activities + 3 weekly
 * reports) ONLY when the progress_reports collection is empty, and flags
 * every seeded document with `isSampleData: true` so demonstration data is
 * clearly distinguished from live user entries.
 */

const ProgressReport = require('../Model/ProgressReportModel');
const ReportActivity = require('../Model/ReportActivityModel');
const WeeklyReport = require('../Model/WeeklyReportModel');

const daysAgo = (days) => {
  const d = new Date();
  d.setHours(10, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
};

const SEED_REPORTS = [
  {
    reportCode: 'DPR-DEMO-001',
    projectId: 'SAMPLE-PRJ-001',
    projectName: 'Residential Building',
    reportDate: daysAgo(34),
    workDescription: 'Completed ground floor footing excavation and poured lean concrete blinding across Grid A-D.',
    workersInvolved: 14,
    totalWorkHours: 112,
    challenges: 'Minor groundwater seepage at Grid C trench.',
    delays: '2-hour pump dewatering delay in the morning.',
    remarks: 'Subgrade inspected and approved by structural engineer.',
    progressSnapshot: { taskCompletionPercentage: 100, projectCompletionPercentage: 25, weeklyProgressPercentage: 18 },
    createdBy: { name: 'Kasun Jayawardena', role: 'Site Supervisor' },
    activities: [
      { taskId: 'SAMPLE-TSK-001', activityName: 'Foundation work', description: 'Trench excavation & PCC blinding', status: 'Completed', completionPercentage: 100, weight: 3 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-002',
    projectId: 'SAMPLE-PRJ-001',
    projectName: 'Residential Building',
    reportDate: daysAgo(27),
    workDescription: 'Erected formwork and tied high-tensile rebar cages for 12 ground-floor columns.',
    workersInvolved: 12,
    totalWorkHours: 96,
    challenges: 'Tight rebar spacing around beam-column junctions.',
    delays: 'None',
    remarks: 'Cover blocks verified prior to shuttering closure.',
    progressSnapshot: { taskCompletionPercentage: 85, projectCompletionPercentage: 40, weeklyProgressPercentage: 22 },
    createdBy: { name: 'Kasun Jayawardena', role: 'Site Supervisor' },
    activities: [
      { taskId: 'SAMPLE-TSK-002', activityName: 'Column construction', description: 'Column rebar and formwork', status: 'Completed', completionPercentage: 100, weight: 3 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-003',
    projectId: 'SAMPLE-PRJ-001',
    projectName: 'Residential Building',
    reportDate: daysAgo(18),
    workDescription: 'Laid Level 1 perimeter brickwork and cured previously cast concrete columns.',
    workersInvolved: 10,
    totalWorkHours: 80,
    challenges: 'Brick pallet delivery arrived 90 minutes late due to traffic.',
    delays: 'Delayed north wing masonry start by 1.5 hours.',
    remarks: 'Mortar mix ratio 1:5 maintained consistently.',
    progressSnapshot: { taskCompletionPercentage: 55, projectCompletionPercentage: 52, weeklyProgressPercentage: 20 },
    createdBy: { name: 'Nimal Perera', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-003', activityName: 'Brickwork', description: 'Level 1 external wall masonry', status: 'In Progress', completionPercentage: 55, weight: 2 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-004',
    projectId: 'SAMPLE-PRJ-001',
    projectName: 'Residential Building',
    reportDate: daysAgo(6),
    workDescription: 'Continued Level 2 internal partition brickwork and started PVC electrical conduit chasing.',
    workersInvolved: 15,
    totalWorkHours: 120,
    challenges: 'Coordination needed between masonry and electrical team at staircase core.',
    delays: 'None',
    remarks: 'All conduit runs photographed before plastering.',
    progressSnapshot: { taskCompletionPercentage: 70, projectCompletionPercentage: 64, weeklyProgressPercentage: 26 },
    createdBy: { name: 'Nimal Perera', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-003', activityName: 'Brickwork', description: 'Level 2 partition masonry', status: 'In Progress', completionPercentage: 70, weight: 2 },
      { taskId: 'SAMPLE-TSK-004', activityName: 'Electrical installation', description: 'Wall chasing and PVC conduits', status: 'In Progress', completionPercentage: 40, weight: 2 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-005',
    projectId: 'SAMPLE-PRJ-001',
    projectName: 'Residential Building',
    reportDate: daysAgo(2),
    workDescription: 'Installed main distribution board back-box and pulled sub-main conduits on Level 1.',
    workersInvolved: 8,
    totalWorkHours: 64,
    challenges: 'Waiting for 3-phase isolator approval.',
    delays: 'Half-day hold on DB termination.',
    remarks: 'Continuity tests passed on installed circuits.',
    progressSnapshot: { taskCompletionPercentage: 65, projectCompletionPercentage: 66, weeklyProgressPercentage: 28 },
    createdBy: { name: 'Kasun Jayawardena', role: 'Site Supervisor' },
    activities: [
      { taskId: 'SAMPLE-TSK-004', activityName: 'Electrical installation', description: 'DB back-box & conduit pull', status: 'In Progress', completionPercentage: 50, weight: 2 },
    ],
  },

  // Commercial Complex
  {
    reportCode: 'DPR-DEMO-006',
    projectId: 'SAMPLE-PRJ-002',
    projectName: 'Commercial Complex',
    reportDate: daysAgo(30),
    workDescription: 'Completed pile cap concrete pour (Grade 35) for Zone B basement foundation.',
    workersInvolved: 20,
    totalWorkHours: 170,
    challenges: 'Heavy afternoon rain required continuous tarpaulin protection.',
    delays: 'Ready-mix truck #4 delayed 45 minutes.',
    remarks: 'Slump test 110mm passed; 6 test cubes taken.',
    progressSnapshot: { taskCompletionPercentage: 100, projectCompletionPercentage: 30, weeklyProgressPercentage: 24 },
    createdBy: { name: 'Kasun Silva', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-006', activityName: 'Foundation work', description: 'Zone B pile cap concrete pour', status: 'Completed', completionPercentage: 100, weight: 4 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-007',
    projectId: 'SAMPLE-PRJ-002',
    projectName: 'Commercial Complex',
    reportDate: daysAgo(20),
    workDescription: 'Cast core shear columns up to Mezzanine slab soffit level.',
    workersInvolved: 18,
    totalWorkHours: 144,
    challenges: 'Tower crane wind-speed hold for 1 hour.',
    delays: 'Crane lifting paused between 14:00 and 15:00.',
    remarks: 'Verticality tolerance within 4mm.',
    progressSnapshot: { taskCompletionPercentage: 100, projectCompletionPercentage: 45, weeklyProgressPercentage: 21 },
    createdBy: { name: 'Kasun Silva', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-007', activityName: 'Column construction', description: 'Core shear column concrete pour', status: 'Completed', completionPercentage: 100, weight: 3 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-008',
    projectId: 'SAMPLE-PRJ-002',
    projectName: 'Commercial Complex',
    reportDate: daysAgo(9),
    workDescription: 'Installed uPVC vertical soil/waste risers and pressure-tested fire hydrant line.',
    workersInvolved: 9,
    totalWorkHours: 72,
    challenges: 'Shaft access clearance restricted on Level 3.',
    delays: 'Re-routing of 110mm storm pipe caused 3-hour delay.',
    remarks: 'Hydro-test held at 10 bar for 2 hours with zero leaks.',
    progressSnapshot: { taskCompletionPercentage: 50, projectCompletionPercentage: 50, weeklyProgressPercentage: 16 },
    createdBy: { name: 'Ruwan Wickramasinghe', role: 'Site Supervisor' },
    activities: [
      { taskId: 'SAMPLE-TSK-008', activityName: 'Plumbing', description: 'Vertical risers & fire line test', status: 'In Progress', completionPercentage: 50, weight: 2 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-009',
    projectId: 'SAMPLE-PRJ-002',
    projectName: 'Commercial Complex',
    reportDate: daysAgo(3),
    workDescription: 'Fabricated and hoisted primary steel roof trusses #1 through #4.',
    workersInvolved: 11,
    totalWorkHours: 88,
    challenges: 'High gust winds slowed crane rigging during afternoon shift.',
    delays: 'Truss #5 erection postponed to next shift.',
    remarks: 'Torque wrench verification completed on all gusset bolts.',
    progressSnapshot: { taskCompletionPercentage: 25, projectCompletionPercentage: 52, weeklyProgressPercentage: 15 },
    createdBy: { name: 'Kasun Silva', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-009', activityName: 'Roofing', description: 'Steel roof truss hoisting', status: 'In Progress', completionPercentage: 25, weight: 3 },
    ],
  },

  // Villa Construction
  {
    reportCode: 'DPR-DEMO-010',
    projectId: 'SAMPLE-PRJ-003',
    projectName: 'Villa Construction',
    reportDate: daysAgo(24),
    workDescription: 'Completed strip foundation concrete placement and applied bituminous damp-proof course.',
    workersInvolved: 9,
    totalWorkHours: 72,
    challenges: 'Rocky soil pocket encountered along west boundary.',
    delays: 'Breaker attachment used for 4 hours.',
    remarks: 'Plinth beam starter bars aligned.',
    progressSnapshot: { taskCompletionPercentage: 100, projectCompletionPercentage: 32, weeklyProgressPercentage: 25 },
    createdBy: { name: 'Dilani Fernando', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-010', activityName: 'Foundation work', description: 'Strip footing & DPC application', status: 'Completed', completionPercentage: 100, weight: 3 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-011',
    projectId: 'SAMPLE-PRJ-003',
    projectName: 'Villa Construction',
    reportDate: daysAgo(11),
    workDescription: 'Completed living room and master suite masonry up to window sill height.',
    workersInvolved: 8,
    totalWorkHours: 64,
    challenges: 'None',
    delays: 'None',
    remarks: 'Clean jointing and plumb alignment verified.',
    progressSnapshot: { taskCompletionPercentage: 60, projectCompletionPercentage: 44, weeklyProgressPercentage: 20 },
    createdBy: { name: 'Dilani Fernando', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-011', activityName: 'Brickwork', description: 'Masonry to window sill height', status: 'In Progress', completionPercentage: 60, weight: 2 },
    ],
  },
  {
    reportCode: 'DPR-DEMO-012',
    projectId: 'SAMPLE-PRJ-003',
    projectName: 'Villa Construction',
    reportDate: daysAgo(1),
    workDescription: 'Cast precast concrete lintels over patio openings and stacked seasoned roofing timber.',
    workersInvolved: 7,
    totalWorkHours: 56,
    challenges: 'Access road narrowed by utility trenching outside site.',
    delays: 'Timber unloading delayed 40 minutes.',
    remarks: 'Ready for roof wall-plate installation next week.',
    progressSnapshot: { taskCompletionPercentage: 75, projectCompletionPercentage: 48, weeklyProgressPercentage: 22 },
    createdBy: { name: 'Dilani Fernando', role: 'Project Manager' },
    activities: [
      { taskId: 'SAMPLE-TSK-011', activityName: 'Brickwork', description: 'Lintel casting & curing', status: 'In Progress', completionPercentage: 75, weight: 2 },
      { taskId: 'SAMPLE-TSK-012', activityName: 'Roofing', description: 'Roofing timber delivery & treatment', status: 'Pending', completionPercentage: 10, weight: 2 },
    ],
  },
];

async function seedProgressModuleData() {
  try {
    const existingCount = await ProgressReport.countDocuments();
    if (existingCount > 0) {
      return { seeded: false, reason: 'existing_records_present', count: existingCount };
    }

    const createdReports = [];
    for (const item of SEED_REPORTS) {
      const { activities, ...reportFields } = item;
      const createdReport = await ProgressReport.create({
        ...reportFields,
        isSampleData: true,
      });
      createdReports.push(createdReport);

      if (Array.isArray(activities) && activities.length > 0) {
        await ReportActivity.insertMany(
          activities.map((act) => ({
            reportId: createdReport._id,
            projectId: createdReport.projectId,
            taskId: act.taskId || null,
            activityName: act.activityName,
            description: act.description || '',
            status: act.status || 'In Progress',
            completionPercentage: act.completionPercentage ?? 0,
            weight: act.weight ?? 1,
          }))
        );
      }
    }

    // Create 3 realistic initial weekly reports from the seeded daily reports
    const weeklySeeds = [
      {
        weeklyCode: 'WPR-DEMO-001',
        projectId: 'SAMPLE-PRJ-001',
        projectName: 'Residential Building',
        startDate: daysAgo(7),
        endDate: daysAgo(0),
        summary: 'Weekly summary for Residential Building: Level 2 brickwork progressed to 70% and electrical rough-in reached 50%. Minor hold on 3-phase isolator approval.',
        completedActivities: [
          { activityName: 'Foundation work', description: 'Previously completed & signed off', reportDate: daysAgo(34) },
          { activityName: 'Column construction', description: 'Ground & 1st floor columns completed', reportDate: daysAgo(27) },
        ],
        pendingActivities: [
          { activityName: 'Brickwork', description: 'Level 2 partition masonry', status: 'In Progress', completionPercentage: 70 },
          { activityName: 'Electrical installation', description: 'DB back-box & conduit pull', status: 'In Progress', completionPercentage: 50 },
        ],
        delaysAndChallenges: [
          { reportDate: daysAgo(2), reportCode: 'DPR-DEMO-005', challenges: 'Waiting for 3-phase isolator approval.', delays: 'Half-day hold on DB termination.' },
        ],
        completedTasksCount: 2,
        pendingTasksCount: 3,
        totalWorkersLogged: 23,
        totalHoursLogged: 184,
        plannedProgress: 70,
        actualProgress: 64,
        weeklyProgress: 27,
        dailyReportIds: createdReports.filter((r) => r.projectId === 'SAMPLE-PRJ-001').slice(-2).map((r) => r._id),
        generatedBy: { name: 'Nimal Perera', role: 'Project Manager' },
        isSampleData: true,
      },
      {
        weeklyCode: 'WPR-DEMO-002',
        projectId: 'SAMPLE-PRJ-002',
        projectName: 'Commercial Complex',
        startDate: daysAgo(10),
        endDate: daysAgo(0),
        summary: 'Weekly summary for Commercial Complex: Plumbing risers passed 10-bar pressure test and steel roof truss erection started (25%). Project behind baseline schedule due to wind holds.',
        completedActivities: [
          { activityName: 'Foundation work', description: 'Zone B pile cap concrete pour', reportDate: daysAgo(30) },
          { activityName: 'Column construction', description: 'Core shear column concrete pour', reportDate: daysAgo(20) },
        ],
        pendingActivities: [
          { activityName: 'Plumbing', description: 'Vertical risers & fire line test', status: 'In Progress', completionPercentage: 50 },
          { activityName: 'Roofing', description: 'Steel roof truss hoisting', status: 'In Progress', completionPercentage: 25 },
        ],
        delaysAndChallenges: [
          { reportDate: daysAgo(9), reportCode: 'DPR-DEMO-008', challenges: 'Shaft access clearance restricted on Level 3.', delays: 'Re-routing of 110mm storm pipe caused 3-hour delay.' },
          { reportDate: daysAgo(3), reportCode: 'DPR-DEMO-009', challenges: 'High gust winds slowed crane rigging during afternoon shift.', delays: 'Truss #5 erection postponed to next shift.' },
        ],
        completedTasksCount: 2,
        pendingTasksCount: 2,
        totalWorkersLogged: 20,
        totalHoursLogged: 160,
        plannedProgress: 85,
        actualProgress: 52,
        weeklyProgress: 16,
        dailyReportIds: createdReports.filter((r) => r.projectId === 'SAMPLE-PRJ-002').slice(-2).map((r) => r._id),
        generatedBy: { name: 'Kasun Silva', role: 'Project Manager' },
        isSampleData: true,
      },
      {
        weeklyCode: 'WPR-DEMO-003',
        projectId: 'SAMPLE-PRJ-003',
        projectName: 'Villa Construction',
        startDate: daysAgo(12),
        endDate: daysAgo(0),
        summary: 'Weekly summary for Villa Construction: Masonry up to lintel level (75%) and roofing timber delivered on site. Slightly ahead of planned baseline.',
        completedActivities: [
          { activityName: 'Foundation work', description: 'Strip footing & DPC application', reportDate: daysAgo(24) },
        ],
        pendingActivities: [
          { activityName: 'Brickwork', description: 'Lintel casting & curing', status: 'In Progress', completionPercentage: 75 },
          { activityName: 'Roofing', description: 'Roofing timber delivery & treatment', status: 'Pending', completionPercentage: 10 },
        ],
        delaysAndChallenges: [
          { reportDate: daysAgo(1), reportCode: 'DPR-DEMO-012', challenges: 'Access road narrowed by utility trenching outside site.', delays: 'Timber unloading delayed 40 minutes.' },
        ],
        completedTasksCount: 1,
        pendingTasksCount: 3,
        totalWorkersLogged: 15,
        totalHoursLogged: 120,
        plannedProgress: 45,
        actualProgress: 48,
        weeklyProgress: 21,
        dailyReportIds: createdReports.filter((r) => r.projectId === 'SAMPLE-PRJ-003').slice(-2).map((r) => r._id),
        generatedBy: { name: 'Dilani Fernando', role: 'Project Manager' },
        isSampleData: true,
      },
    ];

    await WeeklyReport.insertMany(weeklySeeds);

    return {
      seeded: true,
      dailyReportsCount: createdReports.length,
      weeklyReportsCount: weeklySeeds.length,
    };
  } catch (err) {
    console.error('Progress module seed error:', err.message);
    return { seeded: false, error: err.message };
  }
}

module.exports = { seedProgressModuleData };
