import React from 'react';
import { X, Calendar, Users, Clock, AlertCircle, MessageSquare, FileDown } from 'lucide-react';
import StatusBadge from './components/StatusBadge';
import ProgressBar from './components/ProgressBar';
import progressAnalyticsService, { resolveMediaUrl } from '../../services/progressAnalyticsService';

export default function DailyReportDetailModal({
  open,
  detail,
  loading = false,
  onClose,
}) {
  if (!open) return null;

  const report = detail?.report;
  const activities = detail?.activities || [];
  const photos = detail?.photos || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-[#0B3954] px-6 py-4 text-white">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-orange-300">
              {report?.reportCode || 'Daily Progress Report'}
            </div>
            <h2 className="text-lg font-bold">
              {report?.projectName || 'Loading report...'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading || !report ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading report details...
          </div>
        ) : (
          <div className="space-y-6 p-6">
            {/* Key Metadata */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <Calendar className="h-5 w-5 text-orange-500" />
                <div>
                  <div className="text-[11px] font-medium text-slate-500">Report Date</div>
                  <div className="text-sm font-semibold text-slate-800">
                    {new Date(report.reportDate).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <Users className="h-5 w-5 text-[#0B3954]" />
                <div>
                  <div className="text-[11px] font-medium text-slate-500">Workers Involved</div>
                  <div className="text-sm font-semibold text-slate-800">
                    {report.workersInvolved} workers
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <Clock className="h-5 w-5 text-emerald-600" />
                <div>
                  <div className="text-[11px] font-medium text-slate-500">Total Work Hours</div>
                  <div className="text-sm font-semibold text-slate-800">
                    {report.totalWorkHours} hrs
                  </div>
                </div>
              </div>
            </div>

            {/* Distinct Progress Breakdown */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-bold text-[#0B3954]">
                Progress Metrics Snapshot
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <ProgressBar
                  label="Task Completion Avg"
                  value={report.progressSnapshot?.taskCompletionPercentage || 0}
                  variant="green"
                />
                <ProgressBar
                  label="Project Completion"
                  value={report.progressSnapshot?.projectCompletionPercentage || 0}
                  variant="navy"
                />
                <ProgressBar
                  label="Weekly Progress"
                  value={report.progressSnapshot?.weeklyProgressPercentage || 0}
                  variant="orange"
                />
              </div>
            </div>

            {/* Work Description */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Work Description
              </h3>
              <p className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                {report.workDescription}
              </p>
            </div>

            {/* Activities Table */}
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Activities ({activities.length})
              </h3>
              {activities.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                  No individual activities recorded for this report.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5">Activity</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Completion</th>
                        <th className="px-4 py-2.5">Weight</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {activities.map((act) => (
                        <tr key={act._id}>
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-slate-800">{act.activityName}</div>
                            {act.description && (
                              <div className="text-xs text-slate-500">{act.description}</div>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <StatusBadge status={act.status} />
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-slate-700">
                            {act.completionPercentage}%
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{act.weight}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Challenges, Delays, Remarks */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-amber-800">
                  <AlertCircle className="h-4 w-4" /> Challenges Encountered
                </div>
                <p className="mt-1.5 text-sm text-slate-700">
                  {report.challenges || 'None reported.'}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-red-800">
                  <AlertCircle className="h-4 w-4" /> Construction Delays
                </div>
                <p className="mt-1.5 text-sm text-slate-700">
                  {report.delays || 'No delays reported.'}
                </p>
              </div>
            </div>

            {report.remarks && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-600">
                  <MessageSquare className="h-4 w-4" /> Remarks
                </div>
                <p className="mt-1 text-sm text-slate-700">{report.remarks}</p>
              </div>
            )}

            {/* Attached Photos Preview */}
            {photos.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Site Photographs ({photos.length})
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photos.map((photo) => (
                    <div
                      key={photo._id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                    >
                      <img
                        src={resolveMediaUrl(photo.imageUrl)}
                        alt={photo.caption || 'Site photo'}
                        className="h-32 w-full object-cover"
                      />
                      {photo.caption && (
                        <div className="truncate px-2.5 py-1.5 text-xs text-slate-600">
                          {photo.caption}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
              <span>
                Created by: <strong className="text-slate-700">{report.createdBy?.name || 'Site Engineer'}</strong> ({report.createdBy?.role || 'Staff'})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    progressAnalyticsService.downloadDailyReportPdf(
                      report._id,
                      `${report.reportCode || 'daily-report'}.pdf`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-600"
                >
                  <FileDown className="h-4 w-4" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg bg-[#0B3954] px-4 py-2 text-sm font-semibold text-white hover:bg-[#092d42]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
