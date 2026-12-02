import { useState } from 'react';
import type { HoldingId } from '../types/holding';

const LOGO_PATHS: Record<HoldingId, string> = {
  KB: '/logos/kb.png',
  SHINHAN: '/logos/shinhan.png',
  HANA: '/logos/hana.png',
  WOORI: '/logos/woori.png',
  NH: '/logos/nh.png',
};

interface HoldingLogoProps {
  id: HoldingId;
  ticker: string;
  name: string;
  brandColor: string;
  size?: 'sm' | 'md';
}

export function HoldingLogo({ id, ticker, name, brandColor, size = 'sm' }: HoldingLogoProps) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'md' ? 'h-7 w-7' : 'h-6 w-6';

  if (failed) {
    return (
      <span
        className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white`}
        style={{ backgroundColor: brandColor }}
      >
        {ticker}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full overflow-hidden bg-white border border-[#E0E3EB]/80`}
    >
      <img
        src={LOGO_PATHS[id]}
        alt={`${name} 로고`}
        className="h-full w-full object-contain p-[2px]"
        onError={() => setFailed(true)}
      />
    </span>
  );
}
