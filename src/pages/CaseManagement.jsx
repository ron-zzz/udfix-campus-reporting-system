import React, { useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import { TextSearch, Select } from '../components/Filters.jsx';
import Modal from '../components/Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { STATUSES, SEVERITIES, CATEGORIES, STATUS_FILTER_OPTIONS, normalizeSeverity } from '../lib/mockData';

export default function CaseManagement() {
  const { user } = useAuth();
  const { reports, updateReport } = useReports();
  const { addToast } = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [severity, setSeverity] = useState('All');
  const [reviewOnly, setReviewOnly] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({});

  const filtered = useMemo(
    () =>
      reports.filter((r) => {
        const matchesQ = !q || `${r.title} ${r.id}`.toLowerCase().includes(q.toLowerCase());
        return matchesQ &&
          (status === 'All' || r.status === status) &&
          (category === 'All' || r.category === category) &&
          (severity === 'All' || normalizeSeverity(r.severity) === severity) &&
          (!reviewOnly || r.needsReview);
      }),
    [reports, q, status, category, severity, reviewOnly]
  );

  const openEdit = (r) => {
    setDraft({ status: r.status, severity: r.severity });
    setEditing(r);
  };

  const save = async () => {
    const saved = await updateReport(editing.id, draft, user?.name || 'Administrator');
    if (!saved) return;
    addToast(`${editing.id} case updated.`, 'success');
    setEditing(null);
  };

  const resolve = async (r) => {
    const saved = await updateReport(r.id, { status: 'Resolved' }, user?.name || 'Administrator');
    if (saved) addToast(`${r.id} marked as resolved.`, 'success');
  };

  return (
    <div>
      <PageHeader title="Case Management" subtitle="Review, update, and resolve campus concern reports." />

      <div className="bg-bg-card border border-border rounded-2xl p-4 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <div className="text-xs text-muted mb-1">Search</div>
          <TextSearch value={q} onChange={setQ} placeholder="Search by title or ID..." />
        </div>
        <Select label="Status" value={status} onChange={setStatus} options={STATUS_FILTER_OPTIONS} />
        <Select label="Category" value={category} onChange={setCategory} options={CATEGORIES} />
        <Select label="Severity" value={severity} onChange={setSeverity} options={SEVERITIES} />
      </div>

      <button
        onClick={() => setReviewOnly((v) => !v)}
        aria-pressed={reviewOnly}
        className={`mb-4 px-3 py-2 rounded-xl text-sm border ${reviewOnly ? 'bg-amber-500/15 text-amber-400 border-amber-500/40' : 'border-border text-muted hover:bg-bg-soft'}`}
      >
        Needs review only
      </button>

      <div className="bg-bg-card border border-border rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="p-4 font-medium">ID</th>
              <th className="p-4 font-medium">Title</th>
              <th className="p-4 font-medium">Severity</th>
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={`border-b border-border last:border-0 hover:bg-bg-soft/40 ${r.needsReview ? 'bg-amber-500/5' : ''}`}>
                <td className="p-4 font-mono text-brand-400">{r.id}</td>
                <td className="p-4">
                {r.title}
                {r.needsReview && <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-semibold">Needs review</span>}
              </td>
                <td className="p-4"><SeverityBadge severity={r.severity} /></td>
                <td className="p-4"><StatusBadge status={r.status} /></td>
                <td className="p-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openEdit(r)} className="border border-border hover:bg-bg-soft px-3 py-1.5 rounded-lg text-xs">Manage</button>
                    {r.status !== 'Resolved' && (
                      <button onClick={() => resolve(r)} className="bg-brand-600 hover:bg-brand-500 text-white px-3 py-1.5 rounded-lg text-xs">Resolve</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={5} className="text-center text-muted p-8">No matching cases.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Manage ${editing?.id || ''}`}
        footer={
          <>
            <button onClick={() => setEditing(null)} className="border border-border hover:bg-bg-soft px-4 py-2 rounded-xl text-sm">Cancel</button>
            <button onClick={save} className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-sm">Save Changes</button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Status</label>
              <select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Severity</label>
              <select value={draft.severity} onChange={(e) => setDraft({ ...draft, severity: e.target.value })} className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500">
                {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
