import type { HoldingId, HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatEok, formatFixed, formatJo, formatSignedBp } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';

interface PeerRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface PeerComparisonTableProps {
  rows: PeerRow[];
  selectedId: HoldingId;
  onSelect: (id: HoldingId) => void;
}

export function PeerComparisonTable({ rows, selectedId, onSelect }: PeerComparisonTableProps) {
  const quarterLabel = rows[0]?.qoq.quarter ?? '';
  const prevLabel = rows[0]?.qoq.prevQuarter;

  return (
    <section>
      <div className="flex flex-wrap items-start sm:items-end justify-between gap-2 pb-3 border-b border-[#E0E3EB]">
        <div>
          <h3 className="text-lg font-bold text-[#131722] tracking-tight">
            5대 금융지주 비교 · {quarterLabel}
          </h3>
          <p className="text-xs text-[#6A6D78] mt-0.5">
            {prevLabel ? `직전 분기(${prevLabel}) 대비 변동폭(QoQ) 기준 · 행 클릭 시 전환` : '행 클릭 시 전환'}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-[#E0E3EB] bg-[#F8F9FD] px-2.5 py-1 text-[11px] font-medium text-[#6A6D78]">
          상단: 누적·기말 수치 · 하단: 당분기 순증 / 전분기 대비(QoQ)
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
              <th className="py-2.5 pr-4">금융지주</th>
              <th className="py-2.5 px-3 text-right">연결 순이익 (지배주주)</th>
              <th className="py-2.5 px-3 text-right">CET1 비율</th>
              <th className="py-2.5 px-3 text-right">CET1 변동</th>
              <th className="py-2.5 px-3 text-right">총자본(BIS)</th>
              <th className="py-2.5 px-3 text-right">총 RWA</th>
              <th className="py-2.5 px-3 text-right">평균 RW</th>
              <th className="py-2.5 px-3 text-right">ROE</th>
              <th className="py-2.5 pl-3 text-right">NPL 비율</th>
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
                  <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                    <div className="font-semibold text-[#131722]">
                      {qoq.netIncomeCumEok !== null ? formatEok(qoq.netIncomeCumEok) : '-'}
                    </div>
                    {!qoq.quarter.endsWith('-1Q') && qoq.netIncomeQuarterEok !== null && (
                      <div className="text-[11px] text-[#787B86]">
                        당분기 +{formatEok(qoq.netIncomeQuarterEok)}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-bold text-[#131722] whitespace-nowrap">
                    {qoq.cet1Pct !== null ? `${formatFixed(qoq.cet1Pct, 2)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold whitespace-nowrap">
                    {qoq.cet1DiffQoQBp !== null ? (
                      <span className={qoq.cet1DiffQoQBp >= 0 ? 'text-[#089981]' : 'text-[#F23645]'}>
                        {formatSignedBp(qoq.cet1DiffQoQBp)}
                      </span>
                    ) : (
                      <span className="text-[#787B86]">-</span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                    {qoq.bisPct !== null ? `${formatFixed(qoq.bisPct, 2)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums whitespace-nowrap">
                    <div className="text-[#131722] font-medium">
                      {qoq.totalRwaEok !== null ? formatJo(qoq.totalRwaEok, 1) : '-'}
                    </div>
                    {qoq.rwaGrowthQoQPct !== null && (
                      <div className="text-[11px] text-[#787B86]">
                        {qoq.rwaGrowthQoQPct > 0 ? '+' : ''}
                        {formatFixed(qoq.rwaGrowthQoQPct, 2)}%
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums text-[#131722] whitespace-nowrap">
                    {qoq.avgRwPct !== null ? `${formatFixed(qoq.avgRwPct, 1)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold text-[#131722] whitespace-nowrap">
                    {qoq.roePct !== null ? `${formatFixed(qoq.roePct, 2)}%` : '-'}
                  </td>
                  <td className="py-3.5 pl-3 text-right tabular-nums whitespace-nowrap">
                    <div className="text-[#131722] font-medium">
                      {qoq.nplPct !== null ? `${formatFixed(qoq.nplPct, 2)}%` : '-'}
                    </div>
                    {qoq.nplDiffQoQBp !== null && (
                      <div
                        className={`text-[11px] font-medium ${
                          qoq.nplDiffQoQBp <= 0 ? 'text-[#089981]' : 'text-[#F23645]'
                        }`}
                      >
                        {formatSignedBp(qoq.nplDiffQoQBp)}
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
