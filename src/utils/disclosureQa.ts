import disclosureNotesData from '../data/disclosureNotes.json';
import quarterlySeriesData from '../data/quarterlySeries.json';
import type { HoldingId, QuarterId, QuarterlySnapshot } from '../types/holding';
import { formatEok, QUARTER_LABELS, QUARTER_ORDER } from './metrics';

type QuarterlySeriesMap = Record<HoldingId, Record<QuarterId, QuarterlySnapshot>>;
type DisclosureNotesMap = Record<
  HoldingId,
  Partial<Record<QuarterId, { capitalNote?: string; overviewNote?: string }>>
>;

const SERIES = quarterlySeriesData as unknown as QuarterlySeriesMap;
const NOTES = disclosureNotesData as unknown as DisclosureNotesMap;

const HOLDING_NAMES: Record<HoldingId, string> = {
  KB: 'KB금융',
  SHINHAN: '신한금융',
  HANA: '하나금융',
  WOORI: '우리금융',
  NH: 'NH농협금융',
};

const ALL_HOLDINGS: HoldingId[] = ['KB', 'SHINHAN', 'HANA', 'WOORI', 'NH'];

export interface QaResponse {
  answer: string;
  sources: string[];
  mode: 'local' | 'ai';
}

function detectHoldings(q: string): HoldingId[] {
  const s = q.toUpperCase();
  const hits: HoldingId[] = [];
  if (s.includes('KB') || q.includes('국민')) hits.push('KB');
  if (q.includes('신한')) hits.push('SHINHAN');
  if (q.includes('하나')) hits.push('HANA');
  if (q.includes('우리')) hits.push('WOORI');
  if (s.includes('NH') || q.includes('농협')) hits.push('NH');
  return hits;
}

function detectQuarter(q: string, fallback: QuarterId): QuarterId {
  // Match patterns like 2026-1Q, 26.1Q, 26년 1분기, '26 1Q, 25년 4분기
  const mFull = q.match(/(?:20)?(25|26)\s*[.\-년\s]*([1-4])\s*(?:Q|분기)/i);
  if (mFull) {
    const candidate = `20${mFull[1]}-${mFull[2]}Q` as QuarterId;
    if (QUARTER_ORDER.includes(candidate)) return candidate;
  }
  if (q.includes('최신')) return QUARTER_ORDER[QUARTER_ORDER.length - 1];
  const mQOnly = q.match(/([1-4])\s*(?:Q|분기)/i);
  if (mQOnly) {
    const yr = fallback.slice(0, 4);
    const candidate = `${yr}-${mQOnly[1]}Q` as QuarterId;
    if (QUARTER_ORDER.includes(candidate)) return candidate;
  }
  return fallback;
}

function prevQuarterOf(q: QuarterId): QuarterId | null {
  const idx = QUARTER_ORDER.indexOf(q);
  return idx > 0 ? QUARTER_ORDER[idx - 1] : null;
}

function annualizeFactor(q: QuarterId): number {
  if (q.endsWith('-1Q')) return 4;
  if (q.endsWith('-2Q')) return 2;
  if (q.endsWith('-3Q')) return 4 / 3;
  return 1;
}

/**
 * Deterministic, zero-hallucination quantitative disclosure analyzer.
 * Used both as instant fallback (no API key) and to pre-compute exact attribution for AI prompts.
 */
export function answerLocally(
  question: string,
  defaultHolding: HoldingId,
  defaultQuarter: QuarterId,
): QaResponse {
  const holdings = detectHoldings(question);
  const quarter = detectQuarter(question, defaultQuarter);
  const prevQ = prevQuarterOf(quarter);
  const qLabel = QUARTER_LABELS[quarter];

  const isCompareAll =
    holdings.length === 0 &&
    (question.includes('5대') ||
      question.includes('순위') ||
      question.includes('비교') ||
      question.includes('제일') ||
      question.includes('가장') ||
      question.includes('어디'));

  // 1. K-ICS comparison / query
  if (question.toUpperCase().includes('K-ICS') || question.toUpperCase().includes('KICS') || question.includes('보험')) {
    const targetList = holdings.length > 0 ? holdings : ALL_HOLDINGS;
    const rows: { group: string; name: string; type: string; ratio: number }[] = [];
    for (const h of targetList) {
      const list = SERIES[h]?.[quarter]?.kics ?? [];
      for (const ins of list) {
        rows.push({ group: HOLDING_NAMES[h], name: ins.name, type: ins.type, ratio: ins.ratioPct });
      }
    }
    if (rows.length === 0) {
      return {
        answer: `${qLabel} 기준으로 조회된 보험자회사 K-ICS 공시 데이터가 없습니다.`,
        sources: [],
        mode: 'local',
      };
    }
    rows.sort((a, b) => b.ratio - a.ratio);
    const lines = rows.map(
      (r, i) => `${i + 1}. **${r.name}** (${r.group} · ${r.type}): **${r.ratio.toFixed(2)}%** (권고 130% 대비 +${(r.ratio - 130).toFixed(1)}%p)`,
    );
    return {
      answer: `**${qLabel} 보험자회사 K-ICS 지급여력비율** 현황입니다.\n\n${lines.join('\n')}`,
      sources: [`각 금융지주 ${qLabel} 경영공시 · 자회사 자본적정성 현황`],
      mode: 'local',
    };
  }

  // 2. Peer ranking / comparison for CIR, CET1, LCR, NSFR, NPL, ROE, 충당금/CCR
  if (isCompareAll || holdings.length >= 2) {
    const targetList = holdings.length >= 2 ? holdings : ALL_HOLDINGS;

    if (question.toUpperCase().includes('CIR') || question.includes('경비율') || question.includes('비이자')) {
      const ranked = targetList
        .map((h) => ({ h, inc: SERIES[h]?.[quarter]?.incomeStatement }))
        .filter((x) => x.inc)
        .sort((a, b) => (a.inc!.cirPct ?? 999) - (b.inc!.cirPct ?? 999));
      const lines = ranked.map(
        (x, i) =>
          `${i + 1}. **${HOLDING_NAMES[x.h]}**: CIR **${x.inc!.cirPct.toFixed(2)}%** · 비이자 비중 **${x.inc!.nonInterestSharePct.toFixed(1)}%** (일반관리비 ${formatEok(x.inc!.gnaEok)} / 총영업이익 ${formatEok(x.inc!.totalOperatingRevEok)})`,
      );
      return {
        answer: `**${qLabel} 연결 손익 효율성(CIR · 낮은 순) 비교**입니다.\n\n${lines.join('\n')}`,
        sources: targetList
          .map((h) => SERIES[h]?.[quarter]?.sources?.incomeStatement && `${HOLDING_NAMES[h]} ${SERIES[h][quarter].sources!.incomeStatement}`)
          .filter(Boolean) as string[],
        mode: 'local',
      };
    }

    if (question.toUpperCase().includes('LCR') || question.toUpperCase().includes('NSFR') || question.includes('유동성')) {
      const ranked = targetList
        .map((h) => ({ h, liq: SERIES[h]?.[quarter]?.liquidity }))
        .filter((x) => x.liq?.lcrPct !== undefined)
        .sort((a, b) => (b.liq!.lcrPct ?? 0) - (a.liq!.lcrPct ?? 0));
      const lines = ranked.map(
        (x, i) =>
          `${i + 1}. **${HOLDING_NAMES[x.h]}**: LCR **${x.liq!.lcrPct!.toFixed(2)}%** (고유동성자산 ${x.liq!.hqlaEok ? formatEok(x.liq!.hqlaEok) : '-'}) · NSFR **${x.liq!.nsfrPct !== undefined ? `${x.liq!.nsfrPct.toFixed(2)}%` : '-'}**`,
      );
      return {
        answer: `**${qLabel} 바젤Ⅲ 유동성 비율(LCR · NSFR) 비교**입니다. (규제 하한 100%)\n\n${lines.join('\n')}`,
        sources: targetList
          .map((h) => SERIES[h]?.[quarter]?.sources?.km1 && `${HOLDING_NAMES[h]} ${SERIES[h][quarter].sources!.km1}`)
          .filter(Boolean) as string[],
        mode: 'local',
      };
    }

    if (question.toUpperCase().includes('NPL') || question.includes('고정이하') || question.includes('충당금') || question.includes('건전성')) {
      const ranked = targetList
        .map((h) => ({ h, s: SERIES[h]?.[quarter] }))
        .filter((x) => x.s?.nplPct !== undefined)
        .sort((a, b) => (a.s!.nplPct ?? 99) - (b.s!.nplPct ?? 99));
      const lines = ranked.map((x, i) => {
        const s = x.s!;
        const bank = s.assetQualityDetail?.bankNplPct;
        return `${i + 1}. **${HOLDING_NAMES[x.h]}**: 그룹 NPL **${s.nplPct!.toFixed(2)}%**${bank !== undefined ? ` (주력은행 ${bank.toFixed(2)}%)` : ''} · 적립률 **${s.nplCoveragePct !== undefined ? `${s.nplCoveragePct.toFixed(1)}%` : '-'}**`;
      });
      return {
        answer: `**${qLabel} 자산건전성(NPL 낮은 순 · 대손충당금 적립률) 비교**입니다.\n\n${lines.join('\n')}`,
        sources: targetList
          .map((h) => SERIES[h]?.[quarter]?.sources?.assetQuality && `${HOLDING_NAMES[h]} ${SERIES[h][quarter].sources!.assetQuality}`)
          .filter(Boolean) as string[],
        mode: 'local',
      };
    }

    // Default peer comparison: CET1
    const ranked = targetList
      .map((h) => ({ h, s: SERIES[h]?.[quarter] }))
      .filter((x) => x.s?.cet1Pct !== undefined)
      .sort((a, b) => (b.s!.cet1Pct ?? 0) - (a.s!.cet1Pct ?? 0));
    const lines = ranked.map(
      (x, i) =>
        `${i + 1}. **${HOLDING_NAMES[x.h]}**: CET1 **${x.s!.cet1Pct!.toFixed(2)}%** · BIS **${x.s!.bisPct !== undefined ? `${x.s!.bisPct.toFixed(2)}%` : '-'}** · 총RWA **${x.s!.totalRwaEok ? formatEok(x.s!.totalRwaEok) : '-'}**`,
    );
    return {
      answer: `**${qLabel} 5대 지주 자본적정성(CET1 높은 순) 비교**입니다.\n\n${lines.join('\n')}`,
      sources: targetList
        .map((h) => SERIES[h]?.[quarter]?.sources?.km1 && `${HOLDING_NAMES[h]} ${SERIES[h][quarter].sources!.km1}`)
        .filter(Boolean) as string[],
      mode: 'local',
    };
  }

  // 3. Single holding deep-dive
  const h: HoldingId = holdings[0] ?? defaultHolding;
  const cur = SERIES[h]?.[quarter];
  const prev = prevQ ? SERIES[h]?.[prevQ] : undefined;
  const hName = HOLDING_NAMES[h];

  if (!cur) {
    return {
      answer: `${hName} ${qLabel} 공시 데이터가 아직 등록되지 않았습니다.`,
      sources: [],
      mode: 'local',
    };
  }

  // 3A. CET1 / 자본비율 변동 원인 분해 ("왜 증가/감소/변동")
  if (
    question.toUpperCase().includes('CET1') ||
    question.includes('보통주자본') ||
    question.includes('자본비율') ||
    question.includes('자본')
  ) {
    const parts: string[] = [];
    parts.push(`**${hName} ${qLabel} 보통주자본비율(CET1) 분석**`);

    if (cur.cet1Pct !== undefined && cur.cet1CapitalEok && cur.totalRwaEok) {
      if (prev?.cet1Pct !== undefined && prev.cet1CapitalEok && prev.totalRwaEok && prevQ) {
        const diffBp = Math.round((cur.cet1Pct - prev.cet1Pct) * 100);
        const capDiff = cur.cet1CapitalEok - prev.cet1CapitalEok;
        const capPct = (capDiff / prev.cet1CapitalEok) * 100;
        const rwaDiff = cur.totalRwaEok - prev.totalRwaEok;
        const rwaPct = (rwaDiff / prev.totalRwaEok) * 100;
        const capBp = Math.round((capDiff / prev.totalRwaEok) * 10000);
        const rwaBp = diffBp - capBp;

        parts.push(
          `• **CET1 변동**: ${prevQ} **${prev.cet1Pct.toFixed(2)}%** → ${quarter} **${cur.cet1Pct.toFixed(2)}%** (**${diffBp >= 0 ? '+' : ''}${diffBp}bp**)`,
        );
        parts.push(
          `• **분자(보통주자본) 효과**: ${formatEok(prev.cet1CapitalEok)} → ${formatEok(cur.cet1CapitalEok)} (${capDiff >= 0 ? '+' : ''}${formatEok(capDiff)}, ${capPct >= 0 ? '+' : ''}${capPct.toFixed(1)}%) → **${capBp >= 0 ? '+' : ''}${capBp}bp 기여**`,
        );
        parts.push(
          `• **분모(총 RWA) 효과**: ${formatEok(prev.totalRwaEok)} → ${formatEok(cur.totalRwaEok)} (${rwaDiff >= 0 ? '+' : ''}${formatEok(rwaDiff)}, ${rwaPct >= 0 ? '+' : ''}${rwaPct.toFixed(1)}%) → **${rwaBp >= 0 ? '+' : ''}${rwaBp}bp 영향**`,
        );

        // Net income vs other capital drivers
        const qIncome = cur.netIncomeQuarterEok ?? (quarter.endsWith('-1Q') ? cur.netIncomeAttrCumEok : undefined);
        if (qIncome !== undefined) {
          const otherCap = capDiff - qIncome;
          parts.push(
            `• **자본 변동 내역**: 당분기 지배순이익 **+${formatEok(qIncome)}** + 기타 자본변동(OCI·자본조정·배당·자사주 등) **${otherCap >= 0 ? '+' : ''}${formatEok(otherCap)}**`,
          );
        }

        // Risk-type RWA delta
        if (cur.creditRwaEok && prev.creditRwaEok && cur.marketRwaEok !== undefined && prev.marketRwaEok !== undefined && cur.operationalRwaEok && prev.operationalRwaEok) {
          const dCr = cur.creditRwaEok - prev.creditRwaEok;
          const dMk = cur.marketRwaEok - prev.marketRwaEok;
          const dOp = cur.operationalRwaEok - prev.operationalRwaEok;
          parts.push(
            `• **RWA 세부 변동**: 신용 ${dCr >= 0 ? '+' : ''}${formatEok(dCr)} · 시장 ${dMk >= 0 ? '+' : ''}${formatEok(dMk)} · 운영 ${dOp >= 0 ? '+' : ''}${formatEok(dOp)}`,
          );
        }
      } else {
        parts.push(
          `• 보통주자본 **${formatEok(cur.cet1CapitalEok)}** ÷ 총 RWA **${formatEok(cur.totalRwaEok)}** = **${cur.cet1Pct.toFixed(2)}%**`,
        );
      }
    }

    const note = NOTES[h]?.[quarter]?.capitalNote;
    if (note) parts.push(`\n> 공시 원문 발췌: ${note}`);

    const srcs = [cur.sources?.km1, cur.sources?.ov1].filter(Boolean) as string[];
    return { answer: parts.join('\n'), sources: srcs.map((s) => `${hName} ${s}`), mode: 'local' };
  }

  // 3B. Single holding comprehensive summary (default)
  const inc = cur.incomeStatement;
  const liq = cur.liquidity;
  const aq = cur.assetQualityDetail;
  const ann = annualizeFactor(quarter);
  const ccrBp =
    inc?.provisionEok !== undefined && cur.totalLoansEok
      ? ((inc.provisionEok * ann) / cur.totalLoansEok) * 10000
      : null;

  const lines: string[] = [
    `**${hName} ${qLabel} 핵심 공시 요약**`,
    `• **수익성**: 지배순이익(누적) **${cur.netIncomeAttrCumEok !== undefined ? formatEok(cur.netIncomeAttrCumEok) : '-'}** · ROE **${cur.roePct !== undefined ? `${cur.roePct.toFixed(2)}%` : '-'}**${inc ? ` · CIR **${inc.cirPct.toFixed(1)}%** (비이자 비중 ${inc.nonInterestSharePct.toFixed(1)}%)` : ''}`,
    `• **자본적정성**: CET1 **${cur.cet1Pct !== undefined ? `${cur.cet1Pct.toFixed(2)}%` : '-'}** · BIS **${cur.bisPct !== undefined ? `${cur.bisPct.toFixed(2)}%` : '-'}** · 레버리지 **${cur.leverageRatioPct !== undefined && cur.leverageRatioPct !== null ? `${cur.leverageRatioPct.toFixed(2)}%` : '-'}** · 총RWA **${cur.totalRwaEok ? formatEok(cur.totalRwaEok) : '-'}**`,
    `• **유동성**: LCR **${liq?.lcrPct !== undefined ? `${liq.lcrPct.toFixed(2)}%` : '-'}** · NSFR **${liq?.nsfrPct !== undefined ? `${liq.nsfrPct.toFixed(2)}%` : '-'}**`,
    `• **자산건전성**: 그룹 NPL **${cur.nplPct !== undefined ? `${cur.nplPct.toFixed(2)}%` : '-'}**${aq?.bankNplPct !== undefined ? ` (주력은행 ${aq.bankNplPct.toFixed(2)}%)` : ''} · 대손충당금 적립률 **${cur.nplCoveragePct !== undefined ? `${cur.nplCoveragePct.toFixed(2)}%` : '-'}**${ccrBp !== null ? ` · 연환산 CCR **${ccrBp.toFixed(1)}bp**` : ''}`,
  ];

  if (cur.kics && cur.kics.length > 0) {
    lines.push(
      `• **보험 K-ICS**: ${cur.kics.map((k) => `${k.name} **${k.ratioPct.toFixed(2)}%**`).join(' · ')}`,
    );
  }

  const srcs = Object.values(cur.sources ?? {})
    .filter(Boolean)
    .slice(0, 3)
    .map((s) => `${hName} ${s}`);

  return { answer: lines.join('\n'), sources: srcs, mode: 'local' };
}

/**
 * Build rich 7-quarter grounded context payload for /api/chat (Gemini Serverless Function).
 * Includes full 7-quarter time series for target holdings so multi-quarter / YoY / trend questions work accurately.
 */
export function buildGroundedContext(
  question: string,
  defaultHolding: HoldingId,
  defaultQuarter: QuarterId,
) {
  const detected = detectHoldings(question);
  const targetHoldings = detected.length > 0 ? detected : ALL_HOLDINGS;
  const quarter = detectQuarter(question, defaultQuarter);

  const seriesByHolding: Record<string, unknown> = {};
  for (const h of targetHoldings) {
    seriesByHolding[h] = {
      name: HOLDING_NAMES[h],
      quarters: SERIES[h],
      notes: NOTES[h] ?? {},
    };
  }

  // Always include latest selected quarter snapshot of all 5 holdings for peer context
  const peerSnapshot: Record<string, unknown> = {};
  for (const h of ALL_HOLDINGS) {
    const s = SERIES[h]?.[quarter];
    if (s) {
      peerSnapshot[h] = {
        name: HOLDING_NAMES[h],
        cet1Pct: s.cet1Pct,
        bisPct: s.bisPct,
        totalRwaEok: s.totalRwaEok,
        leverageRatioPct: s.leverageRatioPct,
        netIncomeAttrCumEok: s.netIncomeAttrCumEok,
        roePct: s.roePct,
        cirPct: s.incomeStatement?.cirPct,
        lcrPct: s.liquidity?.lcrPct,
        nsfrPct: s.liquidity?.nsfrPct,
        nplPct: s.nplPct,
        nplCoveragePct: s.nplCoveragePct,
        kics: s.kics,
      };
    }
  }

  return {
    activeHolding: defaultHolding,
    selectedQuarter: quarter,
    targetHoldings,
    seriesByHolding,
    peerSnapshot,
  };
}
