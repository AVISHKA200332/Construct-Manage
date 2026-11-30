import React, { useCallback, useEffect, useState } from 'react';
import { Calculator, RefreshCw, Info } from 'lucide-react';
import progressAnalyticsService from '../../../services/progressAnalyticsService';
import StatusBadge from './StatusBadge';
import ProgressBar from './ProgressBar';
import ToastNotice from './ToastNotice';

export default function ProgressEngineSection({ standalone = false }) {
  const [mode, setMode] = useState('weighted');
  const [projectsProgress, setProjectsProgress] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await progressAnalyticsService.getAllProjectsProgress(mode);
      const list = res.projects || [];
      setProjectsProgress(list);
      if (list.length > 0) {
        setSelectedProjectId((prev) => prev || list[0].projectId);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to compute project progress.',
      });
    } finally {
      setLoading(false);
    }
  }, [mode]);

  const loadDetail = useCallback(
    async (pid) => {
      if (!pid) return;
      try {
        const res = await progressAnalyticsService.getProjectProgressDetail(pid, mode);
        setDetail(res);
      } catch {
        setDetail(null);
      }
    },
    [mode]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedProjectId) {
      loadDetail(selectedProjectId);
    }
  }, [selectedProjectId, loadDetail]);

  const handleRecalculate = async () => {
    if (!selectedProjectId) return;
    setRecalculating(true);
    try {
      const res = await progressAnalyticsService.recalculateProjectProgress(
        selectedProjectId,
        { mode }
      );
      setDetail(res);
      await loadAll();
      setNotice({
        type: 'success',
        message: `Recalculated ${res.projectName}: Project Completion = ${res.projectCompletionPercentage}% (${mode} mode).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Recalculation failed.',
      });
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div className="space-y-6">
      {standalone && (
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">
            Progress Calculation Engine
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Task-based and weighted progress formulas separating Task Completion %, Project Completion %, and Weekly Progress %.
          </p>
        </div>
      )}

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />

      {/* Formula Controls & Project Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B3954]">
                Progress Calculation Modes
              </h2>
              <p className="text-xs text-slate-500">
                {mode === 'weighted'
                  ? 'Weighted: SUM(Task Weight × Task Completion %) / SUM(Task Weights)'
                  : 'Simple: (Completed Tasks / Total Tasks) × 100'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setMode('weighted')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === 'weighted'
                    ? 'bg-[#0B3954] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weighted Progress
              </button>
              <button
                type="button"
                onClick={() => setMode('simple')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === 'simple'
                    ? 'bg-[#0B3954] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Simple Task Ratio
              </button>
            </div>

            <button
              type="button"
              onClick={handleRecalculate}
              disabled={recalculating || !selectedProjectId}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`}
              />
              {recalculating ? 'Recalculating...' : 'Recalculate'}
            </button>
          </div>
        </div>

        {/* Distinct Metric Comparison Across Projects */}
        {loading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Calculating project progress metrics...
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {projectsProgress.map((p) => {
              const active = String(p.projectId) === String(selectedProjectId);
              return (
                <button
                  key={p.projectId}
                  type="button"
                  onClick={() => setSelectedProjectId(p.projectId)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-orange-400 bg-orange-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0B3954]">
                      {p.projectName}
                    </span>
                    {p.isSampleData && <StatusBadge status="Sample" />}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {p.hasNoTasks
                      ? 'No tasks assigned (safely 0%)'
                      : `${p.completedTasks}/${p.totalTasks} tasks completed`}
                  </div>

                  <div className="mt-3 space-y-2">
                    <ProgressBar
                      label="Project Completion %"
                      value={p.projectCompletionPercentage}
                      variant="navy"
                    />
                    <ProgressBar
                      label="Avg Task Completion %"
                      value={p.averageTaskCompletionPercentage}
                      variant="green"
                    />
                    <ProgressBar
                      label="Weekly Progress % (7d)"
                      value={p.weeklyProgressPercentage}
                      variant="orange"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Project Detailed Task Calculation Breakdown */}
      {detail && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0B3954]">
                {detail.projectName} — Task & Weight Breakdown
              </h3>
              <p className="text-xs text-slate-500">
                Simple: <strong>{detail.simpleProjectCompletionPercentage}%</strong> •
                Weighted: <strong>{detail.weightedProjectCompletionPercentage}%</strong> •
                Weekly (last 7 days): <strong>{detail.weeklyProgressPercentage}%</strong>
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
              <Info className="h-3.5 w-3.5 text-[#0B3954]" />
              <span>Total Task Weights: {detail.totalWeights || 0}</span>
            </div>
          </div>

          {detail.hasNoTasks ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              This project currently has 0 tasks. All progress percentages safely default to 0%.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Task Name</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Weight</th>
                    <th className="px-4 py-2.5">Task Completion %</th>
                    <th className="px-4 py-2.5">Weighted Contribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {detail.taskItems.map((task) => (
                    <tr key={task.id || task.title}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">
                        {task.title}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{task.weight}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {task.taskCompletionPercentage}%
                      </td>
                      <td className="px-4 py-2.5 text-orange-600 font-semibold">
                        +{task.weightedContributionPercentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
