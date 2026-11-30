import React, { useCallback, useEffect, useState } from 'react';
import {
  Images,
  Filter,
  Trash2,
  Maximize2,
  X,
  Upload,
  Cloud,
  HardDrive,
  Calendar,
} from 'lucide-react';
import progressAnalyticsService, {
  resolveMediaUrl,
} from '../../services/progressAnalyticsService';
import PhotoUploadZone from './components/PhotoUploadZone';
import ConfirmModal from './components/ConfirmModal';
import ToastNotice from './components/ToastNotice';

export default function PhotoGalleryPage() {
  const [photos, setPhotos] = useState([]);
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
  const [storageMode, setStorageMode] = useState('local');

  const [selectedReportId, setSelectedReportId] = useState('');
  const [pendingItems, setPendingItems] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  const [projectFilter, setProjectFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReferenceData = useCallback(async () => {
    try {
      const [projRes, repRes] = await Promise.all([
        progressAnalyticsService.getIntegrationProjects(),
        progressAnalyticsService.listDailyReports({ limit: 50, sort: 'newest' }),
      ]);
      setProjects(projRes.projects || []);
      const reportList = repRes.reports || [];
      setReports(reportList);
      if (reportList.length > 0) {
        setSelectedReportId((prev) => prev || reportList[0]._id);
      }
    } catch {
      setNotice({
        type: 'error',
        message: 'Failed to load projects or daily reports list.',
      });
    }
  }, []);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await progressAnalyticsService.listGalleryPhotos({
        projectId: projectFilter,
        date: dateFilter,
      });
      setPhotos(res.photos || []);
      if (res.storageMode) setStorageMode(res.storageMode);
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load site photo gallery.',
      });
    } finally {
      setLoading(false);
    }
  }, [projectFilter, dateFilter]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedReportId) {
      setNotice({ type: 'error', message: 'Please select a Daily Report first.' });
      return;
    }
    if (pendingItems.length === 0) {
      setNotice({ type: 'error', message: 'Please select at least one image to upload.' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const formData = new FormData();
      pendingItems.forEach((item) => formData.append('photos', item.file));
      formData.append(
        'captions',
        JSON.stringify(pendingItems.map((item) => item.caption || ''))
      );

      const res = await progressAnalyticsService.uploadReportPhotos(
        selectedReportId,
        formData,
        (pct) => setUploadProgress(pct)
      );
      if (res.storageMode) setStorageMode(res.storageMode);

      pendingItems.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      setPendingItems([]);
      setNotice({
        type: 'success',
        message: `${res.photos?.length || 1} site photo(s) uploaded and linked to report.`,
      });
      await loadPhotos();
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Photo upload failed. Please try again.',
      });
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleDeletePhoto = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await progressAnalyticsService.deleteReportPhoto(deleteTarget._id);
      setNotice({ type: 'success', message: 'Site photo deleted successfully.' });
      setDeleteTarget(null);
      if (lightboxPhoto?._id === deleteTarget._id) setLightboxPhoto(null);
      await loadPhotos();
    } catch (err) {
      setNotice({
        type: 'error',
        message:
          err.response?.data?.message || 'Failed to delete photo (unauthorized or error).',
      });
    } finally {
      setDeleting(false);
    }
  };

  const projectLookup = new Map(projects.map((p) => [String(p.id), p.name]));

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0B3954]">
            Construction Photo Gallery
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Upload, preview, organize, and filter site progress photographs by project and date.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">
          {storageMode === 'cloudinary' ? (
            <>
              <Cloud className="h-4 w-4 text-sky-600" />
              <span>Storage: Cloudinary Cloud</span>
            </>
          ) : (
            <>
              <HardDrive className="h-4 w-4 text-orange-500" />
              <span>Storage: Local Uploads Fallback</span>
            </>
          )}
        </div>
      </div>

      <ToastNotice notice={notice} onClose={() => setNotice(null)} />

      {/* Upload Section */}
      <form
        onSubmit={handleUpload}
        className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Link Photos to Daily Progress Report *
            </label>
            <select
              value={selectedReportId}
              onChange={(e) => setSelectedReportId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            >
              <option value="">Select a daily progress report...</option>
              {reports.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.reportCode} — {r.projectName} ({new Date(r.reportDate).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={uploading || pendingItems.length === 0 || !selectedReportId}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Uploading...' : `Upload ${pendingItems.length || ''} Photo(s)`}
          </button>
        </div>

        <PhotoUploadZone
          items={pendingItems}
          onChange={setPendingItems}
          uploadProgress={uploadProgress}
          disabled={uploading}
        />
      </form>

      {/* Gallery Filter Bar */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          {(projectFilter !== 'all' || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setProjectFilter('all');
                setDateFilter('');
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="text-xs font-medium text-slate-500">
          Showing <strong>{photos.length}</strong> photo(s)
        </div>
      </div>

      {/* Photo Grid */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading construction site photographs...
        </div>
      ) : photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Images className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            No site photographs uploaded yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Select a daily report above and drag & drop JPG, PNG, or WEBP site photos to begin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {photos.map((photo) => {
            const displayProject =
              photo.projectName ||
              projectLookup.get(String(photo.projectId)) ||
              photo.projectId;
            return (
              <div
                key={photo._id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img
                    src={resolveMediaUrl(photo.imageUrl)}
                    alt={photo.caption || photo.originalName || 'Site photo'}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(photo)}
                      className="rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-[#0B3954]"
                      title="View full photo"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(photo)}
                      className="rounded-lg bg-slate-900/70 p-1.5 text-white hover:bg-red-600"
                      title="Delete photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="absolute bottom-2 left-2 rounded-md bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                    {photo.storageProvider}
                  </span>
                </div>

                <div className="p-3.5">
                  <div className="text-xs font-bold text-[#0B3954]">{displayProject}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {photo.reportCode ? `${photo.reportCode} • ` : ''}
                    {photo.reportDate
                      ? new Date(photo.reportDate).toLocaleDateString()
                      : new Date(photo.uploadedAt).toLocaleDateString()}
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-700">
                    {photo.caption || photo.originalName || 'Site progress photograph'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <div>
                <div className="text-sm font-bold text-[#0B3954]">
                  {lightboxPhoto.projectName ||
                    projectLookup.get(String(lightboxPhoto.projectId)) ||
                    'Site Photograph'}
                </div>
                <div className="text-xs text-slate-500">
                  {lightboxPhoto.reportCode} • Uploaded{' '}
                  {new Date(lightboxPhoto.uploadedAt).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex max-h-[70vh] items-center justify-center bg-slate-900">
              <img
                src={resolveMediaUrl(lightboxPhoto.imageUrl)}
                alt={lightboxPhoto.caption || 'Site photograph'}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="flex items-center justify-between bg-slate-50 px-5 py-3 text-xs text-slate-600">
              <span>{lightboxPhoto.caption || lightboxPhoto.originalName}</span>
              <span>
                Uploaded by {lightboxPhoto.uploadedBy?.name || 'Site Supervisor'} (
                {lightboxPhoto.storageProvider})
              </span>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Site Photograph"
        message={`Are you sure you want to delete "${
          deleteTarget?.caption || deleteTarget?.originalName || 'this photo'
        }"? This will remove the photo from both the database and storage.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeletePhoto}
      />
    </div>
  );
}
