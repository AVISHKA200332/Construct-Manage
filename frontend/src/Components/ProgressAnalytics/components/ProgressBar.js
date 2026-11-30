import React from 'react';

const BAR_COLORS = {
  orange: 'bg-orange-500',
  navy: 'bg-[#0B3954]',
  green: 'bg-emerald-500',
  amber: 'bg-amber-500',
};

export default function ProgressBar({
  value = 0,
  label,
  variant = 'orange',
  showPercent = true,
}) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const fillClass = BAR_COLORS[variant] || BAR_COLORS.orange;

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
          <span>{label || ''}</span>
          {showPercent && <span className="font-semibold text-slate-800">{pct}%</span>}
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
