import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Mail, Phone, MapPin } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';

const FAQS = [
  { q: 'How do I submit a report?', a: 'Go to Submit Report from the sidebar, fill in the details across each step, and confirm on the review screen.' },
  { q: 'Can I edit a report after submitting?', a: 'In this demo, reports cannot be edited after submission, but you can add comments with additional information.' },
  { q: 'How is severity determined?', a: 'Severity is estimated by the simulated AI assessment based on keywords in your title and description. Staff can adjust it during case management.' },
  { q: 'Who can see anonymous reports?', a: 'Anonymous reports hide your name from staff and admins reviewing the case, though the system still tracks the report internally.' },
  { q: 'What do I do in an emergency?', a: 'SafeSumbong is for non-emergency facility and safety concerns. For emergencies, contact campus security directly.' },
];

export default function Help() {
  const [open, setOpen] = useState(null);
  return (
    <div>
      <PageHeader title="Help & Support" subtitle="Answers to common questions and ways to reach us." />
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className="bg-bg-card border border-border rounded-2xl overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full flex items-center justify-between px-5 py-4 text-left font-medium">
                <span className="flex items-center gap-2"><HelpCircle size={16} className="text-brand-400"/> {f.q}</span>
                <ChevronDown size={16} className={`text-muted transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <div className="px-5 pb-4 text-muted text-sm">{f.a}</div>}
            </div>
          ))}
        </div>
        <div className="bg-bg-card border border-border rounded-2xl p-5 h-fit space-y-4">
          <h3 className="font-semibold">Contact Support</h3>
          <div className="flex items-center gap-2 text-sm text-muted"><Mail size={14}/> support@safesumbong.dlsud.edu.ph</div>
          <div className="flex items-center gap-2 text-sm text-muted"><Phone size={14}/> (046) 000-0000</div>
          <div className="flex items-center gap-2 text-sm text-muted"><MapPin size={14}/> Physical Plant Office, DLSU-D</div>
        </div>
      </div>
    </div>
  );
}
