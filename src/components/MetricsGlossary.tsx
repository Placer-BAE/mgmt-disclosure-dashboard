import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { DashboardTab } from '../types/holding';

interface GlossaryRow {
  term: string;
  formula: string;
  meaning: string;
}

const CHAPTER_GLOSSARY: Record<DashboardTab, { title: string; subtitle: string; rows: GlossaryRow[] }> = {
  overview: {
    title: '경영개요 주요 지표 설명표',
    subtitle: '연결 손익계산서 · 재무상태표 · 수익성 및 효율성 산식 기준',
    rows: [
      {
        term: '지배주주 연결순이익',
        formula: '연결 당기순이익 − 비지배지분 순이익',
        meaning: '지주회사 주주에게 귀속되는 실질 순이익으로, 1Q~4Q 당기 누적 기준으로 공시됩니다.',
      },
      {
        term: '총영업이익',
        formula: '순이자이익 + 순비이자이익 (수수료·유가증권·보험 등)',
        meaning: '금융지주가 본업에서 벌어들인 총수익(매출 개념)으로, 여기서 일반관리비와 충당금을 차감하면 영업이익이 됩니다.',
      },
      {
        term: 'CIR (영업이익경비율)',
        formula: '일반관리비 ÷ 총영업이익 × 100',
        meaning: '100원을 벌 때 인건비·운영비 등 경비로 지출한 비율로, 낮을수록 비용 효율성이 우수합니다.',
      },
      {
        term: '비이자이익 비중',
        formula: '순비이자이익 ÷ 총영업이익 × 100',
        meaning: '이자이익 외 수수료·WM·IB·보험 등 수익원 다각화 수준을 보여주는 지표입니다.',
      },
      {
        term: 'ROE / ROA (연환산)',
        formula: '순이익(연환산) ÷ 자기자본(또는 총자산) 평잔 × 100',
        meaning: '자본과 자산 대비 이익창출력을 나타내는 대표 수익성 지표입니다.',
      },
      {
        term: '비은행 이익 기여도',
        formula: '비은행 흑자 자회사 순이익 합계 ÷ 전체 흑자 자회사 순이익 합계 × 100',
        meaning: '은행 외 카드·증권·보험·캐피탈 등 비은행 계열사의 이익 기여 비중입니다.',
      },
      {
        term: '자기자본비율',
        formula: '자본총계 ÷ 자산총계 × 100',
        meaning: '연결재무상태표 기준 총자산 대비 자기자본 비중으로 재무 안정성을 보여줍니다.',
      },
    ],
  },
  capital: {
    title: '자본적정성 주요 지표 설명표',
    subtitle: '바젤Ⅲ 자본비율(KM1 · CC1) · 위험가중자산(OV1) 산식 기준',
    rows: [
      {
        term: '보통주자본비율 (CET1)',
        formula: '보통주자본 ÷ 총 위험가중자산(RWA) × 100',
        meaning: '손실흡수력이 가장 높은 핵심 자본 비율로, 주주환원 여력과 자본건전성의 핵심 기준입니다.',
      },
      {
        term: '기본자본(Tier 1) · AT1',
        formula: '보통주자본(CET1) + 기타기본자본(AT1, 신종자본증권 등)',
        meaning: '영구적 손실흡수력이 인정되는 기본자본으로, AT1은 Tier 1에서 CET1을 차감한 금액입니다.',
      },
      {
        term: '총자본비율(BIS) · Tier 2',
        formula: '(기본자본 + 보완자본) ÷ 총 RWA × 100',
        meaning: '바젤Ⅲ 기준 금융지주의 전체 자기자본 적정성 종합 지표입니다(후순위채 등 보완자본 포함).',
      },
      {
        term: '총 위험가중자산 (RWA)',
        formula: '신용 RWA + 운영 RWA + 시장 RWA',
        meaning: '보유 자산과 영업·시장 활동의 리스크 크기를 위험가중치로 환산한 자산 총액입니다.',
      },
      {
        term: '평균 RW (평균 위험가중치)',
        formula: '총 RWA ÷ 바젤Ⅲ 총 익스포저 × 100',
        meaning: '부외항목·파생상품을 포함한 바젤Ⅲ 총 익스포저 대비 위험가중자산 비율로, 낮을수록 저위험 자산 비중이 높고 자본 효율성이 우수합니다(Tier 1 비율 ≈ 레버리지비율 ÷ 평균 RW).',
      },
      {
        term: '바젤Ⅲ 레버리지비율',
        formula: '기본자본(Tier 1) ÷ 총 익스포저 × 100',
        meaning: '위험가중치를 적용하지 않은 총 익스포저 대비 기본자본 비율입니다(규제 하한 3.0%).',
      },
      {
        term: 'OV1 (CCR · CVA · CIU · 250%)',
        formula: '바젤Ⅲ 위험가중자산 개황(OV1) 세부 산출 항목',
        meaning: 'CCR(거래상대방 신용리스크), CVA(신용가치조정), CIU(집합투자증권), 250%(공제한도 이하 자본항목 위험가중치 적용)입니다.',
      },
      {
        term: 'K-ICS (지급여력비율)',
        formula: '가용자본 ÷ 요구자본 × 100 (보험자회사 기준)',
        meaning: '보험사가 예상치 못한 손실에도 보험금을 지급할 수 있는 자본 여력으로, 법정 기준 100% · 당국 권고 기준 130%입니다.',
      },
    ],
  },
  liquidity: {
    title: '유동성 주요 지표 설명표',
    subtitle: '바젤Ⅲ 유동성 규제비율(LCR · NSFR) 및 자금조달 구조 기준',
    rows: [
      {
        term: '유동성커버리지비율 (LCR)',
        formula: '고유동성자산 ÷ 30일간 순현금유출액 × 100',
        meaning: '30일간 심각한 유동성 위기 시 자체적으로 버틸 수 있는 단기 유동성 대응 능력입니다(규제 하한 100%).',
      },
      {
        term: '고유동성자산',
        formula: '현금 · 중앙은행 예치금 · 국공채 등 즉시 현금화 가능 자산',
        meaning: '스트레스 상황에서도 큰 가치 손실 없이 빠르게 매각·담보화할 수 있는 최우량 유동성 자산입니다.',
      },
      {
        term: '순안정자금조달비율 (NSFR)',
        formula: '안정자금가용금액(ASF) ÷ 안정자금조달필요금액(RSF) × 100',
        meaning: '1년 이상 중장기 자산 운용에 필요한 자금을 얼마나 안정적인 조달원으로 충당하는지 보여줍니다(규제 하한 100%).',
      },
      {
        term: '예수금 조달 비중',
        formula: '예수부채 ÷ 연결 총부채 × 100',
        meaning: '총부채 중 핵심 저원가·안정 조달원인 고객 예금이 차지하는 비중입니다.',
      },
      {
        term: '시장성 조달 비중',
        formula: '(차입부채 + 사채) ÷ 연결 총부채 × 100',
        meaning: '금융채·차입금 등 도매 시장 조달 의존도를 나타내며, 금리 변동 민감도와 연관됩니다.',
      },
      {
        term: '연결 예대비율',
        formula: '연결 총여신 ÷ 예수부채 × 100',
        meaning: '예수부채 대비 대출·여신 규모 비율(참고 지표; 은행 원화 예대율 규제 산식과는 다릅니다).',
      },
    ],
  },
  assetQuality: {
    title: '자산건전성 주요 지표 설명표',
    subtitle: '고정이하여신(NPL) · 무수익여신 · 대손충당금 및 대손비용률(CCR) 기준',
    rows: [
      {
        term: '고정이하여신비율 (NPL)',
        formula: '고정이하여신(고정·회수의문·추정손실) ÷ 총여신 × 100',
        meaning: '총여신 중 3개월 이상 연체 등 부실채권이 차지하는 비중으로, 낮을수록 자산건전성이 양호합니다.',
      },
      {
        term: '무수익여신',
        formula: '연체여신 + 이자미계상여신(부도·채무상환능력악화 등)',
        meaning: '이자 수익이 정상적으로 발생하지 않는 여신으로, NPL과 함께 실질 부실 규모를 가늠합니다.',
      },
      {
        term: '대손충당금 적립률',
        formula: '총 대손충당금 잔액(대손준비금 제외) ÷ 고정이하여신 × 100',
        meaning: '부실채권(NPL) 대비 손실 흡수 버퍼 크기로, 높을수록 보수적 충당금 적립을 의미합니다.',
      },
      {
        term: '신용손실충당금전입액',
        formula: '당기 누적 손익계산서상 신용손실 충당금 전입 비용',
        meaning: '해당 기간 중 미래 예상 손실에 대비해 비용으로 추가 적립한 대손비용 규모입니다.',
      },
      {
        term: '연환산 대손비용률 (CCR)',
        formula: '(누적 충당금전입액 × 연환산배수) ÷ 연결 총여신 × 10,000 (bp)',
        meaning: '총여신 대비 연간 대손비용 부담률로, 1bp = 0.01%p입니다(낮을수록 여신 건전성 양호).',
      },
      {
        term: '그룹 − 주력 은행 NPL 격차',
        formula: '그룹 연결 NPL 비율 − 주력 은행 별도 NPL 비율 (%p)',
        meaning: '카드·캐피탈·신탁·증권 등 비은행 자회사 여신이 그룹 전체 NPL에 미치는 영향을 보여줍니다.',
      },
    ],
  },
  comparison: {
    title: '5대 지주 종합 비교 핵심 지표 설명표',
    subtitle: '수익성 · 자본적정성 · 유동성 · 자산건전성 대표 지표 기준',
    rows: [
      {
        term: '보통주자본비율 (CET1)',
        formula: '보통주자본 ÷ 총 위험가중자산(RWA) × 100',
        meaning: '손실흡수력이 가장 높은 핵심 자본 비율로, 주주환원 및 자본건전성의 핵심 기준입니다.',
      },
      {
        term: '총자본비율 (BIS)',
        formula: '(기본자본 + 보완자본) ÷ 총 RWA × 100',
        meaning: '바젤Ⅲ 기준 금융지주의 전체 자기자본 적정성 종합 지표입니다.',
      },
      {
        term: '평균 RW (평균 위험가중치)',
        formula: '총 RWA ÷ 바젤Ⅲ 총 익스포저 × 100',
        meaning: '바젤Ⅲ 총 익스포저 대비 위험가중자산 비율로, 낮을수록 저위험 익스포저 비중이 높아 자본 효율성이 우수합니다.',
      },
      {
        term: 'LCR / NSFR',
        formula: '고유동성자산÷순유출 / 안정자금가용÷조달필요 × 100',
        meaning: '단기(30일) 및 중장기(1년) 바젤Ⅲ 유동성 규제 비율입니다(규제 하한 100%).',
      },
      {
        term: '고정이하여신비율 (NPL)',
        formula: '고정이하여신 ÷ 연결 총여신 × 100',
        meaning: '총여신 중 부실채권 비중으로, 낮을수록 자산건전성이 양호합니다.',
      },
      {
        term: '대손충당금 적립률',
        formula: '총 대손충당금 잔액 ÷ 고정이하여신 × 100',
        meaning: '부실채권(NPL) 대비 대손충당금의 방어 여력입니다(대손준비금 제외 공통 기준).',
      },
      {
        term: 'ROE / CIR',
        formula: '연환산 순이익÷자기자본 / 일반관리비÷총영업이익 × 100',
        meaning: 'ROE는 자본 수익성(높을수록 우수), CIR은 영업비용 효율성(낮을수록 우수) 지표입니다.',
      },
    ],
  },
  report: {
    title: '지주별 리포트 주요 지표 설명표',
    subtitle: '종합 리포트 수록 핵심 경영공시 산식 기준',
    rows: [
      {
        term: 'CIR (영업이익경비율)',
        formula: '일반관리비 ÷ 총영업이익 × 100',
        meaning: '총영업이익(이자+비이자) 대비 일반관리비 비중으로, 낮을수록 비용 효율성이 우수합니다.',
      },
      {
        term: '보통주자본비율 (CET1)',
        formula: '보통주자본 ÷ 총 위험가중자산(RWA) × 100',
        meaning: '손실흡수력이 가장 높은 핵심 자본 비율입니다.',
      },
      {
        term: '바젤Ⅲ 레버리지비율',
        formula: '기본자본(Tier 1) ÷ 총 익스포저 × 100',
        meaning: '위험가중치 미적용 총 익스포저 대비 기본자본 비율입니다(규제 하한 3.0%).',
      },
      {
        term: 'LCR / NSFR',
        formula: '고유동성자산÷순유출 / 안정자금가용÷조달필요 × 100',
        meaning: '단기(30일) 및 중장기(1년) 유동성 대응 여력입니다(규제 하한 100%).',
      },
      {
        term: 'NPL 비율 / 대손충당금 적립률',
        formula: '고정이하여신÷총여신 / 총 대손충당금÷고정이하여신 × 100',
        meaning: '부실여신 비중과 충당금 방어 여력을 나타냅니다.',
      },
      {
        term: '연환산 대손비용률 (CCR)',
        formula: '(누적 충당금전입액 × 연환산배수) ÷ 연결 총여신 × 10,000 (bp)',
        meaning: '총여신 대비 연간 대손비용 부담률(1bp = 0.01%p)입니다.',
      },
    ],
  },
};

interface MetricsGlossaryProps {
  activeTab: DashboardTab;
}

export function MetricsGlossary({ activeTab }: MetricsGlossaryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const current = CHAPTER_GLOSSARY[activeTab];

  return (
    <section className="border-t border-[#E0E3EB] pt-5 print:hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between py-1 hover:opacity-80 transition-opacity cursor-pointer text-left"
      >
        <div>
          <h3 className="text-base font-bold text-[#131722] tracking-tight">{current.title}</h3>
          <p className="text-xs text-[#6A6D78] mt-0.5">{current.subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6A6D78]">
          {isOpen ? '접기' : '펼치기'}
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {isOpen && (
        <>
          {/* 모바일: 가로 스크롤 없는 깔끔한 스택 카드 리스트 */}
          <div className="md:hidden mt-3 divide-y divide-[#F0F3FA] rounded-lg border border-[#E0E3EB] bg-white px-3.5">
            {current.rows.map((row) => (
              <div key={row.term} className="py-3 space-y-1.5">
                <div className="text-[13px] font-bold text-[#131722]">{row.term}</div>
                <div className="inline-block rounded bg-[#F0F3FA] px-2 py-0.5 text-[11px] font-medium text-[#2962FF] leading-snug">
                  {row.formula}
                </div>
                <p className="text-xs leading-relaxed text-[#6A6D78]">{row.meaning}</p>
              </div>
            ))}
          </div>

          {/* 데스크톱: 기존 3열 테이블 */}
          <div className="hidden md:block overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4 w-48">지표명</th>
                  <th className="py-2.5 px-3 w-72">산출 산식</th>
                  <th className="py-2.5 pl-3">설명 및 해석</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-xs">
                {current.rows.map((row) => (
                  <tr key={row.term} className="hover:bg-[#F8F9FD]">
                    <td className="py-3 pr-4 font-semibold text-[#131722] whitespace-nowrap">{row.term}</td>
                    <td className="py-3 px-3 font-medium text-[#2962FF] tabular-nums">{row.formula}</td>
                    <td className="py-3 pl-3 text-[#6A6D78]">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
