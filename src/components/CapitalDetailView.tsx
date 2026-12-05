import quarterlySeriesData from '../data/quarterlySeries.json';
import type {
  CapitalDetailSection,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
  QuarterId,
  QuarterlySnapshot,
} from '../types/holding';
import { formatEok, formatFixed, formatSignedBp, QUARTER_LABELS, QUARTER_ORDER } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
const QUARTERLY_SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;

interface CapitalDetailRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface CapitalDetailViewProps {
  section: CapitalDetailSection;
  rows: CapitalDetailRow[];
  selectedId: HoldingId;
  selectedQuarter: QuarterId;
  onSelectHolding: (id: HoldingId) => void;
}

export function CapitalDetailView({
  section,
  rows,
  selectedId,
  selectedQuarter,
  onSelectHolding,
}: CapitalDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Section 1: 자본비율 비교 + 자본 계층 구성 */}
      {section === 'tiers' && (
        <section className="space-y-8">
          {/* 1) 바젤Ⅲ 자본비율 · 레버리지비율 · 평균 RW 비교 */}
          <div>
            <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 자본비율 및 레버리지비율 비교</h3>
                  <span className="rounded-full bg-[#F0F3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2962FF]">
                    {QUARTER_LABELS[selectedQuarter]} 기준
                  </span>
                  <InfoPopover
                    title="자본비율 규제 기준 및 공시 출처 (KM1)"
                    items={[
                      'CET1 = 보통주자본 ÷ 총 RWA, Tier 1 = 기본자본 ÷ 총 RWA, BIS = 총자본 ÷ 총 RWA.',
                      '레버리지비율 = 기본자본(Tier 1) ÷ 바젤Ⅲ 총 익스포저 (규제 하한 3.0%).',
                      '평균 RW(평균 위험가중치) = 총 RWA ÷ 바젤Ⅲ 총 익스포저 (낮을수록 저위험 익스포저 비중이 높음 · Tier 1 비율 ≈ 레버리지비율 ÷ 평균 RW).',
                      ...rows.map(
                        ({ raw, qoq }) => `${raw.shortName}: ${qoq.current?.sources?.km1 ?? '공시 요약 기준'}`,
                      ),
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-1">
                  보통주자본비율(CET1) · 기본자본비율(Tier 1) · 총자본비율(BIS) · 레버리지비율 · 평균 RW 5대 지주 비교
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
                상단: 당기 비율(%) · 하단: 전분기 대비(QoQ)
              </span>
            </div>

            {(() => {
              const cet1Vals = rows.map(({ qoq }) => qoq.cet1Pct).filter((v): v is number => v !== null);
              const bestCet1 = cet1Vals.length > 0 ? Math.max(...cet1Vals) : null;
              const bisVals = rows.map(({ qoq }) => qoq.bisPct).filter((v): v is number => v !== null);
              const bestBis = bisVals.length > 0 ? Math.max(...bisVals) : null;
              const levVals = rows
                .map(({ qoq }) => qoq.current?.leverageRatioPct)
                .filter((v): v is number => v !== undefined && v !== null);
              const bestLev = levVals.length > 0 ? Math.max(...levVals) : null;
              const rwVals = rows.map(({ qoq }) => qoq.avgRwPct).filter((v): v is number => v !== null);
              const bestRw = rwVals.length > 0 ? Math.min(...rwVals) : null;

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                        <th className="py-2.5 pr-4 whitespace-nowrap">금융지주</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">보통주자본비율 (CET1)</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">기본자본비율 (Tier 1)</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">총자본비율 (BIS)</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">레버리지비율</th>
                        <th className="py-2.5 pl-3 text-right whitespace-nowrap">평균 RW</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                      {rows.map(({ raw, qoq }) => {
                        const active = raw.id === selectedId;
                        const lev = qoq.current?.leverageRatioPct ?? null;
                        const isBestCet1 = qoq.cet1Pct !== null && bestCet1 !== null && qoq.cet1Pct === bestCet1;
                        const isBestBis = qoq.bisPct !== null && bestBis !== null && qoq.bisPct === bestBis;
                        const isBestLev = lev !== null && bestLev !== null && lev === bestLev;
                        const isBestRw = qoq.avgRwPct !== null && bestRw !== null && qoq.avgRwPct === bestRw;

                        return (
                          <tr
                            key={`ratio-${raw.id}`}
                            onClick={() => onSelectHolding(raw.id)}
                            className={`cursor-pointer transition-colors ${
                              active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                            }`}
                          >
                            <td className="py-3.5 pr-4 whitespace-nowrap">
                              <div className="flex items-center gap-2.5">
                                <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} />
                                <span className="font-semibold text-[#131722]">{raw.name}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                              <div className={`font-bold ${isBestCet1 ? 'text-[#2962FF]' : 'text-[#131722]'}`}>
                                {qoq.cet1Pct !== null ? `${formatFixed(qoq.cet1Pct, 2)}%` : '-'}
                              </div>
                              {qoq.cet1DiffQoQBp !== null && (
                                <div
                                  className={`text-[11px] font-medium ${
                                    qoq.cet1DiffQoQBp >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                                  }`}
                                >
                                  QoQ {formatSignedBp(qoq.cet1DiffQoQBp)}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                              {qoq.tier1Pct !== null ? `${formatFixed(qoq.tier1Pct, 2)}%` : '-'}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                              <div className={`font-semibold ${isBestBis ? 'text-[#2962FF]' : 'text-[#131722]'}`}>
                                {qoq.bisPct !== null ? `${formatFixed(qoq.bisPct, 2)}%` : '-'}
                              </div>
                              {qoq.bisDiffQoQBp !== null && (
                                <div
                                  className={`text-[11px] font-medium ${
                                    qoq.bisDiffQoQBp >= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                                  }`}
                                >
                                  QoQ {formatSignedBp(qoq.bisDiffQoQBp)}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                              <span className={`font-semibold ${isBestLev ? 'text-[#089981]' : 'text-[#131722]'}`}>
                                {lev !== null ? `${formatFixed(lev, 2)}%` : '-'}
                              </span>
                            </td>
                            <td className="py-3.5 pl-3 text-right tabular-nums whitespace-nowrap">
                              <div className={`font-semibold ${isBestRw ? 'text-[#089981]' : 'text-[#131722]'}`}>
                                {qoq.avgRwPct !== null ? `${formatFixed(qoq.avgRwPct, 2)}%` : '-'}
                              </div>
                              {qoq.avgRwDiffQoQPp !== null && (
                                <div className="text-[11px] text-[#787B86]">
                                  QoQ {qoq.avgRwDiffQoQPp > 0 ? '+' : ''}
                                  {formatFixed(qoq.avgRwDiffQoQPp, 2)}%p
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>

          {/* 2) 바젤Ⅲ 자기자본 계층 구성 비교 (금액 및 CET1 구성비) */}
          <div>
            <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 자기자본 계층 구성 비교</h3>
                  <InfoPopover
                    title="자기자본 계층 구성 기준 (KM1)"
                    items={[
                      '기타기본자본(AT1) = 기본자본(Tier 1) − 보통주자본(CET1) (신종자본증권 등).',
                      '보완자본(Tier 2) = 총자본(BIS) − 기본자본(Tier 1) (후순위채 등).',
                      'CET1 구성비 = 보통주자본(CET1) ÷ 총자본(BIS) × 100.',
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  보통주자본(CET1) · 기타기본자본(AT1 = Tier1 − CET1) · 보완자본(Tier2 = BIS − Tier1) · 총자본(BIS)
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
                CET1 구성비 = 보통주자본 ÷ 총자본(BIS)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4 whitespace-nowrap">금융지주</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">보통주자본 (CET1)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">기타기본자본 (AT1)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">보완자본 (Tier2)</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">총자본 (BIS)</th>
                    <th className="py-2.5 pl-3 text-right whitespace-nowrap">CET1 구성비</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const cet1 = qoq.current?.cet1CapitalEok ?? null;
                    const tier1 = qoq.current?.tier1CapitalEok ?? null;
                    const bis = qoq.current?.bisCapitalEok ?? null;
                    const at1 = cet1 !== null && tier1 !== null ? tier1 - cet1 : null;
                    const tier2 = tier1 !== null && bis !== null ? bis - tier1 : null;
                    const cet1Share = cet1 !== null && bis && bis > 0 ? (cet1 / bis) * 100 : null;

                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} />
                            <span className="font-semibold text-[#131722]">{raw.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                          {cet1 !== null ? formatEok(cet1) : '-'}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                          {at1 !== null ? formatEok(at1) : '-'}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                          {tier2 !== null ? formatEok(tier2) : '-'}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                          {bis !== null ? formatEok(bis) : '-'}
                        </td>
                        <td className="py-3.5 pl-3 text-right tabular-nums font-semibold text-[#2962FF] whitespace-nowrap">
                          {cet1Share !== null ? `${formatFixed(cet1Share, 1)}%` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: RWA 세부 산출 내역 */}
      {section === 'ov1' && (
        <section className="space-y-8">
          {/* 1) 상단 총괄표: 신용 · 시장 · 운영 RWA */}
          <div>
            <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">리스크 유형별 RWA 총괄 비교</h3>
                  <InfoPopover
                    title="공시 출처 (위험가중자산 개황)"
                    items={rows.map(
                      ({ raw, qoq }) => `${raw.shortName}: ${qoq.current?.sources?.ov1 ?? '해당 분기 미제공'}`,
                    )}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  신용 · 시장 · 운영 리스크별 위험가중자산 규모 및 총 RWA 대비 비중
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
                상단: 금액 · 하단: 총 RWA 대비 비중(%) · 합계열 QoQ
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    <th className="py-2.5 px-3 text-right">신용 RWA</th>
                    <th className="py-2.5 px-3 text-right">시장 RWA</th>
                    <th className="py-2.5 px-3 text-right">운영 RWA</th>
                    <th className="py-2.5 pl-3 text-right">총 RWA (QoQ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const tot = qoq.totalRwaEok ?? 0;
                    const cr = qoq.current?.creditRwaEok ?? null;
                    const mk = qoq.current?.marketRwaEok ?? null;
                    const op = qoq.current?.operationalRwaEok ?? null;
                    const growth = qoq.rwaGrowthQoQPct;
                    return (
                      <tr
                        key={`rwa-top-${raw.id}`}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} size="sm" />
                            <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#131722]">{cr !== null ? formatEok(cr) : '-'}</div>
                          {cr !== null && tot > 0 && (
                            <div className="text-[11px] text-[#787B86]">{formatFixed((cr / tot) * 100, 1)}%</div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-medium text-[#131722]">{mk !== null ? formatEok(mk) : '-'}</div>
                          {mk !== null && tot > 0 && (
                            <div className="text-[11px] text-[#787B86]">{formatFixed((mk / tot) * 100, 1)}%</div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-medium text-[#131722]">{op !== null ? formatEok(op) : '-'}</div>
                          {op !== null && tot > 0 && (
                            <div className="text-[11px] text-[#787B86]">{formatFixed((op / tot) * 100, 1)}%</div>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-bold text-[#131722]">{tot > 0 ? formatEok(tot) : '-'}</div>
                          {growth !== null && (
                            <div className={`text-[11px] font-medium ${growth <= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                              {growth > 0 ? '+' : ''}
                              {formatFixed(growth, 1)}%
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2) 하단 세부표: 신용 RWA 세부 항목 (신용리스크 표준방법과 내부등급법의 비교) */}
          <div>
            <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">신용 RWA 세부 산출 내역</h3>
                  <InfoPopover
                    title="신용리스크 표준방법과 내부등급법의 비교 (CMS2)"
                    items={[
                      '각 금융지주 경영공시 「신용리스크 표준방법과 내부등급법의 비교」 서식의 합계(내부모형+표준방법) 기준입니다.',
                      '특수금융 셀 하단의 "부동산" 수치는 특수금융 내 수익창출 부동산·고변동성 상업용 부동산(내역 항목)입니다.',
                      '우리금융의 경우 원본 공시(CMS2) 표기 기준상 부동산 익스포저가 특수금융 합계보다 크게 기재되어 있으며, 원본 공시 수치를 그대로 반영했습니다.',
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  신용리스크 표준방법과 내부등급법의 비교 기준 · 정부 · 은행/기타금융 · 주식 · 적격매출채권 · 기업 · 소매 · 특수금융(부동산) · 기타
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
                상단: 금액 · 하단: 신용 RWA 합계 대비 비중(%)
              </span>
            </div>

            <div className="overflow-x-auto table-scroll">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-3 whitespace-nowrap">금융지주</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">정부</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">은행·기타금융</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">주식</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">적격매출채권</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">기업</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">소매</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">특수금융(부동산)</th>
                    <th className="py-2.5 px-1.5 text-right whitespace-nowrap">기타</th>
                    <th className="py-2.5 pl-1.5 text-right whitespace-nowrap">신용 RWA 합계</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[12px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const c = qoq.current?.cms2;
                    const tot = c?.totalEok ?? 0;
                    const share = (v: number) => (tot > 0 ? `${formatFixed((v / tot) * 100, 1)}%` : null);
                    const realEstateExceedsSpecial = Boolean(c && c.realEstateEok > c.specialEok);
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} size="sm" />
                            <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#6A6D78]">{c ? formatEok(c.govEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.govEok)}</div>}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#6A6D78]">{c ? formatEok(c.bankEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.bankEok)}</div>}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#6A6D78]">{c ? formatEok(c.equityEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.equityEok)}</div>}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#6A6D78]">
                            {c && c.receivableEok > 0 ? formatEok(c.receivableEok) : '-'}
                          </div>
                          {c && c.receivableEok > 0 && tot > 0 && (
                            <div className="text-[11px] text-[#787B86]">{share(c.receivableEok)}</div>
                          )}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#131722]">{c ? formatEok(c.corpEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.corpEok)}</div>}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="font-medium text-[#131722]">{c ? formatEok(c.retailEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.retailEok)}</div>}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#434651]">{c ? formatEok(c.specialEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.specialEok)}</div>}
                          {c && c.realEstateEok > 0 && (
                            <div className="text-[10.5px] text-[#787B86]">
                              부동산 {formatEok(c.realEstateEok)}
                              {tot > 0 ? ` (${share(c.realEstateEok)})` : ''}
                              {realEstateExceedsSpecial ? '*' : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#6A6D78]">{c ? formatEok(c.otherEok) : '-'}</div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">{share(c.otherEok)}</div>}
                        </td>
                        <td className="py-3 pl-1.5 text-right tabular-nums whitespace-nowrap">
                          <div className="font-bold text-[#131722]">
                            {c ? formatEok(c.totalEok) : qoq.current?.creditRwaEok ? formatEok(qoq.current.creditRwaEok) : '-'}
                          </div>
                          {c && tot > 0 && <div className="text-[11px] text-[#787B86]">100.0%</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {rows.some(({ qoq }) => qoq.current?.cms2 && qoq.current.cms2.realEstateEok > qoq.current.cms2.specialEok) && (
              <p className="mt-2 text-[11px] text-[#787B86]">
                * 우리금융의 부동산 익스포저가 특수금융 합계보다 크게 표기된 항목은 원본 경영공시(CMS2) 기재 기준을 그대로 반영한 것입니다.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Section 3: 보험자회사 K-ICS 지급여력비율 비교 */}
      {section === 'kics' && (
        <section className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">5대 지주 보험자회사 K-ICS 지급여력비율 비교</h3>
                  <InfoPopover
                    title="K-ICS (신지급여력제도) 기준 안내"
                    items={[
                      'K-ICS = 가용자본 ÷ 요구자본 × 100 (법정 최소 기준 100%, 금융당국 권고 기준 130%).',
                      '각 금융지주 경영공시 「자회사 자본적정성 현황」 기준이며, 분기 말 수치는 잠정 기준이 포함될 수 있습니다.',
                      '우리금융(동양생명·ABL생명)은 2025년 7월 자회사 편입 이후(2025-3Q~)부터 공시됩니다.',
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  생명보험 · 손해보험 자회사별 지급여력비율(K-ICS), 전분기 대비 변동(%p), 금융당국 권고기준(130%) 대비 여력
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    <th className="py-2.5 px-3">보험자회사</th>
                    <th className="py-2.5 px-2.5 text-center">업권</th>
                    <th className="py-2.5 px-3 text-right">K-ICS 비율</th>
                    <th className="py-2.5 px-3 text-right">전분기 대비</th>
                    <th className="py-2.5 px-3 text-right">권고(130%) 대비</th>
                    <th className="py-2.5 pl-3 w-40 hidden sm:table-cell">건전성 수준</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.flatMap(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const list = qoq.current?.kics ?? [];
                    const prevList = qoq.previous?.kics ?? [];
                    if (list.length === 0) {
                      return [
                        <tr
                          key={`${raw.id}-empty`}
                          onClick={() => onSelectHolding(raw.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                          }`}
                        >
                          <td className="py-3 pr-4 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.shortName} brandColor={raw.brandColor} size="sm" />
                              <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                            </div>
                          </td>
                          <td colSpan={6} className="py-3 px-3 text-xs text-[#787B86]">
                            해당 분기 보험자회사 K-ICS 공시 내역 없음
                          </td>
                        </tr>,
                      ];
                    }
                    return list.map((ins) => {
                      const prevMatch = prevList.find((p) => p.name === ins.name);
                      const diff = prevMatch ? ins.ratioPct - prevMatch.ratioPct : null;
                      const buffer = ins.ratioPct - 130;
                      const barPct = Math.min(100, (ins.ratioPct / 400) * 100);
                      return (
                        <tr
                          key={`${raw.id}-${ins.name}`}
                          onClick={() => onSelectHolding(raw.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                          }`}
                        >
                          <td className="py-3 pr-4 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.shortName} brandColor={raw.brandColor} size="sm" />
                              <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-medium text-[#131722] whitespace-nowrap">{ins.name}</td>
                          <td className="py-3 px-2.5 text-center whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                ins.type === '생보'
                                  ? 'bg-[#FDF2F8] text-[#DB2777]'
                                  : 'bg-[#ECFDF5] text-[#059669]'
                              }`}
                            >
                              {ins.type}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                            {formatFixed(ins.ratioPct, 2)}%
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-medium whitespace-nowrap">
                            {diff !== null ? (
                              <span className={diff >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                                {diff > 0 ? '+' : ''}
                                {formatFixed(diff, 2)}%p
                              </span>
                            ) : (
                              <span className="text-[#787B86]">-</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-semibold whitespace-nowrap">
                            <span className={buffer >= 20 ? 'text-[#089981]' : buffer >= 0 ? 'text-[#2962FF]' : 'text-[#F23645]'}>
                              {buffer >= 0 ? '+' : ''}
                              {formatFixed(buffer, 1)}%p
                            </span>
                          </td>
                          <td className="py-3 pl-3 hidden sm:table-cell">
                            <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${barPct}%`,
                                  backgroundColor: ins.ratioPct >= 150 ? '#089981' : ins.ratioPct >= 130 ? '#2962FF' : '#F23645',
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 7개 분기 보험자회사 K-ICS 추이 매트릭스 */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">분기별 보험자회사 K-ICS 추이 (2025.1Q ~ 2026.3Q)</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  선택 분기({selectedQuarter}) 강조 표시 · 5대 지주 주요 보험자회사 지급여력비율 시계열
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">보험자회사</th>
                    {QUARTER_ORDER.map((q) => (
                      <th
                        key={q}
                        className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                          q === selectedQuarter ? 'text-[#2962FF] font-bold bg-[#F0F3FA]/60' : ''
                        }`}
                      >
                        {q}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[12.5px]">
                  {rows.flatMap(({ raw }) => {
                    const active = raw.id === selectedId;
                    const latestKics = QUARTERLY_SERIES[raw.id]?.['2026-3Q']?.kics ?? [];
                    return latestKics.map((ins) => (
                      <tr
                        key={`trend-${raw.id}-${ins.name}`}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-2.5 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.shortName} brandColor={raw.brandColor} size="sm" />
                            <span className="font-semibold text-[#131722]">{ins.name}</span>
                          </div>
                        </td>
                        {QUARTER_ORDER.map((q) => {
                          const match = QUARTERLY_SERIES[raw.id]?.[q]?.kics?.find((k) => k.name === ins.name);
                          const isSel = q === selectedQuarter;
                          return (
                            <td
                              key={q}
                              className={`py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap ${
                                isSel ? 'font-bold bg-[#F0F3FA]/60 text-[#131722]' : 'text-[#434651]'
                              }`}
                            >
                              {match ? `${formatFixed(match.ratioPct, 1)}%` : '-'}
                            </td>
                          );
                        })}
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
