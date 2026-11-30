const express = require('express');
const router = express.Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Construct-Manage — Member 4 Progress Reports & Analytics API',
    version: '1.0.0',
    description:
      'REST API for Daily Progress Reports, Construction Site Photo Uploads, Weekly Progress Reports, Progress Calculation Engine, Analytics Dashboard, and PDF Export.',
  },
  servers: [{ url: 'http://localhost:5000', description: 'Local Backend Server' }],
  tags: [
    { name: 'Integration', description: 'Adapters for Member 1 (Projects), Member 2 (Tasks), Member 3 (Materials & Expenses)' },
    { name: 'Daily Progress Reports', description: 'CRUD for daily progress reports & activities' },
    { name: 'Photos', description: 'Site photograph uploads & gallery management' },
    { name: 'Weekly Reports', description: 'Auto-generated weekly progress reports' },
    { name: 'Progress Engine', description: 'Simple & weighted progress calculation services' },
    { name: 'Analytics', description: 'Overview metrics and chart series' },
    { name: 'PDF Reports', description: 'Downloadable Daily, Weekly, and Project Summary PDFs' },
  ],
  paths: {
    '/api/integration/projects': { get: { tags: ['Integration'], summary: 'List projects (live DB or demo fallback)' } },
    '/api/integration/tasks': { get: { tags: ['Integration'], summary: 'List tasks (live DB or demo fallback)' } },
    '/api/integration/context': { get: { tags: ['Integration'], summary: 'Combined integration readiness context' } },
    '/api/progress-reports': {
      get: { tags: ['Daily Progress Reports'], summary: 'List daily progress reports with search, filters, sorting, and pagination' },
      post: { tags: ['Daily Progress Reports'], summary: 'Create a daily progress report with activities' },
    },
    '/api/progress-reports/{id}': {
      get: { tags: ['Daily Progress Reports'], summary: 'Get daily progress report details' },
      put: { tags: ['Daily Progress Reports'], summary: 'Update a daily progress report' },
      delete: { tags: ['Daily Progress Reports'], summary: 'Delete a daily progress report' },
    },
    '/api/progress-reports/{id}/photos': {
      get: { tags: ['Photos'], summary: 'Get photos linked to a daily report' },
      post: { tags: ['Photos'], summary: 'Upload multiple site photos (Cloudinary or local fallback)' },
    },
    '/api/progress-reports/photos/{photoId}': {
      delete: { tags: ['Photos'], summary: 'Delete a site photo' },
    },
    '/api/progress-photos': {
      get: { tags: ['Photos'], summary: 'List photo gallery filtered by project and date' },
    },
    '/api/weekly-reports/generate': {
      post: { tags: ['Weekly Reports'], summary: 'Generate a weekly progress report from daily reports & tasks' },
    },
    '/api/weekly-reports': {
      get: { tags: ['Weekly Reports'], summary: 'List generated weekly progress reports' },
    },
    '/api/weekly-reports/{id}': {
      get: { tags: ['Weekly Reports'], summary: 'Get weekly report details' },
    },
    '/api/progress-engine/projects': {
      get: { tags: ['Progress Engine'], summary: 'Calculate simple & weighted progress for all projects' },
    },
    '/api/progress-engine/projects/{projectId}': {
      get: { tags: ['Progress Engine'], summary: 'Detailed per-task & weekly progress breakdown for a project' },
    },
    '/api/progress-engine/projects/{projectId}/recalculate': {
      post: { tags: ['Progress Engine'], summary: 'Recalculate and sync project completion metrics' },
    },
    '/api/analytics/overview': { get: { tags: ['Analytics'], summary: 'Dashboard KPI overview cards' } },
    '/api/analytics/project-progress': { get: { tags: ['Analytics'], summary: 'Project progress metrics (simple & weighted)' } },
    '/api/analytics/weekly-progress': { get: { tags: ['Analytics'], summary: 'Weekly progress trend series' } },
    '/api/analytics/task-status': { get: { tags: ['Analytics'], summary: 'Task status distribution' } },
    '/api/analytics/monthly-reports': { get: { tags: ['Analytics'], summary: 'Monthly report activity counts' } },
    '/api/reports/{id}/pdf': { get: { tags: ['PDF Reports'], summary: 'Download Daily Progress Report PDF' } },
    '/api/weekly-reports/{id}/pdf': { get: { tags: ['PDF Reports'], summary: 'Download Weekly Progress Report PDF' } },
    '/api/projects/{projectId}/progress-summary/pdf': { get: { tags: ['PDF Reports'], summary: 'Download Project Progress Summary PDF' } },
  },
};

router.get('/docs.json', (req, res) => {
  res.status(200).json(openApiSpec);
});

router.get('/docs', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Construct-Manage Member 4 API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({ url: '/api/docs.json', dom_id: '#swagger-ui' });
    };
  </script>
</body>
</html>`);
});

module.exports = router;
