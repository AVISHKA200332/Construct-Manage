import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { Filter, ArrowRight, ClipboardList, Activity } from 'lucide-react';
import progressAnalyticsService from '../../services/progressAnalyticsService';
import SampleDataBanner from './components/SampleDataBanner';
import AnalyticsSummaryCards from './components/AnalyticsSummaryCards';
import StatusBadge from './components/StatusBadge';
import ProgressBar from './components/ProgressBar';
import ProgressEngineSection from './components/ProgressEngineSection';
import ToastNotice from './components/ToastNotice';

export default function ProgressDashboard() {
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [overview, setOverview] = useState(null);
  const [projectSeries, setProjectSeries] = useState([]);
  const [weeklySeries, setWeeklySeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await progressAnalyticsService.getIntegrationProjects();
      setProjects(res.projects || []);
    } catch {
      // handled on overview
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        projectId: projectFilter,
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      };
      const [ovRes, projProgRes, weekRes] = await Promise.all([
        progressAnalyticsService.getAnalyticsOverview(params),
        progressAnalyticsService.getAnalyticsProjectProgress(params),
        progressAnalyticsService.getAnalyticsWeeklyProgress({
          ...params,
          granularity: 'weekly',
        }),
      ]);
      setOverview(ovRes);
      setProjectSeries(projProgRes.data || []);
      setWeeklySeries(weekRes.data || []);
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to load progress dashboard.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectFilter, dateFrom, dateTo]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      {/* Title & Filter Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">
            Progress & Analytics Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Executive overview of construction site progress, recent field reports, and task completion metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
          <Filter className="ml-1 h-4 w-4 text-slate-400" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            title="From date"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            title="To date"
          />
          {(projectFilter !== 'all' || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setProjectFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />
      <SampleDataBanner visible={Boolean(overview?.isSampleData)} />

      {/* KPI Summary Cards */}
      <AnalyticsSummaryCards summary={overview?.summary} loading={loading} />

      {/* Quick Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B3954]">
                Project Progress Overview
              </h2>
              <p className="text-xs text-slate-500">
                Planned vs. actual weighted project completion %
              </p>
            </div>
            <Link
              to="/progress-analytics/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
            >
              Full Analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Loading chart...
            </div>
          ) : projectSeries.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              No project progress data available.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectSeries} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="projectName"
                    width={120}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="actualProgress" name="Actual %" fill="#0B3954" radius={[0, 6, 6, 0]} />
                  <Bar dataKey="plannedProgress" name="Planned %" fill="#F97316" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B3954]">
                Weekly Progress Trend
              </h2>
              <p className="text-xs text-slate-500">
                Weekly activity rate vs. cumulative project completion
              </p>
            </div>
            <Link
              to="/progress-analytics/weekly-reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline"
            >
              Weekly Reports <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Loading chart...
            </div>
          ) : weeklySeries.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              No weekly trend data in the selected range.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklySeries} margin={{ left: 0, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="actualProgress"
                    name="Project %"
                    stroke="#0B3954"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weeklyProgress"
                    name="Weekly Activity %"
                    stroke="#F97316"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Reports & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-orange-500" />
              <h2 className="text-base font-bold text-[#0B3954]">
                Recent Daily Reports
              </h2>
            </div>
            <Link
              to="/progress-analytics/daily-reports"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              View All
            </Link>
          </div>
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading...</div>
          ) : !(overview?.recentReports || []).length ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No daily reports match the selected filter.
            </div>
          ) : (
            <div className="space-y-3">
              {overview.recentReports.map((r) => (
                <div
                  key={r._id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0B3954]">
                      {r.reportCode} — {r.projectName}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(r.reportDate).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {r.workDescription}
                  </p>
                  <div className="mt-2">
                    <ProgressBar
                      label="Project Snapshot"
                      value={r.progressSnapshot?.projectCompletionPercentage || 0}
                      variant="navy"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0B3954]" />
            <h2 className="text-base font-bold text-[#0B3954]">
              Recent Site Activities
            </h2>
          </div>
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading...</div>
          ) : !(overview?.recentActivities || []).length ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No recent activities logged.
            </div>
          ) : (
            <div className="space-y-2.5">
              {overview.recentActivities.map((act) => (
                <div
                  key={act._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-800">
                      {act.activityName}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {act.description || 'Site progress activity'}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <StatusBadge status={act.status} />
                    <span className="text-xs font-bold text-slate-700">
                      {act.completionPercentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Progress Calculation Engine Section */}
      <ProgressEngineSection />
    </div>
  );
}
