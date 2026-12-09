import React from 'react';
import { Link } from 'react-router-dom';

export default function PortfolioReadinessCard({
  hasCgpa = false,
  certificatesCount = 0,
  projectsCount = 0,
  hackathonsCount = 0,
  achievementsCount = 0,
}) {
  const score = Math.min(
    100,
    (hasCgpa ? 25 : 0) +
      (certificatesCount >= 1 ? 20 : 0) +
      (projectsCount >= 1 ? 20 : 0) +
      (hackathonsCount >= 1 ? 20 : 0) +
      (achievementsCount >= 1 ? 20 : 0)
  );

  const totalAssets =
    certificatesCount + projectsCount + hackathonsCount + achievementsCount;

  const categories = [
    {
      key: 'certificates',
      label: 'Certificates',
      count: certificatesCount,
      dotColor: 'bg-blue-500',
      barColor: 'bg-blue-500',
      to: '/certificates',
    },
    {
      key: 'projects',
      label: 'Projects',
      count: projectsCount,
      dotColor: 'bg-indigo-500',
      barColor: 'bg-indigo-500',
      to: '/projects',
    },
    {
      key: 'hackathons',
      label: 'Hackathons',
      count: hackathonsCount,
      dotColor: 'bg-violet-500',
      barColor: 'bg-violet-500',
      to: '/hackathons',
    },
    {
      key: 'achievements',
      label: 'Achievements',
      count: achievementsCount,
      dotColor: 'bg-amber-500',
      barColor: 'bg-amber-500',
      to: '/achievements',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Portfolio Strength</h2>
          <p className="text-xs text-slate-500 mt-0.5">Readiness &amp; verified asset mix</p>
        </div>
        <span className="text-xl font-bold text-indigo-600 tabular-nums">{score}%</span>
      </div>

      {/* Multi-segment proportional bar */}
      <div
        className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5 my-4"
        aria-label="Portfolio asset breakdown"
      >
        {totalAssets > 0 ? (
          categories.map((cat) => {
            if (cat.count <= 0) return null;
            const widthPct = (cat.count / totalAssets) * 100;
            return (
              <div
                key={cat.key}
                className={`${cat.barColor} h-full transition-all duration-300`}
                style={{ width: `${widthPct}%` }}
                title={`${cat.label}: ${cat.count}`}
              />
            );
          })
        ) : (
          <div className="h-full w-0" />
        )}
      </div>

      {/* 2x2 Category Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        {categories.map((cat) => (
          <div
            key={cat.key}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotColor}`} />
              <span className="text-xs font-medium text-slate-600 truncate">
                {cat.label}
              </span>
            </div>
            {cat.count > 0 ? (
              <span className="text-xs font-bold text-slate-900 tabular-nums">
                {cat.count}
              </span>
            ) : (
              <Link
                to={cat.to}
                className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
              >
                Add +
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
