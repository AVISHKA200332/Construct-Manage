import axios from 'axios';

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

function triggerBlobDownload(blobData, filename) {
  const blob = new Blob([blobData], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export const progressAnalyticsService = {
  // Integration endpoints (Member 1, 2, 3 adapters)
  getIntegrationProjects: () =>
    api.get('/integration/projects').then((r) => r.data),
  getIntegrationTasks: (projectId) =>
    api
      .get('/integration/tasks', { params: projectId ? { projectId } : {} })
      .then((r) => r.data),
  getIntegrationContext: (projectId) =>
    api
      .get('/integration/context', { params: projectId ? { projectId } : {} })
      .then((r) => r.data),

  // Daily Progress Reports CRUD
  listDailyReports: (params = {}) =>
    api.get('/progress-reports', { params }).then((r) => r.data),
  getDailyReportById: (id) =>
    api.get(`/progress-reports/${id}`).then((r) => r.data),
  createDailyReport: (payload) =>
    api.post('/progress-reports', payload).then((r) => r.data),
  updateDailyReport: (id, payload) =>
    api.put(`/progress-reports/${id}`, payload).then((r) => r.data),
  deleteDailyReport: (id) =>
    api.delete(`/progress-reports/${id}`).then((r) => r.data),

  // Construction Site Photos
  uploadReportPhotos: (reportId, formData, onUploadProgress) =>
    api
      .post(`/progress-reports/${reportId}/photos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (onUploadProgress && progressEvent.total) {
            const pct = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onUploadProgress(pct);
          }
        },
      })
      .then((r) => r.data),
  getReportPhotos: (reportId) =>
    api.get(`/progress-reports/${reportId}/photos`).then((r) => r.data),
  listGalleryPhotos: (params = {}) =>
    api.get('/progress-photos', { params }).then((r) => r.data),
  deleteReportPhoto: (photoId) =>
    api.delete(`/progress-reports/photos/${photoId}`).then((r) => r.data),

  // Weekly Progress Reports
  generateWeeklyReport: (payload) =>
    api.post('/weekly-reports/generate', payload).then((r) => r.data),
  listWeeklyReports: (params = {}) =>
    api.get('/weekly-reports', { params }).then((r) => r.data),
  getWeeklyReportById: (id) =>
    api.get(`/weekly-reports/${id}`).then((r) => r.data),

  // Progress Calculation Engine
  getAllProjectsProgress: (mode = 'weighted') =>
    api.get('/progress-engine/projects', { params: { mode } }).then((r) => r.data),
  getProjectProgressDetail: (projectId, mode = 'weighted') =>
    api
      .get(`/progress-engine/projects/${projectId}`, { params: { mode } })
      .then((r) => r.data),
  recalculateProjectProgress: (projectId, body = {}) =>
    api
      .post(`/progress-engine/projects/${projectId}/recalculate`, body)
      .then((r) => r.data),

  // Analytics Dashboard
  getAnalyticsOverview: (params = {}) =>
    api.get('/analytics/overview', { params }).then((r) => r.data),
  getAnalyticsProjectProgress: (params = {}) =>
    api.get('/analytics/project-progress', { params }).then((r) => r.data),
  getAnalyticsWeeklyProgress: (params = {}) =>
    api.get('/analytics/weekly-progress', { params }).then((r) => r.data),
  getAnalyticsTaskStatus: (params = {}) =>
    api.get('/analytics/task-status', { params }).then((r) => r.data),
  getAnalyticsMonthlyReports: (params = {}) =>
    api.get('/analytics/monthly-reports', { params }).then((r) => r.data),

  // PDF Report Downloads (Blob download with JWT support)
  downloadDailyReportPdf: async (reportId, filename = 'daily-report.pdf') => {
    const res = await api.get(`/reports/${reportId}/pdf`, { responseType: 'blob' });
    triggerBlobDownload(res.data, filename);
  },
  downloadWeeklyReportPdf: async (weeklyId, filename = 'weekly-report.pdf') => {
    const res = await api.get(`/weekly-reports/${weeklyId}/pdf`, { responseType: 'blob' });
    triggerBlobDownload(res.data, filename);
  },
  downloadProjectSummaryPdf: async (projectId, filename = 'project-progress-summary.pdf') => {
    const res = await api.get(`/projects/${projectId}/progress-summary/pdf`, {
      responseType: 'blob',
    });
    triggerBlobDownload(res.data, filename);
  },
};

export default progressAnalyticsService;
