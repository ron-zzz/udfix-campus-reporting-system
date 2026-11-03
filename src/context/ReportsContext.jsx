import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadJSON, saveJSON } from '../lib/storage';
import { SEED_REPORTS, SEED_NOTIFICATIONS, DEMO_REPORTS, normalizeSeverity, normalizeStatus } from '../lib/mockData';

const ReportsContext = createContext(null);

let nextIdCounter = SEED_REPORTS.length + 1;

export function ReportsProvider({ children }) {
  const [reports, setReports] = useState(() => {
    const stored = loadJSON('reports', null);
    const base = Array.isArray(stored) ? stored : [...SEED_REPORTS, ...DEMO_REPORTS];
    const existingIds = new Set(base.map((r) => r.id));
    const merged = [...base, ...DEMO_REPORTS.filter((r) => !existingIds.has(r.id))];
    return merged.map((report) => {
    const timeline = (report.timeline || []).reduce((steps, step) => {
      const normalizedStep = { ...step, status: normalizeStatus(step.status) };
      if (steps[steps.length - 1]?.status !== normalizedStep.status) steps.push(normalizedStep);
      return steps;
    }, []);
    return {
      ...report,
      severity: normalizeSeverity(report.severity),
      status: normalizeStatus(report.status),
      timeline,
    };
  });
});
  const [notifications, setNotifications] = useState(() => loadJSON('notifications', SEED_NOTIFICATIONS));

  useEffect(() => saveJSON('reports', reports), [reports]);
  useEffect(() => saveJSON('notifications', notifications), [notifications]);

  const addReport = (report) => {
    const id = `ICT-2026-${String(nextIdCounter++).padStart(3, '0')}`;
    const newReport = {
      id,
      date: new Date().toISOString().slice(0, 10),
      comments: [],
      timeline: [{ status: 'Submitted', date: new Date().toISOString().slice(0, 10) }],
      images: report.images || 0,
      ...report,
      severity: normalizeSeverity(report.severity),
      status: normalizeStatus(report.status || 'Submitted'),
    };
    setReports((prev) => [newReport, ...prev]);
    addNotification({
      title: 'Report submitted',
      body: `${id} has been submitted for review.`,
      type: 'info',
      author: 'System',
      reportId: id,
    });
    return newReport;
  };

  const updateReport = (id, updates, author = 'Administrator') => {
    let statusChanged = false;
    let newStatus = null;

    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const normalizedUpdates = {
          ...updates,
          ...(updates.severity ? { severity: normalizeSeverity(updates.severity) } : {}),
          ...(updates.status ? { status: normalizeStatus(updates.status) } : {}),
        };
        const updated = { ...r, ...normalizedUpdates };
        if (normalizedUpdates.status && normalizedUpdates.status !== r.status) {
          statusChanged = true;
          newStatus = normalizedUpdates.status;
          updated.timeline = [...(r.timeline || []), { status: normalizedUpdates.status, date: new Date().toISOString().slice(0, 10) }];
        }
        return updated;
      })
    );

    if (statusChanged && newStatus) {
      addNotification({
        title: 'Report status updated',
        body: `Report ${id} is now marked as ${newStatus}.`,
        type: 'info',
        author,
        reportId: id,
      });
    }

    if (updates.severity && normalizeSeverity(updates.severity) === 'Severe') {
      addNotification({
        title: 'Severe report flagged',
        body: `Report ${id} has been escalated as a severe issue.`,
        type: 'critical',
        author,
        reportId: id,
      });
    }
  };

  const addComment = (id, author, text) => {
    setReports((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, comments: [...(r.comments || []), { author, text, date: new Date().toISOString().slice(0, 10) }] }
          : r
      )
    );

    addNotification({
      title: 'New comment added',
      body: `${author} commented on report ${id}.`,
      type: 'success',
    });
  };

  const addNotification = (notif) => {
    setNotifications((prev) => [{ id: 'n' + Date.now(), read: false, date: 'Just now', ...notif, author: notif.author || 'System', reportId: notif.reportId || null }, ...prev]);
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <ReportsContext.Provider
      value={{
        reports,
        notifications,
        addReport,
        updateReport,
        addComment,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </ReportsContext.Provider>
  );
}

export function useReports() {
  return useContext(ReportsContext);
}
