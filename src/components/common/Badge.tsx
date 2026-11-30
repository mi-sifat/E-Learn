import React from 'react';
import { cn } from '../../utils/cn';

type BadgeVariant = 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'dark';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-neutral-100 text-neutral-700 border-neutral-200',
  brand: 'bg-red-50 text-[#D62828] border-red-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  dark: 'bg-[#171717] text-white border-[#171717]',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  className,
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
};
