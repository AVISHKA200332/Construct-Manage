import React from 'react';

const Backdrop = ({ onClick }) => (
  <div className="fixed inset-0 bg-black/30 z-40" onClick={onClick} aria-hidden="true" />
);

const Modal = ({ children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div className="w-full max-w-xl bg-white rounded-lg shadow-xl overflow-hidden">
      {children}
    </div>
  </div>
);

function ServiceInsert({ open, onClose, onSubmit, form, setForm, submitting, editingId, errors = {}, users = [] }) {
  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <>
      <Backdrop onClick={onClose} />
      <Modal>
        <div className="px-6 py-4 border-b">
          <h2 className="text-xl font-semibold text-[#0B3954]">
            {editingId ? 'Edit Service' : 'New Service'}
          </h2>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Service Type</label>
              <input
                type="text"
                name="serviceType"
                value={form.serviceType}
                onChange={handleChange}
                required
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B3954]"
                placeholder="Enter service type"
              />
              {errors.serviceType && (
                <p className="mt-1 text-xs text-red-600">{errors.serviceType}</p>
              )}
            </div>
            {!editingId && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Assignee</label>
                <select
                  name="assigneeId"
                  value={form.assigneeId || ''}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B3954]"
                >
                  <option value="">Select a user (optional)</option>
                  {users.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700">Provider</label>
              <input
                type="text"
                name="provider"
                value={form.provider}
                onChange={handleChange}
                required
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B3954]"
                placeholder="Enter provider"
              />
              {errors.provider && (
                <p className="mt-1 text-xs text-red-600">{errors.provider}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B3954]"
              />
              {errors.date && (
                <p className="mt-1 text-xs text-red-600">{errors.date}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Cost</label>
              <input
                type="number"
                step="0.01"
                name="cost"
                value={form.cost}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B3954]"
                placeholder="0.00"
              />
              {errors.cost && (
                <p className="mt-1 text-xs text-red-600">{errors.cost}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-md bg-[#0B3954] text-white font-semibold hover:bg-[#0a2f46] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingId ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default ServiceInsert;
