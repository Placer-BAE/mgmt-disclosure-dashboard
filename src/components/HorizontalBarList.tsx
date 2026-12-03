import type { ReactNode } from 'react';
import { formatFixed } from '../utils/metrics';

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
  headerRight?: ReactNode;
  items: BarListItem[];
}

export function HorizontalBarList({
  title,
  subtitle,
  badgeText,
  headerRight,
  items,
}: HorizontalBarListProps) {
  return (
    <section className="py-1">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E0E3EB]">
        <div>
          <h3 className="text-base font-bold text-[#131722] tracking-tight">{title}</h3>
          {subtitle && <p className="text-xs text-[#6A6D78] mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {headerRight}
          {badgeText && (
            <span className="shrink-0 text-xs font-semibold text-[#6A6D78] tabular-nums whitespace-nowrap">
              {badgeText}
            </span>
          )}
        </div>
      </div>

      <div className="divide-y divide-[#F0F3FA]">
        {items.map((item) => (
          <div key={item.name} className="py-3 hover:bg-[#F8F9FD] transition-colors px-1 -mx-1 rounded">
            <div className="flex items-baseline justify-between gap-3 text-[13px] mb-1.5">
              <div className="min-w-0">
                <span className="font-semibold text-[#131722]">{item.name}</span>
                {item.detail && <span className="ml-2 text-xs text-[#787B86]">{item.detail}</span>}
              </div>
              <div className="shrink-0 tabular-nums font-semibold text-[#131722] whitespace-nowrap text-right">
                {item.valueLabel}
                <span className="ml-1.5 text-xs font-normal text-[#787B86]">{formatFixed(item.sharePct, 1)}%</span>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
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
    </section>
  );
}
