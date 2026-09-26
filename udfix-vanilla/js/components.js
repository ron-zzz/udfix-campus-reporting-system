// Small reusable HTML-building helpers — the plain-JS equivalent of the old
// React components (SeverityBadge.jsx, StatusBadge.jsx, ReportCard.jsx, etc).

import { SEVERITY_COLOR, STATUS_COLOR, evidenceColor } from './data.js';

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function severityBadge(severity) {
  const cls = SEVERITY_COLOR[severity] || SEVERITY_COLOR.Minor;
  return `<span class="badge ${cls}">${esc(severity)}</span>`;
}

export function statusBadge(status) {
  const cls = STATUS_COLOR[status] || 'st-closed';
  return `<span class="badge ${cls}">${esc(status)}</span>`;
}

export function pageHeader({ title, subtitle, actionHtml = '' }) {
  return `
    <div class="page-header">
      <div>
        <h1>${esc(title)}</h1>
        ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
      </div>
      ${actionHtml}
    </div>`;
}

export function dashboardCard({ label, value, iconSvg, iconClass = '', trend = '' }) {
  return `
    <div class="card stat-card">
      <div class="stat-top">
        <span class="muted" style="font-size:.9rem">${esc(label)}</span>
        <div class="stat-icon ${iconClass}">${iconSvg}</div>
      </div>
      <div class="stat-value">${esc(value)}</div>
      ${trend ? `<div class="stat-trend">▲ ${esc(trend)}</div>` : ''}
    </div>`;
}

export function reportCard(r, { showActions = true } = {}) {
  const tags = [
    `<span class="mono brand-text">${esc(r.id)}</span>`,
    statusBadge(r.status),
    severityBadge(r.severity),
    r.isSample ? `<span class="badge badge-sample">Sample</span>` : '',
    r.isAnomaly ? `<span class="badge badge-anomaly">Anomaly</span>` : '',
    r.isDuplicate ? `<span class="badge badge-dup">Possible Duplicate</span>` : '',
  ].filter(Boolean).join('');

  return `
    <div class="card report-card">
      <div class="report-tags">${tags}</div>
      <h3 class="report-title">${esc(r.title)}</h3>
      <div class="report-meta">
        <span>${esc(r.building)} · ${esc(r.room || '')}</span>
        <span>${esc(r.date)}</span>
        ${r.images > 0 ? `<span>${r.images} image${r.images > 1 ? 's' : ''}</span>` : ''}
      </div>
      <div class="report-footer">
        <span class="brand-text" style="font-size:.9rem">${esc(r.department)}</span>
        ${showActions ? `<div class="flex gap-2"><button class="btn btn-primary btn-sm" data-action="view-report" data-id="${esc(r.id)}">View details</button></div>` : ''}
      </div>
    </div>`;
}

export function timeline(steps) {
  return `<div>${(steps || []).map((s, i, arr) => `
    <div class="timeline-row">
      <div class="timeline-dot-col">
        <div class="timeline-dot">•</div>
        ${i < arr.length - 1 ? '<div class="timeline-line"></div>' : ''}
      </div>
      <div class="timeline-body">
        <div class="timeline-status">${esc(s.status)}</div>
        <div class="timeline-date">${esc(s.date)}</div>
      </div>
    </div>`).join('')}</div>`;
}

export function evidenceGrid(count, seedBase) {
  if (!count) return `<p class="muted" style="font-size:.9rem">No evidence images attached.</p>`;
  return `<div class="uploader-previews">${Array.from({ length: count }).map((_, i) =>
    `<div class="evidence-swatch" style="background:${evidenceColor(i + seedBase)}">Image</div>`
  ).join('')}</div>`;
}

export function modal({ id, title, bodyHtml, footerHtml = '' }) {
  return `
    <div class="modal-overlay" data-modal-overlay="${id}">
      <div class="modal-box" data-modal-box>
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button class="icon-btn" data-action="close-modal">Close</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-foot">${footerHtml}</div>` : ''}
      </div>
    </div>`;
}

export function pagination(page, totalPages) {
  if (totalPages <= 1) return '';
  let pages = '';
  for (let p = 1; p <= totalPages; p++) {
    pages += `<button class="btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline'}" data-action="goto-page" data-page="${p}" style="width:2rem;height:2rem;padding:0;">${p}</button>`;
  }
  return `
    <div class="flex items-center justify-center gap-2 mt-4">
      <button class="btn btn-outline btn-sm" data-action="goto-page" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹</button>
      ${pages}
      <button class="btn btn-outline btn-sm" data-action="goto-page" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>›</button>
    </div>`;
}

export function selectField(label, value, options, { name, includeAll = true } = {}) {
  return `
    <div>
      ${label ? `<div class="muted" style="font-size:.75rem;margin-bottom:.25rem">${esc(label)}</div>` : ''}
      <select class="input" data-field="${name}">
        ${includeAll ? `<option value="All" ${value === 'All' ? 'selected' : ''}>All</option>` : ''}
        ${options.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}
      </select>
    </div>`;
}
