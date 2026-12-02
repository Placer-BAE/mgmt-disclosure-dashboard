import { useEffect, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface InfoPopoverProps {
  title: string;
  items: string[];
  align?: 'left' | 'right';
}

export function InfoPopover({ title, items, align = 'left' }: InfoPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        aria-label={`${title} 안내`}
        aria-expanded={open}
        className={`inline-flex items-center justify-center rounded-full p-0.5 transition-colors cursor-pointer ${
          open ? 'text-[#2962FF] bg-[#F0F3FA]' : 'text-[#787B86] hover:text-[#131722] hover:bg-[#F0F3FA]'
        }`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`max-sm:fixed max-sm:left-4 max-sm:right-4 max-sm:top-20 max-sm:w-auto sm:absolute sm:top-full sm:mt-2 z-40 sm:w-80 rounded-lg border border-[#E0E3EB] bg-white p-3.5 shadow-xl text-left font-normal normal-case ${
            align === 'right' ? 'sm:right-0' : 'sm:left-0'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#F0F3FA]">
            <span className="text-xs font-bold text-[#131722]">{title}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[#787B86] hover:text-[#131722] cursor-pointer"
              aria-label="닫기"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <ul className="space-y-1.5 text-[11px] leading-relaxed text-[#434651]">
            {items.map((item, idx) => (
              <li key={idx} className="flex gap-1.5">
                <span className="text-[#2962FF] shrink-0">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
