import React, { useState } from 'react';
import { ClipboardList, Wrench, CheckCircle2, Timer, Camera, Eye } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import Modal from '../components/Modal.jsx';
import { EvidenceSwatch } from '../components/FileUploader.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useNavigate } from 'react-router-dom';
import { STATUSES, evidenceColor } from '../lib/mockData';

export default function FacilitiesDashboard() {
  const { reports, updateReport, addComment } = useReports();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [modal, setModal] = useState(null); // { type: 'evidence'|'update', report }
  const [note, setNote] = useState('');
  const [newStatus, setNewStatus] = useState('');

  const assigned = reports.filter((r) => ['Assigned', 'In Progress', 'Waiting for Information'].includes(r.status) || r.status === 'Resolved' || r.status === 'Closed');
  const assignedToMe = assigned.length ? assigned : reports;
  const inProgress = assignedToMe.filter((r) => r.status === 'In Progress').length;
  const completed = assignedToMe.filter((r) => ['Resolved', 'Closed'].includes(r.status)).length;

  const openUpdate = (report) => {
    setNewStatus(report.status);
    setNote('');
    setModal({ type: 'update', report });
  };

  const submitUpdate = () => {
    updateReport(modal.report.id, { status: newStatus });
    if (note.trim()) addComment(modal.report.id, 'Facilities Staff', note.trim());
    addToast(`${modal.report.id} updated to "${newStatus}".`, 'success');
    setModal(null);
  };

  const markCompleted = (report) => {
    updateReport(report.id, { status: 'Resolved' });
    addToast(`${report.id} marked as completed.`, 'success');
  };

  return (
    <div>
      <PageHeader title="Facilities Staff Dashboard" subtitle="Manage your assigned repair tasks." />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <DashboardCard label="Assigned to me" value={assignedToMe.length} icon={<ClipboardList size={18} />} />
        <DashboardCard label="In Progress" value={inProgress} icon={<Wrench size={18} />} iconBg="bg-amber-500/15" iconColor="text-amber-400" trend={null} />
        <DashboardCard label="Completed" value={completed} icon={<CheckCircle2 size={18} />} />
        <DashboardCard label="Avg. Repair Time" value="2.1d" icon={<Timer size={18} />} iconBg="bg-amber-500/15" iconColor="text-amber-400" />
      </div>

      <h2 className="font-semibold text-lg mb-3">Assigned Reports</h2>
      <div className="space-y-4">
        {assignedToMe.map((r) => (
          <div key={r.id} className="bg-bg-card border border-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <span className="text-brand-400 font-mono text-xs">{r.id}</span>
                <StatusBadge status={r.status} />
                <SeverityBadge severity={r.severity} />
              </div>
              <div className="font-semibold">{r.title}</div>
              <div className="text-muted text-sm">{r.building} · {r.room} · <span className="text-brand-400">{r.department}</span></div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => navigate(`/reports/${r.id}`)} className="border border-border hover:bg-bg-soft text-sm px-3 py-1.5 rounded-lg flex items-center gap-1">
                <Eye size={14} /> View
              </button>
              <button onClick={() => setModal({ type: 'evidence', report: r })} className="border border-border hover:bg-bg-soft text-sm px-3 py-1.5 rounded-lg flex items-center gap-1">
                <Camera size={14} /> Evidence
              </button>
              <button onClick={() => openUpdate(r)} className="bg-brand-600 hover:bg-brand-500 text-white text-sm px-3 py-1.5 rounded-lg">
                Update Task
              </button>
              {r.status !== 'Resolved' && r.status !== 'Closed' && (
                <button onClick={() => markCompleted(r)} className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm px-3 py-1.5 rounded-lg flex items-center gap-1">
                  <CheckCircle2 size={14} /> Complete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={modal?.type === 'evidence'} onClose={() => setModal(null)} title={`Evidence — ${modal?.report?.id || ''}`}>
        <div className="grid grid-cols-3 gap-3">
          {Array.from({ length: modal?.report?.images || 0 }).map((_, i) => (
            <EvidenceSwatch key={i} color={evidenceColor(i + (modal?.report?.id.length || 0))} className="h-24" />
          ))}
          {(!modal?.report?.images) && <p className="text-muted text-sm col-span-3">No evidence images attached.</p>}
        </div>
      </Modal>

      <Modal
        open={modal?.type === 'update'}
        onClose={() => setModal(null)}
        title={`Update ${modal?.report?.id || ''}`}
        footer={
          <>
            <button onClick={() => setModal(null)} className="border border-border hover:bg-bg-soft px-4 py-2 rounded-xl text-sm">Cancel</button>
            <button onClick={submitUpdate} className="bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-xl text-sm">Save Update</button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Task Status</label>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Repair Notes</label>
            <textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe the repair work done..." className="w-full mt-1 bg-bg-soft border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
