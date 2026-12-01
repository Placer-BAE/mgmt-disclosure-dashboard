import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CapitalWaterfallItem, HoldingRawData, QuarterComparisonMetrics } from '../types/holding';
import { formatEok, formatSignedBp } from '../utils/metrics';

interface Cet1DetailModalProps {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
  initialIndex: number;
  onClose: () => void;
}

function getQoQStepExplanation(
  item: CapitalWaterfallItem,
  index: number,
  qoq: QuarterComparisonMetrics,
): { title: string; role: string; description: string } {
  const currCap = qoq.current?.cet1CapitalEok ?? 0;
  const prevCap = qoq.previous?.cet1CapitalEok ?? 0;
  const capDiff = currCap - prevCap;
  const currRwa = qoq.totalRwaEok ?? 0;
  const prevRwa = qoq.previous?.totalRwaEok ?? 0;
  const rwaDiff = currRwa - prevRwa;

  if (index === 0) {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%)`,
      role: `직전 분기 말 (${qoq.prevQuarter ?? '-'})`,
      description: `직전 분기 말 보통주자본 ${formatEok(prevCap)} 원, 총 위험가중자산 ${formatEok(prevRwa)} 원 기준의 출발점 CET1 비율입니다.`,
    };
  }
  if (item.type === 'base') {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%)`,
      role: `기준 분기 말 (${qoq.quarter})`,
      description: `기준 분기 말 보통주자본 ${formatEok(currCap)} 원을 총 위험가중자산 ${formatEok(currRwa)} 원으로 나눈 확정 CET1 비율입니다. 전분기 대비 ${qoq.cet1DiffQoQBp !== null ? formatSignedBp(qoq.cet1DiffQoQBp) : '-'} 변동했습니다.`,
    };
  }
  if (item.label.includes('보통주자본')) {
    return {
      title: `${item.label} (${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p)`,
      role: '분자(보통주자본) 변동 효과',
      description: `분기 순이익 유입 및 배당·기타포괄손익(OCI) 조정 등으로 보통주자본이 전분기 대비 ${capDiff >= 0 ? '+' : ''}${formatEok(capDiff)} 원 변동하며 CET1 비율에 ${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p 영향을 주었습니다.`,
    };
  }
  return {
    title: `${item.label} (${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p)`,
    role: '분모(위험가중자산) 변동 효과',
    description: `총 위험가중자산(RWA)이 전분기 대비 ${rwaDiff >= 0 ? '+' : ''}${formatEok(rwaDiff)} 원(${qoq.rwaGrowthQoQPct !== null ? `${qoq.rwaGrowthQoQPct > 0 ? '+' : ''}${qoq.rwaGrowthQoQPct}%` : '-'}) 변동함에 따라 분모 크기가 달라져 CET1 비율에 ${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p 영향을 주었습니다.`,
  };
}

export function Cet1DetailModal({ raw, qoq, initialIndex, onClose }: Cet1DetailModalProps) {
  const items = qoq.qoqWaterfall;
  const [activeIdx, setActiveIdx] = useState<number>(Math.min(initialIndex, Math.max(0, items.length - 1)));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const currCap = qoq.current?.cet1CapitalEok ?? 0;
  const prevCap = qoq.previous?.cet1CapitalEok ?? 0;
  const capDiff = currCap - prevCap;
  const currRwa = qoq.totalRwaEok ?? 0;
  const prevRwa = qoq.previous?.totalRwaEok ?? 0;
  const rwaDiff = currRwa - prevRwa;

  let running = items[0]?.valuePct ?? 0;
  const bridgeRows = items.map((item, idx) => {
    let amountLabel = '-';
    if (idx === 0) {
      amountLabel = `자본 ${formatEok(prevCap)} · RWA ${formatEok(prevRwa)}`;
    } else if (item.type === 'base') {
      amountLabel = `자본 ${formatEok(currCap)} · RWA ${formatEok(currRwa)}`;
    } else if (item.label.includes('보통주자본')) {
      amountLabel = `자본 ${capDiff >= 0 ? '+' : ''}${formatEok(capDiff)}`;
    } else {
      amountLabel = `RWA ${rwaDiff >= 0 ? '+' : ''}${formatEok(rwaDiff)}`;
    }

    if (item.type === 'base') {
      if (idx === 0) running = item.valuePct;
      return { ...item, amountLabel, cumulativePct: item.valuePct };
    }
    running = Math.round((running + item.valuePct) * 100) / 100;
    return { ...item, amountLabel, cumulativePct: running };
  });

  const activeItem = items[activeIdx] ?? items[0];
  const explanation = activeItem ? getQoQStepExplanation(activeItem, activeIdx, qoq) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: raw.brandColor }}
            >
              {raw.ticker}
            </span>
            <div>
              <h3 className="text-base font-bold text-gray-900">{raw.name} · 전분기 대비 CET1 변동 상세</h3>
              <p className="text-xs text-gray-500">
                {qoq.prevQuarter ?? '-'} → {qoq.quarter} 보통주자본비율(QoQ) 요인 분해
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">전분기 → 당분기 CET1</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">
                {qoq.previous?.cet1Pct?.toFixed(2) ?? '-'}% → {qoq.cet1Pct?.toFixed(2) ?? '-'}%
              </div>
              <div
                className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                  (qoq.cet1DiffQoQBp ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {qoq.cet1DiffQoQBp !== null ? `${formatSignedBp(qoq.cet1DiffQoQBp)} (QoQ)` : '-'}
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">보통주자본 (분자)</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">
                {qoq.current?.cet1CapitalEok ? formatEok(qoq.current.cet1CapitalEok) : '-'}
              </div>
              <div className="mt-0.5 text-[11px] text-gray-500 tabular-nums">
                {qoq.current?.cet1CapitalEok && qoq.previous?.cet1CapitalEok
                  ? `QoQ ${qoq.current.cet1CapitalEok - qoq.previous.cet1CapitalEok >= 0 ? '+' : ''}${formatEok(qoq.current.cet1CapitalEok - qoq.previous.cet1CapitalEok)}`
                  : '-'}
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">총 위험가중자산 (분모)</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">
                {qoq.totalRwaEok ? formatEok(qoq.totalRwaEok) : '-'}
              </div>
              <div className="mt-0.5 text-[11px] text-gray-500 tabular-nums">
                {qoq.rwaDiffQoQEok !== null
                  ? `QoQ ${qoq.rwaDiffQoQEok >= 0 ? '+' : ''}${formatEok(qoq.rwaDiffQoQEok)}`
                  : '-'}
              </div>
            </div>
          </div>

          {items.length > 0 && explanation && (
            <>
              <div>
                <div className="text-xs font-semibold text-gray-700 mb-2">항목을 선택하면 상세 설명을 확인할 수 있습니다</div>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((item, idx) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        idx === activeIdx
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-gray-900">{explanation.title}</span>
                  <span className="rounded-full bg-white border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    {explanation.role}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-gray-700">{explanation.description}</p>
              </div>

              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50 text-[11px] font-semibold text-gray-500">
                      <th className="py-2.5 px-4">구분</th>
                      <th className="py-2.5 px-4 text-right">금액 · 변동액</th>
                      <th className="py-2.5 px-4 text-right">비율 변동폭</th>
                      <th className="py-2.5 px-4 text-right">누적 CET1 비율</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {bridgeRows.map((row, idx) => (
                      <tr
                        key={row.label}
                        onClick={() => setActiveIdx(idx)}
                        className={`cursor-pointer transition-colors ${
                          idx === activeIdx ? 'bg-blue-50/70' : 'hover:bg-gray-50'
                        }`}
                      >
                        <td className="py-2.5 px-4 font-medium text-gray-900 whitespace-nowrap">{row.label}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-gray-700 whitespace-nowrap">
                          {row.amountLabel}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right tabular-nums font-semibold whitespace-nowrap ${
                            row.type === 'base'
                              ? 'text-blue-600'
                              : row.type === 'inc'
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                          }`}
                        >
                          {row.type === 'base'
                            ? `${row.valuePct.toFixed(2)}%`
                            : `${row.valuePct > 0 ? '+' : ''}${row.valuePct.toFixed(2)}%p`}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-gray-800 whitespace-nowrap">
                          {row.cumulativePct.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
