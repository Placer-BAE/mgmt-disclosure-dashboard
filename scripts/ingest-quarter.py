"""
매분기 신규 금융지주 경영공시 PDF를 추출하여 src/data/quarterlySeries.json에 반영하는 스크립트.

사용 예시:
  python scripts/ingest-quarter.py --quarter 2026-4Q --group HANA --pdf path/to/hana_2026_4q.pdf
"""

import argparse
import json
import os
import re
from pypdf import PdfReader

DATA_PATH = os.path.join(os.path.dirname(__file__), "..", "src", "data", "quarterlySeries.json")

def find_nums(line: str):
    cleaned = re.sub(r"주\s*\d+\)", "", line)
    out = []
    for m in re.findall(r"-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|\(\d{1,3}(?:,\d{3})*(?:\.\d+)?\)", cleaned):
        s = m.replace(",", "")
        if s.startswith("(") and s.endswith(")"):
            s = "-" + s[1:-1]
        out.append(float(s))
    return out

def main():
    parser = argparse.ArgumentParser(description="Ingest quarterly disclosure PDF into quarterlySeries.json")
    parser.add_argument("--quarter", required=True, help="예: 2026-4Q")
    parser.add_argument("--group", required=True, choices=["KB", "SHINHAN", "HANA", "WOORI", "NH"])
    parser.add_argument("--pdf", required=True, help="공시 PDF 파일 경로")
    args = parser.parse_args()

    reader = PdfReader(args.pdf)
    pages = [(p.extract_text() or "") for p in reader.pages]

    record = {"group": args.group, "quarter": args.quarter}

    for txt in pages:
        if "보통주자본(CET1)" in txt and "위험가중자산(RWA)" in txt:
            for line in txt.splitlines():
                l = line.strip()
                if re.match(r"^1\s+보통주자본\(CET1\)", l):
                    nums = find_nums(re.sub(r"^1\s+보통주자본\(CET1\)", "", l))
                    if nums: record["cet1CapitalEok"] = round(nums[0])
                elif re.match(r"^2\s+기본자본\(Tier1\)", l):
                    nums = find_nums(re.sub(r"^2\s+기본자본\(Tier1\)", "", l))
                    if nums: record["tier1CapitalEok"] = round(nums[0])
                elif re.match(r"^3\s+총자본", l):
                    nums = find_nums(l[2:])
                    if nums: record["bisCapitalEok"] = round(nums[0])
                elif re.match(r"^4\s+위험가중자산\(RWA\)", l):
                    nums = find_nums(l[2:])
                    if nums: record["totalRwaEok"] = round(nums[0])
                elif re.match(r"^5\s+보통주자본비율", l):
                    nums = find_nums(l[2:])
                    if nums: record["cet1Pct"] = nums[0]
                elif re.match(r"^6\s+기본자본비율", l):
                    nums = find_nums(l[2:])
                    if nums: record["tier1Pct"] = nums[0]
                elif re.match(r"^7\s+총자본비율", l):
                    nums = find_nums(l[2:])
                    if nums: record["bisPct"] = nums[0]
            if "totalRwaEok" in record:
                break

    with open(DATA_PATH, "r", encoding="utf-8") as f:
        series = json.load(f)

    series.setdefault(args.group, {})[args.quarter] = {
        **series.get(args.group, {}).get(args.quarter, {}),
        **record,
    }

    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(series, f, ensure_ascii=False, indent=2)

    print(f"Updated {args.group} {args.quarter}: {record}")

if __name__ == "__main__":
    main()
