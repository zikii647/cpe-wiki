#!/usr/bin/env python3
"""
CPE 49 題 LLM Wiki 靜態網頁產生器（暖陽手帳 × Ahbi 輕遊戲化複習版）
讀取 CPE_Practice/ 下的 Markdown 筆記，產出零依賴、手機優先的單頁網頁：
    CPE_Practice/docs/index.html

每次 Ingest 新題目後，只要執行：
    python CPE_Practice/build_wiki.py
即可瞬間更新網頁至最新進度。
"""

from __future__ import annotations

import html
import json
import re
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
WIKI_DIR = BASE_DIR / "CPE_Wiki"
DOCS_DIR = BASE_DIR / "docs"
METRICS_PATH = BASE_DIR / "cpe_2026_1208_pack" / "cpe_analysis_metrics.json"

HEAT_GAP_NOTES: dict[str, str] = {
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

HEAT_GAP_PRIORITY_UVAS = {"10235", "11005", "11417", "10062", "10093", "10193", "10929"}


def load_heat_map() -> dict[str, dict]:
    """從 cpe_analysis_metrics.json 讀取 49 題 2026/12/08 輪值命中熱度資訊（64 場全歷史版）。"""
    if not METRICS_PATH.exists():
        return {}
    metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
    out: dict[str, dict] = {}
    for entry in metrics.get("dim1_cpe49", {}).get("full_table", []):
        uva = str(entry["uva_id"])
        raw_tier = entry["tier"]
        cnt = entry["count"]
        last_date = entry["last_date"]
        gap = entry.get("gap_recorded_exams")
        yrs = entry.get("years_since_last")
        positions = entry.get("positions") or []
        last_pos = f" Q{positions[-1]}" if positions else ""
        extra = HEAT_GAP_NOTES.get(uva, "")
        extra_suffix = f" · {extra}" if extra else ""
        gap_num = gap if isinstance(gap, int) else 0

        if raw_tier == "TierA_HighFreq_Cold3Y+":
            is_top = cnt >= 3
            out[uva] = {
                "heat_tier": "tier_a",
                "heat_sub": "tier_a_plus" if is_top else "tier_a",
                "heat_badge": "🔥 Tier A+" if is_top else "🔥 Tier A",
                "heat_label": "🔥 Tier A+ 超高頻冷卻" if is_top else "🔥 Tier A 高頻冷卻",
                "heat_detail": f"64 場出現 {cnt} 次 · 已冷卻 {gap} 場 ({yrs:.1f} 年) · 前次 {last_date}{last_pos}{extra_suffix}",
                "heat_rank": (50 if is_top else 120) - gap_num,
            }
        elif raw_tier == "TierB_Once_LongCold":
            base_rank = 250 if uva in HEAT_GAP_PRIORITY_UVAS else 350
            out[uva] = {
                "heat_tier": "tier_b",
                "heat_sub": "tier_b",
                "heat_badge": "⭐ Tier B",
                "heat_label": "⭐ Tier B 超久未出",
                "heat_detail": f"64 場出現 {cnt} 次 · 已冷卻 {gap} 場 ({yrs:.1f} 年) · 前次 {last_date}{last_pos}{extra_suffix}",
                "heat_rank": base_rank - gap_num,
            }
        elif raw_tier == "Excluded_2025_2026":
            out[uva] = {
                "heat_tier": "excluded",
                "heat_sub": "excluded_2526",
                "heat_badge": "❄️ 近兩年已考",
                "heat_label": "❄️ 近兩年已考排除",
                "heat_detail": f"{last_date}{last_pos} 剛考過 · 距今 {yrs:.1f} 年 < 新制最短重出 2.74 年，低優先",
                "heat_rank": 700 - gap_num,
            }
        elif raw_tier in ("TierA2_HighFreq_2024", "Cooldown_2024"):
            out[uva] = {
                "heat_tier": "excluded",
                "heat_sub": "cooldown_2024",
                "heat_badge": "❄️ 2024 已考",
                "heat_label": "❄️ 2024 已考排除（冷卻中）",
                "heat_detail": f"{last_date}{last_pos} 已考過 · 距今 {yrs:.1f} 年 < 新制最短重出 2.74 年，低優先",
                "heat_rank": 600 - gap_num,
            }
        else:
            out[uva] = {
                "heat_tier": "tier_c",
                "heat_sub": "tier_c",
                "heat_badge": "📋 Tier C",
                "heat_label": "📋 Tier C 全歷史未出",
                "heat_detail": f"64 場全歷史 (2010–2026) 從未考過{extra_suffix}",
                "heat_rank": 480,
            }
    return out


def parse_frontmatter(text: str) -> tuple[dict, str]:
    """解析簡單的 YAML frontmatter，無需第三方套件。"""
    text = text.replace("\r\n", "\n")
    if not text.startswith("---\n"):
        return {}, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}, text

    raw_fm = text[4:end]
    body = text[end + 5 :].lstrip("\n")
    meta: dict = {}
    current_list_key: str | None = None

    for line in raw_fm.splitlines():
        if not line.strip():
            continue
        if line.startswith("  - ") or line.startswith("- "):
            if current_list_key:
                meta.setdefault(current_list_key, []).append(line.split("- ", 1)[1].strip())
            continue
        current_list_key = None
        if ":" in line:
            k, v = line.split(":", 1)
            k = k.strip()
            v = v.strip()
            if not v:
                meta[k] = []
                current_list_key = k
            elif v.startswith("[") and v.endswith("]"):
                items = [x.strip().strip("'\"") for x in v[1:-1].split(",") if x.strip()]
                meta[k] = items
            else:
                meta[k] = v.strip("'\"")
    return meta, body


def _fmt_math_expr(expr: str) -> str:
    """將常見 LaTeX 數學符號轉成乾淨易讀的 Unicode + 上下標 HTML。"""
    expr = expr.strip()
    expr = re.sub(r"\\text\{([^}]*)\}", r"\1", expr)
    expr = re.sub(r"\\frac\{([^}]*)\}\{([^}]*)\}", r"\1/\2", expr)
    expr = re.sub(r"\\sqrt\{([^}]*)\}", r"√(\1)", expr)
    for k, v in (
        (r"\leftrightarrow", "↔"),
        (r"\rightarrow", "→"),
        (r"\leftarrow", "←"),
        (r"\Rightarrow", "⇒"),
        (r"\Leftarrow", "⇐"),
        (r"\times", "×"),
        (r"\div", "÷"),
        (r"\cdot", "·"),
        (r"\pm", "±"),
        (r"\leq", "≤"),
        (r"\le", "≤"),
        (r"\geq", "≥"),
        (r"\ge", "≥"),
        (r"\neq", "≠"),
        (r"\ne", "≠"),
        (r"\approx", "≈"),
        (r"\infty", "∞"),
        (r"\pi", "π"),
        (r"\to", "→"),
        (r"\bmod", " mod "),
        (r"\,", " "),
        (r"\;", " "),
        (r"\ ", " "),
    ):
        expr = expr.replace(k, v)
    expr = re.sub(r"\^\{([^}]+)\}", r"<sup>\1</sup>", expr)
    expr = re.sub(r"\^([0-9a-zA-Z]+)", r"<sup>\1</sup>", expr)
    expr = re.sub(r"_\{([^}]+)\}", r"<sub>\1</sub>", expr)
    expr = re.sub(r"_([0-9a-zA-Z]+)", r"<sub>\1</sub>", expr)
    return f'<span class="math">{expr}</span>'


def render_inline_math(s: str) -> str:
    """把筆記中常見的 $$...$$ 與 $...$ 數學式轉成漂亮易讀的 HTML。"""
    s = re.sub(r"\$\$([^$\n]+)\$\$", lambda m: _fmt_math_expr(m.group(1)), s)
    s = re.sub(r"\$([^$\n]+)\$", lambda m: _fmt_math_expr(m.group(1)), s)
    return s


CPP_KEYWORDS = {
    "int", "long", "double", "float", "char", "bool", "void", "auto", "const", "size_t",
    "string", "vector", "map", "set", "stack", "queue", "pair", "stringstream",
    "unordered_set", "unordered_map", "using", "namespace", "std",
    "if", "else", "for", "while", "do", "break", "continue", "return", "true", "false",
    "cin", "cout", "endl", "sort", "reverse", "abs", "llabs", "min", "max", "swap", "getline",
    "fixed", "setprecision", "setw", "isalpha", "isdigit", "islower", "isupper", "toupper", "tolower",
    "sqrt", "pow", "sin", "cos", "acos", "__gcd", "LLONG_MAX",
}

CPP_TOKEN_RE = re.compile(
    r"(?P<comment>//[^\n]*)"
    r"|(?P<preproc>#\s*\w+(?:\s*<[^>]+>)?)"
    r"|(?P<string>\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*')"
    r"|(?P<number>\b\d+(?:\.\d+)?\b)"
    r"|(?P<ident>\b[A-Za-z_]\w*\b)"
)


def highlight_cpp(code: str) -> str:
    """輕量級 C++ 語法高亮（已正確做 HTML escape）。"""
    out: list[str] = []
    pos = 0
    for m in CPP_TOKEN_RE.finditer(code):
        if m.start() > pos:
            out.append(html.escape(code[pos : m.start()]))
        kind = m.lastgroup
        val = html.escape(m.group())
        if kind == "comment":
            out.append(f'<span class="tok-cmt">{val}</span>')
        elif kind == "preproc":
            out.append(f'<span class="tok-pre">{val}</span>')
        elif kind == "string":
            out.append(f'<span class="tok-str">{val}</span>')
        elif kind == "number":
            out.append(f'<span class="tok-num">{val}</span>')
        elif kind == "ident" and m.group() in CPP_KEYWORDS:
            out.append(f'<span class="tok-kw">{val}</span>')
        else:
            out.append(val)
        pos = m.end()
    if pos < len(code):
        out.append(html.escape(code[pos:]))
    return "".join(out)


def render_inline(text: str) -> str:
    """處理行內 Markdown：程式碼、連結、粗體、斜體、數學式。"""
    code_spans: list[str] = []

    def save_code(m: re.Match) -> str:
        idx = len(code_spans)
        code_spans.append(f"<code>{html.escape(m.group(1))}</code>")
        return f"\x00CODE{idx}\x00"

    text = re.sub(r"`([^`]+)`", save_code, text)
    text = html.escape(text)
    text = render_inline_math(text)

    def link_repl(m: re.Match) -> str:
        label, target = m.group(1), m.group(2)
        if "concepts/" in target and target.endswith(".md"):
            slug = Path(target).stem
            return f'<a href="#concept/{slug}" class="wiki-link" onclick="openConcept(\'{slug}\');return false;">{label}</a>'
        if "problems/" in target and target.endswith(".md"):
            slug = Path(target).stem
            return f'<a href="#problem/{slug}" class="wiki-link" onclick="openProblem(\'{slug}\');return false;">{label}</a>'
        if target.endswith(".md"):
            return f'<span class="wiki-ref">{label}</span>'
        return f'<a href="{target}" target="_blank" rel="noopener">{label}</a>'

    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link_repl, text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)

    for idx, span in enumerate(code_spans):
        text = text.replace(f"\x00CODE{idx}\x00", span)
    return text


def md_to_html(md: str, *, hide_first_h1: bool = True, allow_code_mask: bool = False) -> str:
    """將結構化筆記 Markdown 轉為乾淨的語意化 HTML。"""
    lines = md.replace("\r\n", "\n").split("\n")
    out: list[str] = []
    i = 0
    skipped_h1 = False
    code_block_idx = 0

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        if re.fullmatch(r"-{3,}|\*{3,}", stripped):
            out.append("<hr>")
            i += 1
            continue

        if stripped.startswith("```"):
            lang = stripped[3:].strip().lower()
            i += 1
            buf: list[str] = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1
            raw_code = "\n".join(buf)
            rendered = highlight_cpp(raw_code) if lang in ("cpp", "c++", "c") else html.escape(raw_code)
            code_id = f"cb-{code_block_idx}"
            code_block_idx += 1
            mask_btn = (
                f'<button class="code-btn mask-btn" onclick="toggleMask(this)">遮住程式碼</button>'
                if allow_code_mask and lang in ("cpp", "c++", "c")
                else ""
            )
            out.append(
                f'<div class="code-wrap">'
                f'<div class="code-head">'
                f'<span class="code-lang">{html.escape(lang.upper() or "CODE")}</span>'
                f'<div class="code-actions">{mask_btn}'
                f'<button class="code-btn copy-btn" onclick="copyCode(this)">複製</button></div>'
                f"</div>"
                f'<pre class="code-pre" id="{code_id}"><code>{rendered}</code></pre>'
                f'<textarea class="code-raw" aria-hidden="true">{html.escape(raw_code)}</textarea>'
                f"</div>"
            )
            continue

        hm = re.match(r"^(#{1,4})\s+(.*)$", stripped)
        if hm:
            lvl = len(hm.group(1))
            if lvl == 1 and hide_first_h1 and not skipped_h1:
                skipped_h1 = True
                i += 1
                continue
            out.append(f"<h{lvl}>{render_inline(hm.group(2))}</h{lvl}>")
            i += 1
            continue

        if stripped.startswith(">"):
            q_lines: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                q_lines.append(lines[i].strip().lstrip(">").strip())
                i += 1
            alert_cls = ""
            if q_lines and re.fullmatch(r"\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]", q_lines[0]):
                alert_kind = q_lines[0][2:-1].lower()
                alert_cls = f' class="alert-{alert_kind}"'
                q_lines = q_lines[1:]
            if q_lines:
                out.append(f"<blockquote{alert_cls}>" + "<br>".join(render_inline(x) for x in q_lines) + "</blockquote>")
            continue

        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\|?[\s:\-|]+\|?$", lines[i + 1].strip()):
            header_cells = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
            rows: list[list[str]] = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            ths = "".join(f"<th>{render_inline(c)}</th>" for c in header_cells)
            trs = "".join(
                "<tr>" + "".join(f"<td>{render_inline(c)}</td>" for c in r) + "</tr>"
                for r in rows
            )
            out.append(f'<div class="table-wrap"><table><thead><tr>{ths}</tr></thead><tbody>{trs}</tbody></table></div>')
            continue

        if re.match(r"^[-*]\s+", stripped):
            items: list[str] = []
            while i < len(lines):
                s = lines[i].strip()
                if re.match(r"^[-*]\s+", s):
                    indent = len(lines[i]) - len(lines[i].lstrip())
                    cls = ' class="sub-li"' if indent >= 2 else ""
                    items.append(f"<li{cls}>{render_inline(re.sub(r'^[-*]\s+', '', s))}</li>")
                    i += 1
                elif s.startswith("```"):
                    break
                else:
                    break
            out.append("<ul>" + "".join(items) + "</ul>")
            continue

        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < len(lines):
                s = lines[i].strip()
                if re.match(r"^\d+\.\s+", s):
                    items.append(f"<li>{render_inline(re.sub(r'^\d+\.\s+', '', s))}</li>")
                    i += 1
                elif re.match(r"^[-*]\s+", s) and (len(lines[i]) - len(lines[i].lstrip())) >= 2:
                    items.append(f'<li class="sub-li">{render_inline(re.sub(r"^[-*]\s+", "", s))}</li>')
                    i += 1
                else:
                    break
            out.append("<ol>" + "".join(items) + "</ol>")
            continue

        p_lines: list[str] = []
        while (
            i < len(lines)
            and lines[i].strip()
            and not lines[i].strip().startswith(("#", ">", "```", "- ", "* "))
            and not re.match(r"^\d+\.\s+", lines[i].strip())
            and not re.fullmatch(r"-{3,}|\*{3,}", lines[i].strip())
        ):
            p_lines.append(lines[i].strip())
            i += 1
        out.append("<p>" + "<br>".join(render_inline(x) for x in p_lines) + "</p>")

    return "\n".join(out)


def parse_progress_table(path: Path) -> list[dict]:
    """從 00_進度追蹤.md 解析 49 題截圖順序總表。"""
    rows: list[dict] = []
    if not path.exists():
        return rows
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s.startswith("|"):
            continue
        cells = [c.strip() for c in s.strip("|").split("|")]
        if len(cells) == 6 and cells[0].isdigit():
            status_text = cells[5]
            if "已AC" in status_text:
                state = "ac"
            elif "進行中" in status_text:
                state = "wip"
            elif "跳過" in status_text:
                state = "skip"
            else:
                state = "todo"
            rows.append(
                {
                    "order": int(cells[0]),
                    "ykl": cells[1],
                    "uva": cells[2],
                    "title": cells[3],
                    "note": cells[4],
                    "status_text": status_text,
                    "state": state,
                }
            )
    return rows


def extract_pitfalls(index_path: Path) -> list[dict]:
    """從 CPE_Wiki/index.md 抽取個人踩坑雷區總整理表格。"""
    pitfalls: list[dict] = []
    if not index_path.exists():
        return pitfalls
    lines = index_path.read_text(encoding="utf-8").splitlines()
    in_sec = False
    for line in lines:
        s = line.strip()
        if s.startswith("## ") and "踩坑" in s:
            in_sec = True
            continue
        if in_sec and s.startswith("## "):
            break
        if in_sec and s.startswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if len(cells) == 4 and re.match(r"^\d{4}-\d{2}-\d{2}$", cells[0]):
                pitfalls.append(
                    {
                        "date": cells[0],
                        "problem": cells[1],
                        "mistake": render_inline(cells[2]),
                        "tip": render_inline(cells[3]),
                    }
                )
    return pitfalls


def parse_syntax_glossary(path: Path) -> list[dict]:
    """將 syntax-glossary.md 解析成可搜尋的分類白話語法卡片。"""
    groups: list[dict] = []
    if not path.exists():
        return groups
    cur_group: dict | None = None
    cur_item: dict | None = None
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if s.startswith("## "):
            if cur_item and cur_group:
                cur_group["items"].append(cur_item)
                cur_item = None
            cur_group = {"group": render_inline(s[3:].strip()), "items": []}
            groups.append(cur_group)
        elif s.startswith("### ") and cur_group is not None:
            if cur_item:
                cur_group["items"].append(cur_item)
            raw_title = s[4:].strip()
            cur_item = {"title_raw": raw_title, "title": render_inline(raw_title), "bullets": []}
        elif cur_item is not None and re.match(r"^[-*]\s+", s):
            cur_item["bullets"].append(render_inline(re.sub(r"^[-*]\s+", "", s)))
    if cur_item and cur_group:
        cur_group["items"].append(cur_item)
    return groups


def parse_log_timeline(log_path: Path) -> list[dict]:
    """將 log.md 解析為精確到時分的時間軸卡片陣列。"""
    entries: list[dict] = []
    if not log_path.exists():
        return entries
    current: dict | None = None
    for line in log_path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        m = re.match(r"^##\s+\[([^\]]+)\]\s*(.+)$", s)
        if m:
            if current:
                entries.append(current)
            current = {"time": m.group(1).strip(), "title": render_inline(m.group(2).strip()), "items": []}
            continue
        if current and re.match(r"^[-*]\s+", s):
            current["items"].append(render_inline(re.sub(r"^[-*]\s+", "", s)))
    if current:
        entries.append(current)
    return entries


def extract_summary(body: str) -> str:
    """抓取「題目一句話」作為卡片摘要。"""
    m = re.search(r"##\s*一、題目一句話\s*\n+(.+)", body)
    if m:
        return render_inline(m.group(1).strip())
    return ""


def extract_flashcard_back(body: str) -> str:
    """抽取「二、解題精髓」＋「三、極簡 AC 程式碼」給閃卡背面使用。"""
    parts: list[str] = []
    m_ess = re.search(r"##\s*二、[^\n]*\n(.*?)(?=\n---|\n##\s*三、)", body, re.S)
    if m_ess:
        parts.append("<h3>解題重點</h3>" + md_to_html(m_ess.group(1).strip(), hide_first_h1=False))
    m_code = re.search(r"```(?:cpp|c\+\+)\n(.*?)```", body, re.S)
    if m_code:
        raw_code = m_code.group(1).strip("\n")
        rendered = highlight_cpp(raw_code)
        parts.append(
            f'<div class="code-wrap">'
            f'<div class="code-head"><span class="code-lang">極簡 AC 程式碼</span>'
            f'<div class="code-actions"><button class="code-btn copy-btn" onclick="copyCode(this)">複製</button></div></div>'
            f'<pre class="code-pre"><code>{rendered}</code></pre>'
            f'<textarea class="code-raw" aria-hidden="true">{html.escape(raw_code)}</textarea>'
            f"</div>"
        )
    return "\n".join(parts)


def collect_data() -> dict:
    problems: list[dict] = []
    prob_by_ykl: dict[str, str] = {}
    prob_dir = WIKI_DIR / "problems"
    if prob_dir.exists():
        for p in sorted(prob_dir.glob("*.md")):
            meta, body = parse_frontmatter(p.read_text(encoding="utf-8"))
            slug = p.stem
            order = int(meta.get("order", 999))
            ykl = str(meta.get("ykl", ""))
            prob_by_ykl[ykl] = slug
            problems.append(
                {
                    "slug": slug,
                    "order": order,
                    "ykl": ykl,
                    "uva": str(meta.get("uva", "")),
                    "title": str(meta.get("title", slug)),
                    "difficulty": int(meta.get("difficulty", 1)),
                    "status": str(meta.get("status", "AC")),
                    "date": str(meta.get("date", "")),
                    "tags": meta.get("tags", []),
                    "concepts": meta.get("concepts", []),
                    "summary": extract_summary(body),
                    "flash_back": extract_flashcard_back(body),
                    "html": md_to_html(body, hide_first_h1=True, allow_code_mask=True),
                }
            )
    problems.sort(key=lambda x: x["order"])

    concepts: list[dict] = []
    concept_dir = WIKI_DIR / "concepts"
    if concept_dir.exists():
        for c in sorted(concept_dir.glob("*.md")):
            meta, body = parse_frontmatter(c.read_text(encoding="utf-8"))
            concepts.append(
                {
                    "slug": c.stem,
                    "title": str(meta.get("title", c.stem)),
                    "tags": meta.get("tags", []),
                    "related_problems": meta.get("related_problems", []),
                    "html": md_to_html(body, hide_first_h1=True, allow_code_mask=False),
                }
            )

    heat_map = load_heat_map()
    default_heat = {
        "heat_tier": "tier_c",
        "heat_sub": "tier_c",
        "heat_badge": "📋 Tier C",
        "heat_label": "📋 Tier C 近 3 年未出",
        "heat_detail": "",
        "heat_rank": 450,
    }

    roadmap = parse_progress_table(BASE_DIR / "00_進度追蹤.md")
    state_by_ykl: dict[str, tuple[str, str, bool]] = {}
    for row in roadmap:
        row["slug"] = prob_by_ykl.get(row["ykl"], "")
        is_skip = ("戰略" in row["note"]) or ("跳過" in row["note"])
        row["is_skip"] = is_skip
        row.update(heat_map.get(str(row["uva"]), default_heat))
        state_by_ykl[row["ykl"]] = (row["state"], row["status_text"], is_skip)

    for p in problems:
        st, _, is_skip = state_by_ykl.get(p["ykl"], ("todo", "⬜ 待練", False))
        p["state"] = st
        p["is_core"] = (p["difficulty"] == 1) and (not is_skip)
        p["status_text"] = "已 AC" if st == "ac" else ("練習中" if st == "wip" else "待練")
        p.update(heat_map.get(str(p["uva"]), default_heat))

    cheat_path = BASE_DIR / "00_極簡起手式與速查表.md"
    cheat_html = md_to_html(cheat_path.read_text(encoding="utf-8"), hide_first_h1=True) if cheat_path.exists() else ""

    exam_path = WIKI_DIR / "exam-guide.md"
    exam_html = md_to_html(exam_path.read_text(encoding="utf-8"), hide_first_h1=True) if exam_path.exists() else ""

    star1_path = WIKI_DIR / "star1-extra.md"
    star1_html = md_to_html(star1_path.read_text(encoding="utf-8"), hide_first_h1=True) if star1_path.exists() else ""

    syntax_groups = parse_syntax_glossary(WIKI_DIR / "syntax-glossary.md")

    log_path = WIKI_DIR / "log.md"
    log_html = md_to_html(log_path.read_text(encoding="utf-8"), hide_first_h1=True) if log_path.exists() else ""
    log_timeline = parse_log_timeline(log_path)

    pitfalls = extract_pitfalls(WIKI_DIR / "index.md")
    ac_count = sum(1 for r in roadmap if r["state"] == "ac")
    total_count = len(roadmap) or 49

    return {
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "exam_date": "2026-12-08",
        "ac_count": ac_count,
        "total_count": total_count,
        "problems": problems,
        "concepts": concepts,
        "roadmap": roadmap,
        "cheat_html": cheat_html,
        "exam_html": exam_html,
        "star1_html": star1_html,
        "syntax_groups": syntax_groups,
        "log_html": log_html,
        "log_timeline": log_timeline,
        "pitfalls": pitfalls,
    }


TEMPLATE_PATH = BASE_DIR / "wiki_template.html"


def build() -> Path:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    data = collect_data()
    safe_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    template_html = TEMPLATE_PATH.read_text(encoding="utf-8")
    output_html = template_html.replace("__WIKI_JSON__", safe_json)
    out_file = DOCS_DIR / "index.html"
    out_file.write_text(output_html, encoding="utf-8")
    print(f"Built {out_file} ({len(output_html):,} bytes)")
    print(f"  Problems: {len(data['problems'])}, Concepts: {len(data['concepts'])}, Roadmap: {len(data['roadmap'])}, AC: {data['ac_count']}/{data['total_count']}")
    return out_file


if __name__ == "__main__":
    build()
