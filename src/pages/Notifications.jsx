import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { BellOff, CheckCheck, Settings, Trash2 } from 'lucide-react';
import Modal from '../components/Modal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import NotificationSettings from '../components/NotificationSettings.jsx';
import EmptyState from '../components/EmptyState.jsx';
import NotificationItem, { useOpenNotification } from '../components/NotificationItem.jsx';
import { ListItemSkeleton } from '../components/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { accountPathFor } from '../lib/roles';
import { fade } from '../lib/transitions';

// Readable names for the stored notification types ("success" is what the comment trigger sends).
const FILTERS = [
  { key: 'All', label: 'filterAll' },
  { key: 'Unread', label: 'filterUnread' },
  { key: 'info', label: 'filterUpdates' },
  { key: 'critical', label: 'filterUrgent' },
  { key: 'success', label: 'filterComments' },
];

export default function Notifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead, clearReadNotifications, isLoading } = useReports();
  const { user } = useAuth();
  const { t } = useLanguage();
  const openNotification = useOpenNotification();
  const [filter, setFilter] = useState('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const unread = notifications.filter((notification) => !notification.read).length;
  const filtered = notifications.filter((notification) => {
    if (filter === 'All') return true;
    if (filter === 'Unread') return !notification.read;
    return notification.type === filter;
  });
  // Type chips only show when there is something to filter, so each role sees only its own kinds.
  const chips = FILTERS.filter((item) => (
    item.key === 'All' || item.key === 'Unread' || notifications.some((notification) => notification.type === item.key)
  ));

  return (
    // Full width, like the other pages; on laptops the settings take the column beside the list.
    <div>
      <PageHeader
        title={t('notifications')}
        subtitle={t('notificationsSubtitle')}
        action={(
          <>
            {/* Phones only: on laptops the settings sit right beside the list. */}
            <Link to={accountPathFor(user?.role, 'profile')} className="btn btn-secondary lg:hidden">
              <Settings size={16} aria-hidden="true" /> {t('notificationSettings')}
            </Link>
            {notifications.length > unread && (
              <button type="button" onClick={() => setConfirmClear(true)} className="btn btn-secondary">
                <Trash2 size={16} aria-hidden="true" /> {t('clearRead')}
              </button>
            )}
            {unread > 0 && (
              <button type="button" onClick={markAllNotificationsRead} className="btn btn-secondary">
                <CheckCheck size={16} aria-hidden="true" /> {t('markAllRead')}
              </button>
            )}
          </>
        )}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0">
      <div role="group" aria-label={t('filterNotifications')} className="mb-5 flex flex-wrap gap-2">
        {chips.map((item) => (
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
        <ListItemSkeleton count={4} label={t('loadingNotifications')} />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {filtered.length === 0 ? (
            <motion.div key="empty" {...fade} className="card">
              <EmptyState icon={BellOff} title={filter === 'Unread' ? t('noUnreadNotifications') : t('noNotificationsHere')} />
            </motion.div>
          ) : (
            <motion.ul key="list" {...fade} className="relative flex flex-col gap-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {filtered.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onOpen={openNotification}
                    onMarkRead={markNotificationRead}
                  />
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </AnimatePresence>
      )}
      </div>

      {/* Stays in view while scrolling a long list (same pattern as the report details panel). */}
      <aside className="h-fit lg:sticky lg:top-24">
        <NotificationSettings />
      </aside>
      </div>
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={`${t('clearRead')}?`}
        size="sm"
        footer={(
          <>
            <button type="button" onClick={() => setConfirmClear(false)} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={() => { clearReadNotifications(); setConfirmClear(false); }} className="btn btn-danger">
              <Trash2 size={16} aria-hidden="true" /> {t('clearRead')}
            </button>
          </>
        )}
      >
        <p className="text-sm text-muted">{notifications.length - unread} / {notifications.length}</p>
      </Modal>
    </div>
  );
}
