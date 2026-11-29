import React, { useEffect, useState, useMemo } from 'react';
import { projectService } from '../../services/projectService';
import { downloadProjectReport } from '../../services/pdfService';
import { formatCurrency, formatDate, getStatusColor, getPriorityColor, filterProjectsForCurrentUser } from '../../utils/validation';

export default function PMReports() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.getAllProjects('limit=100');
      setProjects(filterProjectsForCurrentUser(Array.isArray(data?.projects) ? data.projects : []));
    } catch (e) {
      setError('Failed to load projects. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, []);

  // Apply all active filters to get the report-eligible set
  const filteredProjects = useMemo(() => {
    let list = [...projects];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.client || '').toLowerCase().includes(q)
      );
    }
    if (statusFilter) list = list.filter(p => p.status === statusFilter);
    if (priorityFilter) list = list.filter(p => p.priority === priorityFilter);
    if (dateFrom) list = list.filter(p => p.startDate && new Date(p.startDate) >= new Date(dateFrom));
    if (dateTo) list = list.filter(p => p.endDate && new Date(p.endDate) <= new Date(dateTo));
    return list;
  }, [projects, search, statusFilter, priorityFilter, dateFrom, dateTo]);

  // Summary metrics on filtered set
  const summary = useMemo(() => {
    const total = filteredProjects.length;
    const totalBudget = filteredProjects.reduce((s, p) => s + (Number(p.budget) || 0), 0);
    const avgCompletion = total > 0
      ? Math.round(filteredProjects.reduce((s, p) => s + (Number(p.completion) || 0), 0) / total)
      : 0;
    const byStatus = filteredProjects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1; return acc;
    }, {});
    const byPriority = filteredProjects.reduce((acc, p) => {
      const k = p.priority || 'Unknown';
      acc[k] = (acc[k] || 0) + 1; return acc;
    }, {});
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const overdue = filteredProjects.filter(p =>
      p.endDate && new Date(p.endDate) < today && p.status !== 'Completed' && p.status !== 'Cancelled'
    ).length;
    return { total, totalBudget, avgCompletion, byStatus, byPriority, overdue };
  }, [filteredProjects]);

  const handleGeneratePDF = async () => {
    if (filteredProjects.length === 0) {
      setError('No projects match current filters. Adjust filters to include projects.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const result = downloadProjectReport(filteredProjects);
      if (result) {
        setSuccess(`Report generated successfully! (${filteredProjects.length} projects included)`);
        setTimeout(() => setSuccess(null), 5000);
      } else {
        setError('Failed to generate report. Please try again.');
      }
    } catch (e) {
      setError('Error generating PDF report.');
      console.error(e);
    } finally {
      setGenerating(false);
    }
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setPriorityFilter('');
    setDateFrom('');
    setDateTo('');
    setSearch('');
  };

  const hasActiveFilters = statusFilter || priorityFilter || dateFrom || dateTo || search;

  const statusColors = {
    'Planning': 'bg-yellow-100 text-yellow-800',
    'In Progress': 'bg-blue-100 text-blue-800',
    'Completed': 'bg-green-100 text-green-800',
    'On Hold': 'bg-orange-100 text-orange-800',
    'Cancelled': 'bg-red-100 text-red-800',
  };

  const priorityColors = {
    'Critical': 'bg-red-100 text-red-800',
    'High': 'bg-orange-100 text-orange-800',
    'Medium': 'bg-yellow-100 text-yellow-800',
    'Low': 'bg-green-100 text-green-800',
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Project Reports</h1>
          <p className="text-gray-500 mt-1">Filter, preview and download professional PDF reports.</p>
        </div>
        <button
          onClick={handleGeneratePDF}
          disabled={generating || loading || filteredProjects.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0B3954] hover:bg-[#092c40] disabled:bg-gray-400 text-white text-sm font-semibold rounded-lg shadow transition"
        >
          {generating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>📄 Download PDF Report</>
          )}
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

      {/* Filter Panel */}
      <div className="bg-white rounded-xl shadow border p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">🎛️ Report Filters</h2>
          {hasActiveFilters && (
            <button onClick={handleClearFilters} className="text-xs text-red-500 hover:text-red-700 font-medium transition">
              ✕ Clear All Filters
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
            <input
              type="text"
              placeholder="Name or client..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">All Statuses</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Start Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">End Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
        </div>

        {/* Active filter badges */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            {search && <span className="text-xs bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full">Search: "{search}"</span>}
            {statusFilter && <span className="text-xs bg-yellow-100 text-yellow-700 px-2.5 py-1 rounded-full">Status: {statusFilter}</span>}
            {priorityFilter && <span className="text-xs bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full">Priority: {priorityFilter}</span>}
            {dateFrom && <span className="text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full">From: {dateFrom}</span>}
            {dateTo && <span className="text-xs bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full">To: {dateTo}</span>}
          </div>
        )}
      </div>

      {/* Report Preview Summary */}
      {!loading && (
        <div className="bg-white rounded-xl shadow border p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">📊 Report Preview — {summary.total} Projects</h2>
            {filteredProjects.length === 0 && (
              <span className="text-xs text-red-500 font-medium">No projects match current filters.</span>
            )}
          </div>

          {filteredProjects.length > 0 && (
            <>
              {/* KPI Preview Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                  { label: 'Total Projects', value: summary.total, color: 'bg-[#0B3954]' },
                  { label: 'Total Budget', value: formatCurrency(summary.totalBudget), color: 'bg-blue-600' },
                  { label: 'Avg Completion', value: `${summary.avgCompletion}%`, color: 'bg-green-600' },
                  { label: 'Overdue', value: summary.overdue, color: summary.overdue > 0 ? 'bg-red-600' : 'bg-gray-500' },
                ].map(c => (
                  <div key={c.label} className={`${c.color} text-white rounded-lg p-3 text-center`}>
                    <div className="text-xl font-bold">{c.value}</div>
                    <div className="text-xs text-white/80">{c.label}</div>
                  </div>
                ))}
              </div>

              {/* Status + Priority Distribution */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">By Status</h3>
                  <div className="space-y-2">
                    {Object.entries(summary.byStatus).sort(([,a],[,b]) => b - a).map(([status, count]) => (
                      <div key={status} className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium min-w-[90px] text-center ${statusColors[status] || 'bg-gray-100 text-gray-700'}`}>
                          {status}
                        </span>
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B3954] rounded-full"
                            style={{ width: `${summary.total > 0 ? Math.round((count / summary.total) * 100) : 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-gray-700 w-6 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">By Priority</h3>
                  <div className="space-y-2">
                    {Object.entries(summary.byPriority).sort(([,a],[,b]) => b - a).map(([priority, count]) => (
                      <div key={priority} className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium min-w-[70px] text-center ${priorityColors[priority] || 'bg-gray-100 text-gray-700'}`}>
                          {priority}
                        </span>
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full"
                            style={{ width: `${summary.total > 0 ? Math.round((count / summary.total) * 100) : 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-gray-700 w-6 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Project Preview Table */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Projects in Report ({filteredProjects.length})</h3>
                <div className="border rounded-xl overflow-hidden">
                  <div className="max-h-72 overflow-y-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-100 text-gray-600 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left font-semibold">Project Name</th>
                          <th className="px-3 py-2 text-left font-semibold">Client</th>
                          <th className="px-3 py-2 text-left font-semibold">Status</th>
                          <th className="px-3 py-2 text-left font-semibold">Priority</th>
                          <th className="px-3 py-2 text-left font-semibold">Budget</th>
                          <th className="px-3 py-2 text-left font-semibold">Completion</th>
                          <th className="px-3 py-2 text-left font-semibold">End Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {filteredProjects.map(p => (
                          <tr key={p._id} className="hover:bg-gray-50">
                            <td className="px-3 py-2 font-medium text-gray-800 max-w-[150px] truncate">{p.name}</td>
                            <td className="px-3 py-2 text-gray-600 max-w-[100px] truncate">{p.client}</td>
                            <td className="px-3 py-2">
                              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${getStatusColor(p.status)}`}>
                                {p.status}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${getPriorityColor(p.priority)}`}>
                                {p.priority || 'Medium'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-gray-700">{formatCurrency(p.budget)}</td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1.5">
                                <div className="w-14 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                  <div className="h-full bg-[#0B3954]" style={{ width: `${Number(p.completion) || 0}%` }} />
                                </div>
                                <span className="text-gray-600">{Number(p.completion) || 0}%</span>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-gray-500">{formatDate(p.endDate)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-xl shadow border p-12 flex flex-col items-center text-gray-400">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0B3954] mb-3" />
          <div className="text-sm">Loading projects...</div>
        </div>
      )}

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
        <div className="font-semibold mb-1">📋 How to use Reports</div>
        <ul className="list-disc pl-5 space-y-0.5 text-xs text-blue-700">
          <li>Use the filters above to narrow down projects for your report.</li>
          <li>The preview shows exactly which projects will be included in the PDF.</li>
          <li>Click <strong>Download PDF Report</strong> to generate and save the report.</li>
          <li>The PDF includes an executive summary, status/priority distributions, and a full project table.</li>
        </ul>
      </div>
    </div>
  );
}
