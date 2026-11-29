import React, { useEffect, useMemo, useRef, useState } from 'react';
import { projectService } from '../../services/projectService';
import { formatDate, getStatusColor, filterProjectsForCurrentUser } from '../../utils/validation';

const API_BASE = process.env.REACT_APP_API_URL || 'https://ad-construction-1.onrender.com';

export default function PMDocuments() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const loadProjects = async (keepSelection = true) => {
    setLoading(true);
    setError(null);
    try {
      const data = await projectService.getAllProjects('limit=100');
      const list = filterProjectsForCurrentUser(Array.isArray(data?.projects) ? data.projects : []);
      setProjects(list);
      if (list.length > 0 && (!keepSelection || !selectedProjectId)) {
        setSelectedProjectId(list[0]._id);
      }
    } catch (e) {
      setError('Failed to load projects. Please try again.');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const documents = useMemo(() => {
    const docs = Array.isArray(selectedProject?.documents) ? selectedProject.documents : [];
    const sorted = [...docs].sort((a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0));
    if (!search) return sorted;
    const q = search.toLowerCase();
    return sorted.filter((d) => (d.filename || '').toLowerCase().includes(q));
  }, [selectedProject, search]);

  const totalDocumentsCount = useMemo(
    () => projects.reduce((sum, p) => sum + (Array.isArray(p.documents) ? p.documents.length : 0), 0),
    [projects]
  );

  const notifySuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3500);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedProjectId) {
      setError('Please select a project first.');
      return;
    }
    if (!selectedFile) {
      setError('Please choose a file to upload.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      await projectService.uploadDocument(selectedProjectId, selectedFile);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadProjects(true);
      notifySuccess(`"${selectedFile.name}" uploaded successfully.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId, filename) => {
    if (!window.confirm(`Delete "${filename}"?`)) return;
    setDeletingId(docId);
    setError(null);
    try {
      await projectService.deleteDocument(selectedProjectId, docId);
      await loadProjects(true);
      notifySuccess(`"${filename}" deleted.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete document.');
    } finally {
      setDeletingId('');
    }
  };

  const fileIcon = (name = '') => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (['pdf'].includes(ext)) return '📕';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return '🖼️';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return '📊';
    if (['doc', 'docx'].includes(ext)) return '📝';
    if (['dwg', 'dxf'].includes(ext)) return '📐';
    return '📄';
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Project Documents</h1>
          <p className="text-gray-500 mt-1">
            Upload blueprints, contracts, permits, and site reports per project.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-white px-4 py-2 rounded-lg border text-sm text-gray-600">
            Total Files: <strong className="text-[#0B3954]">{totalDocumentsCount}</strong>
          </div>
          <button
            onClick={() => loadProjects(true)}
            disabled={loading}
            className="px-4 py-2 bg-[#0B3954] text-white text-sm font-semibold rounded-lg hover:bg-[#092c40] disabled:opacity-60 transition"
          >
            ↻ Refresh
          </button>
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

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 bg-white rounded-xl border animate-pulse" />
          <div className="h-72 bg-white rounded-xl border animate-pulse lg:col-span-2" />
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-xl border p-12 text-center text-gray-400">
          <div className="text-5xl mb-3">🗂️</div>
          <div className="text-sm">No projects available. Create a project first to upload documents.</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Project Selector */}
          <div className="bg-white rounded-xl shadow-sm border p-4 flex flex-col max-h-[75vh]">
            <h2 className="text-base font-semibold text-gray-800 mb-3">Select Project ({projects.length})</h2>
            <div className="space-y-2 overflow-y-auto pr-1">
              {projects.map((p) => {
                const count = Array.isArray(p.documents) ? p.documents.length : 0;
                const active = p._id === selectedProjectId;
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSelectedProjectId(p._id)}
                    className={`w-full text-left p-3 rounded-lg border transition ${
                      active
                        ? 'bg-[#0B3954] text-white border-[#0B3954]'
                        : 'bg-gray-50 hover:bg-white text-gray-800 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm truncate">{p.name}</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          active ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {count} file{count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className={`text-xs mt-1 ${active ? 'text-white/75' : 'text-gray-500'}`}>
                      {p.projectId} · {p.status}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Upload + Documents List */}
          <div className="lg:col-span-2 space-y-6">
            {/* Upload Box */}
            {selectedProject && (
              <div className="bg-white rounded-xl shadow-sm border p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-lg font-bold text-gray-800">{selectedProject.name}</h2>
                    <div className="text-xs text-gray-500">
                      ID: {selectedProject.projectId} · Client: {selectedProject.client}
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedProject.status)}`}>
                    {selectedProject.status}
                  </span>
                </div>

                <form onSubmit={handleUpload} className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="flex-1 text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#0B3954] file:text-white hover:file:bg-[#092c40] cursor-pointer"
                  />
                  <button
                    type="submit"
                    disabled={uploading || !selectedFile}
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-sm font-semibold rounded-lg transition whitespace-nowrap"
                  >
                    {uploading ? 'Uploading...' : '⬆️ Upload Document'}
                  </button>
                </form>
                <p className="text-[11px] text-gray-400 mt-2">
                  Max file size: 15 MB. Supported: PDF, Images, Word, Excel, CAD drawings, etc.
                </p>
              </div>
            )}

            {/* Documents List */}
            <div className="bg-white rounded-xl shadow-sm border p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-semibold text-gray-800">
                  Uploaded Documents ({documents.length})
                </h3>
                <input
                  type="text"
                  placeholder="🔍 Filter documents..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="px-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>

              {documents.length === 0 ? (
                <div className="py-12 text-center text-gray-400">
                  <div className="text-4xl mb-2">📂</div>
                  <div className="text-sm">No documents uploaded for this project yet.</div>
                </div>
              ) : (
                <div className="divide-y border rounded-xl overflow-hidden">
                  {documents.map((doc) => {
                    const fileUrl = doc.url?.startsWith('http') ? doc.url : `${API_BASE}${doc.url}`;
                    return (
                      <div key={doc._id} className="flex items-center justify-between gap-4 p-4 hover:bg-gray-50 transition">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-2xl">{fileIcon(doc.filename)}</span>
                          <div className="min-w-0">
                            <div className="font-medium text-sm text-gray-800 truncate">{doc.filename}</div>
                            <div className="text-xs text-gray-500">
                              Uploaded {doc.uploadedAt ? formatDate(doc.uploadedAt) : 'recently'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 text-xs bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-medium transition"
                          >
                            View / Download
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteDoc(doc._id, doc.filename)}
                            disabled={deletingId === doc._id}
                            className="px-3 py-1.5 text-xs border border-red-200 text-red-600 hover:bg-red-50 rounded-lg font-medium disabled:opacity-50 transition"
                          >
                            {deletingId === doc._id ? '...' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
