import axios from 'axios';

const API_BASE_URL = `${process.env.REACT_APP_API_URL || 'https://ad-construction-1.onrender.com'}/project-assign`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) config.headers['Authorization'] = `Bearer ${token}`;
  return config;
});

export const projectAssignService = {
  assignSiteManager: async (projectId, siteManagerId) => {
    const res = await api.post(`/${projectId}/assign-site-manager`, { siteManagerId });
    return res.data;
  },
  assignSupervisor: async (projectId, supervisorId) => {
    const res = await api.post(`/${projectId}/assign-supervisor`, { supervisorId });
    return res.data;
  },
  removeSupervisor: async (projectId, supervisorId) => {
    const res = await api.delete(`/${projectId}/remove-supervisor/${supervisorId}`);
    return res.data;
  },
  addClientToProject: async (projectId, clientId) => {
    const res = await api.post(`/${projectId}/add-client`, { clientId });
    return res.data;
  },
};

export default projectAssignService;
