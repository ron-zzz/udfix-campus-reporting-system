import React, { useState } from 'react';
import { HelpCircle, ChevronDown, Mail, Phone, MapPin } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Help() {
  const [open, setOpen] = useState(null);
  const { t } = useLanguage();

  const FAQS = [
    { q: t('howDoISubmit'), a: t('submitReportAnswer') },
    { q: t('canIEdit'), a: t('editReportAnswer') },
    { q: t('howSeverity'), a: t('severityAnswer') },
    { q: t('whoSeesAnonymous'), a: t('anonymousAnswer') },
    { q: t('emergencyHelp'), a: t('emergencyAnswer') },
  ];

  return (
    <div>
      <PageHeader title={t('helpAndSupport')} subtitle={t('helpSubtitle')} />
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
          <h3 className="font-semibold">{t('contactSupport')}</h3>
          <div className="flex items-center gap-2 text-sm text-muted"><Mail size={14}/> support@udfix.edu.ph</div>
          <div className="flex items-center gap-2 text-sm text-muted"><Phone size={14}/> (046) 000-0000</div>
          <div className="flex items-center gap-2 text-sm text-muted"><MapPin size={14}/> {t('facilitiesOfficeLocation')}</div>
        </div>
      </div>
    </div>
  );
}
