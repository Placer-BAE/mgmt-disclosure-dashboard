import type { ComputedHoldingMetrics, HoldingRawData } from '../types/holding';
import { formatSignedBp } from '../utils/metrics';

interface SparklineCardProps {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
  isSelected: boolean;
  onSelect: () => void;
}

export function SparklineCard({ raw, metrics, isSelected, onSelect }: SparklineCardProps) {
  const series = raw.cet1Series;
  const values = series.map((s) => s.cet1Pct);
  const minVal = Math.min(...values) - 0.12;
  const maxVal = Math.max(...values) + 0.12;
  const range = maxVal - minVal || 1;

  const width = 220;
  const height = 52;
  const points = series.map((pt, idx) => {
    const x = (idx / Math.max(series.length - 1, 1)) * width;
    const y = height - ((pt.cet1Pct - minVal) / range) * (height - 8) - 4;
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  const isPositive = metrics.cet1DiffQuarterBp >= 0;
  const strokeColor = isPositive ? '#00A870' : '#E5484D';
  const fillId = `spark-fill-${raw.id}`;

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
            <div className="text-[11px] text-gray-400 whitespace-nowrap">CET1 · {raw.disclosureDate.slice(0, 7)}</div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div
            className={`text-sm font-bold tabular-nums whitespace-nowrap ${
              isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {metrics.cet1Pct.toFixed(2)}%
          </div>
          <div
            className={`text-[11px] font-medium tabular-nums whitespace-nowrap ${
              isPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {isPositive ? '▲' : '▼'} {formatSignedBp(metrics.cet1DiffQuarterBp)}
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
