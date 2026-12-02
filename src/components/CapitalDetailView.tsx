import type {
  CapitalDetailSection,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
} from '../types/holding';
import { formatEok } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

interface CapitalDetailRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface CapitalDetailViewProps {
  section: CapitalDetailSection;
  rows: CapitalDetailRow[];
  selectedId: HoldingId;
  onSelectHolding: (id: HoldingId) => void;
}

export function CapitalDetailView({
  section,
  rows,
  selectedId,
  onSelectHolding,
}: CapitalDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Section 1: 자본 계층 구성 */}
      {section === 'tiers' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 자기자본 계층 구성 비교</h3>
                <InfoPopover
                  title="공시 출처 (주요 건전성 지표 KM1)"
                  items={rows.map(
                    ({ raw, qoq }) => `${raw.shortName}: ${qoq.current?.sources?.km1 ?? '공시 요약 기준'}`,
                  )}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                보통주자본(CET1) · 기타기본자본(AT1 = Tier1 - CET1) · 보완자본(Tier2 = BIS - Tier1)
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-3 text-right">보통주자본 (CET1)</th>
                  <th className="py-2.5 px-3 text-right">기타기본자본 (AT1)</th>
                  <th className="py-2.5 px-3 text-right">보완자본 (Tier2)</th>
                  <th className="py-2.5 px-3 text-right">총자본 (BIS)</th>
                  <th className="py-2.5 px-3 text-right">CET1 구성비</th>
                  <th className="py-2.5 pl-3 text-right">레버리지비율</th>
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
                  const lev = qoq.current?.leverageRatioPct ?? null;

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
                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#131722]">{cet1 !== null ? formatEok(cet1) : '-'}</div>
                        <div className="text-[11px] text-[#787B86]">{qoq.cet1Pct !== null ? `${qoq.cet1Pct.toFixed(2)}%` : ''}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {at1 !== null ? formatEok(at1) : '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {tier2 !== null ? formatEok(tier2) : '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-[#131722]">{bis !== null ? formatEok(bis) : '-'}</div>
                        <div className="text-[11px] text-[#787B86]">{qoq.bisPct !== null ? `${qoq.bisPct.toFixed(2)}%` : ''}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#2962FF] whitespace-nowrap">
                        {cet1Share !== null ? `${cet1Share.toFixed(1)}%` : '-'}
                      </td>
                      <td className="py-3.5 pl-3 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                        {lev !== null ? `${lev.toFixed(2)}%` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section 2: RWA 세부 산출 내역 (OV1) */}
      {section === 'ov1' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">위험가중자산(RWA) 세부 산출 내역 비교 (OV1)</h3>
                <InfoPopover
                  title="공시 출처 (위험가중자산 개황 OV1)"
                  items={rows.map(
                    ({ raw, qoq }) => `${raw.shortName}: ${qoq.current?.sources?.ov1 ?? '해당 분기 미제공'}`,
                  )}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                바젤Ⅲ OV1 공시 서식 기준 · 신용(표준/IRB) · CCR · CVA · 주식 · 집합투자증권 · 250% 적용 · 시장 · 운영
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-2.5 text-right">순수 신용</th>
                  <th className="py-2.5 px-2.5 text-right">거래상대방(CCR)</th>
                  <th className="py-2.5 px-2.5 text-right">CVA</th>
                  <th className="py-2.5 px-2.5 text-right">주식</th>
                  <th className="py-2.5 px-2.5 text-right">집합투자(CIU)</th>
                  <th className="py-2.5 px-2.5 text-right">250% 적용</th>
                  <th className="py-2.5 px-2.5 text-right">시장 RWA</th>
                  <th className="py-2.5 px-2.5 text-right">운영 RWA</th>
                  <th className="py-2.5 pl-2.5 text-right">총 RWA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-[12.5px]">
                {rows.map(({ raw, qoq }) => {
                  const active = raw.id === selectedId;
                  const ov1 = qoq.current?.ov1;
                  return (
                    <tr
                      key={raw.id}
                      onClick={() => onSelectHolding(raw.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                      }`}
                    >
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} />
                          <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.creditPureEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.ccrEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.cvaEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.equityEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.ciuEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {ov1 ? formatEok(ov1.threshold250Eok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {qoq.current?.marketRwaEok ? formatEok(qoq.current.marketRwaEok) : '-'}
                      </td>
                      <td className="py-3.5 px-2.5 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {qoq.current?.operationalRwaEok ? formatEok(qoq.current.operationalRwaEok) : '-'}
                      </td>
                      <td className="py-3.5 pl-2.5 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                        {qoq.totalRwaEok ? formatEok(qoq.totalRwaEok) : '-'}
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
