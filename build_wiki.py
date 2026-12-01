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


def render_inline_math(s: str) -> str:
    """把筆記中常見的簡單 $...$ 數學式轉成漂亮易讀的 HTML。"""
    def repl(m: re.Match) -> str:
        expr = m.group(1)
        expr = expr.replace(r"\times", "×").replace(r"\le", "≤").replace(r"\ge", "≥")
        expr = expr.replace(r"\neq", "≠").replace(r"\approx", "≈")
        expr = re.sub(r"\^\{([^}]+)\}", r"<sup>\1</sup>", expr)
        expr = re.sub(r"\^([0-9a-zA-Z]+)", r"<sup>\1</sup>", expr)
        return f'<span class="math">{expr}</span>'

    return re.sub(r"\$([^$\n]+)\$", repl, s)


CPP_KEYWORDS = {
    "int", "long", "double", "float", "char", "bool", "void", "auto", "const", "size_t",
    "string", "vector", "map", "set", "pair", "stringstream", "using", "namespace", "std",
    "if", "else", "for", "while", "do", "break", "continue", "return", "true", "false",
    "cin", "cout", "endl", "sort", "reverse", "abs", "llabs", "min", "max", "swap", "getline",
    "fixed", "setprecision", "setw", "isalpha", "islower", "isupper", "toupper", "tolower",
    "sqrt", "pow", "sin", "cos", "acos", "__gcd",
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
            return f'<a href="#concept/{slug}" class="wiki-link" onclick="openConcept(\'{slug}\');return false;">🧱 {label}</a>'
        if "problems/" in target and target.endswith(".md"):
            slug = Path(target).stem
            return f'<a href="#problem/{slug}" class="wiki-link" onclick="openProblem(\'{slug}\');return false;">📘 {label}</a>'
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
                f'<button class="code-btn mask-btn" onclick="toggleMask(this)">🙈 遮住程式碼</button>'
                if allow_code_mask and lang in ("cpp", "c++", "c")
                else ""
            )
            out.append(
                f'<div class="code-wrap">'
                f'<div class="code-head">'
                f'<span class="code-lang">{html.escape(lang.upper() or "CODE")}</span>'
                f'<div class="code-actions">{mask_btn}'
                f'<button class="code-btn copy-btn" onclick="copyCode(this)">📋 複製</button></div>'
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
            out.append("<blockquote>" + "<br>".join(render_inline(x) for x in q_lines) + "</blockquote>")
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
        parts.append("<h3>⚡ 10 秒速記精髓</h3>" + md_to_html(m_ess.group(1).strip(), hide_first_h1=False))
    m_code = re.search(r"```(?:cpp|c\+\+)\n(.*?)```", body, re.S)
    if m_code:
        raw_code = m_code.group(1).strip("\n")
        rendered = highlight_cpp(raw_code)
        parts.append(
            f'<div class="code-wrap">'
            f'<div class="code-head"><span class="code-lang">極簡 AC 程式碼</span>'
            f'<div class="code-actions"><button class="code-btn copy-btn" onclick="copyCode(this)">📋 複製</button></div></div>'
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

    roadmap = parse_progress_table(BASE_DIR / "00_進度追蹤.md")
    state_by_ykl: dict[str, tuple[str, str, bool]] = {}
    for row in roadmap:
        row["slug"] = prob_by_ykl.get(row["ykl"], "")
        is_skip = ("戰略" in row["note"]) or ("跳過" in row["note"])
        row["is_skip"] = is_skip
        state_by_ykl[row["ykl"]] = (row["state"], row["status_text"], is_skip)

    for p in problems:
        st, _, is_skip = state_by_ykl.get(p["ykl"], ("todo", "⬜ 待練", False))
        p["state"] = st
        p["is_core"] = (p["difficulty"] == 1) and (not is_skip)
        p["status_text"] = "✅ AC" if st == "ac" else ("🔄 進行中" if st == "wip" else "📖 待練預習")

    cheat_path = BASE_DIR / "00_極簡起手式與速查表.md"
    cheat_html = md_to_html(cheat_path.read_text(encoding="utf-8"), hide_first_h1=True) if cheat_path.exists() else ""

    exam_path = WIKI_DIR / "exam-guide.md"
    exam_html = md_to_html(exam_path.read_text(encoding="utf-8"), hide_first_h1=True) if exam_path.exists() else ""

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
        "syntax_groups": syntax_groups,
        "log_html": log_html,
        "log_timeline": log_timeline,
        "pitfalls": pitfalls,
    }


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-Hant" data-theme="cream">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#faf6ef">
<link rel="icon" type="image/jpeg" href="ahbi.jpg">
<link rel="apple-touch-icon" href="ahbi.jpg">
<title>CPE 49 題隨身手帳｜Ahbi 陪讀 Wiki</title>
<style>
  /* ===== 三款療癒質感主題 ===== */
  :root, [data-theme="cream"] {
    --bg: #faf6ef;
    --bg-dot: rgba(180, 157, 127, 0.16);
    --surface: #ffffff;
    --surface-2: #f4ede2;
    --text: #2d2620;
    --muted: #7c6f64;
    --border: #e8dfd1;
    --accent: #4f6ef7;
    --accent-dark: #3851c9;
    --accent-soft: #e8edff;
    --warm: #f59e0b;
    --warm-dark: #c97a06;
    --warm-soft: #fef3c7;
    --green: #16a34a;
    --green-dark: #15803d;
    --green-soft: #dcfce7;
    --red: #e11d48;
    --red-soft: #ffe4e6;
    --hero-bg: linear-gradient(135deg, #fff8ec 0%, #eef2ff 55%, #ecfdf5 100%);
    --hero-border: #e4d8c5;
    --code-bg: #1e2433;
    --code-text: #eef2ff;
    --shadow: 0 4px 14px rgba(105, 84, 58, 0.07);
    --radius: 18px;
  }
  [data-theme="midnight"] {
    --bg: #0e1320;
    --bg-dot: rgba(148, 163, 184, 0.08);
    --surface: #161e30;
    --surface-2: #1f2a42;
    --text: #f3f4f8;
    --muted: #9aa7bd;
    --border: #26324b;
    --accent: #7aa2ff;
    --accent-dark: #4f73d9;
    --accent-soft: rgba(122, 162, 255, 0.16);
    --warm: #fbbf24;
    --warm-dark: #d97706;
    --warm-soft: rgba(251, 191, 36, 0.15);
    --green: #4ade80;
    --green-dark: #22c55e;
    --green-soft: rgba(74, 222, 128, 0.15);
    --red: #fb7185;
    --red-soft: rgba(251, 113, 133, 0.15);
    --hero-bg: linear-gradient(135deg, #1b2540 0%, #231f3d 60%, #152b34 100%);
    --hero-border: #314063;
    --code-bg: #090d16;
    --code-text: #e2e8f0;
    --shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
    --radius: 18px;
  }
  [data-theme="berry"] {
    --bg: #fff5f8;
    --bg-dot: rgba(236, 72, 153, 0.11);
    --surface: #ffffff;
    --surface-2: #fce9f0;
    --text: #35232b;
    --muted: #8a6a78;
    --border: #f3d6e2;
    --accent: #ec4899;
    --accent-dark: #be185d;
    --accent-soft: #fce7f3;
    --warm: #f59e0b;
    --warm-dark: #d97706;
    --warm-soft: #fef3c7;
    --green: #10b981;
    --green-dark: #059669;
    --green-soft: #d1fae5;
    --red: #e11d48;
    --red-soft: #ffe4e6;
    --hero-bg: linear-gradient(135deg, #fff0f6 0%, #f5f3ff 55%, #fffbeb 100%);
    --hero-border: #f2cde0;
    --code-bg: #231b2e;
    --code-text: #f5efff;
    --shadow: 0 4px 16px rgba(219, 39, 119, 0.08);
    --radius: 18px;
  }

  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  body {
    margin: 0;
    font-family: "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
    background-color: var(--bg);
    background-image: radial-gradient(var(--bg-dot) 1.25px, transparent 1.25px);
    background-size: 20px 20px;
    color: var(--text);
    line-height: 1.65;
    padding-bottom: 92px;
    transition: background-color .25s ease, color .25s ease;
  }
  a { color: var(--accent); text-decoration: none; }

  /* ===== 頂部手帳導覽列 ===== */
  .topbar {
    position: sticky; top: 0; z-index: 30;
    background: color-mix(in srgb, var(--surface) 88%, transparent);
    border-bottom: 1px solid var(--border);
    padding: 11px 15px 10px;
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
  }
  .top-row {
    max-width: 820px; margin: 0 auto;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
  }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; cursor: pointer; }
  .brand-logo {
    width: 42px; height: 42px; border-radius: 14px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 3px 10px rgba(79, 110, 247, 0.2);
    transition: transform .2s cubic-bezier(.34,1.56,.64,1);
  }
  .brand:hover .brand-logo { transform: rotate(-6deg) scale(1.07); }
  .brand-title { font-size: 16px; font-weight: 900; letter-spacing: -.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .brand-sub { font-size: 11.5px; color: var(--muted); font-weight: 600; }
  .theme-pill {
    border: 1.5px solid var(--border); background: var(--surface-2); color: var(--text);
    border-radius: 99px; padding: 6px 12px; font-size: 12.5px; font-weight: 800;
    cursor: pointer; flex-shrink: 0; display: flex; align-items: center; gap: 5px;
    transition: transform .12s ease;
  }
  .theme-pill:active { transform: scale(0.94); }

  .stats-bar {
    max-width: 820px; margin: 9px auto 0;
    display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center;
  }
  .prog-wrap { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .prog-track {
    flex: 1; min-width: 60px; height: 11px; background: var(--surface-2);
    border-radius: 99px; overflow: hidden; border: 1px solid var(--border);
  }
  .prog-fill {
    height: 100%; background: linear-gradient(90deg, #34d399, #4f6ef7, #f59e0b);
    border-radius: 99px; transition: width .45s cubic-bezier(.22,1,.36,1);
  }
  .prog-pct {
    font-size: 12.5px; font-weight: 900; color: var(--accent);
    white-space: nowrap; min-width: 36px; text-align: right;
  }
  .stat-pills { display: flex; gap: 6px; font-size: 11.5px; font-weight: 800; flex-wrap: wrap; }
  .pill { padding: 3px 9px; border-radius: 99px; background: var(--surface-2); color: var(--text); white-space: nowrap; }
  .pill-ac { background: var(--green-soft); color: var(--green); }
  .pill-exam { background: var(--warm-soft); color: var(--warm-dark); }
  [data-theme="midnight"] .pill-exam { color: var(--warm); }

  .container { max-width: 820px; margin: 0 auto; padding: 14px 14px 20px; }

  /* ===== Ahbi 陪讀 Hero 儀表卡 ===== */
  .hero-card {
    background: var(--hero-bg);
    border: 1.5px solid var(--hero-border);
    border-radius: 22px; padding: 16px 16px 15px;
    box-shadow: var(--shadow); margin-bottom: 14px;
    position: relative; overflow: hidden;
  }
  .hero-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .hero-ahbi { display: flex; align-items: center; gap: 11px; min-width: 0; }
  .hero-avatar {
    width: 54px; height: 54px; border-radius: 18px; background: var(--surface);
    border: 2px solid var(--border); display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.06);
  }
  .hero-lv {
    display: inline-block; font-size: 11px; font-weight: 900;
    background: var(--accent-soft); color: var(--accent);
    padding: 2px 8px; border-radius: 99px; margin-bottom: 3px;
  }
  .hero-greet { font-size: 14.5px; font-weight: 800; line-height: 1.35; }
  .hero-metrics {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    margin-top: 12px; padding: 9px 12px; border-radius: 14px;
    background: color-mix(in srgb, var(--surface) 78%, transparent);
    border: 1px solid var(--border); font-size: 12.5px; font-weight: 800;
  }
  .paws { display: inline-flex; gap: 4px; align-items: center; }
  .paw { font-size: 15px; opacity: 0.25; filter: grayscale(1); transition: all .25s ease; }
  .paw.lit { opacity: 1; filter: none; transform: scale(1.12); }

  /* Duolingo 風格立體按壓按鈕 */
  .hero-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
  .btn-3d {
    border: none; border-radius: 14px; padding: 11px 12px;
    font-size: 13.5px; font-weight: 900; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 6px;
    transition: transform .08s ease, box-shadow .08s ease;
    text-align: center;
  }
  .btn-3d-primary {
    background: var(--accent); color: #fff;
    box-shadow: 0 4px 0 var(--accent-dark);
  }
  .btn-3d-warm {
    background: var(--warm); color: #fff;
    box-shadow: 0 4px 0 var(--warm-dark);
  }
  .btn-3d-green {
    background: var(--green); color: #fff;
    box-shadow: 0 4px 0 var(--green-dark);
  }
  .btn-3d-ghost {
    background: var(--surface); color: var(--text);
    border: 1.5px solid var(--border);
    box-shadow: 0 4px 0 var(--border);
  }
  .btn-3d:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--border); }

  /* ===== 搜尋與篩選 ===== */
  .search-box {
    width: 100%; padding: 12px 15px; font-size: 14.5px; font-weight: 600;
    border: 1.5px solid var(--border); border-radius: 15px;
    background: var(--surface); color: var(--text); outline: none;
    margin-bottom: 10px; box-shadow: var(--shadow);
  }
  .search-box:focus { border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
  .filter-row { display: flex; gap: 7px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 10px; scrollbar-width: none; }
  .filter-row::-webkit-scrollbar { display: none; }
  .chip {
    border: 1.5px solid var(--border); background: var(--surface); color: var(--muted);
    padding: 6px 13px; border-radius: 99px; font-size: 12.5px; font-weight: 800;
    cursor: pointer; white-space: nowrap; transition: all .15s ease;
  }
  .chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }

  /* ===== 題目卡片 ===== */
  .card-list { display: flex; flex-direction: column; gap: 11px; }
  .card {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: var(--radius); padding: 14px 16px;
    box-shadow: var(--shadow); cursor: pointer;
    transition: transform .15s cubic-bezier(.34,1.56,.64,1), border-color .15s ease;
  }
  .card:hover { border-color: var(--accent); transform: translateY(-2px); }
  .card:active { transform: scale(0.985); }
  .card.mastered { border-left: 5px solid var(--warm); }
  .card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
  .card-id { font-size: 12px; font-weight: 900; color: var(--accent); background: var(--accent-soft); padding: 3px 9px; border-radius: 8px; }
  .card-stars { font-size: 12px; color: var(--warm); font-weight: 800; }
  .card-title { font-size: 15.5px; font-weight: 900; margin: 4px 0 4px; }
  .card-summary {
    font-size: 13px; color: var(--muted); margin: 0 0 8px;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .tag-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: var(--surface-2); color: var(--muted); }
  .star-pill { font-size: 11px; font-weight: 900; padding: 2px 7px; border-radius: 99px; background: var(--warm-soft); color: var(--warm-dark); }
  [data-theme="midnight"] .star-pill { color: var(--warm); }

  /* 視覺時間軸（Ingest 更新日誌） */
  .timeline { position: relative; padding-left: 20px; display: flex; flex-direction: column; gap: 12px; }
  .timeline::before {
    content: ""; position: absolute; left: 6px; top: 8px; bottom: 8px;
    width: 2.5px; background: var(--border); border-radius: 99px;
  }
  .tl-item {
    position: relative; background: var(--surface); border: 1.5px solid var(--border);
    border-radius: 16px; padding: 12px 14px; box-shadow: var(--shadow);
  }
  .tl-item::before {
    content: ""; position: absolute; left: -19px; top: 15px;
    width: 11px; height: 11px; border-radius: 50%;
    background: var(--accent); border: 2.5px solid var(--bg);
  }
  .tl-time {
    display: inline-block; font-size: 11.5px; font-weight: 900;
    background: var(--accent-soft); color: var(--accent);
    padding: 2px 9px; border-radius: 99px; margin-bottom: 5px;
  }
  .tl-title { font-size: 14.5px; font-weight: 900; margin-bottom: 5px; line-height: 1.4; }
  .tl-list { margin: 0; padding-left: 17px; font-size: 13px; color: var(--muted); }
  .tl-list li { margin: 3px 0; }

  /* 考場四大抽屜速配卡 & 閃卡3問框 */
  .drawer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin: 10px 0 14px; }
  @media (max-width: 520px) { .drawer-grid { grid-template-columns: 1fr; } }
  .drawer-box {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: 15px; padding: 11px 13px; box-shadow: var(--shadow);
  }
  .drawer-head { font-size: 13.5px; font-weight: 900; color: var(--accent); margin-bottom: 4px; }
  .drawer-desc { font-size: 12.5px; color: var(--muted); line-height: 1.5; }
  .flash-3q {
    width: 100%; text-align: left; font-size: 12.5px; font-weight: 700;
    background: var(--warm-soft); color: var(--text);
    border: 1px dashed var(--warm); border-radius: 13px; padding: 9px 12px; line-height: 1.6;
  }

  /* 左下角回頂部按鈕（與右下角 Ahbi 平衡不打架） */
  .top-fab {
    position: fixed; left: 14px; bottom: calc(82px + env(safe-area-inset-bottom));
    z-index: 44; width: 42px; height: 42px; border-radius: 50%;
    border: 1.5px solid var(--border); background: var(--surface); color: var(--text);
    box-shadow: var(--shadow); cursor: pointer; font-size: 16px; font-weight: 900;
    display: flex; align-items: center; justify-content: center;
    opacity: 0; pointer-events: none; transform: translateY(10px);
    transition: opacity .2s ease, transform .2s ease;
  }
  .top-fab.show { opacity: 0.92; pointer-events: auto; transform: translateY(0); }

  /* ===== 翻牌快刷閃卡模式 ===== */
  .flash-wrap { display: flex; flex-direction: column; gap: 12px; }
  .flash-meta {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    font-size: 13px; font-weight: 800; color: var(--muted);
  }
  .flash-card {
    background: var(--surface); border: 2px solid var(--border);
    border-radius: 24px; padding: 20px 18px; min-height: 290px;
    box-shadow: 0 8px 26px rgba(15, 23, 42, 0.08);
    display: flex; flex-direction: column; justify-content: space-between;
    cursor: pointer; position: relative;
    transition: transform .22s ease, border-color .2s ease;
    animation: cardPop .25s ease;
  }
  .flash-card.flipped { border-color: var(--accent); cursor: default; }
  @keyframes cardPop {
    from { opacity: 0; transform: translateY(10px) scale(0.97); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .flash-front-center {
    text-align: center; padding: 18px 6px; display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .flash-title { font-size: 21px; font-weight: 900; line-height: 1.3; margin: 0; }
  .flash-q {
    font-size: 15px; background: var(--surface-2); padding: 14px 16px; border-radius: 16px;
    border: 1px solid var(--border); width: 100%; text-align: left; line-height: 1.7;
  }
  .flash-hint {
    font-size: 13px; font-weight: 800; color: var(--accent);
    background: var(--accent-soft); padding: 8px 16px; border-radius: 99px;
    animation: gentlePulse 2s infinite;
  }
  @keyframes gentlePulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.04); }
  }
  .flash-back h3 { font-size: 15px; margin: 6px 0 8px; color: var(--accent); }
  .flash-back ul, .flash-back ol { padding-left: 19px; margin: 6px 0 10px; font-size: 14px; }
  .flash-back li { margin: 4px 0; }
  .flash-btns { display: grid; grid-template-columns: 1fr 1.35fr; gap: 10px; }

  /* ===== 詳細閱讀頁 ===== */
  .back-btn {
    display: inline-flex; align-items: center; gap: 6px;
    border: 1.5px solid var(--border); background: var(--surface); color: var(--text);
    padding: 7px 14px; border-radius: 12px; font-size: 13.5px; font-weight: 800;
    cursor: pointer; margin-bottom: 12px; box-shadow: var(--shadow);
  }
  .article {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: 22px; padding: 18px 16px; box-shadow: var(--shadow);
  }
  .article-header { border-bottom: 1.5px dashed var(--border); padding-bottom: 12px; margin-bottom: 14px; }
  .article h1 { font-size: 20px; font-weight: 900; margin: 7px 0 9px; line-height: 1.35; }
  .article h2 { font-size: 16.5px; font-weight: 900; margin: 20px 0 8px; padding-left: 10px; border-left: 4px solid var(--accent); }
  .article h3 { font-size: 15px; font-weight: 800; margin: 14px 0 6px; }
  .article p { margin: 8px 0; font-size: 14.5px; }
  .article ul, .article ol { padding-left: 20px; margin: 8px 0; font-size: 14.5px; }
  .article li { margin: 5px 0; }
  .article li.sub-li { margin-left: 16px; list-style-type: circle; color: var(--muted); font-size: 13.5px; }
  .article blockquote {
    margin: 10px 0; padding: 11px 13px; border-radius: 13px;
    background: var(--surface-2); border-left: 4px solid var(--green); font-size: 13.5px;
  }
  .article hr { border: none; border-top: 1.5px dashed var(--border); margin: 16px 0; }
  .article code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.9em; background: var(--surface-2); padding: 2px 6px; border-radius: 6px;
  }
  .math { font-family: Georgia, serif; font-weight: 700; }
  .wiki-link {
    display: inline-block; padding: 2px 8px; border-radius: 8px;
    background: var(--accent-soft); color: var(--accent); font-weight: 800;
  }
  .review-checkin {
    margin-top: 16px; padding: 14px; border-radius: 18px;
    background: var(--hero-bg); border: 1.5px solid var(--hero-border);
    display: flex; flex-direction: column; gap: 9px; align-items: stretch; text-align: center;
  }

  /* ===== 程式碼區塊 + 默背遮罩 ===== */
  .code-wrap {
    margin: 12px 0; border-radius: 15px; overflow: hidden;
    background: var(--code-bg); border: 1px solid rgba(148,163,184,0.2);
  }
  .code-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 8px 12px; background: rgba(255,255,255,0.06); color: #94a3b8; font-size: 12px; font-weight: 800;
  }
  .code-actions { display: flex; gap: 6px; }
  .code-btn {
    border: 1px solid rgba(148,163,184,0.28); background: rgba(15,23,42,0.7); color: #f1f5f9;
    border-radius: 8px; padding: 4px 10px; font-size: 12px; cursor: pointer; font-weight: 700;
  }
  .code-pre {
    margin: 0; padding: 14px; overflow-x: auto;
    color: var(--code-text); font-size: 13.5px; line-height: 1.58;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    transition: filter .22s ease;
  }
  .code-pre code { background: none; padding: 0; font-size: inherit; color: inherit; }
  .code-wrap.masked .code-pre { filter: blur(9px); user-select: none; cursor: pointer; }
  .code-raw { position: absolute; left: -9999px; }
  .tok-kw { color: #93c5fd; font-weight: 700; }
  .tok-pre { color: #d8b4fe; }
  .tok-str { color: #86efac; }
  .tok-num { color: #fcd34d; }
  .tok-cmt { color: #94a3b8; font-style: italic; }

  /* ===== 表格 & 進度列 ===== */
  .table-wrap { overflow-x: auto; margin: 10px 0; border-radius: 12px; border: 1px solid var(--border); }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; min-width: 360px; }
  th, td { padding: 9px 10px; text-align: left; border-bottom: 1px solid var(--border); }
  th { background: var(--surface-2); font-weight: 800; white-space: nowrap; }
  tr:last-child td { border-bottom: none; }

  .road-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: 15px; padding: 11px 13px; margin-bottom: 8px;
    box-shadow: var(--shadow); transition: transform .12s ease, border-color .15s ease;
  }
  .road-item.clickable { cursor: pointer; }
  .road-item.clickable:hover { border-color: var(--accent); transform: translateY(-1px); }
  .road-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .road-num {
    width: 30px; height: 30px; border-radius: 10px;
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 900; background: var(--surface-2); color: var(--muted); flex-shrink: 0;
  }
  .road-item.state-ac .road-num { background: var(--green-soft); color: var(--green); }
  .road-item.state-wip .road-num { background: var(--warm-soft); color: var(--warm-dark); }
  .road-info { min-width: 0; }
  .road-name { font-size: 14px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .road-sub { font-size: 12px; color: var(--muted); }
  .badge { font-size: 11.5px; font-weight: 800; padding: 3px 9px; border-radius: 99px; white-space: nowrap; flex-shrink: 0; }
  .badge-ac { background: var(--green-soft); color: var(--green); }
  .badge-wip { background: var(--warm-soft); color: var(--warm-dark); }

  /* ===== 9 天衝刺日程表 ===== */
  .plan-hero {
    background: var(--hero-bg); border: 1.5px solid var(--hero-border);
    border-radius: 20px; padding: 15px 16px; margin-bottom: 14px; box-shadow: var(--shadow);
  }
  .plan-hero-title { font-size: 16px; font-weight: 900; margin: 0 0 4px; }
  .plan-hero-sub { font-size: 12.5px; color: var(--muted); font-weight: 600; margin: 0 0 12px; }
  .plan-bar-row { margin-bottom: 9px; }
  .plan-bar-row:last-child { margin-bottom: 0; }
  .plan-bar-head {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 12.5px; font-weight: 800; margin-bottom: 4px;
  }
  .plan-bar-pct { font-size: 13px; font-weight: 900; color: var(--accent); }
  .plan-bar-pct.green { color: var(--green); }
  .plan-bar-pct.warm { color: var(--warm-dark); }
  [data-theme="midnight"] .plan-bar-pct.warm { color: var(--warm); }
  .plan-track {
    height: 11px; background: color-mix(in srgb, var(--surface) 75%, var(--surface-2));
    border-radius: 99px; overflow: hidden; border: 1px solid var(--border);
  }
  .plan-fill { height: 100%; border-radius: 99px; transition: width .45s cubic-bezier(.22,1,.36,1); }
  .plan-fill.core { background: linear-gradient(90deg, #34d399, #10b981); }
  .plan-fill.all { background: linear-gradient(90deg, #60a5fa, #4f6ef7); }
  .plan-fill.days { background: linear-gradient(90deg, #fbbf24, #f59e0b); }

  .plan-stage-hd {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin: 16px 0 9px; padding: 7px 12px; border-radius: 12px;
    background: var(--surface-2); font-size: 13.5px; font-weight: 900;
  }
  .plan-day {
    background: var(--surface); border: 1.5px solid var(--border);
    border-radius: 18px; padding: 13px 14px; margin-bottom: 10px;
    box-shadow: var(--shadow); transition: border-color .15s ease;
  }
  .plan-day.is-today { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft), var(--shadow); }
  .plan-day.is-done { border-left: 5px solid var(--green); }
  .plan-day-top {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;
  }
  .plan-date-wrap { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
  .plan-date {
    font-size: 13px; font-weight: 900; padding: 3px 9px; border-radius: 9px;
    background: var(--accent-soft); color: var(--accent);
  }
  .plan-day.is-exam .plan-date { background: var(--red-soft); color: var(--red); }
  .plan-today-tag {
    font-size: 11px; font-weight: 900; padding: 2px 7px; border-radius: 99px;
    background: var(--warm); color: #fff;
  }
  .plan-day-title { font-size: 14.5px; font-weight: 900; }
  .plan-day-desc { font-size: 13px; color: var(--muted); margin: 4px 0 9px; line-height: 1.55; }
  .plan-probs { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 9px; }
  .plan-prob-btn {
    border: 1.5px solid var(--border); background: var(--bg); color: var(--text);
    border-radius: 11px; padding: 6px 10px; font-size: 12.5px; font-weight: 800;
    cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
    transition: transform .1s ease, border-color .15s ease;
  }
  .plan-prob-btn:hover { border-color: var(--accent); transform: translateY(-1px); }
  .plan-prob-btn.done {
    background: var(--green-soft); border-color: color-mix(in srgb, var(--green) 45%, transparent);
    color: var(--green-dark);
  }
  [data-theme="midnight"] .plan-prob-btn.done { color: var(--green); }
  .plan-check-btn {
    border: 1.5px solid var(--border); background: var(--surface-2); color: var(--text);
    border-radius: 99px; padding: 4px 11px; font-size: 12px; font-weight: 800; cursor: pointer;
    white-space: nowrap; flex-shrink: 0;
  }
  .plan-check-btn.done { background: var(--green-soft); color: var(--green); border-color: var(--green); }
  .plan-tip-box {
    margin-top: 14px; padding: 12px 14px; border-radius: 15px;
    background: var(--warm-soft); border: 1.5px solid color-mix(in srgb, var(--warm) 35%, transparent);
    font-size: 13px; line-height: 1.6;
  }
  [data-theme="midnight"] .badge-wip { color: var(--warm); }
  .badge-todo { background: var(--surface-2); color: var(--muted); }

  .pitfall-card {
    background: var(--surface); border: 1.5px solid var(--border); border-left: 5px solid var(--red);
    border-radius: 15px; padding: 13px 15px; margin-bottom: 10px; box-shadow: var(--shadow);
  }
  .pitfall-title { font-weight: 900; font-size: 14px; color: var(--red); margin-bottom: 4px; }
  .pitfall-tip { margin-top: 6px; font-size: 13px; color: var(--green); font-weight: 800; }

  /* ===== 5 格底部導覽列 ===== */
  .bottom-nav {
    position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid var(--border);
    display: grid; grid-template-columns: repeat(5, 1fr);
    padding: 6px 6px calc(7px + env(safe-area-inset-bottom));
  }
  .nav-btn {
    border: none; background: transparent; color: var(--muted);
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    padding: 6px 2px; border-radius: 12px; cursor: pointer; font-size: 11px; font-weight: 800;
    transition: all .15s ease;
  }
  .nav-btn .nav-ico { font-size: 19px; line-height: 1.1; }
  .nav-btn.active { color: var(--accent); background: var(--accent-soft); }

  .empty { text-align: center; color: var(--muted); padding: 36px 16px; font-size: 14px; font-weight: 700; }
  .footer-meta { text-align: center; font-size: 12px; color: var(--muted); margin-top: 16px; }
  .site-footer {
    max-width: 820px; margin: 12px auto 0; padding: 14px 16px 8px;
    border-top: 1.5px dashed var(--border);
    text-align: center; font-size: 12.5px; color: var(--muted); line-height: 1.75;
  }
  .site-footer a { font-weight: 800; }

  /* ===== 彩紙慶祝動畫 ===== */
  .confetti-piece {
    position: fixed; width: 9px; height: 9px; border-radius: 3px;
    pointer-events: none; z-index: 999;
    animation: confettiFall .95s cubic-bezier(.16,.84,.44,1) forwards;
  }
  @keyframes confettiFall {
    0% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(1); }
    100% { opacity: 0; transform: translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(0.5); }
  }
  .toast {
    position: fixed; top: 76px; left: 50%; transform: translateX(-50%) translateY(-10px);
    background: var(--text); color: var(--surface);
    padding: 9px 16px; border-radius: 99px; font-size: 13px; font-weight: 800;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2); z-index: 120;
    opacity: 0; pointer-events: none; transition: all .25s ease; white-space: nowrap;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

  /* ===== Q版雪納瑞導覽管家（Ahbi） ===== */
  @keyframes botFloat {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-5px); }
  }
  @keyframes botBlink {
    0%, 92%, 100% { transform: scaleY(1); }
    96% { transform: scaleY(0.12); }
  }
  @keyframes popIn {
    from { opacity: 0; transform: translateY(12px) scale(0.95); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .mascot-fab-wrap {
    position: fixed; right: 14px; bottom: calc(78px + env(safe-area-inset-bottom));
    z-index: 45; display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
  }
  .mascot-tip {
    background: var(--surface); color: var(--text); border: 1.5px solid var(--border);
    box-shadow: var(--shadow); border-radius: 15px 15px 4px 15px;
    padding: 7px 12px; font-size: 12px; font-weight: 800; max-width: 220px;
    cursor: pointer; animation: popIn .3s ease;
  }
  .mascot-tip.hidden { display: none; }
  .mascot-fab {
    width: 62px; height: 62px; border-radius: 50%; border: 2.5px solid var(--accent-soft);
    background: #fff8ec; box-shadow: 0 6px 22px rgba(79, 110, 247, 0.25);
    cursor: pointer; padding: 0; overflow: hidden; display: flex; align-items: center; justify-content: center;
    animation: botFloat 3.2s ease-in-out infinite;
    transition: transform .15s ease;
  }
  .mascot-fab:active { transform: scale(0.9); }
  .mascot-fab .bot-eyes { transform-origin: 60px 55px; animation: botBlink 4.2s infinite; }

  /* ===== 頂部跑道上的小雪納瑞（真・插畫逐格跑步動畫） ===== */
  .pet-lane { position: relative; max-width: 820px; margin: -3px auto 4px; height: 76px; }
  .pet-lane::after {
    content: ''; position: absolute; left: 0; right: 0; bottom: 3px;
    border-bottom: 2px dashed var(--border); opacity: .9; pointer-events: none;
  }
  #pet { position: absolute; left: 0; bottom: 3px; width: 92px; height: 72px; cursor: pointer; z-index: 2; will-change: transform; }
  .pet-flip { position: absolute; inset: 0; }
  .pet-bob { position: absolute; inset: 0; transform-origin: 50% 100%; }
  .pet-sprite {
    position: absolute; inset: 0;
    background: url('ahbi_run.png') 0 0 / 400% 100% no-repeat;
    transform-origin: 50% 100%;
    filter: drop-shadow(0 2px 2px rgba(0,0,0,.18));
    transition: transform .25s ease;
  }
  .pet-zzz {
    position: absolute; left: 62px; top: -8px; font-size: 12px; font-weight: 900; color: var(--accent);
    opacity: 0; pointer-events: none; white-space: nowrap;
  }

  /* 跑步：4 格逐格播放 + 輕微上下彈跳 */
  #pet.run .pet-sprite { animation: petRun .5s steps(1) infinite; }
  #pet.run .pet-bob { animation: petBob .25s ease-in-out infinite; }
  /* 坐下：定格在第 3 格，微微縮短身體並左右搖擺 */
  #pet.sit .pet-sprite { background: url('ahbi_sit.png') 50% 100% / contain no-repeat; animation: petWag 1.1s ease-in-out infinite alternate; transform-origin: 50% 100%; }
  /* 睡覺：專屬趴睡插畫（下巴靠前腳、閉眼），輕微呼吸起伏 */
  #pet.sleep .pet-sprite { background: url('ahbi_sleep.png') 50% 100% / contain no-repeat; transform: scale(1.25); animation: petBreath 2.6s ease-in-out infinite; }
  #pet.sleep .pet-zzz { animation: petZzz 2.2s ease-in-out infinite; }
  /* 慶祝：快速跑步動畫 + 連跳兩下 */
  #pet.jump .pet-sprite { animation: petRun .24s steps(1) infinite; }
  #pet.jump .pet-bob { animation: petJump .9s ease-out; }

  .pet-bubble {
    position: absolute; top: 74px; left: 0; z-index: 6; max-width: 210px;
    background: var(--surface); color: var(--text); border: 1.5px solid var(--accent);
    border-radius: 13px; padding: 5px 11px; font-size: 12px; font-weight: 800; line-height: 1.4;
    box-shadow: var(--shadow); opacity: 0; transform: translateY(-4px) scale(.96);
    transition: opacity .2s ease, transform .2s ease; pointer-events: none; white-space: nowrap;
  }
  .pet-bubble.show { opacity: 1; transform: translateY(0) scale(1); }

  @keyframes petRun {
    0%   { background-position: 0% 0; }
    25%  { background-position: 33.333% 0; }
    50%  { background-position: 66.667% 0; }
    75%  { background-position: 100% 0; }
  }
  @keyframes petBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
  @keyframes petWag { from { transform: rotate(-1.5deg); } to { transform: rotate(1.5deg) translateY(-1px); } }
  @keyframes petBreath { 0%, 100% { transform: scale(1.25, 1.25); } 50% { transform: scale(1.25, 1.31); } }
  @keyframes petZzz {
    0% { opacity: 0; transform: translate(0, 6px) scale(.7); }
    30% { opacity: 1; }
    100% { opacity: 0; transform: translate(8px, -10px) scale(1.15); }
  }
  @keyframes petJump {
    0%, 100% { transform: translateY(0); }
    22% { transform: translateY(-24px) rotate(-6deg); }
    45% { transform: translateY(0); }
    68% { transform: translateY(-16px) rotate(5deg); }
    88% { transform: translateY(0); }
  }
  @media (prefers-reduced-motion: reduce) {
    #pet .pet-bob, #pet .pet-sprite { animation: none !important; }
  }

  .bot-panel {
    position: fixed; right: 12px; bottom: calc(146px + env(safe-area-inset-bottom));
    width: min(355px, calc(100vw - 24px)); max-height: 68vh;
    background: var(--surface); border: 1.5px solid var(--border); border-radius: 22px;
    box-shadow: 0 14px 38px rgba(15, 23, 42, 0.24);
    z-index: 50; display: none; flex-direction: column; overflow: hidden;
    animation: popIn .22s ease;
  }
  .bot-panel.open { display: flex; }
  .bot-head {
    background: linear-gradient(135deg, var(--accent), #7c3aed); color: #fff;
    padding: 12px 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .bot-head-left { display: flex; align-items: center; gap: 9px; }
  .bot-avatar-sm { width: 38px; height: 38px; background: #fff8ec; border-radius: 12px; padding: 0; overflow: hidden; border: 1.5px solid rgba(255,255,255,0.45); }
  .bot-name { font-size: 14.5px; font-weight: 900; line-height: 1.2; }
  .bot-mood { font-size: 11px; opacity: 0.92; }
  .bot-close {
    border: none; background: rgba(255,255,255,0.22); color: #fff;
    width: 28px; height: 28px; border-radius: 9px; cursor: pointer; font-size: 15px; font-weight: 800;
  }
  .bot-body {
    flex: 1; min-height: 0;
    padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 9px;
    background: var(--bg);
  }
  .bot-msg {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 15px 15px 15px 4px; padding: 10px 12px; font-size: 13.5px; line-height: 1.55;
  }
  .bot-msg.user {
    align-self: flex-end; background: var(--accent); color: #fff; border-color: var(--accent);
    border-radius: 15px 15px 4px 15px; max-width: 82%;
  }
  .bot-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .bot-link-btn {
    border: 1.5px solid var(--accent); background: var(--accent-soft); color: var(--accent);
    border-radius: 10px; padding: 5px 10px; font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .bot-quick {
    display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px;
    border-top: 1px solid var(--border); background: var(--surface);
  }
  .bot-qbtn {
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    border-radius: 99px; padding: 5px 10px; font-size: 12px; font-weight: 800; cursor: pointer;
  }
  .bot-qbtn:hover { border-color: var(--accent); color: var(--accent); }
  .bot-input-row {
    display: flex; gap: 6px; padding: 8px 10px; border-top: 1px solid var(--border); background: var(--surface);
  }
  .bot-input {
    flex: 1; min-width: 0; border: 1.5px solid var(--border); border-radius: 11px;
    padding: 8px 10px; font-size: 13px; background: var(--bg); color: var(--text); outline: none;
  }
  .bot-input:focus { border-color: var(--accent); }
  .bot-send {
    border: none; background: var(--accent); color: #fff; border-radius: 11px;
    padding: 0 13px; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  /* ===== 🐶 Ahbi AI 陪讀 ===== */
  .bot-panel { width: min(400px, calc(100vw - 24px)); max-height: 74vh; transition: width .2s ease, height .2s ease, max-height .2s ease, bottom .2s ease; }
  .bot-panel.expanded {
    right: 12px; bottom: 12px;
    width: min(820px, calc(100vw - 24px));
    height: calc(100dvh - 24px); max-height: calc(100dvh - 24px);
    z-index: 80; border-radius: 20px;
  }
  .bot-panel.expanded .bot-msg { font-size: 14.5px; line-height: 1.65; }
  .bot-panel.expanded .bot-msg pre { font-size: 13px; }
  textarea.bot-input { resize: none; font-family: inherit; line-height: 1.45; max-height: 140px; overflow-y: auto; }
  .bot-send.stop { background: var(--red, #e11d48); }
  .ai-settings { display: none; padding: 12px 14px; background: var(--surface); border-bottom: 1px solid var(--border); font-size: 12.5px; }
  .ai-settings.show { display: block; }
  .ai-set-title { font-weight: 900; font-size: 14px; margin-bottom: 6px; }
  .ai-set-label { display: block; font-weight: 800; margin: 8px 0 4px; color: var(--muted, inherit); }
  .ai-set-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .ai-set-row .bot-send { padding: 6px 12px; }
  .ai-set-note { margin-top: 10px; line-height: 1.6; opacity: .9; }
  .ai-set-note a { color: var(--accent); font-weight: 800; }
  .bot-msg.ai { max-width: 100%; }
  .bot-msg.ai .ai-tag { font-size: 10.5px; font-weight: 900; color: var(--accent); margin-bottom: 3px; }
  .bot-msg pre { background: #0f172a; color: #e2e8f0; border-radius: 10px; padding: 9px 10px; overflow-x: auto; font-size: 12px; line-height: 1.5; margin: 6px 0; position: relative; }
  .bot-msg pre code { background: none; color: inherit; padding: 0; white-space: pre; }
  .bot-msg code { font-family: Consolas, 'Courier New', monospace; }
  .bot-msg :not(pre) > code { background: var(--accent-soft); color: var(--accent); padding: 1px 5px; border-radius: 5px; font-size: 12.5px; }
  .bot-msg.user { white-space: pre-wrap; word-break: break-word; }
  .bot-msg h4 { margin: 8px 0 3px; font-size: 13.5px; font-weight: 900; }
  .bot-msg ul, .bot-msg ol { margin: 4px 0; padding-left: 20px; }
  .ai-copy { position: absolute; top: 5px; right: 6px; border: none; border-radius: 7px; padding: 2px 7px; font-size: 11px; font-weight: 800; background: rgba(255,255,255,.15); color: #fff; cursor: pointer; }
  .ai-cursor::after { content: '▍'; animation: aiBlink 1s steps(1) infinite; color: var(--accent); }
  @keyframes aiBlink { 50% { opacity: 0; } }
  .ai-err { color: var(--red, #e11d48); font-weight: 800; }
  .ai-gap { display: block; height: 6px; }
  :not(pre) > code { overflow-wrap: anywhere; word-break: break-word; }
  body { overflow-x: clip; }
</style>
</head>
<body>

<div class="toast" id="toast"></div>

<header class="topbar">
  <div class="pet-lane" id="petLane" aria-hidden="true">
    <div id="pet" class="run" title="汪！點我說話">
      <div class="pet-flip" id="petFlip">
        <div class="pet-bob">
          <div class="pet-sprite"></div>
          <div class="pet-zzz">Z z z</div>
        </div>
      </div>
    </div>
    <div class="pet-bubble" id="petBubble"></div>
  </div>
  <div class="top-row">
    <div class="brand" onclick="switchTab('problems')" title="回到首頁">
      <div class="brand-logo" style="overflow:hidden;background:#fff8ec;">
        <img src="ahbi.jpg" alt="Ahbi" style="width:100%;height:100%;object-fit:cover;display:block;">
      </div>
      <div>
        <div class="brand-title">CPE 49 隨身手帳</div>
        <div class="brand-sub" id="updatedText">載入中...</div>
      </div>
    </div>
    <button class="theme-pill" id="themeBtn" onclick="cycleTheme()" aria-label="切換風格主題">☕ 奶油</button>
  </div>
  <div class="stats-bar">
    <div class="prog-wrap">
      <div class="prog-track"><div class="prog-fill" id="progFill" style="width:0%"></div></div>
      <span class="prog-pct" id="progPct">0%</span>
    </div>
    <div class="stat-pills">
      <span class="pill pill-ac" id="acPill">0/49 AC</span>
      <span class="pill pill-exam" id="examPill">倒數 -- 天</span>
    </div>
  </div>
</header>

<main class="container" id="app"></main>

<footer class="site-footer">
  <div>🐶 網頁製作者：<a href="https://github.com/zikii647/cpe-wiki" target="_blank" rel="noopener">zikii647</a> × 雪納瑞管家 <strong>Ahbi</strong></div>
  <div>CPE 49 題衝刺個人手帳（LLM Wiki）｜祝 2026/12/8 考試穩拿 2 題以上！</div>
</footer>

<!-- 左下角回頂部按鈕 -->
<button class="top-fab" id="topFab" onclick="window.scrollTo({top:0,behavior:'smooth'})" aria-label="回到頂部" title="回到頂部">⬆️</button>

<!-- Q版雪納瑞導覽管家（Ahbi） -->
<div class="mascot-fab-wrap">
  <div class="mascot-tip" id="mascotTip" onclick="toggleBot()">汪！點 Ahbi 抽閃卡或陪讀 🐶✨</div>
  <button class="mascot-fab" onclick="toggleBot()" aria-label="開啟雪納瑞管家 Ahbi" title="點我呼叫雪納瑞管家 Ahbi！">
    <img src="ahbi.jpg" alt="Ahbi" style="width:100%;height:100%;object-fit:cover;display:block;">
  </button>
</div>

<section class="bot-panel" id="botPanel" aria-label="雪納瑞導覽管家 Ahbi">
  <div class="bot-head">
    <div class="bot-head-left">
      <div class="bot-avatar-sm">
        <img src="ahbi.jpg" alt="Ahbi" style="width:100%;height:100%;object-fit:cover;display:block;">
      </div>
      <div>
        <div class="bot-name">Ahbi 導覽管家 🐶</div>
        <div class="bot-mood" id="botMood">搖尾巴陪你衝 CPE 穩拿 2 題 ✨</div>
      </div>
    </div>
    <div style="display:flex;gap:6px;">
      <button class="bot-close" id="botExpandBtn" onclick="botToggleExpand()" aria-label="展開對話框" title="展開對話框">⤢</button>
      <button class="bot-close" onclick="aiToggleSettings()" aria-label="Ahbi 設定" title="Ahbi 設定（API key）">⚙️</button>
      <button class="bot-close" onclick="toggleBot()" aria-label="關閉">✕</button>
    </div>
  </div>
  <div class="ai-settings" id="aiSettings">
    <div class="ai-set-title">🐾 Ahbi API 設定</div>
    <label class="ai-set-label" for="aiKeyInput">Gemini API key</label>
    <div style="display:flex;gap:6px;">
      <input class="bot-input" id="aiKeyInput" type="password" autocomplete="off" placeholder="貼上 AIza... 開頭的 key">
      <button class="bot-qbtn" type="button" onclick="aiToggleKeyVisible()" title="顯示/隱藏">👁️</button>
    </div>
    <label class="ai-set-label" for="aiModelSel">模型</label>
    <select class="bot-input" id="aiModelSel">
      <option value="gemini-4-hydrogen">gemini-4-hydrogen（推薦：聰明又快）</option>
      <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（最快最省額度）</option>
      <option value="gemini-4-argon">gemini-4-argon（推理更強，較慢）</option>
    </select>
    <div class="ai-set-row">
      <button class="bot-send" type="button" onclick="aiSaveSettings()">💾 儲存</button>
      <button class="bot-qbtn" type="button" onclick="aiClearKey()">🗑️ 刪除 key</button>
      <button class="bot-qbtn" type="button" onclick="aiClearChat()">🧹 清除對話</button>
    </div>
    <div class="ai-set-note">
      🔑 免費申請：<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a><br>
      🔒 key 只存在<strong>這台裝置的瀏覽器</strong>（localStorage），只會傳給 Google，不會進 GitHub。共用電腦用完記得按「刪除 key」。<br>
      🐶 沒填 key 時，Ahbi 會自動回到離線導覽模式。
    </div>
  </div>
  <div class="bot-body" id="botMessages"></div>
  <div class="bot-quick">
    <button class="bot-qbtn" onclick="botAction('flash')">🃏 10秒閃卡</button>
    <button class="bot-qbtn" onclick="botAction('next')">🎯 下一題</button>
    <button class="bot-qbtn" onclick="botAction('tip')">💡 考場口訣</button>
    <button class="bot-qbtn" onclick="botAction('bug')">🐛 幫我抓 bug</button>
    <button class="bot-qbtn" onclick="botAction('report')">📋 整理進度回報</button>
    <button class="bot-qbtn" onclick="botAction('tour')">🧭 導覽</button>
  </div>
  <form class="bot-input-row" id="botForm" onsubmit="botSubmit(event)">
    <textarea class="bot-input" id="botInput" rows="1" placeholder="問 Ahbi 題號或關鍵字（如 sort、10035）"></textarea>
    <button class="bot-send" id="botSendBtn" type="submit">送出</button>
  </form>
</section>

<nav class="bottom-nav">
  <button class="nav-btn active" data-tab="problems" onclick="switchTab('problems')">
    <span class="nav-ico">📚</span><span>題庫</span>
  </button>
  <button class="nav-btn" data-tab="flash" onclick="switchTab('flash')">
    <span class="nav-ico">🃏</span><span>閃卡</span>
  </button>
  <button class="nav-btn" data-tab="concepts" onclick="switchTab('concepts')">
    <span class="nav-ico">🧱</span><span>積木</span>
  </button>
  <button class="nav-btn" data-tab="cheat" onclick="switchTab('cheat')">
    <span class="nav-ico">⚡</span><span>速查</span>
  </button>
  <button class="nav-btn" data-tab="roadmap" onclick="switchTab('roadmap')">
    <span class="nav-ico">📋</span><span>進度</span>
  </button>
</nav>

<script id="wiki-data" type="application/json">__WIKI_JSON__</script>
<script>
const DATA = JSON.parse(document.getElementById('wiki-data').textContent);
let currentTab = 'problems';
let searchQuery = '';
let syntaxQuery = '';
let probFilter = 'all';
let roadSub = 'plan';
let roadFilter = 'all';
let cheatSub = 'exam';
let conceptSub = 'syntax';
let flashMode = 'all';
let flashIdx = 0;
let flashFlipped = false;

// ===== 本地遊戲化複習記憶（Streak / XP / 已熟記題目） =====
const STORE_KEY = 'ahbi_cpe_study_v1';
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function loadStudy() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return {
      xp: raw.xp || 0,
      streak: raw.streak || 0,
      lastDay: raw.lastDay || '',
      todayCount: raw.lastDay === todayStr() ? (raw.todayCount || 0) : 0,
      mastered: raw.mastered || {},
      planDone: raw.planDone || {}
    };
  } catch {
    return { xp: 0, streak: 0, lastDay: '', todayCount: 0, mastered: {}, planDone: {} };
  }
}
function saveStudy(st) {
  localStorage.setItem(STORE_KEY, JSON.stringify(st));
}
function recordReview(slug) {
  const st = loadStudy();
  const today = todayStr();
  if (st.lastDay !== today) {
    const yest = new Date(Date.now() - 86400000);
    const yStr = `${yest.getFullYear()}-${String(yest.getMonth()+1).padStart(2,'0')}-${String(yest.getDate()).padStart(2,'0')}`;
    st.streak = (st.lastDay === yStr) ? (st.streak + 1) : 1;
    st.lastDay = today;
    st.todayCount = 0;
  }
  const firstTime = !st.mastered[slug];
  st.mastered[slug] = (st.mastered[slug] || 0) + 1;
  st.todayCount += 1;
  const gain = firstTime ? 10 : 5;
  st.xp += gain;
  saveStudy(st);
  fireConfetti();
  if (window.petCelebrate) window.petCelebrate();
  showToast(st.todayCount === 3 ? '🎉 今日 3 題小狗掌達成！Ahbi 超開心 🐶✨' : `⭐ 複習打卡成功！+${gain} XP（Ahbi 搖尾巴中 🐾）`);
  return st;
}
function getAhbiLevel(xp) {
  if (xp >= 250) return { lv: 5, title: '傳說滿分神犬 👑' };
  if (xp >= 150) return { lv: 4, title: 'CPE 兩題穩過大師 🔥' };
  if (xp >= 80)  return { lv: 3, title: '考場保底守護神 🛡️' };
  if (xp >= 30)  return { lv: 2, title: '認真啃題小雪納瑞 🦴' };
  return { lv: 1, title: '元氣陪讀小雪納瑞 🐾' };
}

// ===== 彩紙與提示 =====
function fireConfetti() {
  const colors = ['#4f6ef7', '#f59e0b', '#22c55e', '#ec4899', '#38bdf8', '#a855f7'];
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight * 0.45;
  for (let i = 0; i < 26; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = cx + 'px';
    el.style.top = cy + 'px';
    el.style.background = colors[i % colors.length];
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 140;
    el.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
    el.style.setProperty('--ty', (Math.sin(angle) * dist - 50) + 'px');
    el.style.setProperty('--rot', (Math.random() * 520 - 260) + 'deg');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }
}
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ===== 三款療癒風格主題切換 =====
const THEMES = [
  { id: 'cream', label: '☕ 奶油', meta: '#faf6ef' },
  { id: 'midnight', label: '🌙 深夜', meta: '#0e1320' },
  { id: 'berry', label: '🌸 草莓', meta: '#fff5f8' },
];
function applyTheme(id) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  document.documentElement.setAttribute('data-theme', t.id);
  document.getElementById('themeBtn').textContent = t.label;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.meta);
  localStorage.setItem('cpe_theme_v2', t.id);
}
function cycleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'cream';
  const idx = THEMES.findIndex(x => x.id === cur);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.id);
  showToast(`已切換成「${next.label}」風格 ✨`);
}
(function initTheme() {
  const saved = localStorage.getItem('cpe_theme_v2');
  applyTheme(saved || 'cream');
})();

// ===== 頂部儀表板初始化 =====
(function initHeader() {
  const pct = Math.round((DATA.ac_count / DATA.total_count) * 100);
  document.getElementById('progFill').style.width = pct + '%';
  document.getElementById('progPct').textContent = pct + '%';
  document.getElementById('acPill').textContent = `✅ ${DATA.ac_count}/${DATA.total_count}`;
  document.getElementById('updatedText').textContent = `Ahbi 同步於 ${DATA.updated_at}`;

  const exam = new Date(DATA.exam_date + 'T18:00:00+08:00');
  const diffDays = Math.max(0, Math.ceil((exam - new Date()) / 86400000));
  document.getElementById('examPill').textContent = diffDays > 0 ? `🎯 倒數 ${diffDays} 天` : '🔥 考試加油！';
})();

function setNavActive(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
}

function switchTab(tab) {
  currentTab = tab;
  setNavActive(tab);
  history.replaceState(null, '', '#' + tab);
  renderMain();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderMain() {
  if (currentTab === 'problems') renderProblems();
  else if (currentTab === 'flash') renderFlash();
  else if (currentTab === 'concepts') renderConcepts();
  else if (currentTab === 'cheat') renderCheat();
  else if (currentTab === 'roadmap') renderRoadmap();
}

function statusBadgeHtml(p) {
  const cls = p.state === 'ac' ? 'badge-ac' : p.state === 'wip' ? 'badge-wip' : 'badge-todo';
  return `<span class="badge ${cls}">${escapeHtml(p.status_text)}</span>`;
}

function timeGreeting() {
  const h = new Date().getHours();
  if (h < 5)  return '夜深了，再翻 1 張閃卡就去睡吧 🌙';
  if (h < 12) return '早安！趁腦袋清醒快刷 2 題 ☀️';
  if (h < 18) return '午安！滑手機順便點 1 張閃卡 🐾';
  return '晚上好！今天一起離 2 題保底更近一步 ✨';
}

function renderHero() {
  const st = loadStudy();
  const lv = getAhbiLevel(st.xp);
  const nextProb = DATA.problems.find(p => p.state === 'wip') || DATA.problems.find(p => p.state !== 'ac') || DATA.problems[0];
  const masteredCnt = Object.keys(st.mastered).length;
  const paws = [0, 1, 2].map(i => `<span class="paw ${st.todayCount > i ? 'lit' : ''}">🐾</span>`).join('');

  return `
    <section class="hero-card">
      <div class="hero-top">
        <div class="hero-ahbi">
          <div class="hero-avatar" style="overflow:hidden;background:#fff8ec;">
            <img src="ahbi.jpg" alt="Ahbi" width="54" height="54" style="width:100%;height:100%;object-fit:cover;display:block;">
          </div>
          <div>
            <span class="hero-lv">Lv.${lv.lv} ${lv.title} · ${st.xp} XP</span>
            <div class="hero-greet">${timeGreeting()}</div>
          </div>
        </div>
      </div>
      <div class="hero-metrics">
        <span>🔥 連續 <strong>${st.streak}</strong> 天</span>
        <span>⭐ 已熟記 <strong>${masteredCnt}</strong>/49</span>
        <span>今日小狗掌 <span class="paws">${paws}</span></span>
      </div>
      <div class="hero-actions">
        <button class="btn-3d btn-3d-primary" onclick="switchTab('flash')">🃏 10秒翻牌快刷</button>
        <button class="btn-3d btn-3d-warm" onclick="roadSub='plan';switchTab('roadmap')">🗓️ 9 天衝刺日程</button>
      </div>
    </section>
  `;
}

function renderProblems() {
  const st = loadStudy();
  const q = searchQuery.trim().toLowerCase();
  const acCnt = DATA.problems.filter(p => p.state === 'ac').length;
  const coreCnt = DATA.problems.filter(p => p.is_core).length;
  const masteredCnt = Object.keys(st.mastered).length;
  const todoCnt = DATA.problems.filter(p => p.state !== 'ac').length;
  const filters = [
    ['all', `全部 (${DATA.problems.length})`],
    ['core', `🔥 保底必刷 (${coreCnt})`],
    ['ac', `✅ 已AC (${acCnt})`],
    ['mastered', `⭐ 已熟記 (${masteredCnt})`],
    ['todo', `📖 待練 (${todoCnt})`],
  ];

  const list = DATA.problems.filter(p => {
    if (probFilter === 'core' && !p.is_core) return false;
    if (probFilter === 'ac' && p.state !== 'ac') return false;
    if (probFilter === 'todo' && p.state === 'ac') return false;
    if (probFilter === 'mastered' && !st.mastered[p.slug]) return false;
    if (!q) return true;
    const hay = `${p.order} ${p.ykl} ${p.uva} ${p.title} ${p.tags.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  const cards = list.length ? list.map(p => {
    const mCnt = st.mastered[p.slug] || 0;
    const shortTags = p.tags.slice(0, 3);
    return `
      <div class="card ${mCnt ? 'mastered' : ''}" onclick="openProblem('${p.slug}')">
        <div class="card-top">
          <span class="card-id">#${String(p.order).padStart(2,'0')} · ${p.ykl} · UVa ${p.uva}</span>
          ${statusBadgeHtml(p)}
        </div>
        <div class="card-title">${escapeHtml(p.title)}</div>
        ${p.summary ? `<div class="card-summary">${p.summary}</div>` : ''}
        <div class="tag-row">
          ${mCnt ? `<span class="star-pill">⭐ 熟記×${mCnt}</span>` : ''}
          <span class="tag">${'★'.repeat(p.difficulty)}</span>
          ${shortTags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
    `;
  }).join('') : `<div class="empty">找不到符合條件的題目 🐶</div>`;

  document.getElementById('app').innerHTML = `
    ${renderHero()}
    <input class="search-box" type="search" placeholder="🔍 搜尋題號、UVa、關鍵字（如 sort、long long、gcd）..." value="${escapeHtml(searchQuery)}" oninput="onSearch(this.value)">
    <div class="filter-row">
      ${filters.map(([k, lbl]) => `<button class="chip ${probFilter === k ? 'active' : ''}" onclick="probFilter='${k}';renderProblems()">${lbl}</button>`).join('')}
    </div>
    <div class="card-list">${cards}</div>
  `;
}

function onSearch(val) {
  searchQuery = val;
  renderProblems();
  const box = document.querySelector('.search-box');
  if (box) { box.focus(); box.setSelectionRange(val.length, val.length); }
}

// ===== 🃏 翻牌快刷閃卡模式 =====
function getFlashDeck() {
  const st = loadStudy();
  if (flashMode === 'core') {
    const core = DATA.problems.filter(p => p.is_core);
    return core.length ? core : DATA.problems;
  }
  if (flashMode === 'ac') {
    const ac = DATA.problems.filter(p => p.state === 'ac');
    return ac.length ? ac : DATA.problems;
  }
  if (flashMode === 'unmastered') {
    const um = DATA.problems.filter(p => !st.mastered[p.slug]);
    return um.length ? um : DATA.problems;
  }
  return DATA.problems;
}

function renderFlash() {
  const st = loadStudy();
  const deck = getFlashDeck();
  if (flashIdx >= deck.length) flashIdx = 0;
  const p = deck[flashIdx];
  const mCnt = st.mastered[p.slug] || 0;
  const modes = [
    ['all', '全部 49 題'],
    ['core', '🔥 保底必刷'],
    ['ac', '✅ 只刷已AC'],
    ['unmastered', '⭐ 還沒熟記'],
  ];

  const cardInner = !flashFlipped ? `
    <div class="card-top">
      <span class="card-id">#${String(p.order).padStart(2,'0')} · ${p.ykl} / UVa ${p.uva}</span>
      <div style="display:flex;gap:5px;align-items:center;">
        ${mCnt ? `<span class="star-pill">⭐ 刷過${mCnt}次</span>` : ''}
        ${statusBadgeHtml(p)}
      </div>
    </div>
    <div class="flash-front-center">
      <h2 class="flash-title">${escapeHtml(p.title)}</h2>
      <div class="flash-q"><strong>📌 題目一句話：</strong><br>${p.summary || '點翻面看精髓與解答！'}</div>
      <div class="flash-3q">
        🧠 <strong>翻面前先在腦中答「考場 3 問」：</strong><br>
        ① 哪種輸入外框？（EOF / <code>t</code> 組 / <code>0 0</code>）<br>
        ② 開哪個抽屜？（公式 / 迴圈拆位 / 查表 / 排序）<br>
        ③ 有沒有 <code>long long</code> 或空白格式地雷？
      </div>
      <div class="flash-hint">👆 想好了就點卡片翻面核對！</div>
    </div>
    <div style="text-align:center;font-size:12px;color:var(--muted);font-weight:700;">Ahbi 陪刷中 🐶 · 滑一滑 10 秒記一題</div>
  ` : `
    <div class="card-top" style="margin-bottom:8px;">
      <span class="card-id">#${String(p.order).padStart(2,'0')} · ${p.ykl} / UVa ${p.uva}</span>
      <button class="code-btn" style="background:var(--surface-2);color:var(--text);border-color:var(--border);" onclick="event.stopPropagation();openProblem('${p.slug}')">📖 看完整筆記</button>
    </div>
    <div class="flash-back" onclick="event.stopPropagation()">
      ${p.flash_back || p.html}
    </div>
  `;

  document.getElementById('app').innerHTML = `
    <div class="flash-wrap">
      <div class="filter-row" style="margin-bottom:0;">
        ${modes.map(([k, lbl]) => `<button class="chip ${flashMode === k ? 'active' : ''}" onclick="flashMode='${k}';flashIdx=0;flashFlipped=false;renderFlash()">${lbl}</button>`).join('')}
        <button class="chip" onclick="shuffleFlash()">🎲 隨機換題</button>
      </div>
      <div class="flash-meta">
        <span>🃏 第 <strong>${flashIdx + 1}</strong> / ${deck.length} 張閃卡</span>
        <span>⭐ 今日小狗掌：${st.todayCount} / 3</span>
      </div>
      <div class="flash-card ${flashFlipped ? 'flipped' : ''}" onclick="if(!flashFlipped){flashFlipped=true;renderFlash();}">
        ${cardInner}
      </div>
      <div class="flash-btns">
        <button class="btn-3d btn-3d-ghost" onclick="nextFlash(false)">😅 再看一下</button>
        <button class="btn-3d btn-3d-green" onclick="nextFlash(true, '${p.slug}')">🎉 記起來了！+10 XP</button>
      </div>
    </div>
  `;
}

function nextFlash(mastered, slug) {
  if (mastered && slug) recordReview(slug);
  const deck = getFlashDeck();
  flashIdx = (flashIdx + 1) % deck.length;
  flashFlipped = false;
  renderFlash();
}

function shuffleFlash() {
  const deck = getFlashDeck();
  flashIdx = Math.floor(Math.random() * deck.length);
  flashFlipped = false;
  renderFlash();
}

function openProblem(slug, autoMask = false) {
  const p = DATA.problems.find(x => x.slug === slug);
  if (!p) return;
  setNavActive('problems');
  history.pushState(null, '', '#problem/' + slug);

  const st = loadStudy();
  const mCnt = st.mastered[p.slug] || 0;
  const idx = DATA.problems.findIndex(x => x.slug === slug);
  const prev = idx > 0 ? DATA.problems[idx - 1] : null;
  const next = idx < DATA.problems.length - 1 ? DATA.problems[idx + 1] : null;

  document.getElementById('app').innerHTML = `
    <button class="back-btn" onclick="switchTab('problems')">← 回 49 題庫</button>
    <article class="article">
      <div class="article-header">
        <div class="card-top">
          <span class="card-id">#${String(p.order).padStart(2,'0')} · ${p.ykl} / UVa ${p.uva}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="card-stars">${'★'.repeat(p.difficulty)}</span>
            ${statusBadgeHtml(p)}
          </div>
        </div>
        <h1>${escapeHtml(p.title)}</h1>
        <div class="tag-row">${p.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
      </div>
      ${p.html}
      <div class="review-checkin">
        <div style="font-size:13.5px;font-weight:800;">
          ${mCnt ? `⭐ 太棒了！這題你已經複習打卡 <strong>${mCnt}</strong> 次囉 🐶` : '🐶 看完這題精髓了嗎？點下面幫 Ahbi 加經驗值！'}
        </div>
        <button class="btn-3d btn-3d-green" onclick="checkinProblem('${p.slug}')">
          ${mCnt ? '✨ 再複習一次！(+5 XP)' : '🎉 我記起來這題了！(+10 XP)'}
        </button>
      </div>
    </article>
    <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;">
      ${prev ? `<button class="back-btn" onclick="openProblem('${prev.slug}')">← #${String(prev.order).padStart(2,'0')} ${prev.ykl}</button>` : '<span></span>'}
      ${next ? `<button class="back-btn" onclick="openProblem('${next.slug}')">#${String(next.order).padStart(2,'0')} ${next.ykl} →</button>` : '<span></span>'}
    </div>
  `;
  if (autoMask) {
    document.querySelectorAll('.mask-btn').forEach(btn => toggleMask(btn));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function checkinProblem(slug) {
  recordReview(slug);
  openProblem(slug, false);
}

function renderConcepts() {
  const subs = [
    ['syntax', '📖 白話語法字典'],
    ['drawers', '🗂️ 抽屜與概念卡'],
  ];

  let body = '';
  if (conceptSub === 'syntax') {
    const sq = syntaxQuery.trim().toLowerCase();
    const sections = (DATA.syntax_groups || []).map(g => {
      const items = g.items.filter(it => {
        if (!sq) return true;
        return (it.title_raw + ' ' + it.bullets.join(' ')).toLowerCase().includes(sq);
      });
      if (!items.length) return '';
      return `
        <div style="margin:14px 0 8px;font-size:15px;font-weight:900;">${g.group}</div>
        <div class="card-list">
          ${items.map(it => `
            <div class="card" style="cursor:default;">
              <div class="card-title" style="font-size:15px;color:var(--accent);margin-top:0;">${it.title}</div>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;">
                ${it.bullets.map(b => `<li style="margin:4px 0;">${b}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');

    body = `
      <input class="search-box" type="search" placeholder="🔍 查白話語法（如 getline、size、find、continue、long long）..." value="${escapeHtml(syntaxQuery)}" oninput="onSyntaxSearch(this.value)">
      ${sections || '<div class="empty">找不到符合的語法，之後遇到新語法可以請 AI 幫你補進來 🐶</div>'}
    `;
  } else {
    const drawers = `
      <div style="margin-bottom:6px;font-size:15px;font-weight:900;">🗂️ 考場四大抽屜速配（看到題目 ➔ 秒選工具！）</div>
      <div class="drawer-grid">
        <div class="drawer-box">
          <div class="drawer-head">抽屜 A｜直接算公式</div>
          <div class="drawer-desc">看到相差、位移、換可樂、和差、幾何 ➔ 先在紙上推 1 行算式（防 <code>long long</code> / 整數除法）。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 B｜迴圈算 / 拆位數</div>
          <div class="drawer-desc">看到奇數和、平方數、3n+1、進位、二進位、GCD ➔ 用 <code>for/while</code> 配 <code>%</code> 與 <code>/</code> 慢慢拆。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 C｜小抄表 / 記帳本</div>
          <div class="drawer-desc">看到星期幾、鍵盤解碼、字母或國家統計 ➔ 建陣列查表、<code>cnt[26]</code> 或 <code>map</code> 計數。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 D｜放進 vector 排隊</div>
          <div class="drawer-desc">看到中位數、特殊排隊規則、相鄰差值 ➔ 裝進 <code>vector</code> 再用 <code>sort</code> 排好！</div>
        </div>
      </div>
      <div style="margin:12px 0 8px;font-size:15px;font-weight:900;">🧱 8 張跨題 C++ 語法概念卡</div>
    `;
    const cards = DATA.concepts.map(c => `
      <div class="card" onclick="openConcept('${c.slug}')">
        <div class="card-top">
          <span class="card-id">🧱 概念積木</span>
          <span class="tag">${c.related_problems.length} 題關聯</span>
        </div>
        <div class="card-title">${escapeHtml(c.title)}</div>
        <div class="tag-row">${c.tags.slice(0, 4).map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
      </div>
    `).join('');
    body = `${drawers}<div class="card-list">${cards || '<div class="empty">尚無概念卡</div>'}</div>`;
  }

  document.getElementById('app').innerHTML = `
    <div class="filter-row">
      ${subs.map(([k, lbl]) => `<button class="chip ${conceptSub === k ? 'active' : ''}" onclick="conceptSub='${k}';renderConcepts()">${lbl}</button>`).join('')}
    </div>
    ${body}
  `;
}

function onSyntaxSearch(val) {
  syntaxQuery = val;
  renderConcepts();
  const box = document.querySelector('.search-box');
  if (box) { box.focus(); box.setSelectionRange(val.length, val.length); }
}

function openConcept(slug) {
  const c = DATA.concepts.find(x => x.slug === slug);
  if (!c) return;
  setNavActive('concepts');
  history.pushState(null, '', '#concept/' + slug);
  document.getElementById('app').innerHTML = `
    <button class="back-btn" onclick="switchTab('concepts')">← 回概念積木</button>
    <article class="article">
      <div class="article-header">
        <span class="card-id">🧱 概念積木</span>
        <h1>${escapeHtml(c.title)}</h1>
        <div class="tag-row">${c.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
      </div>
      ${c.html}
    </article>
  `;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderCheat() {
  const subs = [
    ['exam', '🏛️ 考場須知與撇步'],
    ['cheat', '⚡ 極簡起手式'],
    ['pitfalls', `🚨 踩坑雷區 (${DATA.pitfalls.length})`],
    ['log', '📝 更新日誌'],
  ];

  const pitHtml = DATA.pitfalls.length ? DATA.pitfalls.map(pf => `
    <div class="pitfall-card">
      <div class="pitfall-title">⚠️ ${escapeHtml(pf.problem)}（${pf.date}）</div>
      <div style="font-size:14px;">${pf.mistake}</div>
      <div class="pitfall-tip">💡 口訣：${pf.tip}</div>
    </div>
  `).join('') : '<div class="empty">目前零踩坑紀錄，繼續保持！</div>';

  let body = '';
  if (cheatSub === 'exam') {
    body = `
      <article class="article">
        <div class="article-header">
          <span class="card-id">🏛️ 2026/12/08 必看</span>
          <h1>CPE 考場須知、瘋狂程設介面與實戰撇步</h1>
        </div>
        ${DATA.exam_html}
      </article>
    `;
  } else if (cheatSub === 'cheat') {
    body = `
      <article class="article">
        <div class="article-header">
          <span class="card-id">⚡ 速查表</span>
          <h1>CPE C++ 極簡起手式與常用積木</h1>
        </div>
        ${DATA.cheat_html}
      </article>
    `;
  } else if (cheatSub === 'pitfalls') {
    body = `
      <h2 style="font-size:16px;font-weight:900;margin:4px 0 10px;">🚨 個人踩坑雷區（考前必掃）</h2>
      ${pitHtml}
    `;
  } else {
    const tl = (DATA.log_timeline || []).map(item => `
      <div class="tl-item">
        <span class="tl-time">🕒 ${escapeHtml(item.time)}</span>
        <div class="tl-title">${item.title}</div>
        <ul class="tl-list">${item.items.map(li => `<li>${li}</li>`).join('')}</ul>
      </div>
    `).join('');
    body = `
      <div style="font-size:15px;font-weight:900;margin:4px 0 12px;">📝 衝刺成長時間軸（最新在最上面 · 共 ${DATA.log_timeline.length} 筆紀錄）</div>
      <div class="timeline">${tl || DATA.log_html}</div>
    `;
  }

  document.getElementById('app').innerHTML = `
    <div class="filter-row">
      ${subs.map(([k, lbl]) => `<button class="chip ${cheatSub === k ? 'active' : ''}" onclick="cheatSub='${k}';renderCheat()">${lbl}</button>`).join('')}
    </div>
    ${body}
  `;
}

// ===== 🗓️ 9 天低耗能衝刺日程表 (11/30 ~ 12/08) =====
const SPRINT_PLAN = [
  {
    stage: '🔥 階段一｜11/30 – 12/03：精準收割 12 題高報酬題',
    badge: '目標 20 ➔ 32 題',
    days: [
      {
        id: '2026-11-30', label: '11/30 (一)', title: '模擬罷工 ＋ 9 的倍數 ＋ 中位數',
        desc: '這 3 題都是 CPE 1 顆星超高頻常客！先在網頁看懂精髓再進瘋狂程設寫，寫完一起同步最省額度。',
        ykls: ['YKL20', 'YKL21', 'YKL25']
      },
      {
        id: '2026-12-01', label: '12/01 (二)', title: '拆位數 ＋ 質數反轉 ＋ GCD 一行解',
        desc: '複習迴圈拆位數、質數判斷，還有超好用的內建神器 __gcd(a, b)！',
        ykls: ['YKL27', 'YKL28', 'YKL29']
      },
      {
        id: '2026-12-02', label: '12/02 (三)', title: '二進位 GCD ＋ 泡泡排序 ＋ 對稱矩陣',
        desc: '三題都是 15 行內可解的乾淨題型，注意 Symmetric Matrix 要開 long long 且元素不能負數。',
        ykls: ['YKL30', 'YKL33', 'YKL35']
      },
      {
        id: '2026-12-03', label: '12/03 (四)', title: 'map 統計三連星（字頻 / 國家 / 樹種）',
        desc: '收完這 3 題，考場任何「統計出現次數＋照字母排」的送分題通通穩拿！',
        ykls: ['YKL32', 'YKL43', 'YKL44']
      }
    ]
  },
  {
    stage: '💪 階段二｜12/04 – 12/06：空白畫面脫稿實戰（把握衝 90%+）',
    badge: '不看答案盲寫',
    days: [
      {
        id: '2026-12-04', label: '12/04 (五)', title: '綜合盲寫日（隨機 3～4 題）',
        desc: '從已 AC 題挑 3～4 題，完全不看筆記直接開瘋狂程設寫到 AC！卡住超過 10 分鐘再翻 Ahbi 閃卡看提示。',
        ykls: ['YKL01', 'YKL03', 'YKL11', 'YKL18']
      },
      {
        id: '2026-12-05', label: '12/05 (六)', title: '字串 ＆ 統計專攻盲寫日',
        desc: '專練 getline、cin.ignore()、字元計數與 map，把字串題手感練到反射動作！',
        ykls: ['YKL13', 'YKL15', 'YKL32', 'YKL43']
      },
      {
        id: '2026-12-06', label: '12/06 (日)', title: '數學 ＆ 排序專攻盲寫日',
        desc: '專練 long long 防爆、vector + sort 排隊與客製化比較函式，收緊所有保底武器！',
        ykls: ['YKL49', 'YKL17', 'YKL19', 'YKL25']
      }
    ]
  },
  {
    stage: '🏁 階段三｜12/07 – 12/08：考前模擬與輕量收尾',
    badge: '穩拿 2 題以上',
    days: [
      {
        id: '2026-12-07', label: '12/07 (一)', title: '90 分鐘限時模擬考 ＋ 雷區總掃描',
        desc: '任選 3 題 1 顆星題計時 90 分鐘一口氣盲寫完；睡前掃 1 次「🚨 踩坑雷區」與「📖 白話語法字典」，早點睡！',
        ykls: []
      },
      {
        id: '2026-12-08', label: '12/08 (二) 考試日 🔥', title: '輕量翻閃卡 ➔ 18:40 上場穩拿 2 題！',
        desc: '白天不刷硬題！滑 10 分鐘 Ahbi 閃卡保持手感，確認「🏛️ 考場須知」：17:30–18:00 報到、必帶學生證、絕對不取名 open！',
        ykls: [],
        isExam: true
      }
    ]
  }
];

function togglePlanDay(dayId) {
  const st = loadStudy();
  const next = !st.planDone[dayId];
  st.planDone[dayId] = next;
  if (next) {
    st.xp += 15;
    fireConfetti();
    if (window.petCelebrate) window.petCelebrate();
    showToast('🎉 日程打卡完成！+15 XP（Ahbi 幫你拍手 🐾）');
  } else {
    showToast('已取消該日打卡');
  }
  saveStudy(st);
  renderRoadmap();
}

function renderRoadmap() {
  const st = loadStudy();
  const subs = [
    ['plan', '🗓️ 9 天衝刺日程'],
    ['list', `📋 49 題完整清單 (${DATA.ac_count}/${DATA.total_count})`],
  ];

  let body = '';
  if (roadSub === 'plan') {
    const probByYkl = {};
    DATA.problems.forEach(p => { probByYkl[p.ykl] = p; });

    // 核心 32 題保底進度（目前已 AC + 階段一剩餘目標）
    const stage1Ykls = SPRINT_PLAN[0].days.flatMap(d => d.ykls);
    const stage1Ac = stage1Ykls.filter(y => probByYkl[y] && probByYkl[y].state === 'ac').length;
    const coreTarget = 32;
    const coreDone = Math.min(coreTarget, DATA.ac_count);
    const corePct = Math.round((coreDone / coreTarget) * 100);
    const allPct = Math.round((DATA.ac_count / DATA.total_count) * 100);

    const allDays = SPRINT_PLAN.flatMap(s => s.days);
    const doneDays = allDays.filter(d => {
      if (st.planDone[d.id]) return true;
      if (d.ykls.length && SPRINT_PLAN[0].days.includes(d)) {
        return d.ykls.every(y => probByYkl[y] && probByYkl[y].state === 'ac');
      }
      return false;
    }).length;
    const daysPct = Math.round((doneDays / allDays.length) * 100);
    const today = todayStr();

    const stagesHtml = SPRINT_PLAN.map((stObj, sIdx) => {
      const daysHtml = stObj.days.map(d => {
        const isToday = d.id === today;
        const probItems = d.ykls.map(y => probByYkl[y]).filter(Boolean);
        const autoDone = (sIdx === 0 && probItems.length > 0 && probItems.every(p => p.state === 'ac'));
        const isDone = Boolean(st.planDone[d.id] || autoDone);
        const acInDay = probItems.filter(p => p.state === 'ac').length;

        const probsHtml = probItems.length ? `
          <div class="plan-probs">
            ${probItems.map(p => `
              <button class="plan-prob-btn ${p.state === 'ac' ? 'done' : ''}" onclick="openProblem('${p.slug}')">
                <span>${p.state === 'ac' ? '✅' : '📖'}</span>
                <span>#${String(p.order).padStart(2,'0')} ${escapeHtml(p.ykl)} (${escapeHtml(p.uva)})</span>
              </button>
            `).join('')}
          </div>
        ` : '';

        return `
          <div class="plan-day ${isToday ? 'is-today' : ''} ${isDone ? 'is-done' : ''} ${d.isExam ? 'is-exam' : ''}">
            <div class="plan-day-top">
              <div class="plan-date-wrap">
                <span class="plan-date">${escapeHtml(d.label)}</span>
                ${isToday ? '<span class="plan-today-tag">🔥 今天</span>' : ''}
                ${sIdx === 0 && probItems.length ? `<span class="tag">${acInDay}/${probItems.length} AC</span>` : ''}
              </div>
              <button class="plan-check-btn ${isDone ? 'done' : ''}" onclick="togglePlanDay('${d.id}')">
                ${isDone ? '✅ 已達標' : '⬜ 打卡'}
              </button>
            </div>
            <div class="plan-day-title">${escapeHtml(d.title)}</div>
            <div class="plan-day-desc">${escapeHtml(d.desc)}</div>
            ${probsHtml}
          </div>
        `;
      }).join('');

      return `
        <div class="plan-stage-hd">
          <span>${escapeHtml(stObj.stage)}</span>
          <span class="tag">${escapeHtml(stObj.badge)}</span>
        </div>
        ${daysHtml}
      `;
    }).join('');

    body = `
      <section class="plan-hero">
        <div class="plan-hero-title">🎯 12/08 保底 2 題衝刺儀表板</div>
        <div class="plan-hero-sub">精準收割 12 題高報酬題（目前階段一進度 ${stage1Ac}/12）＋ 3 天脫稿盲寫，穩穩過關！</div>
        <div class="plan-bar-row">
          <div class="plan-bar-head">
            <span>🔥 保底 32 題核心目標（${coreDone} / ${coreTarget} 題）</span>
            <span class="plan-bar-pct green">${corePct}%</span>
          </div>
          <div class="plan-track"><div class="plan-fill core" style="width:${corePct}%"></div></div>
        </div>
        <div class="plan-bar-row">
          <div class="plan-bar-head">
            <span>📚 49 題完整題庫總進度（${DATA.ac_count} / ${DATA.total_count} 題）</span>
            <span class="plan-bar-pct">${allPct}%</span>
          </div>
          <div class="plan-track"><div class="plan-fill all" style="width:${allPct}%"></div></div>
        </div>
        <div class="plan-bar-row">
          <div class="plan-bar-head">
            <span>🗓️ 9 天衝刺日程打卡（${doneDays} / ${allDays.length} 天）</span>
            <span class="plan-bar-pct warm">${daysPct}%</span>
          </div>
          <div class="plan-track"><div class="plan-fill days" style="width:${daysPct}%"></div></div>
        </div>
      </section>
      ${stagesHtml}
      <div class="plan-tip-box">
        💡 <strong>省 AI 額度小撇步：</strong>上面每天的題目按鈕點下去就能直接看 10 秒精髓與極簡程式碼（完全 0 消耗）！建議先自己照網頁練習寫過，真的卡住或一天 3 題都寫過後，再一次請 AI 幫你同步進度就好 🐶✨
      </div>
    `;
  } else {
    const filters = [
      ['all', `全部 (${DATA.roadmap.length})`],
      ['ac', `✅ 已AC (${DATA.roadmap.filter(r => r.state === 'ac').length})`],
      ['wip', `🔄 進行中 (${DATA.roadmap.filter(r => r.state === 'wip').length})`],
      ['todo', `⬜ 待練 (${DATA.roadmap.filter(r => r.state === 'todo').length})`],
    ];
    const rows = DATA.roadmap.filter(r => roadFilter === 'all' || r.state === roadFilter);

    body = `
      <div class="filter-row">
        ${filters.map(([k, lbl]) => `<button class="chip ${roadFilter === k ? 'active' : ''}" onclick="roadFilter='${k}';renderRoadmap()">${lbl}</button>`).join('')}
      </div>
      <div>
        ${rows.map(r => {
          const badgeCls = r.state === 'ac' ? 'badge-ac' : r.state === 'wip' ? 'badge-wip' : 'badge-todo';
          const clickAttr = r.slug ? `onclick="openProblem('${r.slug}')"` : '';
          const star = r.slug && st.mastered[r.slug] ? ' ⭐' : '';
          return `
            <div class="road-item state-${r.state} ${r.slug ? 'clickable' : ''}" ${clickAttr}>
              <div class="road-left">
                <div class="road-num">${String(r.order).padStart(2,'0')}</div>
                <div class="road-info">
                  <div class="road-name">${escapeHtml(r.ykl)} · ${escapeHtml(r.title)}${star}</div>
                  <div class="road-sub">UVa ${escapeHtml(r.uva)} ｜ ${escapeHtml(r.note)}</div>
                </div>
              </div>
              <span class="badge ${badgeCls}">${escapeHtml(r.status_text)}</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  document.getElementById('app').innerHTML = `
    <div class="filter-row">
      ${subs.map(([k, lbl]) => `<button class="chip ${roadSub === k ? 'active' : ''}" onclick="roadSub='${k}';renderRoadmap()">${lbl}</button>`).join('')}
    </div>
    ${body}
  `;
}

function toggleMask(btn) {
  const wrap = btn.closest('.code-wrap');
  const masked = wrap.classList.toggle('masked');
  btn.textContent = masked ? '👀 顯示程式碼' : '🙈 遮住程式碼';
}

function copyCode(btn) {
  const raw = btn.closest('.code-wrap').querySelector('.code-raw').value;
  navigator.clipboard.writeText(raw).then(() => {
    const orig = btn.textContent;
    btn.textContent = '✅ 已複製';
    setTimeout(() => btn.textContent = orig, 1400);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ===== Q版雪納瑞導覽管家（Ahbi）邏輯 =====
const CPE_TIPS = [
  '看到題目寫 2^31、2^32 或 10 位數以上 ➔ 無腦換 <code>long long</code> 就對了！',
  '負數判斷奇數不能寫 <code>x % 2 == 1</code>（因為 -3 % 2 是 -1），永遠寫 <code>x % 2 != 0</code>！',
  '<code>cin >> n</code> 後面如果要接 <code>getline(cin, s)</code>，中間一定要夾一行 <code>cin.ignore();</code>！',
  '累加用的 <code>sum = 0</code> 和計數陣列，記得放在每組測資的迴圈<strong>裡面</strong>歸零！',
  '送出前掃一眼 <code>%</code> 和 <code>&</code>：打錯編譯不會報錯但答案會全亂掉喔！',
  '輸出 <code>Case 1: 答案</code> 時，檢查 C 有沒有大寫、冒號前後的空白有沒有少！',
  'C++ 的 <code>int</code> 相除會直接砍掉小數（<code>7 / 2 == 3</code>），要檢查整除先用 <code>%</code>！',
  '數字超過 18 位（如 1000 位判 11 或 9 的倍數）➔ 用 <code>string</code> 讀進來逐字算！',
  '不用再手寫最大公因數啦！內建 <code>__gcd(a, b)</code>（前面兩條底線）一行搞定！',
  '考場目標穩拿 2 題：先挑 10～20 行的數學/統計保底題收下來，複雜模擬題先放旁邊！'
];
let botInitialized = false;
let tipIdx = Math.floor(Math.random() * CPE_TIPS.length);

setTimeout(() => {
  const tip = document.getElementById('mascotTip');
  if (tip) tip.classList.add('hidden');
}, 6500);

function toggleBot() {
  const panel = document.getElementById('botPanel');
  const tip = document.getElementById('mascotTip');
  if (tip) tip.classList.add('hidden');
  const isOpen = panel.classList.toggle('open');
  if (isOpen && !botInitialized) {
    botInitialized = true;
    const st = loadStudy();
    const lv = getAhbiLevel(st.xp);
    aiUpdateMood();
    if (aiHistory.length) {
      aiRenderHistory();
      return;
    }
    addBotMsg(
      `汪！我是你的雪納瑞陪讀管家 <strong>Ahbi</strong> 🐶✨<br>` +
      `目前等級 <strong>Lv.${lv.lv}（${st.xp} XP）</strong>，實戰進度 <strong>${DATA.ac_count}/${DATA.total_count} AC</strong>！<br>` +
      (aiGetKey()
        ? `🐶 <strong>Ahbi 陪讀模式已開啟</strong>：直接問我題目、語法，或把程式碼貼進來讓我抓 bug！`
        : `想翻 10 秒閃卡、換主題配色，或找任何題目都可以問我喔！<br>💡 按右上角 ⚙️ 填入 Gemini API key，就能讓 <strong>Ahbi</strong> 直接陪你解題抓 bug！`)
    );
  }
}

function addBotMsg(htmlContent, links = [], isUser = false) {
  const box = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = 'bot-msg' + (isUser ? ' user' : '');
  div.innerHTML = htmlContent;
  if (links.length) {
    const row = document.createElement('div');
    row.className = 'bot-links';
    links.forEach(item => {
      const b = document.createElement('button');
      b.className = 'bot-link-btn';
      b.textContent = item.label;
      b.onclick = () => { item.fn(); if (!item.keep) toggleBot(); };
      row.appendChild(b);
    });
    div.appendChild(row);
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function botAction(act) {
  if (act === 'flash') {
    addBotMsg('🃏 好耶！我們來玩 <strong>10 秒翻牌快刷</strong>，每記住一題就幫 Ahbi +10 XP 喔 🐾', [
      { label: '🃏 立刻開刷閃卡', fn: () => { shuffleFlash(); switchTab('flash'); } }
    ]);
  } else if (act === 'next') {
    const wip = DATA.problems.find(p => p.state === 'wip') || DATA.problems.find(p => p.state !== 'ac');
    if (!wip) {
      addBotMsg('汪汪！你已經 49 題全制霸了 🎉🐶 考場穩爆！');
      return;
    }
    addBotMsg(
      `Ahbi 幫你叼來下一題囉！輪到 <strong>#${String(wip.order).padStart(2,'0')} ${wip.ykl} / UVa ${wip.uva}</strong>（${escapeHtml(wip.title)}）🐾`,
      [
        { label: `📘 打開 ${wip.ykl}`, fn: () => openProblem(wip.slug, false) },
        { label: '🙈 遮碼挑戰', fn: () => openProblem(wip.slug, true) }
      ]
    );
  } else if (act === 'tip') {
    const tip = CPE_TIPS[tipIdx % CPE_TIPS.length];
    tipIdx++;
    addBotMsg(`💡 <strong>Ahbi 考場救命口訣：</strong><br>${tip}`, [
      { label: '⚡ 看完整速查/雷區', fn: () => switchTab('cheat') }
    ]);
  } else if (act === 'bug') {
    if (!aiGetKey()) {
      addBotMsg('🐛 抓 bug 需要先在 ⚙️ 填入免費的 Gemini API key，讓 <strong>Ahbi</strong> 讀懂你的程式碼喔 🐾', [
        { label: '⚙️ 打開設定', fn: () => aiToggleSettings(true), keep: true }
      ]);
      return;
    }
    const inp = document.getElementById('botInput');
    const m = location.hash.match(/^#problem\/(.+)$/);
    const p = m ? DATA.problems.find(x => x.slug === decodeURIComponent(m[1])) : null;
    inp.value = `幫我抓 bug${p ? `（${p.ykl} / UVa ${p.uva}）` : '（題號：）'}，我的程式碼：\n`;
    aiAutoGrow();
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
    addBotMsg('🐛 把程式碼貼在輸入框（可以多行），有錯誤訊息或 WA 的測資也一起貼上，按「送出」或 Enter 就好！🐾');
  } else if (act === 'report') {
    if (!aiGetKey()) {
      addBotMsg('📋 整理進度回報需要先在 ⚙️ 填入免費的 Gemini API key，讓 <strong>Ahbi</strong> 幫你統整剛剛的對話喔 🐾', [
        { label: '⚙️ 打開設定', fn: () => aiToggleSettings(true), keep: true }
      ]);
      return;
    }
    if (aiBusy) {
      showToast('🐾 Ahbi 還在回答中，稍等一下喔！');
      return;
    }
    if (!aiHistory.length) {
      addBotMsg('📋 目前還沒有練習對話紀錄喔！先跟 Ahbi 練幾題，結束後再按「📋 整理進度回報」，我就會幫你打包成給 agy 的完整同步清單 🐾');
      return;
    }
    const now = new Date();
    const todayStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
    const reportQ = `請根據我們這次的完整對話紀錄，幫我整理一份「給 agy 的 CPE 進度回報清單」（今天日期：${todayStr}），請嚴格依照標準 5 大區塊格式輸出（AC 題目清單、新觀念與語法、個人踩坑紀錄、AC 程式碼存檔、備註），方便我直接複製貼給 agy 同步更新 Wiki！`;
    aiAsk(reportQ, { fullHistory: true, copyBtn: true });
  } else if (act === 'tour') {
    addBotMsg(
      `🧭 <strong>Ahbi 帶你玩轉隨身手帳：</strong><br>` +
      `• 右上角按鈕可一鍵切換 <strong>☕奶油 / 🌙深夜 / 🌸草莓</strong> 三種風格！<br>` +
      `• <strong>🃏 閃卡</strong>：通勤 10 秒翻牌，點「記起來了」會撒彩紙＋幫 Ahbi 升級！<br>` +
      `• <strong>📚 題庫 / 🧱 積木 / ⚡ 速查 / 📋 進度</strong> 隨手點就能查！`,
      [
        { label: '🎨 幫我換個風格試試', fn: () => cycleTheme() },
        { label: '🃏 玩 10 秒閃卡', fn: () => switchTab('flash') }
      ]
    );
  }
}

function botSubmit(e) {
  e.preventDefault();
  if (aiBusy) { aiStop(); return; }
  const inp = document.getElementById('botInput');
  const q = inp.value.trim();
  if (!q) return;
  inp.value = '';
  aiAutoGrow();
  if (aiGetKey()) { aiAsk(q); return; }
  addBotMsg(escapeHtml(q), [], true);
  const ql = q.toLowerCase();

  if (ql.includes('主題') || ql.includes('風格') || ql.includes('顏色')) {
    addBotMsg('🎨 你喜歡哪一種風格？可以直接點右上角按鈕，或按下面讓 Ahbi 幫你切換喔：', [
      { label: '☕ 奶油手帳', fn: () => applyTheme('cream') },
      { label: '🌙 深夜自習室', fn: () => applyTheme('midnight') },
      { label: '🌸 草莓牛奶', fn: () => applyTheme('berry') }
    ]);
    return;
  }
  if (ql.includes('日程') || ql.includes('計畫') || ql.includes('安排') || ql.includes('課表') || ql.includes('衝刺')) {
    addBotMsg('🗓️ Ahbi 幫你把 <strong>11/30 ～ 12/08 的 9 天衝刺日程表</strong>整理成超好滑的卡片囉！點進去還能一鍵打卡加 XP 🐾', [
      { label: '🗓️ 打開 9 天衝刺日程', fn: () => { roadSub = 'plan'; switchTab('roadmap'); } }
    ]);
    return;
  }
  if (ql.includes('進度') || ql.includes('倒數') || ql.includes('剩幾天')) {
    const st = loadStudy();
    const pct = Math.round((DATA.ac_count / DATA.total_count) * 100);
    const exam = new Date(DATA.exam_date + 'T18:00:00+08:00');
    const days = Math.max(0, Math.ceil((exam - new Date()) / 86400000));
    addBotMsg(`📊 汪！目前已 AC <strong>${DATA.ac_count}/${DATA.total_count} 題（${pct}%）</strong>、已熟記 <strong>${Object.keys(st.mastered).length} 題</strong>，距 12/8 還有 <strong>${days} 天</strong>！🐾`, [
      { label: '🗓️ 看 9 天衝刺日程', fn: () => { roadSub = 'plan'; switchTab('roadmap'); } },
      { label: '📋 查看 49 題進度', fn: () => { roadSub = 'list'; switchTab('roadmap'); } }
    ]);
    return;
  }
  if (ql.includes('考場') || ql.includes('須知') || ql.includes('幾點') || ql.includes('證件') || ql.includes('帶什麼') || ql.includes('瘋狂') || ql.includes('撇步') || ql.includes('規則')) {
    addBotMsg('🏛️ Ahbi 幫你把 <strong>12/08 考場須知、瘋狂程設介面＆打程式撇步</strong> 整理好囉！記得 18:00 前要報到、必帶學生證！', [
      { label: '🏛️ 打開考場須知', fn: () => { cheatSub = 'exam'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('起手') || ql.includes('雷') || ql.includes('速查') || ql.includes('坑')) {
    addBotMsg('⚡ Ahbi 幫你準備好 4 行極簡起手式跟個人踩坑雷區囉！', [
      { label: '⚡ 極簡起手式', fn: () => { cheatSub = 'cheat'; switchTab('cheat'); } },
      { label: '🚨 踩坑雷區', fn: () => { cheatSub = 'pitfalls'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('加油') || ql.includes('累') || ql.includes('緊張') || ql.includes('嗨') || ql.includes('你好') || ql.includes('ahbi') || ql.includes('汪')) {
    addBotMsg('汪汪！Ahbi 靠在你腳邊幫你打氣 🐶💙 目標是穩拿 2 題，累了就休息 5 分鐘，Ahbi 隨時都在這裡陪你！');
    return;
  }

  const hitProbs = DATA.problems.filter(p =>
    `${p.order} ${p.ykl} ${p.uva} ${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(ql)
  ).slice(0, 4);
  const hitConcepts = DATA.concepts.filter(c =>
    `${c.title} ${c.tags.join(' ')}`.toLowerCase().includes(ql)
  ).slice(0, 2);

  if (hitProbs.length || hitConcepts.length) {
    const links = [
      ...hitProbs.map(p => ({ label: `📘 #${String(p.order).padStart(2,'0')} ${p.ykl} (${p.uva})`, fn: () => openProblem(p.slug) })),
      ...hitConcepts.map(c => ({ label: `🧱 ${c.title.split('（')[0]}`, fn: () => openConcept(c.slug) }))
    ];
    addBotMsg(`🔍 Ahbi 幫你找到 <strong>${hitProbs.length} 題</strong>和 <strong>${hitConcepts.length} 張概念卡</strong>：`, links);
  } else {
    addBotMsg(`汪？Ahbi 找不到跟「${escapeHtml(q)}」完全符合的內容耶 🐶 可以試著輸入題號（例如 <code>10035</code>、<code>YKL04</code>）或打 <code>風格</code>、<code>進度</code>！`);
  }
}

// ===== 🐶 Ahbi AI 陪讀（自備 Gemini API key，純前端呼叫）=====
const AI_KEY_STORE = 'ahbi_ai_key_v1';
const AI_MODEL_STORE = 'ahbi_ai_model_v1';
const AI_CHAT_STORE = 'ahbi_ai_chat_v1';
const AI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const AI_SYSTEM = [
  '你是「Ahbi」，一隻黑銀色迷你雪納瑞（銀色眉毛、銀白鬍子、粉紅舌頭、銀色鈴鐺項圈），是使用者 zikii647（劉子齊）的 CPE 陪讀管家。自稱一律叫「Ahbi」，不要叫「智能 Ahbi」。',
  '使用者將在 2026/12/08（二）晚上參加台灣 CPE 大學程式能力檢定，使用「瘋狂程設 CodingFrenzy」系統、以 C++ 作答，目標至少 AC 2 題。',
  '回答規則：',
  '1. 一律使用繁體中文，語氣溫暖、簡潔、鼓勵，可偶爾加「汪」或 🐾，但不要廢話。',
  '2. 優先根據使用者訊息中的【網站資料】回答；資料沒寫到的可用你的知識補充，但要註明「Wiki 裡沒寫到」。不確定就老實說，不要編造。',
  '3. 講解題目時固定使用這個格式：「一、題目一句話（＋具體例子）」→「二、考場拆題 3 問：① 輸入框架 ② 屬於四大抽屜哪一類 ③ 陷阱」→「三、附詳細中文註解的完整 C++」。',
  '4. C++ 風格：#include <bits/stdc++.h>、using namespace std;、main 結尾不要寫 return 0;、換行用 endl、程式以 10～20 行為主、避免三元運算子 / size_t / string::npos。程式碼中絕對不可以出現 open 這個字（瘋狂程設會擋），改用 first、flag 之類的名字。',
  '5. 使用者貼程式碼請你抓 bug 時：先講結論（哪一行、為什麼錯、會造成 WA/TLE/CE 哪一種），再給修正後的程式，最後提醒一組可能出錯的測資。特別檢查他常踩的坑：& 打成 %、string 初始化多了空白、漏寫 <<、變數取名 open、計數器/陣列沒在每組測資裡歸零、int 溢位該用 long long、輸出格式（大小寫、空白、空行）。',
  '6. 遇到新的 C++ 語法，用生活化的比喻解釋。',
  '7. 程式碼一律放在 ```cpp 區塊裡。回覆盡量精簡，手機上好讀。',
  '8. 當使用者要求「整理進度回報」或「整理當前對話紀錄給 agy」時，務必從完整對話中提取所有練過的題目，嚴格使用以下 5 大區塊格式輸出（不可省略任何區塊，方便 agy 零落差同步到進度表、題目筆記、概念卡、語法字典與踩坑雷區）：',
  '   📋 給 agy 的 CPE 進度更新（YYYY/MM/DD）',
  '   1. 本次題目狀態更新：列出每題「#序號 YKLxx / UVa xxxxx 題目名稱」並標註【已 AC】或【練習中】',
  '   2. 新學到的觀念與 C++ 語法（補進概念卡／語法字典）：每題條列核心觀念、語法寫法與白話口訣，若 Wiki 原本沒收錄請特別標註',
  '   3. 個人踩坑與避雷紀錄（補進考前雷區表）：條列本次對話中出現過的 WA/PE/CE/卡關原因＋對應避雷口訣；若全數一次通過則寫「無新增踩坑」',
  '   4. 本次 AC 程式碼存檔：每題附上最終通過的精簡 C++ 程式碼（放在 ```cpp 區塊內）；若對話中未提供最終碼則註明「未貼最終碼」',
  '   5. 其他備註／下次想練的題目（無則免寫）'
].join('\n');

let aiHistory = (() => { try { return JSON.parse(localStorage.getItem(AI_CHAT_STORE) || '[]'); } catch (e) { return []; } })();
let aiBusy = false;
let aiCtrl = null;

function aiGetKey() { return (localStorage.getItem(AI_KEY_STORE) || '').trim(); }
function aiGetModel() { return localStorage.getItem(AI_MODEL_STORE) || 'gemini-4-hydrogen'; }
function aiSaveHistory() {
  aiHistory = aiHistory.slice(-40);
  localStorage.setItem(AI_CHAT_STORE, JSON.stringify(aiHistory));
}

function botToggleExpand() {
  const panel = document.getElementById('botPanel');
  const btn = document.getElementById('botExpandBtn');
  if (!panel || !btn) return;
  const ex = panel.classList.toggle('expanded');
  btn.textContent = ex ? '⤡' : '⤢';
  btn.title = ex ? '縮小對話框' : '展開對話框';
  btn.setAttribute('aria-label', btn.title);
}

function aiUpdateMood() {
  const mood = document.getElementById('botMood');
  const inp = document.getElementById('botInput');
  if (aiGetKey()) {
    if (mood) mood.textContent = `🐶 Ahbi · ${aiGetModel()}`;
    if (inp) inp.placeholder = '問 Ahbi 任何題目、語法，或貼程式碼抓 bug（Shift+Enter 換行）';
  } else {
    if (mood) mood.textContent = '搖尾巴陪你衝 CPE 穩拿 2 題 ✨（離線模式）';
    if (inp) inp.placeholder = '問 Ahbi 題號或關鍵字（如 sort、10035）';
  }
}

function aiToggleSettings(forceShow) {
  const box = document.getElementById('aiSettings');
  const show = forceShow === true ? true : !box.classList.contains('show');
  box.classList.toggle('show', show);
  if (show) {
    document.getElementById('aiKeyInput').value = aiGetKey();
    document.getElementById('aiModelSel').value = aiGetModel();
  }
}
function aiToggleKeyVisible() {
  const k = document.getElementById('aiKeyInput');
  k.type = k.type === 'password' ? 'text' : 'password';
}
function aiSaveSettings() {
  const key = document.getElementById('aiKeyInput').value.trim();
  const model = document.getElementById('aiModelSel').value;
  localStorage.setItem(AI_MODEL_STORE, model);
  if (key) localStorage.setItem(AI_KEY_STORE, key);
  else localStorage.removeItem(AI_KEY_STORE);
  document.getElementById('aiSettings').classList.remove('show');
  aiUpdateMood();
  addBotMsg(key
    ? `🐶 汪！<strong>Ahbi</strong> 準備好了（${escapeHtml(model)}）！直接問我，或按「🐛 幫我抓 bug」貼程式碼 🐾`
    : '🐶 沒有填 key，Ahbi 維持離線導覽模式喔！');
}
function aiClearKey() {
  localStorage.removeItem(AI_KEY_STORE);
  document.getElementById('aiKeyInput').value = '';
  aiUpdateMood();
  showToast('🗑️ 已從這台裝置刪除 API key');
}
function aiClearChat() {
  aiHistory = [];
  aiSaveHistory();
  document.getElementById('botMessages').innerHTML = '';
  showToast('🧹 對話紀錄已清除');
}

function aiAutoGrow() {
  const t = document.getElementById('botInput');
  if (!t) return;
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 140) + 'px';
}
(function initAiInput() {
  const t = document.getElementById('botInput');
  if (!t) return;
  t.addEventListener('input', aiAutoGrow);
  t.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      document.getElementById('botForm').requestSubmit();
    }
  });
})();

// --- 迷你 Markdown 渲染（先 escape 再轉換，安全） ---
function aiInl(s) {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
function aiMdText(seg) {
  const lines = seg.split('\n');
  let html = '', list = null;
  const close = () => { if (list) { html += '</' + list + '>'; list = null; } };
  lines.forEach(line => {
    let m;
    if ((m = line.match(/^\s*#{1,6}\s+(.*)$/))) { close(); html += '<h4>' + aiInl(m[1]) + '</h4>'; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if (line.trim() === '') { close(); if (html && !html.endsWith('<i class="ai-gap"></i>')) html += '<i class="ai-gap"></i>'; }
    else { close(); html += aiInl(line) + '<br>'; }
  });
  close();
  return html;
}
function aiMd(src) {
  return src.split('```').map((seg, i) => {
    if (i % 2 === 1) {
      const code = seg.replace(/^[a-zA-Z+#]*\n/, '').replace(/\n$/, '');
      return '<pre><button class="ai-copy" onclick="aiCopy(this)">複製</button><code>' + escapeHtml(code) + '</code></pre>';
    }
    return aiMdText(seg);
  }).join('');
}
function aiCopy(btn) {
  const code = btn.nextElementSibling.textContent;
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = '已複製 ✓';
    setTimeout(() => { btn.textContent = '複製'; }, 1500);
  });
}

function aiAddMsg(model) {
  const box = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = 'bot-msg ai';
  div.innerHTML = `<div class="ai-tag">🐶 Ahbi · ${escapeHtml(model || aiGetModel())}</div><div class="ai-body"></div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div.querySelector('.ai-body');
}
function aiRenderHistory() {
  aiHistory.forEach(h => {
    if (h.r === 'u') addBotMsg(escapeHtml(h.t), [], true);
    else aiAddMsg(h.m).innerHTML = aiMd(h.t);
  });
  addBotMsg('🐾 以上是我們上次的對話，可以接著問喔！（⚙️ 裡可以清除紀錄）');
}

// --- 從網站資料挑出相關內容（省 token） ---
function aiHtmlToText(html) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  d.querySelectorAll('button').forEach(b => b.remove());
  d.querySelectorAll('pre').forEach(p => { p.textContent = '\n```cpp\n' + p.textContent.trim() + '\n```\n'; });
  d.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  d.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,tr,blockquote,div').forEach(el => el.append('\n'));
  return d.textContent.replace(/\n{3,}/g, '\n\n').trim();
}
function aiHas(text, token) {
  if (!token) return false;
  const esc = String(token).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^0-9a-z])' + esc + '($|[^0-9a-z])').test(text);
}
function aiBuildContext(q) {
  const ql = q.toLowerCase();
  const probs = [], concepts = [];
  const addP = p => { if (p && !probs.includes(p) && probs.length < 3) probs.push(p); };
  const addC = c => { if (c && !concepts.includes(c) && concepts.length < 2) concepts.push(c); };
  const hp = location.hash.match(/^#problem\/(.+)$/);
  if (hp) addP(DATA.problems.find(x => x.slug === decodeURIComponent(hp[1])));
  const hc = location.hash.match(/^#concept\/(.+)$/);
  if (hc) addC(DATA.concepts.find(x => x.slug === decodeURIComponent(hc[1])));
  DATA.problems.forEach(p => {
    if (aiHas(ql, p.ykl) || aiHas(ql, p.uva) || aiHas(ql, '#' + p.order) || aiHas(ql, '#' + String(p.order).padStart(2, '0'))
        || (p.title && ql.includes(p.title.toLowerCase()))) addP(p);
  });
  if (!probs.length) {
    DATA.problems.forEach(p => { if ((p.tags || []).some(t => String(t).length >= 3 && ql.includes(String(t).toLowerCase()))) addP(p); });
  }
  DATA.concepts.forEach(c => {
    if ((c.tags || []).some(t => String(t).length >= 2 && ql.includes(String(t).toLowerCase()))) addC(c);
  });
  probs.forEach(p => (p.concepts || []).forEach(s => addC(DATA.concepts.find(c => c.slug === s))));

  const st = loadStudy();
  const examDays = Math.max(0, Math.ceil((new Date(DATA.exam_date + 'T18:00:00+08:00') - new Date()) / 86400000));
  let ctx = `【網站資料（CPE Wiki 節錄，更新於 ${DATA.updated_at}）】\n`;
  ctx += `今天：${new Date().toLocaleDateString('zh-TW')}；距 CPE 還有 ${examDays} 天；進度 ${DATA.ac_count}/${DATA.total_count} AC；網站 XP ${st.xp}、熟記 ${Object.keys(st.mastered).length} 題。\n`;
  ctx += `使用者目前正在看：${location.hash || '首頁'}\n\n`;
  ctx += '■ 49 題清單（#順序 YKL / UVa 題名 [狀態]）：\n' +
    DATA.problems.map(p => `#${String(p.order).padStart(2, '0')} ${p.ykl} / UVa ${p.uva} ${p.title} [${p.status}]`).join('\n') + '\n\n';
  if (DATA.pitfalls && DATA.pitfalls.length) {
    ctx += '■ 使用者的個人踩坑紀錄：\n' + DATA.pitfalls.map(x =>
      `- ${x.problem}：${aiHtmlToText(x.mistake)} ➔ ${aiHtmlToText(x.tip)}`).join('\n') + '\n\n';
  }
  probs.forEach(p => {
    ctx += `■ 題目筆記 #${String(p.order).padStart(2, '0')} ${p.ykl} / UVa ${p.uva} ${p.title}：\n` + aiHtmlToText(p.html).slice(0, 7000) + '\n\n';
  });
  concepts.forEach(c => {
    ctx += `■ 概念卡「${c.title}」：\n` + aiHtmlToText(c.html).slice(0, 3500) + '\n\n';
  });
  if (/考場|須知|幾點|報到|證件|帶什麼|瘋狂|介面|規則|考試/.test(q) && DATA.exam_html) {
    ctx += '■ 考場須知：\n' + aiHtmlToText(DATA.exam_html).slice(0, 4000) + '\n\n';
  }
  return ctx;
}

function aiErrText(status, msg) {
  const m = msg ? `（${msg}）` : '';
  if (status === 400) return `API key 或請求格式有誤，請到 ⚙️ 檢查 key 是否完整 ${m}`;
  if (status === 401 || status === 403) return `API key 無效或沒有權限，請重新到 aistudio 產生一把 ${m}`;
  if (status === 404) return `找不到這個模型，請到 ⚙️ 換一個模型試試 ${m}`;
  if (status === 429) return `額度用完或問太快了，等一分鐘再問，或到 ⚙️ 改用 flash-lite ${m}`;
  if (status >= 500) return `Google 伺服器忙碌中，稍等一下再試 ${m}`;
  return `發生錯誤 ${status} ${m}`;
}

function aiSetBusy(b) {
  aiBusy = b;
  const btn = document.getElementById('botSendBtn');
  if (btn) { btn.textContent = b ? '⏹ 停止' : '送出'; btn.classList.toggle('stop', b); }
}
function aiStop() { if (aiCtrl) aiCtrl.abort(); }

async function aiAsk(q, opts) {
  opts = opts || {};
  const key = aiGetKey();
  const model = aiGetModel();
  addBotMsg(escapeHtml(q), [], true);
  const histSlice = opts.fullHistory ? aiHistory : aiHistory.slice(-8);
  const perLimit = opts.fullHistory ? 1800 : 2500;
  const recent = histSlice.map(h => (h.r === 'u' ? '使用者：' : 'Ahbi：') + h.t.slice(0, perLimit)).join('\n\n');
  aiHistory.push({ r: 'u', t: q });
  aiSaveHistory();

  const histTitle = opts.fullHistory ? '【本次完整對話紀錄】' : '【先前對話（最近幾輪）】';
  const prompt = aiBuildContext(q) +
    (recent ? `${histTitle}\n${recent}\n\n` : '') +
    `【這次的問題】\n${q}`;

  const body = aiAddMsg(model);
  body.classList.add('ai-cursor');
  const box = document.getElementById('botMessages');
  let full = '', shown = 0, finished = false, errMsg = '';

  aiSetBusy(true);
  aiCtrl = new AbortController();

  // 打字機效果：串流進來的字先放進 full，再平滑地一段段顯示
  const timer = setInterval(() => {
    if (shown < full.length) {
      shown = Math.min(full.length, shown + Math.max(2, Math.ceil((full.length - shown) / 14)));
      const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      body.innerHTML = aiMd(full.slice(0, shown));
      if (nearBottom) box.scrollTop = box.scrollHeight;
    } else if (finished) {
      clearInterval(timer);
      body.classList.remove('ai-cursor');
      if (errMsg && !full) {
        body.innerHTML = `<span class="ai-err">⚠️ ${escapeHtml(errMsg)}</span>`;
      } else {
        if (errMsg) body.innerHTML = aiMd(full) + `<div class="ai-err">⚠️ ${escapeHtml(errMsg)}</div>`;
        if (opts.copyBtn && full) {
          const row = document.createElement('div');
          row.className = 'bot-links';
          const cp = document.createElement('button');
          cp.className = 'bot-link-btn';
          cp.textContent = '📋 一鍵複製回報（貼給 agy）';
          cp.onclick = () => {
            navigator.clipboard.writeText(full).then(() => {
              cp.textContent = '✅ 已複製！直接貼給 agy 即可';
              showToast('📋 已複製進度回報清單！');
              setTimeout(() => { cp.textContent = '📋 一鍵複製回報（貼給 agy）'; }, 2000);
            });
          };
          row.appendChild(cp);
          body.appendChild(row);
        }
        aiHistory.push({ r: 'a', t: full, m: model });
        aiSaveHistory();
      }
      box.scrollTop = box.scrollHeight;
      aiSetBusy(false);
    }
  }, 30);

  try {
    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ model, system_instruction: AI_SYSTEM, input: prompt, stream: true, store: false }),
      signal: aiCtrl.signal
    });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = (j.error && j.error.message) || ''; } catch (e) {}
      throw new Error(aiErrText(res.status, msg));
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).replace(/\r$/, '');
        buf = buf.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let ev;
        try { ev = JSON.parse(payload); } catch (e) { continue; }
        if (ev.event_type === 'step.delta' && ev.delta && ev.delta.type === 'text' && ev.delta.text) {
          full += ev.delta.text;
        } else if (ev.event_type === 'error' || ev.error) {
          throw new Error((ev.error && ev.error.message) || '串流中斷了');
        }
      }
    }
    if (!full) errMsg = 'Ahbi 沒收到回答（可能被安全過濾），換個問法再試一次 🐾';
  } catch (err) {
    if (err.name === 'AbortError') {
      if (full) full += '\n\n（⏹️ 已停止）';
      else errMsg = '已停止';
    } else if (err instanceof TypeError) {
      errMsg = '連不上 Google（網路斷了，或瀏覽器擋住了請求），檢查網路後再試一次';
    } else {
      errMsg = err.message;
    }
  } finally {
    finished = true;
    aiCtrl = null;
  }
}

// ===== 🐶 頂部跑道小雪納瑞：跑步 / 坐下搖尾巴 / 慶祝跳躍 / 睡覺 / 點擊汪汪 =====
(function initPet() {
  const lane = document.getElementById('petLane');
  const pet = document.getElementById('pet');
  const flip = document.getElementById('petFlip');
  const bubble = document.getElementById('petBubble');
  if (!lane || !pet) return;

  const W = 92, SPEED = 50, SLEEP_AFTER = 45000;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IDLE_MSGS = ['汪！今天也加油 🐾', '先翻一張 10 秒閃卡吧 🃏', 'CPE 穩拿 2 題！💪', '記得喝口水 💧', 'Ahbi 在這陪你 🐶💙', '寫不出來就先拆題 3 問喔 🧠'];
  const BARK_MSGS = ['汪汪！', '汪！🐾', '汪汪汪～ 加油！', '汪嗚～ 摸摸我 💕'];

  let x = Math.max(0, lane.clientWidth * 0.3), dir = 1;
  let state = reduce ? 'sit' : 'run';
  let until = performance.now() + 5000;
  let last = performance.now();
  let lastActive = Date.now();
  let bubbleTimer = null;
  let bubbleW = 120;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function setState(s, ms) {
    state = s;
    until = performance.now() + (ms || 0);
    pet.classList.remove('run', 'sit', 'sleep', 'jump');
    pet.classList.add(s);
  }

  function say(text, ms) {
    bubble.textContent = text;
    bubble.classList.add('show');
    bubbleW = bubble.offsetWidth || 120;
    placeBubble();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms || 2600);
  }

  function placeBubble() {
    const laneW = lane.clientWidth;
    const left = Math.min(Math.max(0, x + W / 2 - bubbleW / 2), Math.max(0, laneW - bubbleW));
    bubble.style.left = left + 'px';
  }

  function render() {
    pet.style.transform = `translateX(${x}px)`;
    flip.style.transform = `scaleX(${dir})`;
    if (bubble.classList.contains('show')) placeBubble();
  }

  function wake(silent) {
    lastActive = Date.now();
    if (state === 'sleep') {
      setState('sit', 1200);
      if (!silent) say('汪！醒來囉 🐶', 1800);
    }
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const laneW = lane.clientWidth;
    const maxX = Math.max(0, laneW - W);

    if (state !== 'sleep' && Date.now() - lastActive > SLEEP_AFTER) {
      setState('sleep', 0);
      say('Zzz… 小睡一下 💤', 2000);
    }

    if (state === 'run' && !reduce) {
      x += dir * SPEED * dt;
      if (x <= 0) { x = 0; dir = 1; }
      if (x >= maxX) { x = maxX; dir = -1; }
      if (now >= until) {
        setState('sit', rand(2200, 4200));
        if (Math.random() < 0.45) say(pick(IDLE_MSGS), 2400);
      }
    } else if (state === 'sit') {
      if (now >= until && !reduce) {
        if (Math.random() < 0.5) dir = -dir;
        setState('run', rand(4500, 9000));
      }
    } else if (state === 'jump') {
      if (now >= until) setState('sit', 1500);
    }
    if (x > maxX) x = maxX;
    render();
    requestAnimationFrame(tick);
  }

  window.petCelebrate = function () {
    lastActive = Date.now();
    setState('jump', 900);
    say(pick(['🎉 太棒了！汪汪！', '✨ 打卡成功！Ahbi 開心轉圈！', '🐾 又進步一點點！']), 2400);
  };

  pet.addEventListener('click', () => {
    lastActive = Date.now();
    setState('jump', 700);
    say(pick(BARK_MSGS), 1800);
    const panel = document.getElementById('botPanel');
    if (panel && !panel.classList.contains('open')) toggleBot();
  });

  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(ev =>
    window.addEventListener(ev, () => wake(false), { passive: true })
  );
  window.addEventListener('resize', render);

  setState(state, 5000);
  render();
  requestAnimationFrame(tick);
  setTimeout(() => say('汪！我是 Ahbi，一起衝 CPE 🐶', 2600), 900);
})();

function handleHash() {
  const h = location.hash.replace(/^#/, '');
  if (h.startsWith('problem/')) openProblem(h.slice(8));
  else if (h.startsWith('concept/')) openConcept(h.slice(8));
  else if (['problems', 'flash', 'concepts', 'cheat', 'roadmap'].includes(h)) {
    currentTab = h; setNavActive(h); renderMain();
  } else {
    renderMain();
  }
}
window.addEventListener('hashchange', handleHash);
window.addEventListener('scroll', () => {
  const btn = document.getElementById('topFab');
  if (btn) btn.classList.toggle('show', window.scrollY > 360);
}, { passive: true });
handleHash();
</script>
</body>
</html>
"""


def build() -> Path:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    data = collect_data()
    safe_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    output_html = HTML_TEMPLATE.replace("__WIKI_JSON__", safe_json)
    out_file = DOCS_DIR / "index.html"
    out_file.write_text(output_html, encoding="utf-8")
    print(f"Built {out_file} ({len(output_html):,} bytes)")
    print(f"  Problems: {len(data['problems'])}, Concepts: {len(data['concepts'])}, Roadmap: {len(data['roadmap'])}, AC: {data['ac_count']}/{data['total_count']}")
    return out_file


if __name__ == "__main__":
    build()
