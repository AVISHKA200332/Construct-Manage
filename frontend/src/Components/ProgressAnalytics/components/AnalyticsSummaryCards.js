import React from 'react';
import {
  FileText,
  TrendingUp,
  CheckCircle2,
  Clock3,
  AlertOctagon,
} from 'lucide-react';

export default function AnalyticsSummaryCards({ summary = {}, loading = false }) {
  const cards = [
    {
      label: 'Total Progress Reports',
      value: summary.totalProgressReports ?? 0,
      icon: FileText,
      accent: 'bg-[#0B3954] text-white',
      sub: `${summary.totalProjects ?? 0} tracked project(s)`,
    },
    {
      label: 'Average Project Progress',
      value: `${summary.averageProjectProgress ?? 0}%`,
      icon: TrendingUp,
      accent: 'bg-orange-500 text-white',
      sub: 'Weighted task completion',
    },
    {
      label: 'Completed Tasks',
      value: summary.completedTasks ?? 0,
      icon: CheckCircle2,
      accent: 'bg-emerald-600 text-white',
      sub: 'Signed-off deliverables',
    },
    {
      label: 'Pending Tasks',
      value: summary.pendingTasks ?? 0,
      icon: Clock3,
      accent: 'bg-amber-500 text-white',
      sub: 'In progress or assigned',
    },
    {
      label: 'Delayed Projects',
      value: summary.delayedProjects ?? 0,
      icon: AlertOctagon,
      accent: 'bg-red-600 text-white',
      sub: 'Behind baseline schedule',
    },
  ];

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {card.label}
              </span>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-slate-900">
              {loading ? '...' : card.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">{card.sub}</div>
          </div>
        );
      })}
    </div>
  );
}
