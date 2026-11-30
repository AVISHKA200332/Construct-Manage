import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Filter, BarChart3 } from 'lucide-react';
import progressAnalyticsService from '../../services/progressAnalyticsService';
import SampleDataBanner from './components/SampleDataBanner';
import AnalyticsSummaryCards from './components/AnalyticsSummaryCards';
import ToastNotice from './components/ToastNotice';

function ChartCard({ title, subtitle, loading, isEmpty, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-bold text-[#0B3954]">{title}</h2>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
      {loading ? (
        <div className="flex h-72 items-center justify-center text-sm text-slate-400">
          Loading chart data...
        </div>
      ) : isEmpty ? (
        <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-sm text-slate-400">
          <BarChart3 className="mb-2 h-6 w-6 opacity-50" />
          <span>No data available for the selected filters.</span>
        </div>
      ) : (
        <div className="h-72 w-full">{children}</div>
      )}
    </div>
  );
}

export default function AnalyticsDashboardPage() {
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [granularity, setGranularity] = useState('weekly');

  const [overview, setOverview] = useState(null);
  const [projectProgress, setProjectProgress] = useState([]);
  const [weeklyTrend, setWeeklyTrend] = useState([]);
  const [taskDistribution, setTaskDistribution] = useState([]);
  const [monthlyActivity, setMonthlyActivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await progressAnalyticsService.getIntegrationProjects();
      setProjects(res.projects || []);
    } catch {
      // handled in main load
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        projectId: projectFilter,
        ...(dateFrom ? { dateFrom } : {}),
        ...(dateTo ? { dateTo } : {}),
      };
      const [ov, proj, week, taskDist, monthly] = await Promise.all([
        progressAnalyticsService.getAnalyticsOverview(params),
        progressAnalyticsService.getAnalyticsProjectProgress(params),
        progressAnalyticsService.getAnalyticsWeeklyProgress({
          ...params,
          granularity,
        }),
        progressAnalyticsService.getAnalyticsTaskStatus(params),
        progressAnalyticsService.getAnalyticsMonthlyReports(params),
      ]);

      setOverview(ov);
      setProjectProgress(proj.data || []);
      setWeeklyTrend(week.data || []);
      setTaskDistribution(taskDist.data || []);
      setMonthlyActivity(monthly.data || []);
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to load analytics dashboard.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectFilter, dateFrom, dateTo, granularity]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const resetFilters = () => {
    setProjectFilter('all');
    setDateFrom('');
    setDateTo('');
    setGranularity('weekly');
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">
            Reporting & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive progress comparisons, trend lines, task status breakdowns, and reporting activity.
          </p>
        </div>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />
      <SampleDataBanner visible={Boolean(overview?.isSampleData)} />

      {/* Filter Controls */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
        <div className="flex items-center gap-2 md:col-span-4">
          <Filter className="h-4 w-4 shrink-0 text-slate-400" />
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            aria-label="Date from"
          />
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            aria-label="Date to"
          />
        </div>

        <div className="flex items-center md:col-span-3">
          <div className="inline-flex w-full rounded-lg border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setGranularity('weekly')}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
                granularity === 'weekly'
                  ? 'bg-[#0B3954] text-white'
                  : 'text-slate-600'
              }`}
            >
              Weekly Trend
            </button>
            <button
              type="button"
              onClick={() => setGranularity('monthly')}
              className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
                granularity === 'monthly'
                  ? 'bg-[#0B3954] text-white'
                  : 'text-slate-600'
              }`}
            >
              Monthly Trend
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end md:col-span-1">
          <button
            type="button"
            onClick={resetFilters}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <AnalyticsSummaryCards summary={overview?.summary} loading={loading} />

      {/* Charts Grid (5 Required Recharts Visualizations) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Project Progress – Horizontal Bar Chart */}
        <ChartCard
          title="1. Project Progress"
          subtitle="Horizontal weighted completion percentage per project"
          loading={loading}
          isEmpty={projectProgress.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={projectProgress}
              layout="vertical"
              margin={{ top: 5, right: 25, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="projectName"
                width={130}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(val) => `${val}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="weightedProgress"
                name="Project Completion %"
                fill="#0B3954"
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Weekly Progress Trend – Line Chart */}
        <ChartCard
          title={`2. ${granularity === 'monthly' ? 'Monthly' : 'Weekly'} Progress Trend`}
          subtitle="Period activity progress vs. overall project completion"
          loading={loading}
          isEmpty={weeklyTrend.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeklyTrend} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => `${val}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="actualProgress"
                name="Project Completion %"
                stroke="#0B3954"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="weeklyProgress"
                name="Period Activity %"
                stroke="#F97316"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Task Status Distribution – Pie Chart */}
        <ChartCard
          title="3. Task Status Distribution"
          subtitle="Breakdown of Completed, In Progress, and Pending tasks"
          loading={loading}
          isEmpty={taskDistribution.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={taskDistribution}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={3}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {taskDistribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 4. Project Comparison – Bar Chart */}
        <ChartCard
          title="4. Project Comparison"
          subtitle="Planned baseline vs. Actual weighted vs. Simple task ratio"
          loading={loading}
          isEmpty={projectProgress.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={projectProgress} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="projectName" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
              <Tooltip formatter={(val) => `${val}%`} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="plannedProgress" name="Planned %" fill="#94A3B8" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actualProgress" name="Actual (Weighted) %" fill="#0B3954" radius={[4, 4, 0, 0]} />
              <Bar dataKey="simpleProgress" name="Simple Task %" fill="#F97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 5. Monthly Report Activity – Bar Chart */}
        <div className="lg:col-span-2">
          <ChartCard
            title="5. Monthly Report Activity"
            subtitle="Daily progress reports submitted and labor hours logged per month"
            loading={loading}
            isEmpty={monthlyActivity.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyActivity} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  yAxisId="left"
                  dataKey="reportCount"
                  name="Reports Submitted"
                  fill="#0B3954"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="totalHours"
                  name="Total Work Hours"
                  fill="#F97316"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
