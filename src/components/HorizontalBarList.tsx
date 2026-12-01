export interface BarListItem {
  name: string;
  detail?: string;
  valueLabel: string;
  sharePct: number;
  color: string;
}

interface HorizontalBarListProps {
  title: string;
  subtitle?: string;
  badgeText?: string;
  items: BarListItem[];
}

export function HorizontalBarList({ title, subtitle, badgeText, items }: HorizontalBarListProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {badgeText && (
          <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600 whitespace-nowrap">
            {badgeText}
          </span>
        )}
      </div>

      <div className="space-y-3.5">
        {items.map((item) => (
          <div key={item.name}>
            <div className="flex items-start justify-between gap-2 text-xs mb-1.5">
              <div className="min-w-0">
                <div className="font-semibold text-gray-800">{item.name}</div>
                {item.detail && <div className="text-[11px] text-gray-400 mt-0.5 leading-snug">{item.detail}</div>}
              </div>
              <div className="shrink-0 tabular-nums font-semibold text-gray-900 whitespace-nowrap text-right">
                {item.valueLabel}
                <span className="ml-1 text-[11px] font-normal text-gray-500">({item.sharePct.toFixed(1)}%)</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, item.sharePct))}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
