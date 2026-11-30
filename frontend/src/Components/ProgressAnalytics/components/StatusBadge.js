import React from 'react';

const STYLES = {
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Progress': 'bg-orange-50 text-orange-700 border-orange-200',
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  Assigned: 'bg-slate-100 text-slate-700 border-slate-200',
  Delayed: 'bg-red-50 text-red-700 border-red-200',
  'On Hold': 'bg-amber-50 text-amber-700 border-amber-200',
  Sample: 'bg-amber-50 text-amber-700 border-amber-200',
  Live: 'bg-sky-50 text-sky-700 border-sky-200',
};

export default function StatusBadge({ status = 'Pending', className = '' }) {
  const style = STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {status}
    </span>
  );
}
