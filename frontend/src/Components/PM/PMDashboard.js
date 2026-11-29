import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { formatCurrency, formatDate, getStatusColor, getPriorityColor, filterProjectsForCurrentUser } from '../../utils/validation';

export default function PMDashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await projectService.getAllProjects('limit=100');
        setProjects(filterProjectsForCurrentUser(Array.isArray(data?.projects) ? data.projects : []));
      } catch (e) {
        console.error('PMDashboard load error:', e);
        setError('Failed to load dashboard data. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Computed KPI stats from live project data
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const total = projects.length;
    const inProgress = projects.filter(p => p.status === 'In Progress').length;
    const planning = projects.filter(p => p.status === 'Planning').length;
    const completed = projects.filter(p => p.status === 'Completed').length;
    const onHold = projects.filter(p => p.status === 'On Hold').length;
    const overdue = projects.filter(p =>
      p.endDate && new Date(p.endDate) < today && p.status !== 'Completed' && p.status !== 'Cancelled'
    ).length;
    const critical = projects.filter(p => p.priority === 'Critical' && p.status !== 'Completed').length;
    const totalBudget = projects.reduce((s, p) => s + (Number(p.budget) || 0), 0);
    const avgCompletion = total > 0
      ? Math.round(projects.reduce((s, p) => s + (Number(p.completion) || 0), 0) / total)
      : 0;

    return { total, inProgress, planning, completed, onHold, overdue, critical, totalBudget, avgCompletion };
  }, [projects]);

  // Upcoming deadlines (next 30 days, not completed)
  const upcomingDeadlines = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const in30 = new Date(today);
    in30.setDate(in30.getDate() + 30);
    return projects
      .filter(p => p.endDate && new Date(p.endDate) >= today && new Date(p.endDate) <= in30 && p.status !== 'Completed')
      .sort((a, b) => new Date(a.endDate) - new Date(b.endDate))
      .slice(0, 5);
  }, [projects]);

  // Overdue projects list
  const overdueProjects = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return projects
      .filter(p => p.endDate && new Date(p.endDate) < today && p.status !== 'Completed' && p.status !== 'Cancelled')
      .sort((a, b) => new Date(a.endDate) - new Date(b.endDate));
  }, [projects]);

  // Filtered projects for view panel
  const filteredProjects = useMemo(() => {
    if (filter === 'All') return projects.slice(0, 10);
    if (filter === 'Overdue') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return projects.filter(p => p.endDate && new Date(p.endDate) < today && p.status !== 'Completed').slice(0, 10);
    }
    return projects.filter(p => p.status === filter).slice(0, 10);
  }, [projects, filter]);

  // Days until / since deadline
  const daysLabel = (endDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    const diff = Math.round((end - today) / (1000 * 60 * 60 * 24));
    if (diff < 0) return { text: `${Math.abs(diff)}d overdue`, color: 'text-red-600 font-semibold' };
    if (diff === 0) return { text: 'Due today', color: 'text-orange-600 font-semibold' };
    if (diff <= 7) return { text: `${diff}d left`, color: 'text-orange-500 font-semibold' };
    return { text: `${diff}d left`, color: 'text-gray-500' };
  };

  const kpiCards = [
    { label: 'Total Projects', value: stats.total, icon: '📋', color: 'bg-[#0B3954]', sub: `${stats.planning} planning` },
    { label: 'In Progress', value: stats.inProgress, icon: '🚧', color: 'bg-blue-600', sub: `${stats.avgCompletion}% avg completion` },
    { label: 'Completed', value: stats.completed, icon: '✅', color: 'bg-green-600', sub: `out of ${stats.total} projects` },
    { label: 'Overdue', value: stats.overdue, icon: '⚠️', color: stats.overdue > 0 ? 'bg-red-600' : 'bg-gray-500', sub: 'past deadline' },
    { label: 'On Hold', value: stats.onHold, icon: '⏸️', color: 'bg-amber-600', sub: 'needs attention' },
    { label: 'Critical Priority', value: stats.critical, icon: '🔴', color: stats.critical > 0 ? 'bg-rose-700' : 'bg-gray-500', sub: 'active critical' },
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Project Manager Dashboard</h1>
          <p className="text-gray-500 mt-1">Live overview of all construction projects and performance metrics.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[#0B3954] text-white text-sm font-semibold shadow hover:bg-[#092c40] transition"
          >
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700 font-bold text-xl">×</button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        {kpiCards.map(card => (
          <div key={card.label} className={`${card.color} rounded-xl shadow-lg p-4 text-white relative overflow-hidden group`}>
            <div className="z-10 relative">
              <div className="text-3xl mb-1">{card.icon}</div>
              <div className="text-2xl font-bold">
                {loading ? <div className="h-7 w-10 bg-white/20 animate-pulse rounded" /> : card.value}
              </div>
              <div className="text-xs text-white/90 font-medium">{card.label}</div>
              <div className="text-[10px] text-white/70 mt-0.5">{card.sub}</div>
            </div>
            <div className="absolute -right-5 -bottom-5 w-20 h-20 rounded-full bg-white/10 group-hover:scale-110 transition-transform" />
          </div>
        ))}
      </div>

      {/* Budget Overview Banner */}
      {!loading && stats.total > 0 && (
        <div className="bg-white rounded-xl shadow border p-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Total Portfolio Budget</div>
            <div className="text-2xl font-bold text-[#0B3954]">{formatCurrency(stats.totalBudget)}</div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {[
              { label: 'Planning', count: projects.filter(p => p.status === 'Planning').length, color: 'bg-yellow-100 text-yellow-800' },
              { label: 'In Progress', count: stats.inProgress, color: 'bg-blue-100 text-blue-800' },
              { label: 'Completed', count: stats.completed, color: 'bg-green-100 text-green-800' },
              { label: 'On Hold', count: stats.onHold, color: 'bg-orange-100 text-orange-800' },
            ].map(s => (
              <span key={s.label} className={`px-3 py-1 rounded-full font-medium text-xs ${s.color}`}>
                {s.label}: {s.count}
              </span>
            ))}
          </div>
          {/* Avg completion bar */}
          <div className="min-w-[160px]">
            <div className="text-xs text-gray-500 mb-1">Portfolio Avg Completion</div>
            <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${stats.avgCompletion >= 75 ? 'bg-green-500' : stats.avgCompletion >= 50 ? 'bg-blue-500' : stats.avgCompletion >= 25 ? 'bg-yellow-500' : 'bg-red-400'}`}
                style={{ width: `${stats.avgCompletion}%` }}
              />
            </div>
            <div className="text-xs text-gray-600 mt-1 font-medium">{stats.avgCompletion}%</div>
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* Projects Panel */}
        <div className="bg-white rounded-xl shadow-lg p-6 lg:col-span-2 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-semibold text-gray-800">Projects Overview</h2>
            <div className="flex items-center gap-2">
              {/* Status filter tabs */}
              <div className="flex gap-1 text-xs bg-gray-100 rounded-lg p-1">
                {['All', 'Planning', 'In Progress', 'Completed', 'On Hold', 'Overdue'].map(s => (
                  <button
                    key={s}
                    onClick={() => setFilter(s)}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${filter === s ? 'bg-[#0B3954] text-white' : 'text-gray-600 hover:bg-white'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {/* Grid/List toggle */}
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {['grid', 'list'].map(v => (
                  <button key={v} onClick={() => setViewMode(v)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${viewMode === v ? 'bg-[#0B3954] text-white' : 'text-gray-600 hover:bg-white'}`}>
                    {v === 'grid' ? '⊞' : '☰'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 bg-gray-100 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-gray-400">
              <div className="text-5xl mb-3">📭</div>
              <div className="text-sm">No projects in this view.</div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProjects.map(p => {
                const pct = Math.min(100, Math.max(0, Number(p.completion) || 0));
                const barColor = pct === 100 ? 'bg-green-500' : pct > 60 ? 'bg-blue-500' : pct > 30 ? 'bg-amber-500' : 'bg-red-400';
                const dl = p.endDate ? daysLabel(p.endDate) : null;
                return (
                  <div key={p._id} className="border rounded-xl p-4 bg-gray-50 hover:bg-white hover:shadow-md transition">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-gray-800 text-sm line-clamp-1 pr-2">{p.name}</h3>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${getStatusColor(p.status)}`}>{p.status}</span>
                    </div>
                    <div className="text-[10px] text-gray-500 mb-2 flex justify-between">
                      <span>{p.client}</span>
                      {dl && <span className={dl.color}>{dl.text}</span>}
                    </div>
                    <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden mb-1">
                      <div className={`h-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500">
                      <span className={getPriorityColor(p.priority).replace('bg-', 'text-').replace(/ text-\S+/, '')}>{p.priority || 'Medium'} Priority</span>
                      <span className="font-medium">{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="divide-y border rounded-xl overflow-hidden bg-gray-50 text-sm">
              {filteredProjects.map(p => {
                const pct = Math.min(100, Math.max(0, Number(p.completion) || 0));
                const dl = p.endDate ? daysLabel(p.endDate) : null;
                return (
                  <div key={p._id} className="flex items-center gap-4 px-4 py-3 hover:bg-white transition">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-800 truncate">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.client} · {p.projectId}</div>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${getStatusColor(p.status)}`}>{p.status}</span>
                    <div className="w-24">
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0B3954]" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[10px] text-gray-500 text-right">{pct}%</div>
                    </div>
                    {dl && <span className={`text-[10px] w-16 text-right ${dl.color}`}>{dl.text}</span>}
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 pt-3 border-t flex justify-between items-center">
            <span className="text-xs text-gray-500">Showing {filteredProjects.length} of {projects.length} projects</span>
            <Link to="/pm/projects" className="text-xs text-[#0B3954] hover:underline font-medium">View All Projects →</Link>
          </div>
        </div>

        {/* Right Column: Deadlines + Overdue */}
        <div className="flex flex-col gap-6">
          {/* Upcoming Deadlines */}
          <div className="bg-white rounded-xl shadow-lg p-6 flex flex-col">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">⏰ Upcoming Deadlines</h2>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-10 bg-gray-100 animate-pulse rounded" />
                ))}
              </div>
            ) : upcomingDeadlines.length === 0 ? (
              <div className="text-center py-6 text-gray-400 text-sm">No deadlines in next 30 days. 🎉</div>
            ) : (
              <ul className="space-y-3">
                {upcomingDeadlines.map(p => {
                  const dl = daysLabel(p.endDate);
                  return (
                    <li key={p._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border hover:bg-white transition">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-800 truncate">{p.name}</div>
                        <div className="text-[10px] text-gray-500">{formatDate(p.endDate)}</div>
                      </div>
                      <span className={`text-xs ml-2 whitespace-nowrap ${dl.color}`}>{dl.text}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Overdue Alert */}
          {overdueProjects.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-red-700 mb-3">🚨 Overdue Projects ({overdueProjects.length})</h2>
              <ul className="space-y-2">
                {overdueProjects.slice(0, 4).map(p => {
                  const dl = daysLabel(p.endDate);
                  return (
                    <li key={p._id} className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-800 truncate max-w-[160px]">{p.name}</span>
                      <span className={`text-xs whitespace-nowrap ${dl.color}`}>{dl.text}</span>
                    </li>
                  );
                })}
              </ul>
              {overdueProjects.length > 4 && (
                <Link to="/pm/projects" className="text-xs text-red-600 hover:underline mt-2 block">
                  +{overdueProjects.length - 4} more overdue →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { title: 'Manage Projects', desc: 'View & edit assigned projects', to: '/pm/projects', icon: '📂', color: 'border-blue-200 hover:bg-blue-50' },
            { title: 'Assign Supervisors', desc: 'Link supervisors to projects', to: '/pm/assign', icon: '👷', color: 'border-purple-200 hover:bg-purple-50' },
            { title: 'Progress Tracking', desc: 'Update completion %', to: '/pm/progress', icon: '📈', color: 'border-green-200 hover:bg-green-50' },
            { title: 'Reports', desc: 'Download PDF reports', to: '/pm/reports', icon: '📄', color: 'border-amber-200 hover:bg-amber-50' },
            { title: 'Documents', desc: 'Upload project files', to: '/pm/documents', icon: '🗂️', color: 'border-teal-200 hover:bg-teal-50' },
            { title: 'Communication', desc: 'Message team & clients', to: '/pm/communication', icon: '💬', color: 'border-indigo-200 hover:bg-indigo-50' },
          ].map(card => (
            <Link
              key={card.title}
              to={card.to}
              className={`flex flex-col items-center text-center p-4 border-2 rounded-xl transition ${card.color}`}
            >
              <div className="text-3xl mb-2">{card.icon}</div>
              <div className="text-sm font-semibold text-[#0B3954]">{card.title}</div>
              <div className="text-[10px] text-gray-500 mt-1">{card.desc}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
