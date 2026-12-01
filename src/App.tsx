import { useEffect, useMemo, useState } from 'react';
import { Building2, Calendar, Search } from 'lucide-react';
import { Cet1DetailModal } from './components/Cet1DetailModal';
import { HorizontalBarList } from './components/HorizontalBarList';
import { MetricsGlossary } from './components/MetricsGlossary';
import { PeerComparisonTable } from './components/PeerComparisonTable';
import { SparklineCard } from './components/SparklineCard';
import { WaterfallChart } from './components/WaterfallChart';
import { HOLDINGS_RAW } from './data/holdingsRaw';
import { fetchHoldingDisclosures } from './services/disclosureApi';
import type { DashboardTab, HoldingId, HoldingRawData, QuarterId } from './types/holding';
import {
  computeHoldingMetrics,
  computeQuarterComparison,
  formatEok,
  formatJo,
  formatSignedBp,
  QUARTER_LABELS,
  QUARTER_ORDER,
} from './utils/metrics';

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: '경영개요' },
  { id: 'capital', label: '자본·RWA' },
  { id: 'profitability', label: '자회사·수익성' },
  { id: 'assetQuality', label: '자산건전성' },
  { id: 'comparison', label: '5대 지주 비교' },
];

const QUARTER_OPTIONS = [...QUARTER_ORDER].reverse();

export function App() {
  const [holdings, setHoldings] = useState<HoldingRawData[]>(HOLDINGS_RAW);
  const [selectedQuarter, setSelectedQuarter] = useState<QuarterId>('2026-2Q');
  const [selectedId, setSelectedId] = useState<HoldingId>('KB');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cet1DetailIdx, setCet1DetailIdx] = useState<number | null>(null);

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

  const computedList = useMemo(
    () =>
      holdings.map((raw) => ({
        raw,
        metrics: computeHoldingMetrics(raw),
        qoq: computeQuarterComparison(raw.id, selectedQuarter),
      })),
    [holdings, selectedQuarter],
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return computedList;
    return computedList.filter(
      ({ raw }) =>
        raw.name.toLowerCase().includes(q) ||
        raw.shortName.toLowerCase().includes(q) ||
        raw.subsidiaries.some((s) => s.name.toLowerCase().includes(q)),
    );
  }, [computedList, searchQuery]);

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
    setCet1DetailIdx(null);
  };

  const handleSelectQuarter = (quarter: QuarterId) => {
    setSelectedQuarter(quarter);
    setCet1DetailIdx(null);
  };

  // 선택 분기의 리스크별 RWA (해당 분기 데이터 우선, 미제공 시 최신 상세 데이터)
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
            color: '#2563EB',
          },
          {
            name: '운영리스크 RWA',
            valueLabel: formatEok(rwaOpEok),
            sharePct: Math.round((rwaOpEok / rwaTotalForShare) * 1000) / 10,
            color: '#F59E0B',
          },
          {
            name: '시장리스크 RWA',
            valueLabel: formatEok(rwaMktEok),
            sharePct: Math.round((rwaMktEok / rwaTotalForShare) * 1000) / 10,
            color: '#10B981',
          },
        ]
      : [];

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* 1단: 최상단 글로벌 네비게이션 */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-30">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-gray-900 whitespace-nowrap">금융지주 경영공시</span>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`py-4 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 font-semibold'
                      : 'border-transparent hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-700 hover:border-gray-300">
              <Calendar className="h-3.5 w-3.5 text-blue-600" />
              <select
                value={selectedQuarter}
                onChange={(e) => handleSelectQuarter(e.target.value as QuarterId)}
                className="bg-transparent text-xs font-semibold text-gray-800 focus:outline-none cursor-pointer"
                aria-label="기준 분기 선택"
              >
                {QUARTER_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {QUARTER_LABELS[q]}
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden sm:inline-flex rounded-full bg-blue-600 px-3.5 py-1 text-xs font-semibold text-white whitespace-nowrap">
              바젤Ⅲ 연결
            </span>
          </div>
        </div>

        {/* 2단: 서브 네비게이션 + 검색바 */}
        <div className="border-t border-gray-100 bg-gray-50/50">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="shrink-0 rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white">
                5대 금융지주
              </span>
              <div className="h-4 w-px bg-gray-200 mx-1" />
              {computedList.map(({ raw: item }) => {
                const isActive = item.id === raw.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectHolding(item.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'text-blue-600 bg-blue-50 font-semibold'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="금융지주 · 자회사 검색"
                className="w-full rounded-full border border-gray-200 bg-white pl-8 pr-3.5 py-1.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-6 space-y-6">
        {/* 모바일 탭 선택 */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1 border-b border-gray-100">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                activeTab === tab.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 인덱스 카드 스트립 */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-gray-900">
              보통주자본비율(CET1) 추이 · {QUARTER_LABELS[selectedQuarter]}
            </h2>
            <span className="text-xs text-gray-400">
              {qoq.prevQuarter ? `직전 분기(${qoq.prevQuarter}) 대비 변동폭 표시` : '최초 기준 분기'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {filteredList.map((item) => (
              <SparklineCard
                key={`${item.raw.id}-${selectedQuarter}`}
                raw={item.raw}
                qoq={item.qoq}
                isSelected={item.raw.id === raw.id}
                onSelect={() => handleSelectHolding(item.raw.id)}
              />
            ))}
          </div>
        </section>

        {/* 선택 지주사 헤더 */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/50 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: raw.brandColor }}
            >
              {raw.ticker}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold text-gray-900">{raw.name}</h1>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  {selectedQuarter} · CET1 {qoq.cet1Pct !== null ? `${qoq.cet1Pct.toFixed(2)}%` : '미제공'}
                </span>
                {qoq.cet1DiffQoQBp !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      qoq.cet1DiffQoQBp >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    QoQ {formatSignedBp(qoq.cet1DiffQoQBp)}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {QUARTER_LABELS[selectedQuarter]} 경영공시 기준
                {qoq.totalAssetsEok ? ` · 연결총자산 ${formatEok(qoq.totalAssetsEok)} 원` : ''}
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-gray-500 tabular-nums">
            <div>
              총 위험가중자산 {qoq.totalRwaEok ? `${formatEok(qoq.totalRwaEok)} 원` : '미제공'}
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">
              {qoq.rwaDiffQoQEok !== null
                ? `전분기 대비 ${qoq.rwaDiffQoQEok >= 0 ? '+' : ''}${formatEok(qoq.rwaDiffQoQEok)} 원 (${qoq.rwaGrowthQoQPct! > 0 ? '+' : ''}${qoq.rwaGrowthQoQPct}%)`
                : raw.capitalNotes.highlight}
            </div>
          </div>
        </section>

        {/* 메인 콘텐츠 */}
        <main key={`${raw.id}-${selectedQuarter}-${activeTab}`} className="space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* 핵심 KPI 6종 (전분기 대비 QoQ 중심) */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                <KpiCard
                  label="지배주주 연결순이익"
                  value={qoq.netIncomeCumEok !== null ? formatEok(qoq.netIncomeCumEok) : '미제공'}
                  sub={
                    selectedQuarter.endsWith('-1Q')
                      ? qoq.current?.netIncomeTotalCumEok
                        ? `연결 총순익 ${formatEok(qoq.current.netIncomeTotalCumEok)}`
                        : '1분기 연결 누적'
                      : qoq.netIncomeQuarterEok !== null
                        ? `당분기 연결 순증 +${formatEok(qoq.netIncomeQuarterEok)}`
                        : '공시 기준 누적'
                  }
                  positive={qoq.netIncomeCumEok !== null ? qoq.netIncomeCumEok >= 0 : undefined}
                />
                <KpiCard
                  label="보통주자본비율 (CET1)"
                  value={qoq.cet1Pct !== null ? `${qoq.cet1Pct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.cet1DiffQoQBp !== null
                      ? `전분기 대비 ${formatSignedBp(qoq.cet1DiffQoQBp)}`
                      : '전분기 비교없음'
                  }
                  positive={qoq.cet1DiffQoQBp !== null ? qoq.cet1DiffQoQBp >= 0 : undefined}
                />
                <KpiCard
                  label="총 위험가중자산 (RWA)"
                  value={qoq.totalRwaEok !== null ? formatJo(qoq.totalRwaEok, 1) : '미제공'}
                  sub={
                    qoq.rwaGrowthQoQPct !== null
                      ? `QoQ ${qoq.rwaGrowthQoQPct > 0 ? '+' : ''}${qoq.rwaGrowthQoQPct.toFixed(2)}%`
                      : '전분기 비교없음'
                  }
                />
                <KpiCard
                  label="ROE (연환산)"
                  value={qoq.roePct !== null ? `${qoq.roePct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.roeDiffQoQPp !== null
                      ? `전분기 대비 ${qoq.roeDiffQoQPp > 0 ? '+' : ''}${qoq.roeDiffQoQPp.toFixed(2)}%p`
                      : qoq.roaPct !== null
                        ? `ROA ${qoq.roaPct.toFixed(2)}%`
                        : '공시 미제공'
                  }
                  positive={qoq.roeDiffQoQPp !== null ? qoq.roeDiffQoQPp >= 0 : undefined}
                />
                <KpiCard
                  label="고정이하여신비율 (NPL)"
                  value={qoq.nplPct !== null ? `${qoq.nplPct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.nplDiffQoQBp !== null
                      ? `전분기 대비 ${formatSignedBp(qoq.nplDiffQoQBp)}`
                      : qoq.nplCoveragePct !== null
                        ? `적립률 ${qoq.nplCoveragePct.toFixed(1)}%`
                        : '공시 미제공'
                  }
                  positive={qoq.nplDiffQoQBp !== null ? qoq.nplDiffQoQBp <= 0 : undefined}
                />
                <KpiCard
                  label="총자본비율 (BIS)"
                  value={qoq.bisPct !== null ? `${qoq.bisPct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.bisDiffQoQBp !== null
                      ? `QoQ ${formatSignedBp(qoq.bisDiffQoQBp)} · Tier1 ${qoq.tier1Pct?.toFixed(2) ?? '-'}%`
                      : `기본자본 ${qoq.tier1Pct?.toFixed(2) ?? '-'}%`
                  }
                  positive={qoq.bisDiffQoQBp !== null ? qoq.bisDiffQoQBp >= 0 : undefined}
                />
              </div>

              {/* 자본변동 + RWA 분해 + 자회사 순익 */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <WaterfallChart
                  title="전분기 대비 CET1 변동 요인"
                  subtitle={
                    qoq.prevQuarter
                      ? `${qoq.prevQuarter} → ${selectedQuarter} 보통주자본·RWA 기여도 (%p)`
                      : '전분기 비교 기준 없음'
                  }
                  items={qoq.qoqWaterfall}
                  onOpenDetail={(idx) => setCet1DetailIdx(idx ?? 0)}
                />

                {riskBarItems.length > 0 ? (
                  <HorizontalBarList
                    title={`리스크 유형별 RWA (${selectedQuarter})`}
                    subtitle={`총 RWA ${formatEok(rwaTotalForShare)} 원${qoq.rwaDensityPct ? ` · 밀도 ${qoq.rwaDensityPct.toFixed(2)}%` : ''}`}
                    badgeText="바젤Ⅲ"
                    items={riskBarItems}
                  />
                ) : (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-center items-center text-center">
                    <h3 className="text-sm font-semibold text-gray-900">리스크 유형별 RWA ({selectedQuarter})</h3>
                    <p className="text-xs text-gray-400 mt-1.5">해당 분기 리스크별 세부 RWA가 추출되지 않았습니다.</p>
                  </div>
                )}

                <HorizontalBarList
                  title="주요 자회사 당기순이익"
                  subtitle="2026년 상반기(6월 말) 별도 기준 세부 내역"
                  badgeText={`비은행 비중 ${metrics.nonBankProfitRatioPct}%`}
                  items={metrics.subsidiaryShares.slice(0, 5).map((sub) => ({
                    name: sub.name,
                    detail: sub.note,
                    valueLabel: formatEok(sub.profitEok),
                    sharePct: sub.sharePct,
                    color: sub.color,
                  }))}
                />
              </div>

              <PeerComparisonTable rows={filteredList} selectedId={raw.id} onSelect={handleSelectHolding} />
            </>
          )}

          {activeTab === 'capital' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
                <KpiCard
                  label={`보통주자본 (${selectedQuarter})`}
                  value={qoq.current?.cet1CapitalEok ? formatEok(qoq.current.cet1CapitalEok) : '미제공'}
                  sub={qoq.cet1Pct !== null ? `비율 ${qoq.cet1Pct.toFixed(2)}%` : '-'}
                  positive
                />
                <KpiCard
                  label="기본자본 (Tier 1)"
                  value={qoq.current?.tier1CapitalEok ? formatEok(qoq.current.tier1CapitalEok) : '미제공'}
                  sub={qoq.tier1Pct !== null ? `비율 ${qoq.tier1Pct.toFixed(2)}%` : '-'}
                />
                <KpiCard
                  label="총자본 (BIS)"
                  value={qoq.current?.bisCapitalEok ? formatEok(qoq.current.bisCapitalEok) : '미제공'}
                  sub={qoq.bisPct !== null ? `비율 ${qoq.bisPct.toFixed(2)}%` : '-'}
                />
                <KpiCard
                  label="바젤Ⅲ 레버리지비율"
                  value={
                    qoq.current?.leverageRatioPct !== undefined && qoq.current?.leverageRatioPct !== null
                      ? `${qoq.current.leverageRatioPct.toFixed(2)}%`
                      : '미제공'
                  }
                  sub={
                    qoq.rwaDensityPct !== null
                      ? `RWA 밀도 ${qoq.rwaDensityPct.toFixed(2)}%`
                      : '-'
                  }
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <WaterfallChart
                  title="전분기 대비 CET1 브리지"
                  subtitle={qoq.prevQuarter ? `${qoq.prevQuarter} → ${selectedQuarter} 변동` : '최초 분기'}
                  items={qoq.qoqWaterfall}
                  onOpenDetail={(idx) => setCet1DetailIdx(idx ?? 0)}
                />
                <HorizontalBarList
                  title="신용 RWA 차주·포트폴리오별 분해 (2026년 6월말 기준)"
                  subtitle={`신용 RWA 합계 ${formatEok(raw.rwaByRisk.creditEok)} 원`}
                  items={metrics.borrowerShares.map((b) => ({
                    name: b.name,
                    detail: b.detail,
                    valueLabel: formatEok(b.amountEok),
                    sharePct: b.sharePct,
                    color: b.color,
                  }))}
                />
              </div>

              <HorizontalBarList
                title="은행 vs 비은행·모형별 RWA 구조 (2026년 6월말 기준)"
                subtitle={raw.rwaStructure.label}
                items={metrics.rwaStructureShares.map((item) => ({
                  name: item.name,
                  detail: item.detail,
                  valueLabel: formatEok(item.amountEok),
                  sharePct: item.sharePct,
                  color: item.color,
                }))}
              />
            </>
          )}

          {activeTab === 'profitability' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <KpiCard
                  label="지배주주 연결순이익"
                  value={qoq.netIncomeCumEok !== null ? formatEok(qoq.netIncomeCumEok) : '미제공'}
                  sub={
                    selectedQuarter.endsWith('-1Q')
                      ? qoq.current?.netIncomeTotalCumEok
                        ? `연결 총순익 ${formatEok(qoq.current.netIncomeTotalCumEok)}`
                        : '1분기 연결 기준'
                      : qoq.netIncomeQuarterEok !== null
                        ? `당분기 연결 순증 +${formatEok(qoq.netIncomeQuarterEok)}`
                        : '그룹 연결 누적'
                  }
                  positive
                />
                <KpiCard
                  label="자기자본순이익률 (ROE)"
                  value={qoq.roePct !== null ? `${qoq.roePct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.roeDiffQoQPp !== null
                      ? `QoQ ${qoq.roeDiffQoQPp > 0 ? '+' : ''}${qoq.roeDiffQoQPp.toFixed(2)}%p`
                      : '연환산 기준'
                  }
                  positive={qoq.roeDiffQoQPp !== null ? qoq.roeDiffQoQPp >= 0 : undefined}
                />
                <KpiCard
                  label="총자산순이익률 (ROA)"
                  value={qoq.roaPct !== null ? `${qoq.roaPct.toFixed(2)}%` : '미제공'}
                  sub="연환산 기준"
                />
                <KpiCard
                  label="비은행 이익 기여도 (상반기)"
                  value={`${metrics.nonBankProfitRatioPct.toFixed(1)}%`}
                  sub="주요 흑자 자회사 별도 합산 기준"
                />
              </div>

              <HorizontalBarList
                title={`${raw.name} 자회사별 당기순이익 (2026년 상반기 기준)`}
                subtitle="2026년 상반기 별도 기준 경영공시 실적"
                badgeText={`지배순익 ${formatEok(raw.netIncomeAttrEok)}`}
                items={metrics.subsidiaryShares.map((sub) => ({
                  name: sub.name,
                  detail: sub.note,
                  valueLabel: formatEok(sub.profitEok),
                  sharePct: sub.sharePct,
                  color: sub.color,
                }))}
              />
            </>
          )}

          {activeTab === 'assetQuality' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <KpiCard
                  label={`연결 총자산 (${selectedQuarter})`}
                  value={qoq.totalAssetsEok !== null ? formatEok(qoq.totalAssetsEok) : '미제공'}
                  sub={qoq.totalLoansEok ? `총여신 ${formatEok(qoq.totalLoansEok)}` : '-'}
                />
                <KpiCard
                  label="고정이하여신비율 (NPL)"
                  value={qoq.nplPct !== null ? `${qoq.nplPct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.nplDiffQoQBp !== null
                      ? `전분기 대비 ${formatSignedBp(qoq.nplDiffQoQBp)}`
                      : '-'
                  }
                  positive={qoq.nplDiffQoQBp !== null ? qoq.nplDiffQoQBp <= 0 : undefined}
                />
                <KpiCard
                  label="대손충당금 적립률"
                  value={qoq.nplCoveragePct !== null ? `${qoq.nplCoveragePct.toFixed(2)}%` : '미제공'}
                  sub={qoq.current?.nplAmountEok ? `NPL ${formatEok(qoq.current.nplAmountEok)}` : '-'}
                  positive={qoq.nplCoveragePct !== null ? qoq.nplCoveragePct >= 100 : undefined}
                />
                <KpiCard
                  label="RWA 밀도"
                  value={qoq.rwaDensityPct !== null ? `${qoq.rwaDensityPct.toFixed(2)}%` : '미제공'}
                  sub={
                    qoq.rwaDensityDiffQoQPp !== null
                      ? `QoQ ${qoq.rwaDensityDiffQoQPp > 0 ? '+' : ''}${qoq.rwaDensityDiffQoQPp.toFixed(2)}%p`
                      : '-'
                  }
                />
              </div>

              <PeerComparisonTable rows={filteredList} selectedId={raw.id} onSelect={handleSelectHolding} />
            </>
          )}

          {activeTab === 'comparison' && (
            <PeerComparisonTable rows={filteredList} selectedId={raw.id} onSelect={handleSelectHolding} />
          )}
        </main>

        <MetricsGlossary />

        <footer className="pt-4 pb-8 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400">
          <span>출처: 각 금융지주회사 분기별 경영공시 보고서 (2025.1Q ~ 2026.3Q)</span>
          <span>단위: 원, 억원, 조원, %, bp</span>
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
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  sub: string;
  positive?: boolean;
}

function KpiCard({ label, value, sub, positive }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="text-xs font-medium text-gray-500">{label}</div>
      <div className="mt-1.5 text-lg font-bold tabular-nums text-gray-900">{value}</div>
      <div
        className={`mt-1 text-[11px] font-medium tabular-nums ${
          positive === true ? 'text-emerald-600' : positive === false ? 'text-rose-600' : 'text-gray-400'
        }`}
      >
        {sub}
      </div>
    </div>
  );
}

export default App;
