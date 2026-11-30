import React from 'react';

export type BadgeStatus = 'Active' | 'Pending' | 'Under Review' | 'Approved' | 'Rejected' | 'Completed' | 'Suspended' | string;

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const norm = (status || '').toLowerCase().trim();

  let styles = 'bg-slate-100 text-slate-700 border-slate-200';

  if (norm === 'active' || norm === 'approved' || norm === 'completed') {
    styles = 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold';
  } else if (norm === 'under review' || norm === 'pending' || norm === 'in progress') {
    styles = 'bg-amber-50 text-amber-800 border-amber-200 font-bold';
  } else if (norm === 'rejected' || norm === 'suspended') {
    styles = 'bg-red-50 text-red-800 border-red-200 font-bold';
  }

  const sizeClasses = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border uppercase tracking-wider font-semibold ${sizeClasses} ${styles}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
};
