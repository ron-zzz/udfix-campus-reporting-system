import React, { useId, useState } from 'react';
import { HelpCircle, ChevronDown, Mail, MapPin, Siren } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import Collapse from '../components/Collapse.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const SUPPORT_EMAIL = 'udfixdlsud@gmail.com';

export default function Help() {
  const [open, setOpen] = useState(null);
  const { t } = useLanguage();
  const baseId = useId();

  const FAQS = [
    { q: t('howDoISubmit'), a: t('submitReportAnswer') },
    { q: t('canIEdit'), a: t('editReportAnswer') },
    { q: t('howSeverity'), a: t('severityAnswer') },
    { q: t('whoSeesAnonymous'), a: t('anonymousAnswer') },
  ];

  return (
    <div>
      <PageHeader title={t('helpAndSupport')} subtitle={t('helpSubtitle')} />

      {/* Emergency guidance comes first instead of being hidden in the FAQ list. */}
      <section role="note" aria-labelledby={`${baseId}-emergency`} className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 sm:p-5">
        <Siren size={22} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
        <div>
          <h2 id={`${baseId}-emergency`} className="font-semibold text-danger">{t('emergencyTitle')}</h2>
          <p className="mt-1 text-sm text-ink">{t('emergencyAnswer')}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby={`${baseId}-faq`} className="space-y-3 lg:col-span-2">
          <h2 id={`${baseId}-faq`} className="sr-only">{t('frequentlyAskedQuestions')}</h2>
          {FAQS.map((faq, index) => {
            const expanded = open === index;
            const buttonId = `${baseId}-q${index}`;
            const panelId = `${baseId}-a${index}`;
            return (
              <div key={faq.q} className="card overflow-hidden">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : index)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left font-medium transition hover:bg-bg-soft/60"
                  >
                    <span className="flex items-center gap-2"><HelpCircle size={16} className="shrink-0 text-accent" aria-hidden="true" /> {faq.q}</span>
                    <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                </h3>
                <Collapse open={expanded} id={panelId} role="region" aria-labelledby={buttonId} className="px-5 pb-4 text-sm text-muted">
                  {faq.a}
                </Collapse>
              </div>
            );
          })}
        </section>

        <section className="card h-fit space-y-4 p-5" aria-labelledby={`${baseId}-contact`}>
          <h2 id={`${baseId}-contact`} className="font-semibold">{t('contactSupport')}</h2>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="link flex items-center gap-2 text-sm">
            <Mail size={14} aria-hidden="true" /> {SUPPORT_EMAIL}
          </a>
          <p className="flex items-center gap-2 text-sm text-muted">
            <MapPin size={14} aria-hidden="true" /> {t('facilitiesOfficeLocation')}
          </p>
        </section>
      </div>
    </div>
  );
}
