import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { FileText, Clock, CheckCircle2, AlertTriangle, Copy, Wrench, ShieldAlert, ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import DashboardCard from '../components/DashboardCard.jsx';
import ReportCard from '../components/ReportCard.jsx';
import RecentReportCard from '../components/RecentReportCard.jsx';
import { ReportListSkeleton } from '../components/Skeleton.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import { ReviewReason } from '../components/ReviewBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ChartCard, { HorizontalBars, SeverityBreakdown, MonthlyLine } from '../components/ChartCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { normalizeSeverity, normalizeStatus } from '../lib/mockData';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { countBy, monthlyCounts } from '../lib/reportStats';
import { reportsLink } from '../lib/roles';
import { sortReports } from '../lib/reportFilters';
import { isPendingReview } from '../lib/review';

const SEVERITY_ORDER = ['Mild', 'Concerning', 'Severe'];

export default function AdminDashboard() {
  const { reports, isLoading } = useReports();
  const { t, lang } = useLanguage();
  const loading = isLoading && reports.length === 0;

  const count = (predicate) => reports.filter(predicate).length;
  const total = reports.length;
  // New reports start Under Review, so this card is the queue waiting for repair work.
  const underReview = count((report) => report.status === 'Under Review');
  const severe = count((report) => normalizeSeverity(report.severity) === 'Severe');
  const inProgress = count((report) => report.status === 'In Progress');
  const resolved = count((report) => report.status === 'Resolved');

  const byCategory = useMemo(
    () => countBy(reports, (report) => report.category).map((row) => ({ ...row, label: translateOption(row.name, t) })),
    [reports, t],
  );
  const bySeverity = useMemo(
    () => SEVERITY_ORDER.map((key) => ({
      key,
      name: translateOption(key, t),
      value: reports.filter((report) => normalizeSeverity(report.severity) === key).length,
    })),
    [reports, t],
  );
  // Real monthly counts (this chart used to show hardcoded sample numbers).
  const monthly = useMemo(() => monthlyCounts(reports, lang), [reports, lang]);

  // Reports arrive newest-first from the database.
  const recentReports = reports.slice(0, 4);
  // Severe reports still waiting for repair; resolved ones no longer need attention.
  const severeReports = reports
    .filter((report) => normalizeSeverity(report.severity) === 'Severe' && normalizeStatus(report.status) !== 'Resolved')
    .slice(0, 3);
  // Unresolved reports the AI flagged, Severe first, then newest.
  const needsReview = useMemo(() => sortReports(reports.filter(isPendingReview), 'severity'), [reports]);
  const duplicates = reports.filter((report) => report.isDuplicate);
  const publicIdFor = (value) => {
    const match = reports.find((report) => report.id === value || report.databaseId === value);
    return match ? match.id : null;
  };

  return (
    <div className="space-y-6">
      <PageHeader banner eyebrow={t('overview')} title={t('adminDashboard')} subtitle={t('campusOverview')} />

      {needsReview.length > 0 && (
        <section aria-labelledby="needs-review-heading" className="rounded-2xl border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="needs-review-heading" className="flex items-center gap-2 font-semibold text-warning">
              <AlertTriangle size={18} aria-hidden="true" />
              {needsReview.length === 1 ? t('aiSuggestionsNeedReviewOne') : t('aiSuggestionsNeedReviewMany', { count: needsReview.length })}
            </h2>
            <Link to={reportsLink('admin', { review: '1' })} className="link text-sm">{t('viewAllCount', { count: needsReview.length })}</Link>
          </div>
          <ul className="space-y-2">
            {needsReview.slice(0, 5).map((report) => (
              <li key={report.id}>
                <Link
                  to={`/reports/${report.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-bg-card/70 px-3 py-2 text-sm transition hover:bg-bg-card"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-ink">
                      <span className="font-mono text-xs text-accent">{report.id}</span> — {report.title}
                    </span>
                    <ReviewReason report={report} />
                  </span>
                  <SeverityBadge severity={report.severity} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <DashboardCard loading={loading} label={t('totalReports')} value={total} icon={<FileText size={18} />} to={reportsLink('admin')} />
        <DashboardCard
          loading={loading}
          label={t('needsReview')}
          value={needsReview.length}
          icon={<ShieldAlert size={18} />}
          iconBg="bg-amber-500/20"
          iconColor="text-warning"
          tone={needsReview.length > 0 ? 'warning' : undefined}
          to={reportsLink('admin', { review: '1' })}
        />
        <DashboardCard
          loading={loading}
          label={t('statusUnderReview')}
          value={underReview}
          icon={<Clock size={18} />}
          iconBg="bg-violet-500/15"
          iconColor="text-violet-700 dark:text-violet-300"
          to={reportsLink('admin', { status: 'Under Review' })}
        />
        <DashboardCard
          loading={loading}
          label={t('severeReports')}
          value={severe}
          icon={<AlertTriangle size={18} />}
          iconBg="bg-red-500/15"
          iconColor="text-danger"
          to={reportsLink('admin', { severity: 'Severe' })}
        />
        <DashboardCard
          loading={loading}
          label={t('inProgress')}
          value={inProgress}
          icon={<Wrench size={18} />}
          iconBg="bg-sky-500/15"
          iconColor="text-info"
          to={reportsLink('admin', { status: 'In Progress' })}
        />
        <DashboardCard
          loading={loading}
          label={t('resolvedReports')}
          value={resolved}
          icon={<CheckCircle2 size={18} />}
          iconBg="bg-emerald-500/15"
          iconColor="text-success"
          to={reportsLink('admin', { status: 'Resolved' })}
        />
      </div>

      <section aria-labelledby="recent-reports-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="recent-reports-heading" className="text-xl font-semibold">{t('recentReports')}</h2>
          {recentReports.length > 0 && (
            <Link to={reportsLink('admin')} className="link inline-flex items-center gap-1 text-sm">
              {t('viewAll')} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
        {loading ? (
          <ReportListSkeleton count={4} label={t('loadingReports')} />
        ) : recentReports.length === 0 ? (
          <div className="card"><EmptyState compact icon={FileText} title={t('noReportsAtAll')} /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {recentReports.map((report) => <RecentReportCard key={report.id} report={report} />)}
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title={t('reportsByCategory')}
          subtitle={t('distributionAcrossConcernTypes')}
          loading={loading}
          loadingText={t('loadingReportData')}
          empty={byCategory.length === 0}
          emptyText={t('noChartData')}
          summary={byCategory.map((row) => ({ label: row.label, value: row.count }))}
        >
          <HorizontalBars data={byCategory} valueLabel={t('reportsLabel')} />
        </ChartCard>

        <ChartCard
          title={t('damageSeverityDistribution')}
          subtitle={t('bySeverityLevel')}
          loading={loading}
          loadingText={t('loadingReportData')}
          empty={total === 0}
          emptyText={t('noChartData')}
          height={260}
          summary={bySeverity.map((row) => ({ label: row.name, value: row.value }))}
        >
          <SeverityBreakdown data={bySeverity} />
        </ChartCard>
      </div>

      <ChartCard
        title={t('monthlySubmissions')}
        subtitle={t('monthlySubmissionsSubtitle')}
        loading={loading}
        loadingText={t('loadingReportData')}
        empty={monthly.length === 0}
        emptyText={t('noChartData')}
        height={220}
        summary={monthly.map((row) => ({ label: row.month, value: row.reports }))}
      >
        <MonthlyLine data={monthly} valueLabel={t('reportsLabel')} />
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="severe-heading">
          <h2 id="severe-heading" className="mb-3 flex items-center gap-2 font-semibold">
            <AlertTriangle size={16} aria-hidden="true" className="text-danger" /> {t('recentSevereReports')}
          </h2>
          {severeReports.length === 0 ? (
            <div className="card"><EmptyState compact icon={CheckCircle2} title={t('noSevereReports')} /></div>
          ) : (
            <div className="relative flex flex-col gap-4">
              <AnimatePresence mode="popLayout" initial={false}>
                {severeReports.map((report) => <ReportCard key={report.id} report={report} />)}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Same layout as the severe list: heading above, card below. */}
        <section aria-labelledby="duplicates-heading">
          <h2 id="duplicates-heading" className="mb-3 flex items-center gap-2 font-semibold">
            <Copy size={16} aria-hidden="true" className="text-pink-700 dark:text-pink-400" /> {t('possibleDuplicateReports')}
          </h2>
          {duplicates.length === 0 ? (
            <div className="card"><EmptyState compact icon={Copy} title={t('noPossibleDuplicates')} /></div>
          ) : (
            <ul className="card space-y-2 p-5">
              {duplicates.slice(0, 6).map((report) => {
                const original = report.duplicateOf ? publicIdFor(report.duplicateOf) : null;
                return (
                  <li key={report.id}>
                    <Link
                      to={`/reports/${report.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-bg-soft px-3 py-2 text-sm transition hover:bg-border/40"
                    >
                      <span className="min-w-0 truncate">
                        <span className="font-mono text-xs text-accent">{report.id}</span> — {report.title}
                      </span>
                      {original && <span className="shrink-0 text-xs text-pink-700 dark:text-pink-400">{t('duplicateOf')} {original}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
