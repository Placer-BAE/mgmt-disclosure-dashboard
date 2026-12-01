import { Info } from 'lucide-react';
import type { CapitalWaterfallItem } from '../types/holding';

interface WaterfallChartProps {
  items: CapitalWaterfallItem[];
  title: string;
  subtitle: string;
  onOpenDetail?: (selectedIndex?: number) => void;
}

export function WaterfallChart({ items, title, subtitle, onOpenDetail }: WaterfallChartProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-center items-center text-center min-h-[260px]">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <p className="text-xs text-gray-400 mt-1.5">직전 분기 비교 데이터가 없어 변동 요인을 표시할 수 없습니다.</p>
      </div>
    );
  }

  const baseValues = items.filter((i) => i.type === 'base').map((i) => i.valuePct);
  const minDomain = Math.floor(Math.min(...baseValues) - 1.2);
  const maxDomain = Math.ceil(Math.max(...baseValues) + 1.0);
  const span = maxDomain - minDomain || 1;

  let running = items[0]?.valuePct ?? 0;
  const bars = items.map((item, idx) => {
    if (item.type === 'base') {
      if (idx === 0) running = item.valuePct;
      return {
        ...item,
        startVal: minDomain,
        endVal: item.valuePct,
      };
    }
    const startVal = running;
    const endVal = running + item.valuePct;
    running = endVal;
    return {
      ...item,
      startVal: Math.min(startVal, endVal),
      endVal: Math.max(startVal, endVal),
    };
  });

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>
        {onOpenDetail && (
          <button
            type="button"
            onClick={() => onOpenDetail(0)}
            className="shrink-0 inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Info className="h-3 w-3" />
            상세 설명
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 text-[11px] text-gray-500 mb-2">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-blue-600" /> 기준
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> 증가
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-rose-500" /> 감소
        </span>
      </div>

      <div className="relative h-52 flex items-end justify-between gap-2 pt-8 pb-2 border-b border-gray-100">
        {bars.map((bar, idx) => {
          const low = ((bar.startVal - minDomain) / span) * 100;
          const high = ((bar.endVal - minDomain) / span) * 100;
          const heightPct = Math.max(high - low, 5);

          const colorClass =
            bar.type === 'base'
              ? 'bg-blue-600 group-hover:bg-blue-700'
              : bar.type === 'inc'
                ? 'bg-emerald-500 group-hover:bg-emerald-600'
                : 'bg-rose-500 group-hover:bg-rose-600';

          const valueLabel =
            bar.type === 'base'
              ? `${bar.valuePct.toFixed(2)}%`
              : `${bar.valuePct > 0 ? '+' : ''}${bar.valuePct.toFixed(2)}%p`;

          return (
            <button
              key={bar.label}
              type="button"
              onClick={() => onOpenDetail?.(idx)}
              className="group flex-1 flex flex-col items-center h-full justify-end cursor-pointer focus:outline-none"
              title={`${bar.label}: ${valueLabel} (클릭하여 상세 보기)`}
            >
              <div className="relative w-full h-full flex items-end justify-center">
                <div
                  className="w-full max-w-[44px] flex flex-col items-center transition-transform group-hover:scale-[1.03]"
                  style={{
                    position: 'absolute',
                    bottom: `${Math.max(0, Math.min(82, low))}%`,
                    height: `${Math.min(heightPct, 88)}%`,
                  }}
                >
                  <span className="-mt-5 text-[10.5px] font-semibold tabular-nums text-gray-700 whitespace-nowrap">
                    {valueLabel}
                  </span>
                  <div className={`w-full h-full rounded-t-md ${bar.type !== 'base' ? 'rounded-b-md' : ''} ${colorClass} transition-colors`} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div
        className="grid gap-1 mt-2.5"
        style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}
      >
        {bars.map((bar, idx) => (
          <button
            key={bar.label}
            type="button"
            onClick={() => onOpenDetail?.(idx)}
            className="text-center text-[10.5px] leading-tight font-medium text-gray-600 hover:text-blue-600 break-keep cursor-pointer"
          >
            {bar.label}
          </button>
        ))}
      </div>
    </div>
  );
}
