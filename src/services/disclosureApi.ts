import { HOLDINGS_RAW } from '../data/holdingsRaw';
import type { HoldingRawData } from '../types/holding';

const API_BASE_URL = import.meta.env.VITE_DISCLOSURE_API_BASE_URL?.trim() || '';

export interface DisclosureDataset {
  holdings: HoldingRawData[];
  asOfDate: string;
}

/**
 * 기본 핵심 데이터는 정적 공시 데이터를 즉시 반환하고,
 * 환경변수(VITE_DISCLOSURE_API_BASE_URL)가 설정된 경우 확장 조회 API와 연동합니다.
 */
export async function fetchHoldingDisclosures(): Promise<DisclosureDataset> {
  if (!API_BASE_URL) {
    return {
      holdings: HOLDINGS_RAW,
      asOfDate: '2026-06-30',
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/disclosures/2026-1H`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const payload = (await response.json()) as Partial<DisclosureDataset>;
    if (Array.isArray(payload.holdings) && payload.holdings.length > 0) {
      return {
        holdings: payload.holdings,
        asOfDate: payload.asOfDate ?? '2026-06-30',
      };
    }
  } catch {
    // 확장 API 장애 시에도 검증된 정적 공시 데이터로 정상 렌더링 유지
  }

  return {
    holdings: HOLDINGS_RAW,
    asOfDate: '2026-06-30',
  };
}
