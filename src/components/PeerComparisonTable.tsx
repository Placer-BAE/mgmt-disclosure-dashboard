import type { ComputedHoldingMetrics, HoldingId, HoldingRawData } from '../types/holding';
import { formatEok, formatJo } from '../utils/metrics';

interface PeerRow {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
}

interface PeerComparisonTableProps {
  rows: PeerRow[];
  selectedId: HoldingId;
  onSelect: (id: HoldingId) => void;
}

export function PeerComparisonTable({ rows, selectedId, onSelect }: PeerComparisonTableProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">5대 금융지주 주요 경영지표 비교</h3>
          <p className="text-xs text-gray-500 mt-0.5">2026년 6월 말(상반기) 연결 경영공시 기준 · 행 클릭 시 상세 전환</p>
        </div>
        <span className="text-[11px] font-medium text-gray-400">단위: 조원, %</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-semibold text-gray-500">
              <th className="py-3 px-5">금융지주</th>
              <th className="py-3 px-4 text-right">지배순이익 (반기)</th>
              <th className="py-3 px-4 text-right">CET1 비율</th>
              <th className="py-3 px-4 text-right">총자본(BIS)</th>
              <th className="py-3 px-4 text-right">총 RWA</th>
              <th className="py-3 px-4 text-right">RWA 밀도</th>
              <th className="py-3 px-4 text-right">ROE</th>
              <th className="py-3 px-5 text-right">고정이하여신(NPL)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs">
            {rows.map(({ raw, metrics }) => {
              const active = raw.id === selectedId;
              return (
                <tr
                  key={raw.id}
                  onClick={() => onSelect(raw.id)}
                  className={`cursor-pointer transition-colors ${
                    active ? 'bg-blue-50/60' : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="py-3.5 px-5 font-semibold text-gray-900">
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
                  <td className="py-3.5 px-4 text-right tabular-nums font-medium text-gray-900">
                    {formatEok(raw.netIncomeAttrEok)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-bold text-blue-600">
                    {metrics.cet1Pct.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-gray-700">
                    {metrics.bisPct.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-gray-700">
                    {formatJo(raw.totalRwaEok, 1)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums text-gray-700">
                    {metrics.rwaDensityPct.toFixed(1)}%
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums font-medium text-emerald-600">
                    {raw.roePct.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-5 text-right tabular-nums text-gray-700">
                    {metrics.nplPct.toFixed(2)}%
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
