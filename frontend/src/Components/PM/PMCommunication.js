import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import MessageInsert from '../MessaageInsert/MessageInsert';

const API_BASE = process.env.REACT_APP_API_URL || 'https://ad-construction-1.onrender.com';

export default function PMCommunication({ title = 'Project Communication', subtitle = 'Message Admin, Site Supervisors, Laborers, and Clients.' }) {
  const [messageTab, setMessageTab] = useState('inbox');
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [preview, setPreview] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ subject: '', message: '', recipientId: '' });
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  const fetchInbox = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/messages/inbox`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setInbox(res.data?.messages || []);
    } catch (_) {
      setInbox([]);
    }
  }, [token]);

  const fetchSent = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/messages/sent`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setSent(res.data?.messages || []);
    } catch (_) {
      setSent([]);
    }
  }, [token]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.all([fetchInbox(), fetchSent()]);
      try {
        const r = await axios.get(`${API_BASE}/users/directory`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        setUsers(r.data?.users || []);
      } catch (_) {}
      setLoading(false);
    };
    loadAll();
  }, [fetchInbox, fetchSent, token]);

  useEffect(() => {
    const onMessageRead = () => {
      fetchInbox();
      fetchSent();
    };
    window.addEventListener('messageRead', onMessageRead);
    return () => window.removeEventListener('messageRead', onMessageRead);
  }, [fetchInbox, fetchSent]);

  const rawList = messageTab === 'inbox' ? inbox : sent;
  const list = rawList.filter((m) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (m.subject || '').toLowerCase().includes(q) ||
      (m.message || '').toLowerCase().includes(q) ||
      (m.sender || '').toLowerCase().includes(q) ||
      (m.recipientName || '').toLowerCase().includes(q)
    );
  });

  const openMessage = async (m) => {
    try {
      const res = await axios.get(`${API_BASE}/messages/${m._id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const msg = res.data?.message || res.data;
      setPreview(msg);
      await Promise.all([fetchInbox(), fetchSent()]);
      try {
        window.dispatchEvent(new CustomEvent('messageRead', { detail: { messageId: msg._id } }));
      } catch (_) {}
    } catch (_) {
      setPreview(m);
    }
  };

  const submitMessage = async (e) => {
    e?.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      if (editingId) {
        await axios.put(
          `${API_BASE}/messages/${editingId}`,
          { subject: form.subject, message: form.message, recipientId: form.recipientId },
          { headers }
        );
      } else {
        await axios.post(
          `${API_BASE}/messages`,
          { subject: form.subject, message: form.message, recipientId: form.recipientId },
          { headers }
        );
      }
      setComposeOpen(false);
      setEditingId(null);
      setForm({ subject: '', message: '', recipientId: '' });
      await Promise.all([fetchInbox(), fetchSent()]);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await axios.delete(`${API_BASE}/messages/${id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (preview?._id === id) setPreview(null);
      await Promise.all([fetchInbox(), fetchSent()]);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete message');
    }
  };

  const unreadCount = inbox.filter((m) => m.isRead === false || m.status === 'Unread').length;
  const userRole = typeof window !== 'undefined' ? localStorage.getItem('ad_role') : '';
  const isPM = userRole === 'Project Manager' || userRole === 'Admin';

  const openMaterialRequest = () => {
    const firstPM = users.find((u) => u.role === 'Project Manager');
    setEditingId(null);
    setForm({
      subject: 'Material Request: ',
      message: 'Project:\nMaterials Needed:\nQuantity:\nUrgency / Required Date:\nNotes:',
      recipientId: firstPM?._id || '',
    });
    setComposeOpen(true);
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
          <p className="text-gray-500 mt-1">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPM ? (
            <Link
              to="/pm/inventory"
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg shadow transition"
            >
              📦 Manage Inventory
            </Link>
          ) : (
            <button
              type="button"
              onClick={openMaterialRequest}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg shadow transition"
            >
              📦 Request Materials
            </button>
          )}
          <button
            onClick={() => {
              setEditingId(null);
              setForm({ subject: '', message: '', recipientId: '' });
              setComposeOpen(true);
            }}
            className="px-5 py-2.5 bg-[#0B3954] hover:bg-[#092c40] text-white text-sm font-semibold rounded-lg shadow transition"
          >
            ✉️ New Message
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-500 font-bold text-xl ml-2">×</button>
        </div>
      )}

      {/* Tabs + Search */}
      <div className="bg-white rounded-xl shadow-sm border p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => { setMessageTab('inbox'); setPreview(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              messageTab === 'inbox' ? 'bg-[#0B3954] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Inbox ({inbox.length}) {unreadCount > 0 && <span className="ml-1 px-1.5 py-0.5 text-xs bg-[#F5CB5C] text-[#0B3954] rounded-full">{unreadCount}</span>}
          </button>
          <button
            onClick={() => { setMessageTab('sent'); setPreview(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              messageTab === 'sent' ? 'bg-[#0B3954] text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Sent ({sent.length})
          </button>
        </div>
        <input
          type="text"
          placeholder="🔍 Search messages..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 sm:w-72"
        />
      </div>

      {/* Messages Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden lg:col-span-1">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="p-10 text-center text-gray-400 text-sm">
              No messages in {messageTab}.
            </div>
          ) : (
            <div className="divide-y max-h-[65vh] overflow-y-auto">
              {list.map((m) => {
                const isUnread = messageTab === 'inbox' && (m.isRead === false || m.status === 'Unread');
                const isSelected = preview?._id === m._id;
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => openMessage(m)}
                    className={`w-full text-left p-4 hover:bg-gray-50 transition ${
                      isSelected ? 'bg-blue-50 border-l-4 border-[#0B3954]' : isUnread ? 'bg-yellow-50/60' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm truncate ${isUnread ? 'font-bold text-[#0B3954]' : 'font-medium text-gray-800'}`}>
                        {m.subject || '(No subject)'}
                      </span>
                      <span className="text-[10px] text-gray-400 shrink-0">
                        {m.date ? new Date(m.date).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1 truncate">
                      {messageTab === 'inbox' ? `From: ${m.sender || 'Unknown'}` : `To: ${m.recipientName || m.recipientEmail || 'Recipient'}`}
                    </div>
                    {m.message && <div className="text-xs text-gray-400 mt-1 truncate">{m.message}</div>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="bg-white rounded-xl shadow-sm border p-6 lg:col-span-2 flex flex-col justify-between min-h-[320px]">
          {preview ? (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0B3954]">{preview.subject}</h2>
                  <div className="text-xs text-gray-500 mt-1">
                    From <span className="font-semibold text-gray-700">{preview.sender || 'Unknown'}</span>
                    {preview.recipientName && <> → To <span className="font-semibold text-gray-700">{preview.recipientName}</span></>}
                    {' · '}
                    {preview.date ? new Date(preview.date).toLocaleString() : ''}
                  </div>
                </div>
                <div className="flex gap-2">
                  {messageTab === 'inbox' && preview.senderId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setForm({
                          subject: preview.subject?.startsWith('Re:') ? preview.subject : `Re: ${preview.subject || ''}`,
                          message: '',
                          recipientId: preview.senderId,
                        });
                        setComposeOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs bg-[#0B3954] text-white rounded-lg hover:bg-[#092c40] font-medium"
                    >
                      ↩ Reply
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteMessage(preview._id)}
                    className="px-3 py-1.5 text-xs border border-red-200 text-red-600 rounded-lg hover:bg-red-50 font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                {preview.message}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-16">
              <div className="text-4xl mb-2">💬</div>
              <div className="text-sm">Select a message to read or click <strong>New Message</strong> to start a conversation.</div>
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      <MessageInsert
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        form={form}
        setForm={setForm}
        onSubmit={submitMessage}
        submitting={submitting}
        editingId={editingId}
        users={users}
      />
    </div>
  );
}
