import React, { useId, useState } from 'react';
import { Bell } from 'lucide-react';
import Switch from './Switch.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

// Students get notifications about their own reports; admins get alerts about Severe reports.
const NOTIFICATION_OPTIONS = [
  { key: 'statusUpdates', label: 'reportStatusUpdates', hint: 'statusUpdatesHint', roles: ['student'] },
  { key: 'comments', label: 'newComments', hint: 'commentsHint', roles: ['student'] },
  { key: 'severeReports', label: 'criticalAlerts', hint: 'severeReportsHint', roles: ['admin'] },
];

// What the signed-in person is notified about. On Profile, and beside the Notifications list.
export default function NotificationSettings() {
  const { user, updateNotificationPreference } = useAuth();
  const { t } = useLanguage();
  const { addToast } = useToast();
  const notificationIds = useId();
  const [savingPref, setSavingPref] = useState(null);
  const notificationOptions = NOTIFICATION_OPTIONS.filter((option) => option.roles.includes(user?.role));
  if (notificationOptions.length === 0) return null;

  const togglePreference = async (key, value) => {
    setSavingPref(key);
    const result = await updateNotificationPreference(key, value);
    setSavingPref(null);
    if (!result.ok) addToast(t('notificationPreferenceFailed', { error: result.error }), 'error');
  };

  return (
    <section className="card p-5">
      <h2 className="mb-1 flex items-center gap-2 font-semibold"><Bell size={16} className="text-accent" aria-hidden="true" /> {t('notificationSettings')}</h2>
      <p className="mb-4 text-sm text-muted">{t('notificationSettingsDescription')}</p>
      <ul className="space-y-4">
        {notificationOptions.map(({ key, label, hint }) => {
          const labelId = `${notificationIds}-${key}-label`;
          const hintId = `${notificationIds}-${key}-hint`;
          return (
            <li key={key} className="flex items-center justify-between gap-4">
              <div>
                <div id={labelId} className="text-sm font-medium text-ink">{t(label)}</div>
                <div id={hintId} className="text-xs text-muted">{t(hint)}</div>
              </div>
              <Switch
                checked={user?.notificationPrefs?.[key] !== false}
                onChange={(value) => togglePreference(key, value)}
                labelledBy={labelId}
                describedBy={hintId}
                disabled={savingPref === key}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
