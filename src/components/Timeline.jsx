import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function Timeline({ steps }) {
  return (
    <div className="flex flex-col">
      {steps.map((s, i) => (
        <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={14} />
            </div>
            {i < steps.length - 1 && <div className="w-px flex-1 bg-border my-1" />}
          </div>
          <div className="pb-6">
            <div className="font-medium">{s.status}</div>
            <div className="text-muted text-sm">{s.date}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
