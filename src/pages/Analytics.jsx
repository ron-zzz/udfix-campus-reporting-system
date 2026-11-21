import React, { useMemo } from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import ChartCard, { HorizontalBars, SeverityDonut, MonthlyLine } from '../components/ChartCard.jsx';
import { useReports } from '../context/ReportsContext.jsx';
import { normalizeSeverity } from '../lib/mockData';
import { translateOption, useLanguage } from '../context/LanguageContext.jsx';
import { categoryTrends, countBy, monthLabel, monthlyCounts } from '../lib/reportStats';

const SEVERITY_ORDER = ['Mild', 'Concerning', 'Severe'];

export default function Analytics() {
  const { reports, isLoading } = useReports();
  const { t, lang } = useLanguage();
  const loading = isLoading && reports.length === 0;

  const byZone = useMemo(
    () => countBy(reports, (report) => report.zone?.trim(), 5).map((row) => ({ ...row, label: translateOption(row.name, t) })),
    [reports, t],
  );
  const byCategoryTop = useMemo(
    () => countBy(reports, (report) => report.category, 5).map((row) => ({ ...row, label: translateOption(row.name, t) })),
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
  const monthly = useMemo(() => monthlyCounts(reports, lang), [reports, lang]);
  const trends = useMemo(() => categoryTrends(reports), [reports]);

  const shared = { loading, loadingText: t('loadingReportData'), emptyText: t('noChartData') };

  return (
    <div className="space-y-6">
      <PageHeader title={t('analytics')} subtitle={t('analyticsSubtitle')} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          {...shared}
          title={t('mostReportedZones')}
          subtitle={t('mostReportedZonesSubtitle')}
          empty={byZone.length === 0}
          emptyText={t('noZoneData')}
          summary={byZone.map((row) => ({ label: row.label, value: row.count }))}
        >
          <HorizontalBars data={byZone} valueLabel={t('reportsLabel')} />
        </ChartCard>

        <ChartCard
          {...shared}
          title={t('mostCommonIssues')}
          subtitle={t('mostCommonIssuesSubtitle')}
          empty={byCategoryTop.length === 0}
          summary={byCategoryTop.map((row) => ({ label: row.label, value: row.count }))}
        >
          <HorizontalBars data={byCategoryTop} valueLabel={t('reportsLabel')} />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          {...shared}
          title={t('severityBreakdown')}
          subtitle={t('bySeverityLevel')}
          empty={reports.length === 0}
          height={260}
          summary={bySeverity.map((row) => ({ label: row.name, value: row.value }))}
        >
          <SeverityDonut data={bySeverity} />
        </ChartCard>

        <section className="card p-5">
          <h2 className="font-semibold">{t('trendingConcerns')}</h2>
          <p className="mb-3 mt-1 text-xs text-muted">{t('trendingConcernsSubtitle')}</p>
          {loading ? (
            <p role="status" className="flex h-[240px] items-center justify-center text-sm text-muted">{t('loadingReportData')}</p>
          ) : monthly.length === 0 ? (
            <p className="flex h-[240px] items-center justify-center text-sm text-muted">{t('noTrendData')}</p>
          ) : (
            <>
              <div aria-hidden="true">
                <MonthlyLine data={monthly} valueLabel={t('reportsLabel')} height={180} />
              </div>
              <ul className="sr-only">
                {monthly.map((row) => <li key={row.key}>{row.month}: {row.reports}</li>)}
              </ul>
              <div className="mt-3 space-y-2">
                <p className="text-xs text-muted">
                  {trends.previous
                    ? t('categoriesCompared', { previous: monthLabel(trends.previous, lang), current: monthLabel(trends.current, lang) })
                    : t('categoriesLatest', { current: monthLabel(trends.current, lang) })}
                </p>
                {trends.items.length === 0 ? (
                  <p className="text-sm text-muted">{t('noCategoryTrends')}</p>
                ) : (
                  <ul className="space-y-2">
                    {trends.items.map((item) => {
                      const Icon = item.change === null ? Minus : item.change > 0 ? TrendingUp : item.change < 0 ? TrendingDown : Minus;
                      const color = item.change > 0 ? 'text-danger' : item.change < 0 ? 'text-success' : 'text-muted';
                      const changeLabel = item.change === null ? t('trendNew') : `${item.change > 0 ? '+' : ''}${item.change}%`;
                      return (
                        <li key={item.category} className="flex items-center justify-between gap-3 text-sm">
                          <span>{translateOption(item.category, t)}</span>
                          <span className={`flex shrink-0 items-center gap-1 ${color}`}>
                            <Icon size={14} aria-hidden="true" /> {changeLabel} · {item.current === 1 ? t('reportCountOne') : t('reportCount', { count: item.current })}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
