import React, { useState } from 'react';
import { BellOff, CheckCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import NotificationItem, { useOpenNotification } from '../components/NotificationItem.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// Readable names for the stored notification types ("warning" is used for possible duplicates).
const FILTERS = [
  { key: 'All', label: 'filterAll' },
  { key: 'Unread', label: 'filterUnread' },
  { key: 'info', label: 'filterUpdates' },
  { key: 'critical', label: 'filterUrgent' },
  { key: 'success', label: 'filterResolved' },
  { key: 'warning', label: 'filterDuplicates' },
];

export default function Notifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead, isLoading } = useReports();
  const { t } = useLanguage();
  const openNotification = useOpenNotification();
  const [filter, setFilter] = useState('All');

  const unread = notifications.filter((notification) => !notification.read).length;
  const filtered = notifications.filter((notification) => {
    if (filter === 'All') return true;
    if (filter === 'Unread') return !notification.read;
    return notification.type === filter;
  });

  return (
    <div>
      <PageHeader
        title={t('notifications')}
        subtitle={t('notificationsSubtitle')}
        action={unread > 0 && (
          <button type="button" onClick={markAllNotificationsRead} className="btn btn-secondary">
            <CheckCheck size={16} aria-hidden="true" /> {t('markAllRead')}
          </button>
        )}
      />

      <div role="group" aria-label={t('filterNotifications')} className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={filter === item.key}
            onClick={() => setFilter(item.key)}
            className={`rounded-full px-3 py-1.5 text-sm transition ${
              filter === item.key ? 'bg-brand-600 text-white' : 'border border-border text-muted hover:bg-bg-soft hover:text-ink'
            }`}
          >
            {t(item.label)}
            {item.key === 'Unread' && unread > 0 && <span className="ml-1 font-semibold">({unread})</span>}
          </button>
        ))}
      </div>

      {isLoading && notifications.length === 0 ? (
        <PageLoader label={t('loadingNotifications')} />
      ) : filtered.length === 0 ? (
        <div className="card">
          <EmptyState icon={BellOff} title={filter === 'Unread' ? t('noUnreadNotifications') : t('noNotificationsHere')} />
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onOpen={openNotification}
              onMarkRead={markNotificationRead}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
