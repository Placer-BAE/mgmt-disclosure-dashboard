import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type {
  ComputedHoldingMetrics,
  HoldingId,
  HoldingRawData,
  OverviewDetailSection,
  QuarterComparisonMetrics,
  QuarterId,
  SubsidiaryBasis,
} from '../types/holding';
import { formatEok, formatFixed, QUARTER_LABELS } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

function formatCumulativeQuarterBadge(q?: QuarterId): string | null {
  if (!q) return null;
  const [year, qPart] = q.split('-');
  if (qPart === '4Q') return `${year}년 연간 누적 기준`;
  const qNum = qPart.replace('Q', '');
  return `${year}년 ${qNum}분기 누적 기준`;
}

function formatSignedEok(eok: number): string {
  if (eok < 0) {
    return `−${formatEok(Math.abs(eok))}`;
  }
  return formatEok(eok);
}

interface OverviewDetailRow {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
  qoq: QuarterComparisonMetrics;
}

interface OverviewDetailViewProps {
  section: OverviewDetailSection;
  rows: OverviewDetailRow[];
  selectedId: HoldingId;
  selectedQuarter?: QuarterId;
  subsidiaryBasis?: SubsidiaryBasis;
  onChangeSubsidiaryBasis?: (basis: SubsidiaryBasis) => void;
  onSelectHolding: (id: HoldingId) => void;
}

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

function sumSectorProfit(
  subsidiaries: HoldingRawData['subsidiaries'],
  sector: SectorKey,
): number | null {
  const matched = subsidiaries.filter((s) => classifySector(s.name, s.note) === sector);
  if (matched.length === 0) return null;
  return matched.reduce((acc, s) => acc + s.profitEok, 0);
}

export function OverviewDetailView({
  section,
  rows,
  selectedId,
  selectedQuarter,
  subsidiaryBasis = 'standalone',
  onChangeSubsidiaryBasis,
  onSelectHolding,
}: OverviewDetailViewProps) {
  const [nonInterestOpen, setNonInterestOpen] = useState(false);

  // Best (rank #1) values for CIR (lowest) and non-interest share (highest)
  const cirValues = rows
    .map(({ qoq }) => qoq.current?.incomeStatement?.cirPct)
    .filter((v): v is number => v !== undefined);
  const bestCir = cirValues.length > 0 ? Math.min(...cirValues) : null;

  const nonIntShareValues = rows
    .map(({ qoq }) => qoq.current?.incomeStatement?.nonInterestSharePct)
    .filter((v): v is number => v !== undefined);
  const bestNonIntShare = nonIntShareValues.length > 0 ? Math.max(...nonIntShareValues) : null;

  const quarterBadge = formatCumulativeQuarterBadge(selectedQuarter);
  const hasAnyNonInterestBreakdown = rows.some(
    ({ qoq }) => qoq.current?.incomeStatement?.nonInterestBreakdown !== undefined,
  );

  return (
    <div className="space-y-6">
      {/* Section 1: 연결 손익계산서 · 수익성 비교 */}
      {section === 'income' && (
        <section className="space-y-6">
          <div>
            <div className="mb-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#131722]">연결 손익계산서 및 수익성 구조 비교</h3>
                {quarterBadge && (
                  <span className="rounded-full bg-[#F0F3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2962FF]">
                    {quarterBadge}
                  </span>
                )}
                <InfoPopover
                  title="공시 출처 (연결포괄손익계산서 · 부문별 수지상황)"
                  items={rows.map(
                    ({ raw, qoq }) =>
                      `${raw.shortName}: ${qoq.current?.sources?.incomeStatement ?? '해당 분기 미제공'}`,
                  )}
                />
              </div>

              {/* 3 formula chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#434651]">
                <span className="rounded-md bg-[#F8F9FD] border border-[#E0E3EB] px-2.5 py-1">
                  <strong className="font-semibold text-[#131722]">영업이익</strong> = 순이자 + 순비이자 − 일반관리비 − 충당금
                </span>
                <span className="rounded-md bg-[#F8F9FD] border border-[#E0E3EB] px-2.5 py-1">
                  <strong className="font-semibold text-[#131722]">CIR</strong> = 일반관리비 ÷ 총영업이익 (낮을수록 우수)
                </span>
                <span className="rounded-md bg-[#F8F9FD] border border-[#E0E3EB] px-2.5 py-1">
                  <strong className="font-semibold text-[#131722]">비이자비중</strong> = 순비이자 ÷ 총영업이익 (높을수록 다각화)
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[10.5px] font-semibold text-[#787B86]">
                    <th rowSpan={2} className="py-2 pr-3 align-bottom whitespace-nowrap">
                      금융지주
                    </th>
                    <th colSpan={7} className="py-1.5 px-2 text-center bg-[#F8F9FD]/70 border-b border-[#E0E3EB]">
                      손익 구조 (누적 금액)
                    </th>
                    <th
                      colSpan={2}
                      className="py-1.5 px-2 text-center bg-[#F0F3FA]/50 border-b border-l border-[#E0E3EB]"
                    >
                      수익성 지표
                    </th>
                  </tr>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2 px-2 text-right whitespace-nowrap">순이자이익</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">순비이자이익</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap bg-[#F8F9FD] border-x border-dashed border-[#D1D4DC] text-[#6A6D78]">
                      (중 순수수료)*
                    </th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">총영업이익</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">일반관리비</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">충당금전입</th>
                    <th className="py-2 px-2 text-right whitespace-nowrap">영업이익</th>
                    <th className="py-2 px-2.5 text-right whitespace-nowrap border-l border-[#E0E3EB]">CIR</th>
                    <th className="py-2 pl-2.5 text-right whitespace-nowrap">비이자비중</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[12.5px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const inc = qoq.current?.incomeStatement;
                    const isBestCir = inc !== undefined && bestCir !== null && inc.cirPct === bestCir;
                    const isBestNonInt =
                      inc !== undefined && bestNonIntShare !== null && inc.nonInterestSharePct === bestNonIntShare;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2">
                            <HoldingLogo id={raw.id} name={raw.shortName} ticker={raw.ticker} brandColor={raw.brandColor} size="sm" />
                            <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.netInterestEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                          {inc ? formatSignedEok(inc.nonInterestEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-[#6A6D78] bg-[#F8F9FD]/80 border-x border-dashed border-[#D1D4DC] whitespace-nowrap">
                          {inc ? formatEok(inc.netFeeEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.totalOperatingRevEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {inc ? formatEok(inc.gnaEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {inc ? formatEok(inc.provisionEok) : '-'}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                          {inc ? formatEok(inc.operatingIncomeEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-semibold whitespace-nowrap border-l border-[#E0E3EB]">
                          {inc ? (
                            <span className={isBestCir ? 'text-[#089981] font-bold' : 'text-[#131722]'}>
                              {formatFixed(inc.cirPct, 1)}%
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 pl-2.5 text-right tabular-nums font-semibold whitespace-nowrap">
                          {inc ? (
                            <span className={isBestNonInt ? 'text-[#2962FF] font-bold' : 'text-[#131722]'}>
                              {formatFixed(inc.nonInterestSharePct, 1)}%
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="mt-2 text-[11px] text-[#787B86]">
              * (중 순수수료)는 순비이자이익 내 주요 구성 항목(참고치)으로, 기타 비이자손익 적자 시 순비이자이익보다 클 수 있음
            </p>

            {/* 접이식 보조표: 순비이자이익 세부 구성 (초기 상태 접힘) */}
            <div className="mt-4 rounded-lg border border-[#E0E3EB] bg-[#F8F9FD]/50">
              <div className="flex items-center justify-between px-4 py-2 hover:bg-[#F0F3FA]/70 transition-colors rounded-lg">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNonInterestOpen((prev) => !prev)}
                    aria-expanded={nonInterestOpen}
                    className="text-xs font-semibold text-[#131722] py-0.5 cursor-pointer"
                  >
                    {nonInterestOpen ? '순비이자이익 세부 구성 접기' : '순비이자이익 세부 구성 보기'}
                  </button>
                  <InfoPopover
                    title="순비이자이익 세부 구성 산식 안내"
                    items={[
                      '순수수료이익 = 수수료수익 − 수수료비용',
                      '보험손익 = 보험수익 − 보험비용 (KB 3Q DART: 보험서비스결과 + 기타보험금융손익). IFRS17 기준 변액·저축성보험 운용이익은 유가증권·파생손익으로, 대응 부채 증가분(보험금융비용)은 보험비용으로 계상되어 서로 상쇄될 수 있습니다.',
                      '유가증권·외환·파생손익 = 유가증권·기타금융자산 평가/처분손익 + 배당금수익 + 외환거래손익 + 파생상품손익 (KB 3Q DART: FVPL 금융상품 순손익)',
                      '기타영업손익 = 충당금환입 + 기타영업수익 − 제충당금전입 − 기타영업비용(예금보험료·신보/기보 출연금 등 법정 비용 포함). 신용손실충당금전입액은 메인 표의 충당금전입 열로 별도 분리됩니다.',
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setNonInterestOpen((prev) => !prev)}
                  aria-label={nonInterestOpen ? '순비이자이익 세부 구성 접기' : '순비이자이익 세부 구성 보기'}
                  className="p-0.5 text-[#6A6D78] hover:text-[#131722] cursor-pointer"
                >
                  {nonInterestOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              {nonInterestOpen && (
                <div className="border-t border-[#E0E3EB] bg-white px-4 py-3 space-y-2.5 rounded-b-lg">
                  {hasAnyNonInterestBreakdown ? (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                              <th className="py-2 pr-3 whitespace-nowrap">금융지주</th>
                              <th className="py-2 px-2.5 text-right whitespace-nowrap">순수수료이익</th>
                              <th className="py-2 px-2.5 text-right whitespace-nowrap">보험손익</th>
                              <th className="py-2 px-2.5 text-right whitespace-nowrap">유가증권·외환·파생손익</th>
                              <th className="py-2 px-2.5 text-right whitespace-nowrap">기타영업손익</th>
                              <th className="py-2 pl-2.5 text-right whitespace-nowrap">순비이자이익 합계</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0F3FA] text-[12.5px]">
                            {rows.map(({ raw, qoq }) => {
                              const active = raw.id === selectedId;
                              const inc = qoq.current?.incomeStatement;
                              const nb = inc?.nonInterestBreakdown;
                              const cellTone = (v: number | null | undefined) =>
                                v === null || v === undefined
                                  ? 'text-[#B2B5BE]'
                                  : v < 0
                                    ? 'text-[#D93848] font-medium'
                                    : 'text-[#434651]';

                              return (
                                <tr
                                  key={`nb-${raw.id}`}
                                  onClick={() => onSelectHolding(raw.id)}
                                  className={`cursor-pointer transition-colors ${
                                    active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                                  }`}
                                >
                                  <td className="py-2.5 pr-3 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <HoldingLogo
                                        id={raw.id}
                                        name={raw.shortName}
                                        ticker={raw.ticker}
                                        brandColor={raw.brandColor}
                                        size="sm"
                                      />
                                      <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                                    </div>
                                  </td>
                                  <td className={`py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${cellTone(nb?.netFeeEok)}`}>
                                    {nb ? formatSignedEok(nb.netFeeEok) : '-'}
                                  </td>
                                  <td className={`py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${cellTone(nb?.insuranceEok)}`}>
                                    {nb && nb.insuranceEok !== null ? formatSignedEok(nb.insuranceEok) : '-'}
                                  </td>
                                  <td className={`py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${cellTone(nb?.securitiesFxDerivEok)}`}>
                                    {nb ? formatSignedEok(nb.securitiesFxDerivEok) : '-'}
                                  </td>
                                  <td className={`py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${cellTone(nb?.otherOperatingEok)}`}>
                                    {nb ? formatSignedEok(nb.otherOperatingEok) : '-'}
                                  </td>
                                  <td className="py-2.5 pl-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                                    {inc ? formatSignedEok(inc.nonInterestEok) : '-'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-[11px] text-[#787B86] leading-relaxed">
                        ※ 각 금융지주 공식 경영공시 「부문별 수지상황」(KB 25.3Q·26.3Q는 DART 요약연결포괄손익계산서) 기준이며, 예보료·출연금·기타영업비용 등은 기타영업손익에 포함됩니다. 보험자회사 미보유(우리 25.1Q~2Q) 또는 별도 미구분(하나 25.1Q~26.1Q) 분기는 &apos;-&apos;로 표기됩니다.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#787B86] py-1">
                      해당 분기의 순비이자이익 세부 구성 데이터가 제공되지 않았습니다.
                    </p>
                  )}
                </div>
              )}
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
                          {cir !== null ? `${formatFixed(cir, 2)}%` : '미제공'}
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
                          {share !== null ? `${formatFixed(share, 1)}%` : '미제공'}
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
                  title="재무상태표 공시 출처 및 안내"
                  items={[
                    ...rows.map(
                      ({ raw, qoq }) =>
                        `${raw.shortName}: ${qoq.current?.sources?.balanceSheet ?? '해당 분기 미제공'}`,
                    ),
                    '자기자본비율 = 연결 자본총계 ÷ 연결 총자산, 부채비율 = 연결 총부채 ÷ 연결 자본총계 기준입니다.',
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                연결재무상태표 기말 기준 · 자기자본비율 = 자본총계 ÷ 자산총계 · 부채비율 = 부채총계 ÷ 자본총계
              </p>
            </div>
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
                        {eqRatio !== null ? `${formatFixed(eqRatio, 2)}%` : '-'}
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {debtRatio !== null ? `${formatFixed(debtRatio, 0)}%` : '-'}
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
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-base font-bold text-[#131722]">5대 지주 업권별 핵심 자회사 순이익 비교</h3>
                <InfoPopover
                  title="업권별 집계 및 지분율 기준 안내"
                  items={[
                    '별도 100%: 각 자회사 별도(개별) 당기순이익 100% 원문 공시 기준입니다.',
                    '지분율 반영: NH투자증권(60.25%)·NH-Amundi(60%)·제주은행(64.01%)·신한EZ손보(91.72%)·동양생명(25.3Q~26.1Q 75.34%, 26.2Q 77.90%, 26.3Q 100%) 등 비완전자회사에 지주 보유 지분율을 적용합니다.',
                    '신한금융 은행 열 및 비은행 기여도는 신한은행·제주은행 합산 기준이며, 우리금융 생명보험은 동양생명·ABL생명 합산 기준입니다.',
                    'NH농협금융은 카드 부문이 NH농협은행 내 사업부로 포함되어 있어 카드 열이 하이픈(-)으로 표기됩니다.',
                    'KB금융 2025.3Q·2026.3Q는 경영공시 원문이 이미지 파일이어서 DART 분기보고서 종속기업 요약재무정보 기준이 반영되어 있습니다.',
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                {selectedQuarter ? `${QUARTER_LABELS[selectedQuarter]} 누적 기준` : '누적 기준'} ·{' '}
                {subsidiaryBasis === 'ownership' ? '지주 보유 지분율 반영' : '자회사 별도 100% 기준'} · 업권 합산 비교
              </p>
            </div>
            {onChangeSubsidiaryBasis && (
              <div
                role="group"
                aria-label="자회사 순이익 산출 기준"
                className="inline-flex rounded-full bg-[#F0F3FA] p-0.5 text-[11px] font-semibold"
              >
                <button
                  type="button"
                  onClick={() => onChangeSubsidiaryBasis('standalone')}
                  className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                    subsidiaryBasis === 'standalone'
                      ? 'bg-[#131722] text-white'
                      : 'text-[#6A6D78] hover:text-[#131722]'
                  }`}
                >
                  별도 100%
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSubsidiaryBasis('ownership')}
                  className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${
                    subsidiaryBasis === 'ownership'
                      ? 'bg-[#131722] text-white'
                      : 'text-[#6A6D78] hover:text-[#131722]'
                  }`}
                >
                  지분율 반영
                </button>
              </div>
            )}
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
                {rows.map(({ raw, qoq }) => {
                  const active = raw.id === selectedId;
                  const sectors: SectorKey[] = ['bank', 'card', 'sec', 'life', 'nonlife', 'capital'];
                  const subs = qoq.subsidiaryShares.length > 0 ? qoq.subsidiaryShares : raw.subsidiaries;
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
                        const v = sumSectorProfit(subs, sec);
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
                        {qoq.nonBankProfitRatioPct !== null
                          ? `${formatFixed(qoq.nonBankProfitRatioPct, 1)}%`
                          : '-'}
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                        {qoq.netIncomeCumEok !== null
                          ? formatEok(qoq.netIncomeCumEok)
                          : formatEok(raw.netIncomeAttrEok)}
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
