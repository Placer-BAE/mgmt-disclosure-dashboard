import { useState } from 'react';
import type { HoldingRawData, QuarterId } from '../types/holding';
import { computeQuarterComparison, formatEok, formatSignedBp, QUARTER_ORDER } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';

interface TrendAreaChartProps {
  raw: HoldingRawData;
  selectedQuarter: QuarterId;
  onSelectQuarter: (q: QuarterId) => void;
}

export function TrendAreaChart({ raw, selectedQuarter, onSelectQuarter }: TrendAreaChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const pointsData = QUARTER_ORDER.map((q) => {
    const comp = computeQuarterComparison(raw.id, q);
    return {
      quarter: q,
      cet1Pct: comp.cet1Pct,
      cet1DiffBp: comp.cet1DiffQoQBp,
      rwaEok: comp.totalRwaEok,
      cet1CapEok: comp.current?.cet1CapitalEok ?? null,
    };
  }).filter((p): p is {
    quarter: QuarterId;
    cet1Pct: number;
    cet1DiffBp: number | null;
    rwaEok: number | null;
    cet1CapEok: number | null;
  } => p.cet1Pct !== null);

  if (pointsData.length === 0) return null;

  const values = pointsData.map((p) => p.cet1Pct);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max((rawMax - rawMin) * 0.28, 0.25);
  const minVal = Math.floor((rawMin - pad) * 10) / 10;
  const maxVal = Math.ceil((rawMax + pad) * 10) / 10;
  const span = maxVal - minVal || 1;

  const svgWidth = 880;
  const svgHeight = 230;
  const padLeft = 18;
  const padRight = 56;
  const padTop = 18;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const coords = pointsData.map((pt, idx) => {
    const x =
      pointsData.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (pointsData.length - 1)) * plotW;
    const y = padTop + plotH - ((pt.cet1Pct - minVal) / span) * plotH;
    return { ...pt, x, y };
  });

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = minVal + t * span;
    const y = padTop + plotH - t * plotH;
    return { val, y };
  });

  const activeIndex =
    hoveredIdx !== null
      ? hoveredIdx
      : Math.max(
          0,
          coords.findIndex((c) => c.quarter === selectedQuarter),
        );
  const activePt = coords[activeIndex] ?? coords[coords.length - 1];
  const isUp = (activePt.cet1DiffBp ?? 0) >= 0;
  const lineColor = '#2962FF';

  return (
    <div className="pt-2 pb-4 border-b border-[#E0E3EB]">
      {/* TradingView-style inline header above chart */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-3">
        <div className="flex flex-wrap items-center gap-3">
          <HoldingLogo id={raw.id} ticker={raw.ticker} name={raw.name} brandColor={raw.brandColor} size="md" />
          <span className="text-lg font-bold text-[#131722] tracking-tight">{raw.name}</span>
          <span className="text-2xl font-bold tabular-nums text-[#131722]">
            {activePt.cet1Pct.toFixed(2)}
            <span className="text-sm font-medium text-[#6A6D78] ml-0.5">%</span>
          </span>
          {activePt.cet1DiffBp !== null && (
            <span
              className={`text-sm font-semibold tabular-nums ${
                isUp ? 'text-[#089981]' : 'text-[#F23645]'
              }`}
            >
              {formatSignedBp(activePt.cet1DiffBp)} QoQ
            </span>
          )}
          <span className="text-xs text-[#6A6D78] tabular-nums">
            {activePt.quarter} · 보통주자본 {activePt.cet1CapEok ? formatEok(activePt.cet1CapEok) : '-'} · RWA{' '}
            {activePt.rwaEok ? formatEok(activePt.rwaEok) : '-'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {coords.map((pt) => {
            const isSel = pt.quarter === selectedQuarter;
            return (
              <button
                key={pt.quarter}
                type="button"
                onClick={() => onSelectQuarter(pt.quarter)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-[#131722] text-white'
                    : 'text-[#6A6D78] hover:bg-[#F0F3FA] hover:text-[#131722]'
                }`}
              >
                {pt.quarter.replace('20', "'")}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main SVG Area Chart with right-side Y-axis */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-[220px] min-w-[540px] select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`tv-area-${raw.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.18" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Right-side Y-axis */}
          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="#F0F3FA"
                strokeWidth="1"
              />
              <text
                x={svgWidth - padRight + 8}
                y={tick.y + 4}
                fontSize="11"
                fill="#787B86"
                className="tabular-nums"
              >
                {tick.val.toFixed(1)}%
              </text>
            </g>
          ))}

          {/* Active vertical crosshair */}
          <line
            x1={activePt.x}
            x2={activePt.x}
            y1={padTop}
            y2={padTop + plotH}
            stroke="#D1D4DC"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Area & Line */}
          <path d={areaPath} fill={`url(#tv-area-${raw.id})`} />
          <path
            d={linePath}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Interactive Points & X-axis Labels */}
          {coords.map((pt, idx) => {
            const isActive = idx === activeIndex;
            return (
              <g
                key={pt.quarter}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => onSelectQuarter(pt.quarter)}
              >
                <rect
                  x={pt.x - 36}
                  y={padTop}
                  width="72"
                  height={plotH + padBottom}
                  fill="transparent"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5 : 3}
                  fill={isActive ? '#FFFFFF' : lineColor}
                  stroke={lineColor}
                  strokeWidth={isActive ? 2.5 : 0}
                />
                <text
                  x={pt.x}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isActive ? '600' : '400'}
                  fill={isActive ? '#131722' : '#787B86'}
                  className="tabular-nums"
                >
                  {pt.quarter}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
