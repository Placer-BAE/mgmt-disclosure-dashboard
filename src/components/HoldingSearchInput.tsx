import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { HoldingId, HoldingRawData } from '../types/holding';
import { HoldingLogo } from './HoldingLogo';

interface SearchResultItem {
  key: string;
  holdingId: HoldingId;
  holding: HoldingRawData;
  title: string;
  subtitle: string;
  isSubsidiary: boolean;
}

interface HoldingSearchInputProps {
  holdings: HoldingRawData[];
  onSelectHolding: (id: HoldingId) => void;
  className?: string;
  inputClassName?: string;
}

export function HoldingSearchInput({
  holdings,
  onSelectHolding,
  className = '',
  inputClassName = '',
}: HoldingSearchInputProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();

  const results = useMemo<SearchResultItem[]>(() => {
    const q = trimmed.toLowerCase();
    if (!q) return [];
    const items: SearchResultItem[] = [];

    for (const h of holdings) {
      if (
        h.name.toLowerCase().includes(q) ||
        h.shortName.toLowerCase().includes(q) ||
        h.ticker.toLowerCase().includes(q)
      ) {
        items.push({
          key: `h-${h.id}`,
          holdingId: h.id,
          holding: h,
          title: h.name,
          subtitle: '금융지주',
          isSubsidiary: false,
        });
      }

      for (const sub of h.subsidiaries) {
        if (sub.name.toLowerCase().includes(q) || (sub.note && sub.note.toLowerCase().includes(q))) {
          items.push({
            key: `s-${h.id}-${sub.name}`,
            holdingId: h.id,
            holding: h,
            title: sub.name,
            subtitle: `${h.shortName} 자회사`,
            isSubsidiary: true,
          });
        }
      }
    }
    return items.slice(0, 10);
  }, [holdings, trimmed]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelect = (item: SearchResultItem) => {
    onSelectHolding(item.holdingId);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Search className="h-3.5 w-3.5 text-[#787B86] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            return;
          }
          if (!open || results.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((prev) => (prev + 1) % results.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const target = results[activeIndex] ?? results[0];
            if (target) handleSelect(target);
          }
        }}
        placeholder="금융지주 · 자회사 검색"
        aria-label="금융지주 및 자회사 검색"
        className={`w-full rounded-full bg-[#F0F3FA] pl-9 pr-8 text-xs text-[#131722] placeholder:text-[#787B86] focus:outline-none focus:ring-1 focus:ring-[#131722] ${inputClassName}`}
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setOpen(false);
          }}
          aria-label="검색어 지우기"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787B86] hover:text-[#131722] p-0.5 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && trimmed.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-72 overflow-y-auto rounded-xl border border-[#E0E3EB] bg-white shadow-xl py-1"
        >
          {results.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-[#787B86] text-center">
              검색 결과가 없습니다
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.key}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(item)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors cursor-pointer ${
                  idx === activeIndex ? 'bg-[#F0F3FA]' : 'hover:bg-[#F8F9FD]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <HoldingLogo
                    id={item.holding.id}
                    name={item.holding.shortName}
                    ticker={item.holding.ticker}
                    brandColor={item.holding.brandColor}
                    size="sm"
                  />
                  <span className="text-xs font-semibold text-[#131722] truncate">{item.title}</span>
                </div>
                <span className="text-[11px] text-[#787B86] shrink-0 whitespace-nowrap">
                  {item.subtitle}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
