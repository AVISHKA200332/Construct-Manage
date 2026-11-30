const assert = require('assert');
const engine = require('../services/progressEngine');

// 1. Zero-task project (division-by-zero protection)
const emptyBreakdown = engine.calculateProjectProgressBreakdown({
  tasks: [],
  activities: [],
  dailyReports: [],
  mode: 'weighted',
});
assert.strictEqual(emptyBreakdown.hasNoTasks, true);
assert.strictEqual(emptyBreakdown.simpleProjectCompletionPercentage, 0);
assert.strictEqual(emptyBreakdown.weightedProjectCompletionPercentage, 0);
assert.strictEqual(emptyBreakdown.projectCompletionPercentage, 0);
assert.strictEqual(emptyBreakdown.averageTaskCompletionPercentage, 0);
assert.strictEqual(emptyBreakdown.weeklyProgressPercentage, 0);

// 2. Simple vs Weighted distinction & distinct Task/Project/Weekly metrics
const sampleTasks = [
  { id: '1', title: 'Foundation', status: 'Completed', progress: 100, weight: 4 },
  { id: '2', title: 'Brickwork', status: 'In Progress', progress: 50, weight: 2 },
  { id: '3', title: 'Painting', status: 'Assigned', progress: 0, weight: 1 },
];
const sampleActivities = [
  { activityName: 'Brickwork', status: 'In Progress', completionPercentage: 50, weight: 2 },
];

const simple = engine.calculateProjectProgressBreakdown({
  tasks: sampleTasks,
  activities: sampleActivities,
  mode: 'simple',
});
// 1 completed of 3 => 33.33%
assert.strictEqual(simple.simpleProjectCompletionPercentage, 33.33);
assert.strictEqual(simple.projectCompletionPercentage, 33.33);
// Weighted: (4*100 + 2*50 + 1*0) / (4+2+1) = 500/7 = 71.43%
assert.strictEqual(simple.weightedProjectCompletionPercentage, 71.43);
// Average task completion: (100+50+0)/3 = 50%
assert.strictEqual(simple.averageTaskCompletionPercentage, 50);
// Weekly activity progress: 50%
assert.strictEqual(simple.weeklyProgressPercentage, 50);

// 3. Recalculation when task changes
const updatedTasks = sampleTasks.map((t) =>
  t.id === '2' ? { ...t, status: 'Completed', progress: 100 } : t
);
const recalculated = engine.calculateProjectProgressBreakdown({
  tasks: updatedTasks,
  activities: sampleActivities,
  mode: 'weighted',
});
// Weighted: (4*100 + 2*100 + 1*0) / 7 = 600/7 = 85.71%
assert.strictEqual(recalculated.weightedProjectCompletionPercentage, 85.71);
assert.strictEqual(recalculated.simpleProjectCompletionPercentage, 66.67);

console.log('All Progress Engine unit tests passed!');
