#!/usr/bin/env python3
"""
單一職責自動化腳本：同步 2026/12/08 CPE 輪值熱度標籤至 CPE_Wiki/problems/*.md

資料來源：
    CPE_Practice/cpe_2026_1208_pack/cpe_analysis_metrics.json (dim1_cpe49.full_table)

功能：
    1. 在每份題目筆記的 YAML frontmatter 寫入/更新 heat_tier 與 heat_label
    2. 在標題下方的狀態引用區塊寫入/更新「> **12/08 命中熱度**：...」
    支援冪等重複執行，不影響筆記其他內容。

執行指令：
    python CPE_Practice/sync_heat_tags.py

依賴套件：
    僅使用 Python 3 標準函式庫（json、pathlib、re）。
"""

from __future__ import annotations

import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
METRICS_PATH = BASE_DIR / "cpe_2026_1208_pack" / "cpe_analysis_metrics.json"
PROBLEMS_DIR = BASE_DIR / "CPE_Wiki" / "problems"

# 2026 缺口或 12 月慣性重點附註（聚焦保底 2 題範圍，依 64 場全歷史更新）
GAP_NOTES: dict[str, str] = {
    "10415": "全歷史 3 次超高頻 #1 · 前次 12 月 · 剩餘 5 題最高優先",
    "118": "全歷史 3 次超高頻全 Q3 · 前次 12 月 · 補齊升級為 Tier A+",
    "11332": "全歷史 3 次全 Q1 · 兩次在 12 月",
    "10035": "全歷史 3 次超高頻 · 逐位進位模擬",
    "10242": "2010/12、2016/12、2023/12 三次全在 12 月",
    "11005": "2 次冷卻 12 年 · 前次 12 月 · 補 2026 進位制缺口",
    "10931": "前次為 12 月場 · 補 2026 進位制缺口",
    "10235": "前次為 12 月場 · 補 2026 質數缺口",
    "11417": "前次為 12 月場 · 補 2026 GCD 缺口",
    "10062": "Q1–Q3 自訂排序與字串核心重點",
    "10093": "進位制整除（補 2026 進位缺口）",
    "10193": "二進位＋GCD（補 2026 雙缺口）",
    "10929": "大數模 11（進位與大數，前次 12 月）",
    "10019": "進位制數 1",
}


def build_heat_info(entry: dict) -> dict[str, str]:
    """將 cpe_analysis_metrics.json 單筆輪值資料轉為標準化熱度資訊（64 場全歷史版）。"""
    uva = str(entry["uva_id"])
    raw_tier = entry["tier"]
    cnt = entry["count"]
    last_date = entry["last_date"]
    gap = entry["gap_recorded_exams"]
    yrs = entry["years_since_last"]
    positions = entry.get("positions") or []
    last_pos = f" Q{positions[-1]}" if positions else ""
    extra = GAP_NOTES.get(uva, "")
    extra_suffix = f" · {extra}" if extra else ""

    if raw_tier == "TierA_HighFreq_Cold3Y+":
        is_top = cnt >= 3
        return {
            "heat_tier": "tier_a",
            "heat_badge": "🔥 Tier A+" if is_top else "🔥 Tier A",
            "heat_label": "🔥 Tier A+ 超高頻冷卻" if is_top else "🔥 Tier A 高頻冷卻",
            "heat_detail": f"64 場出現 {cnt} 次 · 已冷卻 {gap} 場 ({yrs:.1f} 年) · 前次 {last_date}{last_pos}{extra_suffix}",
        }
    if raw_tier == "TierB_Once_LongCold":
        return {
            "heat_tier": "tier_b",
            "heat_badge": "⭐ Tier B",
            "heat_label": "⭐ Tier B 超久未出",
            "heat_detail": f"64 場出現 {cnt} 次 · 已冷卻 {gap} 場 ({yrs:.1f} 年) · 前次 {last_date}{last_pos}{extra_suffix}",
        }
    if raw_tier == "Excluded_2025_2026":
        return {
            "heat_tier": "excluded",
            "heat_badge": "❄️ 近兩年已考",
            "heat_label": "❄️ 近兩年已考排除",
            "heat_detail": f"{last_date}{last_pos} 剛考過 · 距今 {yrs:.1f} 年 < 新制最短重出 2.74 年，低優先",
        }
    if raw_tier in ("TierA2_HighFreq_2024", "Cooldown_2024"):
        return {
            "heat_tier": "excluded",
            "heat_badge": "❄️ 2024 已考",
            "heat_label": "❄️ 2024 已考排除（冷卻中）",
            "heat_detail": f"{last_date}{last_pos} 已考過 · 距今 {yrs:.1f} 年 < 新制最短重出 2.74 年，低優先",
        }
    # TierC_UnseenInDataset_Cold3Y+
    return {
        "heat_tier": "tier_c",
        "heat_badge": "📋 Tier C",
        "heat_label": "📋 Tier C 全歷史未出",
        "heat_detail": f"64 場全歷史 (2010–2026) 從未考過{extra_suffix}",
    }


def upsert_frontmatter_fields(fm: str, heat_tier: str, heat_label: str) -> str:
    """在 YAML frontmatter 中插入或更新 heat_tier 與 heat_label（維持原順序）。"""
    lines = fm.splitlines()
    filtered = [
        ln for ln in lines if not ln.startswith("heat_tier:") and not ln.startswith("heat_label:")
    ]
    # 優先插在 status: 之後，若沒有就放在最後
    insert_at = len(filtered)
    for idx, ln in enumerate(filtered):
        if ln.startswith("status:"):
            insert_at = idx + 1
            break
    filtered.insert(insert_at, f"heat_label: {heat_label}")
    filtered.insert(insert_at, f"heat_tier: {heat_tier}")
    return "\n".join(filtered)


def upsert_heat_quote(body: str, heat_label: str, heat_detail: str) -> str:
    """在標題下方的狀態引用區塊插入或更新 12/08 命中熱度行。"""
    heat_line = f"> **12/08 命中熱度**：{heat_label}（{heat_detail}）"
    lines = body.splitlines()
    # 若已存在則直接覆寫
    for i, ln in enumerate(lines):
        if ln.startswith("> **12/08 命中熱度**："):
            lines[i] = heat_line
            return "\n".join(lines)

    # 否則插在 `> **相關概念**：` 之後（或 `> **狀態**：` 之後）
    for anchor in ("> **相關概念**：", "> **狀態**："):
        for i, ln in enumerate(lines):
            if ln.startswith(anchor):
                lines.insert(i + 1, heat_line)
                return "\n".join(lines)
    return body


def sync_all() -> None:
    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    by_uva = {str(x["uva_id"]): build_heat_info(x) for x in metrics["dim1_cpe49"]["full_table"]}

    updated = 0
    for md_path in sorted(PROBLEMS_DIR.glob("*.md")):
        raw = md_path.read_text(encoding="utf-8")
        newline = "\r\n" if "\r\n" in raw else "\n"
        text = raw.replace("\r\n", "\n")

        if not text.startswith("---\n"):
            continue
        end = text.find("\n---\n", 4)
        if end == -1:
            continue

        fm = text[4:end]
        body = text[end + 5 :]

        m_uva = re.search(r"^uva:\s*(\d+)\s*$", fm, re.M)
        if not m_uva:
            continue
        uva = m_uva.group(1)
        info = by_uva.get(uva)
        if not info:
            raise ValueError(f"UVa {uva} not found in metrics JSON ({md_path.name})")

        new_fm = upsert_frontmatter_fields(fm, info["heat_tier"], info["heat_label"])
        new_body = upsert_heat_quote(body, info["heat_label"], info["heat_detail"])
        new_text = f"---\n{new_fm}\n---\n{new_body}"
        if not new_text.endswith("\n") and text.endswith("\n"):
            new_text += "\n"

        if new_text != text:
            md_path.write_text(new_text.replace("\n", newline), encoding="utf-8")
            updated += 1

    print(f"Synced 12/08 heat tags across {len(by_uva)} problems ({updated} files modified).")


if __name__ == "__main__":
    sync_all()
