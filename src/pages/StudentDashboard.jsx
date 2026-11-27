import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Wrench, CheckCircle2, FilePlus2, BellOff, HelpCircle, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ReportCard from '../components/ReportCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import NotificationItem, { useOpenNotification } from '../components/NotificationItem.jsx';
import { ReportListSkeleton } from '../components/Skeleton.jsx';
import { reportsLink } from '../lib/roles';
import { fade } from '../lib/transitions';
import { isPendingReview } from '../lib/review';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { reports, notifications, markNotificationRead, markAllNotificationsRead, deleteOpenReport, isLoading, loadError, reload } = useReports();
  const { t } = useLanguage();
  const openNotification = useOpenNotification();

  // Students only receive their own reports from the database; ownerId keeps the filter exact anyway.
  const mine = reports.filter((report) => (report.ownerId ? report.ownerId === user?.id : report.reporter === user?.name));
  const countByStatus = (status) => mine.filter((report) => report.status === status).length;
  // Four, to fill the 2×2 grid on laptops.
  const recentMine = mine.slice(0, 4);
  // The student's unresolved reports whose AI suggestion staff will double-check.
  const beingVerified = mine.filter(isPendingReview);
  const unreadNotifications = notifications.filter((notification) => !notification.read);
  const firstName = user?.name?.trim().split(/\s+/)[0];
  // Only the first load shows placeholders; later refreshes keep the current numbers on screen.
  const firstLoad = isLoading && reports.length === 0;

  // One board cell per status, so the three numbers never overlap and each opens the matching list.
  const statusCards = [
    { status: 'Under Review', label: t('statusUnderReview'), icon: <Search size={16} /> },
    { status: 'In Progress', label: t('statusInProgress'), icon: <Wrench size={16} /> },
    { status: 'Resolved', label: t('statusResolved'), icon: <CheckCircle2 size={16} /> },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={firstName ? `${t('welcomeBackName')}, ${firstName}` : t('welcomeBackName')}
        documentTitle={t('dashboard')}
        subtitle={t('studentDashboardSubtitle')}
        action={(
          <Link to="/submit-report" className="btn btn-primary">
            <FilePlus2 size={16} aria-hidden="true" /> {t('submitAReport')}
          </Link>
        )}
      />

      {beingVerified.length > 0 && (
        <section aria-labelledby="being-verified-heading" className="attention p-4 sm:p-5">
          <h2 id="being-verified-heading" className="flex items-center gap-2 font-semibold text-warning">
            <ShieldAlert size={18} aria-hidden="true" />
            {beingVerified.length === 1
              ? t('studentReviewNoticeOne')
              : t('studentReviewNoticeMany', { count: beingVerified.length })}
          </h2>
          <p className="mt-1 text-sm text-ink">{t('studentReviewNoticeHint')}</p>
          <ul className="mt-3 space-y-2">
            {beingVerified.slice(0, 3).map((report) => (
              <li key={report.id}>
                <Link
                  to={`/reports/${report.id}`}
                  className="flex items-baseline gap-3 rounded-lg bg-bg-soft/70 px-3 py-2 text-sm text-ink transition hover:bg-bg-soft"
                >
                  <span className="report-no shrink-0 text-accent">{report.id}</span>
                  <span className="min-w-0 truncate">{report.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="status-board grid-cols-3">
        {statusCards.map((card) => (
          <DashboardCard
            key={card.status}
            label={card.label}
            value={countByStatus(card.status)}
            icon={card.icon}
            loading={firstLoad}
            to={reportsLink('student', { status: card.status })}
          />
        ))}
      </div>

      <section aria-labelledby="recent-reports-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="recent-reports-heading" className="font-display text-2xl font-semibold tracking-tight">{t('myRecentReports')}</h2>
          {mine.length > 0 && (
            <Link to="/report-tracking" className="link text-sm">{t('viewAllCount', { count: mine.length })}</Link>
          )}
        </div>
        {firstLoad ? (
          <ReportListSkeleton count={2} label={t('loadingReports')} className="grid gap-4 lg:grid-cols-2" />
        ) : loadError && reports.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={TriangleAlert}
              title={t('loadReportsFailed')}
              action={<button type="button" onClick={reload} className="btn btn-primary">{t('tryAgain')}</button>}
            />
          </div>
        ) : recentMine.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={FilePlus2}
              title={t('noReportsYetTitle')}
              description={t('noReportsYetBody')}
              action={<Link to="/submit-report" className="btn btn-primary">{t('submitFirstReport')}</Link>}
            />
          </div>
        ) : (
          <div className="relative grid gap-4 lg:grid-cols-2">
            <AnimatePresence mode="popLayout" initial={false}>
              {recentMine.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onDelete={report.ownerId === user?.id && report.status !== 'Resolved' ? deleteOpenReport : undefined}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="dashboard-notifications-heading">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="dashboard-notifications-heading" className="font-display text-2xl font-semibold tracking-tight">{t('notifications')}</h2>
            <div className="flex gap-3">
              {unreadNotifications.length > 0 && (
                <button type="button" onClick={markAllNotificationsRead} className="link text-sm">{t('markAllRead')}</button>
              )}
              <Link to="/notifications" className="text-sm font-medium text-muted hover:text-ink hover:underline">{t('viewAll')}</Link>
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {unreadNotifications.length === 0 ? (
              <motion.div key="empty" {...fade} className="card">
                <EmptyState compact icon={BellOff} title={t('noUnreadNotifications')} />
              </motion.div>
            ) : (
              <motion.ul key="list" {...fade} className="relative flex flex-col gap-3">
                <AnimatePresence mode="popLayout" initial={false}>
                  {unreadNotifications.slice(0, 3).map((notification) => (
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
        </section>

        <section aria-labelledby="tips-heading">
          <h2 id="tips-heading" className="mb-3 font-display text-2xl font-semibold tracking-tight">{t('tipsAndHelp')}</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
            <li>{t('submitReportAnswer')}</li>
            <li>{t('severityAnswer')}</li>
            <li>{t('emergencyAnswer')}</li>
          </ul>
          <Link to="/help" className="link mt-4 inline-flex items-center gap-1.5 text-sm">
            <HelpCircle size={14} aria-hidden="true" /> {t('visitHelpCenter')}
          </Link>
        </section>
      </div>
    </div>
  );
}
