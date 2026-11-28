import React, { useCallback, useEffect, useState } from 'react';
import {
  FileDown,
  ClipboardList,
  CalendarRange,
  FolderKanban,
  Download,
} from 'lucide-react';
import progressAnalyticsService from '../../services/progressAnalyticsService';
import SampleDataBanner from './components/SampleDataBanner';
import ToastNotice from './components/ToastNotice';

export default function GenerateReportsPage() {
  const [projects, setProjects] = useState([]);
  const [dailyReports, setDailyReports] = useState([]);
  const [weeklyReports, setWeeklyReports] = useState([]);
  const [hasSampleData, setHasSampleData] = useState(false);

  const [selectedDailyId, setSelectedDailyId] = useState('');
  const [selectedWeeklyId, setSelectedWeeklyId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');

  const [loading, setLoading] = useState(true);
  const [downloadingKey, setDownloadingKey] = useState('');
  const [notice, setNotice] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, dailyRes, weeklyRes] = await Promise.all([
        progressAnalyticsService.getIntegrationProjects(),
        progressAnalyticsService.listDailyReports({ limit: 50, sort: 'newest' }),
        progressAnalyticsService.listWeeklyReports({ limit: 50 }),
      ]);
      const projList = projRes.projects || [];
      const dailyList = dailyRes.reports || [];
      const weeklyList = weeklyRes.weeklyReports || [];

      setProjects(projList);
      setDailyReports(dailyList);
      setWeeklyReports(weeklyList);
      setHasSampleData(
        Boolean(projRes.isSampleData) ||
          dailyList.some((r) => r.isSampleData) ||
          weeklyList.some((w) => w.isSampleData)
      );

      if (projList.length > 0) setSelectedProjectId(projList[0].id);
      if (dailyList.length > 0) setSelectedDailyId(dailyList[0]._id);
      if (weeklyList.length > 0) setSelectedWeeklyId(weeklyList[0]._id);
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to load reports for PDF export.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const runDownload = async (key, fn, successLabel) => {
    setDownloadingKey(key);
    try {
      await fn();
      setNotice({ type: 'success', message: `${successLabel} downloaded.` });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || `Failed to generate ${successLabel}.`,
      });
    } finally {
      setDownloadingKey('');
    }
  };

  const selectedDaily = dailyReports.find((r) => r._id === selectedDailyId);
  const selectedWeekly = weeklyReports.find((w) => w._id === selectedWeeklyId);
  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
          <FileDown className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">
            Generate PDF Reports
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Export formatted Daily Progress, Weekly Progress, and Project Progress Summary PDF documents.
          </p>
        </div>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />
      <SampleDataBanner visible={hasSampleData} />

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading available reports...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. Daily Progress Report PDF */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B3954] text-white">
                  <ClipboardList className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0B3954]">
                    Daily Progress Report PDF
                  </h2>
                  <p className="text-xs text-slate-500">
                    Activities, labor hours, delays & site photos
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Select Daily Report
                </label>
                <select
                  value={selectedDailyId}
                  onChange={(e) => setSelectedDailyId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose report...</option>
                  {dailyReports.map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.reportCode} — {r.projectName} (
                      {new Date(r.reportDate).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>

              {selectedDaily && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">
                    {selectedDaily.projectName}
                  </div>
                  <p className="mt-1 line-clamp-2">{selectedDaily.workDescription}</p>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedDailyId || downloadingKey === 'daily'}
              onClick={() =>
                runDownload(
                  'daily',
                  () =>
                    progressAnalyticsService.downloadDailyReportPdf(
                      selectedDailyId,
                      `${selectedDaily?.reportCode || 'daily-report'}.pdf`
                    ),
                  'Daily Progress Report PDF'
                )
              }
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingKey === 'daily' ? 'Generating PDF...' : 'Download Daily PDF'}
            </button>
          </div>

          {/* 2. Weekly Progress Report PDF */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
                  <CalendarRange className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0B3954]">
                    Weekly Progress Report PDF
                  </h2>
                  <p className="text-xs text-slate-500">
                    Planned vs. actual, tasks & weekly delays
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Select Weekly Report
                </label>
                <select
                  value={selectedWeeklyId}
                  onChange={(e) => setSelectedWeeklyId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose weekly report...</option>
                  {weeklyReports.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.weeklyCode} — {w.projectName} (
                      {new Date(w.startDate).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>

              {selectedWeekly && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">
                    {selectedWeekly.projectName}
                  </div>
                  <div className="mt-1">
                    Actual: <strong>{selectedWeekly.actualProgress}%</strong> • Planned:{' '}
                    <strong>{selectedWeekly.plannedProgress}%</strong> • Weekly:{' '}
                    <strong>{selectedWeekly.weeklyProgress}%</strong>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedWeeklyId || downloadingKey === 'weekly'}
              onClick={() =>
                runDownload(
                  'weekly',
                  () =>
                    progressAnalyticsService.downloadWeeklyReportPdf(
                      selectedWeeklyId,
                      `${selectedWeekly?.weeklyCode || 'weekly-report'}.pdf`
                    ),
                  'Weekly Progress Report PDF'
                )
              }
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3954] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#092d42] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingKey === 'weekly' ? 'Generating PDF...' : 'Download Weekly PDF'}
            </button>
          </div>

          {/* 3. Project Progress Summary PDF */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <FolderKanban className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0B3954]">
                    Project Progress Summary PDF
                  </h2>
                  <p className="text-xs text-slate-500">
                    Full project KPIs, task breakdown & photos
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Select Project
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose project...</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.projectId})
                    </option>
                  ))}
                </select>
              </div>

              {selectedProject && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="font-semibold text-slate-800">
                    {selectedProject.name}
                  </div>
                  <div className="mt-1">
                    Client: {selectedProject.client || 'N/A'} • Status:{' '}
                    {selectedProject.status}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!selectedProjectId || downloadingKey === 'project'}
              onClick={() =>
                runDownload(
                  'project',
                  () =>
                    progressAnalyticsService.downloadProjectSummaryPdf(
                      selectedProjectId,
                      `${selectedProject?.projectId || 'project'}-progress-summary.pdf`
                    ),
                  'Project Progress Summary PDF'
                )
              }
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingKey === 'project'
                ? 'Generating PDF...'
                : 'Download Project Summary PDF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
