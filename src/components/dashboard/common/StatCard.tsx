import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  iconBg?: string;
  iconColor?: string;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  iconBg = 'rgba(214, 40, 40, 0.08)',
  iconColor = '#D62828',
  trend,
}) => {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between gap-4 transition-all hover:border-slate-300">
      <div className="space-y-1">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
          {title}
        </span>
        <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-slate-500 font-medium">{subtitle}</p>
        )}
        {trend && (
          <div className="flex items-center gap-1 text-[11px] font-bold pt-1">
            <span className={trend.isPositive ? 'text-emerald-600' : 'text-red-600'}>
              {trend.value}
            </span>
          </div>
        )}
      </div>

      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-xl"
        style={{ background: iconBg, color: iconColor }}
      >
        {icon}
      </div>
    </div>
  );
};
