import React, { useEffect, useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import PhotoUploadZone from './components/PhotoUploadZone';

const EMPTY_ACTIVITY = {
  taskId: '',
  activityName: '',
  description: '',
  status: 'In Progress',
  completionPercentage: 50,
  weight: 1,
};

export default function DailyReportFormModal({
  open,
  initialReport = null,
  projects = [],
  tasks = [],
  submitting = false,
  uploadProgress = null,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    projectId: '',
    reportDate: new Date().toISOString().slice(0, 10),
    workDescription: '',
    workersInvolved: 0,
    totalWorkHours: 0,
    challenges: '',
    delays: '',
    remarks: '',
    activities: [{ ...EMPTY_ACTIVITY }],
  });
  const [errors, setErrors] = useState({});
  const [pendingPhotos, setPendingPhotos] = useState([]);

  useEffect(() => {
    if (!open) return;
    if (initialReport) {
      setForm({
        projectId: initialReport.projectId || '',
        reportDate: initialReport.reportDate
          ? new Date(initialReport.reportDate).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        workDescription: initialReport.workDescription || '',
        workersInvolved: initialReport.workersInvolved ?? 0,
        totalWorkHours: initialReport.totalWorkHours ?? 0,
        challenges: initialReport.challenges || '',
        delays: initialReport.delays || '',
        remarks: initialReport.remarks || '',
        activities:
          Array.isArray(initialReport.activities) && initialReport.activities.length > 0
            ? initialReport.activities.map((a) => ({
                taskId: a.taskId || '',
                activityName: a.activityName || '',
                description: a.description || '',
                status: a.status || 'In Progress',
                completionPercentage: a.completionPercentage ?? 50,
                weight: a.weight ?? 1,
              }))
            : [{ ...EMPTY_ACTIVITY }],
      });
    } else {
      setForm({
        projectId: projects[0]?.id || '',
        reportDate: new Date().toISOString().slice(0, 10),
        workDescription: '',
        workersInvolved: 8,
        totalWorkHours: 64,
        challenges: '',
        delays: '',
        remarks: '',
        activities: [{ ...EMPTY_ACTIVITY }],
      });
    }
    setErrors({});
    setPendingPhotos([]);
  }, [open, initialReport, projects]);

  if (!open) return null;

  const projectTasks = tasks.filter(
    (t) => !form.projectId || String(t.projectId) === String(form.projectId)
  );

  const validate = () => {
    const nextErrors = {};
    if (!form.projectId) nextErrors.projectId = 'Please select a project.';
    if (!form.reportDate) nextErrors.reportDate = 'Please select a report date.';
    if (!form.workDescription || form.workDescription.trim().length < 5) {
      nextErrors.workDescription = 'Work description must be at least 5 characters.';
    }
    if (Number(form.workersInvolved) < 0) {
      nextErrors.workersInvolved = 'Workers involved cannot be negative.';
    }
    if (Number(form.totalWorkHours) < 0) {
      nextErrors.totalWorkHours = 'Total work hours cannot be negative.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleActivityChange = (index, field, value) => {
    setForm((prev) => {
      const updated = prev.activities.map((act, idx) => {
        if (idx !== index) return act;
        const next = { ...act, [field]: value };
        if (field === 'status') {
          if (value === 'Completed') next.completionPercentage = 100;
          else if (value === 'Pending' && next.completionPercentage === 100) {
            next.completionPercentage = 0;
          }
        }
        if (field === 'taskId' && value) {
          const matched = projectTasks.find((t) => String(t.id) === String(value));
          if (matched && !next.activityName) {
            next.activityName = matched.title;
            next.description = matched.description || '';
            next.weight = matched.weight || 1;
          }
        }
        return next;
      });
      return { ...prev, activities: updated };
    });
  };

  const addActivityRow = () => {
    setForm((prev) => ({
      ...prev,
      activities: [...prev.activities, { ...EMPTY_ACTIVITY }],
    }));
  };

  const removeActivityRow = (index) => {
    setForm((prev) => ({
      ...prev,
      activities: prev.activities.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const cleanedActivities = form.activities
      .filter((a) => String(a.activityName || '').trim().length > 0)
      .map((a) => ({
        ...a,
        completionPercentage: Number(a.completionPercentage) || 0,
        weight: Number(a.weight) > 0 ? Number(a.weight) : 1,
      }));

    onSubmit({
      projectId: form.projectId,
      reportDate: form.reportDate,
      workDescription: form.workDescription.trim(),
      workersInvolved: Number(form.workersInvolved) || 0,
      totalWorkHours: Number(form.totalWorkHours) || 0,
      challenges: form.challenges.trim(),
      delays: form.delays.trim(),
      remarks: form.remarks.trim(),
      activities: cleanedActivities,
    }, pendingPhotos);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#0B3954]">
              {initialReport ? 'Edit Daily Progress Report' : 'Create Daily Progress Report'}
            </h2>
            <p className="text-xs text-slate-500">
              Record site work, labor hours, activities, challenges, and delays.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Project *
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="">Select project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.isSampleData ? '(Demo)' : ''}
                  </option>
                ))}
              </select>
              {errors.projectId && (
                <p className="mt-1 text-xs text-red-600">{errors.projectId}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Report Date *
              </label>
              <input
                type="date"
                value={form.reportDate}
                onChange={(e) => setForm((f) => ({ ...f, reportDate: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              {errors.reportDate && (
                <p className="mt-1 text-xs text-red-600">{errors.reportDate}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Work Description *
            </label>
            <textarea
              rows={3}
              value={form.workDescription}
              onChange={(e) => setForm((f) => ({ ...f, workDescription: e.target.value }))}
              placeholder="Describe the construction work carried out on site today..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {errors.workDescription && (
              <p className="mt-1 text-xs text-red-600">{errors.workDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Number of Workers Involved
              </label>
              <input
                type="number"
                min="0"
                value={form.workersInvolved}
                onChange={(e) => setForm((f) => ({ ...f, workersInvolved: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              {errors.workersInvolved && (
                <p className="mt-1 text-xs text-red-600">{errors.workersInvolved}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Total Work Hours
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.totalWorkHours}
                onChange={(e) => setForm((f) => ({ ...f, totalWorkHours: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              {errors.totalWorkHours && (
                <p className="mt-1 text-xs text-red-600">{errors.totalWorkHours}</p>
              )}
            </div>
          </div>

          {/* Activities Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0B3954]">
                  Completed & Ongoing Activities
                </h3>
                <p className="text-xs text-slate-500">
                  Link to project tasks and track completion percentages.
                </p>
              </div>
              <button
                type="button"
                onClick={addActivityRow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3954] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#092d42]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Activity
              </button>
            </div>

            <div className="space-y-3">
              {form.activities.map((act, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <label className="text-[11px] font-medium text-slate-500">
                      Link Task (Optional)
                    </label>
                    <select
                      value={act.taskId}
                      onChange={(e) => handleActivityChange(index, 'taskId', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                    >
                      <option value="">Custom activity</option>
                      {projectTasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-[11px] font-medium text-slate-500">
                      Activity Name
                    </label>
                    <input
                      type="text"
                      value={act.activityName}
                      onChange={(e) =>
                        handleActivityChange(index, 'activityName', e.target.value)
                      }
                      placeholder="e.g. Brickwork"
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Status</label>
                    <select
                      value={act.status}
                      onChange={(e) => handleActivityChange(index, 'status', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500">Done %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={act.completionPercentage}
                      onChange={(e) =>
                        handleActivityChange(index, 'completionPercentage', e.target.value)
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="text-[11px] font-medium text-slate-500">Weight</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={act.weight}
                      onChange={(e) => handleActivityChange(index, 'weight', e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </div>

                  <div className="flex items-end justify-end sm:col-span-1">
                    {form.activities.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeActivityRow(index)}
                        className="rounded-md p-1.5 text-red-500 hover:bg-red-50"
                        title="Remove activity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="sm:col-span-12">
                    <input
                      type="text"
                      value={act.description}
                      onChange={(e) =>
                        handleActivityChange(index, 'description', e.target.value)
                      }
                      placeholder="Activity notes / location details (optional)"
                      className="w-full rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Challenges Encountered
              </label>
              <textarea
                rows={2}
                value={form.challenges}
                onChange={(e) => setForm((f) => ({ ...f, challenges: e.target.value }))}
                placeholder="Material, weather, or technical issues..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Construction Delays
              </label>
              <textarea
                rows={2}
                value={form.delays}
                onChange={(e) => setForm((f) => ({ ...f, delays: e.target.value }))}
                placeholder="Any schedule delays or holds..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Remarks
            </label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
              placeholder="Supervisor or engineer sign-off remarks"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Construction Site Photos (Optional)
            </label>
            <PhotoUploadZone
              items={pendingPhotos}
              onChange={setPendingPhotos}
              uploadProgress={uploadProgress}
              disabled={submitting}
              compact
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : initialReport
                ? 'Save Changes'
                : 'Submit Daily Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
