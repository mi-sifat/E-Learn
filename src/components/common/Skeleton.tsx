import React from 'react';
import { cn } from '../../utils/cn';

export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse bg-neutral-200 rounded-lg', className)} />
);

export const CourseCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden p-4 space-y-4">
    <Skeleton className="w-full aspect-video rounded-xl" />
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-5 w-4/5" />
      <Skeleton className="h-4 w-3/5" />
    </div>
    <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
      <Skeleton className="h-6 w-20" />
      <Skeleton className="h-9 w-28 rounded-xl" />
    </div>
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <Skeleton key={i} className="h-12 w-full rounded-xl" />
    ))}
  </div>
);
