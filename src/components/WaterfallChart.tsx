import { ChevronRight } from 'lucide-react';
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
      <section className="py-1 flex flex-col justify-center min-h-[240px]">
        <div className="pb-3 border-b border-[#E0E3EB]">
          <h3 className="text-base font-bold text-[#131722] tracking-tight">{title}</h3>
        </div>
        <p className="text-xs text-[#787B86] mt-6">직전 분기 비교 데이터가 없어 변동 요인을 표시할 수 없습니다.</p>
      </section>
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
    <section className="py-1 flex flex-col justify-between">
      <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E0E3EB]">
        <div>
          <h3 className="text-base font-bold text-[#131722] tracking-tight">{title}</h3>
          <p className="text-xs text-[#6A6D78] mt-0.5">{subtitle}</p>
        </div>
        {onOpenDetail && (
          <button
            type="button"
            onClick={() => onOpenDetail(0)}
            className="shrink-0 inline-flex items-center gap-0.5 text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer whitespace-nowrap"
          >
            상세 분석
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-4 text-[11px] text-[#787B86] mt-3 mb-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-[#131722]" /> 기준
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-[#089981]" /> 증가
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-xs bg-[#F23645]" /> 감소
        </span>
      </div>

      <div className="relative h-52 flex items-end justify-between gap-3 pt-8 pb-2 border-b border-[#E0E3EB]">
        {bars.map((bar, idx) => {
          const low = ((bar.startVal - minDomain) / span) * 100;
          const high = ((bar.endVal - minDomain) / span) * 100;
          const heightPct = Math.max(high - low, 5);

          const colorClass =
            bar.type === 'base'
              ? 'bg-[#131722] group-hover:bg-[#2A2E39]'
              : bar.type === 'inc'
                ? 'bg-[#089981] group-hover:bg-[#067A67]'
                : 'bg-[#F23645] group-hover:bg-[#D62839]';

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
                  className="w-full max-w-[46px] flex flex-col items-center"
                  style={{
                    position: 'absolute',
                    bottom: `${Math.max(0, Math.min(82, low))}%`,
                    height: `${Math.min(heightPct, 88)}%`,
                  }}
                >
                  <span className="-mt-5 text-[11px] font-semibold tabular-nums text-[#131722] whitespace-nowrap">
                    {valueLabel}
                  </span>
                  <div className={`w-full h-full rounded-[2px] ${colorClass} transition-colors`} />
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
            className="text-center text-xs font-medium text-[#6A6D78] hover:text-[#131722] break-keep cursor-pointer"
          >
            {bar.label}
          </button>
        ))}
      </div>
    </section>
  );
}
