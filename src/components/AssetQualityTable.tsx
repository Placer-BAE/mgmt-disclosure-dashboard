import type { HoldingId, HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatEok, formatSignedBp } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

interface AssetQualityRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface AssetQualityTableProps {
  rows: AssetQualityRow[];
  selectedId: HoldingId;
  onSelect: (id: HoldingId) => void;
}

export function AssetQualityTable({ rows, selectedId, onSelect }: AssetQualityTableProps) {
  const quarterLabel = rows[0]?.qoq.quarter ?? '';
  const prevLabel = rows[0]?.qoq.prevQuarter;

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E0E3EB]">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-lg font-bold text-[#131722] tracking-tight">
              5대 금융지주 자산건전성 현황 · {quarterLabel}
            </h3>
            <InfoPopover
              title="대손충당금 적립률 산출 기준"
              items={[
                '5대 지주 공통으로 대손준비금을 제외한 총 대손충당금 ÷ 고정이하여신(NPL) 기준으로 비교합니다.',
                '하나금융은 공시 표의 고정이하 전용 기준 대신, 공시 내 연결 총 대손충당금 잔액 ÷ NPL 기준으로 동일 보정했습니다.',
                'KB금융 2025.1Q~3Q 및 2026.3Q는 DART 분기보고서 요약 기준 수치가 반영되어 있습니다.',
              ]}
            />
          </div>
          <p className="text-xs text-[#6A6D78] mt-0.5">
            {prevLabel ? `총여신·부실채권(NPL)·충당금 적립률 및 ${prevLabel} 대비 변동폭` : '총여신·부실채권(NPL)·충당금 적립률'}
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#787B86]">단위: 억원, 조원, %, bp</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
              <th className="py-2.5 pr-4">금융지주</th>
              <th className="py-2.5 px-3 text-right">연결 총여신</th>
              <th className="py-2.5 px-3 text-right">고정이하여신 (NPL)</th>
              <th className="py-2.5 px-3 text-right">NPL 비율</th>
              <th className="py-2.5 px-3 text-right">NPL 변동</th>
              <th className="py-2.5 pl-3 text-right">대손충당금 적립률</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
            {rows.map(({ raw, qoq }) => {
              const active = raw.id === selectedId;
              return (
                <tr
                  key={raw.id}
                  onClick={() => onSelect(raw.id)}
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
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] font-medium whitespace-nowrap">
                    {qoq.totalLoansEok !== null ? formatEok(qoq.totalLoansEok) : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                    {qoq.current?.nplAmountEok !== undefined ? formatEok(qoq.current.nplAmountEok) : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                    {qoq.nplPct !== null ? `${qoq.nplPct.toFixed(2)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold whitespace-nowrap">
                    {qoq.nplDiffQoQBp !== null ? (
                      <span className={qoq.nplDiffQoQBp <= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                        {formatSignedBp(qoq.nplDiffQoQBp)}
                      </span>
                    ) : (
                      <span className="text-[#787B86]">-</span>
                    )}
                  </td>
                  <td className="py-3.5 pl-3 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                    {qoq.nplCoveragePct !== null ? `${qoq.nplCoveragePct.toFixed(2)}%` : '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
