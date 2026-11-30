import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function ToastNotice({ notice, onClose }) {
  if (!notice) return null;
  const isError = notice.type === 'error';

  return (
    <div
      className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        )}
        <span className="font-medium">{notice.message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 opacity-70 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
