import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ReportCard from '../components/ReportCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { TextSearch, Select, SortSelect } from '../components/Filters.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CATEGORIES, STATUS_FILTER_OPTIONS, SEVERITIES, normalizeSeverity } from '../lib/mockData';

const PAGE_SIZE = 6;

export default function ReportTracking() {
  const { reports, deleteOpenReport } = useReports();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [anomalyOnly, setAnomalyOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let list = reports.filter((r) => {
      const matchesQ = !q || `${r.title} ${r.id} ${r.building}`.toLowerCase().includes(q.toLowerCase());
      return (
        matchesQ &&
        (category === 'All' || r.category === category) &&
        (status === 'All' || r.status === status) &&
        (severity === 'All' || normalizeSeverity(r.severity) === severity) &&
        (!anomalyOnly || r.isAnomaly)
      );
    });
    const sevRank = { Mild: 0, Concerning: 1, Severe: 2 };
    if (sort === 'newest') list = [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
    if (sort === 'oldest') list = [...list].sort((a, b) => (a.date > b.date ? 1 : -1));
    if (sort === 'severity') list = [...list].sort((a, b) => sevRank[normalizeSeverity(b.severity)] - sevRank[normalizeSeverity(a.severity)]);
    if (anomalyOnly) list = [...list].sort((a, b) => (b.isAnomaly ? 1 : 0) - (a.isAnomaly ? 1 : 0));
    return list;
  }, [reports, q, category, status, severity, sort, anomalyOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const handleDelete = async (report) => {
    const result = await deleteOpenReport(report);
    if (result.ok && paged.length === 1 && page > 1) setPage(page - 1);
    return result;
  };

  return (
    <div>
      <PageHeader title="Report Tracking" subtitle="Search, filter, and track all your submitted reports." />

      <div className="bg-bg-card border border-border rounded-2xl p-4 sm:p-5 mb-6 space-y-4">
        <TextSearch
          value={q}
          onChange={(v) => { setQ(v); setPage(1); }}
          placeholder="Search by title, ID, or building..."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <Select label="Category" value={category} onChange={(v) => { setCategory(v); setPage(1); }} options={CATEGORIES} />
          <Select label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_FILTER_OPTIONS} />
          <Select label="Severity" value={severity} onChange={(v) => { setSeverity(v); setPage(1); }} options={SEVERITIES} />
          <SortSelect
            value={sort}
            onChange={setSort}
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
              { value: 'severity', label: 'Highest severity' },
            ]}
          />
        </div>
        <div className="flex justify-end border-t border-border pt-3">
          <button
            type="button"
            aria-pressed={anomalyOnly}
            onClick={() => { setAnomalyOnly((v) => !v); setPage(1); }}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium ${
              anomalyOnly
                ? 'border-red-500/40 bg-red-500/10 text-red-400'
                : 'border-border text-muted hover:bg-bg-soft hover:text-ink'
            }`}
          >
            <ShieldAlert size={15} />
            Anomalies only
            <span className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${anomalyOnly ? 'bg-red-500' : 'bg-border'}`}>
              <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${anomalyOnly ? 'translate-x-4' : ''}`} />
            </span>
          </button>
        </div>
      </div>

      <p className="text-muted text-sm mb-3">{filtered.length} reports found</p>

      {paged.length === 0 ? (
        <div className="text-center py-16 text-muted">No reports match your filters.</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {paged.map((r) => (
            <ReportCard
              key={r.id}
              report={r}
              onDelete={user?.role === 'student' && r.ownerId === user.id && r.status !== 'Resolved'
                ? handleDelete
                : undefined}
            />
          ))}
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
