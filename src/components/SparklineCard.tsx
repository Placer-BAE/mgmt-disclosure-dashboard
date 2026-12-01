import type { HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatSignedBp } from '../utils/metrics';

interface SparklineCardProps {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
  isSelected: boolean;
  onSelect: () => void;
}

export function SparklineCard({ raw, qoq, isSelected, onSelect }: SparklineCardProps) {
  const hasCet1 = qoq.cet1Pct !== null;
  const diffBp = qoq.cet1DiffQoQBp;
  const isPositive = diffBp === null ? true : diffBp >= 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group w-full text-left rounded-lg px-3.5 py-3 transition-colors cursor-pointer border ${
        isSelected
          ? 'bg-[#F0F3FA] border-[#131722]'
          : 'bg-white border-[#E0E3EB] hover:bg-[#F8F9FD] hover:border-[#D1D4DC]'
      }`}
    >
      <div className="flex items-center gap-2.5 mb-2">
        <span
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
          style={{ backgroundColor: raw.brandColor }}
        >
          {raw.ticker}
        </span>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[#131722] truncate">{raw.shortName}</div>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[17px] font-bold tabular-nums text-[#131722] tracking-tight">
          {hasCet1 ? `${qoq.cet1Pct!.toFixed(2)}%` : '-'}
        </span>
        <span
          className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
            diffBp === null ? 'text-[#787B86]' : isPositive ? 'text-[#089981]' : 'text-[#F23645]'
          }`}
        >
          {diffBp === null ? '비교없음' : formatSignedBp(diffBp)}
        </span>
      </div>
    </button>
  );
}
