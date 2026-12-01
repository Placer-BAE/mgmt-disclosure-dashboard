import type { HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatSignedBp } from '../utils/metrics';

interface SparklineCardProps {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
  isSelected: boolean;
  onSelect: () => void;
}

export function SparklineCard({ raw, qoq, isSelected, onSelect }: SparklineCardProps) {
  const series = qoq.cet1SeriesUpToQuarter.length > 0 ? qoq.cet1SeriesUpToQuarter : raw.cet1Series;
  const values = series.map((s) => s.cet1Pct);
  const minVal = Math.min(...values) - 0.12;
  const maxVal = Math.max(...values) + 0.12;
  const range = maxVal - minVal || 1;

  const width = 220;
  const height = 52;
  const points = series.map((pt, idx) => {
    const x = series.length === 1 ? width / 2 : (idx / (series.length - 1)) * width;
    const y = height - ((pt.cet1Pct - minVal) / range) * (height - 8) - 4;
    return { x, y };
  });

  const linePath =
    points.length === 1
      ? `M0,${points[0].y.toFixed(1)} L${width},${points[0].y.toFixed(1)}`
      : points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  const hasCet1 = qoq.cet1Pct !== null;
  const diffBp = qoq.cet1DiffQoQBp;
  const isPositive = diffBp === null ? true : diffBp >= 0;
  const strokeColor = !hasCet1 ? '#94A3B8' : isPositive ? '#00A870' : '#E5484D';
  const fillId = `spark-fill-${raw.id}-${qoq.quarter}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group w-full text-left rounded-xl border bg-white p-4 transition-all cursor-pointer ${
        isSelected
          ? 'border-blue-600 ring-2 ring-blue-600/15 shadow-sm'
          : 'border-gray-200 hover:border-gray-300 hover:shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: raw.brandColor }}
          >
            {raw.ticker}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 whitespace-nowrap">{raw.shortName}</div>
            <div className="text-[11px] text-gray-400 whitespace-nowrap">CET1 · {qoq.quarter}</div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div
            className={`text-sm font-bold tabular-nums whitespace-nowrap ${
              !hasCet1 ? 'text-gray-400' : isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {hasCet1 ? `${qoq.cet1Pct!.toFixed(2)}%` : '미제공'}
          </div>
          <div
            className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
              diffBp === null ? 'text-gray-400' : isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {diffBp === null ? '전분기 비교없음' : `${isPositive ? '▲' : '▼'} ${formatSignedBp(diffBp)} QoQ`}
          </div>
        </div>
      </div>

      <div className="w-full h-13 overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${fillId})`} />
          <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </button>
  );
}
