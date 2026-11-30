import React from 'react';
import { Info } from 'lucide-react';

export default function SampleDataBanner({ visible = false, label }) {
  if (!visible) return null;
  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div>
        <span className="font-semibold">Demonstration Data Active: </span>
        <span>
          {label ||
            'Showing realistic sample projects/tasks where live teammate modules have not yet supplied records. All entries you create or edit are saved directly to MongoDB.'}
        </span>
      </div>
    </div>
  );
}
