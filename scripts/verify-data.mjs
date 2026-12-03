import fs from 'node:fs';
import path from 'node:path';

const rawFile = path.resolve(process.cwd(), 'src/data/holdingsRaw.ts');
const seriesFile = path.resolve(process.cwd(), 'src/data/quarterlySeries.json');

const content = fs.readFileSync(rawFile, 'utf8');
const series = JSON.parse(fs.readFileSync(seriesFile, 'utf8'));

const requiredHoldings = ['KB', 'SHINHAN', 'HANA', 'WOORI', 'NH'];
let checkedQuarters = 0;

for (const id of requiredHoldings) {
  if (!content.includes(`id: '${id}'`)) {
    console.error(`Missing holding id: ${id}`);
    process.exit(1);
  }
  const groupSeries = series[id] || {};
  for (const [q, rec] of Object.entries(groupSeries)) {
    checkedQuarters++;
    if (rec.totalRwaEok && rec.creditRwaEok && rec.operationalRwaEok && rec.marketRwaEok) {
      const sum = rec.creditRwaEok + rec.operationalRwaEok + rec.marketRwaEok;
      if (Math.abs(sum - rec.totalRwaEok) > 2) {
        console.error(`RWA mismatch for ${id} ${q}: ${sum} != ${rec.totalRwaEok}`);
        process.exit(1);
      }
    }
    if (rec.cet1CapitalEok && rec.totalRwaEok && rec.cet1Pct) {
      const calcCet1 = (rec.cet1CapitalEok / rec.totalRwaEok) * 100;
      if (Math.abs(calcCet1 - rec.cet1Pct) > 0.05) {
        console.error(`CET1 ratio mismatch for ${id} ${q}: calc=${calcCet1.toFixed(2)}% vs pub=${rec.cet1Pct}%`);
        process.exit(1);
      }
    }
    if (rec.tier1CapitalEok && rec.totalRwaEok && rec.tier1Pct) {
      const calcT1 = (rec.tier1CapitalEok / rec.totalRwaEok) * 100;
      if (Math.abs(calcT1 - rec.tier1Pct) > 0.05) {
        console.error(`Tier1 ratio mismatch for ${id} ${q}: calc=${calcT1.toFixed(2)}% vs pub=${rec.tier1Pct}%`);
        process.exit(1);
      }
    }
    if (rec.leverageRatioPct !== undefined && rec.leverageRatioPct !== null) {
      if (rec.leverageRatioPct < 3.0 || rec.leverageRatioPct > 15.0) {
        console.error(`Leverage ratio out of valid Basel III range for ${id} ${q}: ${rec.leverageRatioPct}%`);
        process.exit(1);
      }
    }
    if (!rec.totalExposureEok || rec.totalExposureEok <= 0) {
      console.error(`Missing Basel III totalExposureEok for ${id} ${q}`);
      process.exit(1);
    }
    if (rec.tier1CapitalEok && rec.leverageRatioPct) {
      const calcLev = (rec.tier1CapitalEok / rec.totalExposureEok) * 100;
      if (Math.abs(calcLev - rec.leverageRatioPct) > 0.05) {
        console.error(`Leverage ratio mismatch for ${id} ${q}: calc=${calcLev.toFixed(2)}% vs pub=${rec.leverageRatioPct}%`);
        process.exit(1);
      }
    }
    if (rec.rwaStructure && rec.rwaStructure.items && rec.totalRwaEok) {
      const structSum = rec.rwaStructure.items.reduce((acc, it) => acc + (it.amountEok || 0), 0);
      if (Math.abs(structSum - rec.totalRwaEok) > 15) {
        console.error(`rwaStructure sum mismatch for ${id} ${q}: sum=${structSum} vs totalRwaEok=${rec.totalRwaEok}`);
        process.exit(1);
      }
    }
    if (rec.balanceSheet) {
      const bs = rec.balanceSheet;
      if (Math.abs((bs.totalLiabilitiesEok + bs.totalEquityEok) - bs.totalAssetsEok) > 5) {
        console.error(`Balance sheet identity mismatch for ${id} ${q}: L+E != A`);
        process.exit(1);
      }
    }
    if (rec.incomeStatement) {
      const inc = rec.incomeStatement;
      if (Math.abs((inc.operatingIncomeEok + inc.gnaEok + inc.provisionEok) - inc.totalOperatingRevEok) > 2) {
        console.error(`Income statement identity mismatch for ${id} ${q}`);
        process.exit(1);
      }
      if (inc.cirPct < 20 || inc.cirPct > 70) {
        console.error(`CIR out of expected range for ${id} ${q}: ${inc.cirPct}%`);
        process.exit(1);
      }
      if (inc.nonInterestBreakdown) {
        const nb = inc.nonInterestBreakdown;
        const nbSum = nb.netFeeEok + (nb.insuranceEok ?? 0) + nb.securitiesFxDerivEok + nb.otherOperatingEok;
        if (Math.abs(nbSum - inc.nonInterestEok) > 1) {
          console.error(`Non-interest breakdown sum mismatch for ${id} ${q}: ${nbSum} != ${inc.nonInterestEok}`);
          process.exit(1);
        }
      }
    }
    if (rec.assetQualityDetail) {
      const aq = rec.assetQualityDetail;
      if (aq.bankNplPct !== undefined && (aq.bankNplPct < 0.05 || aq.bankNplPct > 3.0)) {
        console.error(`Bank NPL out of range for ${id} ${q}: ${aq.bankNplPct}%`);
        process.exit(1);
      }
      if (aq.nonAccrualEok !== undefined && rec.totalLoansEok && aq.nonAccrualEok > rec.totalLoansEok * 0.1) {
        console.error(`Non-accrual loans out of range for ${id} ${q}: ${aq.nonAccrualEok}`);
        process.exit(1);
      }
    }
    if (rec.kics) {
      for (const ins of rec.kics) {
        if (ins.ratioPct < 50 || ins.ratioPct > 600) {
          console.error(`K-ICS out of valid range for ${id} ${q} ${ins.name}: ${ins.ratioPct}%`);
          process.exit(1);
        }
      }
    }
    if (rec.cms2) {
      const c = rec.cms2;
      const cmsSum =
        c.govEok +
        c.bankEok +
        c.equityEok +
        c.receivableEok +
        c.corpEok +
        c.retailEok +
        c.specialEok +
        c.otherEok;
      if (Math.abs(cmsSum - c.totalEok) > 10) {
        console.error(`CMS2 sum mismatch for ${id} ${q}: sum=${cmsSum} vs total=${c.totalEok}`);
        process.exit(1);
      }
      if (rec.creditBorrowers) {
        const b = rec.creditBorrowers;
        const cmsOther = c.govEok + c.bankEok + c.equityEok + c.receivableEok + c.otherEok;
        if (
          Math.abs(c.corpEok - b.corpEok) > 2 ||
          Math.abs(c.retailEok - b.retailEok) > 2 ||
          Math.abs(c.specialEok - b.specialEok) > 2 ||
          Math.abs(cmsOther - b.otherEok) > 2
        ) {
          console.error(`CMS2 vs creditBorrowers mismatch for ${id} ${q}`);
          process.exit(1);
        }
      }
    }
    if (rec.ov1 && rec.creditRwaEok) {
      const ov1Sum =
        (rec.ov1.creditPureEok || 0) +
        (rec.ov1.ccrEok || 0) +
        (rec.ov1.cvaEok || 0) +
        (rec.ov1.equityEok || 0) +
        (rec.ov1.ciuEok || 0) +
        (rec.ov1.securitizationEok || 0) +
        (rec.ov1.threshold250Eok || 0);
      if (Math.abs(ov1Sum - rec.creditRwaEok) > 15) {
        console.error(`OV1 credit sum mismatch for ${id} ${q}: ov1Sum=${ov1Sum} vs creditRwaEok=${rec.creditRwaEok}`);
        process.exit(1);
      }
    }
    if (!Array.isArray(rec.subsidiaries) || rec.subsidiaries.length === 0) {
      console.error(`Missing quarterly subsidiaries for ${id} ${q}`);
      process.exit(1);
    }
  }
}

console.log(`Verified 5 holdings and ${checkedQuarters} quarterly snapshots (RWA + CET1/Tier1 ratio + OV1 sum checks passed).`);
