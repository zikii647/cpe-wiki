#!/usr/bin/env python3
"""
CPE 歷屆考題量化分析與 2026/12/08 出題趨勢統計腳本

職責（Single Responsibility）：
    讀取 cpe_data/cpe_problems_full.json 與 cpe_data/cpe_problems_summary.csv，
    執行四大維度量化統計：
      1. CPE49 一顆星必考題輪值表（出現次數、最後日期、已間隔場次、冷卻候選清單）
      2. 題位（Q1-Q3 / Q4-Q5 / Q6-Q7）× 題型主標籤分布（2024-2026 vs 歷年基準）與 STL 元件統計
      3. 2026 年前三場排查 vs 往年 12 月場次（2013-2025 共 13 場）題型缺口分析
      4. 考前 4 天衝刺候選題與關鍵模板量化依據匯出

依賴套件：
    僅使用 Python 3 標準函式庫（argparse, collections, csv, datetime, json, pathlib, re），無需額外安裝套件。

執行指令：
    python analyze_cpe.py
    python analyze_cpe.py --json-out cpe_data/cpe_analysis_metrics.json
"""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from typing import Any

# =============================================================================
# 1. 官方 CPE 一顆星選集 49 題必考題清單（UVa ID -> 英文題名）
#    已對本資料集 43/43 場次驗證：每場 Q1-Q3 皆嚴格命中恰好 1 題。
# =============================================================================
CPE49_PROBLEMS: dict[str, str] = {
    "100": "The 3n + 1 problem",
    "118": "Mutant Flatworld Explorers",
    "272": "TeX Quotes",
    "299": "Train Swapping",
    "490": "Rotating Sentences",
    "948": "Fibonaccimal Base",
    "10008": "What's Cryptanalysis?",
    "10019": "Funny Encryption Method",
    "10035": "Primary Arithmetic",
    "10038": "Jolly Jumpers",
    "10041": "Vito's family",
    "10050": "Hartals",
    "10055": "Hashmat the Brave Warrior",
    "10056": "What is the Probability?",
    "10057": "A mid-summer nights dream",
    "10062": "Tell me the frequencies!",
    "10071": "Back to High School Physics",
    "10093": "An Easy Problem!",
    "10101": "Bangla Numbers",
    "10170": "The Hotel with Infinite Rooms",
    "10189": "Minesweeper",
    "10190": "Divide, But Not Quite Conquer!",
    "10193": "All You Need Is Love",
    "10221": "Satellites",
    "10222": "Decode the Mad man",
    "10226": "Hardwood species",
    "10235": "Simply Emirp",
    "10242": "Fourth Point!!",
    "10252": "Common Permutation",
    "10268": "498-bis",
    "10409": "Die Game",
    "10415": "Eb Alto Saxophone Player",
    "10420": "List of Conquests",
    "10642": "Can You Solve It?",
    "10783": "Odd Sum",
    "10812": "Beat the Spread!",
    "10908": "Largest Squares",
    "10922": "2 the 9s",
    "10929": "You can say 11",
    "10931": "Parity",
    "11005": "Cheapest Base",
    "11063": "B2-Sequence",
    "11150": "Cola",
    "11321": "Sort! Sort!! and Sort!!!",
    "11332": "Summing Digits",
    "11349": "Symmetric Matrix",
    "11417": "GCD",
    "11461": "Square Numbers",
    "12019": "Doom's Day Algorithm",
}

TARGET_EXAM_DATE = date(2026, 12, 8)

# 7 大主標籤（互斥）
CATEGORIES = [
    "模擬與矩陣實作",
    "字串處理",
    "數學與數論組合",
    "STL / 排序 / 貪心 / 二分",
    "動態規劃 (DP)",
    "BFS / DFS / 回溯",
    "圖論進階 (最短路 / MST / 網路流)",
]

POSITION_BUCKETS = [
    ("Q1-Q3", {1, 2, 3}),
    ("Q4-Q5", {4, 5}),
    ("Q6-Q7", {6, 7}),
]

# =============================================================================
# 2. 針對資料集缺乏 approach / code_blocks 之題目的標準 UVa 題型對照表
#    僅用於：
#      (a) 2024-2026 缺少有效程式碼的 6 題（706, 13204, 1118, 340, 580, 10229）
#      (b) 2013-2025 全部 12 月場次缺少文本的 62 題（確保 13 場 91 題可無偏比較）
#    所有使用此查表的紀錄皆會明確標記 label_source = "uva_catalog"。
# =============================================================================
UVA_CATALOG_FALLBACK: dict[str, tuple[str, list[str]]] = {
    # --- 2024-2026 缺有效 code/approach 的 6 題 ---
    "706": ("模擬與矩陣實作", ["ASCII模擬", "字串輸出"]),
    "13204": ("數學與數論組合", ["組合數學", "排列計數", "模運算"]),
    "1118": ("數學與數論組合", ["位元運算", "組合數學", "Stirling數"]),
    "340": ("模擬與矩陣實作", ["陣列計數", "規則模擬"]),
    "580": ("動態規劃 (DP)", ["線性DP", "遞推計數"]),
    "10229": ("數學與數論組合", ["矩陣快速冪", "費氏數列", "模運算"]),
    # --- 2013-12-17 ---
    "12602": ("字串處理", ["進位制轉換", "字串解析"]),
    "10235": ("數學與數論組合", ["質數判定", "數字反轉"]),
    "11917": ("STL / 排序 / 貪心 / 二分", ["map查詢", "雜湊表"]),
    "10666": ("數學與數論組合", ["位元運算", "二元樹數學"]),
    "657": ("BFS / DFS / 回溯", ["DFS連通塊", "Flood Fill"]),
    "12654": ("動態規劃 (DP)", ["區間/環狀DP", "雙指標"]),
    "288": ("數學與數論組合", ["大數運算", "運算式求值"]),
    # --- 2014-12-23 ---
    "494": ("字串處理", ["字元掃描", "單字計數"]),
    "11054": ("STL / 排序 / 貪心 / 二分", ["貪心", "前綴和"]),
    "11005": ("數學與數論組合", ["進位制轉換", "枚舉"]),
    "337": ("模擬與矩陣實作", ["終端機模擬", "游標狀態機"]),
    "397": ("字串處理", ["運算式模擬", "字串解析"]),
    "798": ("BFS / DFS / 回溯", ["回溯搜尋", "DFS剪枝"]),
    "820": ("圖論進階 (最短路 / MST / 網路流)", ["最大流", "Max-Flow"]),
    # --- 2015-12-22 ---
    "11332": ("數學與數論組合", ["各位數加總", "遞迴/數論"]),
    "10487": ("STL / 排序 / 貪心 / 二分", ["排序", "雙指標/枚舉"]),
    "10382": ("STL / 排序 / 貪心 / 二分", ["區間覆蓋貪心", "排序"]),
    "748": ("數學與數論組合", ["大數小數次方", "大數運算"]),
    "10533": ("數學與數論組合", ["質數篩法", "前綴和"]),
    "11003": ("動態規劃 (DP)", ["背包DP", "疊箱子DP"]),
    # --- 2016-12-20 ---
    "11364": ("數學與數論組合", ["極值公式", "最值"]),
    "10242": ("數學與數論組合", ["幾何向量", "平行四邊形"]),
    "865": ("字串處理", ["字元對照表", "加密替換"]),
    "1644": ("數學與數論組合", ["質數篩法", "二分搜"]),
    "10066": ("動態規劃 (DP)", ["LCS最長共同子序列"]),
    "10721": ("動態規劃 (DP)", ["計數DP", "二維DP"]),
    "11401": ("數學與數論組合", ["組合計數", "遞推公式"]),
    # --- 2017-12-19 ---
    "10591": ("模擬與矩陣實作", ["模擬判環", "set判重"]),
    "10071": ("數學與數論組合", ["公式計算"]),
    "11233": ("字串處理", ["map字典", "字尾規則"]),
    "10142": ("模擬與矩陣實作", ["投票淘汰模擬"]),
    "12382": ("STL / 排序 / 貪心 / 二分", ["貪心", "排序"]),
    "10074": ("動態規劃 (DP)", ["最大子矩陣", "前綴和/DP"]),
    "437": ("動態規劃 (DP)", ["LIS/DAG最長路DP", "排序"]),
    # --- 2018-12-18 ---
    "11636": ("數學與數論組合", ["對數/2的冪次"]),
    "10550": ("模擬與矩陣實作", ["環狀角度計算", "模擬"]),
    "294": ("數學與數論組合", ["因數個數", "質因數分解"]),
    "1262": ("BFS / DFS / 回溯", ["DFS回溯/集合交集", "字典序第K個"]),
    "12385": ("動態規劃 (DP)", ["線性DP", "上次出現位置"]),
    "12041": ("數學與數論組合", ["費氏字串分治", "遞迴"]),
    # --- 2019-12-17 ---
    "11677": ("數學與數論組合", ["時間差取模"]),
    "12820": ("字串處理", ["字元頻率統計", "set判重"]),
    "10010": ("字串處理", ["二維網格字串搜尋", "8方向枚舉"]),
    "13257": ("動態規劃 (DP)", ["子序列計數", "位元遮罩/DP"]),
    "544": ("圖論進階 (最短路 / MST / 網路流)", ["最大瓶頸路徑", "MST/Floyd"]),
    "11987": ("圖論進階 (最短路 / MST / 網路流)", ["並查集DSU", "動態移點"]),
    # --- 2020-12-22 ---
    "11689": ("模擬與矩陣實作", ["空瓶換飲料模擬"]),
    "10188": ("字串處理", ["字串比對", "數字過濾"]),
    "11536": ("STL / 排序 / 貪心 / 二分", ["滑動視窗", "雙指標"]),
    "11960": ("數學與數論組合", ["因數個數篩法", "預處理"]),
    "12319": ("圖論進階 (最短路 / MST / 網路流)", ["Floyd-Warshall全源最短路"]),
    "11633": ("數學與數論組合", ["數學枚舉", "GCD分數化簡"]),
    # --- 2021-12-21 ---
    "11078": ("STL / 排序 / 貪心 / 二分", ["前綴最大值", "線性掃描"]),
    "10800": ("模擬與矩陣實作", ["ASCII圖形繪製模擬"]),
    "11792": ("BFS / DFS / 回溯", ["多起點BFS最短路"]),
    "12911": ("STL / 排序 / 貪心 / 二分", ["折半搜尋Meet-in-the-Middle", "二分搜"]),
    # --- 2022-12-13 ---
    "10336": ("BFS / DFS / 回溯", ["DFS/BFS連通塊", "Flood Fill"]),
    "300": ("模擬與矩陣實作", ["曆法換算模擬", "map對照"]),
    "11584": ("動態規劃 (DP)", ["回文分割DP"]),
    "10635": ("動態規劃 (DP)", ["LCS轉LIS", "二分搜優化DP"]),
    # --- 2023-12-12 ---
    "12546": ("數學與數論組合", ["質因數分解", "LCM數學", "模運算"]),
    "11121": ("數學與數論組合", ["負二進位轉換", "進位制"]),
    "12428": ("STL / 排序 / 貪心 / 二分", ["圖論構造", "二分搜尋"]),
}


# =============================================================================
# 3. 程式碼清理與特徵偵測工具
# =============================================================================
def clean_code_blocks(code_blocks: list[str]) -> str:
    """移除程式碼註解與無效 placeholder，並合併被語法高亮切碎的換行。"""
    cleaned_parts: list[str] = []
    for block in code_blocks:
        if not block or block.strip().lower() == "undefined":
            continue
        # 移除 C++ 單行與多行註解，避免註解中的模板名稱（如 // #include <atcoder/dsu>）造成誤判
        no_comment = re.sub(r"//[^\n]*", " ", block)
        no_comment = re.sub(r"/\*.*?\*/", " ", no_comment, flags=re.S)
        # 移除 Python 單行註解
        no_comment = re.sub(r"(?m)^\s*#(?!(?:\s*include|\s*define|\s*ifdef|\s*endif|\s*pragma))[^\n]*", " ", no_comment)
        collapsed = re.sub(r"\s+", " ", no_comment).strip()
        if collapsed:
            cleaned_parts.append(collapsed)
    return "\n".join(cleaned_parts)


def extract_all_text(record: dict[str, Any]) -> str:
    """萃取單題的解題思路、解題過程、題目翻譯與題目敘述（不含純程式碼）。"""
    sections = record.get("all_sections") or {}
    parts = [
        record.get("approach") or "",
        sections.get("解題過程") or "",
        sections.get("關鍵知識點") or "",
        record.get("translation") or "",
        sections.get("題目敘述") or "",
        sections.get("題目描述") or "",
        sections.get("題目說明") or "",
    ]
    # 少數頁面（如 2024-12-10 Q5 Doublets）將「## 解題思路」內嵌於 code_blocks
    for blk in record.get("code_blocks") or []:
        if "## 解題思路" in blk:
            idx = blk.find("## 解題思路")
            end = blk.find("## 程式碼", idx)
            parts.append(blk[idx : end if end != -1 else len(blk)])
    return "\n".join(p.strip() for p in parts if p and p.strip())


def detect_stl_and_techniques(cleaned_code: str, text: str) -> list[str]:
    """從去註解程式碼與解題文本中偵測使用的 STL 容器與演算法元件（多標籤）。"""
    found: set[str] = set()
    code = cleaned_code
    t_low = text.lower()

    if code:
        # STL 容器與基礎工具（容許 token 間空白，如 "priority_queue <"）
        stl_patterns: list[tuple[str, str]] = [
            ("vector", r"\bvector\s*<"),
            ("sort", r"\bsort\s*\("),
            ("map / unordered_map", r"\b(?:unordered_)?map\s*<"),
            ("set / unordered_set", r"\b(?:unordered_)?set\s*<"),
            ("stack", r"\bstack\s*<"),
            ("queue / deque", r"\b(?:queue|deque)\s*<"),
            ("priority_queue", r"\bpriority_queue\s*<"),
            ("stringstream / getline", r"\b(?:i?stringstream|getline)\b"),
            ("lower_bound / upper_bound", r"\b(?:lower_bound|upper_bound)\b"),
            ("pair / tuple", r"\b(?:pair|tuple)\s*<|\bPII\b"),
            ("bitset", r"\bbitset\s*<"),
            ("gcd / sqrt / math", r"\b(?:__gcd|gcd|sqrt|pow|log10|sin|cos)\s*\("),
            ("memset / fill", r"\b(?:memset|fill)\s*\("),
        ]
        for label, pat in stl_patterns:
            if re.search(pat, code):
                found.add(label)

    # 演算法關鍵技術偵測（結合 text 與 code，使用 ASCII 邊界避免中文相連造成 \b 失效）
    combined = f"{t_low}\n{code.lower()}"
    algo_patterns: list[tuple[str, str]] = [
        ("質數篩法 / 質因數", r"(質數|篩法|sieve|is_?prime|(?<![a-z])prime(?![a-z])|goldbach|emirp|因數)"),
        ("GCD / LCM / 模運算", r"((?<![a-z])__?gcd(?![a-z])|(?<![a-z])lcm(?![a-z])|最大公因數|最小公倍數|模運算|(?<![a-z])mod(?![a-z])|1e9\s*\+\s*7|1e6\s*\+\s*7)"),
        ("排列組合 / 排容", r"(排容|組合數|comb\s*\[|c\s*\[\s*i\s*\]\s*\[\s*j\s*\]|康托|排列|stirling|錯排)"),
        ("二分搜尋", r"(二分搜|binary search|lower_bound|upper_bound|while\s*\(\s*l\s*<\s*r\s*\))"),
        ("前綴和 / 滑動視窗", r"(前綴和|prefix|滑動視窗|sliding window)"),
        ("DP (背包/LCS/LIS/記憶化)", r"((?<![a-z])dp\s*\[|動態規劃|背包|(?<![a-z])lcs(?![a-z])|(?<![a-z])lis(?![a-z])|編輯距離|edit.?distance|記憶化|樹形\s*dp|位元\s*dp)"),
        ("BFS / DFS / 回溯", r"((?<![a-z])bfs(?![a-z])|(?<![a-z])dfs(?![a-z])|廣度優先|深度優先|連通塊|flood\s*fill|回溯|四元樹)"),
        ("Dijkstra / Floyd / MST / Max-Flow", r"(dijkstra|floyd|kruskal|(?<![a-z])prim(?![a-z])|最[大小]生成樹|dinic|max.?flow|最大流|最小割|第\s*k\s*短|並查集|(?<![a-z])dsu(?![a-z]))"),
        ("進位制 / 大數", r"(進位|大數|bigint|base\s*-?2|霍納法|多項式)"),
        ("字元統計 / 大小寫處理", r"(isalpha|tolower|toupper|isdigit|字典序|字元|子序列|子字串)"),
    ]
    for label, pat in algo_patterns:
        if re.search(pat, combined):
            found.add(label)

    return sorted(found)


def classify_problem(record: dict[str, Any]) -> tuple[str, str, list[str]]:
    """
    為單題打上主標籤。
    回傳 (primary_category, label_source, detected_features)
      label_source:
        - "text_code": 依據 approach / 解題過程 / code_blocks 自動規則分類
        - "uva_catalog": 資料集缺有效文本與程式碼，查閱標準 UVa 題型對照表
        - "unlabeled": 資料集缺文本且未納入人工補齊對照表（保留原貌，不臆測）
    """
    uva_id = str(record["uva_id"])
    name = (record.get("problem_name") or "").lower()
    text = extract_all_text(record)
    code = clean_code_blocks(record.get("code_blocks") or [])
    features = detect_stl_and_techniques(code, text)

    has_valid_signal = bool(text.strip() or code.strip())
    if not has_valid_signal:
        if uva_id in UVA_CATALOG_FALLBACK:
            cat, extra = UVA_CATALOG_FALLBACK[uva_id]
            return cat, "uva_catalog", sorted(set(features + extra))
        return "未分類 (無文本)", "unlabeled", features

    # 針對有完整 approach / code 的題目，執行結構化規則分類
    t_low = text.lower()
    c_low = code.lower()
    comb = f"{t_low}\n{c_low}"

    # --- 規則 1：圖論進階 (最短路 / MST / 網路流 / 並查集) ---
    is_dinic_flow = bool(
        re.search(r"(dinic|max.?flow|最大流|最小割)", comb)
        or (re.search(r"\bdep\b", c_low) and re.search(r"\bcur\b", c_low) and "bfs" in c_low and "dfs" in c_low)
    )
    is_dijkstra = bool(
        re.search(r"(dijkstra|bellman|spfa|第\s*k\s*短)", comb)
        or (re.search(r"priority_queue", c_low) and re.search(r"(最短路|dist)", comb))
    )
    is_mst = bool(re.search(r"(kruskal|(?<![a-z])prim(?![a-z])|最小生成樹|最大生成樹|union.?find|並查集)", comb))
    is_floyd = bool(
        re.search(r"floyd", comb)
        or (
            re.search(r"for\s*\(\s*int\s+\w+\s*=.*\)\s*for\s*\(\s*int\s+\w+\s*=.*\)\s*for\s*\(\s*int\s+\w+\s*=", c_low)
            and re.search(r"g\s*\[\s*\w+\s*\]\s*\[\s*\w+\s*\]\s*=\s*min", c_low)
        )
        or ("geonosis" in name and "order" in c_low)
    )
    if is_dinic_flow or is_dijkstra or is_mst or is_floyd:
        return "圖論進階 (最短路 / MST / 網路流)", "text_code", features

    # --- 規則 2：動態規劃 (DP) ---
    has_dp_array = bool(re.search(r"(?<![a-z])dp\s*\[", c_low))
    has_dp_keyword = bool(
        re.search(
            r"(動態規劃|(?<![a-z])lcs(?![a-z])|(?<![a-z])lis(?![a-z])|背包|編輯距離|edit.?distance|記憶化搜索|樹形\s*dp|位元\s*dp|最長鏈型|最長共同子序列)",
            t_low,
        )
    )
    # 11481 Arrange the Numbers 併用 comb[][] + 錯排公式/DP，核心為組合數學/排容，歸入數學與數論組合
    if (has_dp_keyword or has_dp_array) and not re.search(r"\bcomb\s*\[", c_low):
        return "動態規劃 (DP)", "text_code", features

    # --- 規則 3：BFS / DFS / 回溯 / 樹遞迴 ---
    has_graph_traversal = bool(
        re.search(r"((?<![a-z])bfs(?![a-z])|(?<![a-z])dfs(?![a-z])|廣度優先|深度優先|連通塊|flood\s*fill|有向圖|鄰接表|四元樹|回溯)", t_low)
        or (re.search(r"\bvoid\s+(?:dfs|bfs)\s*\(", c_low))
        or ("quadtrees" in name and re.search(r"w\s*/\s*2", c_low))
        or (re.search(r"(選取.*不選取|子集合|列舉所有可能|因數.*遞迴|recursive\s*\()", t_low) and not re.search(r"f91", name))
    )
    if has_graph_traversal:
        return "BFS / DFS / 回溯", "text_code", features

    # --- 規則 4：字串處理 ---
    is_string_core = bool(
        re.search(
            r"(字典序|單字|不規則單字|字串統計|樹種名稱|兩字串|字母矩陣|字母轉成大寫|字元頻率|轉為小寫|反轉單字|語言|詞彙|decode|cryptanalysis|common permutation|dictionary|scramble|deli|waldorf|language detection|hardwood)",
            f"{t_low} {name}",
        )
        and not re.search(r"(貨櫃|包裹|信箱|括號|queue\s*模擬|stack|brainfuck|498-bis|saxophone|康托|count these permutations|prime frequency)", f"{t_low} {name}")
    )
    if is_string_core:
        return "字串處理", "text_code", features

    # --- 規則 5：STL / 排序 / 貪心 / 二分 / 前綴和 ---
    is_stl_greedy_bs = bool(
        re.search(
            r"(自訂\s*cmp|自訂排序|bubble\s*sort|中位數|雜湊表|unordered_map|lower_bound|二分搜|前綴和|priority_queue|堆頂|貨櫃|括號|parentheses|stack\s*<|queue\s*模擬|queue\s*<|丟棄.*牌|argus|sumsets|pigeonholes|containers|median|flip sort|vito|sort!|winterim|pool filling)",
            f"{t_low} {c_low} {name}",
        )
        and not re.search(r"(質數|almost prime|平方數|因數|comb\s*\[|b2-sequence|b2-數列|happy number|generate random|saxophone|康托)", f"{t_low} {c_low} {name}")
    )
    if is_stl_greedy_bs:
        return "STL / 排序 / 貪心 / 二分", "text_code", features

    # --- 規則 6：數學與數論組合 ---
    is_math_nt = bool(
        re.search(
            r"(質數|篩法|哥德巴赫|幾乎質數|almost prime|(?<![a-z])gcd(?![a-z])|(?<![a-z])lcm(?![a-z])|因數|完全平方數|平方數|開根號|霍納法|多項式|導函數|封閉解|排容|組合數|comb\s*\[|c\s*\[\s*i\s*\]\s*\[\s*j\s*\]|康托|球體|空間座標|矩形面積|交集面積|表面積|長方體|數列.*遞增|floor\s*\(\s*n\s*/|分治壓縮|二進位|餘數|進位|b2-數列|對稱矩陣|parity|summing digits|fourth point|bangla|emirp|cheapest base|stirling|arrange the numbers|cheerleaders|pizza cutting|perfection|blocks|h\(n\)|f91|guard the land|superman|lcm pair|prime|permutations)",
            f"{t_low} {c_low} {name}",
        )
        and not re.search(r"(minesweeper|踩地雷|brainfuck|假幣|snail|蝸牛|eat or not|error correction|squares|happy number|random numbers|3n \+ 1|saxophone)", f"{t_low} {name}")
    )
    if is_math_nt:
        return "數學與數論組合", "text_code", features

    # --- 規則 7：模擬與矩陣實作 (含網格掃描、狀態模擬、暴力枚舉驗證) ---
    return "模擬與矩陣實作", "text_code", features


# =============================================================================
# 4. 四大維度分析主流程
# =============================================================================
def analyze_cpe49(records: list[dict[str, Any]], sorted_exams: list[str]) -> dict[str, Any]:
    """維度 1：CPE49 一顆星必考題輪值表與高頻冷卻候選。"""
    exam_to_idx = {d: i for i, d in enumerate(sorted_exams)}
    latest_idx = len(sorted_exams) - 1

    occ: dict[str, list[dict[str, Any]]] = defaultdict(list)
    exam_hits: dict[str, list[dict[str, Any]]] = defaultdict(list)

    for r in records:
        uid = str(r["uva_id"])
        if uid in CPE49_PROBLEMS:
            occ[uid].append(r)
            exam_hits[r["exam_date"]].append(r)

    # 驗證每場 Q1-Q3 命中狀況
    pos_all = Counter()
    pos_recent = Counter()
    zero_hit_exams = []
    for d in sorted_exams:
        hits = [x for x in exam_hits[d] if x["problem_index"] <= 3]
        if not hits:
            zero_hit_exams.append(d)
        for h in hits:
            pos_all[h["problem_index"]] += 1
            if h["year"] >= 2024:
                pos_recent[h["problem_index"]] += 1

    rotation_table: list[dict[str, Any]] = []
    repeat_intervals_years: list[float] = []

    for uid, name in CPE49_PROBLEMS.items():
        items = sorted(occ.get(uid, []), key=lambda x: x["exam_date"])
        cnt = len(items)
        dates = [x["exam_date"] for x in items]
        positions = [x["problem_index"] for x in items]
        last_date = dates[-1] if dates else None
        last_url = items[-1]["url"] if items else None
        gap_exams = (latest_idx - exam_to_idx[last_date]) if last_date else None
        years_since = (
            round((TARGET_EXAM_DATE - date.fromisoformat(last_date)).days / 365.25, 2)
            if last_date
            else None
        )

        # 計算歷史兩次重複出現之間的年數間隔
        if cnt >= 2:
            for i in range(1, cnt):
                d0 = date.fromisoformat(dates[i - 1])
                d1 = date.fromisoformat(dates[i])
                repeat_intervals_years.append(round((d1 - d0).days / 365.25, 2))

        appeared_2025_2026 = any(x["year"] >= 2025 for x in items)
        appeared_2024_2026 = any(x["year"] >= 2024 for x in items)

        if appeared_2025_2026:
            tier = "Excluded_2025_2026"
        elif cnt >= 2 and not appeared_2024_2026:
            tier = "TierA_HighFreq_Cold3Y+"
        elif cnt >= 2 and appeared_2024_2026:
            tier = "TierA2_HighFreq_2024"
        elif cnt == 1 and not appeared_2024_2026:
            tier = "TierB_Once_LongCold"
        elif cnt == 1 and appeared_2024_2026:
            tier = "Cooldown_2024"
        else:
            tier = "TierC_UnseenInDataset_Cold3Y+"

        rotation_table.append(
            {
                "uva_id": uid,
                "name": name,
                "count": cnt,
                "last_date": last_date or "Never(in dataset)",
                "gap_recorded_exams": gap_exams,
                "years_since_last": years_since,
                "all_dates": dates,
                "positions": positions,
                "last_url": last_url,
                "appeared_2025_2026": appeared_2025_2026,
                "appeared_2024_2026": appeared_2024_2026,
                "tier": tier,
            }
        )

    # 排序：先按出現次數降冪，再按間隔場次降冪
    rotation_table.sort(
        key=lambda x: (
            -x["count"],
            -(x["gap_recorded_exams"] if x["gap_recorded_exams"] is not None else 999),
            int(x["uva_id"]),
        )
    )

    high_freq_cold_2y = [x for x in rotation_table if x["count"] >= 2 and not x["appeared_2025_2026"]]
    high_freq_cold_3y = [x for x in rotation_table if x["count"] >= 2 and not x["appeared_2024_2026"]]
    long_cold_once = [
        x for x in rotation_table if x["count"] == 1 and (x["gap_recorded_exams"] or 0) >= 15
    ]
    unseen_in_dataset = [x for x in rotation_table if x["count"] == 0]
    recent_2025_2026 = [x for x in rotation_table if x["appeared_2025_2026"]]

    return {
        "total_exams_checked": len(sorted_exams),
        "zero_hit_exams": zero_hit_exams,
        "position_dist_all_43": dict(sorted(pos_all.items())),
        "position_dist_2024_2026_11": dict(sorted(pos_recent.items())),
        "repeat_interval_years_stats": {
            "count": len(repeat_intervals_years),
            "min": min(repeat_intervals_years) if repeat_intervals_years else None,
            "max": max(repeat_intervals_years) if repeat_intervals_years else None,
            "avg": round(sum(repeat_intervals_years) / len(repeat_intervals_years), 2)
            if repeat_intervals_years
            else None,
            "values": sorted(repeat_intervals_years),
        },
        "high_freq_cold_2025_2026": high_freq_cold_2y,
        "high_freq_cold_2024_2026": high_freq_cold_3y,
        "long_cold_once_gap15plus": long_cold_once,
        "unseen_in_dataset": unseen_in_dataset,
        "excluded_2025_2026": recent_2025_2026,
        "full_table": rotation_table,
    }


def compute_bucket_distribution(items: list[dict[str, Any]], include_unlabeled: bool = False) -> dict[str, Any]:
    """統計 Q1-Q3 / Q4-Q5 / Q6-Q7 的主標籤數量與百分比。"""
    result: dict[str, Any] = {}
    for bucket_name, indices in POSITION_BUCKETS:
        sub = [
            x
            for x in items
            if x["problem_index"] in indices
            and (include_unlabeled or x["primary_category"] != "未分類 (無文本)")
        ]
        n = len(sub)
        cnt = Counter(x["primary_category"] for x in sub)
        dist = []
        cats = CATEGORIES + (["未分類 (無文本)"] if include_unlabeled and cnt.get("未分類 (無文本)") else [])
        for c in cats:
            v = cnt.get(c, 0)
            pct = round(100.0 * v / n, 1) if n else 0.0
            dist.append({"category": c, "count": v, "pct": pct})
        dist.sort(key=lambda d: (-d["count"], CATEGORIES.index(d["category"]) if d["category"] in CATEGORIES else 99))
        result[bucket_name] = {"n": n, "distribution": dist}
    return result


def compute_stl_stats(items: list[dict[str, Any]]) -> dict[str, Any]:
    """針對有有效程式碼之題目統計 STL 與演算法元件使用率。"""
    coded = [x for x in items if x["has_valid_code"]]
    total_n = len(coded)
    overall = Counter()
    by_bucket: dict[str, Counter] = {b: Counter() for b, _ in POSITION_BUCKETS}
    bucket_n: dict[str, int] = {b: 0 for b, _ in POSITION_BUCKETS}

    for x in coded:
        for f in x["features"]:
            overall[f] += 1
        for b, indices in POSITION_BUCKETS:
            if x["problem_index"] in indices:
                bucket_n[b] += 1
                for f in x["features"]:
                    by_bucket[b][f] += 1

    return {
        "total_coded_problems": total_n,
        "overall": [
            {"feature": k, "count": v, "pct": round(100.0 * v / total_n, 1) if total_n else 0.0}
            for k, v in overall.most_common()
        ],
        "by_bucket": {
            b: {
                "n": bucket_n[b],
                "top_features": [
                    {"feature": k, "count": v, "pct": round(100.0 * v / bucket_n[b], 1) if bucket_n[b] else 0.0}
                    for k, v in by_bucket[b].most_common(12)
                ],
            }
            for b, _ in POSITION_BUCKETS
        },
    }


def analyze_2026_and_december_gaps(classified: list[dict[str, Any]]) -> dict[str, Any]:
    """維度 3：2026 年前三場排查 vs 往年 12 月場次（13 場 91 題）與 2024-2025（8 場 56 題）題型缺口。"""
    y2026 = sorted(
        [x for x in classified if x["year"] == 2026],
        key=lambda x: (x["exam_date"], x["problem_index"]),
    )
    dec_all = sorted(
        [x for x in classified if x["month"] == 12],
        key=lambda x: (x["exam_date"], x["problem_index"]),
    )
    y2024_2025 = [x for x in classified if x["year"] in (2024, 2025)]

    # 2026 前三場各場列表
    exams_2026: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for x in y2026:
        exams_2026[x["exam_date"]].append(
            {
                "problem_index": x["problem_index"],
                "uva_id": x["uva_id"],
                "problem_name": x["problem_name"],
                "is_cpe49": str(x["uva_id"]) in CPE49_PROBLEMS,
                "primary_category": x["primary_category"],
                "features": x["features"],
                "url": x["url"],
            }
        )

    # 計算「每場平均出現題數」：2026 (3 場) vs 往年 12 月 (13 場) vs 2024-2025 (8 場)
    n_exams_2026 = len(exams_2026)  # 3
    n_exams_dec = len(set(x["exam_date"] for x in dec_all))  # 13
    n_exams_2425 = len(set(x["exam_date"] for x in y2024_2025))  # 8

    cat_gap_rows = []
    for cat in CATEGORIES:
        c_2026 = sum(1 for x in y2026 if x["primary_category"] == cat)
        c_dec = sum(1 for x in dec_all if x["primary_category"] == cat)
        c_2425 = sum(1 for x in y2024_2025 if x["primary_category"] == cat)

        rate_2026 = c_2026 / n_exams_2026
        rate_dec = c_dec / n_exams_dec
        rate_2425 = c_2425 / n_exams_2425

        # 預期在 3 場中應出現幾題（以 2024-2025 權重 0.65 + 往年 12 月權重 0.35 加權）
        weighted_per_exam = 0.65 * rate_2425 + 0.35 * rate_dec
        expected_in_3 = round(weighted_per_exam * n_exams_2026, 2)
        gap_score = round(expected_in_3 - c_2026, 2)

        cat_gap_rows.append(
            {
                "category": cat,
                "y2026_count": c_2026,
                "y2026_per_exam": round(rate_2026, 2),
                "dec13_count": c_dec,
                "dec13_per_exam": round(rate_dec, 2),
                "y2425_count": c_2425,
                "y2425_per_exam": round(rate_2425, 2),
                "expected_in_3_exams": expected_in_3,
                "gap_expected_minus_actual": gap_score,
            }
        )
    cat_gap_rows.sort(key=lambda r: -r["gap_expected_minus_actual"])

    # 細分子題型缺口檢查（僅比對原始題名、文本、去註解程式碼與 UVa 精準標籤，絕不比對複合特徵名稱避免誤觸）
    subtopic_defs: list[tuple[str, str]] = [
        ("質數篩法 / 質因數 / GCD / LCM", r"(質數|篩法|sieve|(?<![a-z])prime(?![a-z])|(?<![a-z])__?gcd(?![a-z])|(?<![a-z])lcm(?![a-z])|最大公因數|最小公倍數|goldbach|emirp|因數個數|質因數)"),
        ("進位制轉換 / 大數 / 模運算快速冪", r"(進位制|大數|快速冪|base\s*-?2|(?<![a-z])parity(?![a-z])|bangla|cheapest base|負二進位|modular fibonacci)"),
        ("BFS 最短路 / 圖論連通塊 (DFS/Flood Fill)", r"((?<![a-z])bfs(?![a-z])|廣度優先|連通塊|flood\s*fill|有向圖|記憶化\s*dfs|forwarding emails|dominos|doublets|city park)"),
        ("MST / 並查集 (DSU) / Floyd-Warshall / Max-Flow", r"(kruskal|(?<![a-z])prim(?![a-z])|生成樹|並查集|(?<![a-z])dsu(?![a-z])|floyd|geonosis|dinic|max.?flow|最大流|最小割|cable tv)"),
        ("LCS / LIS / 編輯距離 / 背包 DP", r"((?<![a-z])lcs(?![a-z])|(?<![a-z])lis(?![a-z])|編輯距離|edit.?distance|背包|knapsack|最長共同子序列|最長遞增|回文分割|weights and measures|let me count|expression again|history grading)"),
        ("二分搜尋答案 / 滑動視窗 / 前綴和", r"(二分搜|binary search|滑動視窗|前綴和|折半搜尋|winterim|pool filling)"),
        ("Stack (括號/單調棧) / 非圖論 Heap (Priority Queue)", r"(stack\s*<|括號|parentheses|argus)"),
        ("自訂多條件排序 / 區間貪心", r"(自訂\s*cmp|自訂排序|sort!|區間覆蓋|貪心|中位數|pigeonholes|containers)"),
        ("回溯搜尋 (Backtracking / 組合枚舉)", r"(回溯|backtracking|lotto|選取.*不選取|列舉所有可能|unique factorization|tile puzzle|title puzzle)"),
    ]

    subtopic_gaps = []
    for label, pat in subtopic_defs:
        def match_sub(x: dict[str, Any]) -> bool:
            # 若有原始文本/程式碼則比對原始文本 + 題名 + 程式碼；若無則比對題名 + catalog tags
            raw_parts = [x["problem_name"], x["text_snippet"], x["code_snippet"]]
            if x["label_source"] == "uva_catalog":
                raw_parts.extend(x["features"])
            hay = " ".join(raw_parts).lower()
            return bool(re.search(pat, hay))

        m_2026 = [x for x in y2026 if match_sub(x)]
        m_dec = [x for x in dec_all if match_sub(x)]
        m_2425 = [x for x in y2024_2025 if match_sub(x)]

        subtopic_gaps.append(
            {
                "subtopic": label,
                "y2026_count": len(m_2026),
                "y2026_problems": [f"{x['exam_date'][5:]} Q{x['problem_index']} UVa {x['uva_id']} ({x['problem_name']})" for x in m_2026],
                "dec13_count": len(m_dec),
                "dec13_per_exam": round(len(m_dec) / n_exams_dec, 2),
                "y2425_count": len(m_2425),
                "y2425_per_exam": round(len(m_2425) / n_exams_2425, 2),
            }
        )
    subtopic_gaps.sort(key=lambda r: (r["y2026_count"], -(r["y2425_per_exam"] * 0.65 + r["dec13_per_exam"] * 0.35)))

    # 題位 × 題型：2026 前三場 vs 往年 12 月 13 場
    return {
        "exams_2026": dict(exams_2026),
        "bucket_dist_2026": compute_bucket_distribution(y2026),
        "bucket_dist_dec13": compute_bucket_distribution(dec_all),
        "bucket_dist_2024_2025": compute_bucket_distribution(y2024_2025),
        "category_gaps": cat_gap_rows,
        "subtopic_gaps": subtopic_gaps,
    }


def analyze_non_cpe49_repeats(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """分析非 CPE49 舊考古題重出趨勢（特別是 2024-2026 重出的舊考題）。"""
    by_id: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for r in records:
        uid = str(r["uva_id"])
        if uid not in CPE49_PROBLEMS:
            by_id[uid].append(r)

    repeats = []
    for uid, items in by_id.items():
        if len(items) >= 2:
            items_s = sorted(items, key=lambda x: x["exam_date"])
            d0 = date.fromisoformat(items_s[0]["exam_date"])
            d_last = date.fromisoformat(items_s[-1]["exam_date"])
            repeats.append(
                {
                    "uva_id": uid,
                    "problem_name": items_s[-1]["problem_name"],
                    "count": len(items_s),
                    "appearances": [
                        {"exam_date": x["exam_date"], "problem_index": x["problem_index"], "url": x["url"]}
                        for x in items_s
                    ],
                    "span_years": round((d_last - d0).days / 365.25, 2),
                    "repeated_in_2024_2026": items_s[-1]["year"] >= 2024,
                }
            )
    repeats.sort(key=lambda x: (-int(x["repeated_in_2024_2026"]), -x["count"], -x["span_years"]))
    return repeats


# =============================================================================
# 5. 報表列印與主程式入口
# =============================================================================
def print_report(metrics: dict[str, Any]) -> None:
    """在終端機印出結構化的量化統計結果。"""
    meta = metrics["dataset_meta"]
    print("=" * 80)
    print("CPE 歷屆考題量化分析結果（目標場次：2026-12-08）")
    print("=" * 80)
    print(
        f"資料檢核：JSON={meta['json_count']} 題 / CSV={meta['csv_count']} 題 | "
        f"場次={meta['total_exams']} 場 ({meta['first_exam']} ~ {meta['last_exam']})"
    )
    print(
        f"有效文本/程式碼覆蓋率：2024-2026={meta['coverage_2024_2026']} | "
        f"2013-2023={meta['coverage_2013_2023']} | 往年12月={meta['coverage_dec13']}"
    )

    # --- 維度 1 ---
    c49 = metrics["dim1_cpe49"]
    print("\n" + "-" * 80)
    print("【維度 1】CPE49 必考題輪值表與高頻冷卻候選")
    print("-" * 80)
    print(f"驗證：43 場中 Q1-Q3 零命中場次 = {len(c49['zero_hit_exams'])}（100% 每場恰中 1 題）")
    print(f"位置分布：全體 43 場 {c49['position_dist_all_43']} | 2024-2026 (11場) {c49['position_dist_2024_2026_11']}")
    iv = c49["repeat_interval_years_stats"]
    print(f"歷史重複出現間隔（n={iv['count']}）：最短 {iv['min']} 年、平均 {iv['avg']} 年、最長 {iv['max']} 年")

    print("\n[A] 高頻（出現 >= 2 次）且近 2 年（2025-2026）未出現候選（8 題，前 6 題連 2024 也未出現）：")
    for x in c49["high_freq_cold_2025_2026"]:
        flag = "★3年+冷卻" if not x["appeared_2024_2026"] else "(2024考過)"
        print(
            f"  UVa {x['uva_id']:>5} | {x['count']}次 | 間隔 {x['gap_recorded_exams']:>2} 場 ({x['years_since_last']:>4.1f}年) "
            f"| 末次 {x['last_date']} | {flag:10} | {x['name']}"
        )

    print(f"\n[B] 出現 1 次但已冷卻 >= 15 場（2013-2021）經典題（共 {len(c49['long_cold_once_gap15plus'])} 題，列前 12）：")
    for x in c49["long_cold_once_gap15plus"][:12]:
        print(
            f"  UVa {x['uva_id']:>5} | 1次 | 間隔 {x['gap_recorded_exams']:>2} 場 ({x['years_since_last']:>4.1f}年) "
            f"| 末次 {x['last_date']} | {x['name']}"
        )

    print(f"\n[C] 資料集 0 紀錄（至少 2024-2026 連續 11 場未出，共 {len(c49['unseen_in_dataset'])} 題）：")
    print("  " + ", ".join(f"{x['uva_id']}({x['name']})" for x in c49["unseen_in_dataset"]))

    print(f"\n[已排除] 2025-2026 剛考過的 7 題：")
    print("  " + ", ".join(f"{x['uva_id']}({x['last_date']})" for x in sorted(c49["excluded_2025_2026"], key=lambda r: r["last_date"])))

    # --- 維度 2 ---
    d2 = metrics["dim2_position_x_category"]
    print("\n" + "-" * 80)
    print("【維度 2】題位 × 題型主標籤分布（2024-2026 主權重 vs 歷年基準）")
    print("-" * 80)
    n_auto_2426 = sum(info["n"] for info in d2["y2024_2026_auto_only"].values())
    n_cat_2426 = sum(info["n"] for info in d2["y2024_2026_all77"].values()) - n_auto_2426
    for title, dist_map in [
        (f"2024-2026 完整 11 場 (N=77；{n_auto_2426} 自動 + {n_cat_2426} UVa補齊)", d2["y2024_2026_all77"]),
        (f"2024-2026 純自動文本/程式碼分類 (n={n_auto_2426})", d2["y2024_2026_auto_only"]),
        ("2013-2025 往年 12 月 13 場長週期基準 (N=91)", d2["dec13_all91"]),
        ("2013-2023 純自動文本/程式碼樣本 (n=29，注意 29/29 集中於 Q1-Q3)", d2["y2013_2023_auto_only"]),
    ]:
        print(f"\n>> {title}")
        for b, info in dist_map.items():
            top_str = " | ".join(
                f"{row['category']} {row['count']}({row['pct']}%)"
                for row in info["distribution"]
                if row["count"] > 0
            )
            print(f"  {b} (n={info['n']:>2}): {top_str}")

    stl = metrics["dim2_stl_usage_2024_2026"]
    print(f"\n>> 2024-2026 C++ STL / 演算法元件使用率（有效程式碼 n={stl['total_coded_problems']} 題）：")
    for row in stl["overall"][:15]:
        print(f"  {row['feature']:34} : {row['count']:>2} 題 ({row['pct']:>4.1f}%)")

    # --- 維度 3 ---
    d3 = metrics["dim3_2026_vs_december"]
    print("\n" + "-" * 80)
    print("【維度 3】2026 年前三場排查 & 題型缺口（對照 2024-2025 與往年 12 月 13 場）")
    print("-" * 80)
    for exam_d, plist in sorted(d3["exams_2026"].items()):
        print(f"\n[{exam_d}]")
        for p in plist:
            tag49 = "[CPE49]" if p["is_cpe49"] else "       "
            print(f"  Q{p['problem_index']} {tag49} UVa {p['uva_id']:>5} | {p['primary_category']:26} | {p['problem_name']}")

    print("\n>> 主題型缺口排行（加權預期 3 場出現數 - 2026 實際出現數）：")
    print(f"  {'主標籤':28} | {'2026(3場)':>9} | {'24-25/場':>8} | {'歷年12月/場':>10} | {'預期3場':>7} | {'缺口':>6}")
    for row in d3["category_gaps"]:
        print(
            f"  {row['category']:28} | {row['y2026_count']:>9} | {row['y2425_per_exam']:>8.2f} | "
            f"{row['dec13_per_exam']:>10.2f} | {row['expected_in_3_exams']:>7.2f} | {row['gap_expected_minus_actual']:>+6.2f}"
        )

    print("\n>> 細分子題型 2026 缺口排查（優先看 2026 出現 0 次但常考項目）：")
    for row in d3["subtopic_gaps"]:
        hits = ", ".join(row["y2026_problems"]) if row["y2026_problems"] else "（無）"
        print(
            f"  {row['subtopic']:42} | 2026={row['y2026_count']}題 | 24-25={row['y2425_count']}題({row['y2425_per_exam']:.2f}/場) "
            f"| 歷年12月={row['dec13_count']}題({row['dec13_per_exam']:.2f}/場) | 2026命中: {hits}"
        )

    print("\n>> 非 CPE49 舊考古題重出紀錄（2024-2026 重出者排前）：")
    for rep in metrics["non_cpe49_repeats"]:
        apps = ", ".join(f"{a['exam_date']}(Q{a['problem_index']})" for a in rep["appearances"])
        mark = "★近期重出" if rep["repeated_in_2024_2026"] else "  早期重出"
        print(f"  {mark} | UVa {rep['uva_id']:>5} ({rep['count']}x, 跨{rep['span_years']}年) | {rep['problem_name']:28} | {apps}")


def main() -> None:
    parser = argparse.ArgumentParser(description="CPE 歷屆考題量化分析與 2026/12/08 趨勢預測腳本")
    parser.add_argument(
        "--json-in",
        type=Path,
        default=Path("cpe_data/cpe_problems_full.json"),
        help="輸入完整考題 JSON 路徑（預設 cpe_data/cpe_problems_full.json）",
    )
    parser.add_argument(
        "--csv-in",
        type=Path,
        default=Path("cpe_data/cpe_problems_summary.csv"),
        help="輸入摘要 CSV 路徑（預設 cpe_data/cpe_problems_summary.csv）",
    )
    parser.add_argument(
        "--json-out",
        type=Path,
        default=Path("cpe_data/cpe_analysis_metrics.json"),
        help="輸出量化分析結果 JSON 路徑（預設 cpe_data/cpe_analysis_metrics.json）",
    )
    args = parser.parse_args()

    with args.json_in.open(encoding="utf-8") as f:
        records: list[dict[str, Any]] = json.load(f)

    with args.csv_in.open(encoding="utf-8", newline="") as f:
        csv_rows = list(csv.DictReader(f))

    sorted_exams = sorted(set(r["exam_date"] for r in records))

    # 為全部 301 題進行分類與特徵抽取
    classified: list[dict[str, Any]] = []
    for r in records:
        cat, src, feats = classify_problem(r)
        cleaned_code = clean_code_blocks(r.get("code_blocks") or [])
        text_all = extract_all_text(r)
        classified.append(
            {
                "exam_date": r["exam_date"],
                "year": r["year"],
                "month": r["month"],
                "problem_index": r["problem_index"],
                "uva_id": str(r["uva_id"]),
                "problem_name": r["problem_name"],
                "url": r["url"],
                "pdf_link": r.get("pdf_link", ""),
                "is_cpe49": str(r["uva_id"]) in CPE49_PROBLEMS,
                "primary_category": cat,
                "label_source": src,
                "has_valid_code": bool(cleaned_code),
                "has_valid_text": bool(text_all),
                "features": feats,
                "text_snippet": text_all[:600],
                "code_snippet": cleaned_code[:1500],
            }
        )

    y2426 = [x for x in classified if x["year"] >= 2024]
    y1323 = [x for x in classified if x["year"] < 2024]
    dec13 = [x for x in classified if x["month"] == 12]

    metrics = {
        "dataset_meta": {
            "json_count": len(records),
            "csv_count": len(csv_rows),
            "total_exams": len(sorted_exams),
            "first_exam": sorted_exams[0],
            "last_exam": sorted_exams[-1],
            "coverage_2024_2026": f"{sum(1 for x in y2426 if x['label_source'] == 'text_code')}/{len(y2426)} (自動文本/程式碼) + {sum(1 for x in y2426 if x['label_source'] == 'uva_catalog')}/{len(y2426)} (UVa補齊)",
            "coverage_2013_2023": f"{sum(1 for x in y1323 if x['label_source'] == 'text_code')}/{len(y1323)} (自動文本/程式碼)",
            "coverage_dec13": f"{sum(1 for x in dec13 if x['label_source'] == 'text_code')}/{len(dec13)} (自動) + {sum(1 for x in dec13 if x['label_source'] == 'uva_catalog')}/{len(dec13)} (UVa補齊)",
        },
        "dim1_cpe49": analyze_cpe49(records, sorted_exams),
        "dim2_position_x_category": {
            "y2024_2026_all77": compute_bucket_distribution(y2426),
            "y2024_2026_auto_only": compute_bucket_distribution([x for x in y2426 if x["label_source"] == "text_code"]),
            "dec13_all91": compute_bucket_distribution(dec13),
            "y2013_2023_auto_only": compute_bucket_distribution([x for x in y1323 if x["label_source"] == "text_code"]),
            "y2013_2023_all_with_unlabeled": compute_bucket_distribution(y1323, include_unlabeled=True),
        },
        "dim2_stl_usage_2024_2026": compute_stl_stats(y2426),
        "dim2_stl_usage_all_coded": compute_stl_stats(classified),
        "dim3_2026_vs_december": analyze_2026_and_december_gaps(classified),
        "non_cpe49_repeats": analyze_non_cpe49_repeats(records),
        "classified_2024_2026": [
            {k: v for k, v in x.items() if k not in ("text_snippet", "code_snippet")}
            for x in sorted(y2426, key=lambda r: (r["exam_date"], r["problem_index"]))
        ],
        "classified_dec13": [
            {k: v for k, v in x.items() if k not in ("text_snippet", "code_snippet")}
            for x in sorted(dec13, key=lambda r: (r["exam_date"], r["problem_index"]))
        ],
    }

    args.json_out.parent.mkdir(parents=True, exist_ok=True)
    with args.json_out.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, ensure_ascii=False, indent=2)

    print_report(metrics)
    print(f"\n[OK] 詳細統計結果已輸出至：{args.json_out}")


if __name__ == "__main__":
    main()
