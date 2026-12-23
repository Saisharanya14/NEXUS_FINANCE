import React from 'react';

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="nexus-panel h-32 rounded-xl p-5">
          <div className="nexus-skeleton h-3 w-28 rounded" />
          <div className="nexus-skeleton mt-3 h-7 w-40 rounded" />
          <div className="nexus-skeleton mt-5 h-4 w-24 rounded" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="nexus-panel h-80 rounded-xl p-5 lg:col-span-8">
        <div className="nexus-skeleton h-4 w-44 rounded" />
        <div className="nexus-skeleton mt-6 h-56 w-full rounded-lg" />
      </div>
      <div className="nexus-panel h-80 rounded-xl p-5 lg:col-span-4">
        <div className="nexus-skeleton h-4 w-36 rounded" />
        <div className="nexus-skeleton mt-6 h-56 w-full rounded-lg" />
      </div>
    </div>
  </div>
);
