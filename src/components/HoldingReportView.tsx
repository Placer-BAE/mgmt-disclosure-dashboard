import { Printer } from 'lucide-react';
import quarterlySeriesData from '../data/quarterlySeries.json';
import type {
  ComputedHoldingMetrics,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
  QuarterId,
  QuarterlySnapshot,
  SubsidiaryBasis,
} from '../types/holding';
import { formatEok, formatFixed, formatSignedBp, QUARTER_LABELS, QUARTER_ORDER } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
const QUARTERLY_SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;

interface HoldingReportViewProps {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
  qoq: QuarterComparisonMetrics;
  selectedQuarter: QuarterId;
  subsidiaryBasis?: SubsidiaryBasis;
}

function annualizeFactor(q: QuarterId): number {
  if (q.endsWith('-1Q')) return 4;
  if (q.endsWith('-2Q')) return 2;
  if (q.endsWith('-3Q')) return 4 / 3;
  return 1;
}

export function HoldingReportView({
  raw,
  metrics,
  qoq,
  selectedQuarter,
  subsidiaryBasis = 'standalone',
}: HoldingReportViewProps) {
  const cur = qoq.current;
  const inc = cur?.incomeStatement;
  const bs = cur?.balanceSheet;
  const liq = cur?.liquidity;
  const aq = cur?.assetQualityDetail;
  const ann = annualizeFactor(selectedQuarter);
  const ccrBp =
    inc?.provisionEok !== undefined && qoq.totalLoansEok && qoq.totalLoansEok > 0
      ? ((inc.provisionEok * ann) / qoq.totalLoansEok) * 10000
      : null;

  const eqRatio =
    bs && bs.totalAssetsEok > 0 ? (bs.totalEquityEok / bs.totalAssetsEok) * 100 : null;
  const debtRatio =
    bs && bs.totalEquityEok > 0 ? (bs.totalLiabilitiesEok / bs.totalEquityEok) * 100 : null;

  return (
    <div className="space-y-8">
      {/* 리포트 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b-2 border-[#131722]">
        <div className="flex items-center gap-3.5">
          <HoldingLogo
            id={raw.id}
            name={raw.name}
            ticker={raw.ticker}
            brandColor={raw.brandColor}
            size="md"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-[#131722] tracking-tight">
                {raw.name} 경영공시 종합 리포트
              </h2>
              <span className="rounded bg-[#F0F3FA] px-2 py-0.5 text-[11px] font-semibold text-[#2962FF]">
                {QUARTER_LABELS[selectedQuarter]}
              </span>
            </div>
            <p className="text-xs text-[#6A6D78] mt-0.5">
              공시 기준 연결 재무 · 자본적정성 · 유동성 · 자산건전성 핵심 지표 요약
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0E3EB] bg-white hover:bg-[#F8F9FD] hover:border-[#131722] px-3.5 py-2 text-xs font-semibold text-[#131722] transition-colors cursor-pointer print:hidden"
        >
          <Printer className="h-3.5 w-3.5" />
          리포트 인쇄 / PDF 저장
        </button>
      </div>

      {/* 2x2 핵심 경영 지표 요약 카드 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. 경영실적 · 수익성 */}
        <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-[#F0F3FA]">
            <h3 className="text-sm font-bold text-[#131722]">1. 경영실적 · 수익성</h3>
            <span className="text-[11px] text-[#787B86]">연결 누적 기준</span>
          </div>
          <dl className="divide-y divide-[#F0F3FA] text-[13px]">
            <ReportRow
              label="지배주주 연결순이익"
              value={qoq.netIncomeCumEok !== null ? formatEok(qoq.netIncomeCumEok) : '미제공'}
              sub={
                qoq.netIncomeQuarterEok !== null && !selectedQuarter.endsWith('-1Q')
                  ? `당분기 +${formatEok(qoq.netIncomeQuarterEok)}`
                  : undefined
              }
              bold
            />
            <ReportRow
              label="순이자이익 / 순비이자이익"
              value={
                inc ? `${formatEok(inc.netInterestEok)} / ${formatEok(inc.nonInterestEok)}` : '미제공'
              }
              sub={inc ? `비이자 비중 ${formatFixed(inc.nonInterestSharePct, 1)}%` : undefined}
            />
            <ReportRow
              label="일반관리비 (CIR)"
              value={inc ? `${formatEok(inc.gnaEok)} (${formatFixed(inc.cirPct, 1)}%)` : '미제공'}
            />
            <ReportRow
              label="영업이익"
              value={inc ? formatEok(inc.operatingIncomeEok) : '미제공'}
            />
            <ReportRow
              label="ROE / ROA (연환산)"
              value={`${qoq.roePct !== null ? `${formatFixed(qoq.roePct, 2)}%` : '-'} / ${qoq.roaPct !== null ? `${formatFixed(qoq.roaPct, 2)}%` : '-'}`}
            />
            <ReportRow
              label="비은행 이익 기여도"
              value={
                qoq.nonBankProfitRatioPct !== null
                  ? `${formatFixed(qoq.nonBankProfitRatioPct, 1)}%`
                  : `${formatFixed(metrics.nonBankProfitRatioPct, 1)}%`
              }
              sub={`${selectedQuarter} · ${subsidiaryBasis === 'ownership' ? '지분율 반영' : '별도 100%'}`}
            />
          </dl>
        </section>

        {/* 2. 재무규모 · 자본구조 */}
        <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-[#F0F3FA]">
            <h3 className="text-sm font-bold text-[#131722]">2. 재무규모 · 자본구조</h3>
            <span className="text-[11px] text-[#787B86]">연결 기말 기준</span>
          </div>
          <dl className="divide-y divide-[#F0F3FA] text-[13px]">
            <ReportRow
              label="연결 총자산"
              value={qoq.totalAssetsEok !== null ? formatEok(qoq.totalAssetsEok) : '미제공'}
              bold
            />
            <ReportRow
              label="연결 총부채"
              value={bs ? formatEok(bs.totalLiabilitiesEok) : '미제공'}
            />
            <ReportRow
              label="연결 자본총계 (지배주주지분)"
              value={
                bs
                  ? `${formatEok(bs.totalEquityEok)}${bs.controllingEquityEok ? ` (${formatEok(bs.controllingEquityEok)})` : ''}`
                  : '미제공'
              }
            />
            <ReportRow
              label="예수부채"
              value={bs?.depositsEok ? formatEok(bs.depositsEok) : '미제공'}
            />
            <ReportRow
              label="자기자본비율 / 부채비율"
              value={
                eqRatio !== null && debtRatio !== null
                  ? `${formatFixed(eqRatio, 2)}% / ${formatFixed(debtRatio, 0)}%`
                  : '미제공'
              }
            />
          </dl>
        </section>

        {/* 3. 자본적정성 · 유동성 */}
        <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-[#F0F3FA]">
            <h3 className="text-sm font-bold text-[#131722]">3. 자본적정성 · 유동성</h3>
            <span className="text-[11px] text-[#787B86]">바젤Ⅲ 연결 기준</span>
          </div>
          <dl className="divide-y divide-[#F0F3FA] text-[13px]">
            <ReportRow
              label="보통주자본비율 (CET1)"
              value={qoq.cet1Pct !== null ? `${formatFixed(qoq.cet1Pct, 2)}%` : '미제공'}
              sub={qoq.cet1DiffQoQBp !== null ? `QoQ ${formatSignedBp(qoq.cet1DiffQoQBp)}` : undefined}
              highlight={qoq.cet1Pct !== null && qoq.cet1Pct >= 13}
              bold
            />
            <ReportRow
              label="기본자본 (Tier1) / 총자본 (BIS)"
              value={`${qoq.tier1Pct !== null ? `${formatFixed(qoq.tier1Pct, 2)}%` : '-'} / ${qoq.bisPct !== null ? `${formatFixed(qoq.bisPct, 2)}%` : '-'}`}
            />
            <ReportRow
              label="바젤Ⅲ 레버리지비율"
              value={
                cur?.leverageRatioPct !== undefined && cur?.leverageRatioPct !== null
                  ? `${formatFixed(cur.leverageRatioPct, 2)}%`
                  : '미제공'
              }
            />
            <ReportRow
              label="총 위험가중자산 (RWA) / 밀도"
              value={
                qoq.totalRwaEok !== null
                  ? `${formatEok(qoq.totalRwaEok)}${qoq.rwaDensityPct !== null ? ` (${formatFixed(qoq.rwaDensityPct, 1)}%)` : ''}`
                  : '미제공'
              }
            />
            <ReportRow
              label="유동성커버리지비율 (LCR)"
              value={liq?.lcrPct !== undefined ? `${formatFixed(liq.lcrPct, 2)}%` : '미제공'}
              sub="규제 하한 100%"
            />
            <ReportRow
              label="순안정자금조달비율 (NSFR)"
              value={liq?.nsfrPct !== undefined ? `${formatFixed(liq.nsfrPct, 2)}%` : '미제공'}
              sub="규제 하한 100%"
            />
          </dl>
        </section>

        {/* 4. 자산건전성 */}
        <section className="rounded-lg border border-[#E0E3EB] p-5 space-y-3">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-[#F0F3FA]">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-[#131722]">4. 자산건전성</h3>
              <InfoPopover
                title="자산건전성 산출 기준"
                items={[
                  '대손충당금 적립률은 5대 지주 공통(대손준비금 제외, 총 대손충당금 ÷ NPL) 기준입니다.',
                  '연환산 대손비용률(CCR) = (누적 신용손실충당금전입액 × 연환산배수) ÷ 연결 총여신 (bp).',
                ]}
              />
            </div>
            <span className="text-[11px] text-[#787B86]">연결 기준</span>
          </div>
          <dl className="divide-y divide-[#F0F3FA] text-[13px]">
            <ReportRow
              label="연결 총여신"
              value={qoq.totalLoansEok !== null ? formatEok(qoq.totalLoansEok) : '미제공'}
            />
            <ReportRow
              label="고정이하여신비율 (그룹 / 주력 은행)"
              value={`${qoq.nplPct !== null ? `${formatFixed(qoq.nplPct, 2)}%` : '-'} / ${aq?.bankNplPct !== undefined ? `${formatFixed(aq.bankNplPct, 2)}%` : '-'}`}
              sub={qoq.nplDiffQoQBp !== null ? `QoQ ${formatSignedBp(qoq.nplDiffQoQBp)}` : undefined}
              bold
            />
            <ReportRow
              label="고정이하여신 / 무수익여신"
              value={`${cur?.nplAmountEok ? formatEok(cur.nplAmountEok) : '-'} / ${aq?.nonAccrualEok ? formatEok(aq.nonAccrualEok) : '-'}`}
            />
            <ReportRow
              label="대손충당금 적립률"
              value={qoq.nplCoveragePct !== null ? `${formatFixed(qoq.nplCoveragePct, 2)}%` : '미제공'}
              highlight={qoq.nplCoveragePct !== null && qoq.nplCoveragePct >= 120}
            />
            <ReportRow
              label="신용손실충당금전입액 (연환산 CCR)"
              value={
                inc?.provisionEok !== undefined
                  ? `${formatEok(inc.provisionEok)}${ccrBp !== null ? ` (${formatFixed(ccrBp, 1)} bp)` : ''}`
                  : '미제공'
              }
            />
          </dl>
        </section>
      </div>

      {/* 5. 7개 분기 핵심 지표 추이 */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-[#131722]">
              5. {raw.shortName} 분기별 핵심 지표 추이 (2025.1Q ~ 2026.3Q)
            </h3>
            <p className="text-xs text-[#6A6D78] mt-0.5">
              선택 분기({selectedQuarter}) 강조 표시 · 분기별 수익성·자본·유동성·건전성 시계열 요약
            </p>
          </div>
        </div>

        <div className="overflow-x-auto table-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                <th className="py-2.5 pr-3 whitespace-nowrap">구분</th>
                {QUARTER_ORDER.map((q) => (
                  <th
                    key={q}
                    className={`py-2.5 px-2 text-right whitespace-nowrap ${
                      q === selectedQuarter ? 'text-[#2962FF] font-bold bg-[#F0F3FA]/70' : ''
                    }`}
                  >
                    {q}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F3FA] text-[12px]">
              {[
                {
                  label: '지배순이익 (누적)',
                  render: (s?: QuarterlySnapshot) =>
                    s?.netIncomeAttrCumEok !== undefined ? formatEok(s.netIncomeAttrCumEok) : '-',
                },
                {
                  label: 'ROE (연환산)',
                  render: (s?: QuarterlySnapshot) =>
                    s?.roePct !== undefined ? `${formatFixed(s.roePct, 2)}%` : '-',
                },
                {
                  label: 'CET1 비율',
                  render: (s?: QuarterlySnapshot) =>
                    s?.cet1Pct !== undefined ? `${formatFixed(s.cet1Pct, 2)}%` : '-',
                },
                {
                  label: '총 RWA',
                  render: (s?: QuarterlySnapshot) =>
                    s?.totalRwaEok !== undefined ? formatEok(s.totalRwaEok) : '-',
                },
                {
                  label: '레버리지비율',
                  render: (s?: QuarterlySnapshot) =>
                    s?.leverageRatioPct !== undefined && s?.leverageRatioPct !== null
                      ? `${formatFixed(s.leverageRatioPct, 2)}%`
                      : '-',
                },
                {
                  label: 'LCR / NSFR',
                  render: (s?: QuarterlySnapshot) =>
                    s?.liquidity?.lcrPct !== undefined && s?.liquidity?.nsfrPct !== undefined
                      ? `${formatFixed(s.liquidity.lcrPct, 1)} / ${formatFixed(s.liquidity.nsfrPct, 1)}%`
                      : '-',
                },
                {
                  label: '고정이하여신 (NPL)',
                  render: (s?: QuarterlySnapshot) =>
                    s?.nplPct !== undefined ? `${formatFixed(s.nplPct, 2)}%` : '-',
                },
                {
                  label: '대손충당금 적립률',
                  render: (s?: QuarterlySnapshot) =>
                    s?.nplCoveragePct !== undefined ? `${formatFixed(s.nplCoveragePct, 1)}%` : '-',
                },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-[#F8F9FD]">
                  <td className="py-2.5 pr-3 font-medium text-[#131722] whitespace-nowrap">{row.label}</td>
                  {QUARTER_ORDER.map((q) => {
                    const snap = QUARTERLY_SERIES[raw.id]?.[q];
                    const isSel = q === selectedQuarter;
                    return (
                      <td
                        key={q}
                        className={`py-2.5 px-2 text-right tabular-nums whitespace-nowrap ${
                          isSel ? 'font-bold bg-[#F0F3FA]/70 text-[#131722]' : 'text-[#434651]'
                        }`}
                      >
                        {row.render(snap)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. 공시 출처 및 페이지 색인 */}
      {cur?.sources && (
        <section className="rounded-lg border border-[#E0E3EB] bg-[#F8F9FD] p-4 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xs font-bold text-[#131722]">
              6. 공시 출처 및 페이지 색인 ({raw.name} · {QUARTER_LABELS[selectedQuarter]})
            </h3>
            <span className="text-[11px] text-[#787B86]">PDF 페이지 기준</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-[11.5px]">
            {cur.sources.incomeStatement && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#6A6D78] shrink-0">연결 손익계산서</span>
                <span className="font-medium text-[#131722] text-right">{cur.sources.incomeStatement}</span>
              </div>
            )}
            {cur.sources.balanceSheet && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#6A6D78] shrink-0">연결 재무상태표</span>
                <span className="font-medium text-[#131722] text-right">{cur.sources.balanceSheet}</span>
              </div>
            )}
            {cur.sources.km1 && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#6A6D78] shrink-0">자본 · 레버리지 · 유동성</span>
                <span className="font-medium text-[#131722] text-right">{cur.sources.km1}</span>
              </div>
            )}
            {cur.sources.ov1 && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[#6A6D78] shrink-0">RWA 세부 산출</span>
                <span className="font-medium text-[#131722] text-right">{cur.sources.ov1}</span>
              </div>
            )}
            {cur.sources.assetQuality && (
              <div className="flex items-baseline justify-between gap-2 md:col-span-2">
                <span className="text-[#6A6D78] shrink-0">자산건전성 · 무수익여신</span>
                <span className="font-medium text-[#131722] text-right">{cur.sources.assetQuality}</span>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

interface ReportRowProps {
  label: string;
  value: string;
  sub?: string;
  bold?: boolean;
  highlight?: boolean;
}

function ReportRow({ label, value, sub, bold, highlight }: ReportRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <dt className="text-[#6A6D78] shrink-0">{label}</dt>
      <dd className="text-right">
        <span
          className={`tabular-nums ${
            highlight
              ? 'font-bold text-[#089981]'
              : bold
                ? 'font-bold text-[#131722]'
                : 'font-medium text-[#131722]'
          }`}
        >
          {value}
        </span>
        {sub && <span className="ml-1.5 text-[11px] text-[#787B86] tabular-nums">({sub})</span>}
      </dd>
    </div>
  );
}
