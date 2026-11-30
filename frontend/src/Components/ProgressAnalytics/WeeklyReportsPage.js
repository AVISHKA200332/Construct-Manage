import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarRange,
  Sparkles,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  TrendingUp,
  FileText,
  Filter,
  FileDown,
} from 'lucide-react';
import progressAnalyticsService from '../../services/progressAnalyticsService';
import SampleDataBanner from './components/SampleDataBanner';
import StatusBadge from './components/StatusBadge';
import ProgressBar from './components/ProgressBar';
import ToastNotice from './components/ToastNotice';

function getDefaultWeekBounds() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 6);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

function isoWeekToBounds(weekValue) {
  // Format: YYYY-Www
  const match = /^(\d{4})-W(\d{2})$/.exec(weekValue || '');
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const day = jan4.getUTCDay() || 7;
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - day + 1 + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return {
    startDate: monday.toISOString().slice(0, 10),
    endDate: sunday.toISOString().slice(0, 10),
  };
}

export default function WeeklyReportsPage() {
  const defaults = getDefaultWeekBounds();
  const [projects, setProjects] = useState([]);
  const [hasSampleContext, setHasSampleContext] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [weekPicker, setWeekPicker] = useState('');
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);
  const [plannedProgress, setPlannedProgress] = useState('');
  const [customSummary, setCustomSummary] = useState('');

  const [weeklyReports, setWeeklyReports] = useState([]);
  const [filterProjectId, setFilterProjectId] = useState('all');
  const [activeDetail, setActiveDetail] = useState(null);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await progressAnalyticsService.getIntegrationProjects();
      const list = res.projects || [];
      setProjects(list);
      setHasSampleContext(Boolean(res.isSampleData));
      if (list.length > 0) {
        setSelectedProjectId((prev) => prev || list[0].id);
        setPlannedProgress((prev) =>
          prev === '' ? String(list[0].plannedProgress ?? 50) : prev
        );
      }
    } catch {
      setNotice({
        type: 'error',
        message: 'Failed to load projects for weekly reporting.',
      });
    }
  }, []);

  const openWeeklyDetail = useCallback(async (id) => {
    setLoadingDetail(true);
    try {
      const res = await progressAnalyticsService.getWeeklyReportById(id);
      setActiveDetail(res);
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load weekly report details.',
      });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadWeeklyReports = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await progressAnalyticsService.listWeeklyReports({
        projectId: filterProjectId,
        limit: 20,
      });
      const list = res.weeklyReports || [];
      setWeeklyReports(list);
      if (list.length > 0) {
        setActiveDetail((prev) => {
          if (prev?.weeklyReport?._id) return prev;
          openWeeklyDetail(list[0]._id);
          return prev;
        });
      }
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load weekly reports.',
      });
    } finally {
      setLoadingList(false);
    }
  }, [filterProjectId, openWeeklyDetail]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadWeeklyReports();
  }, [loadWeeklyReports]);

  const handleProjectSelect = (id) => {
    setSelectedProjectId(id);
    const match = projects.find((p) => String(p.id) === String(id));
    if (match) {
      setPlannedProgress(String(match.plannedProgress ?? 50));
    }
  };

  const handleWeekPickerChange = (val) => {
    setWeekPicker(val);
    const bounds = isoWeekToBounds(val);
    if (bounds) {
      setStartDate(bounds.startDate);
      setEndDate(bounds.endDate);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setNotice({ type: 'error', message: 'Please select a project.' });
      return;
    }
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate)) {
      setNotice({
        type: 'error',
        message: 'End date must be on or after start date.',
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await progressAnalyticsService.generateWeeklyReport({
        projectId: selectedProjectId,
        startDate,
        endDate,
        plannedProgress: plannedProgress === '' ? undefined : Number(plannedProgress),
        customSummary: customSummary.trim() || undefined,
      });
      setActiveDetail({
        weeklyReport: res.weeklyReport,
        dailyReports: res.dailyReports || [],
        project: res.project || null,
      });
      setCustomSummary('');
      setNotice({
        type: 'success',
        message: `Generated weekly report ${res.weeklyReport?.weeklyCode || ''} from ${
          (res.dailyReports || []).length
        } daily report(s).`,
      });
      await loadWeeklyReports();
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to generate weekly progress report.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const wr = activeDetail?.weeklyReport;
  const variance = wr
    ? Math.round((Number(wr.actualProgress || 0) - Number(wr.plannedProgress || 0)) * 100) /
      100
    : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#0B3954]">Weekly Progress Reports</h1>
        <p className="mt-1 text-sm text-slate-600">
          Automatically compile daily site logs and task completions into weekly executive summaries.
        </p>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />
      <SampleDataBanner visible={hasSampleContext || Boolean(wr?.isSampleData)} />

      {/* Generator Card */}
      <form
        onSubmit={handleGenerate}
        className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0B3954]">
              Generate Weekly Progress Report
            </h2>
            <p className="text-xs text-slate-500">
              Select a project and reporting week — activities, tasks, and delays are pulled automatically from existing records.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Project *
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => handleProjectSelect(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Pick Week (Optional)
            </label>
            <input
              type="week"
              value={weekPicker}
              onChange={(e) => handleWeekPickerChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Week Start *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Week End *
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Planned %
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={plannedProgress}
              onChange={(e) => setPlannedProgress(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={generating}
              className="w-full rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
            >
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <input
            type="text"
            value={customSummary}
            onChange={(e) => setCustomSummary(e.target.value)}
            placeholder="Optional custom executive note (leave blank to auto-generate summary from daily reports & tasks)"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-orange-500 focus:bg-white focus:outline-none"
          />
        </div>
      </form>

      {/* Main Content Split: Previous Reports List + Selected Report Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Previous Weekly Reports */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0B3954]">Previous Weekly Reports</h2>
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={filterProjectId}
                onChange={(e) => setFilterProjectId(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
              >
                <option value="all">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingList ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Loading weekly reports...
            </div>
          ) : weeklyReports.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              No weekly reports generated yet.
            </div>
          ) : (
            <div className="max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
              {weeklyReports.map((item) => {
                const isSelected = wr?._id === item._id;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => openWeeklyDetail(item._id)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? 'border-orange-400 bg-orange-50/50 shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B3954]">
                        {item.weeklyCode}
                      </span>
                      {item.isSampleData && <StatusBadge status="Sample" />}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-800">
                      {item.projectName}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <CalendarRange className="h-3.5 w-3.5" />
                      <span>
                        {new Date(item.startDate).toLocaleDateString()} –{' '}
                        {new Date(item.endDate).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-600">
                      <span>Project: {item.actualProgress}%</span>
                      <span>Weekly: {item.weeklyProgress}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Weekly Report Details */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          {loadingDetail ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading weekly report details...
            </div>
          ) : !wr ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Select a weekly report from the left or generate a new one above.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Report Title */}
              <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                      {wr.weeklyCode}
                    </span>
                    {wr.isSampleData && <StatusBadge status="Sample" />}
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-[#0B3954]">
                    {wr.projectName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Reporting Period: {new Date(wr.startDate).toLocaleDateString()} to{' '}
                    {new Date(wr.endDate).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      progressAnalyticsService.downloadWeeklyReportPdf(
                        wr._id,
                        `${wr.weeklyCode || 'weekly-report'}.pdf`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-600"
                  >
                    <FileDown className="h-4 w-4" /> Download PDF
                  </button>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
                    <div className="text-[11px] font-medium text-slate-500">
                      Schedule Variance (Actual - Planned)
                    </div>
                    <div
                      className={`text-sm font-bold ${
                        variance >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {variance >= 0 ? `+${variance}% Ahead / On Track` : `${variance}% Behind Plan`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Distinct Progress & Task KPIs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <TrendingUp className="h-3.5 w-3.5 text-[#0B3954]" />
                    Planned vs Actual
                  </div>
                  <div className="mt-2 space-y-2">
                    <ProgressBar label="Planned" value={wr.plannedProgress} variant="amber" />
                    <ProgressBar label="Actual Project" value={wr.actualProgress} variant="navy" />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="text-xs font-medium text-slate-500">
                    Weekly Activity Progress
                  </div>
                  <div className="mt-2 text-2xl font-bold text-orange-600">
                    {wr.weeklyProgress}%
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      value={wr.weeklyProgress}
                      variant="orange"
                      showPercent={false}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Completed Tasks
                  </div>
                  <div className="mt-2 text-2xl font-bold text-emerald-800">
                    {wr.completedTasksCount}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700">
                    {wr.completedActivities?.length || 0} completed activity entries
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
                    <Clock3 className="h-4 w-4" /> Pending Tasks
                  </div>
                  <div className="mt-2 text-2xl font-bold text-amber-900">
                    {wr.pendingTasksCount}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-800">
                    {wr.totalWorkersLogged || 0} worker-shifts • {wr.totalHoursLogged || 0} hrs
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Executive Summary
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {wr.summary}
                </p>
              </div>

              {/* Completed & Pending Activities */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-emerald-700">
                    Completed Activities ({wr.completedActivities?.length || 0})
                  </h3>
                  {!wr.completedActivities || wr.completedActivities.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No completed activities recorded in this window.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {wr.completedActivities.map((act, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-2.5"
                        >
                          <div className="font-semibold text-slate-800">
                            {act.activityName}
                          </div>
                          {act.description && (
                            <div className="mt-0.5 text-slate-600">{act.description}</div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-sm font-bold text-orange-600">
                    Pending / In-Progress Activities ({wr.pendingActivities?.length || 0})
                  </h3>
                  {!wr.pendingActivities || wr.pendingActivities.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No pending activities remaining.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-xs">
                      {wr.pendingActivities.map((act, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                        >
                          <div>
                            <div className="font-semibold text-slate-800">
                              {act.activityName}
                            </div>
                            {act.description && (
                              <div className="mt-0.5 text-slate-500">{act.description}</div>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <StatusBadge status={act.status || 'Pending'} />
                            <div className="mt-1 font-semibold text-slate-700">
                              {act.completionPercentage ?? 0}%
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Delays & Challenges */}
              <div className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-red-800">
                  <AlertTriangle className="h-4 w-4" />
                  Reported Delays & Challenges ({wr.delaysAndChallenges?.length || 0})
                </h3>
                {!wr.delaysAndChallenges || wr.delaysAndChallenges.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    No delays or site challenges were reported during this week.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {wr.delaysAndChallenges.map((d, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-red-100 bg-white p-3 text-xs"
                      >
                        <div className="font-semibold text-[#0B3954]">
                          {d.reportCode || 'Daily Report'} •{' '}
                          {d.reportDate ? new Date(d.reportDate).toLocaleDateString() : ''}
                        </div>
                        <div className="mt-1 text-slate-700">
                          <strong>Challenges:</strong> {d.challenges}
                        </div>
                        <div className="mt-0.5 text-slate-700">
                          <strong>Delays:</strong> {d.delays}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Daily Reports */}
              <div>
                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-[#0B3954]">
                  <FileText className="h-4 w-4" />
                  Daily Reports Included ({activeDetail?.dailyReports?.length || 0})
                </h3>
                {!activeDetail?.dailyReports || activeDetail.dailyReports.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                    No daily progress reports were logged within these dates.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200 text-xs">
                      <thead className="bg-slate-50 text-left font-semibold text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5">Report ID</th>
                          <th className="px-3.5 py-2.5">Date</th>
                          <th className="px-3.5 py-2.5">Work Summary</th>
                          <th className="px-3.5 py-2.5">Workers / Hrs</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {activeDetail.dailyReports.map((dr) => (
                          <tr key={dr._id}>
                            <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-[#0B3954]">
                              {dr.reportCode}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600">
                              {new Date(dr.reportDate).toLocaleDateString()}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-700">
                              {dr.workDescription}
                            </td>
                            <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600">
                              {dr.workersInvolved} / {dr.totalWorkHours}h
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
