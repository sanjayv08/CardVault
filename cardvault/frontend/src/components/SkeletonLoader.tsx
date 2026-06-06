import React from 'react';

interface SkeletonProps {
  type: 'card' | 'table' | 'stats' | 'chart';
  count?: number;
}

export const SkeletonLoader: React.FC<SkeletonProps> = ({ type, count = 1 }) => {
  const renderCardSkeletons = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="w-80 h-48 rounded-2xl animate-shimmer shadow-md" />
      ))}
    </div>
  );

  const renderTableSkeletons = () => (
    <div className="w-full bg-white dark:bg-slate-900 rounded-xl p-6 shadow-sm border border-slate-100 dark:border-slate-800">
      <div className="h-6 w-1/4 animate-shimmer rounded mb-6" />
      <div className="space-y-4">
        <div className="h-10 w-full animate-shimmer rounded" />
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="h-12 w-full animate-shimmer rounded" />
        ))}
      </div>
    </div>
  );

  const renderStatsSkeletons = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-28 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-sm"
        >
          <div className="h-4 w-1/2 animate-shimmer rounded" />
          <div className="h-8 w-2/3 animate-shimmer rounded" />
        </div>
      ))}
    </div>
  );

  const renderChartSkeleton = () => (
    <div className="w-full h-80 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
      <div className="h-6 w-1/3 animate-shimmer rounded mb-8" />
      <div className="flex-1 w-full animate-shimmer rounded" />
    </div>
  );

  switch (type) {
    case 'card':
      return renderCardSkeletons();
    case 'table':
      return renderTableSkeletons();
    case 'stats':
      return renderStatsSkeletons();
    case 'chart':
      return renderChartSkeleton();
    default:
      return null;
  }
};
