#!/usr/bin/env python3
"""
CPE 49 題 LLM Wiki 靜態網頁產生器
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

    # Wiki 內部連結轉成前端單頁跳轉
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

        # 分隔線
        if re.fullmatch(r"-{3,}|\*{3,}", stripped):
            out.append("<hr>")
            i += 1
            continue

        # 程式碼區塊
        if stripped.startswith("```"):
            lang = stripped[3:].strip().lower()
            i += 1
            buf: list[str] = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                buf.append(lines[i])
                i += 1
            i += 1  # skip closing ```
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

        # 標題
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

        # 引言區塊
        if stripped.startswith(">"):
            q_lines: list[str] = []
            while i < len(lines) and lines[i].strip().startswith(">"):
                q_lines.append(lines[i].strip().lstrip(">").strip())
                i += 1
            out.append("<blockquote>" + "<br>".join(render_inline(x) for x in q_lines) + "</blockquote>")
            continue

        # 表格
        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\|?[\s:\-|]+\|?$", lines[i + 1].strip()):
            header_cells = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2  # skip header and separator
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

        # 無序列表（支援簡單縮排子項）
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

        # 有序列表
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

        # 一般段落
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


def extract_summary(body: str) -> str:
    """抓取「題目一句話」作為卡片摘要。"""
    m = re.search(r"##\s*一、題目一句話\s*\n+(.+)", body)
    if m:
        return render_inline(m.group(1).strip())
    return ""


def collect_data() -> dict:
    # 1. Problems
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
                    "html": md_to_html(body, hide_first_h1=True, allow_code_mask=True),
                }
            )
    problems.sort(key=lambda x: x["order"])

    # 2. Concepts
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

    # 3. Roadmap (49 題總進度) — 作為狀態的單一真相來源
    roadmap = parse_progress_table(BASE_DIR / "00_進度追蹤.md")
    state_by_ykl: dict[str, tuple[str, str]] = {}
    for row in roadmap:
        row["slug"] = prob_by_ykl.get(row["ykl"], "")
        state_by_ykl[row["ykl"]] = (row["state"], row["status_text"])

    for p in problems:
        st, st_text = state_by_ykl.get(p["ykl"], ("todo", "⬜ 待練"))
        p["state"] = st
        p["status_text"] = "✅ AC" if st == "ac" else ("🔄 進行中" if st == "wip" else "📖 待練預習")

    # 4. Cheat Sheet & Log & Pitfalls
    cheat_path = BASE_DIR / "00_極簡起手式與速查表.md"
    cheat_html = md_to_html(cheat_path.read_text(encoding="utf-8"), hide_first_h1=True) if cheat_path.exists() else ""

    log_path = WIKI_DIR / "log.md"
    log_html = md_to_html(log_path.read_text(encoding="utf-8"), hide_first_h1=True) if log_path.exists() else ""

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
        "log_html": log_html,
        "pitfalls": pitfalls,
    }


HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#0f172a">
<link rel="icon" type="image/svg+xml" href="logo.svg">
<link rel="apple-touch-icon" href="logo.svg">
<title>CPE 49 題 LLM Wiki｜隨身複習手冊</title>
<style>
  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --surface-2: #f1f5f9;
    --text: #0f172a;
    --muted: #64748b;
    --border: #e2e8f0;
    --accent: #2563eb;
    --accent-soft: #dbeafe;
    --green: #16a34a;
    --green-soft: #dcfce7;
    --amber: #d97706;
    --amber-soft: #fef3c7;
    --red: #dc2626;
    --red-soft: #fee2e2;
    --code-bg: #0f172a;
    --code-text: #e2e8f0;
    --shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
    --radius: 14px;
  }
  [data-theme="dark"] {
    --bg: #0b1120;
    --surface: #111827;
    --surface-2: #1e293b;
    --text: #f1f5f9;
    --muted: #94a3b8;
    --border: #1f2937;
    --accent: #60a5fa;
    --accent-soft: rgba(96, 165, 250, 0.16);
    --green: #4ade80;
    --green-soft: rgba(74, 222, 128, 0.14);
    --amber: #fbbf24;
    --amber-soft: rgba(251, 191, 36, 0.14);
    --red: #f87171;
    --red-soft: rgba(248, 113, 113, 0.14);
    --code-bg: #020617;
    --code-text: #e2e8f0;
    --shadow: 0 2px 12px rgba(0, 0, 0, 0.35);
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.65;
    padding-bottom: 86px;
  }
  a { color: var(--accent); text-decoration: none; }

  /* 頂部儀表板 */
  .topbar {
    position: sticky; top: 0; z-index: 30;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    padding: 12px 16px 10px;
    backdrop-filter: blur(10px);
  }
  .top-row {
    max-width: 820px; margin: 0 auto;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
  }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 0; cursor: pointer; }
  .brand-logo {
    width: 40px; height: 40px; border-radius: 11px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 8px rgba(59, 130, 246, 0.25);
    transition: transform .18s ease;
  }
  .brand:hover .brand-logo { transform: rotate(-5deg) scale(1.05); }
  .brand-title { font-size: 16px; font-weight: 800; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .brand-sub { font-size: 12px; color: var(--muted); }
  .icon-btn {
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    border-radius: 10px; padding: 7px 11px; font-size: 14px; cursor: pointer; flex-shrink: 0;
  }
  .stats-bar {
    max-width: 820px; margin: 10px auto 0;
    display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center;
  }
  .prog-track {
    height: 8px; background: var(--surface-2); border-radius: 99px; overflow: hidden;
  }
  .prog-fill {
    height: 100%; background: linear-gradient(90deg, #22c55e, #2563eb);
    border-radius: 99px; transition: width .35s ease;
  }
  .stat-pills { display: flex; gap: 6px; font-size: 12px; font-weight: 700; flex-wrap: wrap; }
  .pill {
    padding: 3px 9px; border-radius: 99px;
    background: var(--surface-2); color: var(--text); white-space: nowrap;
  }
  .pill-ac { background: var(--green-soft); color: var(--green); }
  .pill-exam { background: var(--amber-soft); color: var(--amber); }

  /* 主內容區 */
  .container { max-width: 820px; margin: 0 auto; padding: 14px 14px 24px; }

  /* 搜尋框 & 篩選 */
  .search-box {
    width: 100%; padding: 12px 14px; font-size: 15px;
    border: 1px solid var(--border); border-radius: 12px;
    background: var(--surface); color: var(--text); outline: none;
    margin-bottom: 12px;
  }
  .search-box:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
  .filter-row { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 10px; }
  .chip {
    border: 1px solid var(--border); background: var(--surface); color: var(--muted);
    padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 600;
    cursor: pointer; white-space: nowrap;
  }
  .chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }

  /* 卡片 */
  .card-list { display: flex; flex-direction: column; gap: 10px; }
  .card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 14px 16px;
    box-shadow: var(--shadow); cursor: pointer;
    transition: transform .12s ease, border-color .15s ease;
  }
  .card:active { transform: scale(0.99); }
  .card:hover { border-color: var(--accent); }
  .card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
  .card-id { font-size: 12px; font-weight: 800; color: var(--accent); background: var(--accent-soft); padding: 2px 8px; border-radius: 6px; }
  .card-stars { font-size: 12px; color: var(--amber); font-weight: 700; }
  .card-title { font-size: 16px; font-weight: 800; margin: 4px 0 4px; }
  .card-summary { font-size: 13.5px; color: var(--muted); margin: 0 0 8px; }
  .tag-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag { font-size: 11.5px; padding: 2px 8px; border-radius: 99px; background: var(--surface-2); color: var(--muted); }

  /* 詳細閱讀頁 */
  .back-btn {
    display: inline-flex; align-items: center; gap: 6px;
    border: 1px solid var(--border); background: var(--surface); color: var(--text);
    padding: 7px 13px; border-radius: 10px; font-size: 14px; font-weight: 700;
    cursor: pointer; margin-bottom: 12px;
  }
  .article {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: var(--radius); padding: 18px 16px; box-shadow: var(--shadow);
  }
  .article-header { border-bottom: 1px solid var(--border); padding-bottom: 12px; margin-bottom: 14px; }
  .article h1 { font-size: 20px; margin: 6px 0 8px; line-height: 1.35; }
  .article h2 { font-size: 16.5px; margin: 20px 0 8px; padding-left: 10px; border-left: 4px solid var(--accent); }
  .article h3 { font-size: 15px; margin: 14px 0 6px; }
  .article p { margin: 8px 0; font-size: 14.5px; }
  .article ul, .article ol { padding-left: 20px; margin: 8px 0; font-size: 14.5px; }
  .article li { margin: 5px 0; }
  .article li.sub-li { margin-left: 16px; list-style-type: circle; color: var(--muted); font-size: 13.5px; }
  .article blockquote {
    margin: 10px 0; padding: 10px 12px; border-radius: 10px;
    background: var(--surface-2); border-left: 4px solid var(--green); font-size: 13.5px;
  }
  .article hr { border: none; border-top: 1px solid var(--border); margin: 16px 0; }
  .article code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.9em; background: var(--surface-2); padding: 2px 5px; border-radius: 5px;
  }
  .math { font-family: Georgia, serif; font-weight: 600; }
  .wiki-link {
    display: inline-block; padding: 1px 7px; border-radius: 6px;
    background: var(--accent-soft); color: var(--accent); font-weight: 600;
  }

  /* 程式碼區塊 + 默背遮罩 */
  .code-wrap {
    margin: 12px 0; border-radius: 12px; overflow: hidden;
    background: var(--code-bg); border: 1px solid #1e293b;
  }
  .code-head {
    display: flex; align-items: center; justify-content: space-between;
    padding: 7px 12px; background: #1e293b; color: #94a3b8; font-size: 12px; font-weight: 700;
  }
  .code-actions { display: flex; gap: 6px; }
  .code-btn {
    border: 1px solid #334155; background: #0f172a; color: #e2e8f0;
    border-radius: 7px; padding: 4px 9px; font-size: 12px; cursor: pointer; font-weight: 600;
  }
  .code-btn:active { opacity: .8; }
  .code-pre {
    margin: 0; padding: 14px; overflow-x: auto;
    color: var(--code-text); font-size: 13.5px; line-height: 1.55;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    transition: filter .2s ease;
  }
  .code-pre code { background: none; padding: 0; font-size: inherit; color: inherit; }
  .code-wrap.masked .code-pre { filter: blur(8px); user-select: none; cursor: pointer; }
  .code-raw { position: absolute; left: -9999px; }
  .tok-kw { color: #93c5fd; font-weight: 600; }
  .tok-pre { color: #c084fc; }
  .tok-str { color: #86efac; }
  .tok-num { color: #fcd34d; }
  .tok-cmt { color: #64748b; font-style: italic; }

  /* 表格 */
  .table-wrap { overflow-x: auto; margin: 10px 0; border-radius: 10px; border: 1px solid var(--border); }
  table { width: 100%; border-collapse: collapse; font-size: 13.5px; min-width: 360px; }
  th, td { padding: 9px 10px; text-align: left; border-bottom: 1px solid var(--border); }
  th { background: var(--surface-2); font-weight: 700; white-space: nowrap; }
  tr:last-child td { border-bottom: none; }

  /* 進度總表列 */
  .road-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 11px 13px; margin-bottom: 8px;
  }
  .road-item.clickable { cursor: pointer; }
  .road-item.clickable:hover { border-color: var(--accent); }
  .road-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .road-num {
    width: 28px; height: 28px; border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 800; background: var(--surface-2); color: var(--muted); flex-shrink: 0;
  }
  .road-item.state-ac .road-num { background: var(--green-soft); color: var(--green); }
  .road-item.state-wip .road-num { background: var(--amber-soft); color: var(--amber); }
  .road-info { min-width: 0; }
  .road-name { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .road-sub { font-size: 12px; color: var(--muted); }
  .badge { font-size: 12px; font-weight: 700; padding: 3px 8px; border-radius: 8px; white-space: nowrap; flex-shrink: 0; }
  .badge-ac { background: var(--green-soft); color: var(--green); }
  .badge-wip { background: var(--amber-soft); color: var(--amber); }
  .badge-todo { background: var(--surface-2); color: var(--muted); }

  /* 踩坑紅框 */
  .pitfall-card {
    background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--red);
    border-radius: 12px; padding: 12px 14px; margin-bottom: 10px;
  }
  .pitfall-title { font-weight: 800; font-size: 14px; color: var(--red); margin-bottom: 4px; }
  .pitfall-tip { margin-top: 6px; font-size: 13px; color: var(--green); font-weight: 700; }

  /* 底部導覽列（單手好按） */
  .bottom-nav {
    position: fixed; bottom: 0; left: 0; right: 0; z-index: 40;
    background: var(--surface); border-top: 1px solid var(--border);
    display: grid; grid-template-columns: repeat(4, 1fr);
    padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
  }
  .nav-btn {
    border: none; background: transparent; color: var(--muted);
    display: flex; flex-direction: column; align-items: center; gap: 2px;
    padding: 6px 4px; border-radius: 10px; cursor: pointer; font-size: 11.5px; font-weight: 700;
  }
  .nav-btn .nav-ico { font-size: 19px; line-height: 1.1; }
  .nav-btn.active { color: var(--accent); background: var(--accent-soft); }

  .empty { text-align: center; color: var(--muted); padding: 36px 16px; font-size: 14px; }
  .footer-meta { text-align: center; font-size: 12px; color: var(--muted); margin-top: 18px; }
  .site-footer {
    max-width: 820px; margin: 12px auto 0; padding: 14px 16px 8px;
    border-top: 1px dashed var(--border);
    text-align: center; font-size: 12.5px; color: var(--muted); line-height: 1.7;
  }
  .site-footer a { font-weight: 700; }

  /* Q版雪納瑞導覽管家（Ahbi） */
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
    position: fixed; right: 14px; bottom: calc(74px + env(safe-area-inset-bottom));
    z-index: 45; display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
  }
  .mascot-tip {
    background: var(--surface); color: var(--text); border: 1px solid var(--border);
    box-shadow: var(--shadow); border-radius: 14px 14px 4px 14px;
    padding: 6px 11px; font-size: 12px; font-weight: 700; max-width: 210px;
    cursor: pointer; animation: popIn .3s ease;
  }
  .mascot-tip.hidden { display: none; }
  .mascot-fab {
    width: 60px; height: 60px; border-radius: 50%; border: 2px solid var(--accent-soft);
    background: var(--surface); box-shadow: 0 6px 20px rgba(37, 99, 235, 0.28);
    cursor: pointer; padding: 3px; display: flex; align-items: center; justify-content: center;
    animation: botFloat 3.2s ease-in-out infinite;
    transition: transform .15s ease;
  }
  .mascot-fab:active { transform: scale(0.92); }
  .mascot-fab .bot-eyes { transform-origin: 60px 55px; animation: botBlink 4.2s infinite; }

  .bot-panel {
    position: fixed; right: 12px; bottom: calc(140px + env(safe-area-inset-bottom));
    width: min(350px, calc(100vw - 24px)); max-height: 68vh;
    background: var(--surface); border: 1px solid var(--border); border-radius: 18px;
    box-shadow: 0 12px 34px rgba(15, 23, 42, 0.24);
    z-index: 50; display: none; flex-direction: column; overflow: hidden;
    animation: popIn .2s ease;
  }
  .bot-panel.open { display: flex; }
  .bot-head {
    background: linear-gradient(135deg, #2563eb, #7c3aed); color: #fff;
    padding: 11px 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  }
  .bot-head-left { display: flex; align-items: center; gap: 9px; }
  .bot-avatar-sm { width: 34px; height: 34px; background: rgba(255,255,255,0.18); border-radius: 10px; padding: 2px; }
  .bot-name { font-size: 14px; font-weight: 800; line-height: 1.2; }
  .bot-mood { font-size: 11px; opacity: 0.9; }
  .bot-close {
    border: none; background: rgba(255,255,255,0.2); color: #fff;
    width: 28px; height: 28px; border-radius: 8px; cursor: pointer; font-size: 15px; font-weight: 700;
  }
  .bot-body {
    padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 9px;
    background: var(--bg);
  }
  .bot-msg {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px 14px 14px 4px; padding: 10px 12px; font-size: 13.5px; line-height: 1.55;
  }
  .bot-msg.user {
    align-self: flex-end; background: var(--accent); color: #fff; border-color: var(--accent);
    border-radius: 14px 14px 4px 14px; max-width: 82%;
  }
  .bot-links { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .bot-link-btn {
    border: 1px solid var(--accent); background: var(--accent-soft); color: var(--accent);
    border-radius: 9px; padding: 5px 10px; font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .bot-quick {
    display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 10px;
    border-top: 1px solid var(--border); background: var(--surface);
  }
  .bot-qbtn {
    border: 1px solid var(--border); background: var(--surface-2); color: var(--text);
    border-radius: 99px; padding: 5px 10px; font-size: 12px; font-weight: 700; cursor: pointer;
  }
  .bot-qbtn:hover { border-color: var(--accent); color: var(--accent); }
  .bot-input-row {
    display: flex; gap: 6px; padding: 8px 10px; border-top: 1px solid var(--border); background: var(--surface);
  }
  .bot-input {
    flex: 1; min-width: 0; border: 1px solid var(--border); border-radius: 10px;
    padding: 8px 10px; font-size: 13px; background: var(--bg); color: var(--text); outline: none;
  }
  .bot-input:focus { border-color: var(--accent); }
  .bot-send {
    border: none; background: var(--accent); color: #fff; border-radius: 10px;
    padding: 0 13px; font-size: 13px; font-weight: 700; cursor: pointer;
  }
</style>
</head>
<body>

<header class="topbar">
  <div class="top-row">
    <div class="brand" onclick="switchTab('problems')" title="回到首頁">
      <div class="brand-logo">
        <svg viewBox="0 0 120 120" width="40" height="40" aria-hidden="true">
          <defs>
            <linearGradient id="lgBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#e0f2fe"/>
              <stop offset="100%" stop-color="#ede9fe"/>
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="112" height="112" rx="28" fill="url(#lgBg)"/>
          <path d="M36 96 Q60 106 84 96 L81 106 Q60 114 39 106 Z" fill="#3b82f6"/>
          <circle cx="60" cy="106" r="5.5" fill="#fbbf24"/>
          <path d="M27 40 L17 62 Q15 68 22 67 L34 58 Z" fill="#475569"/>
          <path d="M93 40 L103 62 Q105 68 98 67 L86 58 Z" fill="#475569"/>
          <ellipse cx="60" cy="56" rx="33" ry="30" fill="#7c8ea6"/>
          <path d="M54 27 Q60 18 65 26 Q69 20 71 29" fill="none" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
          <path d="M31 64 Q26 78 36 86 Q44 96 60 95 Q76 96 84 86 Q94 78 89 64 Q78 58 60 60 Q42 58 31 64 Z" fill="#f8fafc"/>
          <circle cx="46" cy="55" r="5.2" fill="#0f172a"/>
          <circle cx="47.8" cy="53" r="1.8" fill="#ffffff"/>
          <circle cx="74" cy="55" r="5.2" fill="#0f172a"/>
          <circle cx="75.8" cy="53" r="1.8" fill="#ffffff"/>
          <path d="M32 46 Q43 38 55 46 Q45 50 34 50 Z" fill="#ffffff"/>
          <path d="M88 46 Q77 38 65 46 Q75 50 86 50 Z" fill="#ffffff"/>
          <ellipse cx="36" cy="63" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.55"/>
          <ellipse cx="84" cy="63" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.55"/>
          <ellipse cx="60" cy="66" rx="7" ry="5" fill="#1e293b"/>
          <path d="M53 74 Q60 79 67 74" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M56.5 76.5 Q60 83 63.5 76.5 Z" fill="#fb7185"/>
          <path d="M98 18 L100 23 L105 25 L100 27 L98 32 L96 27 L91 25 L96 23 Z" fill="#fbbf24"/>
        </svg>
      </div>
      <div>
        <div class="brand-title">CPE 49 隨身複習 Wiki</div>
        <div class="brand-sub" id="updatedText">載入中...</div>
      </div>
    </div>
    <button class="icon-btn" id="themeBtn" onclick="toggleTheme()" aria-label="切換深淺色">🌙</button>
  </div>
  <div class="stats-bar">
    <div class="prog-track"><div class="prog-fill" id="progFill" style="width:0%"></div></div>
    <div class="stat-pills">
      <span class="pill pill-ac" id="acPill">0 / 49 AC</span>
      <span class="pill pill-exam" id="examPill">倒數 -- 天</span>
    </div>
  </div>
</header>

<main class="container" id="app"></main>

<footer class="site-footer">
  <div>🐶 網頁製作者：<a href="https://github.com/zikii647/cpe-wiki" target="_blank" rel="noopener">zikii647</a> × 雪納瑞管家 <strong>Ahbi</strong></div>
  <div>CPE 49 題衝刺個人知識庫（LLM Wiki）｜祝 2026/12/8 考試順利 AC！</div>
</footer>

<!-- Q版雪納瑞導覽管家（Ahbi） -->
<div class="mascot-fab-wrap">
  <div class="mascot-tip" id="mascotTip" onclick="toggleBot()">汪！點 Ahbi 抽題或導覽 🐶✨</div>
  <button class="mascot-fab" onclick="toggleBot()" aria-label="開啟雪納瑞管家 Ahbi" title="點我呼叫雪納瑞管家 Ahbi！">
    <svg viewBox="0 0 120 120" width="52" height="52" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#eff6ff"/>
      <path d="M36 96 Q60 106 84 96 L81 106 Q60 114 39 106 Z" fill="#3b82f6"/>
      <circle cx="60" cy="106" r="5.5" fill="#fbbf24"/>
      <path d="M27 40 L17 62 Q15 68 22 67 L34 58 Z" fill="#475569"/>
      <path d="M93 40 L103 62 Q105 68 98 67 L86 58 Z" fill="#475569"/>
      <ellipse cx="60" cy="56" rx="33" ry="30" fill="#7c8ea6"/>
      <path d="M54 27 Q60 18 65 26 Q69 20 71 29" fill="none" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>
      <path d="M31 64 Q26 78 36 86 Q44 96 60 95 Q76 96 84 86 Q94 78 89 64 Q78 58 60 60 Q42 58 31 64 Z" fill="#f8fafc"/>
      <g class="bot-eyes">
        <circle cx="46" cy="55" r="5.4" fill="#0f172a"/>
        <circle cx="47.8" cy="53" r="1.9" fill="#ffffff"/>
        <circle cx="74" cy="55" r="5.4" fill="#0f172a"/>
        <circle cx="75.8" cy="53" r="1.9" fill="#ffffff"/>
      </g>
      <path d="M32 46 Q43 38 55 46 Q45 50 34 50 Z" fill="#ffffff"/>
      <path d="M88 46 Q77 38 65 46 Q75 50 86 50 Z" fill="#ffffff"/>
      <ellipse cx="36" cy="63" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.6"/>
      <ellipse cx="84" cy="63" rx="4.4" ry="2.5" fill="#fb7185" opacity="0.6"/>
      <ellipse cx="60" cy="66" rx="7" ry="5" fill="#1e293b"/>
      <path d="M53 74 Q60 79 67 74" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M56.5 76.5 Q60 83 63.5 76.5 Z" fill="#fb7185"/>
    </svg>
  </button>
</div>

<section class="bot-panel" id="botPanel" aria-label="雪納瑞導覽管家 Ahbi">
  <div class="bot-head">
    <div class="bot-head-left">
      <div class="bot-avatar-sm">
        <svg viewBox="0 0 120 120" width="30" height="30" aria-hidden="true">
          <path d="M27 40 L17 62 Q15 68 22 67 L34 58 Z" fill="#475569"/>
          <path d="M93 40 L103 62 Q105 68 98 67 L86 58 Z" fill="#475569"/>
          <ellipse cx="60" cy="56" rx="33" ry="30" fill="#94a3b8"/>
          <path d="M31 64 Q26 78 36 86 Q44 96 60 95 Q76 96 84 86 Q94 78 89 64 Q78 58 60 60 Q42 58 31 64 Z" fill="#ffffff"/>
          <circle cx="46" cy="55" r="5.5" fill="#0f172a"/>
          <circle cx="74" cy="55" r="5.5" fill="#0f172a"/>
          <path d="M32 46 Q43 38 55 46 Q45 50 34 50 Z" fill="#ffffff"/>
          <path d="M88 46 Q77 38 65 46 Q75 50 86 50 Z" fill="#ffffff"/>
          <ellipse cx="60" cy="66" rx="7" ry="5" fill="#1e293b"/>
          <path d="M56.5 76.5 Q60 83 63.5 76.5 Z" fill="#fb7185"/>
        </svg>
      </div>
      <div>
        <div class="bot-name">Ahbi 導覽管家 🐶</div>
        <div class="bot-mood" id="botMood">搖尾巴陪你衝 CPE 穩拿 2 題 ✨</div>
      </div>
    </div>
    <button class="bot-close" onclick="toggleBot()" aria-label="關閉">✕</button>
  </div>
  <div class="bot-body" id="botMessages"></div>
  <div class="bot-quick">
    <button class="bot-qbtn" onclick="botAction('next')">🎯 推薦下一題</button>
    <button class="bot-qbtn" onclick="botAction('quiz')">🎲 隨機默背測驗</button>
    <button class="bot-qbtn" onclick="botAction('tip')">💡 考場口訣</button>
    <button class="bot-qbtn" onclick="botAction('tour')">🧭 網頁導覽</button>
  </div>
  <form class="bot-input-row" onsubmit="botSubmit(event)">
    <input class="bot-input" id="botInput" type="text" placeholder="問 Ahbi 題號或關鍵字（如 sort、10035、進度）">
    <button class="bot-send" type="submit">送出</button>
  </form>
</section>

<nav class="bottom-nav">
  <button class="nav-btn active" data-tab="problems" onclick="switchTab('problems')">
    <span class="nav-ico">📚</span><span>49題庫</span>
  </button>
  <button class="nav-btn" data-tab="concepts" onclick="switchTab('concepts')">
    <span class="nav-ico">🧱</span><span>概念積木</span>
  </button>
  <button class="nav-btn" data-tab="cheat" onclick="switchTab('cheat')">
    <span class="nav-ico">⚡</span><span>速查/雷區</span>
  </button>
  <button class="nav-btn" data-tab="roadmap" onclick="switchTab('roadmap')">
    <span class="nav-ico">📋</span><span>49題進度</span>
  </button>
</nav>

<script id="wiki-data" type="application/json">__WIKI_JSON__</script>
<script>
const DATA = JSON.parse(document.getElementById('wiki-data').textContent);
let currentTab = 'problems';
let searchQuery = '';
let probFilter = 'all';
let roadFilter = 'all';

// 主題初始化
(function initTheme() {
  const saved = localStorage.getItem('cpe_theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
})();

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('cpe_theme', next);
  document.getElementById('themeBtn').textContent = next === 'dark' ? '☀️' : '🌙';
}

// 頂部儀表板初始化
(function initHeader() {
  const pct = Math.round((DATA.ac_count / DATA.total_count) * 100);
  document.getElementById('progFill').style.width = pct + '%';
  document.getElementById('acPill').textContent = `✅ ${DATA.ac_count} / ${DATA.total_count} AC`;
  document.getElementById('updatedText').textContent = `最後更新：${DATA.updated_at}`;

  const exam = new Date(DATA.exam_date + 'T18:00:00+08:00');
  const diffDays = Math.max(0, Math.ceil((exam - new Date()) / 86400000));
  document.getElementById('examPill').textContent = diffDays > 0 ? `🎯 距 12/8 剩 ${diffDays} 天` : '🔥 考試日加油！';
})();

function setNavActive(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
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
  else if (currentTab === 'concepts') renderConcepts();
  else if (currentTab === 'cheat') renderCheat();
  else if (currentTab === 'roadmap') renderRoadmap();
}

function statusBadgeHtml(p) {
  const cls = p.state === 'ac' ? 'badge-ac' : p.state === 'wip' ? 'badge-wip' : 'badge-todo';
  return `<span class="badge ${cls}">${escapeHtml(p.status_text)}</span>`;
}

function renderProblems() {
  const q = searchQuery.trim().toLowerCase();
  const acCnt = DATA.problems.filter(p => p.state === 'ac').length;
  const todoCnt = DATA.problems.filter(p => p.state !== 'ac').length;
  const filters = [
    ['all', `全部 (${DATA.problems.length})`],
    ['ac', `✅ 已AC (${acCnt})`],
    ['todo', `📖 待練預習 (${todoCnt})`],
  ];

  const list = DATA.problems.filter(p => {
    if (probFilter === 'ac' && p.state !== 'ac') return false;
    if (probFilter === 'todo' && p.state === 'ac') return false;
    if (!q) return true;
    const hay = `${p.order} ${p.ykl} ${p.uva} ${p.title} ${p.tags.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  const cards = list.length ? list.map(p => `
    <div class="card" onclick="openProblem('${p.slug}')">
      <div class="card-top">
        <span class="card-id">#${String(p.order).padStart(2,'0')} · ${p.ykl} / UVa ${p.uva}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="card-stars">${'★'.repeat(p.difficulty)}</span>
          ${statusBadgeHtml(p)}
        </div>
      </div>
      <div class="card-title">${escapeHtml(p.title)}</div>
      ${p.summary ? `<div class="card-summary">${p.summary}</div>` : ''}
      <div class="tag-row">${p.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
    </div>
  `).join('') : `<div class="empty">找不到符合「${escapeHtml(searchQuery)}」的題目</div>`;

  document.getElementById('app').innerHTML = `
    <input class="search-box" type="search" placeholder="🔍 搜尋題號、UVa、關鍵字（如 sort、long long、gcd）..." value="${escapeHtml(searchQuery)}" oninput="onSearch(this.value)">
    <div class="filter-row">
      ${filters.map(([k, lbl]) => `<button class="chip ${probFilter === k ? 'active' : ''}" onclick="probFilter='${k}';renderProblems()">${lbl}</button>`).join('')}
    </div>
    <div class="card-list">${cards}</div>
    <div class="footer-meta">共收錄 ${DATA.problems.length} 題完整解答・點進題目可用「🙈 遮住程式碼」練習默背！</div>
  `;
}

function onSearch(val) {
  searchQuery = val;
  renderProblems();
  const box = document.querySelector('.search-box');
  if (box) { box.focus(); box.setSelectionRange(val.length, val.length); }
}

function openProblem(slug, autoMask = false) {
  const p = DATA.problems.find(x => x.slug === slug);
  if (!p) return;
  setNavActive('problems');
  history.pushState(null, '', '#problem/' + slug);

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

function renderConcepts() {
  const cards = DATA.concepts.map(c => `
    <div class="card" onclick="openConcept('${c.slug}')">
      <div class="card-top">
        <span class="card-id">🧱 概念積木</span>
        <span class="tag">${c.related_problems.length} 題關聯</span>
      </div>
      <div class="card-title">${escapeHtml(c.title)}</div>
      <div class="tag-row">${c.tags.map(t => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>
    </div>
  `).join('');
  document.getElementById('app').innerHTML = `
    <div class="card-list">${cards || '<div class="empty">尚無概念卡</div>'}</div>
  `;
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
  const pitHtml = DATA.pitfalls.length ? DATA.pitfalls.map(pf => `
    <div class="pitfall-card">
      <div class="pitfall-title">⚠️ ${escapeHtml(pf.problem)}（${pf.date}）</div>
      <div style="font-size:14px;">${pf.mistake}</div>
      <div class="pitfall-tip">💡 口訣：${pf.tip}</div>
    </div>
  `).join('') : '<div class="empty">目前零踩坑紀錄，繼續保持！</div>';

  document.getElementById('app').innerHTML = `
    <h2 style="font-size:16px;margin:4px 0 10px;">🚨 個人踩坑雷區（考前必掃）</h2>
    ${pitHtml}
    <article class="article" style="margin-top:14px;">
      <div class="article-header">
        <span class="card-id">⚡ 速查表</span>
        <h1>CPE C++ 極簡起手式與常用積木</h1>
      </div>
      ${DATA.cheat_html}
    </article>
    <article class="article" style="margin-top:14px;">
      <div class="article-header">
        <span class="card-id">📝 日誌</span>
        <h1>Ingest 更新紀錄</h1>
      </div>
      ${DATA.log_html}
    </article>
  `;
}

function renderRoadmap() {
  const filters = [
    ['all', `全部 (${DATA.roadmap.length})`],
    ['ac', `✅ 已AC (${DATA.roadmap.filter(r => r.state === 'ac').length})`],
    ['wip', `🔄 進行中 (${DATA.roadmap.filter(r => r.state === 'wip').length})`],
    ['todo', `⬜ 待練 (${DATA.roadmap.filter(r => r.state === 'todo').length})`],
  ];
  const rows = DATA.roadmap.filter(r => roadFilter === 'all' || r.state === roadFilter);

  document.getElementById('app').innerHTML = `
    <div class="filter-row">
      ${filters.map(([k, lbl]) => `<button class="chip ${roadFilter === k ? 'active' : ''}" onclick="roadFilter='${k}';renderRoadmap()">${lbl}</button>`).join('')}
    </div>
    <div>
      ${rows.map(r => {
        const badgeCls = r.state === 'ac' ? 'badge-ac' : r.state === 'wip' ? 'badge-wip' : 'badge-todo';
        const clickAttr = r.slug ? `onclick="openProblem('${r.slug}')"` : '';
        return `
          <div class="road-item state-${r.state} ${r.slug ? 'clickable' : ''}" ${clickAttr}>
            <div class="road-left">
              <div class="road-num">${String(r.order).padStart(2,'0')}</div>
              <div class="road-info">
                <div class="road-name">${escapeHtml(r.ykl)} · ${escapeHtml(r.title)}</div>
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

// 6 秒後自動淡出小氣泡提示，不擋閱讀
setTimeout(() => {
  const tip = document.getElementById('mascotTip');
  if (tip) tip.classList.add('hidden');
}, 6000);

function toggleBot() {
  const panel = document.getElementById('botPanel');
  const tip = document.getElementById('mascotTip');
  if (tip) tip.classList.add('hidden');
  const isOpen = panel.classList.toggle('open');
  if (isOpen && !botInitialized) {
    botInitialized = true;
    const exam = new Date(DATA.exam_date + 'T18:00:00+08:00');
    const days = Math.max(0, Math.ceil((exam - new Date()) / 86400000));
    addBotMsg(
      `汪！我是你的雪納瑞導覽管家 <strong>Ahbi</strong> 🐶✨<br>` +
      `目前進度 <strong>${DATA.ac_count} / ${DATA.total_count} AC</strong>，距 12/8 考試還有 <strong>${days} 天</strong>。<br>` +
      `點下面按鈕讓 Ahbi 帶你複習，或直接打題號／關鍵字問我喔！`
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
      b.onclick = () => { item.fn(); toggleBot(); };
      row.appendChild(b);
    });
    div.appendChild(row);
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function botAction(act) {
  if (act === 'next') {
    const wip = DATA.problems.find(p => p.state === 'wip') || DATA.problems.find(p => p.state !== 'ac');
    if (!wip) {
      addBotMsg('汪汪！你已經 49 題全制霸了 🎉🐶 考場穩爆！');
      return;
    }
    addBotMsg(
      `Ahbi 幫你叼來下一題囉！輪到 <strong>#${String(wip.order).padStart(2,'0')} ${wip.ykl} / UVa ${wip.uva}</strong>（${escapeHtml(wip.title)}）🐾<br>要直接打開預習，還是先遮住程式碼挑戰？`,
      [
        { label: `📘 打開 ${wip.ykl}`, fn: () => openProblem(wip.slug, false) },
        { label: '🙈 遮碼挑戰', fn: () => openProblem(wip.slug, true) }
      ]
    );
  } else if (act === 'quiz') {
    const acList = DATA.problems.filter(p => p.state === 'ac');
    const pool = acList.length >= 2 && Math.random() < 0.6 ? acList : DATA.problems;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const modeLabel = pick.state === 'ac' ? '已AC 複習抽考' : '全題庫預習抽考';
    addBotMsg(
      `🎲 <strong>Ahbi ${modeLabel}</strong> 抽中：<br><strong>#${String(pick.order).padStart(2,'0')} ${pick.ykl} / UVa ${pick.uva}</strong> — ${escapeHtml(pick.title)}<br>點下面 Ahbi 會先幫你把程式碼遮起來喔！`,
      [
        { label: '🙈 開始默背測驗', fn: () => openProblem(pick.slug, true) },
        { label: '👀 直接看解答', fn: () => openProblem(pick.slug, false) }
      ]
    );
  } else if (act === 'tip') {
    const tip = CPE_TIPS[tipIdx % CPE_TIPS.length];
    tipIdx++;
    addBotMsg(`💡 <strong>Ahbi 考場救命口訣：</strong><br>${tip}`, [
      { label: '⚡ 看完整速查/雷區', fn: () => switchTab('cheat') }
    ]);
  } else if (act === 'tour') {
    addBotMsg(
      `🧭 <strong>Ahbi 帶你 10 秒逛完 CPE 隨身站：</strong><br>` +
      `• <strong>📚 49題庫</strong>：全部 49 題詳解，點進去可按「🙈 遮住程式碼」通勤默背<br>` +
      `• <strong>🧱 概念積木</strong>：8 張跨題 C++ 語法卡，題目跟概念可互跳<br>` +
      `• <strong>⚡ 速查/雷區</strong>：4 行起手式＋你自己的踩坑紀錄<br>` +
      `• <strong>📋 49題進度</strong>：照瘋狂程設截圖順序追蹤進度`,
      [
        { label: '📚 去 49 題庫', fn: () => switchTab('problems') },
        { label: '🧱 看概念積木', fn: () => switchTab('concepts') },
        { label: '📋 看 49 題進度', fn: () => switchTab('roadmap') }
      ]
    );
  }
}

function botSubmit(e) {
  e.preventDefault();
  const inp = document.getElementById('botInput');
  const q = inp.value.trim();
  if (!q) return;
  inp.value = '';
  addBotMsg(escapeHtml(q), [], true);
  const ql = q.toLowerCase();

  if (ql.includes('進度') || ql.includes('倒數') || ql.includes('剩幾天')) {
    const exam = new Date(DATA.exam_date + 'T18:00:00+08:00');
    const days = Math.max(0, Math.ceil((exam - new Date()) / 86400000));
    addBotMsg(`📊 汪！目前已完成 <strong>${DATA.ac_count} / ${DATA.total_count} 題</strong>，距 12/8 考試還有 <strong>${days} 天</strong>！每天穩穩刷 4～5 題超穩的 🐾`, [
      { label: '📋 查看 49 題進度', fn: () => switchTab('roadmap') }
    ]);
    return;
  }
  if (ql.includes('起手') || ql.includes('雷') || ql.includes('速查') || ql.includes('坑')) {
    addBotMsg('⚡ Ahbi 幫你準備好 4 行極簡起手式跟個人踩坑雷區囉！', [
      { label: '⚡ 打開速查/雷區', fn: () => switchTab('cheat') }
    ]);
    return;
  }
  if (ql.includes('加油') || ql.includes('累') || ql.includes('緊張') || ql.includes('嗨') || ql.includes('你好') || ql.includes('ahbi') || ql.includes('汪')) {
    addBotMsg('汪汪！Ahbi 靠在你腳邊幫你打氣 🐶💙 目標是穩拿 2 題，累了就休息 5 分鐘，Ahbi 隨時都在這裡陪你！');
    return;
  }

  // 搜尋題目與概念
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
    addBotMsg(`🔍 Ahbi 幫你找到 <strong>${hitProbs.length} 題</strong>和 <strong>${hitConcepts.length} 張概念卡</strong>，直接點下面就能跳過去：`, links);
  } else {
    addBotMsg(`汪？Ahbi 找不到跟「${escapeHtml(q)}」完全符合的題目耶 🐶 試試看輸入題號（例如 <code>10035</code>、<code>YKL04</code>）或關鍵字（如 <code>sort</code>、<code>gcd</code>、<code>進度</code>）！`);
  }
}

// 支援網址 hash（方便手機加書籤直接開某頁）
function handleHash() {
  const h = location.hash.replace(/^#/, '');
  if (h.startsWith('problem/')) openProblem(h.slice(8));
  else if (h.startsWith('concept/')) openConcept(h.slice(8));
  else if (['problems', 'concepts', 'cheat', 'roadmap'].includes(h)) {
    currentTab = h; setNavActive(h); renderMain();
  } else {
    renderMain();
  }
}
window.addEventListener('hashchange', handleHash);
handleHash();
</script>
</body>
</html>
"""


def build() -> Path:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    data = collect_data()
    # 避免 JSON 裡出現 </script> 破壞 HTML
    safe_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    output_html = HTML_TEMPLATE.replace("__WIKI_JSON__", safe_json)
    out_file = DOCS_DIR / "index.html"
    out_file.write_text(output_html, encoding="utf-8")
    print(f"Built {out_file} ({len(output_html):,} bytes)")
    print(f"  Problems: {len(data['problems'])}, Concepts: {len(data['concepts'])}, Roadmap: {len(data['roadmap'])}, AC: {data['ac_count']}/{data['total_count']}")
    return out_file


if __name__ == "__main__":
    build()
