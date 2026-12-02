import { ArrowLeft } from 'lucide-react';
import type {
  ComputedHoldingMetrics,
  HoldingId,
  HoldingRawData,
  OverviewDetailSection,
  QuarterComparisonMetrics,
  QuarterId,
} from '../types/holding';
import { formatEok, QUARTER_LABELS } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

interface OverviewDetailRow {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
  qoq: QuarterComparisonMetrics;
}

interface OverviewDetailViewProps {
  section: OverviewDetailSection;
  onChangeSection: (sec: OverviewDetailSection) => void;
  onBack: () => void;
  rows: OverviewDetailRow[];
  selectedId: HoldingId;
  selectedQuarter: QuarterId;
  onSelectHolding: (id: HoldingId) => void;
}

const SUB_TABS: { id: OverviewDetailSection; label: string }[] = [
  { id: 'income', label: '연결 손익 · 수익성 (IS · CIR)' },
  { id: 'balance', label: '연결 재무상태표 (BS · 자본구조)' },
  { id: 'subsidiaries', label: '업권별 자회사 순이익 비교' },
];

type SectorKey = 'bank' | 'card' | 'sec' | 'life' | 'nonlife' | 'capital';

function classifySector(name: string, note?: string): SectorKey | null {
  const n = `${name} ${note ?? ''}`;
  if (name.includes('은행') && !name.includes('저축은행')) return 'bank';
  if (name.includes('카드')) return 'card';
  if (name.includes('증권')) return 'sec';
  if (name.includes('생명') || n.includes('생명보험')) return 'life';
  if (name.includes('손해보험') || n.includes('손해보험')) return 'nonlife';
  if (name.includes('캐피탈')) return 'capital';
  return null;
}

function sumSectorProfit(raw: HoldingRawData, sector: SectorKey): number | null {
  const matched = raw.subsidiaries.filter((s) => classifySector(s.name, s.note) === sector);
  if (matched.length === 0) return null;
  return matched.reduce((acc, s) => acc + s.profitEok, 0);
}

export function OverviewDetailView({
  section,
  onChangeSection,
  onBack,
  rows,
  selectedId,
  selectedQuarter,
  onSelectHolding,
}: OverviewDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Drill-down top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E0E3EB]">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            경영개요로 돌아가기
          </button>
          <h2 className="text-xl font-bold text-[#131722] tracking-tight">
            경영개요 상세 비교 · {QUARTER_LABELS[selectedQuarter]}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeSection(t.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                section === t.id
                  ? 'bg-[#131722] text-white'
                  : 'bg-[#F0F3FA] text-[#131722] hover:bg-[#E0E3EB]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: 연결 손익계산서 · 수익성 비교 */}
      {section === 'income' && (
        <section className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">연결 손익계산서 및 수익성 구조 비교</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  연결포괄손익계산서 누적 기준 · 총영업이익(이자+비이자) − 일반관리비 − 충당금전입 = 영업이익 · CIR = 일반관리비 ÷ 총영업이익
                </p>
              </div>
              <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    <th className="py-2.5 px-2.5 text-right">순이자이익</th>
                    <th className="py-2.5 px-2.5 text-right">순수수료이익</th>
                    <th className="py-2.5 px-2.5 text-right">순비이자이익</th>
                    <th className="py-2.5 px-2.5 text-right">총영업이익</th>
                    <th className="py-2.5 px-2.5 text-right">일반관리비</th>
                    <th className="py-2.5 px-2.5 text-right">충당금전입</th>
                    <th className="py-2.5 px-2.5 text-right">영업이익</th>
                    <th className="py-2.5 px-2.5 text-right">CIR</th>
                    <th className="py-2.5 pl-2.5 text-right">비이자비중</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const inc = qoq.current?.incomeStatement;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo id={raw.id} name={raw.shortName} ticker={raw.ticker} brandColor={raw.brandColor} size="sm" />
                            <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.netInterestEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {inc ? formatEok(inc.netFeeEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {inc ? formatEok(inc.nonInterestEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.totalOperatingRevEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {inc ? formatEok(inc.gnaEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {inc ? formatEok(inc.provisionEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.operatingIncomeEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-semibold whitespace-nowrap">
                          {inc ? (
                            <span className={inc.cirPct <= 40 ? 'text-[#089981]' : 'text-[#131722]'}>
                              {inc.cirPct.toFixed(1)}%
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 pl-2.5 text-right tabular-nums font-semibold text-[#2962FF] whitespace-nowrap">
                          {inc ? `${inc.nonInterestSharePct.toFixed(1)}%` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* CIR & 비이자이익 비중 시각 비교 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            <div className="rounded-lg border border-[#E0E3EB] p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#131722]">영업이익경비율 (CIR · 낮을수록 효율적)</span>
                <span className="text-[11px] text-[#787B86]">일반관리비 ÷ 총영업이익</span>
              </div>
              <div className="space-y-2.5">
                {rows.map(({ raw, qoq }) => {
                  const cir = qoq.current?.incomeStatement?.cirPct ?? null;
                  const widthPct = cir !== null ? Math.min(100, (cir / 60) * 100) : 0;
                  return (
                    <div key={raw.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#131722]">{raw.shortName}</span>
                        <span className="tabular-nums font-semibold text-[#131722]">
                          {cir !== null ? `${cir.toFixed(2)}%` : '미제공'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: cir !== null && cir <= 40 ? '#089981' : '#787B86',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E0E3EB] p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold text-[#131722]">비이자이익 비중 (수익 다각화)</span>
                <span className="text-[11px] text-[#787B86]">순비이자이익 ÷ 총영업이익</span>
              </div>
              <div className="space-y-2.5">
                {rows.map(({ raw, qoq }) => {
                  const share = qoq.current?.incomeStatement?.nonInterestSharePct ?? null;
                  const widthPct = share !== null ? Math.max(0, Math.min(100, (share / 50) * 100)) : 0;
                  return (
                    <div key={raw.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#131722]">{raw.shortName}</span>
                        <span className="tabular-nums font-semibold text-[#2962FF]">
                          {share !== null ? `${share.toFixed(1)}%` : '미제공'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#2962FF] transition-all duration-300"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: 연결 재무상태표 · 자산·부채·자본 구조 비교 */}
      {section === 'balance' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">연결 재무상태표 및 자본구조 비교</h3>
                <InfoPopover
                  title="재무상태표 공시 안내"
                  items={[
                    '일부 분기(KB DART 요약보고서 등)는 연결재무상태표 세부 부채·자본 항목이 미제공되어 하이픈(-)으로 표기됩니다.',
                    '자기자본비율 = 연결 자본총계 ÷ 연결 총자산, 부채비율 = 연결 총부채 ÷ 연결 자본총계 기준입니다.',
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                연결재무상태표 기말 기준 · 자기자본비율 = 자본총계 ÷ 자산총계 · 부채비율 = 부채총계 ÷ 자본총계
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-2.5 text-right">연결 총자산</th>
                  <th className="py-2.5 px-2.5 text-right">연결 총부채</th>
                  <th className="py-2.5 px-2.5 text-right">연결 자본총계</th>
                  <th className="py-2.5 px-2.5 text-right">지배주주지분</th>
                  <th className="py-2.5 px-2.5 text-right">예수부채</th>
                  <th className="py-2.5 px-2.5 text-right">차입·사채</th>
                  <th className="py-2.5 px-2.5 text-right">자기자본비율</th>
                  <th className="py-2.5 pl-2.5 text-right">부채비율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                {rows.map(({ raw, qoq }) => {
                  const active = raw.id === selectedId;
                  const bs = qoq.current?.balanceSheet;
                  const eqRatio =
                    bs && bs.totalAssetsEok > 0 ? (bs.totalEquityEok / bs.totalAssetsEok) * 100 : null;
                  const debtRatio =
                    bs && bs.totalEquityEok > 0 ? (bs.totalLiabilitiesEok / bs.totalEquityEok) * 100 : null;

                  return (
                    <tr
                      key={raw.id}
                      onClick={() => onSelectHolding(raw.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <HoldingLogo id={raw.id} name={raw.shortName} ticker={raw.ticker} brandColor={raw.brandColor} size="sm" />
                          <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                        {bs ? formatEok(bs.totalAssetsEok) : qoq.totalAssetsEok ? formatEok(qoq.totalAssetsEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                        {bs ? formatEok(bs.totalLiabilitiesEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                        {bs ? formatEok(bs.totalEquityEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                        {bs?.controllingEquityEok ? formatEok(bs.controllingEquityEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                        {bs?.depositsEok ? formatEok(bs.depositsEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {bs?.borrowingsAndBondsEok ? formatEok(bs.borrowingsAndBondsEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#089981] whitespace-nowrap">
                        {eqRatio !== null ? `${eqRatio.toFixed(2)}%` : '-'}
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {debtRatio !== null ? `${debtRatio.toFixed(0)}%` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section 3: 업권별 자회사 순이익 비교 */}
      {section === 'subsidiaries' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">5대 지주 업권별 핵심 자회사 순이익 비교</h3>
                <InfoPopover
                  title="업권별 집계 기준 안내"
                  items={[
                    '우리금융 생명보험은 동양생명·ABL생명 합산 기준입니다.',
                    'NH농협금융은 카드 부문이 NH농협은행 내 사업부로 포함되어 있어 카드 열이 하이픈(-)으로 표기됩니다.',
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                2026년 상반기(6월 말) 별도 기준 · 은행·카드·증권·생명보험·손해보험·캐피탈 업권 합산 비교
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-2.5 text-right">은행</th>
                  <th className="py-2.5 px-2.5 text-right">카드</th>
                  <th className="py-2.5 px-2.5 text-right">증권</th>
                  <th className="py-2.5 px-2.5 text-right">생명보험</th>
                  <th className="py-2.5 px-2.5 text-right">손해보험</th>
                  <th className="py-2.5 px-2.5 text-right">캐피탈</th>
                  <th className="py-2.5 px-2.5 text-right">비은행 기여도</th>
                  <th className="py-2.5 pl-2.5 text-right">지배주주 순익</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                {rows.map(({ raw, metrics }) => {
                  const active = raw.id === selectedId;
                  const sectors: SectorKey[] = ['bank', 'card', 'sec', 'life', 'nonlife', 'capital'];
                  return (
                    <tr
                      key={raw.id}
                      onClick={() => onSelectHolding(raw.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <HoldingLogo id={raw.id} name={raw.shortName} ticker={raw.ticker} brandColor={raw.brandColor} size="sm" />
                          <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                        </div>
                      </td>
                      {sectors.map((sec) => {
                        const v = sumSectorProfit(raw, sec);
                        return (
                          <td
                            key={sec}
                            className={`py-3 px-2.5 text-right tabular-nums whitespace-nowrap ${
                              v === null
                                ? 'text-[#B2B5BE]'
                                : v < 0
                                  ? 'text-[#F23645] font-medium'
                                  : sec === 'bank'
                                    ? 'font-semibold text-[#131722]'
                                    : 'text-[#434651]'
                            }`}
                          >
                            {v === null ? '-' : formatEok(v)}
                          </td>
                        );
                      })}
                      <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#2962FF] whitespace-nowrap">
                        {metrics.nonBankProfitRatioPct.toFixed(1)}%
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                        {formatEok(raw.netIncomeAttrEok)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
