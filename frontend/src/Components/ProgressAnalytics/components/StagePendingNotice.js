import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';

export default function StagePendingNotice({ title, description, stageLabel }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
          <Wrench className="h-5 w-5" />
        </div>
        <div>
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {stageLabel}
          </span>
          <h1 className="mt-2 text-xl font-bold text-[#0B3954]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
          <div className="mt-4">
            <Link
              to="/progress-analytics/daily-reports"
              className="inline-flex items-center rounded-lg bg-[#0B3954] px-4 py-2 text-sm font-semibold text-white hover:bg-[#092d42]"
            >
              Open Daily Progress Reports
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
