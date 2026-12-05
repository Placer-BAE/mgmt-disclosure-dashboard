import quarterlySeriesData from '../data/quarterlySeries.json';
import type {
  HoldingId,
  HoldingRawData,
  LiquidityDetailSection,
  QuarterComparisonMetrics,
  QuarterId,
  QuarterlySnapshot,
} from '../types/holding';
import { formatEok, formatFixed, QUARTER_ORDER } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
const QUARTERLY_SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;

interface LiquidityDetailRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface LiquidityDetailViewProps {
  section: LiquidityDetailSection;
  rows: LiquidityDetailRow[];
  selectedId: HoldingId;
  selectedQuarter: QuarterId;
  onSelectHolding: (id: HoldingId) => void;
}

export function LiquidityDetailView({
  section,
  rows,
  selectedId,
  selectedQuarter,
  onSelectHolding,
}: LiquidityDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Section 1: 바젤Ⅲ 유동성 비율 비교 (LCR · NSFR) */}
      {section === 'ratios' && (
        <section>
          <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 유동성 비율 비교 (LCR · NSFR)</h3>
                <InfoPopover
                  title="LCR · NSFR 규제 기준 및 공시 출처"
                  items={[
                    'LCR(유동성커버리지비율) = 고유동성자산 ÷ 30일간 순현금유출액 (규제 하한 100%).',
                    'LCR은 분기 중 일평균·월말 평균 기준이 적용되어 표기된 고유동성자산 ÷ 순현금유출 단순 나눗셈과 소폭 차이가 날 수 있습니다(원본 공시 수치 기준).',
                    'NSFR(순안정자금조달비율) = 안정자금가용금액(ASF) ÷ 안정자금조달필요금액(RSF) (규제 하한 100%).',
                    ...rows.map(
                      ({ raw, qoq }) => `${raw.shortName}: ${qoq.current?.sources?.km1 ?? '해당 분기 미제공'}`,
                    ),
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                고유동성자산 · 순현금유출 · LCR · 안정자금가용(ASF) · 조달필요(RSF) · NSFR 5대 지주 비교
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
              상단: 당기 비율(%) · 하단: 전분기 대비(QoQ, %p)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-2.5 text-right">고유동성자산</th>
                  <th className="py-2.5 px-2.5 text-right">순현금유출</th>
                  <th className="py-2.5 px-2.5 text-right">LCR (QoQ)</th>
                  <th className="py-2.5 px-2.5 text-right">안정자금가용 (ASF)</th>
                  <th className="py-2.5 px-2.5 text-right">조달필요 (RSF)</th>
                  <th className="py-2.5 pl-2.5 text-right">NSFR (QoQ)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                {rows.map(({ raw, qoq }) => {
                  const active = raw.id === selectedId;
                  const liq = qoq.current?.liquidity;
                  const prevLiq = qoq.previous?.liquidity;
                  const lcrDiff =
                    liq?.lcrPct !== undefined && prevLiq?.lcrPct !== undefined
                      ? Math.round((liq.lcrPct - prevLiq.lcrPct) * 100) / 100
                      : null;
                  const nsfrDiff =
                    liq?.nsfrPct !== undefined && prevLiq?.nsfrPct !== undefined
                      ? Math.round((liq.nsfrPct - prevLiq.nsfrPct) * 100) / 100
                      : null;

                  return (
                    <tr
                      key={raw.id}
                      onClick={() => onSelectHolding(raw.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                      }`}
                    >
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <HoldingLogo
                            id={raw.id}
                            ticker={raw.ticker}
                            name={raw.shortName}
                            brandColor={raw.brandColor}
                            size="sm"
                          />
                          <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {liq?.hqlaEok ? formatEok(liq.hqlaEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {liq?.netOutflowEok ? formatEok(liq.netOutflowEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#131722]">
                          {liq?.lcrPct !== undefined ? `${formatFixed(liq.lcrPct, 2)}%` : '-'}
                        </div>
                        {lcrDiff !== null && (
                          <div className={`text-[11px] font-medium ${lcrDiff >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                            {lcrDiff > 0 ? '+' : ''}
                            {formatFixed(lcrDiff, 2)}%p
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {liq?.asfEok ? formatEok(liq.asfEok) : '-'}
                      </td>
                      <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {liq?.rsfEok ? formatEok(liq.rsfEok) : '-'}
                      </td>
                      <td className="py-3 pl-2.5 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#131722]">
                          {liq?.nsfrPct !== undefined ? `${formatFixed(liq.nsfrPct, 2)}%` : '-'}
                        </div>
                        {nsfrDiff !== null && (
                          <div className={`text-[11px] font-medium ${nsfrDiff >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                            {nsfrDiff > 0 ? '+' : ''}
                            {formatFixed(nsfrDiff, 2)}%p
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-[#787B86]">
            ※ 공시 LCR은 분기 중 일평균(또는 월말 평균) 산출 기준이 적용되어 표기된 고유동성자산 ÷ 순현금유출액 단순 계산치와 소폭 차이가 날 수 있습니다.
          </p>
        </section>
      )}

      {/* Section 2: 자금조달 구조 · 예대비율 비교 */}
      {section === 'funding' && (
        <section className="space-y-6">
          <div>
            <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">자금조달 구조 및 연결 예대비율 비교</h3>
                  <InfoPopover
                    title="자금조달 · 예대비율 산출 기준"
                    items={[
                      '예수금 조달 비중 = 예수부채 ÷ 연결 총부채 (핵심 저원가·안정 자금 비중).',
                      '시장성 조달 비중 = (차입부채 + 사채) ÷ 연결 총부채.',
                      '연결 예대비율 = 연결 총여신 ÷ 예수부채 (참고 지표; 은행 원화 예대율 규제 산식과는 다릅니다).',
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  연결재무상태표 기말 기준 · 예수부채 · 차입/사채 · 예수금 조달 비중 · 연결 예대비율 비교
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
                비중(%) = 연결 총부채 대비 · 예대비율 = 총여신 ÷ 예수부채
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    <th className="py-2.5 px-2.5 text-right">연결 총부채</th>
                    <th className="py-2.5 px-2.5 text-right">예수부채</th>
                    <th className="py-2.5 px-2.5 text-right">차입·사채</th>
                    <th className="py-2.5 px-2.5 text-right">예수금 비중</th>
                    <th className="py-2.5 px-2.5 text-right">시장성 조달 비중</th>
                    <th className="py-2.5 pl-2.5 text-right">총여신 ÷ 예수부채</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const bs = qoq.current?.balanceSheet;
                    const dep = bs?.depositsEok;
                    const mkt = bs?.borrowingsAndBondsEok;
                    const liab = bs?.totalLiabilitiesEok;
                    const depShare = dep && liab ? (dep / liab) * 100 : null;
                    const mktShare = mkt && liab ? (mkt / liab) * 100 : null;
                    const ldr = qoq.totalLoansEok && dep ? (qoq.totalLoansEok / dep) * 100 : null;

                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              ticker={raw.ticker}
                              name={raw.shortName}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {liab ? formatEok(liab) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                          {dep ? formatEok(dep) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {mkt ? formatEok(mkt) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-bold text-[#089981] whitespace-nowrap">
                          {depShare !== null ? `${formatFixed(depShare, 1)}%` : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {mktShare !== null ? `${formatFixed(mktShare, 1)}%` : '-'}
                        </td>
                        <td className="py-3 pl-2.5 text-right tabular-nums font-semibold text-[#2962FF] whitespace-nowrap">
                          {ldr !== null ? `${formatFixed(ldr, 1)}%` : '-'}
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

      {/* Section 3: 7개 분기 LCR · NSFR 추이 매트릭스 */}
      {section === 'trend' && (
        <section className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">분기별 유동성커버리지비율 (LCR) 추이</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  2025년 1분기 ~ 2026년 3분기 5대 지주 LCR 시계열 비교 (규제 하한 100%)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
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
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw }) => {
                    const active = raw.id === selectedId;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              ticker={raw.ticker}
                              name={raw.shortName}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                          </div>
                        </td>
                        {QUARTER_ORDER.map((q) => {
                          const v = QUARTERLY_SERIES[raw.id]?.[q]?.liquidity?.lcrPct;
                          const isSel = q === selectedQuarter;
                          return (
                            <td
                              key={q}
                              className={`py-3 px-2.5 text-right tabular-nums whitespace-nowrap ${
                                isSel ? 'font-bold bg-[#F0F3FA]/60 text-[#131722]' : 'text-[#434651]'
                              }`}
                            >
                              {v !== undefined ? `${formatFixed(v, 2)}%` : '-'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">분기별 순안정자금조달비율 (NSFR) 추이</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  2025년 1분기 ~ 2026년 3분기 5대 지주 NSFR 시계열 비교 (규제 하한 100%)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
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
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw }) => {
                    const active = raw.id === selectedId;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              ticker={raw.ticker}
                              name={raw.shortName}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                          </div>
                        </td>
                        {QUARTER_ORDER.map((q) => {
                          const v = QUARTERLY_SERIES[raw.id]?.[q]?.liquidity?.nsfrPct;
                          const isSel = q === selectedQuarter;
                          return (
                            <td
                              key={q}
                              className={`py-3 px-2.5 text-right tabular-nums whitespace-nowrap ${
                                isSel ? 'font-bold bg-[#F0F3FA]/60 text-[#131722]' : 'text-[#434651]'
                              }`}
                            >
                              {v !== undefined ? `${formatFixed(v, 2)}%` : '-'}
                            </td>
                          );
                        })}
                      </tr>
                    );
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
