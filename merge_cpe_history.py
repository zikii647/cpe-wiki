"""將 CPE 官網歷次考題總表與本機下載檔整併進 cpe_problems_full.json

單一職責：
1. 解析 cpe_history_dump/problems_overview.html（涵蓋 2010~2026 全部場次與官方答對率）。
2. 與既有的 cpe_problems_full.json 整併：
   - 既有題目：完整保留原中文翻譯、解法、程式碼，並補上 official_stats 與 local_files。
   - 缺漏場次：依相同 schema 補齊題目資料，並自動讀取本機已下載的 .code.txt 填入 code_blocks。
3. 依 exam_date（新到舊）與 problem_index（1~7）排序，輸出 JSON 與 CSV 摘要。

依賴套件：
    pip install beautifulsoup4
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import shutil
from pathlib import Path
from typing import Any
from urllib.parse import urljoin

from bs4 import BeautifulSoup

BASE_URL = "https://cpe.mcu.edu.tw/"


def parse_float_pct(text: str) -> float | None:
    m = re.search(r"(\d+(?:\.\d+)?)\s*%", text)
    return float(m.group(1)) if m else None


def parse_int(text: str) -> int | None:
    cleaned = text.replace(",", "").strip()
    return int(cleaned) if cleaned.isdigit() else None


def parse_title(text: str) -> tuple[str, str]:
    """解析 '10696: f91' 或 'P1-uva10696 ： f91' -> (uva_id, problem_name)"""
    s = re.sub(r"\s+", " ", text).strip()
    m = re.match(r"^(?:P\d+-)?(?:uva)?(\d+)\s*[:：]\s*(.+)$", s, re.IGNORECASE)
    if m:
        return m.group(1), m.group(2).strip()
    m2 = re.match(r"^(\d+)\s+(.+)$", s)
    if m2:
        return m2.group(1), m2.group(2).strip()
    return "", s


def extract_code_from_file(code_file: Path) -> str:
    """讀取 .code.txt 純文字或 *_code.html 內的 <pre> 程式碼"""
    raw = code_file.read_text(encoding="utf-8", errors="replace")
    if code_file.suffix.lower() == ".html":
        soup = BeautifulSoup(raw, "html.parser")
        pre = soup.find("pre")
        return pre.get_text().strip() if pre else ""
    return raw.strip()


def find_local_files(dump_dir: Path, exam_date: str, problem_index: int, uva_id: str) -> dict[str, str]:
    """在 cpe_history_dump/exams/<date>/files 尋找對應題目的本機 PDF / code / 測資檔"""
    files_dir = dump_dir / "exams" / exam_date / "files"
    if not files_dir.exists():
        return {}

    matched: dict[str, str] = {}
    p_tag = f"-P{problem_index}."
    code_htmls: list[Path] = []

    for f in sorted(files_dir.iterdir()):
        if not f.is_file():
            continue
        name_lower = f.name.lower()
        if name_lower.endswith("_code.html"):
            code_htmls.append(f)
            continue

        hit = (p_tag.lower() in name_lower) or (uva_id and f"uva{uva_id}" in name_lower) or (
            uva_id and re.match(rf"^{re.escape(uva_id)}\b", name_lower)
        )
        if not hit:
            continue

        rel = str(f.relative_to(dump_dir)).replace("\\", "/")
        if name_lower.endswith(".pdf"):
            matched["pdf"] = rel
        elif name_lower.endswith(".code.txt") or (uva_id and name_lower == f"{uva_id}.php"):
            matched["code"] = rel
        elif "tda" in name_lower or name_lower.endswith("a.php"):
            matched["testdata_a"] = rel
        elif "tdb" in name_lower or name_lower.endswith("b.php"):
            matched["testdata_b"] = rel

    # 舊場次的 code 檔名為 02_code.html 等，從 <title>uvaXXXX</title> 比對 uva_id
    if "code" not in matched and code_htmls:
        for cf in code_htmls:
            head = cf.read_text(encoding="utf-8", errors="replace")[:400]
            if uva_id and re.search(rf"uva\s*{re.escape(uva_id)}\b", head, re.IGNORECASE):
                matched["code"] = str(cf.relative_to(dump_dir)).replace("\\", "/")
                break
        # 若 <title> 未匹配且數量對得上，依序號 fallback
        if "code" not in matched and 1 <= problem_index <= len(code_htmls):
            matched["code"] = str(code_htmls[problem_index - 1].relative_to(dump_dir)).replace("\\", "/")

    return matched


def parse_overview_html(overview_path: Path) -> list[dict[str, Any]]:
    html = overview_path.read_text(encoding="utf-8", errors="replace")
    soup = BeautifulSoup(html, "html.parser")

    records: list[dict[str, Any]] = []
    current_date = ""
    current_avg_solved: float | None = None
    problem_idx = 0

    for el in soup.find_all(["h3", "th", "tr"]):
        text = el.get_text(" ", strip=True)

        if el.name == "h3":
            date_match = re.search(r"(\d{4}-\d{2}-\d{2})\s*CPE", text)
            if date_match:
                current_date = date_match.group(1)
                avg_match = re.search(r"平均答對題數[：:]\s*(\d+(?:\.\d+)?)", text)
                current_avg_solved = float(avg_match.group(1)) if avg_match else None
                problem_idx = 0
            continue

        if el.name == "th":
            if current_date:
                avg_match = re.search(r"平均答對題數[：:]\s*(\d+(?:\.\d+)?)", text)
                if avg_match:
                    current_avg_solved = float(avg_match.group(1))
            continue

        # el.name == "tr"
        date_match = re.search(r"(\d{4}-\d{2}-\d{2})\s*CPE", text)
        if date_match:
            current_date = date_match.group(1)
            avg_match = re.search(r"平均答對題數[：:]\s*(\d+(?:\.\d+)?)", text)
            current_avg_solved = float(avg_match.group(1)) if avg_match else None
            problem_idx = 0
            continue

        if not current_date:
            continue

        tds = el.find_all("td")
        if not tds:
            continue

        first_td = tds[0]
        links = first_td.find_all("a", href=True)
        if not links:
            continue

        title_link = links[0]
        raw_text = title_link.get_text(" ", strip=True)
        uva_id, problem_name = parse_title(raw_text)
        if not problem_name:
            continue

        problem_idx += 1
        year, month, day = (int(x) for x in current_date.split("-"))
        pdf_url = urljoin(BASE_URL, title_link["href"].strip())

        ext_links = [{"text": "官方題目連結", "url": pdf_url}]
        for a in links[1:]:
            ext_links.append({
                "text": a.get_text(" ", strip=True) or "官方連結",
                "url": urljoin(BASE_URL, a["href"].strip()),
            })
        if len(tds) >= 2:
            for a in tds[1].find_all("a", href=True):
                ext_links.append({
                    "text": a.get_text(" ", strip=True) or "測資",
                    "url": urljoin(BASE_URL, a["href"].strip()),
                })

        stats: dict[str, Any] = {"exam_avg_solved": current_avg_solved}
        if len(tds) >= 8:
            stats.update({
                "submissions": parse_int(tds[2].get_text(strip=True)),
                "attempted_users": parse_int(tds[3].get_text(strip=True)),
                "accepted_users": parse_int(tds[4].get_text(strip=True)),
                "submission_ac_rate": parse_float_pct(tds[5].get_text(strip=True)),
                "attempted_ac_rate": parse_float_pct(tds[6].get_text(strip=True)),
                "examinee_ac_rate": parse_float_pct(tds[7].get_text(strip=True)),
            })

        records.append({
            "exam_date": current_date,
            "year": year,
            "month": month,
            "day": day,
            "problem_index": problem_idx,
            "uva_id": uva_id,
            "problem_name": problem_name,
            "raw_title": f"{uva_id} {problem_name}".strip(),
            "url": f"https://cpe.mcu.edu.tw/cpe/test_data/{current_date}",
            "pdf_link": pdf_url,
            "external_links": ext_links,
            "translation": "",
            "input_desc": "",
            "output_desc": "",
            "approach": "",
            "code_blocks": [],
            "all_sections": {},
            "source": "cpe_mcu_official",
            "official_stats": stats,
        })

    return records


def merge_datasets(
    existing_path: Path,
    overview_path: Path,
    dump_dir: Path,
) -> tuple[list[dict[str, Any]], dict[str, int]]:
    existing: list[dict[str, Any]] = json.loads(existing_path.read_text(encoding="utf-8"))
    official = parse_overview_html(overview_path)

    # 以 (exam_date, problem_index) 與 (exam_date, uva_id) 建立索引
    existing_by_pos: dict[tuple[str, int], dict[str, Any]] = {}
    existing_by_uva: dict[tuple[str, str], dict[str, Any]] = {}
    for item in existing:
        d = str(item.get("exam_date", "")).replace("/", "-")
        item["exam_date"] = d
        if item.get("problem_index") is not None:
            existing_by_pos[(d, int(item["problem_index"]))] = item
        if item.get("uva_id"):
            existing_by_uva[(d, str(item["uva_id"]))] = item

    added = 0
    enriched = 0
    code_filled = 0
    merged: list[dict[str, Any]] = list(existing)

    for rec in official:
        d = rec["exam_date"]
        idx = rec["problem_index"]
        uva = rec["uva_id"]

        local_files = find_local_files(dump_dir, d, idx, uva)
        target = existing_by_uva.get((d, uva)) or existing_by_pos.get((d, idx))

        if target is not None:
            target["official_stats"] = rec["official_stats"]
            if local_files:
                target["local_files"] = local_files
            enriched += 1
        else:
            if local_files:
                rec["local_files"] = local_files
                code_rel = local_files.get("code")
                if code_rel:
                    code_file = dump_dir / code_rel
                    if code_file.exists():
                        code_text = extract_code_from_file(code_file)
                        if code_text:
                            rec["code_blocks"] = [code_text]
                            code_filled += 1
            merged.append(rec)
            added += 1

    # 依日期新到舊、題號小到大排序
    merged.sort(key=lambda x: (x.get("exam_date", ""), -int(x.get("problem_index") or 0)), reverse=True)

    summary = {
        "existing_problems": len(existing),
        "official_problems": len(official),
        "enriched_existing": enriched,
        "added_missing": added,
        "code_filled_from_local": code_filled,
        "total_merged": len(merged),
        "total_exams": len({x.get("exam_date") for x in merged if x.get("exam_date")}),
    }
    return merged, summary


def write_summary_csv(records: list[dict[str, Any]], csv_path: Path) -> None:
    with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "exam_date",
            "problem_index",
            "uva_id",
            "problem_name",
            "examinee_ac_rate",
            "attempted_ac_rate",
            "submission_ac_rate",
            "accepted_users",
            "attempted_users",
            "has_translation",
            "has_code",
            "source",
            "pdf_link",
        ])
        for r in records:
            st = r.get("official_stats") or {}
            writer.writerow([
                r.get("exam_date", ""),
                r.get("problem_index", ""),
                r.get("uva_id", ""),
                r.get("problem_name", ""),
                st.get("examinee_ac_rate", ""),
                st.get("attempted_ac_rate", ""),
                st.get("submission_ac_rate", ""),
                st.get("accepted_users", ""),
                st.get("attempted_users", ""),
                bool(r.get("translation")),
                bool(r.get("code_blocks")),
                r.get("source", "cpe_guide"),
                r.get("pdf_link", ""),
            ])


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="將 CPE 官網歷次考題總表與本機下載檔整併進 cpe_problems_full.json"
    )
    parser.add_argument(
        "--existing",
        type=Path,
        default=Path("cpe_2026_1208_pack/cpe_problems_full.json"),
        help="既有題庫 JSON 路徑",
    )
    parser.add_argument(
        "--dump-dir",
        type=Path,
        default=Path("cpe_history_dump"),
        help="爬蟲輸出資料夾（內含 problems_overview.html 與 exams/）",
    )
    parser.add_argument(
        "--out-json",
        type=Path,
        default=Path("cpe_2026_1208_pack/cpe_problems_merged.json"),
        help="合併後輸出的 JSON 路徑（預設不覆蓋原檔）",
    )
    parser.add_argument(
        "--out-csv",
        type=Path,
        default=Path("cpe_2026_1208_pack/cpe_problems_merged_summary.csv"),
        help="合併後輸出的 CSV 摘要路徑",
    )
    parser.add_argument(
        "--in-place",
        action="store_true",
        help="直接覆蓋 --existing 原檔（會自動建立 .bak 備份）",
    )
    return parser


def main() -> int:
    args = build_arg_parser().parse_args()
    overview_path = args.dump_dir / "problems_overview.html"
    if not overview_path.exists():
        raise FileNotFoundError(f"找不到 {overview_path}")

    merged, stats = merge_datasets(args.existing, overview_path, args.dump_dir)

    target_json = args.existing if args.in_place else args.out_json
    if args.in_place:
        backup = args.existing.with_suffix(".json.bak")
        shutil.copy2(args.existing, backup)
        print(f"[INFO] 已備份原檔至：{backup}")

    target_json.parent.mkdir(parents=True, exist_ok=True)
    target_json.write_text(json.dumps(merged, ensure_ascii=False, indent=2), encoding="utf-8")
    write_summary_csv(merged, args.out_csv)

    print("[DONE] 整併完成：")
    for k, v in stats.items():
        print(f"  - {k}: {v}")
    print(f"  - JSON: {target_json.resolve()}")
    print(f"  - CSV : {args.out_csv.resolve()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
