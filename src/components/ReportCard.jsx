import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Calendar, Eye, Camera } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import SeverityBadge from './SeverityBadge.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';

export default function ReportCard({ report, actions }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = report.zone
    ? [translateOption(report.zone, t), report.floor, report.room].filter(Boolean).join(' · ')
    : [report.building, report.floor, report.room].filter(Boolean).join(' · ');
  return (
    <div className="bg-bg-card border border-border rounded-2xl p-5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-brand-400 font-mono">{report.id}</span>
        <StatusBadge status={report.status} />
        <SeverityBadge severity={report.severity} />
        {report.isSample && (
          <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-400 text-xs">{t('sample')}</span>
        )}
        {report.isAnomaly && (
          <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-xs">{t('anomaly')}</span>
        )}
        {report.isDuplicate && (
          <span className="px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-400 text-xs">{t('possibleDuplicate')}</span>
        )}
      </div>
      <h3 className="font-semibold text-lg">{report.title}</h3>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <span className="flex items-center gap-1">
          <Building2 size={14} /> {location}
        </span>
        <span className="flex items-center gap-1">
          <Calendar size={14} /> {report.date}
        </span>
        {report.images > 0 && (
          <span className="flex items-center gap-1">
            <Camera size={14} /> {report.images}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-sm text-brand-400">{translateOption(report.department, t)}</span>
        <div className="flex gap-2">
          {actions}
          <button
            onClick={() => navigate(`/reports/${report.id}`)}
            className="flex items-center gap-1 text-sm bg-brand-600 hover:bg-brand-500 text-white px-3 py-1.5 rounded-lg transition"
          >
            <Eye size={14} /> {t('viewDetails')}
          </button>
        </div>
      </div>
    </div>
  );
}
