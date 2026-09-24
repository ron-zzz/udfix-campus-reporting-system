import React from 'react';
import { STATUS_COLOR } from '../lib/mockData';

export default function StatusBadge({ status }) {
  const c = STATUS_COLOR[status] || { bg: 'bg-gray-500/15', text: 'text-gray-400' };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      {status}
    </span>
  );
}
