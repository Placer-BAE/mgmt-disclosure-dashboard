import type { HoldingId, HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatEok, formatJo, formatSignedBp } from '../utils/metrics';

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
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-gray-100">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">5대 금융지주 주요 경영지표 비교 ({quarterLabel})</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            {prevLabel ? `직전 분기(${prevLabel}) 대비 변동폭(QoQ) 병기 · 행 클릭 시 상세 전환` : '행 클릭 시 상세 전환'}
          </p>
        </div>
        <span className="text-[11px] font-medium text-gray-400">단위: 억원, 조원, %, bp</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500">
              <th className="py-3 px-5">금융지주</th>
              <th className="py-3 px-4 text-right">분기 순이익 (QoQ)</th>
              <th className="py-3 px-4 text-right">CET1 비율 (QoQ)</th>
              <th className="py-3 px-4 text-right">총자본(BIS)</th>
              <th className="py-3 px-4 text-right">총 RWA (QoQ)</th>
              <th className="py-3 px-4 text-right">RWA 밀도</th>
              <th className="py-3 px-4 text-right">ROE</th>
              <th className="py-3 px-5 text-right">고정이하여신(NPL)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs">
            {rows.map(({ raw, qoq }) => {
              const active = raw.id === selectedId;
              return (
                <tr
                  key={raw.id}
                  onClick={() => onSelect(raw.id)}
                  className={`cursor-pointer transition-colors ${
                    active ? 'bg-blue-50/60' : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="py-3.5 px-5 font-semibold text-gray-900 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: raw.brandColor }}
                      >
                        {raw.ticker}
                      </span>
                      <span>{raw.name}</span>
                      {active && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-medium text-white">
                          선택됨
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      {qoq.netIncomeQuarterEok !== null ? formatEok(qoq.netIncomeQuarterEok) : '-'}
                    </div>
                    {qoq.netIncomeQoQPct !== null && (
                      <div
                        className={`text-[10.5px] font-medium ${
                          qoq.netIncomeQoQPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {qoq.netIncomeQoQPct >= 0 ? '▲' : '▼'} {qoq.netIncomeQoQPct > 0 ? '+' : ''}
                        {qoq.netIncomeQoQPct}%
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    <div className="font-bold text-blue-600">
                      {qoq.cet1Pct !== null ? `${qoq.cet1Pct.toFixed(2)}%` : '-'}
                    </div>
                    {qoq.cet1DiffQoQBp !== null && (
                      <div
                        className={`text-[10.5px] font-medium ${
                          qoq.cet1DiffQoQBp >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {formatSignedBp(qoq.cet1DiffQoQBp)}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-gray-700 whitespace-nowrap">
                    {qoq.bisPct !== null ? `${qoq.bisPct.toFixed(2)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    <div className="text-gray-800 font-medium">
                      {qoq.totalRwaEok !== null ? formatJo(qoq.totalRwaEok, 1) : '-'}
                    </div>
                    {qoq.rwaGrowthQoQPct !== null && (
                      <div className="text-[10.5px] text-gray-500">
                        {qoq.rwaGrowthQoQPct > 0 ? '+' : ''}
                        {qoq.rwaGrowthQoQPct.toFixed(2)}%
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-gray-700 whitespace-nowrap">
                    {qoq.rwaDensityPct !== null ? `${qoq.rwaDensityPct.toFixed(1)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-medium text-emerald-600 whitespace-nowrap">
                    {qoq.roePct !== null ? `${qoq.roePct.toFixed(2)}%` : '-'}
                  </td>
                  <td className="py-3.5 px-5 text-right tabular-nums whitespace-nowrap">
                    <div className="text-gray-800 font-medium">
                      {qoq.nplPct !== null ? `${qoq.nplPct.toFixed(2)}%` : '-'}
                    </div>
                    {qoq.nplDiffQoQBp !== null && (
                      <div
                        className={`text-[10.5px] ${
                          qoq.nplDiffQoQBp <= 0 ? 'text-emerald-600' : 'text-rose-600'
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
    </div>
  );
}
