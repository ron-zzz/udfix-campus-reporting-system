import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { FilePlus2, SearchX } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ReportCard from '../components/ReportCard.jsx';
import Pagination from '../components/Pagination.jsx';
import ReportFilters from '../components/ReportFilters.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ReportListSkeleton } from '../components/Skeleton.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { applyReportFilters, useReportFilters } from '../lib/reportFilters';
import { isStaff } from '../lib/roles';

const PAGE_SIZE = 6;

export default function ReportTracking() {
  const { reports, deleteOpenReport, isLoading } = useReports();
  const { user } = useAuth();
  const { t } = useLanguage();
  const staff = isStaff(user?.role);
  const { filters, page, setFilter, setPage, clearFilters, hasActiveFilters } = useReportFilters();

  const filtered = useMemo(() => applyReportFilters(reports, filters, t), [reports, filters, t]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleDelete = async (report) => {
    const result = await deleteOpenReport(report);
    if (result.ok && paged.length === 1 && currentPage > 1) setPage(currentPage - 1);
    return result;
  };

  const renderList = () => {
    if (isLoading && reports.length === 0) return <ReportListSkeleton count={4} label={t('loadingReports')} />;
    if (reports.length === 0) {
      return (
        <EmptyState
          icon={FilePlus2}
          title={staff ? t('noReportsAtAll') : t('noReportsYetTitle')}
          description={staff ? undefined : t('noReportsYetBody')}
          action={user?.role !== 'admin' && <Link to="/submit-report" className="btn btn-primary">{t('submitAReport')}</Link>}
        />
      );
    }
    if (paged.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={t('noReportsMatch')}
          description={t('noReportsMatchBody')}
          action={<button type="button" onClick={clearFilters} className="btn btn-secondary">{t('clearFilters')}</button>}
        />
      );
    }
    return (
      <div className="relative grid gap-4 sm:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {paged.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              onDelete={user?.role === 'student' && report.ownerId === user.id && report.status !== 'Resolved' ? handleDelete : undefined}
            />
          ))}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div>
      <PageHeader
        title={t('reportTracking')}
        subtitle={staff ? t('reportTrackingStaffSubtitle') : t('reportTrackingStudentSubtitle')}
      />

      <ReportFilters
        filters={filters}
        onChange={setFilter}
        onClear={clearFilters}
        hasActiveFilters={hasActiveFilters}
        resultCount={filtered.length}
        showReviewToggle={staff}
      />

      {renderList()}

      <Pagination page={currentPage} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
