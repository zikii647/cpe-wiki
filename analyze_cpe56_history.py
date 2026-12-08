#!/usr/bin/env python3
"""
CPE 56 歷屆出題統計腳本（64 場完整歷史 ＋ 2026/12/08 已知實戰題）

單一職責（Single Responsibility）：
    讀取 cpe56_catalog.json 與 cpe_2026_1208_pack/cpe_problems_full.json，
    統計新版 CPE 56 每一題在歷屆（含 2026/12/08 已知實戰題）的出現次數、
    最近考出日期、題位與答對率，並輸出 cpe56_history_stats.json。
    注意：新版不對任何題目做「Tier 排除／跳過」，所有 56 題皆視為均衡輪巡核心。

依賴套件：
    僅使用 Python 3 標準函式庫（json, pathlib, datetime, collections）。

執行指令：
    python CPE_Practice/analyze_cpe56_history.py
"""

from __future__ import annotations

import json
from collections import defaultdict
from datetime import date, datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
CATALOG_PATH = BASE_DIR / "cpe56_catalog.json"
HISTORY_PATH = BASE_DIR / "cpe_2026_1208_pack" / "cpe_problems_full.json"
OUT_PATH = BASE_DIR / "cpe56_history_stats.json"

# 若歷屆完整資料尚未爬取 2026/12/08 場次，補併已知實戰兩題（未來補爬後可自動取代）
KNOWN_2026_1208_RECORDS = [
    {
        "exam_date": "2026-12-08",
        "problem_index": 1,
        "uva_id": "10922",
        "problem_name": "2 the 9s",
        "partial": True,
    },
    {
        "exam_date": "2026-12-08",
        "problem_index": 2,
        "uva_id": "10878",
        "problem_name": "Decode the tape",
        "partial": True,
    },
]


def normalize_uva(raw: object) -> str:
    s = "".join(ch for ch in str(raw or "") if ch.isdigit())
    return str(int(s)) if s else ""


def main() -> None:
    if not CATALOG_PATH.exists():
        raise FileNotFoundError(f"找不到題庫清單：{CATALOG_PATH}")
    if not HISTORY_PATH.exists():
        raise FileNotFoundError(f"找不到歷屆資料：{HISTORY_PATH}")

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    history_records = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))

    existing_dates = {str(r.get("exam_date", "")) for r in history_records}
    has_1208_full = "2026-12-08" in existing_dates
    if not has_1208_full:
        history_records = list(history_records) + KNOWN_2026_1208_RECORDS

    exam_dates = sorted({str(r.get("exam_date", "")) for r in history_records if r.get("exam_date")})

    # 以 (uva_id, exam_date, problem_index) 去重整理每題歷屆登場紀錄
    by_uva: dict[str, list[dict]] = defaultdict(list)
    seen_keys: set[tuple[str, str, int]] = set()
    for rec in history_records:
        uva = normalize_uva(rec.get("uva_id"))
        ex_date = str(rec.get("exam_date", "")).strip()
        pos_raw = rec.get("problem_index")
        pos = int(pos_raw) if str(pos_raw).isdigit() else 0
        if not uva or not ex_date:
            continue
        key = (uva, ex_date, pos)
        if key in seen_keys:
            continue
        seen_keys.add(key)

        stats = rec.get("official_stats") or {}
        ac_rate = stats.get("examinee_ac_rate")
        if ac_rate is None:
            ac_rate = stats.get("attempted_ac_rate")
        item: dict = {"date": ex_date, "pos": pos}
        if ac_rate is not None:
            item["ac_rate"] = round(float(ac_rate), 2)
        if rec.get("partial"):
            item["partial"] = True
        by_uva[uva].append(item)

    cutoff_3y = date(2024, 1, 1)
    by_code: dict[str, dict] = {}
    summary_rows: list[tuple[int, str, str, str]] = []

    for prob in catalog.get("problems", []):
        uva = normalize_uva(prob.get("uva"))
        code = prob["code"]
        apps = sorted(by_uva.get(uva, []), key=lambda x: (x["date"], x["pos"]), reverse=True)
        last_date = apps[0]["date"] if apps else ""
        recent_3y = False
        if last_date:
            try:
                recent_3y = datetime.strptime(last_date, "%Y-%m-%d").date() >= cutoff_3y
            except ValueError:
                recent_3y = False

        by_code[code] = {
            "code": code,
            "uva": uva,
            "title": prob["title"],
            "history_count": len(apps),
            "last_date": last_date,
            "recent_3y": recent_3y,
            "appearances": apps,
        }
        if apps:
            summary_rows.append((len(apps), code, uva, prob["title"]))

    summary_rows.sort(key=lambda x: (-x[0], x[1]))

    payload = {
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "total_exams_in_dataset": len(exam_dates),
        "has_2026_1208_full": has_1208_full,
        "date_range": [exam_dates[0], exam_dates[-1]] if exam_dates else [],
        "cpe56_appeared_count": sum(1 for v in by_code.values() if v["history_count"] > 0),
        "cpe56_total_appearances": sum(v["history_count"] for v in by_code.values()),
        "by_code": by_code,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Wrote {OUT_PATH}")
    print(f"  Dataset exams: {payload['total_exams_in_dataset']} ({payload['date_range'][0]} ~ {payload['date_range'][1]}, 12/08 partial={not has_1208_full})")
    print(f"  CPE56 appeared in history: {payload['cpe56_appeared_count']} / 56 (total {payload['cpe56_total_appearances']} appearances)")
    print("  Top 10 appeared CPE56 problems:")
    for cnt, code, uva, title in summary_rows[:10]:
        print(f"    - {code} (UVa {uva}) {title}: {cnt} 次")


if __name__ == "__main__":
    main()
