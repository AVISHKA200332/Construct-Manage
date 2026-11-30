/**
 * Progress Calculation Engine (Member 4)
 * --------------------------------------
 * Strictly separates three distinct progress metrics:
 *  1. taskCompletionPercentage    : Completion % of an individual task/activity (0-100)
 *  2. projectCompletionPercentage : Overall project completion % (Simple or Weighted)
 *  3. weeklyProgressPercentage    : Progress achieved/recorded within a 7-day reporting window
 *
 * Formulas:
 *  - Simple  : (Completed Tasks / Total Tasks) * 100
 *  - Weighted: SUM(Task Weight * Task Completion %) / SUM(Task Weights)
 *
 * Every calculation guards against empty lists and division by zero.
 */

const mongoose = require('mongoose');
const Project = require('../Model/ProjectModel');

const clampPercent = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num * 100) / 100));
};

/**
 * Compute individual task completion percentages and status counts.
 * @param {Array} tasks
 */
function summarizeTasks(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      pendingTasks: 0,
      hasNoTasks: true,
      averageTaskCompletionPercentage: 0,
      taskItems: [],
    };
  }

  let completedTasks = 0;
  let inProgressTasks = 0;
  let pendingTasks = 0;
  let completionSum = 0;

  const taskItems = tasks.map((t) => {
    const status = String(t.status || 'Assigned');
    const isCompleted = status === 'Completed' || Number(t.progress) >= 100;
    const isInProgress =
      !isCompleted && (status === 'In Progress' || Number(t.progress) > 0);

    if (isCompleted) completedTasks += 1;
    else if (isInProgress) inProgressTasks += 1;
    else pendingTasks += 1;

    const pct = clampPercent(
      typeof t.progress === 'number'
        ? t.progress
        : typeof t.completionPercentage === 'number'
        ? t.completionPercentage
        : isCompleted
        ? 100
        : 0
    );

    const weight = Number(t.weight) > 0 ? Number(t.weight) : 1;
    completionSum += pct;

    return {
      id: t.id || String(t._id || ''),
      title: t.title || t.activityName || 'Untitled Task',
      status: isCompleted ? 'Completed' : isInProgress ? 'In Progress' : 'Pending',
      taskCompletionPercentage: pct,
      weight,
    };
  });

  const averageTaskCompletionPercentage =
    tasks.length > 0 ? clampPercent(completionSum / tasks.length) : 0;

  return {
    totalTasks: tasks.length,
    completedTasks,
    inProgressTasks,
    pendingTasks,
    hasNoTasks: false,
    averageTaskCompletionPercentage,
    taskItems,
  };
}

/**
 * Simple Project Progress:
 * Progress Percentage = (Completed Tasks / Total Tasks) * 100
 */
function calculateSimpleProjectProgress(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) return 0;
  const { completedTasks, totalTasks } = summarizeTasks(tasks);
  if (totalTasks <= 0) return 0;
  return clampPercent((completedTasks / totalTasks) * 100);
}

/**
 * Weighted Project Progress:
 * Overall Progress = SUM(Task Weight * Task Completion %) / SUM(Task Weights)
 */
function calculateWeightedProjectProgress(tasks = []) {
  if (!Array.isArray(tasks) || tasks.length === 0) return 0;
  const { taskItems } = summarizeTasks(tasks);
  let weightedSum = 0;
  let totalWeight = 0;

  for (const item of taskItems) {
    const w = Number(item.weight) > 0 ? Number(item.weight) : 1;
    weightedSum += w * item.taskCompletionPercentage;
    totalWeight += w;
  }

  if (totalWeight <= 0) return 0;
  return clampPercent(weightedSum / totalWeight);
}

/**
 * Weekly Progress Percentage:
 * Evaluates activity completion logged inside daily reports for a reporting week.
 * Falls back safely to 0 when no daily reports or activities exist in that period.
 */
function calculateWeeklyProgress(dailyReports = [], activities = []) {
  if (Array.isArray(activities) && activities.length > 0) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const act of activities) {
      const w = Number(act.weight) > 0 ? Number(act.weight) : 1;
      const pct =
        typeof act.completionPercentage === 'number'
          ? act.completionPercentage
          : act.status === 'Completed'
          ? 100
          : 0;
      weightedSum += w * clampPercent(pct);
      totalWeight += w;
    }
    if (totalWeight > 0) return clampPercent(weightedSum / totalWeight);
  }

  if (Array.isArray(dailyReports) && dailyReports.length > 0) {
    const valid = dailyReports
      .map((r) => Number(r?.progressSnapshot?.weeklyProgressPercentage))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (valid.length > 0) {
      const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
      return clampPercent(avg);
    }
  }

  return 0;
}

/**
 * Compute full progress breakdown for a project given its tasks & report activities.
 */
function calculateProjectProgressBreakdown({
  tasks = [],
  activities = [],
  dailyReports = [],
  mode = 'weighted',
}) {
  const normalizedMode = mode === 'simple' ? 'simple' : 'weighted';
  const sourceItems = tasks.length > 0 ? tasks : activities;
  const summary = summarizeTasks(sourceItems);
  const simpleProjectProgress = calculateSimpleProjectProgress(sourceItems);
  const weightedProjectProgress = calculateWeightedProjectProgress(sourceItems);
  const projectCompletionPercentage =
    normalizedMode === 'simple' ? simpleProjectProgress : weightedProjectProgress;
  const weeklyProgressPercentage = calculateWeeklyProgress(dailyReports, activities);

  const totalWeights = summary.taskItems.reduce((s, t) => s + t.weight, 0);
  const taskItemsWithContribution = summary.taskItems.map((item) => ({
    ...item,
    weightedContributionPercentage:
      totalWeights > 0
        ? clampPercent((item.weight * item.taskCompletionPercentage) / totalWeights)
        : 0,
  }));

  return {
    ...summary,
    taskItems: taskItemsWithContribution,
    totalWeights,
    simpleProjectCompletionPercentage: simpleProjectProgress,
    weightedProjectCompletionPercentage: weightedProjectProgress,
    projectCompletionPercentage,
    weeklyProgressPercentage,
    calculationMode: normalizedMode,
  };
}

/**
 * Sync recalculated project completion to Member 1's Project document when
 * the project exists as a MongoDB record (safe no-op for sample projects).
 */
async function syncProjectCompletionIfPersisted(projectId, completionPercentage) {
  if (!mongoose.Types.ObjectId.isValid(projectId)) return { synced: false, reason: 'sample_or_external' };
  try {
    const updated = await Project.findByIdAndUpdate(
      projectId,
      { $set: { completion: clampPercent(completionPercentage) } },
      { new: true }
    ).lean();
    return { synced: Boolean(updated), projectCompletion: updated?.completion ?? null };
  } catch (err) {
    return { synced: false, error: err.message };
  }
}

module.exports = {
  clampPercent,
  summarizeTasks,
  calculateSimpleProjectProgress,
  calculateWeightedProjectProgress,
  calculateWeeklyProgress,
  calculateProjectProgressBreakdown,
  syncProjectCompletionIfPersisted,
};
