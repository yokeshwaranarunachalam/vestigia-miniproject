import React, { useState, useMemo } from 'react';
import { GraduationCap, Plus } from 'lucide-react';

const Y_MIN = 6.0;
const Y_MAX = 10.0;
const TARGET_GPA = 8.5;
const Y_TICKS = [10.0, 9.0, 8.0, 7.0, 6.0];

const CHART_WIDTH = 640;
const CHART_HEIGHT = 260;
const PAD = { top: 44, right: 24, bottom: 38, left: 44 };
const PLOT_W = CHART_WIDTH - PAD.left - PAD.right;
const PLOT_H = CHART_HEIGHT - PAD.top - PAD.bottom;

function clampGpa(val) {
  const num = Number(val);
  if (isNaN(num)) return Y_MIN;
  return Math.min(Y_MAX, Math.max(Y_MIN, num));
}

function mapY(gpa) {
  const clamped = clampGpa(gpa);
  const ratio = (clamped - Y_MIN) / (Y_MAX - Y_MIN);
  return PAD.top + PLOT_H - ratio * PLOT_H;
}

export default function GpaTrajectoryChart({ gpaTrend = [], currentCgpa = null, onAddMarks }) {
  const [rangeFilter, setRangeFilter] = useState('all');
  const [hoveredSem, setHoveredSem] = useState(null);

  const filteredTrend = useMemo(() => {
    const sorted = [...(gpaTrend || [])].sort((a, b) => Number(a.semester) - Number(b.semester));
    if (rangeFilter === 'recent4') {
      return sorted.slice(-4);
    }
    if (rangeFilter === 'first4') {
      return sorted.slice(0, 4);
    }
    return sorted;
  }, [gpaTrend, rangeFilter]);

  const bars = useMemo(() => {
    const count = filteredTrend.length;
    if (count === 0) return [];

    const slotW = PLOT_W / count;
    const barW = Math.min(58, Math.max(28, slotW * 0.42));
    const baselineY = PAD.top + PLOT_H;

    return filteredTrend.map((item, idx) => {
      const cx = PAD.left + slotW * (idx + 0.5);
      const gpaVal = Number(item.gpa) || 0;
      const topY = mapY(gpaVal);
      const barH = Math.max(10, baselineY - topY);

      return {
        semester: item.semester,
        gpa: gpaVal,
        cgpa: item.cgpa != null ? Number(item.cgpa) : null,
        cx,
        x: cx - barW / 2,
        y: topY,
        width: barW,
        height: barH,
      };
    });
  }, [filteredTrend]);

  const targetY = mapY(TARGET_GPA);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">GPA Trajectory by Semester</h2>
          <div className="flex flex-wrap items-center gap-2 mt-0.5">
            <p className="text-xs text-slate-500">
              Calibrated 6.0 – 10.0 bar scale
            </p>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[10px] font-semibold text-emerald-700">
              <span className="w-2.5 border-t-2 border-dashed border-emerald-500 inline-block" />
              Target 8.50
            </span>
          </div>
        </div>

        <select
          aria-label="Semester range filter"
          value={rangeFilter}
          onChange={(e) => setRangeFilter(e.target.value)}
          disabled={gpaTrend.length === 0}
          className="rounded-xl border border-slate-200 text-xs font-medium text-slate-700 bg-slate-50/70 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-50 self-start sm:self-auto"
        >
          <option value="all">All Semesters</option>
          <option value="recent4">Last 4 Semesters</option>
          <option value="first4">First 4 Semesters</option>
        </select>
      </div>

      {bars.length > 0 ? (
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Semester GPA Bar Chart"
          >
            <defs>
              <linearGradient id="vestigiaBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4F46E5" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="vestigiaBarHover" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4338CA" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>

            {/* Calibrated Y-axis gridlines & labels */}
            {Y_TICKS.map((tick) => {
              const y = mapY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={PAD.left}
                    y1={y}
                    x2={CHART_WIDTH - PAD.right}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD.left - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94A3B8"
                    fontSize="11"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Target 8.50 benchmark dashed line */}
            <line
              x1={PAD.left}
              y1={targetY}
              x2={CHART_WIDTH - PAD.right}
              y2={targetY}
              stroke="#10B981"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />

            {/* Bars, score badges & X labels */}
            {bars.map((bar, idx) => {
              const isHovered = hoveredSem === bar.semester;
              const effectiveCgpa =
                bar.cgpa ??
                (idx === bars.length - 1 && currentCgpa != null ? Number(currentCgpa) : null);
              const badgeWidth = effectiveCgpa != null ? 58 : 48;
              const badgeHeight = effectiveCgpa != null ? 30 : 22;
              const badgeY = Math.max(4, bar.y - badgeHeight - 8);

              return (
                <g
                  key={bar.semester}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSem(bar.semester)}
                  onMouseLeave={() => setHoveredSem(null)}
                >
                  {/* Rounded Bar */}
                  <rect
                    x={bar.x}
                    y={bar.y}
                    width={bar.width}
                    height={bar.height}
                    rx="8"
                    fill={isHovered ? 'url(#vestigiaBarHover)' : 'url(#vestigiaBarGradient)'}
                    style={{ transition: 'opacity 150ms ease' }}
                  />

                  {/* Top highlight strip */}
                  <rect
                    x={bar.x + 2}
                    y={bar.y + 1.5}
                    width={Math.max(0, bar.width - 4)}
                    height="3"
                    rx="1.5"
                    fill="#FFFFFF"
                    fillOpacity="0.28"
                  />

                  {/* Floating score badge above bar */}
                  <g>
                    <rect
                      x={bar.cx - badgeWidth / 2}
                      y={badgeY}
                      width={badgeWidth}
                      height={badgeHeight}
                      rx="6"
                      fill={isHovered ? '#312E81' : '#4338CA'}
                    />
                    <text
                      x={bar.cx}
                      y={badgeY + 14}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="600"
                      style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {bar.gpa.toFixed(2)}
                    </text>
                    {effectiveCgpa != null && (
                      <text
                        x={bar.cx}
                        y={badgeY + 25}
                        textAnchor="middle"
                        fill="#C7D2FE"
                        fontSize="9"
                        fontWeight="500"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        CGPA {effectiveCgpa.toFixed(2)}
                      </text>
                    )}
                  </g>

                  {/* X-axis label */}
                  <text
                    x={bar.cx}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fill={isHovered ? '#312E81' : '#64748B'}
                    fontSize="12"
                    fontWeight={isHovered ? '600' : '500'}
                  >
                    Sem {bar.semester}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="h-[250px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
          <GraduationCap className="w-10 h-10 text-slate-300 mb-2.5" />
          <p className="text-sm font-semibold text-slate-700">No semester GPA data yet</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Upload your Semester 1 marksheet to unlock calibrated bar analytics and benchmark tracking.
          </p>
          {onAddMarks && (
            <button
              type="button"
              onClick={onAddMarks}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Semester 1 Marks
            </button>
          )}
        </div>
      )}
    </div>
  );
}
