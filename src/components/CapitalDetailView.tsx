import { ArrowLeft } from 'lucide-react';
import type {
  CapitalDetailSection,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
  QuarterId,
} from '../types/holding';
import { formatEok, QUARTER_LABELS } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';

interface CapitalDetailRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface CapitalDetailViewProps {
  section: CapitalDetailSection;
  onChangeSection: (sec: CapitalDetailSection) => void;
  onBack: () => void;
  rows: CapitalDetailRow[];
  selectedId: HoldingId;
  selectedQuarter: QuarterId;
  onSelectHolding: (id: HoldingId) => void;
}

const SUB_TABS: { id: CapitalDetailSection; label: string }[] = [
  { id: 'tiers', label: '자본 계층 구성 (CET1 · AT1 · Tier2)' },
  { id: 'ov1', label: 'RWA 세부 산출 내역 (OV1)' },
  { id: 'liquidity', label: '유동성 지표 (LCR · NSFR)' },
];

export function CapitalDetailView({
  section,
  onChangeSection,
  onBack,
  rows,
  selectedId,
  selectedQuarter,
  onSelectHolding,
}: CapitalDetailViewProps) {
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
            자본적정성 및 유동성으로 돌아가기
          </button>
          <h2 className="text-xl font-bold text-[#131722] tracking-tight">
            자본적정성 및 유동성 상세 비교 · {QUARTER_LABELS[selectedQuarter]}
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

      {/* Section 1: 자본 계층 구성 */}
      {section === 'tiers' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 자기자본 계층 구성 비교</h3>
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
              <h3 className="text-base font-bold text-[#131722]">위험가중자산(RWA) 세부 산출 내역 비교 (OV1)</h3>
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

      {/* Section 3: 유동성 지표 (LCR · NSFR) */}
      {section === 'liquidity' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <h3 className="text-base font-bold text-[#131722]">바젤Ⅲ 유동성 지표 비교 (LCR · NSFR)</h3>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                각 금융지주 주력은행 기준 · 규제 하한선 100.0% · 전분기 대비 변동(%p) 병기
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %, %p</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주 (주력은행)</th>
                  <th className="py-2.5 px-3 text-right">고유동성자산 (HQLA)</th>
                  <th className="py-2.5 px-3 text-right">총 순유출금액</th>
                  <th className="py-2.5 px-3 text-right">LCR (QoQ)</th>
                  <th className="py-2.5 px-3 text-right">안정자금가용 (ASF)</th>
                  <th className="py-2.5 px-3 text-right">조달필요 (RSF)</th>
                  <th className="py-2.5 pl-3 text-right">NSFR (QoQ)</th>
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
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} />
                          <span className="font-semibold text-[#131722]">{raw.name}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {liq?.hqlaEok ? formatEok(liq.hqlaEok) : '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {liq?.netOutflowEok ? formatEok(liq.netOutflowEok) : '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#131722]">
                          {liq?.lcrPct !== undefined ? `${liq.lcrPct.toFixed(2)}%` : '-'}
                        </div>
                        {lcrDiff !== null && (
                          <div className={`text-[11px] font-medium ${lcrDiff >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                            {lcrDiff > 0 ? '+' : ''}
                            {lcrDiff.toFixed(2)}%p
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                        {liq?.asfEok ? formatEok(liq.asfEok) : '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {liq?.rsfEok ? formatEok(liq.rsfEok) : '-'}
                      </td>
                      <td className="py-3.5 pl-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-bold text-[#131722]">
                          {liq?.nsfrPct !== undefined ? `${liq.nsfrPct.toFixed(2)}%` : '-'}
                        </div>
                        {nsfrDiff !== null && (
                          <div className={`text-[11px] font-medium ${nsfrDiff >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}`}>
                            {nsfrDiff > 0 ? '+' : ''}
                            {nsfrDiff.toFixed(2)}%p
                          </div>
                        )}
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
