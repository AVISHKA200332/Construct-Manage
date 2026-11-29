import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { projectService } from '../../services/projectService';
import { projectAssignService } from '../../services/projectAssignService';
import { getStatusColor } from '../../utils/validation';

const API_BASE = process.env.REACT_APP_API_URL || 'https://ad-construction-1.onrender.com';

export default function PMAssignSupervisor() {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const isAdmin = typeof window !== 'undefined' && localStorage.getItem('ad_role') === 'Admin';
  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('userData') || 'null');
    } catch {
      return null;
    }
  }, []);

  // Per-project selection states for dropdowns
  const [selectedSup, setSelectedSup] = useState({});
  const [selectedSM, setSelectedSM] = useState({});
  const [selectedClient, setSelectedClient] = useState({});

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('authToken');
      const [projRes, dirRes] = await Promise.all([
        projectService.getAllProjects('limit=100'),
        axios.get(`${API_BASE}/users/directory`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
      ]);
      const allProjects = Array.isArray(projRes?.projects) ? projRes.projects : [];
      const myRole = localStorage.getItem('ad_role');
      const scopedProjects =
        myRole === 'Project Manager' && currentUser
          ? allProjects.filter((p) => {
              const smId = p.siteManager?._id || p.siteManager;
              if (smId && currentUser._id && String(smId) === String(currentUser._id)) return true;
              if (
                p.projectManager?.name &&
                currentUser.name &&
                p.projectManager.name.toLowerCase() === currentUser.name.toLowerCase()
              ) {
                return true;
              }
              return false;
            })
          : allProjects;
      setProjects(scopedProjects);
      setUsers(Array.isArray(dirRes?.data?.users) ? dirRes.data.users : []);
    } catch (e) {
      console.error('Failed to load assignment data:', e);
      setError(e?.response?.data?.message || 'Failed to load projects and team members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const supervisors = useMemo(
    () => users.filter((u) => ['Site Supervisor', 'Supervisor'].includes(u.role)),
    [users]
  );
  const siteManagers = useMemo(
    () => users.filter((u) => ['Project Manager', 'Site Manager'].includes(u.role)),
    [users]
  );
  const clients = useMemo(
    () => users.filter((u) => u.role === 'Client'),
    [users]
  );

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const matchName = (p.name || '').toLowerCase().includes(q);
        const matchId = (p.projectId || '').toLowerCase().includes(q);
        const matchClient = (p.client || '').toLowerCase().includes(q);
        if (!matchName && !matchId && !matchClient) return false;
      }
      return true;
    });
  }, [projects, search, statusFilter]);

  const notifySuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3500);
  };

  const handleAssignSupervisor = async (projectId) => {
    const supId = selectedSup[projectId];
    if (!supId) return;
    setBusyKey(`sup-${projectId}`);
    setError(null);
    try {
      await projectAssignService.assignSupervisor(projectId, supId);
      setSelectedSup((prev) => ({ ...prev, [projectId]: '' }));
      await loadData();
      notifySuccess('Site Supervisor assigned successfully.');
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to assign supervisor.');
    } finally {
      setBusyKey('');
    }
  };

  const handleRemoveSupervisor = async (projectId, supervisorId) => {
    setBusyKey(`rm-sup-${projectId}-${supervisorId}`);
    setError(null);
    try {
      await projectAssignService.removeSupervisor(projectId, supervisorId);
      await loadData();
      notifySuccess('Supervisor removed from project.');
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to remove supervisor.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAssignSiteManager = async (projectId) => {
    const smId = selectedSM[projectId];
    if (!smId) return;
    setBusyKey(`sm-${projectId}`);
    setError(null);
    try {
      await projectAssignService.assignSiteManager(projectId, smId);
      setSelectedSM((prev) => ({ ...prev, [projectId]: '' }));
      await loadData();
      notifySuccess('Project Manager assigned successfully.');
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to assign project manager.');
    } finally {
      setBusyKey('');
    }
  };

  const handleAddClient = async (projectId) => {
    const clientId = selectedClient[projectId];
    if (!clientId) return;
    setBusyKey(`client-${projectId}`);
    setError(null);
    try {
      await projectAssignService.addClientToProject(projectId, clientId);
      setSelectedClient((prev) => ({ ...prev, [projectId]: '' }));
      await loadData();
      notifySuccess('Client linked to project successfully.');
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to link client.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Team & Supervisor Assignment</h1>
          <p className="text-gray-500 mt-1">
            Assign Site Supervisors, Project Managers, and Client portal users to projects.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="px-4 py-2 bg-[#0B3954] text-white text-sm font-semibold rounded-lg hover:bg-[#092c40] disabled:opacity-60 transition"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="text-xs text-gray-500">Total Projects</div>
          <div className="text-2xl font-bold text-[#0B3954]">{projects.length}</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="text-xs text-gray-500">Available Supervisors</div>
          <div className="text-2xl font-bold text-blue-600">{supervisors.length}</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="text-xs text-gray-500">Project Managers</div>
          <div className="text-2xl font-bold text-teal-600">{siteManagers.length}</div>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border">
          <div className="text-xs text-gray-500">Portal Clients</div>
          <div className="text-2xl font-bold text-indigo-600">{clients.length}</div>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 font-bold text-xl ml-2">×</button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg flex items-center justify-between">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)} className="text-green-500 font-bold text-xl ml-2">×</button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border mb-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="🔍  Search by project name, ID, or client..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Project Assignment Cards */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-xl border animate-pulse" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center text-gray-400">
          <div className="text-5xl mb-3">👷</div>
          <div className="text-sm">No projects match your current filters.</div>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredProjects.map((p) => {
            const assignedSups = Array.isArray(p.supervisors) ? p.supervisors : [];
            const assignedSupIds = new Set(assignedSups.map((s) => String(s._id || s)));
            const availableSups = supervisors.filter((s) => !assignedSupIds.has(String(s._id)));

            const linkedClients = Array.isArray(p.clients) ? p.clients : [];
            const linkedClientIds = new Set(linkedClients.map((c) => String(c._id || c)));
            const availableClients = clients.filter((c) => !linkedClientIds.has(String(c._id)));

            const currentSM = p.siteManager && typeof p.siteManager === 'object' ? p.siteManager : null;

            return (
              <div key={p._id} className="bg-white rounded-xl shadow-sm border p-5 hover:shadow-md transition">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-gray-800">{p.name}</h2>
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getStatusColor(p.status)}`}>
                        {p.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      ID: <span className="font-mono">{p.projectId}</span> · Client: {p.client} · Completion: {p.completion || 0}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Site Supervisors */}
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">
                      Site Supervisors ({assignedSups.length})
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3 min-h-[28px]">
                      {assignedSups.length === 0 ? (
                        <span className="text-xs text-gray-400 italic">No supervisors assigned</span>
                      ) : (
                        assignedSups.map((sup) => {
                          const sid = sup._id || sup;
                          const sname = sup.name || 'Supervisor';
                          return (
                            <span
                              key={sid}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-blue-100 text-blue-800 font-medium"
                            >
                              {sname}
                              <button
                                type="button"
                                onClick={() => handleRemoveSupervisor(p._id, sid)}
                                disabled={busyKey === `rm-sup-${p._id}-${sid}`}
                                title="Remove supervisor"
                                className="hover:text-red-600 font-bold leading-none"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })
                      )}
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={selectedSup[p._id] || ''}
                        onChange={(e) => setSelectedSup((prev) => ({ ...prev, [p._id]: e.target.value }))}
                        className="flex-1 text-xs border rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                      >
                        <option value="">Select supervisor...</option>
                        {availableSups.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.gmail})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAssignSupervisor(p._id)}
                        disabled={!selectedSup[p._id] || busyKey === `sup-${p._id}`}
                        className="px-3 py-1.5 text-xs bg-[#0B3954] text-white rounded-lg hover:bg-[#092c40] disabled:opacity-50 font-medium transition"
                      >
                        {busyKey === `sup-${p._id}` ? '...' : 'Assign'}
                      </button>
                    </div>
                  </div>

                  {/* Project Manager */}
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">
                      Project Manager
                    </div>
                    <div className="mb-3 min-h-[28px] flex items-center">
                      {currentSM ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-teal-100 text-teal-800 font-medium">
                          {currentSM.name} ({currentSM.gmail})
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400 italic">
                          {p.projectManager?.name ? `${p.projectManager.name}` : 'Not assigned'}
                        </span>
                      )}
                    </div>
                    {isAdmin && (
                      <div className="flex gap-2">
                        <select
                          value={selectedSM[p._id] || ''}
                          onChange={(e) => setSelectedSM((prev) => ({ ...prev, [p._id]: e.target.value }))}
                          className="flex-1 text-xs border rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                        >
                          <option value="">Select project manager...</option>
                          {siteManagers.map((u) => (
                            <option key={u._id} value={u._id}>
                              {u.name} ({u.gmail})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAssignSiteManager(p._id)}
                          disabled={!selectedSM[p._id] || busyKey === `sm-${p._id}`}
                          className="px-3 py-1.5 text-xs bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 font-medium transition"
                        >
                          {busyKey === `sm-${p._id}` ? '...' : 'Set'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Linked Clients */}
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">
                      Linked Portal Clients ({linkedClients.length})
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3 min-h-[28px]">
                      {linkedClients.length === 0 ? (
                        <span className="text-xs text-gray-400 italic">No client accounts linked</span>
                      ) : (
                        linkedClients.map((cl) => (
                          <span
                            key={cl._id || cl}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-indigo-100 text-indigo-800 font-medium"
                          >
                            {cl.name || 'Client'}
                          </span>
                        ))
                      )}
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={selectedClient[p._id] || ''}
                        onChange={(e) => setSelectedClient((prev) => ({ ...prev, [p._id]: e.target.value }))}
                        className="flex-1 text-xs border rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                      >
                        <option value="">Link client user...</option>
                        {availableClients.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.gmail})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAddClient(p._id)}
                        disabled={!selectedClient[p._id] || busyKey === `client-${p._id}`}
                        className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium transition"
                      >
                        {busyKey === `client-${p._id}` ? '...' : 'Link'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
