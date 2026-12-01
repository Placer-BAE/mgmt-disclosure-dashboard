import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface GlossaryRow {
  term: string;
  formula: string;
  meaning: string;
}

const GLOSSARY_ROWS: GlossaryRow[] = [
  {
    term: '보통주자본비율 (CET1)',
    formula: '보통주자본 ÷ 총 위험가중자산(RWA) × 100',
    meaning: '손실흡수력이 가장 높은 핵심 자본 비율로, 주주환원 및 자본건전성의 핵심 기준입니다.',
  },
  {
    term: '총자본비율 (BIS)',
    formula: '(기본자본 + 보완자본) ÷ 총 RWA × 100',
    meaning: '바젤Ⅲ 기준 금융지주의 전체 자기자본 적정성을 나타내는 종합 지표입니다.',
  },
  {
    term: '총 위험가중자산 (RWA)',
    formula: '신용 RWA + 운영 RWA + 시장 RWA',
    meaning: '보유 자산과 영업·시장 활동의 리스크 크기를 위험가중치로 환산한 자산 총액입니다.',
  },
  {
    term: 'RWA 밀도',
    formula: '총 RWA ÷ 연결 총자산 × 100',
    meaning: '총자산 100원 중 위험가중자산 비중으로, 낮을수록 저위험 자산 비중이 높아 자본 효율성이 우수합니다.',
  },
  {
    term: '고정이하여신비율 (NPL)',
    formula: '고정이하여신(고정·회수의문·추정손실) ÷ 총여신 × 100',
    meaning: '총여신 중 3개월 이상 연체 등 부실채권이 차지하는 비중으로, 낮을수록 자산건전성이 양호합니다.',
  },
  {
    term: '대손충당금 적립률',
    formula: '대손충당금 잔액 ÷ 고정이하여신 × 100',
    meaning: '부실채권(NPL) 대비 대손충당금의 방어 여력을 나타냅니다.',
  },
  {
    term: 'ROE / ROA',
    formula: '지배순이익(연환산) ÷ 자기자본(총자산) 평잔 × 100',
    meaning: '자기자본(ROE) 및 총자산(ROA) 대비 이익창출력을 보여주는 수익성 지표입니다.',
  },
  {
    term: '바젤Ⅲ 레버리지비율',
    formula: '기본자본(Tier 1) ÷ 총 익스포저 × 100',
    meaning: '위험가중치를 적용하지 않은 총 익스포저 대비 기본자본 비율입니다(최소규제 3.0%).',
  },
];

export function MetricsGlossary() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="border-t border-[#E0E3EB] pt-5">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between py-1 hover:opacity-80 transition-opacity cursor-pointer text-left"
      >
        <div>
          <h3 className="text-base font-bold text-[#131722] tracking-tight">주요 경영공시 지표 설명표</h3>
          <p className="text-xs text-[#6A6D78] mt-0.5">금융지주회사 경영공시 산식 및 해석 기준</p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6A6D78]">
          {isOpen ? '접기' : '펼치기'}
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                <th className="py-2.5 pr-4 w-48">지표명</th>
                <th className="py-2.5 px-3 w-72">산출 산식</th>
                <th className="py-2.5 pl-3">설명 및 해석</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F3FA] text-xs">
              {GLOSSARY_ROWS.map((row) => (
                <tr key={row.term} className="hover:bg-[#F8F9FD]">
                  <td className="py-3 pr-4 font-semibold text-[#131722] whitespace-nowrap">{row.term}</td>
                  <td className="py-3 px-3 font-medium text-[#2962FF] tabular-nums">{row.formula}</td>
                  <td className="py-3 pl-3 text-[#6A6D78]">{row.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
