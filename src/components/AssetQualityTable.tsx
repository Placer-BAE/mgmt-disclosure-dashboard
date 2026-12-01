import type { HoldingId, HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatEok, formatSignedBp } from '../utils/metrics';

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
          <h3 className="text-lg font-bold text-[#131722] tracking-tight">
            5대 금융지주 자산건전성 현황 · {quarterLabel}
          </h3>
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
              <th className="py-2.5 px-3 text-right">대손충당금 적립률</th>
              <th className="py-2.5 pl-3 text-right">RWA 밀도 (QoQ)</th>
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
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: raw.brandColor }}
                      >
                        {raw.ticker}
                      </span>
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
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                    {qoq.nplCoveragePct !== null ? `${qoq.nplCoveragePct.toFixed(2)}%` : '-'}
                  </td>
                  <td className="py-3.5 pl-3 text-right tabular-nums whitespace-nowrap">
                    <div className="font-medium text-[#131722]">
                      {qoq.rwaDensityPct !== null ? `${qoq.rwaDensityPct.toFixed(2)}%` : '-'}
                    </div>
                    {qoq.rwaDensityDiffQoQPp !== null && (
                      <div className="text-[11px] text-[#787B86]">
                        {qoq.rwaDensityDiffQoQPp > 0 ? '+' : ''}
                        {qoq.rwaDensityDiffQoQPp.toFixed(2)}%p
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
  );
}
