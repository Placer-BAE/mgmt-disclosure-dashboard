import type { CapitalWaterfallItem } from '../types/holding';

interface WaterfallChartProps {
  items: CapitalWaterfallItem[];
  title: string;
  subtitle: string;
}

export function WaterfallChart({ items, title, subtitle }: WaterfallChartProps) {
  const baseValues = items.filter((i) => i.type === 'base').map((i) => i.valuePct);
  const minDomain = Math.floor(Math.min(...baseValues) - 1.5);
  const maxDomain = Math.ceil(Math.max(...baseValues) + 1.2);
  const span = maxDomain - minDomain || 1;

  let running = items[0]?.valuePct ?? 0;
  const bars = items.map((item, idx) => {
    if (item.type === 'base') {
      if (idx === 0) running = item.valuePct;
      return {
        ...item,
        bottomPct: ((item.valuePct - minDomain) / span) * 100,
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
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between gap-2 mb-5">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-gray-500">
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
      </div>

      <div className="relative h-52 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-gray-100">
        {bars.map((bar) => {
          const low = ((bar.startVal - minDomain) / span) * 100;
          const high = ((bar.endVal - minDomain) / span) * 100;
          const heightPct = Math.max(high - low, 4);

          const colorClass =
            bar.type === 'base'
              ? 'bg-blue-600'
              : bar.type === 'inc'
                ? 'bg-emerald-500'
                : 'bg-rose-500';

          const valueLabel =
            bar.type === 'base'
              ? `${bar.valuePct.toFixed(2)}%`
              : `${bar.valuePct > 0 ? '+' : ''}${bar.valuePct.toFixed(2)}%p`;

          return (
            <div key={bar.label} className="flex-1 flex flex-col items-center h-full justify-end">
              <div className="relative w-full h-full flex items-end justify-center">
                <div
                  className="w-full max-w-[44px] flex flex-col items-center"
                  style={{
                    position: 'absolute',
                    bottom: `${Math.max(0, low)}%`,
                    height: `${heightPct}%`,
                  }}
                >
                  <span className=" -mt-5 text-[11px] font-semibold tabular-nums text-gray-700 whitespace-nowrap">
                    {valueLabel}
                  </span>
                  <div className={`w-full h-full rounded-t-md ${bar.type !== 'base' ? 'rounded-b-md' : ''} ${colorClass}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 mt-2.5">
        {bars.map((bar) => (
          <div key={bar.label} className="flex-1 text-center text-[11px] font-medium text-gray-500 truncate">
            {bar.label}
          </div>
        ))}
      </div>
    </div>
  );
}
