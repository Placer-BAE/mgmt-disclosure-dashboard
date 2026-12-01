import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CapitalWaterfallItem, ComputedHoldingMetrics, HoldingRawData } from '../types/holding';
import { formatEok, formatSignedBp } from '../utils/metrics';

interface Cet1DetailModalProps {
  raw: HoldingRawData;
  metrics: ComputedHoldingMetrics;
  initialIndex: number;
  onClose: () => void;
}

function getStepExplanation(
  item: CapitalWaterfallItem,
  index: number,
  raw: HoldingRawData,
  metrics: ComputedHoldingMetrics,
): { title: string; role: string; description: string } {
  if (index === 0) {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%)`,
      role: '기초 시점 (2025년 12월 말)',
      description: `2025년 말 확정 위험가중자산 ${formatEok(raw.prevYearEndRwaEok)} 원 기준의 출발점 CET1 비율입니다. 이후 2026년 상반기 동안의 이익 창출, RWA 증감, 주주환원 요인이 누적 반영됩니다.`,
    };
  }
  if (item.type === 'base') {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%)`,
      role: '기말 시점 (2026년 6월 말)',
      description: `보통주자본 ${formatEok(raw.cet1CapitalEok)} 원을 총 위험가중자산 ${formatEok(raw.totalRwaEok)} 원으로 나눈 최종 공시 비율입니다. 전년 말 대비 ${formatSignedBp(metrics.cet1DiffYearBp)} 변동했습니다.`,
    };
  }
  if (item.label.includes('순익')) {
    return {
      title: `${item.label} (${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p)`,
      role: '분자(보통주자본) 증가 요인',
      description: `2026년 상반기 지배주주 당기순이익 ${formatEok(raw.netIncomeAttrEok)} 원(전년 동기 대비 ${metrics.netIncomeYoYPct > 0 ? '+' : ''}${metrics.netIncomeYoYPct}%)이 이익잉여금으로 유입되어 CET1 비율을 ${item.valuePct.toFixed(2)}%p 끌어올렸습니다.`,
    };
  }
  if (item.label.includes('RWA')) {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%p)`,
      role: '분모(위험가중자산) 확대 요인',
      description: `총 위험가중자산이 전년 말 ${formatEok(raw.prevYearEndRwaEok)} 원에서 ${formatEok(raw.totalRwaEok)} 원으로 ${formatEok(metrics.rwaDiffYtdEok)} 원(+${metrics.rwaGrowthYtdPct.toFixed(2)}%) 증가하면서, 동일 자본 대비 CET1 비율을 ${Math.abs(item.valuePct).toFixed(2)}%p 낮추는 요인으로 작용했습니다.`,
    };
  }
  if (item.label.includes('배당') || item.label.includes('자사주') || item.label.includes('소각') || item.label.includes('농특비')) {
    return {
      title: `${item.label} (${item.valuePct.toFixed(2)}%p)`,
      role: '자본 차감 (주주환원·사외유출)',
      description:
        raw.id === 'NH'
          ? '농업지원사업비(반기 3,465억 원) 부과 및 배당금 지급 예정액이 보통주자본에서 차감된 효과입니다.'
          : '분기 현금배당(지급예정 배당금) 및 자기주식 매입·소각 등 주주환원 집행으로 보통주자본이 차감된 효과입니다.',
    };
  }
  return {
    title: `${item.label} (${item.valuePct > 0 ? '+' : ''}${item.valuePct.toFixed(2)}%p)`,
    role: '기타포괄손익(OCI)·공제항목·자본조정',
    description:
      '금리·환율 변동에 따른 유가증권 평가손익(기타포괄손익누계액), 무형자산·이연법인세자산 등 바젤Ⅲ 공제항목 증감 및 기타 자본 조정이 반영된 수치입니다.',
  };
}

export function Cet1DetailModal({ raw, metrics, initialIndex, onClose }: Cet1DetailModalProps) {
  const [activeIdx, setActiveIdx] = useState<number>(initialIndex);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  let running = raw.waterfall[0]?.valuePct ?? 0;
  const bridgeRows = raw.waterfall.map((item, idx) => {
    if (item.type === 'base') {
      if (idx === 0) running = item.valuePct;
      return { ...item, cumulativePct: item.valuePct };
    }
    running = Math.round((running + item.valuePct) * 100) / 100;
    return { ...item, cumulativePct: running };
  });

  const activeItem = raw.waterfall[activeIdx] ?? raw.waterfall[0];
  const explanation = getStepExplanation(activeItem, activeIdx, raw, metrics);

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
              <h3 className="text-base font-bold text-gray-900">{raw.name} · CET1 비율 변동 요인 상세</h3>
              <p className="text-xs text-gray-500">2025년 12월 말 → 2026년 6월 말 보통주자본비율 브리지 분석</p>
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
          {/* 요약 지표 3칸 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">'25년 말 → '26년 6월 말</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">
                {raw.prevYearEndCet1Pct.toFixed(2)}% → {metrics.cet1Pct.toFixed(2)}%
              </div>
              <div
                className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                  metrics.cet1DiffYearBp >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {formatSignedBp(metrics.cet1DiffYearBp)} (YTD)
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">보통주자본 (분자)</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">{formatEok(raw.cet1CapitalEok)}</div>
              <div className="mt-0.5 text-[11px] text-gray-500 tabular-nums">반기순익 +{formatEok(raw.netIncomeAttrEok)}</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5">
              <div className="text-[11px] text-gray-500">총 위험가중자산 (분모)</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-gray-900">{formatEok(raw.totalRwaEok)}</div>
              <div className="mt-0.5 text-[11px] text-gray-500 tabular-nums">
                전년말 대비 +{formatEok(metrics.rwaDiffYtdEok)}
              </div>
            </div>
          </div>

          {/* 항목 선택 필 */}
          <div>
            <div className="text-xs font-semibold text-gray-700 mb-2">항목을 선택하면 상세 설명을 확인할 수 있습니다</div>
            <div className="flex flex-wrap gap-1.5">
              {raw.waterfall.map((item, idx) => {
                const selected = idx === activeIdx;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-600 text-white'
                        : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 선택된 요인 상세 설명 카드 */}
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-gray-900">{explanation.title}</span>
              <span className="rounded-full bg-white border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                {explanation.role}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-gray-700">{explanation.description}</p>
          </div>

          {/* 전체 브리지 테이블 */}
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-[11px] font-semibold text-gray-500">
                  <th className="py-2.5 px-4">구분</th>
                  <th className="py-2.5 px-4 text-right">변동폭</th>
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
                    <td className="py-2.5 px-4 font-medium text-gray-900">{row.label}</td>
                    <td
                      className={`py-2.5 px-4 text-right tabular-nums font-semibold ${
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
                    <td className="py-2.5 px-4 text-right tabular-nums font-semibold text-gray-800">
                      {row.cumulativePct.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
