import { ArrowLeft } from 'lucide-react';
import quarterlySeriesData from '../data/quarterlySeries.json';
import type {
  AssetQualityDetailSection,
  HoldingId,
  HoldingRawData,
  QuarterComparisonMetrics,
  QuarterId,
  QuarterlySnapshot,
} from '../types/holding';
import { formatEok, QUARTER_LABELS, QUARTER_ORDER } from '../utils/metrics';
import { HoldingLogo } from './HoldingLogo';
import { InfoPopover } from './InfoPopover';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
const QUARTERLY_SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;

interface AssetQualityDetailRow {
  raw: HoldingRawData;
  qoq: QuarterComparisonMetrics;
}

interface AssetQualityDetailViewProps {
  section: AssetQualityDetailSection;
  onChangeSection: (sec: AssetQualityDetailSection) => void;
  onBack: () => void;
  rows: AssetQualityDetailRow[];
  selectedId: HoldingId;
  selectedQuarter: QuarterId;
  onSelectHolding: (id: HoldingId) => void;
}

const SUB_TABS: { id: AssetQualityDetailSection; label: string }[] = [
  { id: 'npl', label: 'NPL · 무수익여신 · 은행 비교' },
  { id: 'creditCost', label: '충당금 적립 · 대손비용률 (CCR)' },
  { id: 'trend', label: '분기별 건전성 추이 (7개 분기)' },
];

const FLAGSHIP_BANK: Record<HoldingId, string> = {
  KB: 'KB국민은행',
  SHINHAN: '신한은행',
  HANA: '하나은행',
  WOORI: '우리은행',
  NH: 'NH농협은행',
};

function annualizeFactor(q: QuarterId): number {
  if (q.endsWith('-1Q')) return 4;
  if (q.endsWith('-2Q')) return 2;
  if (q.endsWith('-3Q')) return 4 / 3;
  return 1;
}

export function AssetQualityDetailView({
  section,
  onChangeSection,
  onBack,
  rows,
  selectedId,
  selectedQuarter,
  onSelectHolding,
}: AssetQualityDetailViewProps) {
  const annFactor = annualizeFactor(selectedQuarter);

  return (
    <div className="space-y-6">
      {/* Drill-down top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E0E3EB]">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2962FF] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            자산건전성으로 돌아가기
          </button>
          <h2 className="text-xl font-bold text-[#131722] tracking-tight">
            자산건전성 상세 비교 · {QUARTER_LABELS[selectedQuarter]}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SUB_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeSection(t.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                section === t.id
                  ? 'bg-[#131722] text-white'
                  : 'bg-[#F0F3FA] text-[#131722] hover:bg-[#E0E3EB]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: NPL · 무수익여신 · 주력 은행 vs 그룹 비교 */}
      {section === 'npl' && (
        <section className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">고정이하여신(NPL) · 무수익여신 · 주력 은행 비교</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  연결 총여신 대비 고정이하여신·무수익여신 규모 및 주력 은행(별도) 대비 그룹 NPL 격차 비교
                </p>
              </div>
              <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %, %p</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    <th className="py-2.5 px-2.5 text-right">연결 총여신</th>
                    <th className="py-2.5 px-2.5 text-right">고정이하여신(NPL)</th>
                    <th className="py-2.5 px-2.5 text-right">무수익여신</th>
                    <th className="py-2.5 px-2.5 text-right">그룹 NPL 비율</th>
                    <th className="py-2.5 px-2.5 text-right">무수익여신 비율</th>
                    <th className="py-2.5 px-2.5 text-right">주력 은행 NPL</th>
                    <th className="py-2.5 pl-2.5 text-right">그룹-은행 격차</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw, qoq }) => {
                    const active = raw.id === selectedId;
                    const aq = qoq.current?.assetQualityDetail;
                    const groupNpl = qoq.nplPct;
                    const bankNpl = aq?.bankNplPct ?? null;
                    const spread = groupNpl !== null && bankNpl !== null ? groupNpl - bankNpl : null;

                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              name={raw.shortName}
                              ticker={raw.ticker}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {qoq.totalLoansEok ? formatEok(qoq.totalLoansEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                          {qoq.current?.nplAmountEok ? formatEok(qoq.current.nplAmountEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {aq?.nonAccrualEok ? formatEok(aq.nonAccrualEok) : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-bold whitespace-nowrap">
                          {groupNpl !== null ? (
                            <span className={groupNpl >= 0.9 ? 'text-[#F23645]' : 'text-[#131722]'}>
                              {groupNpl.toFixed(2)}%
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums text-[#434651] whitespace-nowrap">
                          {aq?.nonAccrualPct !== undefined ? `${aq.nonAccrualPct.toFixed(2)}%` : '-'}
                        </td>
                        <td className="py-3 px-2.5 text-right tabular-nums font-semibold text-[#089981] whitespace-nowrap">
                          {bankNpl !== null ? `${bankNpl.toFixed(2)}%` : '-'}
                        </td>
                        <td className="py-3 pl-2.5 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                          {spread !== null ? `+${spread.toFixed(2)}%p` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 그룹 vs 주력 은행 NPL 비교 바 */}
          <div className="rounded-lg border border-[#E0E3EB] p-4 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold text-[#131722]">그룹 연결 NPL vs 주력 은행 별도 NPL</span>
              <span className="text-[11px] text-[#787B86]">비은행 자회사(신탁·캐피탈·증권 등) 건전성 영향 파악</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {rows.map(({ raw, qoq }) => {
                const groupNpl = qoq.nplPct;
                const bankNpl = qoq.current?.assetQualityDetail?.bankNplPct ?? null;
                return (
                  <div key={raw.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#131722]">{raw.shortName}</span>
                      <span className="text-[11px] text-[#787B86]">{FLAGSHIP_BANK[raw.id]}</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#6A6D78]">그룹</span>
                        <span className="tabular-nums font-bold text-[#131722]">
                          {groupNpl !== null ? `${groupNpl.toFixed(2)}%` : '-'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#131722]"
                          style={{ width: `${groupNpl !== null ? Math.min(100, (groupNpl / 1.3) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#6A6D78]">은행</span>
                        <span className="tabular-nums font-semibold text-[#089981]">
                          {bankNpl !== null ? `${bankNpl.toFixed(2)}%` : '-'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F0F3FA] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#089981]"
                          style={{ width: `${bankNpl !== null ? Math.min(100, (bankNpl / 1.3) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section 2: 대손충당금 적립률 · 대손비용률(CCR) 비교 */}
      {section === 'creditCost' && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-[#131722]">대손충당금 적립 및 연환산 대손비용률 (CCR) 비교</h3>
                <InfoPopover
                  title="대손충당금 적립률 산출 기준"
                  items={[
                    '5대 지주 공통으로 대손준비금을 제외한 회계상 총 대손충당금 ÷ 고정이하여신(NPL) 기준으로 비교합니다.',
                    '하나금융 경영공시 표는 고정이하여신 전용 충당금 기준(예: 26.2Q 36.70%)으로 기재되어 있어, 동일 비교를 위해 공시 내 연결 총 대손충당금 잔액(3조 6,119억) ÷ NPL 기준으로 보정했습니다.',
                    'KB금융 2025.1Q~3Q 및 2026.3Q는 경영공시 원문이 이미지 파일이어서 DART 분기보고서 요약 기준 수치가 반영되어 있습니다.',
                  ]}
                />
              </div>
              <p className="text-xs text-[#6A6D78] mt-0.5">
                연환산 대손비용률(CCR) = (누적 신용손실충당금전입액 × 연환산배수) ÷ 연결 총여신 (bp)
              </p>
            </div>
            <span className="text-[11px] text-[#787B86]">단위: 억원, 조원, %, bp</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                  <th className="py-2.5 pr-4">금융지주</th>
                  <th className="py-2.5 px-3 text-right">고정이하여신(NPL)</th>
                  <th className="py-2.5 px-3 text-right">대손충당금 적립률</th>
                  <th className="py-2.5 px-3 text-right">충당금전입액 (누적)</th>
                  <th className="py-2.5 px-3 text-right">연환산 CCR (bp)</th>
                  <th className="py-2.5 pl-3 text-right">총영업이익 대비 충당금</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                {rows.map(({ raw, qoq }) => {
                  const active = raw.id === selectedId;
                  const cov = qoq.nplCoveragePct;
                  const prov = qoq.current?.incomeStatement?.provisionEok ?? null;
                  const rev = qoq.current?.incomeStatement?.totalOperatingRevEok ?? null;
                  const loans = qoq.totalLoansEok;
                  const ccrBp =
                    prov !== null && loans && loans > 0 ? ((prov * annFactor) / loans) * 10000 : null;
                  const provToRev = prov !== null && rev && rev > 0 ? (prov / rev) * 100 : null;

                  return (
                    <tr
                      key={raw.id}
                      onClick={() => onSelectHolding(raw.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <HoldingLogo
                            id={raw.id}
                            name={raw.shortName}
                            ticker={raw.ticker}
                            brandColor={raw.brandColor}
                            size="sm"
                          />
                          <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-[#434651] whitespace-nowrap">
                        {qoq.current?.nplAmountEok ? formatEok(qoq.current.nplAmountEok) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold whitespace-nowrap">
                        {cov !== null ? (
                          <span className={cov >= 120 ? 'text-[#089981]' : 'text-[#131722]'}>
                            {cov.toFixed(2)}%
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-medium text-[#131722] whitespace-nowrap">
                        {prov !== null ? formatEok(prov) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-[#2962FF] whitespace-nowrap">
                        {ccrBp !== null ? `${ccrBp.toFixed(1)} bp` : '-'}
                      </td>
                      <td className="py-3 pl-3 text-right tabular-nums text-[#6A6D78] whitespace-nowrap">
                        {provToRev !== null ? `${provToRev.toFixed(1)}%` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section 3: 7개 분기 건전성 추이 매트릭스 */}
      {section === 'trend' && (
        <section className="space-y-6">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <h3 className="text-base font-bold text-[#131722]">분기별 고정이하여신(NPL) 비율 추이</h3>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  2025년 1분기 ~ 2026년 3분기 5대 지주 연결 NPL 비율 시계열 비교 (선택 분기 강조)
                </p>
              </div>
              <span className="text-[11px] text-[#787B86]">단위: %</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    {QUARTER_ORDER.map((q) => (
                      <th
                        key={q}
                        className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                          q === selectedQuarter ? 'text-[#2962FF] font-bold bg-[#F0F3FA]/60' : ''
                        }`}
                      >
                        {q}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw }) => {
                    const active = raw.id === selectedId;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              name={raw.shortName}
                              ticker={raw.ticker}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                          </div>
                        </td>
                        {QUARTER_ORDER.map((q) => {
                          const v = QUARTERLY_SERIES[raw.id]?.[q]?.nplPct;
                          const isSel = q === selectedQuarter;
                          return (
                            <td
                              key={q}
                              className={`py-3 px-2.5 text-right tabular-nums whitespace-nowrap ${
                                isSel ? 'font-bold bg-[#F0F3FA]/60 text-[#131722]' : 'text-[#434651]'
                              }`}
                            >
                              {v !== undefined && v !== null ? `${v.toFixed(2)}%` : '-'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold text-[#131722]">분기별 대손충당금 적립률 추이</h3>
                  <InfoPopover
                    title="적립률 시계열 기준 안내"
                    items={[
                      'KB·신한·우리·농협은 「은행감독업무시행세칙」 기준(대손준비금 제외, 총 대손충당금 ÷ NPL)입니다.',
                      '하나금융은 공시 내 연결 총 대손충당금 잔액 ÷ NPL 기준으로 타 지주와 동일 기준 보정했습니다.',
                      'KB금융 2025.1Q~3Q 및 2026.3Q는 DART 보고서 기준 수치가 반영되어 경영공시 분기(25.4Q~26.2Q)와 기준 차이가 있습니다.',
                    ]}
                  />
                </div>
                <p className="text-xs text-[#6A6D78] mt-0.5">
                  5대 지주 분기별 NPL 커버리지 비율 추이 (총 대손충당금 ÷ 고정이하여신)
                </p>
              </div>
              <span className="text-[11px] text-[#787B86]">단위: %</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E0E3EB] text-[11px] font-medium text-[#787B86]">
                    <th className="py-2.5 pr-4">금융지주</th>
                    {QUARTER_ORDER.map((q) => (
                      <th
                        key={q}
                        className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                          q === selectedQuarter ? 'text-[#2962FF] font-bold bg-[#F0F3FA]/60' : ''
                        }`}
                      >
                        {q}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F3FA] text-[13px]">
                  {rows.map(({ raw }) => {
                    const active = raw.id === selectedId;
                    return (
                      <tr
                        key={raw.id}
                        onClick={() => onSelectHolding(raw.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#F0F3FA]/80' : 'hover:bg-[#F8F9FD]'
                        }`}
                      >
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <HoldingLogo
                              id={raw.id}
                              name={raw.shortName}
                              ticker={raw.ticker}
                              brandColor={raw.brandColor}
                              size="sm"
                            />
                            <span className="font-semibold text-[#131722] whitespace-nowrap">{raw.shortName}</span>
                          </div>
                        </td>
                        {QUARTER_ORDER.map((q) => {
                          const v = QUARTERLY_SERIES[raw.id]?.[q]?.nplCoveragePct;
                          const isSel = q === selectedQuarter;
                          return (
                            <td
                              key={q}
                              className={`py-3 px-2.5 text-right tabular-nums whitespace-nowrap ${
                                isSel ? 'font-bold bg-[#F0F3FA]/60 text-[#131722]' : 'text-[#434651]'
                              }`}
                            >
                              {v !== undefined && v !== null ? `${v.toFixed(1)}%` : '-'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
