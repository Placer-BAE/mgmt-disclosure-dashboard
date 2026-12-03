import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { AssetQualityDetailView } from './components/AssetQualityDetailView';
import { CapitalDetailView } from './components/CapitalDetailView';
import { Cet1DetailModal } from './components/Cet1DetailModal';
import { DisclosureChatWidget } from './components/DisclosureChatWidget';
import { HoldingLogo } from './components/HoldingLogo';
import { HoldingReportView } from './components/HoldingReportView';
import { HoldingSearchInput } from './components/HoldingSearchInput';
import { HorizontalBarList } from './components/HorizontalBarList';
import { InfoPopover } from './components/InfoPopover';
import { LiquidityDetailView } from './components/LiquidityDetailView';
import { MetricsGlossary } from './components/MetricsGlossary';
import { OverviewDetailView } from './components/OverviewDetailView';
import { PeerComparisonTable } from './components/PeerComparisonTable';
import { TrendAreaChart } from './components/TrendAreaChart';
import { WaterfallChart } from './components/WaterfallChart';
import { HOLDINGS_RAW } from './data/holdingsRaw';
import quarterlySeriesData from './data/quarterlySeries.json';
import { fetchHoldingDisclosures } from './services/disclosureApi';
import type {
  ComparisonSection,
  DashboardTab,
  HoldingId,
  HoldingRawData,
  QuarterId,
  QuarterlySnapshot,
  SubsidiaryBasis,
} from './types/holding';
import {
  computeHoldingMetrics,
  computeQuarterComparison,
  formatEok,
  formatFixed,
  formatSignedBp,
  QUARTER_LABELS,
  QUARTER_ORDER,
} from './utils/metrics';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
const QUARTERLY_SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: '경영개요' },
  { id: 'capital', label: '자본적정성' },
  { id: 'liquidity', label: '유동성' },
  { id: 'assetQuality', label: '자산건전성' },
  { id: 'comparison', label: '5대 지주 비교' },
  { id: 'report', label: '지주별 리포트' },
];

const QUARTER_OPTIONS = [...QUARTER_ORDER].reverse();

export function App() {
  const [holdings, setHoldings] = useState<HoldingRawData[]>(HOLDINGS_RAW);
  const [selectedQuarter, setSelectedQuarter] = useState<QuarterId>(
    QUARTER_ORDER[QUARTER_ORDER.length - 1],
  );
  const [selectedId, setSelectedId] = useState<HoldingId>('KB');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [comparisonSection, setComparisonSection] = useState<ComparisonSection>('summary');
  const [subsidiaryBasis, setSubsidiaryBasis] = useState<SubsidiaryBasis>('standalone');
  const [cet1DetailIdx, setCet1DetailIdx] = useState<number | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const holdingRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    let active = true;
    fetchHoldingDisclosures().then((dataset) => {
      if (!active) return;
      setHoldings(dataset.holdings);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeTab]);

  useEffect(() => {
    holdingRefs.current[selectedId]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selectedId]);

  const computedList = useMemo(
    () =>
      holdings.map((raw) => ({
        raw,
        metrics: computeHoldingMetrics(raw),
        qoq: computeQuarterComparison(raw.id, selectedQuarter, subsidiaryBasis),
      })),
    [holdings, selectedQuarter, subsidiaryBasis],
  );

  const filteredList = computedList;

  const current = useMemo(
    () => computedList.find((item) => item.raw.id === selectedId) ?? computedList[0],
    [computedList, selectedId],
  );

  const { raw, metrics, qoq } = current;

  const handleSelectHolding = (id: HoldingId) => {
    setSelectedId(id);
    setCet1DetailIdx(null);
  };

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setComparisonSection('summary');
    setCet1DetailIdx(null);
  };

  const handleSelectQuarter = (quarter: QuarterId) => {
    setSelectedQuarter(quarter);
    setCet1DetailIdx(null);
  };

  const rwaCreditEok = qoq.current?.creditRwaEok ?? (selectedQuarter === '2026-2Q' ? raw.rwaByRisk.creditEok : null);
  const rwaOpEok = qoq.current?.operationalRwaEok ?? (selectedQuarter === '2026-2Q' ? raw.rwaByRisk.operationalEok : null);
  const rwaMktEok = qoq.current?.marketRwaEok ?? (selectedQuarter === '2026-2Q' ? raw.rwaByRisk.marketEok : null);
  const rwaTotalForShare = qoq.totalRwaEok ?? raw.totalRwaEok;

  const riskBarItems =
    rwaCreditEok !== null && rwaOpEok !== null && rwaMktEok !== null
      ? [
          {
            name: '신용리스크 RWA',
            valueLabel: formatEok(rwaCreditEok),
            sharePct: Math.round((rwaCreditEok / rwaTotalForShare) * 1000) / 10,
            color: '#2962FF',
          },
          {
            name: '운영리스크 RWA',
            valueLabel: formatEok(rwaOpEok),
            sharePct: Math.round((rwaOpEok / rwaTotalForShare) * 1000) / 10,
            color: '#131722',
          },
          {
            name: '시장리스크 RWA',
            valueLabel: formatEok(rwaMktEok),
            sharePct: Math.round((rwaMktEok / rwaTotalForShare) * 1000) / 10,
            color: '#089981',
          },
        ]
      : [];

  return (
    <div className="min-h-screen bg-white text-[#131722]">
      {/* TradingView-style minimal flat top bar */}
      <header className="border-b border-[#E0E3EB] bg-white sticky top-0 z-30">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 xl:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <span className="text-[17px] font-extrabold tracking-tight text-[#131722] whitespace-nowrap">
              금융지주 경영공시
            </span>

            <HoldingSearchInput
              holdings={holdings}
              onSelectHolding={handleSelectHolding}
              className="hidden md:block w-72"
              inputClassName="py-1.5"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F3FA] px-3.5 py-1.5 text-xs font-medium text-[#131722] hover:bg-[#E0E3EB]/70 transition-colors">
              <Calendar className="h-3.5 w-3.5 text-[#6A6D78]" />
              <select
                value={selectedQuarter}
                onChange={(e) => handleSelectQuarter(e.target.value as QuarterId)}
                className="bg-transparent text-xs font-semibold text-[#131722] focus:outline-none cursor-pointer"
                aria-label="기준 분기 선택"
              >
                {QUARTER_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {QUARTER_LABELS[q]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1400px] px-3.5 sm:px-6 xl:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
        {/* Editorial Hero Title + Tab Pill Navigation */}
        <section className="space-y-3 sm:space-y-4">
          <div className="text-[11px] sm:text-xs font-medium text-[#787B86]">
            경영공시 <span className="mx-1">/</span> 5대 금융지주 <span className="mx-1">/</span> {QUARTER_LABELS[selectedQuarter]}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
            <h1 className="text-[24px] sm:text-[34px] font-bold tracking-tight text-[#131722] leading-tight">
              국내 금융지주 경영공시
            </h1>
            <HoldingSearchInput
              holdings={holdings}
              onSelectHolding={handleSelectHolding}
              className="md:hidden w-full"
              inputClassName="py-2"
            />
          </div>

          <div className="relative -mx-3.5 sm:mx-0">
            <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 px-3.5 pr-10 sm:px-0">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`shrink-0 rounded-full px-3.5 sm:px-4 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                      active ? 'bg-[#131722] text-white' : 'text-[#131722] hover:bg-[#F0F3FA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-1 w-9 bg-gradient-to-l from-white via-white/80 to-transparent sm:hidden"
            />
          </div>
        </section>

        {/* Compact 5-Holding Selector Buttons (공통 선택 바) */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="relative -mx-3.5 sm:mx-0">
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar px-3.5 pr-10 sm:px-0 pb-0.5 sm:pb-0">
              {filteredList.map((item) => {
                const selected = item.raw.id === raw.id;
                const showCet1 = activeTab === 'capital' && item.qoq.cet1Pct !== null;
                return (
                  <button
                    key={item.raw.id}
                    ref={(el) => {
                      holdingRefs.current[item.raw.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectHolding(item.raw.id)}
                    className={`shrink-0 inline-flex items-center gap-2 rounded-lg border px-3 sm:px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#131722] bg-[#F0F3FA] text-[#131722]'
                        : 'border-[#E0E3EB] bg-white text-[#434651] hover:border-[#B2B5BE] hover:bg-[#F8F9FD]'
                    }`}
                  >
                    <HoldingLogo
                      id={item.raw.id}
                      name={item.raw.shortName}
                      ticker={item.raw.ticker}
                      brandColor={item.raw.brandColor}
                      size="sm"
                    />
                    <span className="whitespace-nowrap">{item.raw.shortName}</span>
                    {showCet1 && (
                      <span className="ml-0.5 tabular-nums text-xs font-bold text-[#2962FF]">
                        {formatFixed(item.qoq.cet1Pct!, 2)}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 bottom-0.5 w-9 bg-gradient-to-l from-white via-white/80 to-transparent sm:hidden"
            />
          </div>
          {activeTab === 'capital' && (
            <span className="text-[11px] font-medium text-[#787B86] shrink-0">
              표시 CET1 기준: {QUARTER_LABELS[selectedQuarter]}
            </span>
          )}
        </section>

        {/* Tab Content (중복 0%) */}
        <main key={`${raw.id}-${selectedQuarter}-${activeTab}`} className="space-y-10">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 md:divide-x md:divide-[#E0E3EB] py-3 border-y border-[#E0E3EB]">
                <MetricItem
                  label="지배주주 연결순이익"
                  value={qoq.netIncomeCumEok !== null ? formatEok(qoq.netIncomeCumEok) : '미제공'}
                  sub={
                    selectedQuarter.endsWith('-1Q')
                      ? qoq.current?.netIncomeTotalCumEok
                        ? `연결 총순익 ${formatEok(qoq.current.netIncomeTotalCumEok)}`
                        : '1분기 연결 기준'
                      : qoq.netIncomeQuarterEok !== null
                        ? `당분기 연결 순증 +${formatEok(qoq.netIncomeQuarterEok)}`
                        : '공시 기준 누적'
                  }
                  positive={qoq.netIncomeCumEok !== null ? qoq.netIncomeCumEok >= 0 : undefined}
                />
                <MetricItem
                  label="연결 총자산"
                  value={qoq.totalAssetsEok !== null ? formatEok(qoq.totalAssetsEok) : '미제공'}
                  sub={
                    qoq.totalAssetsEok !== null && qoq.previous?.totalAssetsEok
                      ? `전분기 대비 ${qoq.totalAssetsEok - qoq.previous.totalAssetsEok >= 0 ? '+' : ''}${formatEok(qoq.totalAssetsEok - qoq.previous.totalAssetsEok)}`
                      : '연결재무상태표 기준'
                  }
                />
                <MetricItem
                  label="ROE (연환산)"
                  value={qoq.roePct !== null ? `${formatFixed(qoq.roePct, 2)}%` : '미제공'}
                  sub={
                    qoq.roeDiffQoQPp !== null
                      ? `전분기 대비 ${qoq.roeDiffQoQPp > 0 ? '+' : ''}${formatFixed(qoq.roeDiffQoQPp, 2)}%p`
                      : '연환산 기준'
                  }
                  positive={qoq.roeDiffQoQPp !== null ? qoq.roeDiffQoQPp >= 0 : undefined}
                />
                <MetricItem
                  label="비은행 이익 기여도"
                  value={
                    qoq.nonBankProfitRatioPct !== null
                      ? `${formatFixed(qoq.nonBankProfitRatioPct, 1)}%`
                      : '미제공'
                  }
                  sub={`${selectedQuarter} · ${subsidiaryBasis === 'ownership' ? '지분율 반영' : '별도 100%'}`}
                />
              </div>

              {/* 선택 지주 연결 손익 · 재무구조 요약 */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#131722]">
                      {raw.shortName} 연결 손익 · 수익성 ({selectedQuarter})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('comparison');
                        setComparisonSection('overview');
                      }}
                      className="text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer"
                    >
                      5대 지주 비교 →
                    </button>
                  </div>
                  {qoq.current?.incomeStatement ? (
                    <dl className="divide-y divide-[#F0F3FA] text-xs">
                      {[
                        ['순이자이익', formatEok(qoq.current.incomeStatement.netInterestEok)],
                        ['순수수료이익', formatEok(qoq.current.incomeStatement.netFeeEok)],
                        [
                          '순비이자이익 (비중)',
                          `${formatEok(qoq.current.incomeStatement.nonInterestEok)} (${formatFixed(qoq.current.incomeStatement.nonInterestSharePct, 1)}%)`,
                        ],
                        ['총영업이익', formatEok(qoq.current.incomeStatement.totalOperatingRevEok)],
                        [
                          '일반관리비 (CIR)',
                          `${formatEok(qoq.current.incomeStatement.gnaEok)} (${formatFixed(qoq.current.incomeStatement.cirPct, 1)}%)`,
                        ],
                        ['신용손실충당금전입액', formatEok(qoq.current.incomeStatement.provisionEok)],
                        ['영업이익', formatEok(qoq.current.incomeStatement.operatingIncomeEok)],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between py-2">
                          <dt className="text-[#6A6D78]">{k}</dt>
                          <dd className="font-semibold tabular-nums text-[#131722]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-xs text-[#787B86] py-2">해당 분기 연결 손익계산서 세부 내역이 없습니다.</p>
                  )}
                </section>

                <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#131722]">
                      {raw.shortName} 연결 재무상태표 요약 ({selectedQuarter})
                    </h3>
                    <span className="text-[11px] text-[#787B86]">기말 기준</span>
                  </div>
                  {qoq.current?.balanceSheet ? (
                    <dl className="divide-y divide-[#F0F3FA] text-xs">
                      {[
                        ['연결 총자산', formatEok(qoq.current.balanceSheet.totalAssetsEok)],
                        ['연결 총부채', formatEok(qoq.current.balanceSheet.totalLiabilitiesEok)],
                        ['연결 자본총계', formatEok(qoq.current.balanceSheet.totalEquityEok)],
                        [
                          '예수부채',
                          qoq.current.balanceSheet.depositsEok
                            ? formatEok(qoq.current.balanceSheet.depositsEok)
                            : '-',
                        ],
                        [
                          '자기자본비율',
                          `${formatFixed((qoq.current.balanceSheet.totalEquityEok / qoq.current.balanceSheet.totalAssetsEok) * 100, 2)}%`,
                        ],
                      ].map(([k, v]) => (
                        <div key={k} className="flex justify-between py-2">
                          <dt className="text-[#6A6D78]">{k}</dt>
                          <dd className="font-semibold tabular-nums text-[#131722]">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-xs text-[#787B86] py-2">해당 분기 연결 재무상태표 세부 내역이 없습니다.</p>
                  )}
                </section>
              </div>

              <HorizontalBarList
                title={`${raw.name} 자회사별 당기순이익 (${selectedQuarter})`}
                subtitle={`${QUARTER_LABELS[selectedQuarter]} 누적 · ${
                  subsidiaryBasis === 'ownership' ? '지주 보유 지분율 반영' : '자회사 별도 100% 기준'
                }`}
                badgeText={
                  qoq.netIncomeCumEok !== null
                    ? `지배순익 ${formatEok(qoq.netIncomeCumEok)}`
                    : undefined
                }
                headerRight={
                  <div
                    role="group"
                    aria-label="자회사 순이익 산출 기준"
                    className="inline-flex rounded-full bg-[#F0F3FA] p-0.5 text-[11px] font-semibold"
                  >
                    <button
                      type="button"
                      onClick={() => setSubsidiaryBasis('standalone')}
                      className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                        subsidiaryBasis === 'standalone'
                          ? 'bg-[#131722] text-white'
                          : 'text-[#6A6D78] hover:text-[#131722]'
                      }`}
                    >
                      별도 100%
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubsidiaryBasis('ownership')}
                      className={`rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                        subsidiaryBasis === 'ownership'
                          ? 'bg-[#131722] text-white'
                          : 'text-[#6A6D78] hover:text-[#131722]'
                      }`}
                    >
                      지분율 반영
                    </button>
                  </div>
                }
                items={qoq.subsidiaryShares.map((sub) => ({
                  name: sub.name,
                  detail:
                    subsidiaryBasis === 'ownership' && sub.ownershipPct < 100
                      ? `${sub.note ? `${sub.note} · ` : ''}지분 ${formatFixed(sub.ownershipPct, 2)}%`
                      : sub.note,
                  valueLabel: formatEok(sub.profitEok),
                  sharePct: sub.sharePct,
                  color: sub.color,
                }))}
              />
            </div>
          )}

          {activeTab === 'capital' && (
            <div className="space-y-8">
              <TrendAreaChart
                raw={raw}
                selectedQuarter={selectedQuarter}
                onSelectQuarter={handleSelectQuarter}
              />

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-y-6 md:divide-x md:divide-[#E0E3EB] py-3 border-b border-[#E0E3EB]">
                    <MetricItem
                      label={`보통주자본 (${selectedQuarter})`}
                      value={qoq.current?.cet1CapitalEok ? formatEok(qoq.current.cet1CapitalEok) : '미제공'}
                      sub={qoq.cet1Pct !== null ? `CET1 비율 ${formatFixed(qoq.cet1Pct, 2)}%` : '-'}
                      positive
                    />
                    <MetricItem
                      label="기본자본 (Tier 1)"
                      value={qoq.current?.tier1CapitalEok ? formatEok(qoq.current.tier1CapitalEok) : '미제공'}
                      sub={qoq.tier1Pct !== null ? `기본자본비율 ${formatFixed(qoq.tier1Pct, 2)}%` : '-'}
                    />
                    <MetricItem
                      label="총자본 (BIS)"
                      value={qoq.current?.bisCapitalEok ? formatEok(qoq.current.bisCapitalEok) : '미제공'}
                      sub={qoq.bisPct !== null ? `총자본비율 ${formatFixed(qoq.bisPct, 2)}%` : '-'}
                    />
                    <MetricItem
                      label="바젤Ⅲ 레버리지비율"
                      value={
                        qoq.current?.leverageRatioPct !== undefined && qoq.current?.leverageRatioPct !== null
                          ? `${formatFixed(qoq.current.leverageRatioPct, 2)}%`
                          : '미제공'
                      }
                      sub="기본자본 ÷ 총익스포저"
                    />
                    <MetricItem
                      label="평균 RW"
                      value={qoq.avgRwPct !== null ? `${formatFixed(qoq.avgRwPct, 2)}%` : '미제공'}
                      sub={
                        qoq.avgRwDiffQoQPp !== null
                          ? `총RWA ÷ 총익스포저 (QoQ ${qoq.avgRwDiffQoQPp > 0 ? '+' : ''}${formatFixed(qoq.avgRwDiffQoQPp, 2)}%p)`
                          : '총RWA ÷ 바젤Ⅲ 총익스포저'
                      }
                    />
                  </div>

                  {/* Row 1: CET1 브리지 + 선택 지주 자본 계층 구성 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <WaterfallChart
                      title="전분기 대비 CET1 브리지"
                      subtitle={qoq.prevQuarter ? `${qoq.prevQuarter} → ${selectedQuarter} 변동` : '최초 분기'}
                      items={qoq.qoqWaterfall}
                      onOpenDetail={(idx) => setCet1DetailIdx(idx ?? 0)}
                    />
                    {qoq.current?.cet1CapitalEok &&
                    qoq.current?.tier1CapitalEok &&
                    qoq.current?.bisCapitalEok ? (
                      <HorizontalBarList
                        title={`${raw.shortName} 자기자본 계층 구성 (${selectedQuarter})`}
                        subtitle={`총자본 ${formatEok(qoq.current.bisCapitalEok)} · 보통주자본(CET1) · 기타기본자본(AT1) · 보완자본(Tier2)`}
                        badgeText={qoq.bisPct !== null ? `BIS ${formatFixed(qoq.bisPct, 2)}%` : '바젤Ⅲ'}
                        items={[
                          {
                            name: '보통주자본 (CET1)',
                            detail: qoq.cet1Pct !== null ? `CET1 비율 ${formatFixed(qoq.cet1Pct, 2)}%` : undefined,
                            valueLabel: formatEok(qoq.current.cet1CapitalEok),
                            sharePct:
                              Math.round((qoq.current.cet1CapitalEok / qoq.current.bisCapitalEok) * 1000) / 10,
                            color: '#2962FF',
                          },
                          {
                            name: '기타기본자본 (AT1)',
                            detail: '신종자본증권 등 (Tier1 − CET1)',
                            valueLabel: formatEok(qoq.current.tier1CapitalEok - qoq.current.cet1CapitalEok),
                            sharePct:
                              Math.round(
                                ((qoq.current.tier1CapitalEok - qoq.current.cet1CapitalEok) /
                                  qoq.current.bisCapitalEok) *
                                  1000,
                              ) / 10,
                            color: '#089981',
                          },
                          {
                            name: '보완자본 (Tier2)',
                            detail: '후순위채 등 (BIS − Tier1)',
                            valueLabel: formatEok(qoq.current.bisCapitalEok - qoq.current.tier1CapitalEok),
                            sharePct:
                              Math.round(
                                ((qoq.current.bisCapitalEok - qoq.current.tier1CapitalEok) /
                                  qoq.current.bisCapitalEok) *
                                  1000,
                              ) / 10,
                            color: '#8B5CF6',
                          },
                        ]}
                      />
                    ) : (
                      <section className="py-1 flex flex-col justify-center">
                        <div className="pb-3 border-b border-[#E0E3EB]">
                          <h3 className="text-base font-bold text-[#131722]">
                            {raw.shortName} 자기자본 계층 구성 ({selectedQuarter})
                          </h3>
                        </div>
                        <p className="text-xs text-[#787B86] mt-6">해당 분기 자본 계층 공시 내역이 없습니다.</p>
                      </section>
                    )}
                  </div>

                  {/* Row 2: 리스크 유형별 RWA + 신용 RWA 세부 산출 내역 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    {riskBarItems.length > 0 ? (
                      <HorizontalBarList
                        title={`리스크 유형별 RWA (${selectedQuarter})`}
                        subtitle={`총 RWA ${formatEok(rwaTotalForShare)}${qoq.avgRwPct ? ` · 평균 RW ${formatFixed(qoq.avgRwPct, 2)}%` : ''}`}
                        badgeText="신용·시장·운영"
                        items={riskBarItems}
                      />
                    ) : (
                      <section className="py-1 flex flex-col justify-center">
                        <div className="pb-3 border-b border-[#E0E3EB]">
                          <h3 className="text-base font-bold text-[#131722]">리스크 유형별 RWA ({selectedQuarter})</h3>
                        </div>
                        <p className="text-xs text-[#787B86] mt-6">해당 분기 리스크별 세부 RWA가 추출되지 않았습니다.</p>
                      </section>
                    )}

                    {qoq.current?.cms2 ? (
                      <HorizontalBarList
                        title={`신용 RWA 세부 산출 내역 (${selectedQuarter})`}
                        subtitle={`신용 RWA 합계 ${formatEok(qoq.current.cms2.totalEok)} · 신용리스크 표준방법과 내부등급법의 비교 기준`}
                        items={[
                          {
                            name: '기업',
                            valueLabel: formatEok(qoq.current.cms2.corpEok),
                            sharePct: Math.round((qoq.current.cms2.corpEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#2962FF',
                          },
                          {
                            name: '소매',
                            valueLabel: formatEok(qoq.current.cms2.retailEok),
                            sharePct: Math.round((qoq.current.cms2.retailEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#089981',
                          },
                          {
                            name: '기타',
                            valueLabel: formatEok(qoq.current.cms2.otherEok),
                            sharePct: Math.round((qoq.current.cms2.otherEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#6A6D78',
                          },
                          {
                            name: '주식',
                            valueLabel: formatEok(qoq.current.cms2.equityEok),
                            sharePct: Math.round((qoq.current.cms2.equityEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#F59E0B',
                          },
                          {
                            name: '특수금융',
                            detail:
                              qoq.current.cms2.realEstateEok > 0
                                ? qoq.current.cms2.realEstateEok > qoq.current.cms2.specialEok
                                  ? `수익창출·상업용 부동산 ${formatEok(qoq.current.cms2.realEstateEok)} (원본 공시 기준 표기)`
                                  : `수익창출·상업용 부동산 ${formatEok(qoq.current.cms2.realEstateEok)} 포함`
                                : undefined,
                            valueLabel: formatEok(qoq.current.cms2.specialEok),
                            sharePct: Math.round((qoq.current.cms2.specialEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#8B5CF6',
                          },
                          {
                            name: '은행 · 기타 금융기관',
                            valueLabel: formatEok(qoq.current.cms2.bankEok),
                            sharePct: Math.round((qoq.current.cms2.bankEok / qoq.current.cms2.totalEok) * 1000) / 10,
                            color: '#0EA5E9',
                          },
                          {
                            name: '정부 · 적격매출채권',
                            detail: `정부 ${formatEok(qoq.current.cms2.govEok)}${qoq.current.cms2.receivableEok > 0 ? ` · 적격매출채권 ${formatEok(qoq.current.cms2.receivableEok)}` : ''}`,
                            valueLabel: formatEok(qoq.current.cms2.govEok + qoq.current.cms2.receivableEok),
                            sharePct:
                              Math.round(
                                ((qoq.current.cms2.govEok + qoq.current.cms2.receivableEok) /
                                  qoq.current.cms2.totalEok) *
                                  1000,
                              ) / 10,
                            color: '#94A3B8',
                          },
                        ]}
                      />
                    ) : (
                      <section className="py-1 flex flex-col justify-center">
                        <div className="pb-3 border-b border-[#E0E3EB]">
                          <h3 className="text-base font-bold text-[#131722]">
                            신용 RWA 세부 산출 내역 ({selectedQuarter})
                          </h3>
                        </div>
                        <p className="text-xs text-[#787B86] mt-6">
                          해당 분기 신용 RWA 세부 공시 표가 제공되지 않았습니다.
                        </p>
                      </section>
                    )}
                  </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {qoq.current?.creditBorrowers ? (
                  <HorizontalBarList
                    title={`신용 RWA 차주·포트폴리오별 분해 (${selectedQuarter})`}
                    subtitle={`신용 RWA 합계 ${formatEok(qoq.current.creditBorrowers.totalCreditEok)} 원`}
                    items={[
                      {
                        name: '기업 익스포저',
                        valueLabel: formatEok(qoq.current.creditBorrowers.corpEok),
                        sharePct:
                          Math.round(
                            (qoq.current.creditBorrowers.corpEok /
                              qoq.current.creditBorrowers.totalCreditEok) *
                              1000,
                          ) / 10,
                        color: '#2962FF',
                      },
                      {
                        name: '기타·집합투자·주식·정부·금융',
                        valueLabel: formatEok(qoq.current.creditBorrowers.otherEok),
                        sharePct:
                          Math.round(
                            (qoq.current.creditBorrowers.otherEok /
                              qoq.current.creditBorrowers.totalCreditEok) *
                              1000,
                          ) / 10,
                        color: '#F59E0B',
                      },
                      {
                        name: '소매(가계) 익스포저',
                        valueLabel: formatEok(qoq.current.creditBorrowers.retailEok),
                        sharePct:
                          Math.round(
                            (qoq.current.creditBorrowers.retailEok /
                              qoq.current.creditBorrowers.totalCreditEok) *
                              1000,
                          ) / 10,
                        color: '#089981',
                      },
                      {
                        name: '특수금융 익스포저',
                        valueLabel: formatEok(qoq.current.creditBorrowers.specialEok),
                        sharePct:
                          Math.round(
                            (qoq.current.creditBorrowers.specialEok /
                              qoq.current.creditBorrowers.totalCreditEok) *
                              1000,
                          ) / 10,
                        color: '#8B5CF6',
                      },
                    ]}
                  />
                ) : (
                  <section className="py-1 flex flex-col justify-center">
                    <div className="pb-3 border-b border-[#E0E3EB]">
                      <h3 className="text-base font-bold text-[#131722]">
                        신용 RWA 차주·포트폴리오별 분해 ({selectedQuarter})
                      </h3>
                    </div>
                    <p className="text-xs text-[#787B86] mt-6">
                      해당 분기 차주별 신용 RWA 공시 표가 제공되지 않았습니다.
                    </p>
                  </section>
                )}

                {qoq.current?.rwaStructure && qoq.totalRwaEok ? (
                  <HorizontalBarList
                    title={`은행 vs 비은행·모형별 RWA 구조 (${selectedQuarter})`}
                    subtitle={qoq.current.rwaStructure.label}
                    items={qoq.current.rwaStructure.items.map((item) => ({
                      name: item.name,
                      valueLabel: formatEok(item.amountEok),
                      sharePct: Math.round((item.amountEok / qoq.totalRwaEok!) * 1000) / 10,
                      color: item.color,
                    }))}
                  />
                ) : (
                  <section className="py-1 flex flex-col justify-center">
                    <div className="pb-3 border-b border-[#E0E3EB]">
                      <h3 className="text-base font-bold text-[#131722]">
                        은행 vs 비은행·모형별 RWA 구조 ({selectedQuarter})
                      </h3>
                    </div>
                    <p className="text-xs text-[#787B86] mt-6">
                      해당 분기 은행자회사별 RWA 공시 표가 제공되지 않았습니다.
                    </p>
                  </section>
                )}
              </div>

              {/* 선택 지주 보험자회사 K-ICS 요약 */}
              <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[#131722]">
                      {raw.shortName} 보험자회사 K-ICS 지급여력비율 ({selectedQuarter})
                    </h3>
                    <InfoPopover
                      title="K-ICS 지급여력비율 안내"
                      items={[
                        'K-ICS = 가용자본 ÷ 요구자본 × 100 (법정 최소 100%, 당국 권고 130%).',
                        '5대 지주 전체 보험사 비교 및 7개 분기 추이는 [5대 지주 비교 > 보험 K-ICS 비교]에서 확인하실 수 있습니다.',
                      ]}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('comparison');
                      setComparisonSection('kics');
                    }}
                    className="text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer shrink-0"
                  >
                    5대 지주 비교 보기 →
                  </button>
                </div>

                {qoq.current?.kics && qoq.current.kics.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {qoq.current.kics.map((ins) => {
                      const prevIns = qoq.previous?.kics?.find((p) => p.name === ins.name);
                      const diff = prevIns ? ins.ratioPct - prevIns.ratioPct : null;
                      const buffer = ins.ratioPct - 130;
                      const barPct = Math.min(100, (ins.ratioPct / 400) * 100);
                      return (
                        <div key={ins.name} className="rounded-lg bg-[#F8F9FD] border border-[#F0F3FA] p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-bold text-[#131722]">{ins.name}</span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  ins.type === '생보'
                                    ? 'bg-[#FDF2F8] text-[#DB2777]'
                                    : 'bg-[#ECFDF5] text-[#059669]'
                                }`}
                              >
                                {ins.type}
                              </span>
                            </div>
                            <span className="text-base font-bold tabular-nums text-[#131722]">
                              {formatFixed(ins.ratioPct, 2)}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#E0E3EB]/70 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${barPct}%`,
                                backgroundColor:
                                  ins.ratioPct >= 150 ? '#089981' : ins.ratioPct >= 130 ? '#2962FF' : '#F23645',
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] tabular-nums text-[#6A6D78]">
                            <span>권고(130%) 대비 {buffer >= 0 ? '+' : ''}{formatFixed(buffer, 1)}%p</span>
                            {diff !== null && (
                              <span className={diff >= 0 ? 'text-[#089981] font-medium' : 'text-[#F23645] font-medium'}>
                                QoQ {diff > 0 ? '+' : ''}{formatFixed(diff, 2)}%p
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#787B86]">해당 분기 보험자회사 K-ICS 공시 내역이 없습니다.</p>
                )}
              </section>
            </div>
          )}

          {activeTab === 'liquidity' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 md:divide-x md:divide-[#E0E3EB] py-3 border-y border-[#E0E3EB]">
                    <MetricItem
                      label="유동성커버리지비율 (LCR)"
                      value={
                        qoq.current?.liquidity?.lcrPct !== undefined
                          ? `${formatFixed(qoq.current.liquidity.lcrPct, 2)}%`
                          : '미제공'
                      }
                      sub={(() => {
                        const cur = qoq.current?.liquidity?.lcrPct;
                        const prev = qoq.previous?.liquidity?.lcrPct;
                        if (cur !== undefined && prev !== undefined) {
                          const d = cur - prev;
                          return `규제 100% · QoQ ${d > 0 ? '+' : ''}${formatFixed(d, 2)}%p`;
                        }
                        return '고유동성자산 ÷ 순유출 (규제 100%)';
                      })()}
                      positive={
                        qoq.current?.liquidity?.lcrPct !== undefined
                          ? qoq.current.liquidity.lcrPct >= 100
                          : undefined
                      }
                    />
                    <MetricItem
                      label="순안정자금조달비율 (NSFR)"
                      value={
                        qoq.current?.liquidity?.nsfrPct !== undefined
                          ? `${formatFixed(qoq.current.liquidity.nsfrPct, 2)}%`
                          : '미제공'
                      }
                      sub={(() => {
                        const cur = qoq.current?.liquidity?.nsfrPct;
                        const prev = qoq.previous?.liquidity?.nsfrPct;
                        if (cur !== undefined && prev !== undefined) {
                          const d = cur - prev;
                          return `규제 100% · QoQ ${d > 0 ? '+' : ''}${formatFixed(d, 2)}%p`;
                        }
                        return '안정자금가용 ÷ 조달필요 (규제 100%)';
                      })()}
                      positive={
                        qoq.current?.liquidity?.nsfrPct !== undefined
                          ? qoq.current.liquidity.nsfrPct >= 100
                          : undefined
                      }
                    />
                    <MetricItem
                      label="예수금 조달 비중"
                      value={(() => {
                        const bs = qoq.current?.balanceSheet;
                        if (bs?.depositsEok && bs.totalLiabilitiesEok > 0) {
                          return `${formatFixed((bs.depositsEok / bs.totalLiabilitiesEok) * 100, 1)}%`;
                        }
                        return '미제공';
                      })()}
                      sub={
                        qoq.current?.balanceSheet?.depositsEok
                          ? `예수부채 ${formatEok(qoq.current.balanceSheet.depositsEok)}`
                          : '예수부채 ÷ 연결 총부채'
                      }
                    />
                    <MetricItem
                      label="연결 예대비율"
                      value={(() => {
                        const dep = qoq.current?.balanceSheet?.depositsEok;
                        if (qoq.totalLoansEok && dep && dep > 0) {
                          return `${formatFixed((qoq.totalLoansEok / dep) * 100, 1)}%`;
                        }
                        return '미제공';
                      })()}
                      sub="연결 총여신 ÷ 예수부채"
                    />
                  </div>

                  {/* 선택 지주 단일 심층: 자금조달 구조 + 7분기 유동성 추이 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-[#131722]">
                            {raw.shortName} 자금조달 및 유동성 버퍼 ({selectedQuarter})
                          </h3>
                          <InfoPopover
                            title="유동성 · 조달 구조 안내"
                            items={[
                              '예수부채는 핵심 저원가·안정 조달원이며, 차입·사채는 시장성 자금조달 비중을 나타냅니다.',
                              'LCR은 분기 중 일평균·월말 평균 산출 기준이 적용되어 표기된 고유동성자산 ÷ 순현금유출 단순 계산치와 소폭 차이가 날 수 있습니다.',
                              '차입·사채가 별도 공시되지 않는 경우(우리금융 등) 보험계약·기타부채 항목에 합산 표기됩니다.',
                            ]}
                          />
                        </div>
                        <span className="text-[11px] text-[#787B86]">연결 기준</span>
                      </div>

                      {(() => {
                        const bs = qoq.current?.balanceSheet;
                        const liab = bs?.totalLiabilitiesEok ?? 0;
                        const dep = bs?.depositsEok ?? 0;
                        const mkt = bs?.borrowingsAndBondsEok ?? 0;
                        const other = Math.max(0, liab - dep - mkt);
                        const depPct = liab > 0 ? (dep / liab) * 100 : 0;
                        const mktPct = liab > 0 ? (mkt / liab) * 100 : 0;
                        const otherPct = liab > 0 ? (other / liab) * 100 : 0;

                        return (
                          <div className="space-y-3">
                            {[
                              { label: '예수부채 (핵심 예금)', val: dep, pct: depPct, color: '#089981' },
                              { label: '차입부채 · 사채 (시장성)', val: mkt, pct: mktPct, color: '#2962FF' },
                              { label: '보험계약 · 기타부채', val: other, pct: otherPct, color: '#94A3B8' },
                            ].map((item) => (
                              <div key={item.label} className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-[#6A6D78]">{item.label}</span>
                                  <span className="tabular-nums font-semibold text-[#131722]">
                                    {item.val > 0 ? `${formatEok(item.val)} (${formatFixed(item.pct, 1)}%)` : '미제공'}
                                  </span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                                  />
                                </div>
                              </div>
                            ))}

                            {bs && !bs.borrowingsAndBondsEok && (
                              <p className="text-[11px] text-[#787B86]">
                                ※ 차입부채·사채가 공시 요약표에 별도 구분되지 않아 보험계약·기타부채에 합산 표기되었습니다.
                              </p>
                            )}

                            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#F0F3FA] text-xs">
                              <div>
                                <div className="text-[#787B86]">고유동성자산</div>
                                <div className="mt-0.5 font-bold tabular-nums text-[#131722]">
                                  {qoq.current?.liquidity?.hqlaEok
                                    ? formatEok(qoq.current.liquidity.hqlaEok)
                                    : '미제공'}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#787B86]">안정자금가용 (ASF)</div>
                                <div className="mt-0.5 font-bold tabular-nums text-[#131722]">
                                  {qoq.current?.liquidity?.asfEok
                                    ? formatEok(qoq.current.liquidity.asfEok)
                                    : '미제공'}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </section>

                    <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-sm font-bold text-[#131722]">
                          {raw.shortName} 분기별 유동성 추이 (7개 분기)
                        </h3>
                        <span className="text-[11px] text-[#787B86]">LCR · NSFR · 규제 100%</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-[#E0E3EB] text-[11px] text-[#787B86]">
                              <th className="py-1.5">분기</th>
                              <th className="py-1.5 text-right">LCR</th>
                              <th className="py-1.5 text-right">NSFR</th>
                              <th className="py-1.5 text-right">고유동성자산</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0F3FA]">
                            {QUARTER_ORDER.map((q) => {
                              const liq = QUARTERLY_SERIES[raw.id]?.[q]?.liquidity;
                              const isSel = q === selectedQuarter;
                              return (
                                <tr
                                  key={q}
                                  onClick={() => handleSelectQuarter(q)}
                                  className={`cursor-pointer ${
                                    isSel ? 'bg-[#F0F3FA]/80 font-bold text-[#131722]' : 'hover:bg-[#F8F9FD] text-[#434651]'
                                  }`}
                                >
                                  <td className="py-1.5 tabular-nums">{q}</td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {liq?.lcrPct !== undefined ? `${formatFixed(liq.lcrPct, 2)}%` : '-'}
                                  </td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {liq?.nsfrPct !== undefined ? `${formatFixed(liq.nsfrPct, 2)}%` : '-'}
                                  </td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {liq?.hqlaEok ? formatEok(liq.hqlaEok) : '-'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('comparison');
                    setComparisonSection('liquidity');
                  }}
                  className="text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer"
                >
                  5대 지주 유동성 비교표 보기 →
                </button>
              </div>
            </div>
          )}

          {activeTab === 'assetQuality' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 md:divide-x md:divide-[#E0E3EB] py-3 border-y border-[#E0E3EB]">
                    <MetricItem
                      label={`연결 총여신 (${selectedQuarter})`}
                      value={qoq.totalLoansEok !== null ? formatEok(qoq.totalLoansEok) : '미제공'}
                      sub={
                        qoq.totalLoansEok !== null && qoq.totalAssetsEok
                          ? `총자산 대비 ${formatFixed((qoq.totalLoansEok / qoq.totalAssetsEok) * 100, 1)}%`
                          : '-'
                      }
                    />
                    <MetricItem
                      label="고정이하여신비율 (NPL)"
                      value={qoq.nplPct !== null ? `${formatFixed(qoq.nplPct, 2)}%` : '미제공'}
                      sub={
                        qoq.nplDiffQoQBp !== null
                          ? `전분기 대비 ${formatSignedBp(qoq.nplDiffQoQBp)}`
                          : '-'
                      }
                      positive={qoq.nplDiffQoQBp !== null ? qoq.nplDiffQoQBp <= 0 : undefined}
                    />
                    <MetricItem
                      label="대손충당금 적립률"
                      value={qoq.nplCoveragePct !== null ? `${formatFixed(qoq.nplCoveragePct, 2)}%` : '미제공'}
                      sub={qoq.current?.nplAmountEok ? `NPL ${formatEok(qoq.current.nplAmountEok)}` : '-'}
                      positive={qoq.nplCoveragePct !== null ? qoq.nplCoveragePct >= 100 : undefined}
                    />
                    <MetricItem
                      label="신용손실충당금전입액"
                      value={
                        qoq.current?.incomeStatement?.provisionEok !== undefined
                          ? formatEok(qoq.current.incomeStatement.provisionEok)
                          : '미제공'
                      }
                      sub={(() => {
                        const prov = qoq.current?.incomeStatement?.provisionEok;
                        const loans = qoq.totalLoansEok;
                        if (prov !== undefined && loans && loans > 0) {
                          const ann = selectedQuarter.endsWith('-1Q')
                            ? 4
                            : selectedQuarter.endsWith('-2Q')
                              ? 2
                              : selectedQuarter.endsWith('-3Q')
                                ? 4 / 3
                                : 1;
                          return `연환산 CCR ${formatFixed(((prov * ann) / loans) * 10000, 1)} bp`;
                        }
                        return '연결 누적 기준';
                      })()}
                    />
                  </div>

                  {/* 선택 지주 단일 심층: 그룹 vs 주력 은행 NPL + 7분기 추이 */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-[#131722]">
                            {raw.shortName} 그룹 vs 주력 은행 건전성 ({selectedQuarter})
                          </h3>
                          <InfoPopover
                            title="자산건전성 지표 기준"
                            items={[
                              '그룹(연결) NPL에는 카드·캐피탈·신탁·증권 등 비은행 자회사 여신이 포함됩니다.',
                              '대손충당금 적립률은 5대 지주 공통(대손준비금 제외, 총 대손충당금 ÷ NPL) 기준입니다.',
                            ]}
                          />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#6A6D78]">그룹 연결 NPL 비율</span>
                            <span className="font-bold tabular-nums text-[#131722]">
                              {qoq.nplPct !== null ? `${formatFixed(qoq.nplPct, 2)}%` : '미제공'}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#131722]"
                              style={{
                                width: `${qoq.nplPct !== null ? Math.min(100, (qoq.nplPct / 1.4) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#6A6D78]">주력 은행 별도 NPL 비율</span>
                            <span className="font-semibold tabular-nums text-[#089981]">
                              {qoq.current?.assetQualityDetail?.bankNplPct !== undefined
                                ? `${formatFixed(qoq.current.assetQualityDetail.bankNplPct, 2)}%`
                                : '미제공'}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#089981]"
                              style={{
                                width: `${
                                  qoq.current?.assetQualityDetail?.bankNplPct !== undefined
                                    ? Math.min(100, (qoq.current.assetQualityDetail.bankNplPct / 1.4) * 100)
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#F0F3FA] text-xs">
                          <div>
                            <div className="text-[#787B86]">고정이하여신 (NPL)</div>
                            <div className="mt-0.5 font-bold tabular-nums text-[#131722]">
                              {qoq.current?.nplAmountEok ? formatEok(qoq.current.nplAmountEok) : '미제공'}
                            </div>
                          </div>
                          <div>
                            <div className="text-[#787B86]">무수익여신</div>
                            <div className="mt-0.5 font-bold tabular-nums text-[#131722]">
                              {qoq.current?.assetQualityDetail?.nonAccrualEok
                                ? formatEok(qoq.current.assetQualityDetail.nonAccrualEok)
                                : '미제공'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-sm font-bold text-[#131722]">
                          {raw.shortName} 분기별 건전성 추이 (7개 분기)
                        </h3>
                        <span className="text-[11px] text-[#787B86]">NPL · 적립률</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-[#E0E3EB] text-[11px] text-[#787B86]">
                              <th className="py-1.5">분기</th>
                              <th className="py-1.5 text-right">NPL 비율</th>
                              <th className="py-1.5 text-right">적립률</th>
                              <th className="py-1.5 text-right">충당금전입</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0F3FA]">
                            {QUARTER_ORDER.map((q) => {
                              const s = QUARTERLY_SERIES[raw.id]?.[q];
                              const isSel = q === selectedQuarter;
                              return (
                                <tr
                                  key={q}
                                  onClick={() => handleSelectQuarter(q)}
                                  className={`cursor-pointer ${
                                    isSel ? 'bg-[#F0F3FA]/80 font-bold text-[#131722]' : 'hover:bg-[#F8F9FD] text-[#434651]'
                                  }`}
                                >
                                  <td className="py-1.5 tabular-nums">{q}</td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {s?.nplPct !== undefined ? `${formatFixed(s.nplPct, 2)}%` : '-'}
                                  </td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {s?.nplCoveragePct !== undefined ? `${formatFixed(s.nplCoveragePct, 1)}%` : '-'}
                                  </td>
                                  <td className="py-1.5 text-right tabular-nums">
                                    {s?.incomeStatement?.provisionEok !== undefined
                                      ? formatEok(s.incomeStatement.provisionEok)
                                      : '-'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('comparison');
                    setComparisonSection('assetQuality');
                  }}
                  className="text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer"
                >
                  5대 지주 자산건전성 비교표 보기 →
                </button>
              </div>
            </div>
          )}

          {activeTab === 'comparison' && (
            <div className="space-y-8">
              <SubTabBar
                items={[
                  { id: 'summary', label: '종합 요약' },
                  { id: 'overview', label: '경영개요' },
                  { id: 'capital', label: '자본적정성' },
                  { id: 'kics', label: '보험 K-ICS' },
                  { id: 'liquidity', label: '유동성' },
                  { id: 'assetQuality', label: '자산건전성' },
                ]}
                activeId={comparisonSection}
                onChange={(id) => setComparisonSection(id as ComparisonSection)}
              />

              {comparisonSection === 'summary' && (
                <PeerComparisonTable rows={filteredList} selectedId={raw.id} onSelect={handleSelectHolding} />
              )}

              {comparisonSection === 'overview' && (
                <div className="space-y-10">
                  <OverviewDetailView
                    key={`${selectedQuarter}-income`}
                    section="income"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <OverviewDetailView
                    key={`${selectedQuarter}-balance`}
                    section="balance"
                    rows={filteredList}
                    selectedId={raw.id}
                    onSelectHolding={handleSelectHolding}
                  />
                  <OverviewDetailView
                    key={`${selectedQuarter}-${subsidiaryBasis}-subsidiaries`}
                    section="subsidiaries"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    subsidiaryBasis={subsidiaryBasis}
                    onChangeSubsidiaryBasis={setSubsidiaryBasis}
                    onSelectHolding={handleSelectHolding}
                  />
                </div>
              )}

              {comparisonSection === 'capital' && (
                <div className="space-y-10">
                  <CapitalDetailView
                    key={`${selectedQuarter}-tiers`}
                    section="tiers"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <CapitalDetailView
                    key={`${selectedQuarter}-ov1`}
                    section="ov1"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                </div>
              )}

              {comparisonSection === 'kics' && (
                <CapitalDetailView
                  key={`${selectedQuarter}-kics`}
                  section="kics"
                  rows={filteredList}
                  selectedId={raw.id}
                  selectedQuarter={selectedQuarter}
                  onSelectHolding={handleSelectHolding}
                />
              )}

              {comparisonSection === 'liquidity' && (
                <div className="space-y-10">
                  <LiquidityDetailView
                    key={`${selectedQuarter}-ratios`}
                    section="ratios"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <LiquidityDetailView
                    key={`${selectedQuarter}-funding`}
                    section="funding"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <LiquidityDetailView
                    key={`${selectedQuarter}-trend`}
                    section="trend"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                </div>
              )}

              {comparisonSection === 'assetQuality' && (
                <div className="space-y-10">
                  <AssetQualityDetailView
                    key={`${selectedQuarter}-npl`}
                    section="npl"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <AssetQualityDetailView
                    key={`${selectedQuarter}-creditCost`}
                    section="creditCost"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                  <AssetQualityDetailView
                    key={`${selectedQuarter}-trend`}
                    section="trend"
                    rows={filteredList}
                    selectedId={raw.id}
                    selectedQuarter={selectedQuarter}
                    onSelectHolding={handleSelectHolding}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'report' && (
            <HoldingReportView
              raw={raw}
              metrics={metrics}
              qoq={qoq}
              selectedQuarter={selectedQuarter}
              subsidiaryBasis={subsidiaryBasis}
            />
          )}
        </main>

        <MetricsGlossary activeTab={activeTab} />

        <footer className="pt-5 pb-24 border-t border-[#E0E3EB] space-y-2.5 text-[11px] text-[#787B86]">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span>출처: 각 금융지주회사 분기별 경영공시 및 DART 정기보고서 (2025.1Q ~ 2026.3Q)</span>
            <a
              href="https://docs.google.com/forms/d/e/1FAIpQLScOuCO73lt-3djhp4C4TR-rMlueNGwGeZFb5ILrR73tNpaQUw/viewform"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#D1D4DC] bg-[#F8F9FD] px-3 py-1 text-[11px] font-semibold text-[#131722] transition-colors hover:border-[#2962FF] hover:bg-[#F0F3FA] hover:text-[#2962FF]"
            >
              <span>오류 제보 · 개선 제안</span>
              <span aria-hidden="true" className="text-[10px]">↗</span>
            </a>
          </div>
          <p className="text-[#9598A1] leading-relaxed">
            본 대시보드는 각 금융지주 공식 경영공시·DART 보고서 기반의 참고용 자료이며, 투자 권유나 법적 효력을 갖지 않습니다. 수치가 공시와 다를 수 있으며, 공식 수치 확인은 원문 공시를 우선합니다.
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[11px] text-[#787B86]">
            <span className="font-medium text-[#434651]">© 2026 배건희. All rights reserved.</span>
            <span aria-hidden="true" className="text-[#D1D4DC]">·</span>
            <a
              href="mailto:bgh6825@gmail.com"
              className="hover:text-[#2962FF] hover:underline transition-colors"
            >
              bgh6825@gmail.com
            </a>
          </div>
        </footer>
      </div>

      {cet1DetailIdx !== null && (
        <Cet1DetailModal
          key={`${raw.id}-${selectedQuarter}-${cet1DetailIdx}`}
          raw={raw}
          qoq={qoq}
          initialIndex={cet1DetailIdx}
          onClose={() => setCet1DetailIdx(null)}
        />
      )}

      <DisclosureChatWidget selectedHolding={raw.id} selectedQuarter={selectedQuarter} />
    </div>
  );
}

interface MetricItemProps {
  label: string;
  value: string;
  sub: string;
  positive?: boolean;
}

function MetricItem({ label, value, sub, positive }: MetricItemProps) {
  return (
    <div className="flex flex-col justify-between h-full pr-3 sm:pr-0 md:px-4 lg:px-5 first:md:pl-0 last:md:pr-0">
      <div className="text-[11px] sm:text-xs font-medium text-[#6A6D78] min-h-[2rem] flex items-end leading-snug">
        {label}
      </div>
      <div className="mt-1.5 text-[18px] sm:text-[21px] lg:text-[22px] font-bold tabular-nums text-[#131722] tracking-tight whitespace-nowrap">
        {value}
      </div>
      <div
        className={`mt-1 text-[11px] sm:text-xs font-medium tabular-nums leading-snug ${
          positive === true ? 'text-[#089981]' : positive === false ? 'text-[#F23645]' : 'text-[#787B86]'
        }`}
      >
        {sub}
      </div>
    </div>
  );
}

interface SubTabBarProps {
  items: { id: string; label: string }[];
  activeId: string;
  onChange: (id: string) => void;
}

function SubTabBar({ items, activeId, onChange }: SubTabBarProps) {
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    btnRefs.current[activeId]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeId]);

  return (
    <div className="relative -mx-3.5 sm:mx-0">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 px-3.5 pr-10 sm:px-0">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => onChange(item.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#131722] text-white'
                  : 'bg-[#F0F3FA] text-[#434651] hover:bg-[#E0E3EB] hover:text-[#131722]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 bottom-1 w-9 bg-gradient-to-l from-white via-white/80 to-transparent sm:hidden"
      />
    </div>
  );
}

export default App;
