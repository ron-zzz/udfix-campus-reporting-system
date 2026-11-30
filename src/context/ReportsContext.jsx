import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';
import { useLanguage } from './LanguageContext.jsx';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { computeImageHash } from '../lib/imageProcessing';

// A missing hash never blocks an upload or a check; the photo just isn't compared.
async function hashOrNull(file) {
  try {
    return await computeImageHash(file);
  } catch (error) {
    console.warn(`Could not compute a photo hash for ${file?.name || 'a photo'}:`, error);
    return null;
  }
}

const ReportsContext = createContext(null);
const REPORT_SELECT = `
  *,
  report_comments(id, author_id, author_name, content, created_at),
  report_events(id, from_status, to_status, created_at),
  report_images(id, storage_path, file_name, uploaded_by)
`;

// The day in the viewer's time zone (YYYY-MM-DD). Slicing the UTC timestamp put reports filed
// before 8 AM Manila time on the previous day.
function mapDate(value) {
  return value ? new Date(value).toLocaleDateString('en-CA') : '';
}

async function mapReport(row) {
  // One unreadable image must not stop the whole report list from loading, so failures are skipped.
  const imageResults = (await Promise.all((row.report_images || []).map(async (image) => {
    try {
      const { data, error } = await supabase.storage
        .from('report-evidence')
        .createSignedUrl(image.storage_path, 3600);
      if (error) throw error;
      return { id: image.id, name: image.file_name, url: data.signedUrl, storagePath: image.storage_path, uploadedBy: image.uploaded_by };
    } catch (error) {
      console.error(`Could not load evidence image ${image.storage_path}:`, error);
      return null;
    }
  }))).filter(Boolean);
  // Photos from the reporter vs. repair evidence that staff attach when completing the report.
  const isReporterPhoto = (image) => !image.uploadedBy || image.uploadedBy === row.owner_id;
  const reporterImages = imageResults.filter(isReporterPhoto);
  const repairImages = imageResults.filter((image) => !isReporterPhoto(image));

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
    reporter: row.anonymous ? 'Anonymous' : (row.reporter_name || 'Reporter'),
    // Student, faculty or staff when submitted; null for anonymous and older reports.
    reporterAffiliation: row.reporter_affiliation || null,
    date: mapDate(row.created_at),
    // Full timestamp for showing times ("2 hours ago") and sorting; `date` stays the day, used for stats.
    createdAt: row.created_at || null,
    aiConfidence: row.ai_confidence,
    isDuplicate: row.is_duplicate,
    needsReview: row.needs_review,
    aiAssessment: row.ai_assessment || null,
    duplicateOf: row.duplicate_of,
    images: reporterImages.length,
    imageFiles: reporterImages,
    repairImages: repairImages.length,
    repairFiles: repairImages,
    comments: (row.report_comments || [])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((comment) => ({
        id: comment.id,
        authorId: comment.author_id,
        author: comment.author_name,
        text: comment.content,
        date: mapDate(comment.created_at),
        createdAt: comment.created_at || null,
      })),
    timeline: (row.report_events || [])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((event) => ({
        status: normalizeStatus(event.to_status),
        date: mapDate(event.created_at),
        createdAt: event.created_at || null,
      })),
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
    createdAt: row.created_at || null,
  };
}

export function ReportsProvider({ children }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const { t } = useLanguage();
  // Only the newest refresh may write state, so a slow older response (e.g. the previous
  // account's reports after a switch) can never overwrite newer data.
  const refreshCount = useRef(0);

  const refresh = useCallback(async () => {
    const call = ++refreshCount.current;
    if (!isSupabaseConfigured || !user?.id) {
      setReports([]);
      setNotifications([]);
      setLoadError(false);
      setIsLoading(false);
      return [];
    }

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
      if (call !== refreshCount.current) return undefined;
      setReports(mappedReports);
      setNotifications((notificationsResult.data || []).map(mapNotification));
      setLoadError(false);
      return mappedReports;
    } catch (error) {
      if (call === refreshCount.current) setLoadError(true);
      throw error;
    } finally {
      if (call === refreshCount.current) setIsLoading(false);
    }
  }, [user?.id]);

  // Shows the loading skeleton again; used for the first load, an account switch and "Try again".
  const reload = useCallback(() => {
    setIsLoading(true);
    return refresh().catch((error) => console.error('Unable to load report data:', error));
  }, [refresh]);

  useEffect(() => {
    // A different account must never see the previous account's reports while loading.
    setReports([]);
    setNotifications([]);
    reload();
  }, [reload]);

  // Other people's changes (an admin's status update) and renewed photo links arrive when the
  // window is focused again. Tab switches fire both events, so a second call within 2 s is skipped.
  useEffect(() => {
    let last = 0;
    const onFocus = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 2000) return;
      last = Date.now();
      refresh().catch((error) => console.error('Background refresh failed:', error));
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [refresh]);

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

    const failedFiles = [];
    const imageUploadErrors = await uploadEvidenceFiles(created.id, imageFiles, failedFiles);

    // The report is saved by now: a failed refresh must not look like a failed submit (a retry would file a duplicate).
    let latestReports = [];
    try {
      latestReports = (await refresh()) || [];
    } catch (refreshError) {
      console.error('Report saved, but the report list could not be refreshed:', refreshError);
    }
    return {
      report: latestReports.find((item) => item.id === created.public_id) || { id: created.public_id },
      databaseId: created.id,
      imageUploadErrors,
      failedFiles,
    };
  };

  // Retries photos that failed when the report was filed. Resolves with the files that still failed.
  const retryEvidenceUpload = async (reportDatabaseId, files) => {
    const failedFiles = [];
    const errors = await uploadEvidenceFiles(reportDatabaseId, files, failedFiles);
    if (files.length > failedFiles.length) refresh().catch((error) => console.error('Photos uploaded, but refresh failed:', error));
    return { errors, failedFiles };
  };

  // Uploads photos to report-evidence/<report id>/ and records each one in report_images.
  // Returns one error message per file that could not be saved; those files are also pushed onto `failedFiles`.
  const uploadEvidenceFiles = async (reportDatabaseId, files, failedFiles = []) => {
    const errors = [];
    for (const file of files) {
      const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const extension = mimeType === 'image/png' ? 'png' : 'jpg';
      const path = `${reportDatabaseId}/${crypto.randomUUID()}.${extension}`;
      try {
        const { error: uploadError } = await supabase.storage
          .from('report-evidence')
          .upload(path, file, { contentType: mimeType, upsert: false });
        if (uploadError) throw uploadError;

        const imageRow = {
          report_id: reportDatabaseId,
          uploaded_by: user.id,
          storage_path: path,
          file_name: file.name,
          mime_type: mimeType,
          size_bytes: file.size,
        };
        let { error: metadataError } = await supabase
          .from('report_images')
          .insert({ ...imageRow, perceptual_hash: await hashOrNull(file) });
        // Before the photo-hash migration is applied the column doesn't exist (PGRST204).
        // Save the photo without its hash rather than losing it.
        if (metadataError?.code === 'PGRST204' && /perceptual_hash/.test(metadataError.message || '')) {
          console.warn('report_images.perceptual_hash is missing; run `npx supabase db push --remote`.');
          ({ error: metadataError } = await supabase.from('report_images').insert(imageRow));
        }

        if (metadataError) {
          const { error: cleanupError } = await supabase.storage.from('report-evidence').remove([path]);
          if (cleanupError) console.error('Unable to remove evidence without database metadata:', cleanupError);
          throw metadataError;
        }
      } catch (error) {
        console.error('Evidence upload failed:', error);
        failedFiles.push(file);
        errors.push(t('photoUploadFailed'));
      }
    }
    return errors;
  };

  // Staff photos of the finished work, attached when a report is completed.
  const addRepairEvidence = async (publicId, files) => {
    const report = reports.find((item) => item.id === publicId);
    if (!report || !user?.id) {
      return { ok: false, errors: [t('photoUploadFailed')] };
    }
    if (!files.length) return { ok: true, errors: [] };

    const errors = await uploadEvidenceFiles(report.databaseId, files);
    try {
      await refresh();
    } catch (refreshError) {
      console.error('Repair photos were uploaded, but the report list could not be refreshed:', refreshError);
    }
    return { ok: errors.length === 0, errors };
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

  // Returns the 1-based positions of `files` that match a reporter photo on an existing
  // report (see find_reused_report_photos), e.g. [2] when the second photo was reused.
  const checkPhotoReuse = async (files = []) => {
    if (!user?.id) throw new Error('You must be signed in to check for reused photos.');
    if (!supabase) throw new Error('Supabase is not configured.');
    if (!files.length) return [];

    const hashes = [];
    for (const file of files) hashes.push(await hashOrNull(file));
    if (!hashes.some(Boolean)) return [];

    const { data, error } = await supabase.rpc('find_reused_report_photos', { p_hashes: hashes });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  };

  const deleteOpenReport = async (report) => {
    if (user?.role !== 'student' || report.ownerId !== user.id || report.status === 'Resolved') {
      return { ok: false, error: t('deleteFailedFriendly') };
    }
    if (!supabase) {
      return { ok: false, error: t('deleteFailedFriendly') };
    }

    try {
      const { data: evidencePaths, error } = await supabase.rpc('delete_own_open_report', {
        p_public_id: report.id,
      });
      if (error) throw error;
      if (!Array.isArray(evidencePaths)) {
        return { ok: false, error: t('deleteFailedFriendly') };
      }

      let evidenceCleanupFailed = false;
      if (evidencePaths.length) {
        const { error: storageError } = await supabase.storage
          .from('report-evidence')
          .remove(evidencePaths);
        if (storageError) {
          evidenceCleanupFailed = true;
          console.error('Report deleted, but evidence cleanup failed:', storageError);
          addToast(t('reportDeletedPhotosLeft', { id: report.id }), 'warning');
        }
      }

      try {
        await refresh();
      } catch (refreshError) {
        console.error('Report deleted, but refresh failed:', refreshError);
        addToast(t('reportDeletedNotRefreshed', { id: report.id }), 'warning');
        return { ok: true };
      }

      if (!evidenceCleanupFailed) addToast(t('reportDeletedToast', { id: report.id }), 'success');
      return { ok: true };
    } catch (error) {
      console.error(`Could not delete report ${report.id}:`, error);
      return { ok: false, error: t('deleteFailedFriendly') };
    }
  };

  // Admin-only permanent delete for reports that are still Under Review (repair work hasn't started).
  // The database notifies the reporter (with the optional reason) and returns the photo paths to remove.
  const adminDeleteReport = async (report, reason = '') => {
    if (user?.role !== 'admin') {
      return { ok: false, error: t('deleteFailedFriendly') };
    }
    if (!supabase) {
      return { ok: false, error: t('deleteFailedFriendly') };
    }

    try {
      const { data: evidencePaths, error } = await supabase.rpc('admin_delete_report', {
        p_public_id: report.id,
        p_reason: reason.trim() || null,
      });
      if (error) throw error;
      if (!Array.isArray(evidencePaths)) {
        return { ok: false, error: t('adminDeleteNotAllowed') };
      }

      if (evidencePaths.length) {
        const { error: storageError } = await supabase.storage.from('report-evidence').remove(evidencePaths);
        if (storageError) {
          console.error('Report deleted, but its photos could not be removed:', storageError);
          addToast(t('reportDeletedPhotosLeft', { id: report.id }), 'warning');
        }
      }

      try {
        await refresh();
      } catch (refreshError) {
        console.error('Report deleted, but refresh failed:', refreshError);
      }
      return { ok: true };
    } catch (error) {
      console.error(`Could not delete report ${report.id}:`, error);
      return { ok: false, error: t('deleteFailedFriendly') };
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
      console.error(`Could not update report ${id}:`, error);
      addToast(t('couldNotUpdateReport', { id }), 'error');
      return false;
    }

    try {
      await refresh();
    } catch (refreshError) {
      // The update is saved, so callers must not treat this as a failure and retry.
      console.error('Report updated, but the list could not be refreshed:', refreshError);
      addToast(t('savedNotRefreshed'), 'warning');
    }
    return true;
  };

  const addComment = async (id, _author, text) => {
    const report = reports.find((item) => item.id === id);
    if (!report || !user?.id) {
      addToast(t('couldNotAddComment'), 'error');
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
      console.error('Could not add comment:', error);
      addToast(t('couldNotAddComment'), 'error');
      return false;
    }
    try {
      await refresh();
    } catch (refreshError) {
      console.error('Comment saved, but the report could not be refreshed:', refreshError);
      addToast(t('savedNotRefreshed'), 'warning');
    }
    return true;
  };

  const markNotificationRead = async (id) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
    } catch (error) {
      console.error('Notification update failed:', error);
      addToast(t('couldNotUpdateNotification'), 'error');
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
      console.error('Notification update failed:', error);
      addToast(t('couldNotUpdateNotification'), 'error');
      return;
    }
    setNotifications((items) => items.map((item) => ({ ...item, read: true })));
  };

  const clearReadNotifications = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .not('read_at', 'is', null);
      if (error) throw error;
    } catch (error) {
      console.error('Notification update failed:', error);
      addToast(t('couldNotUpdateNotification'), 'error');
      return;
    }
    setNotifications((items) => items.filter((item) => !item.read));
  };

  return (
    <ReportsContext.Provider
      value={{
        reports,
        notifications,
        isLoading,
        loadError,
        refresh,
        reload,
        addReport,
        retryEvidenceUpload,
        addRepairEvidence,
        checkDuplicate,
        checkPhotoReuse,
        deleteOpenReport,
        adminDeleteReport,
        updateReport,
        addComment,
        markNotificationRead,
        markAllNotificationsRead,
        clearReadNotifications,
      }}
    >
      {children}
    </ReportsContext.Provider>
  );
}

export function useReports() {
  return useContext(ReportsContext);
}
