export type HoldingId = 'KB' | 'SHINHAN' | 'HANA' | 'WOORI' | 'NH';

export type DashboardTab = 'overview' | 'capital' | 'profitability' | 'assetQuality' | 'comparison';

export interface SubsidiaryProfitRaw {
  name: string;
  profitEok: number;
  note?: string;
  color: string;
}

export interface CreditBorrowerRaw {
  name: string;
  detail: string;
  amountEok: number;
  color: string;
}

export interface SubsidiaryRwaRaw {
  name: string;
  detail: string;
  amountEok: number;
  color: string;
}

export interface CapitalWaterfallItem {
  label: string;
  valuePct: number;
  type: 'base' | 'inc' | 'dec';
}

export interface HoldingRawData {
  id: HoldingId;
  ticker: string;
  name: string;
  shortName: string;
  brandColor: string;
  disclosureDate: string;
  reportTitle: string;
  totalAssetsEok: number;
  totalLoansEok: number;
  nplAmountEok: number;
  allowanceEok: number;
  nplCoveragePct: number;
  bankNplPct?: number;
  creditCostLabel: string;
  netIncomeAttrEok: number;
  netIncomeTotalEok: number;
  netIncomePrev1HEok: number;
  roePct: number;
  roaPct: number;
  roeNote: string;
  cet1CapitalEok: number;
  tier1CapitalEok: number;
  bisCapitalEok: number;
  leverageRatioPct: number;
  totalRwaEok: number;
  prevYearEndRwaEok: number;
  prevQuarterRwaEok: number;
  prevYearEndCet1Pct: number;
  prevQuarterCet1Pct: number;
  cet1Series: { quarter: string; cet1Pct: number }[];
  rwaByRisk: {
    creditEok: number;
    operationalEok: number;
    marketEok: number;
  };
  creditBorrowers: CreditBorrowerRaw[];
  rwaStructure: {
    label: string;
    items: SubsidiaryRwaRaw[];
  };
  subsidiaries: SubsidiaryProfitRaw[];
  waterfall: CapitalWaterfallItem[];
  capitalNotes: {
    highlight: string;
    bufferInfo: string;
    leverageInfo: string;
  };
}

export interface ComputedHoldingMetrics {
  cet1Pct: number;
  tier1Pct: number;
  bisPct: number;
  cet1DiffQuarterBp: number;
  cet1DiffYearBp: number;
  rwaGrowthYtdPct: number;
  rwaDiffYtdEok: number;
  rwaDensityPct: number;
  nplPct: number;
  netIncomeYoYPct: number;
  cet1Surplus13Eok: number;
  cet1Surplus13Bp: number;
  riskShares: {
    creditPct: number;
    operationalPct: number;
    marketPct: number;
  };
  borrowerShares: Array<CreditBorrowerRaw & { sharePct: number }>;
  rwaStructureShares: Array<SubsidiaryRwaRaw & { sharePct: number }>;
  subsidiaryShares: Array<SubsidiaryProfitRaw & { sharePct: number }>;
  nonBankProfitRatioPct: number;
}
