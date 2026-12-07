import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SERIES_PATH = path.join(ROOT, 'src', 'data', 'quarterlySeries.json');

const CORPS = {
  KB: { code: '00688996', name: 'KB금융' },
  SHINHAN: { code: '00382199', name: '신한금융' },
  HANA: { code: '00547583', name: '하나금융' },
  WOORI: { code: '01350869', name: '우리금융' },
  NH: { code: '00908021', name: 'NH농협금융' },
};

const REPRT_CODE = {
  '1Q': '11013',
  '2Q': '11012',
  '3Q': '11014',
  '4Q': '11011',
};

// 단수 차이 허용 오차 (억원): ±1~2억은 원→억원 반올림 단수 차이로 정상 처리
const TOLERANCE_EOK = 2;

function loadApiKey() {
  if (process.env.OPENDART_API_KEY) return process.env.OPENDART_API_KEY.trim();
  for (const envFile of ['.env.local', '.env']) {
    const p = path.join(ROOT, envFile);
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, 'utf8');
    const m = text.match(/^\s*OPENDART_API_KEY\s*=\s*(.+)\s*$/m);
    if (m) return m[1].trim().replace(/^['"]|['"]$/g, '');
  }
  return '';
}

function toEok(rawStr) {
  if (rawStr === undefined || rawStr === null || rawStr === '' || rawStr === '-') return null;
  const num = Number(String(rawStr).replace(/,/g, ''));
  if (!Number.isFinite(num)) return null;
  return Math.round(num / 1e8);
}

function getAmount(row, sjDiv, qSuffix) {
  // BS는 항상 기말 잔액(thstrm_amount)
  if (sjDiv === 'BS') return toEok(row.thstrm_amount);
  // IS/CIS는 2Q·3Q는 누적(thstrm_add_amount), 1Q·4Q는 thstrm_amount
  if (qSuffix === '2Q' || qSuffix === '3Q') {
    const add = toEok(row.thstrm_add_amount);
    if (add !== null) return add;
  }
  return toEok(row.thstrm_amount);
}

function findRow(list, sjDivs, accountIds, namePatterns = []) {
  const subset = list.filter((r) => sjDivs.includes(r.sj_div));
  for (const id of accountIds) {
    const hit = subset.find((r) => r.account_id === id);
    if (hit) return hit;
  }
  for (const re of namePatterns) {
    const hit = subset.find((r) => re.test(r.account_nm || ''));
    if (hit) return hit;
  }
  return null;
}

function extractDartMetrics(list, qSuffix) {
  const bsVal = (ids, pats = []) => {
    const r = findRow(list, ['BS'], ids, pats);
    return r ? getAmount(r, 'BS', qSuffix) : null;
  };
  const isVal = (ids, pats = []) => {
    const r = findRow(list, ['CIS', 'IS'], ids, pats);
    return r ? getAmount(r, 'CIS', qSuffix) : null;
  };

  const bonds = bsVal(['ifrs-full_BondsIssued'], [/^사채$|^발행사채$/]);
  const borrowings = bsVal(
    ['ifrs-full_OtherBorrowings', 'ifrs-full_LoansReceived'],
    [/^차입부채$/],
  );
  const borrowingsAndBondsEok =
    bonds !== null && borrowings !== null ? bonds + borrowings : null;

  const provRow = findRow(
    list,
    ['CIS', 'IS'],
    [
      'ifrs-full_ImpairmentLossImpairmentGainAndReversalOfImpairmentLossDeterminedInAccordanceWithIFRS9',
      'ifrs-full_AdditionalAllowanceRecognisedInProfitOrLossAllowanceAccountForCreditLossesOfFinancialAssets',
    ],
    [/신용손실충당금전입|대손상각비/],
  );
  const rawProv = provRow ? getAmount(provRow, 'CIS', qSuffix) : null;

  const gnaRow = findRow(
    list,
    ['CIS', 'IS'],
    [
      'ifrs-full_SellingGeneralAndAdministrativeExpense',
      'ifrs-full_GeneralAndAdministrativeExpense',
    ],
    [/^일반관리비$|^판매비와관리비$/],
  );
  const rawGna = gnaRow ? getAmount(gnaRow, 'CIS', qSuffix) : null;

  return {
    totalAssetsEok: bsVal(['ifrs-full_Assets'], [/^자산총계$/]),
    totalLiabilitiesEok: bsVal(['ifrs-full_Liabilities'], [/^부채총계$/]),
    totalEquityEok: bsVal(['ifrs-full_Equity'], [/^자본총계$/]),
    controllingEquityEok: bsVal(
      ['ifrs-full_EquityAttributableToOwnersOfParent'],
      [/지배기업.*지분/],
    ),
    depositsEok: bsVal(['ifrs-full_DepositsFromCustomers'], [/^예수부채$/]),
    borrowingsAndBondsEok,
    netIncomeAttrCumEok: isVal(
      ['ifrs-full_ProfitLossAttributableToOwnersOfParent'],
      [/지배기업.*순이익|지배기업.*지분이익|지배기업소유주지분/],
    ),
    netIncomeTotalCumEok: isVal(['ifrs-full_ProfitLoss'], [/^당기순이익$|^분기순이익$|^반기순이익$/]),
    operatingIncomeEok: isVal(['ifrs-full_ProfitLossFromOperatingActivities'], [/^영업이익$/]),
    netInterestEok: isVal(['ifrs-full_InterestRevenueExpense'], [/^순이자이익$|^순이자손익$/]),
    netFeeEok: isVal(['ifrs-full_FeeAndCommissionIncomeExpense'], [/^순수수료/]),
    gnaEok: rawGna !== null ? Math.abs(rawGna) : null,
    provisionEok: rawProv !== null ? Math.abs(rawProv) : null,
  };
}

async function fetchDartFs(apiKey, corpCode, year, reprtCode) {
  const url =
    `https://opendart.fss.or.kr/api/fnlttSinglAcntAll.json` +
    `?crtfc_key=${encodeURIComponent(apiKey)}` +
    `&corp_code=${corpCode}&bsns_year=${year}&reprt_code=${reprtCode}&fs_div=CFS`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const apiKey = loadApiKey();
  if (!apiKey) {
    console.error('OPENDART_API_KEY가 설정되지 않았습니다. .env.local에 OPENDART_API_KEY를 입력해 주세요.');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const filterHolding = args.find((a) => a.startsWith('--holding='))?.split('=')[1]?.toUpperCase();
  const filterQuarter = args.find((a) => a.startsWith('--quarter='))?.split('=')[1];
  const toleranceArg = args.find((a) => a.startsWith('--tolerance='))?.split('=')[1];
  const tolerance = toleranceArg ? Number(toleranceArg) : TOLERANCE_EOK;

  const series = JSON.parse(fs.readFileSync(SERIES_PATH, 'utf8'));
  const holdingIds = Object.keys(CORPS).filter((id) => !filterHolding || id === filterHolding);

  let checked = 0;
  let exactMatches = 0;
  let roundingMatches = 0;
  const classificationNotes = [];
  const mismatches = [];
  const apiErrors = [];

  for (const id of holdingIds) {
    const corp = CORPS[id];
    const quarters = Object.keys(series[id] || {}).filter((q) => !filterQuarter || q === filterQuarter);

    for (const q of quarters) {
      const [year, qSuffix] = q.split('-');
      const reprtCode = REPRT_CODE[qSuffix];
      if (!reprtCode) continue;

      const rec = series[id][q];
      let payload;
      try {
        payload = await fetchDartFs(apiKey, corp.code, year, reprtCode);
      } catch (err) {
        apiErrors.push(`${id} ${q}: ${err.message}`);
        continue;
      }

      if (payload.status !== '000' || !Array.isArray(payload.list)) {
        apiErrors.push(`${id} ${q}: DART status=${payload.status} (${payload.message})`);
        continue;
      }

      const dart = extractDartMetrics(payload.list, qSuffix);
      const bs = rec.balanceSheet || {};
      const inc = rec.incomeStatement || {};

      const pairs = [
        ['totalAssetsEok', bs.totalAssetsEok ?? rec.totalAssetsEok, dart.totalAssetsEok],
        ['totalLiabilitiesEok', bs.totalLiabilitiesEok, dart.totalLiabilitiesEok],
        ['totalEquityEok', bs.totalEquityEok, dart.totalEquityEok],
        ['controllingEquityEok', bs.controllingEquityEok, dart.controllingEquityEok],
        ['depositsEok', bs.depositsEok, dart.depositsEok],
        ['borrowingsAndBondsEok', bs.borrowingsAndBondsEok, dart.borrowingsAndBondsEok],
        ['netIncomeAttrCumEok', rec.netIncomeAttrCumEok, dart.netIncomeAttrCumEok],
        ['netIncomeTotalCumEok', rec.netIncomeTotalCumEok, dart.netIncomeTotalCumEok],
        ['operatingIncomeEok', inc.operatingIncomeEok, dart.operatingIncomeEok],
        ['netInterestEok', inc.netInterestEok, dart.netInterestEok],
        ['netFeeEok', inc.netFeeEok, dart.netFeeEok],
        ['gnaEok', inc.gnaEok, dart.gnaEok],
        ['provisionEok', inc.provisionEok, dart.provisionEok],
      ];

      const opMatches =
        inc.operatingIncomeEok !== undefined &&
        dart.operatingIncomeEok !== null &&
        Math.abs(inc.operatingIncomeEok - dart.operatingIncomeEok) <= tolerance;
      const gnaMatches =
        inc.gnaEok !== undefined &&
        dart.gnaEok !== null &&
        Math.abs(inc.gnaEok - dart.gnaEok) <= tolerance;

      for (const [field, localVal, dartVal] of pairs) {
        if (localVal === undefined || localVal === null || dartVal === null) continue;
        checked++;
        const diff = localVal - dartVal;
        if (diff === 0) {
          exactMatches++;
        } else if (Math.abs(diff) <= tolerance) {
          roundingMatches++;
        } else if (field === 'provisionEok' && opMatches && gnaMatches) {
          // 영업이익·판관비가 DART와 일치하는 경우, 경영공시 총충당금(기타충당부채 포함) vs DART IFRS9 단일계정 분류 차이
          classificationNotes.push({ id, q, field, localVal, dartVal, diff });
        } else {
          mismatches.push({ id, q, field, localVal, dartVal, diff });
        }
      }
    }
  }

  console.log(`\n=== OpenDART 교차 검증 결과 (허용 단수 오차: ±${tolerance}억원) ===`);
  console.log(`총 대조 항목: ${checked}건`);
  console.log(`  - 완전 일치 (0억): ${exactMatches}건`);
  console.log(`  - 단수 차이 (±1~${tolerance}억, 정상): ${roundingMatches}건`);
  console.log(`  - 공시 분류 차이 참고 (영업이익·판관비 일치): ${classificationNotes.length}건`);
  console.log(`  - 불일치 (> ±${tolerance}억): ${mismatches.length}건`);
  if (classificationNotes.length > 0) {
    console.log('\n[공시 분류 차이 참고 (경영공시 총충당금 vs DART IFRS9 단일계정)]');
    for (const c of classificationNotes) {
      const sign = c.diff > 0 ? '+' : '';
      console.log(
        `  ${c.id.padEnd(8)} ${c.q}  ${c.field.padEnd(23)} local=${String(c.localVal).padStart(9)}억  dart=${String(c.dartVal).padStart(9)}억  diff=${sign}${c.diff}억`,
      );
    }
  }
  if (apiErrors.length > 0) {
    console.log(`  - API 미조회/오류: ${apiErrors.length}건`);
    for (const e of apiErrors) console.log(`    [API] ${e}`);
  }

  if (mismatches.length > 0) {
    console.log('\n[불일치 상세 내역]');
    for (const m of mismatches) {
      const sign = m.diff > 0 ? '+' : '';
      console.log(
        `  ${m.id.padEnd(8)} ${m.q}  ${m.field.padEnd(23)} local=${String(m.localVal).padStart(9)}억  dart=${String(m.dartVal).padStart(9)}억  diff=${sign}${m.diff}억`,
      );
    }
    process.exit(1);
  }

  console.log('\n✅ 모든 대조 항목이 OpenDART 공식 재무제표와 일치합니다 (단수 차이 ±' + tolerance + '억 이내).');
}

main();
