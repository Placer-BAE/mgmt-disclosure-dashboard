import { useEffect, useMemo, useState } from 'react';
import { Building2, Search } from 'lucide-react';
import { Cet1DetailModal } from './components/Cet1DetailModal';
import { HorizontalBarList } from './components/HorizontalBarList';
import { MetricsGlossary } from './components/MetricsGlossary';
import { PeerComparisonTable } from './components/PeerComparisonTable';
import { SparklineCard } from './components/SparklineCard';
import { WaterfallChart } from './components/WaterfallChart';
import { HOLDINGS_RAW } from './data/holdingsRaw';
import { fetchHoldingDisclosures } from './services/disclosureApi';
import type { DashboardTab, HoldingId, HoldingRawData } from './types/holding';
import { computeHoldingMetrics, formatEok, formatJo, formatSignedBp } from './utils/metrics';

const TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: '경영개요' },
  { id: 'capital', label: '자본·RWA' },
  { id: 'profitability', label: '자회사·수익성' },
  { id: 'assetQuality', label: '자산건전성' },
  { id: 'comparison', label: '5대 지주 비교' },
];

export function App() {
  const [holdings, setHoldings] = useState<HoldingRawData[]>(HOLDINGS_RAW);
  const [asOfDate, setAsOfDate] = useState<string>('2026-06-30');
  const [selectedId, setSelectedId] = useState<HoldingId>('KB');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cet1DetailIdx, setCet1DetailIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchHoldingDisclosures().then((dataset) => {
      if (!active) return;
      setHoldings(dataset.holdings);
      setAsOfDate(dataset.asOfDate);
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
      })),
    [holdings],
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

  const { raw, metrics } = current;

  const handleSelectHolding = (id: HoldingId) => {
    setSelectedId(id);
    setCet1DetailIdx(null);
  };

  const handleSelectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setCet1DetailIdx(null);
  };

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
              <span className="text-base font-bold tracking-tight text-gray-900">금융지주 경영공시</span>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-600">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`py-4 border-b-2 transition-colors cursor-pointer ${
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
            <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600">
              기준일 {asOfDate}
            </span>
            <span className="rounded-full bg-blue-600 px-3.5 py-1 text-xs font-semibold text-white">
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

        {/* 인덱스 카드 스트립 (Webull Market Index 스타일) */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-gray-900">보통주자본비율(CET1) 현황</h2>
            <span className="text-xs text-gray-400">카드를 클릭하면 해당 금융지주 공시로 전환됩니다</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {filteredList.map((item) => (
              <SparklineCard
                key={item.raw.id}
                raw={item.raw}
                metrics={item.metrics}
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: raw.brandColor }}
            >
              {raw.ticker}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-gray-900">{raw.name}</h1>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                  CET1 {metrics.cet1Pct.toFixed(2)}% · BIS {metrics.bisPct.toFixed(2)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {raw.reportTitle} · 연결총자산 {formatEok(raw.totalAssetsEok)} 원
              </p>
            </div>
          </div>

          <div className="text-right text-xs text-gray-500 tabular-nums">
            <div>총 위험가중자산 {formatEok(raw.totalRwaEok)} 원</div>
            <div className="text-[11px] text-gray-400 mt-0.5">{raw.capitalNotes.highlight}</div>
          </div>
        </section>

        {/* 메인 콘텐츠 (key로 상태 완전 초기화) */}
        <main key={`${raw.id}-${activeTab}`} className="space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* 핵심 KPI 6종 */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                <KpiCard
                  label="지배주주 반기순이익"
                  value={formatEok(raw.netIncomeAttrEok)}
                  sub={`YoY ${metrics.netIncomeYoYPct > 0 ? '+' : ''}${metrics.netIncomeYoYPct}%`}
                  positive={metrics.netIncomeYoYPct >= 0}
                />
                <KpiCard
                  label="보통주자본비율 (CET1)"
                  value={`${metrics.cet1Pct.toFixed(2)}%`}
                  sub={`전분기 대비 ${formatSignedBp(metrics.cet1DiffQuarterBp)}`}
                  positive={metrics.cet1DiffQuarterBp >= 0}
                />
                <KpiCard
                  label="총 위험가중자산 (RWA)"
                  value={formatJo(raw.totalRwaEok, 1)}
                  sub={`YTD +${metrics.rwaGrowthYtdPct.toFixed(2)}%`}
                />
                <KpiCard
                  label="ROE / ROA"
                  value={`${raw.roePct.toFixed(2)}%`}
                  sub={`ROA ${raw.roaPct.toFixed(2)}%`}
                  positive
                />
                <KpiCard
                  label="고정이하여신비율 (NPL)"
                  value={`${metrics.nplPct.toFixed(2)}%`}
                  sub={raw.bankNplPct !== undefined ? `주력은행 ${raw.bankNplPct.toFixed(2)}%` : `총여신 ${formatJo(raw.totalLoansEok, 0)}`}
                />
                <KpiCard
                  label="총자본비율 (BIS)"
                  value={`${metrics.bisPct.toFixed(2)}%`}
                  sub={`기본자본 ${metrics.tier1Pct.toFixed(2)}%`}
                  positive
                />
              </div>

              {/* 자본변동 + RWA 분해 + 자회사 순익 */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <WaterfallChart
                  title="CET1 비율 변동 요인"
                  subtitle="전년 말 대비 2026년 6월 말 변동 (%p)"
                  items={raw.waterfall}
                  onOpenDetail={(idx) => setCet1DetailIdx(idx ?? 0)}
                />

                <HorizontalBarList
                  title="리스크 유형별 RWA 구성"
                  subtitle={`총 RWA ${formatEok(raw.totalRwaEok)} 원 · 밀도 ${metrics.rwaDensityPct.toFixed(2)}%`}
                  badgeText="바젤Ⅲ"
                  items={[
                    {
                      name: '신용리스크 RWA',
                      valueLabel: formatEok(raw.rwaByRisk.creditEok),
                      sharePct: metrics.riskShares.creditPct,
                      color: '#2563EB',
                    },
                    {
                      name: '운영리스크 RWA',
                      valueLabel: formatEok(raw.rwaByRisk.operationalEok),
                      sharePct: metrics.riskShares.operationalPct,
                      color: '#F59E0B',
                    },
                    {
                      name: '시장리스크 RWA',
                      valueLabel: formatEok(raw.rwaByRisk.marketEok),
                      sharePct: metrics.riskShares.marketPct,
                      color: '#10B981',
                    },
                  ]}
                />

                <HorizontalBarList
                  title="주요 자회사 당기순이익"
                  subtitle="2026년 상반기 별도 기준"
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
                  label="보통주자본 (CET1)"
                  value={formatEok(raw.cet1CapitalEok)}
                  sub={`비율 ${metrics.cet1Pct.toFixed(2)}%`}
                  positive
                />
                <KpiCard
                  label="기본자본 (Tier 1)"
                  value={formatEok(raw.tier1CapitalEok)}
                  sub={`비율 ${metrics.tier1Pct.toFixed(2)}%`}
                />
                <KpiCard
                  label="총자본 (BIS)"
                  value={formatEok(raw.bisCapitalEok)}
                  sub={`비율 ${metrics.bisPct.toFixed(2)}%`}
                />
                <KpiCard
                  label="바젤Ⅲ 레버리지비율"
                  value={`${raw.leverageRatioPct.toFixed(2)}%`}
                  sub={`13.0% 대비 ${formatEok(metrics.cet1Surplus13Eok)}`}
                  positive={metrics.cet1Surplus13Eok >= 0}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <WaterfallChart
                  title="CET1 비율 브리지"
                  subtitle={raw.capitalNotes.bufferInfo}
                  items={raw.waterfall}
                  onOpenDetail={(idx) => setCet1DetailIdx(idx ?? 0)}
                />
                <HorizontalBarList
                  title="신용 RWA 차주·포트폴리오별 분해"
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

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <HorizontalBarList
                  title="은행 vs 비은행·모형별 RWA 구조"
                  subtitle={raw.rwaStructure.label}
                  items={metrics.rwaStructureShares.map((item) => ({
                    name: item.name,
                    detail: item.detail,
                    valueLabel: formatEok(item.amountEok),
                    sharePct: item.sharePct,
                    color: item.color,
                  }))}
                />
                <div className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900">자본규제 및 레버리지 요약</h3>
                    <p className="text-xs text-gray-500 mt-0.5">2026년 6월 말 감독목적 연결 기준</p>
                  </div>
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">RWA 밀도 (총RWA / 연결총자산)</span>
                      <span className="font-semibold tabular-nums text-gray-900">{metrics.rwaDensityPct.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">전년 말 대비 RWA 증감</span>
                      <span className="font-semibold tabular-nums text-gray-900">
                        +{formatEok(metrics.rwaDiffYtdEok)} (+{metrics.rwaGrowthYtdPct.toFixed(2)}%)
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">완충자본 및 규제 준수</span>
                      <span className="font-semibold text-gray-900">{raw.capitalNotes.bufferInfo}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-500">레버리지 현황</span>
                      <span className="font-semibold text-gray-900">{raw.capitalNotes.leverageInfo}</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'profitability' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                <KpiCard
                  label="지배주주 반기순이익"
                  value={formatEok(raw.netIncomeAttrEok)}
                  sub={`연결총순익 ${formatEok(raw.netIncomeTotalEok)}`}
                  positive
                />
                <KpiCard
                  label="자기자본순이익률 (ROE)"
                  value={`${raw.roePct.toFixed(2)}%`}
                  sub={raw.roeNote}
                  positive
                />
                <KpiCard
                  label="총자산순이익률 (ROA)"
                  value={`${raw.roaPct.toFixed(2)}%`}
                  sub="연환산 기준"
                />
                <KpiCard
                  label="비은행 이익 기여도"
                  value={`${metrics.nonBankProfitRatioPct.toFixed(1)}%`}
                  sub="주요 흑자 자회사 별도 합산 기준"
                />
              </div>

              <HorizontalBarList
                title={`${raw.name} 자회사별 반기 당기순이익`}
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
                  label="연결 총여신"
                  value={formatEok(raw.totalLoansEok)}
                  sub={`연결총자산 ${formatJo(raw.totalAssetsEok, 1)}`}
                />
                <KpiCard
                  label="고정이하여신 (NPL)"
                  value={formatEok(raw.nplAmountEok)}
                  sub={`비율 ${metrics.nplPct.toFixed(2)}%`}
                />
                <KpiCard
                  label="대손충당금 적립률"
                  value={`${raw.nplCoveragePct.toFixed(2)}%`}
                  sub={`충당금 잔액 ${formatEok(raw.allowanceEok)}`}
                  positive={raw.nplCoveragePct >= 100}
                />
                <KpiCard
                  label="대손비용 현황"
                  value={raw.creditCostLabel.split('(')[0].trim()}
                  sub={raw.creditCostLabel}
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
          <span>출처: 각 금융지주회사 2026년 상반기(6월 말) 경영공시 보고서</span>
          <span>단위: 원, 억원, 조원, %</span>
        </footer>
      </div>

      {cet1DetailIdx !== null && (
        <Cet1DetailModal
          key={`${raw.id}-${cet1DetailIdx}`}
          raw={raw}
          metrics={metrics}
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
