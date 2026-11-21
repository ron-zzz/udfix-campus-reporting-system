import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { formatDateTime, formatRelativeTime } from '../lib/format';

const HOUR_MS = 3600000;

// "2 hours ago", with the exact date and time on hover. Accepts a full timestamp or a YYYY-MM-DD date.
// Recent times refresh every minute so "now" doesn't stay on screen for an hour.
export default function TimeAgo({ value, className = '' }) {
  const { lang } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  const moment = value ? new Date(value).getTime() : NaN;
  const recent = Number.isFinite(moment) && now - moment < HOUR_MS;

  useEffect(() => {
    if (!recent) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [recent]);

  if (!value) return null;
  return (
    <time dateTime={value} title={formatDateTime(value, lang)} className={className}>
      {formatRelativeTime(value, lang, now)}
    </time>
  );
}
