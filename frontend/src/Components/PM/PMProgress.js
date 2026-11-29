import React, { useEffect, useState, useMemo } from 'react';
import { projectService } from '../../services/projectService';
import { roleOpsService } from '../../services/roleOpsService';
import { formatCurrency, formatDate, getStatusColor, filterProjectsForCurrentUser } from '../../utils/validation';

export default function PMProgress() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [expandedProjectId, setExpandedProjectId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [updating, setUpdating] = useState({}); // { projectId: true/false }
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({}); // { projectId: { completion, status } }
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, taskRes] = await Promise.all([
        projectService.getAllProjects('limit=100'),
        roleOpsService.pmTasks().catch(() => ({ tasks: [] })),
      ]);
      setProjects(filterProjectsForCurrentUser(Array.isArray(data?.projects) ? data.projects : []));
      setTasks(Array.isArray(taskRes?.tasks) ? taskRes.tasks : []);
    } catch (e) {
      setError('Failed to load projects. Please try again.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const tasksByProject = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      const pid = t.project?._id || t.project;
      if (!pid) return;
      if (!map[pid]) map[pid] = [];
      map[pid].push(t);
    });
    return map;
  }, [tasks]);

  useEffect(() => { fetchProjects(); }, []);

  // Summary stats
  const stats = useMemo(() => {
    const avg = projects.length > 0
      ? Math.round(projects.reduce((s, p) => s + (Number(p.completion) || 0), 0) / projects.length)
      : 0;
    const done = projects.filter(p => p.status === 'Completed').length;
    const active = projects.filter(p => p.status === 'In Progress').length;
    const low = projects.filter(p => (Number(p.completion) || 0) < 25 && p.status !== 'Completed').length;
    return { avg, done, active, low };
  }, [projects]);

  // Filtered + sorted projects
  const displayed = useMemo(() => {
    let list = [...projects];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q) ||
        (p.projectId || '').toLowerCase().includes(q)
      );
    }
    if (statusFilter) list = list.filter(p => p.status === statusFilter);
    list.sort((a, b) => {
      let va = a[sortBy], vb = b[sortBy];
      if (sortBy === 'completion') { va = Number(va) || 0; vb = Number(vb) || 0; }
      if (sortBy === 'budget') { va = Number(va) || 0; vb = Number(vb) || 0; }
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return sortOrder === 'asc' ? -1 : 1;
      if (va > vb) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [projects, search, statusFilter, sortBy, sortOrder]);

  const startEdit = (p) => {
    setEditingId(p._id);
    setEditValues(prev => ({
      ...prev,
      [p._id]: { completion: p.completion ?? 0, status: p.status }
    }));
  };

  const cancelEdit = () => setEditingId(null);

  const handleSave = async (projectId) => {
    const vals = editValues[projectId];
    if (!vals) return;

    // Validate completion
    const comp = Number(vals.completion);
    if (isNaN(comp) || comp < 0 || comp > 100) {
      setError('Completion must be between 0 and 100.');
      return;
    }

    setUpdating(prev => ({ ...prev, [projectId]: true }));
    setError(null);
    try {
      await projectService.updateProject(projectId, {
        completion: comp,
        status: vals.status,
      });
      setSuccess('Progress updated successfully!');
      setTimeout(() => setSuccess(null), 3000);
      setEditingId(null);
      await fetchProjects();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to update. Please try again.';
      setError(msg);
    } finally {
      setUpdating(prev => ({ ...prev, [projectId]: false }));
    }
  };

  const handleEditChange = (projectId, field, value) => {
    setEditValues(prev => ({
      ...prev,
      [projectId]: { ...prev[projectId], [field]: value }
    }));
  };

  const toggleSort = (field) => {
    if (sortBy === field) setSortOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortOrder('desc'); }
  };

  const barColor = (pct) => {
    if (pct >= 100) return 'bg-green-500';
    if (pct >= 75) return 'bg-blue-500';
    if (pct >= 50) return 'bg-yellow-500';
    if (pct >= 25) return 'bg-orange-400';
    return 'bg-red-400';
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Progress Tracking</h1>
          <p className="text-gray-500 mt-1">Update project completion percentage and status in real time.</p>
        </div>
        <button
          onClick={fetchProjects}
          disabled={loading}
          className="px-4 py-2 bg-[#0B3954] text-white text-sm rounded-lg hover:bg-[#092c40] disabled:opacity-60 transition"
        >
          ↻ Refresh
        </button>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Avg Completion', value: `${stats.avg}%`, icon: '📊', color: 'bg-blue-600' },
          { label: 'Completed', value: stats.done, icon: '✅', color: 'bg-green-600' },
          { label: 'In Progress', value: stats.active, icon: '🚧', color: 'bg-amber-600' },
          { label: 'Under 25%', value: stats.low, icon: '⚠️', color: stats.low > 0 ? 'bg-red-600' : 'bg-gray-500' },
        ].map(c => (
          <div key={c.label} className={`${c.color} text-white rounded-xl p-4 shadow-lg relative overflow-hidden group`}>
            <div className="relative z-10">
              <div className="text-2xl mb-1">{c.icon}</div>
              <div className="text-2xl font-bold">
                {loading ? <div className="h-7 w-12 bg-white/20 animate-pulse rounded" /> : c.value}
              </div>
              <div className="text-xs text-white/80">{c.label}</div>
            </div>
            <div className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-white/10 group-hover:scale-110 transition" />
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow border mb-6 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="🔍  Search by name, client, or project ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <div className="flex gap-2 text-sm items-center">
          <span className="text-gray-500 text-xs">Sort:</span>
          {[['completion', 'Completion'], ['updatedAt', 'Updated'], ['budget', 'Budget']].map(([f, l]) => (
            <button
              key={f}
              onClick={() => toggleSort(f)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition ${sortBy === f ? 'bg-[#0B3954] text-white border-[#0B3954]' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {l} {sortBy === f ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Progress Table */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <div className="text-sm">No projects found. Try adjusting your filters.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100 text-gray-600 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Project</th>
                  <th className="px-4 py-3 text-left font-semibold">Client</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">Budget</th>
                  <th className="px-4 py-3 text-left font-semibold">Deadline</th>
                  <th className="px-4 py-3 text-left font-semibold w-56">Completion</th>
                  <th className="px-4 py-3 text-left font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {displayed.map(p => {
                  const pct = Math.min(100, Math.max(0, Number(p.completion) || 0));
                  const isEditing = editingId === p._id;
                  const ev = editValues[p._id] || {};
                  const isSaving = updating[p._id];
                  const projTasks = tasksByProject[p._id] || [];
                  const isExpanded = expandedProjectId === p._id;

                  return (
                    <React.Fragment key={p._id}>
                    <tr className={`hover:bg-gray-50 transition ${isEditing ? 'bg-blue-50' : ''}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900 truncate max-w-[180px]">{p.name}</div>
                        <div className="text-[10px] text-gray-400 font-mono">{p.projectId}</div>
                        <button
                          type="button"
                          onClick={() => setExpandedProjectId(isExpanded ? null : p._id)}
                          className="mt-1 text-[11px] text-blue-600 hover:underline font-medium"
                        >
                          {isExpanded ? '▼ Hide' : '▶'} {projTasks.length} Task{projTasks.length !== 1 ? 's' : ''}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-gray-600 max-w-[120px] truncate">{p.client}</td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <select
                            value={ev.status || p.status}
                            onChange={e => handleEditChange(p._id, 'status', e.target.value)}
                            className="text-xs border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                          >
                            <option value="Planning">Planning</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="On Hold">On Hold</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        ) : (
                          <span className={`inline-flex px-2 py-1 text-[10px] font-semibold rounded-full ${getStatusColor(p.status)}`}>
                            {p.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-medium">{formatCurrency(p.budget)}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{formatDate(p.endDate)}</td>
                      <td className="px-4 py-3 w-56">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={ev.completion ?? pct}
                              onChange={e => handleEditChange(p._id, 'completion', e.target.value)}
                              className="w-20 text-sm border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                            />
                            <span className="text-xs text-gray-500">%</span>
                            {/* Live preview bar */}
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all ${barColor(Number(ev.completion) || 0)}`}
                                style={{ width: `${Math.min(100, Math.max(0, Number(ev.completion) || 0))}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="h-2.5 w-full bg-gray-200 rounded-full overflow-hidden mb-1">
                              <div className={`h-full ${barColor(pct)} transition-all`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-gray-600 font-medium">{pct}%</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSave(p._id)}
                              disabled={isSaving}
                              className="px-3 py-1 text-xs bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition font-medium"
                            >
                              {isSaving ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              onClick={cancelEdit}
                              disabled={isSaving}
                              className="px-3 py-1 text-xs border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-100 transition"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEdit(p)}
                            className="px-3 py-1 text-xs bg-[#0B3954] hover:bg-[#092c40] text-white rounded-lg transition font-medium"
                          >
                            ✏️ Update
                          </button>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50">
                        <td colSpan="7" className="px-6 py-3">
                          <div className="text-xs font-semibold text-gray-700 mb-2">
                            Site Supervisor Tasks for {p.name}
                          </div>
                          {projTasks.length === 0 ? (
                            <div className="text-xs text-gray-400 italic">No tasks created for this project yet.</div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {projTasks.map((t) => (
                                <div key={t._id} className="bg-white border rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-gray-800 truncate">{t.title}</div>
                                    <div className="text-[11px] text-gray-500">
                                      Supervisor: {t.supervisor?.name || 'N/A'} · Laborers: {(t.laborers || []).length}
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800">
                                      {t.status}
                                    </span>
                                    <div className="text-[11px] font-semibold text-gray-700 mt-1">{t.progress || 0}%</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        {!loading && (
          <div className="bg-gray-50 px-4 py-3 border-t text-xs text-gray-500 flex justify-between">
            <span>{displayed.length} project{displayed.length !== 1 ? 's' : ''} shown</span>
            <span>Click <strong>Update</strong> to edit completion % and status inline.</span>
          </div>
        )}
      </div>
    </div>
  );
}
