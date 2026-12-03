export type HoldingId = 'KB' | 'SHINHAN' | 'HANA' | 'WOORI' | 'NH';

export type QuarterId =
  | '2025-1Q'
  | '2025-2Q'
  | '2025-3Q'
  | '2025-4Q'
  | '2026-1Q'
  | '2026-2Q'
  | '2026-3Q';

export type DashboardTab = 'overview' | 'capital' | 'liquidity' | 'assetQuality' | 'comparison' | 'report';

export type CapitalDetailSection = 'tiers' | 'ov1' | 'kics';

export type ComparisonSection = 'summary' | 'overview' | 'capital' | 'kics' | 'liquidity' | 'assetQuality';

export type LiquidityDetailSection = 'ratios' | 'funding' | 'trend';

export type OverviewDetailSection = 'income' | 'balance' | 'subsidiaries';

export type SubsidiaryBasis = 'standalone' | 'ownership';

export type AssetQualityDetailSection = 'npl' | 'creditCost' | 'trend';

export interface QuarterlySnapshot {
  group: HoldingId;
  quarter: QuarterId;
  netIncomeAttrCumEok?: number;
  netIncomeTotalCumEok?: number;
  netIncomeQuarterEok?: number;
  cet1CapitalEok?: number;
  tier1CapitalEok?: number;
  bisCapitalEok?: number;
  totalRwaEok?: number;
  cet1Pct?: number;
  tier1Pct?: number;
  bisPct?: number;
  leverageRatioPct?: number | null;
  totalExposureEok?: number;
  operationalRwaEok?: number;
  marketRwaEok?: number;
  creditRwaEok?: number;
  totalAssetsEok?: number;
  totalLoansEok?: number;
  nplAmountEok?: number;
  nplPct?: number;
  nplCoveragePct?: number;
  roaPct?: number;
  roePct?: number;
  creditBorrowers?: {
    corpEok: number;
    retailEok: number;
    specialEok: number;
    otherEok: number;
    totalCreditEok: number;
  };
  rwaStructure?: {
    label: string;
    items: Array<{
      name: string;
      amountEok: number;
      color: string;
    }>;
  };
  liquidity?: {
    hqlaEok?: number;
    netOutflowEok?: number;
    lcrPct?: number;
    asfEok?: number;
    rsfEok?: number;
    nsfrPct?: number;
  };
  ov1?: {
    creditPureEok: number;
    saCreditEok: number;
    firbEok: number;
    airbEok: number;
    ccrEok: number;
    cvaEok: number;
    equityEok: number;
    ciuEok: number;
    securitizationEok: number;
    threshold250Eok: number;
  };
  incomeStatement?: {
    netInterestEok: number;
    netFeeEok: number;
    nonInterestEok: number;
    totalOperatingRevEok: number;
    gnaEok: number;
    provisionEok: number;
    operatingIncomeEok: number;
    cirPct: number;
    nonInterestSharePct: number;
    nonInterestBreakdown?: {
      netFeeEok: number;
      insuranceEok: number | null;
      securitiesFxDerivEok: number;
      otherOperatingEok: number;
    };
  };
  balanceSheet?: {
    totalAssetsEok: number;
    totalLiabilitiesEok: number;
    totalEquityEok: number;
    controllingEquityEok?: number;
    depositsEok?: number;
    borrowingsAndBondsEok?: number;
  };
  assetQualityDetail?: {
    nonAccrualEok?: number;
    nonAccrualPct?: number;
    bankNplPct?: number;
  };
  sources?: {
    km1?: string;
    ov1?: string;
    balanceSheet?: string;
    incomeStatement?: string;
    assetQuality?: string;
  };
  kics?: Array<{
    name: string;
    type: '생보' | '손보';
    ratioPct: number;
  }>;
  cms2?: {
    govEok: number;
    bankEok: number;
    equityEok: number;
    receivableEok: number;
    corpEok: number;
    retailEok: number;
    specialEok: number;
    realEstateEok: number;
    otherEok: number;
    totalEok: number;
  };
  subsidiaries?: SubsidiaryProfitRaw[];
}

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
  avgRwPct: number;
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

export interface QuarterComparisonMetrics {
  quarter: QuarterId;
  prevQuarter: QuarterId | null;
  current: QuarterlySnapshot | null;
  previous: QuarterlySnapshot | null;
  cet1Pct: number | null;
  cet1DiffQoQBp: number | null;
  bisPct: number | null;
  bisDiffQoQBp: number | null;
  tier1Pct: number | null;
  totalRwaEok: number | null;
  rwaDiffQoQEok: number | null;
  rwaGrowthQoQPct: number | null;
  totalExposureEok: number | null;
  avgRwPct: number | null;
  avgRwDiffQoQPp: number | null;
  netIncomeQuarterEok: number | null;
  netIncomeQoQPct: number | null;
  netIncomeCumEok: number | null;
  roePct: number | null;
  roeDiffQoQPp: number | null;
  roaPct: number | null;
  nplPct: number | null;
  nplDiffQoQBp: number | null;
  nplCoveragePct: number | null;
  totalAssetsEok: number | null;
  totalLoansEok: number | null;
  qoqWaterfall: CapitalWaterfallItem[];
  cet1SeriesUpToQuarter: { quarter: string; cet1Pct: number }[];
  subsidiaryShares: Array<SubsidiaryProfitRaw & { sharePct: number; ownershipPct: number }>;
  nonBankProfitRatioPct: number | null;
}
