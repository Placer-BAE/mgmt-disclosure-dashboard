import type { ComputedHoldingMetrics, HoldingRawData } from '../types/holding';

const roundTo = (value: number, decimals: number): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export function computeHoldingMetrics(raw: HoldingRawData): ComputedHoldingMetrics {
  const cet1Pct = roundTo((raw.cet1CapitalEok / raw.totalRwaEok) * 100, 2);
  const tier1Pct = roundTo((raw.tier1CapitalEok / raw.totalRwaEok) * 100, 2);
  const bisPct = roundTo((raw.bisCapitalEok / raw.totalRwaEok) * 100, 2);

  const cet1DiffQuarterBp = Math.round((cet1Pct - raw.prevQuarterCet1Pct) * 100);
  const cet1DiffYearBp = Math.round((cet1Pct - raw.prevYearEndCet1Pct) * 100);

  const rwaDiffYtdEok = raw.totalRwaEok - raw.prevYearEndRwaEok;
  const rwaGrowthYtdPct = roundTo((rwaDiffYtdEok / raw.prevYearEndRwaEok) * 100, 2);
  const rwaDensityPct = roundTo((raw.totalRwaEok / raw.totalAssetsEok) * 100, 2);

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

  const bankSharePct = subsidiaryShares[0]?.sharePct ?? 0;
  const nonBankProfitRatioPct = roundTo(100 - bankSharePct, 1);

  return {
    cet1Pct,
    tier1Pct,
    bisPct,
    cet1DiffQuarterBp,
    cet1DiffYearBp,
    rwaGrowthYtdPct,
    rwaDiffYtdEok,
    rwaDensityPct,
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
  return `${(eok / 10000).toFixed(decimals)}조`;
}

export function formatSignedBp(bp: number): string {
  const prefix = bp > 0 ? '+' : '';
  return `${prefix}${bp} bp`;
}
