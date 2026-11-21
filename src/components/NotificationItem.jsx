import React, { forwardRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Bell, CheckCircle2, AlertTriangle, Info, Copy } from 'lucide-react';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { formatRelativeDay } from '../lib/format';
import { listItem } from '../lib/transitions';

const ICONS = {
  info: [Info, 'text-info'],
  critical: [AlertTriangle, 'text-danger'],
  success: [CheckCircle2, 'text-success'],
  warning: [Copy, 'text-pink-700 dark:text-pink-400'],
};

// "anomaly" catches notifications created before the needs_review rename.
export const isCriticalNotification = (notification) => (
  notification.type === 'critical' || notification.title?.toLowerCase().includes('anomaly')
);

// Opening a notification marks it read and jumps to the report it is about.
export function useOpenNotification() {
  const { markNotificationRead } = useReports();
  const navigate = useNavigate();
  return (notification) => {
    if (!notification.read) markNotificationRead(notification.id);
    if (notification.reportId) navigate(`/reports/${notification.reportId}`);
  };
}

const NotificationItem = forwardRef(function NotificationItem({ notification, onOpen, onMarkRead, compact = false }, ref) {
  const { t, lang } = useLanguage();
  const [Icon, iconColor] = ICONS[notification.type] || [Bell, 'text-muted'];
  const critical = isCriticalNotification(notification);
  const unread = !notification.read;

  const frame = compact
    ? `border-b border-border px-4 py-3 last:border-b-0 ${unread ? 'bg-brand-500/5' : ''}`
    : `rounded-2xl border p-4 ${critical ? 'border-red-500/40 bg-red-500/5' : unread ? 'border-brand-600/50 bg-bg-card' : 'border-border bg-bg-card'}`;
  const motionProps = compact ? {} : { layout: 'position', ...listItem };

  return (
    <motion.li ref={ref} {...motionProps} className={`flex items-start gap-3 ${frame}`}>
      {!compact && (
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bg-soft">
          <Icon size={16} className={iconColor} />
        </span>
      )}
      <button type="button" onClick={() => onOpen(notification)} className="min-w-0 flex-1 rounded-lg text-left">
        <span className="flex items-center gap-2 text-sm font-medium text-ink">
          {unread && <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />}
          {unread && <span className="sr-only">{t('unread')}: </span>}
          <span className="min-w-0">{notification.title}</span>
        </span>
        {notification.author && <span className="mt-0.5 block text-xs text-muted">{t('fromAuthor', { author: notification.author })}</span>}
        <span className="mt-0.5 block text-sm text-muted">{notification.body}</span>
        <span className="mt-1 block text-xs text-muted">
          {formatRelativeDay(notification.date, lang)}
          {notification.reportId && <> · <span className="text-accent">{t('openReport')}</span></>}
        </span>
      </button>
      {unread && onMarkRead && (
        <button
          type="button"
          onClick={() => onMarkRead(notification.id)}
          className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-accent transition hover:bg-bg-soft"
        >
          {t('markAsRead')}
        </button>
      )}
    </motion.li>
  );
});

export default NotificationItem;
