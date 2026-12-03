import quarterlySeriesJson from '../data/quarterlySeries.json';
import type {
  CapitalWaterfallItem,
  ComputedHoldingMetrics,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
  QuarterId,
  QuarterlySnapshot,
  SubsidiaryBasis,
} from '../types/holding';

export const QUARTER_ORDER: QuarterId[] = [
  '2025-1Q',
  '2025-2Q',
  '2025-3Q',
  '2025-4Q',
  '2026-1Q',
  '2026-2Q',
  '2026-3Q',
];

export const QUARTER_LABELS: Record<QuarterId, string> = {
  '2025-1Q': '2025년 1분기 (3월말)',
  '2025-2Q': '2025년 2분기 (6월말)',
  '2025-3Q': '2025년 3분기 (9월말)',
  '2025-4Q': '2025년 4분기 (12월말)',
  '2026-1Q': '2026년 1분기 (3월말)',
  '2026-2Q': '2026년 2분기 (6월말)',
  '2026-3Q': '2026년 3분기 (9월말)',
};

const SERIES_DATA = quarterlySeriesJson as unknown as Record<
  HoldingId,
  Partial<Record<QuarterId, QuarterlySnapshot>>
>;

export function roundHalfUp(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * factor + 1e-9)) / factor;
}

export function formatFixed(value: number, decimals = 1): string {
  return roundHalfUp(value, decimals).toFixed(decimals);
}

const roundTo = (value: number, decimals: number): number => roundHalfUp(value, decimals);

export function getPreviousQuarter(quarter: QuarterId): QuarterId | null {
  const idx = QUARTER_ORDER.indexOf(quarter);
  return idx > 0 ? QUARTER_ORDER[idx - 1] : null;
}

/**
 * 각 금융지주 공식 경영공시 기준 자회사 지주 보유 지분율(%)
 * (명시되지 않은 완전자회사는 100%)
 */
export function getSubsidiaryOwnershipPct(
  holdingId: HoldingId,
  quarter: QuarterId,
  subName: string,
): number {
  if (holdingId === 'NH') {
    if (subName === 'NH투자증권') return 60.25; // 총발행주식수 기준 (의결권 기준 63.33%)
    if (subName === 'NH-Amundi자산운용') return 60.0;
  }
  if (holdingId === 'SHINHAN') {
    if (subName === '제주은행') return 64.01;
    if (subName === '신한EZ손해보험') return 91.72;
  }
  if (holdingId === 'WOORI') {
    if (subName === '동양생명보험') {
      if (quarter === '2026-3Q') return 100.0; // 2026년 8월 완전자회사화 완료
      if (quarter === '2026-2Q') return 77.9;
      return 75.34; // 2025년 7월 편입 당시 지분율
    }
  }
  return 100.0;
}

export function computeQuarterComparison(
  holdingId: HoldingId,
  quarter: QuarterId,
  subsidiaryBasis: SubsidiaryBasis = 'standalone',
): QuarterComparisonMetrics {
  const groupSeries = SERIES_DATA[holdingId] ?? {};
  const prevQuarter = getPreviousQuarter(quarter);
  const current = groupSeries[quarter] ?? null;
  const previous = prevQuarter ? groupSeries[prevQuarter] ?? null : null;

  const cet1Pct = current?.cet1Pct ?? null;
  const prevCet1 = previous?.cet1Pct ?? null;
  const cet1DiffQoQBp =
    cet1Pct !== null && prevCet1 !== null ? Math.round((cet1Pct - prevCet1) * 100) : null;

  const bisPct = current?.bisPct ?? null;
  const prevBis = previous?.bisPct ?? null;
  const bisDiffQoQBp =
    bisPct !== null && prevBis !== null ? Math.round((bisPct - prevBis) * 100) : null;

  const tier1Pct = current?.tier1Pct ?? null;

  const totalRwaEok = current?.totalRwaEok ?? null;
  const prevRwa = previous?.totalRwaEok ?? null;
  const rwaDiffQoQEok =
    totalRwaEok !== null && prevRwa !== null ? Math.round(totalRwaEok - prevRwa) : null;
  const rwaGrowthQoQPct =
    rwaDiffQoQEok !== null && prevRwa && prevRwa > 0
      ? roundTo((rwaDiffQoQEok / prevRwa) * 100, 2)
      : null;

  const totalAssetsEok = current?.totalAssetsEok ?? null;
  const totalExposureEok = current?.totalExposureEok ?? null;
  const prevExposure = previous?.totalExposureEok ?? null;
  const avgRwPct =
    totalRwaEok !== null && totalExposureEok && totalExposureEok > 0
      ? roundTo((totalRwaEok / totalExposureEok) * 100, 2)
      : null;
  const prevAvgRw =
    prevRwa !== null && prevExposure && prevExposure > 0
      ? roundTo((prevRwa / prevExposure) * 100, 2)
      : null;
  const avgRwDiffQoQPp =
    avgRwPct !== null && prevAvgRw !== null ? roundTo(avgRwPct - prevAvgRw, 2) : null;

  const netIncomeQuarterEok = current?.netIncomeQuarterEok ?? null;
  const prevNiQ = previous?.netIncomeQuarterEok ?? null;
  const netIncomeQoQPct =
    netIncomeQuarterEok !== null && prevNiQ !== null && prevNiQ !== 0
      ? roundTo(((netIncomeQuarterEok - prevNiQ) / Math.abs(prevNiQ)) * 100, 1)
      : null;

  const roePct = current?.roePct ?? null;
  const prevRoe = previous?.roePct ?? null;
  const roeDiffQoQPp = roePct !== null && prevRoe !== null ? roundTo(roePct - prevRoe, 2) : null;

  const nplPct = current?.nplPct ?? null;
  const prevNpl = previous?.nplPct ?? null;
  const nplDiffQoQBp =
    nplPct !== null && prevNpl !== null ? Math.round((nplPct - prevNpl) * 100) : null;

  // 정확한 수학적 항등식 기반 전분기 대비 CET1 브리지:
  // (C_t/R_t - C_{t-1}/R_{t-1}) = (C_t - C_{t-1})/R_{t-1} + (C_t/R_t - C_t/R_{t-1})
  const qoqWaterfall: CapitalWaterfallItem[] = [];
  if (
    cet1Pct !== null &&
    prevCet1 !== null &&
    current?.cet1CapitalEok &&
    previous?.cet1CapitalEok &&
    totalRwaEok &&
    prevRwa
  ) {
    const capEffect = roundTo(((current.cet1CapitalEok - previous.cet1CapitalEok) / prevRwa) * 100, 2);
    const rwaEffect = roundTo((current.cet1CapitalEok / totalRwaEok - current.cet1CapitalEok / prevRwa) * 100, 2);
    qoqWaterfall.push(
      { label: prevQuarter!.replace('20', "'"), valuePct: prevCet1, type: 'base' },
      { label: '보통주자본', valuePct: capEffect, type: capEffect >= 0 ? 'inc' : 'dec' },
      { label: 'RWA 변동', valuePct: rwaEffect, type: rwaEffect >= 0 ? 'inc' : 'dec' },
      { label: quarter.replace('20', "'"), valuePct: cet1Pct, type: 'base' },
    );
  }

  const targetIdx = QUARTER_ORDER.indexOf(quarter);
  const cet1SeriesUpToQuarter = QUARTER_ORDER.slice(0, targetIdx + 1)
    .map((q) => {
      const snap = groupSeries[q];
      return snap?.cet1Pct !== undefined
        ? { quarter: q.replace('20', ''), cet1Pct: snap.cet1Pct }
        : null;
    })
    .filter((x): x is { quarter: string; cet1Pct: number } => x !== null);

  const rawSubs = current?.subsidiaries ?? [];
  const adjustedSubs = rawSubs.map((item) => {
    const ownershipPct = getSubsidiaryOwnershipPct(holdingId, quarter, item.name);
    const profitEok =
      subsidiaryBasis === 'ownership'
        ? Math.round((item.profitEok * ownershipPct) / 100)
        : item.profitEok;
    return {
      ...item,
      profitEok,
      ownershipPct,
    };
  });
  const positiveSubSum = adjustedSubs.reduce(
    (acc, item) => acc + (item.profitEok > 0 ? item.profitEok : 0),
    0,
  );
  const subsidiaryShares = adjustedSubs.map((item) => ({
    ...item,
    sharePct:
      item.profitEok > 0 && positiveSubSum > 0
        ? roundTo((item.profitEok / positiveSubSum) * 100, 1)
        : 0,
  }));
  const positiveBankSum = adjustedSubs.reduce(
    (acc, item) =>
      item.profitEok > 0 && item.name.includes('은행') && !item.name.includes('저축은행')
        ? acc + item.profitEok
        : acc,
    0,
  );
  const nonBankProfitRatioPct =
    positiveSubSum > 0
      ? roundTo(((positiveSubSum - positiveBankSum) / positiveSubSum) * 100, 1)
      : null;

  return {
    quarter,
    prevQuarter,
    current,
    previous,
    cet1Pct,
    cet1DiffQoQBp,
    bisPct,
    bisDiffQoQBp,
    tier1Pct,
    totalRwaEok,
    rwaDiffQoQEok,
    rwaGrowthQoQPct,
    totalExposureEok,
    avgRwPct,
    avgRwDiffQoQPp,
    netIncomeQuarterEok,
    netIncomeQoQPct,
    netIncomeCumEok: current?.netIncomeAttrCumEok ?? null,
    roePct,
    roeDiffQoQPp,
    roaPct: current?.roaPct ?? null,
    nplPct,
    nplDiffQoQBp,
    nplCoveragePct: current?.nplCoveragePct ?? null,
    totalAssetsEok,
    totalLoansEok: current?.totalLoansEok ?? null,
    qoqWaterfall,
    cet1SeriesUpToQuarter,
    subsidiaryShares,
    nonBankProfitRatioPct,
  };
}

export function computeHoldingMetrics(raw: HoldingRawData): ComputedHoldingMetrics {
  const cet1Pct = roundTo((raw.cet1CapitalEok / raw.totalRwaEok) * 100, 2);
  const tier1Pct = roundTo((raw.tier1CapitalEok / raw.totalRwaEok) * 100, 2);
  const bisPct = roundTo((raw.bisCapitalEok / raw.totalRwaEok) * 100, 2);

  const cet1DiffQuarterBp = Math.round((cet1Pct - raw.prevQuarterCet1Pct) * 100);
  const cet1DiffYearBp = Math.round((cet1Pct - raw.prevYearEndCet1Pct) * 100);

  const rwaDiffYtdEok = raw.totalRwaEok - raw.prevYearEndRwaEok;
  const rwaGrowthYtdPct = roundTo((rwaDiffYtdEok / raw.prevYearEndRwaEok) * 100, 2);
  const impliedExposureEok = raw.leverageRatioPct > 0 ? raw.tier1CapitalEok / (raw.leverageRatioPct / 100) : raw.totalAssetsEok;
  const avgRwPct = roundTo((raw.totalRwaEok / impliedExposureEok) * 100, 2);

  const nplPct = roundTo((raw.nplAmountEok / raw.totalLoansEok) * 100, 2);
  const netIncomeYoYPct = roundTo(
    ((raw.netIncomeAttrEok - raw.netIncomePrev1HEok) / raw.netIncomePrev1HEok) * 100,
    1,
  );

  const cet1Target13Eok = raw.totalRwaEok * 0.13;
  const cet1Surplus13Eok = Math.round(raw.cet1CapitalEok - cet1Target13Eok);
  const cet1Surplus13Bp = Math.round((cet1Pct - 13.0) * 100);

  const riskShares = {
    creditPct: roundTo((raw.rwaByRisk.creditEok / raw.totalRwaEok) * 100, 1),
    operationalPct: roundTo((raw.rwaByRisk.operationalEok / raw.totalRwaEok) * 100, 1),
    marketPct: roundTo((raw.rwaByRisk.marketEok / raw.totalRwaEok) * 100, 1),
  };

  const borrowerSum = raw.creditBorrowers.reduce((acc, item) => acc + item.amountEok, 0);
  const borrowerShares = raw.creditBorrowers.map((item) => ({
    ...item,
    sharePct: borrowerSum > 0 ? roundTo((item.amountEok / borrowerSum) * 100, 1) : 0,
  }));

  const rwaStructureShares = raw.rwaStructure.items.map((item) => ({
    ...item,
    sharePct: roundTo((item.amountEok / raw.totalRwaEok) * 100, 1),
  }));

  const positiveSubSum = raw.subsidiaries.reduce(
    (acc, item) => acc + (item.profitEok > 0 ? item.profitEok : 0),
    0,
  );
  const subsidiaryShares = raw.subsidiaries.map((item) => ({
    ...item,
    sharePct:
      item.profitEok > 0 && positiveSubSum > 0
        ? roundTo((item.profitEok / positiveSubSum) * 100, 1)
        : 0,
  }));

  const positiveBankSum = raw.subsidiaries.reduce(
    (acc, item) =>
      item.profitEok > 0 && item.name.includes('은행') && !item.name.includes('저축은행')
        ? acc + item.profitEok
        : acc,
    0,
  );
  const nonBankProfitRatioPct =
    positiveSubSum > 0
      ? roundTo(((positiveSubSum - positiveBankSum) / positiveSubSum) * 100, 1)
      : 0;

  return {
    cet1Pct,
    tier1Pct,
    bisPct,
    cet1DiffQuarterBp,
    cet1DiffYearBp,
    rwaGrowthYtdPct,
    rwaDiffYtdEok,
    avgRwPct,
    nplPct,
    netIncomeYoYPct,
    cet1Surplus13Eok,
    cet1Surplus13Bp,
    riskShares,
    borrowerShares,
    rwaStructureShares,
    subsidiaryShares,
    nonBankProfitRatioPct,
  };
}

export function formatEok(eok: number): string {
  const sign = eok < 0 ? '-' : '';
  const abs = Math.abs(Math.round(eok));
  const jo = Math.floor(abs / 10000);
  const rem = abs % 10000;
  if (jo > 0) {
    return `${sign}${jo.toLocaleString('ko-KR')}조 ${rem.toLocaleString('ko-KR')}억`;
  }
  return `${sign}${rem.toLocaleString('ko-KR')}억`;
}

export function formatJo(eok: number, decimals = 1): string {
  return `${formatFixed(eok / 10000, decimals)}조`;
}

export function formatSignedBp(bp: number): string {
  const prefix = bp > 0 ? '+' : '';
  return `${prefix}${bp} bp`;
}
