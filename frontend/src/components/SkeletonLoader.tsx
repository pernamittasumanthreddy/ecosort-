import React from "react";

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="h-28 animate-pulse rounded-xl border border-borderwarm bg-white p-5"
        >
          <div className="h-4 w-28 rounded bg-sand" />
          <div className="mt-4 h-7 w-16 rounded bg-sand" />
        </div>
      ))}
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="h-72 animate-pulse rounded-xl border border-borderwarm bg-white" />
      <div className="h-72 animate-pulse rounded-xl border border-borderwarm bg-white" />
    </div>
  </div>
);

export const HistorySkeleton: React.FC = () => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 6 }).map((_, idx) => (
      <div
        key={idx}
        className="overflow-hidden rounded-xl border border-borderwarm bg-white"
      >
        <div className="h-44 animate-pulse bg-sand" />
        <div className="space-y-3 p-4">
          <div className="h-5 w-24 animate-pulse rounded bg-sand" />
          <div className="h-4 w-36 animate-pulse rounded bg-sand" />
        </div>
      </div>
    ))}
  </div>
);
