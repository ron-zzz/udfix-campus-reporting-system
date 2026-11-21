import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { normalizeSeverity, normalizeStatus } from '../lib/mockData';

const ReportsContext = createContext(null);
const REPORT_SELECT = `
  *,
  report_comments(id, author_id, author_name, content, created_at),
  report_events(id, from_status, to_status, created_at),
  report_images(id, storage_path, file_name)
`;

function mapDate(value) {
  return value ? value.slice(0, 10) : '';
}

function getErrorMessage(error, fallback) {
  if (typeof error === 'string' && error.trim()) return error;
  if (error && typeof error.message === 'string' && error.message.trim()) return error.message;
  if (error && typeof error.details === 'string' && error.details.trim()) return error.details;
  if (error && typeof error.hint === 'string' && error.hint.trim()) return error.hint;
  return fallback;
}

async function mapReport(row) {
  // One unreadable image must not stop the whole report list from loading, so failures are skipped.
  const imageResults = (await Promise.all((row.report_images || []).map(async (image) => {
    try {
      const { data, error } = await supabase.storage
        .from('report-evidence')
        .createSignedUrl(image.storage_path, 3600);
      if (error) throw error;
      return { id: image.id, name: image.file_name, url: data.signedUrl, storagePath: image.storage_path };
    } catch (error) {
      console.error(`Could not load evidence image ${image.storage_path}:`, error);
      return null;
    }
  }))).filter(Boolean);

  return {
    id: row.public_id,
    databaseId: row.id,
    ownerId: row.owner_id,
    title: row.title,
    description: row.description,
    category: row.category,
    building: row.building,
    zone: row.zone || '',
    floor: row.floor || '',
    room: row.room || '',
    locationDetails: row.location_details || '',
    severity: normalizeSeverity(row.severity),
    status: normalizeStatus(row.status),
    anonymous: row.anonymous,
    language: row.language,
    reporter: row.anonymous ? 'Anonymous' : (row.reporter_name || 'Student'),
    date: mapDate(row.created_at),
    aiConfidence: row.ai_confidence,
    isDuplicate: row.is_duplicate,
    needsReview: row.needs_review,
    aiAssessment: row.ai_assessment || null,
    duplicateOf: row.duplicate_of,
    images: imageResults.length,
    imageFiles: imageResults,
    comments: (row.report_comments || [])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((comment) => ({
        id: comment.id,
        authorId: comment.author_id,
        author: comment.author_name,
        text: comment.content,
        date: mapDate(comment.created_at),
      })),
    timeline: (row.report_events || [])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((event) => ({ status: normalizeStatus(event.to_status), date: mapDate(event.created_at) })),
  };
}

function mapNotification(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    type: row.type,
    author: row.author_name,
    reportId: row.report?.public_id || null,
    read: Boolean(row.read_at),
    date: mapDate(row.created_at),
  };
}

export function ReportsProvider({ children }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !user?.id) {
      setReports([]);
      setNotifications([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [reportsResult, notificationsResult] = await Promise.all([
        supabase.from('reports').select(REPORT_SELECT).order('created_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('id, title, body, type, author_name, read_at, created_at, report:reports(public_id)')
          .order('created_at', { ascending: false }),
      ]);

      if (reportsResult.error) throw reportsResult.error;
      if (notificationsResult.error) throw notificationsResult.error;

      const mappedReports = await Promise.all((reportsResult.data || []).map(mapReport));
      setReports(mappedReports);
      setNotifications((notificationsResult.data || []).map(mapNotification));
      return mappedReports;
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    refresh().catch((error) => {
      console.error('Unable to load Supabase report data:', error);
      if (active) {
        setIsLoading(false);
        addToast(`Could not load reports from Supabase: ${error.message}`, 'error');
      }
    });
    return () => { active = false; };
  }, [refresh, addToast]);

  const addReport = async (report, imageFiles = []) => {
    if (!user?.id) throw new Error('You must be signed in to submit a report.');

    const payload = {
      owner_id: user.id,
      title: report.title,
      description: report.description,
      category: report.category,
      building: report.building,
      zone: report.zone || null,
      floor: report.floor || null,
      room: report.room || null,
      location_details: report.locationDetails || null,
      severity: normalizeSeverity(report.severity),
      anonymous: Boolean(report.anonymous),
      language: report.language || 'en',
      reporter_name: report.anonymous ? null : user.name,
      ai_confidence: report.aiConfidence ?? null,
      is_duplicate: Boolean(report.isDuplicate),
      needs_review: Boolean(report.needsReview),
      duplicate_of: report.duplicateOf || null,
      ai_assessment: report.aiAssessment || null,
    };

    const { data: created, error } = await supabase
      .from('reports')
      .insert(payload)
      .select('id, public_id')
      .single();
    if (error) throw error;

    const imageUploadErrors = [];
    for (const file of imageFiles) {
      const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const extension = mimeType === 'image/png' ? 'png' : 'jpg';
      const path = `${created.id}/${crypto.randomUUID()}.${extension}`;
      try {
        const { error: uploadError } = await supabase.storage
          .from('report-evidence')
          .upload(path, file, { contentType: mimeType, upsert: false });
        if (uploadError) throw uploadError;

        const { error: metadataError } = await supabase.from('report_images').insert({
          report_id: created.id,
          uploaded_by: user.id,
          storage_path: path,
          file_name: file.name,
          mime_type: mimeType,
          size_bytes: file.size,
        });

        if (metadataError) {
          const { error: cleanupError } = await supabase.storage.from('report-evidence').remove([path]);
          if (cleanupError) console.error('Unable to remove evidence without database metadata:', cleanupError);
          throw metadataError;
        }
      } catch (error) {
        imageUploadErrors.push(error.message || 'Evidence upload failed.');
      }
    }

    const latestReports = await refresh();
    return {
      report: latestReports.find((item) => item.id === created.public_id),
      imageUploadErrors,
    };
  };

  const checkDuplicate = async ({ title, description, building, zone, floor, room }) => {
    if (!user?.id) throw new Error('You must be signed in to check for duplicate reports.');
    if (!supabase) throw new Error('Supabase is not configured.');

    const { data, error } = await supabase.rpc('check_report_duplicate', {
      p_title: title,
      p_description: description,
      p_building: building,
      p_zone: zone || '',
      p_floor: floor || '',
      p_room: room || '',
    });
    if (error) throw error;
    return data === true;
  };

  const deleteOpenReport = async (report) => {
    if (user?.role !== 'student' || report.ownerId !== user.id || report.status === 'Resolved') {
      return { ok: false, error: 'Only your own open reports can be deleted.' };
    }
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }

    try {
      const { data: evidencePaths, error } = await supabase.rpc('delete_own_open_report', {
        p_public_id: report.id,
      });
      if (error) throw error;
      if (!Array.isArray(evidencePaths)) {
        return {
          ok: false,
          error: 'Supabase did not delete this report. Confirm the student-delete migration succeeded, and check that this account owns an open report.',
        };
      }

      let evidenceCleanupFailed = false;
      if (evidencePaths.length) {
        const { error: storageError } = await supabase.storage
          .from('report-evidence')
          .remove(evidencePaths);
        if (storageError) {
          evidenceCleanupFailed = true;
          const message = getErrorMessage(storageError, 'The storage service returned no error details.');
          console.error('Report deleted, but evidence cleanup failed:', storageError);
          addToast(`Report ${report.id} was deleted, but its evidence could not be fully removed: ${message}`, 'warning');
        }
      }

      try {
        await refresh();
      } catch (refreshError) {
        const message = getErrorMessage(refreshError, 'The report list could not be refreshed.');
        console.error('Report deleted, but refresh failed:', refreshError);
        addToast(`Report ${report.id} was deleted, but the list could not be refreshed: ${message}`, 'warning');
        return { ok: true };
      }

      if (!evidenceCleanupFailed) addToast(`Report ${report.id} was deleted.`, 'success');
      return { ok: true };
    } catch (error) {
      const message = getErrorMessage(error, 'No error details were returned. Check the browser console and confirm the student-delete migration succeeded in Supabase.');
      console.error(`Could not delete report ${report.id}:`, error);
      return { ok: false, error: message };
    }
  };

  const updateReport = async (id, updates) => {
    const allowed = {};
    if (updates.status) allowed.status = normalizeStatus(updates.status);
    if (updates.severity) allowed.severity = normalizeSeverity(updates.severity);
    try {
      const { error } = await supabase
        .from('reports')
        .update(allowed)
        .eq('public_id', id)
        .select('public_id')
        .single();
      if (error) throw error;
    } catch (error) {
      addToast(`Could not update report ${id}: ${error.message}`, 'error');
      return false;
    }

    try {
      await refresh();
      return true;
    } catch (refreshError) {
      addToast(`Report was updated, but the list could not be refreshed: ${refreshError.message}`, 'error');
      return false;
    }
  };

  const addComment = async (id, _author, text) => {
    const report = reports.find((item) => item.id === id);
    if (!report || !user?.id) {
      addToast('Could not find the report or signed-in account for this comment.', 'error');
      return false;
    }
    try {
      const { error } = await supabase.from('report_comments').insert({
        report_id: report.databaseId,
        author_id: user.id,
        content: text,
      });
      if (error) throw error;
    } catch (error) {
      addToast(`Could not add comment: ${error.message}`, 'error');
      return false;
    }
    try {
      await refresh();
      return true;
    } catch (refreshError) {
      addToast(`Comment was saved, but the report could not be refreshed: ${refreshError.message}`, 'error');
      return false;
    }
  };

  const markNotificationRead = async (id) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    } catch (error) {
      addToast(`Could not update notification: ${error.message}`, 'error');
      return;
    }
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item));
  };

  const markAllNotificationsRead = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .is('read_at', null);
      if (error) throw error;
    } catch (error) {
      addToast(`Could not update notifications: ${error.message}`, 'error');
      return;
    }
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
  };

  return (
    <ReportsContext.Provider
      value={{
        reports,
        notifications,
        isLoading,
        refresh,
        addReport,
        checkDuplicate,
        deleteOpenReport,
        updateReport,
        addComment,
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
