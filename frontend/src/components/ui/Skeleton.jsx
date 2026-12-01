import React from 'react';

export function SkeletonCard() {
  return (
    <div className="rounded-2xl bg-[#151D32] border border-slate-800 p-5 space-y-4">
      <div className="h-5 w-2/3 rounded-lg skeleton-shimmer" />
      <div className="h-3.5 w-1/2 rounded-lg skeleton-shimmer" />
      <div className="h-28 w-full rounded-xl skeleton-shimmer" />
      <div className="flex gap-2">
        <div className="h-9 flex-1 rounded-xl skeleton-shimmer" />
        <div className="h-9 flex-1 rounded-xl skeleton-shimmer" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-[#151D32] border border-slate-800 p-5 space-y-3"
          >
            <div className="h-4 w-24 rounded skeleton-shimmer" />
            <div className="h-8 w-16 rounded skeleton-shimmer" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}
