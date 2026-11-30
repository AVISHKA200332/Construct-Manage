import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileDown,
} from 'lucide-react';
import progressAnalyticsService from '../../services/progressAnalyticsService';
import SampleDataBanner from './components/SampleDataBanner';
import StatusBadge from './components/StatusBadge';
import ProgressBar from './components/ProgressBar';
import ConfirmModal from './components/ConfirmModal';
import ToastNotice from './components/ToastNotice';
import DailyReportFormModal from './DailyReportFormModal';
import DailyReportDetailModal from './DailyReportDetailModal';

export default function DailyReportsPage() {
  const [reports, setReports] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [hasSampleContext, setHasSampleContext] = useState(false);

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [notice, setNotice] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState(null);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadContext = useCallback(async () => {
    try {
      const ctx = await progressAnalyticsService.getIntegrationContext();
      setProjects(ctx.projects || []);
      setTasks(ctx.tasks || []);
      setHasSampleContext(Boolean(ctx.hasSampleData));
    } catch (err) {
      setNotice({
        type: 'error',
        message: 'Could not load project & task context from backend.',
      });
    }
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await progressAnalyticsService.listDailyReports({
        search: search.trim(),
        projectId: projectFilter,
        date: dateFilter,
        sort: sortOrder,
        page,
        limit: 8,
      });
      setReports(res.reports || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to load daily progress reports.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, projectFilter, dateFilter, sortOrder, page]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleCreateOrUpdate = async (payload, pendingPhotos = []) => {
    setSubmitting(true);
    setUploadProgress(null);
    try {
      let savedReport;
      if (editingReport) {
        const res = await progressAnalyticsService.updateDailyReport(editingReport._id, payload);
        savedReport = res.report;
      } else {
        const res = await progressAnalyticsService.createDailyReport(payload);
        savedReport = res.report;
      }

      if (savedReport?._id && Array.isArray(pendingPhotos) && pendingPhotos.length > 0) {
        const formData = new FormData();
        pendingPhotos.forEach((item) => {
          formData.append('photos', item.file);
        });
        formData.append(
          'captions',
          JSON.stringify(pendingPhotos.map((item) => item.caption || ''))
        );
        setUploadProgress(0);
        await progressAnalyticsService.uploadReportPhotos(
          savedReport._id,
          formData,
          (pct) => setUploadProgress(pct)
        );
      }

      setNotice({
        type: 'success',
        message: editingReport
          ? 'Daily progress report updated.'
          : pendingPhotos.length > 0
          ? `Daily progress report created with ${pendingPhotos.length} photo(s).`
          : 'Daily progress report created.',
      });
      setFormOpen(false);
      setEditingReport(null);
      await loadReports();
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.errors?.[0]?.msg ||
          err.response?.data?.message ||
          'Failed to save daily progress report.',
      });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const openViewModal = async (report) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const res = await progressAnalyticsService.getDailyReportById(report._id);
      setDetailData(res);
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to fetch report details.',
      });
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await progressAnalyticsService.deleteDailyReport(deleteTarget._id);
      setNotice({ type: 'success', message: 'Daily progress report deleted.' });
      setDeleteTarget(null);
      await loadReports();
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete report.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadPdf = async (report) => {
    try {
      await progressAnalyticsService.downloadDailyReportPdf(
        report._id,
        `${report.reportCode || 'daily-report'}.pdf`
      );
      setNotice({ type: 'success', message: `Downloaded ${report.reportCode}.pdf` });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to download PDF.',
      });
    }
  };

  const resetFilters = () => {
    setSearch('');
    setProjectFilter('all');
    setDateFilter('');
    setSortOrder('newest');
    setPage(1);
  };

  const hasSampleReports = reports.some((r) => r.isSampleData);

  return (
    <div>
      {/* Page Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">Daily Progress Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, review, update, and filter daily construction site logs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingReport(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          New Daily Report
        </button>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />
      <SampleDataBanner visible={hasSampleContext || hasSampleReports} />

      {/* Search & Filter Toolbar */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, project, work, challenges..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <Filter className="h-4 w-4 shrink-0 text-slate-400" />
          <select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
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
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 md:col-span-2">
          <ArrowUpDown className="h-4 w-4 shrink-0 text-slate-400" />
          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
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

      {/* Report Table / Loading / Empty State */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Loading daily progress reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ClipboardList className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-800">
              No daily progress reports found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your filters or submit a new daily progress report.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">Report ID</th>
                  <th className="px-4 py-3.5">Project Name</th>
                  <th className="px-4 py-3.5">Report Date</th>
                  <th className="px-4 py-3.5">Work Description</th>
                  <th className="px-4 py-3.5">Progress</th>
                  <th className="px-4 py-3.5">Created By</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {reports.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="font-semibold text-[#0B3954]">{r.reportCode}</div>
                      {r.isSampleData && <StatusBadge status="Sample" className="mt-1" />}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-800">
                      {r.projectName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {new Date(r.reportDate).toLocaleDateString()}
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <p className="line-clamp-2 text-slate-700">{r.workDescription}</p>
                      <div className="mt-1 text-xs text-slate-400">
                        {r.workersInvolved} workers • {r.totalWorkHours} hrs •{' '}
                        {r.activitiesCount || 0} activities
                      </div>
                    </td>
                    <td className="min-w-[160px] px-4 py-3.5">
                      <ProgressBar
                        label="Project"
                        value={r.progressSnapshot?.projectCompletionPercentage || 0}
                        variant="navy"
                      />
                      <div className="mt-1 text-[11px] text-slate-500">
                        Task Avg: {r.progressSnapshot?.taskCompletionPercentage || 0}%
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="font-medium text-slate-700">
                        {r.createdBy?.name || 'Site Engineer'}
                      </div>
                      <div className="text-xs text-slate-400">
                        {r.createdBy?.role || 'Staff'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openViewModal(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#0B3954]"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                          title="Download PDF"
                        >
                          <FileDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReport(r);
                            setFormOpen(true);
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-orange-50 hover:text-orange-600"
                          title="Edit Report"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                          title="Delete Report"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && pagination.total > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
            <span>
              Page <strong>{pagination.page}</strong> of{' '}
              <strong>{pagination.totalPages}</strong> ({pagination.total} reports)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <DailyReportFormModal
        open={formOpen}
        initialReport={editingReport}
        projects={projects}
        tasks={tasks}
        submitting={submitting}
        uploadProgress={uploadProgress}
        onClose={() => {
          setFormOpen(false);
          setEditingReport(null);
        }}
        onSubmit={handleCreateOrUpdate}
      />

      {/* Detail Modal */}
      <DailyReportDetailModal
        open={detailOpen}
        detail={detailData}
        loading={detailLoading}
        onClose={() => setDetailOpen(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Daily Report"
        message={`Are you sure you want to delete report ${
          deleteTarget?.reportCode || ''
        } for "${deleteTarget?.projectName || ''}"? Linked activities and photo records will also be removed.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
