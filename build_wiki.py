#!/usr/bin/env python3
"""
CPE 56 題 LLM Wiki 靜態網頁產生器（暖陽手帳 2.0 × Ahbi 陪讀版）
讀取 web_src/ 前端模組與 CPE_Wiki/ Markdown 筆記、cpe56_catalog.json、
cpe56_history_stats.json，產出零依賴、手機／桌機雙適配的單頁網頁：
    docs/index.html

每次 Ingest 新題目或更新筆記後，執行：
    python build_wiki.py
即可瞬間重建網頁至最新進度。
"""

from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
WIKI_DIR = BASE_DIR / "CPE_Wiki"
DOCS_DIR = BASE_DIR / "docs"
WEB_SRC_DIR = BASE_DIR / "web_src"

CATALOG_PATH = BASE_DIR / "cpe56_catalog.json"
KNOWLEDGE_PATH = BASE_DIR / "cpe56_knowledge.json"
HISTORY_STATS_PATH = BASE_DIR / "cpe56_history_stats.json"
CPE56_PROGRESS_PATH = BASE_DIR / "00_CPE56進度追蹤.md"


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
    "int", "long", "double", "float", "char", "bool", "void", "auto", "const", "size_t", "typedef", "struct",
    "string", "vector", "map", "set", "stack", "queue", "priority_queue", "pair", "stringstream", "istringstream",
    "unordered_set", "unordered_map", "using", "namespace", "std", "operator",
    "if", "else", "for", "while", "do", "break", "continue", "return", "true", "false",
    "cin", "cout", "endl", "printf", "hex", "sort", "reverse", "abs", "llabs", "min", "max", "swap", "getline",
    "next_permutation", "fixed", "setprecision", "setw", "isalpha", "isdigit", "islower", "isupper", "isspace",
    "toupper", "tolower", "sqrt", "pow", "sin", "cos", "acos", "__gcd", "LLONG_MAX",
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


def split_cpp_comment(line: str) -> tuple[str, str]:
    """用字元狀態機拆分單行程式碼與行尾 // 註解（不會誤切字串字面值中的 //）。"""
    in_dq = False
    in_sq = False
    i = 0
    n = len(line)
    while i < n:
        ch = line[i]
        if in_dq:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == '"':
                in_dq = False
            i += 1
            continue
        if in_sq:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == "'":
                in_sq = False
            i += 1
            continue
        if ch == '"':
            in_dq = True
            i += 1
            continue
        if ch == "'":
            in_sq = True
            i += 1
            continue
        if ch == "/" and i + 1 < n and line[i + 1] == "/":
            code_part = line[:i].rstrip()
            ws = line[len(code_part) : i]
            return code_part, ws + line[i:]
        i += 1
    return line, ""


CLOZE_SKIP_RE = re.compile(
    r"^(?:#\s*include\b|using\s+namespace\b|int\s+main\s*\(|return\b|[{}();]+$|else\s*\{?$)"
)
CLOZE_LOGIC_RE = re.compile(
    r"\b(?:while|for|if|else\s+if|sort|reverse|__gcd|push|pop|push_back|getline|ignore|stringstream|setprecision|setw|fabs|sqrt|pow|next_permutation|map|set|queue|stack|priority_queue|swap|min|max)\b|==|!=|<=|>=|\+=|-=|\*=|/=|%|&&|\|\|"
)


def select_cloze_lines(parsed_lines: list[tuple[int, str, str]]) -> set[int]:
    """從 C++ 程式碼中智慧挑選 3～5 行核心邏輯行供「關鍵填空（Cloze）」練習。"""
    scored: list[tuple[int, int]] = []
    for idx, code_part, cmt_part in parsed_lines:
        s = code_part.strip()
        if len(s) < 8 or CLOZE_SKIP_RE.match(s):
            continue
        score = 10
        if cmt_part.strip():
            score += 28
        if CLOZE_LOGIC_RE.search(s):
            score += 22
        if re.match(r"^cin\s*>>", s) and "while" not in s:
            score -= 12
        if re.match(r"^(?:int|long\s+long|double|char|string|bool)\s+[a-zA-Z_]\w*(?:\s*,\s*[a-zA-Z_]\w*)*\s*;$", s):
            score -= 14
        if score >= 20:
            scored.append((score, idx))

    if len(scored) < 2:
        return set()

    target = max(2, min(5, round(len(scored) * 0.45)))
    if len(scored) >= 6:
        target = max(3, target)

    scored.sort(key=lambda x: (-x[0], x[1]))
    chosen: list[int] = []
    # 先挑彼此不緊鄰的高分關鍵行，讓上下文更容易推導
    for _, ln in scored:
        if len(chosen) >= target:
            break
        if all(abs(ln - c) >= 2 for c in chosen):
            chosen.append(ln)
    # 若不夠目標數量再補齊其餘高分行
    if len(chosen) < target:
        for _, ln in scored:
            if len(chosen) >= target:
                break
            if ln not in chosen:
                chosen.append(ln)
    return set(chosen)


def render_cpp_lines(raw_code: str, *, skeleton_only: bool = False) -> tuple[str, bool, bool]:
    """將 C++ 程式碼渲染為逐行 <span class="code-line">，並偵測註解骨架與關鍵填空行。"""
    lines = raw_code.replace("\r\n", "\n").split("\n")
    parsed_lines: list[tuple[int, str, str]] = []
    for idx, line in enumerate(lines, 1):
        code_part, cmt_part = split_cpp_comment(line)
        parsed_lines.append((idx, code_part, cmt_part))

    cloze_set = set() if skeleton_only else select_cloze_lines(parsed_lines)
    rendered_lines: list[str] = []
    cmt_count = 0
    for idx, code_part, cmt_part in parsed_lines:
        has_line_cmt = bool(cmt_part.strip())
        if has_line_cmt:
            cmt_count += 1
        if skeleton_only and not has_line_cmt:
            continue
        is_cloze = idx in cloze_set
        ln_html = f'<span class="ln">{idx:02d}</span>'
        if skeleton_only:
            if code_part:
                leading = code_part[: len(code_part) - len(code_part.lstrip())]
                bar_len = max(4, min(22, len(code_part.strip()) // 2 + 2))
                placeholder = "\u00a0" * bar_len
                body_html = (
                    f'{html.escape(leading)}'
                    f'<span class="code-part is-skeleton-placeholder" aria-hidden="true">{placeholder}</span>'
                    f'<span class="cmt-part">{html.escape(cmt_part)}</span>'
                )
            else:
                body_html = f'<span class="cmt-part">{html.escape(cmt_part)}</span>'
        elif code_part and cmt_part:
            body_html = f'<span class="code-part">{highlight_cpp(code_part)}</span><span class="cmt-part">{html.escape(cmt_part)}</span>'
        elif code_part:
            body_html = f'<span class="code-part">{highlight_cpp(code_part)}</span>'
        elif cmt_part:
            body_html = f'<span class="cmt-part">{html.escape(cmt_part)}</span>'
        else:
            body_html = '<span class="code-part"> </span>'
        line_cls = "code-line has-cmt" if has_line_cmt else "code-line no-cmt"
        cloze_attrs = ""
        if is_cloze:
            line_cls += " is-cloze"
            cloze_attrs = ' data-cloze="1" onclick="toggleClozeLine(this)" title="關鍵填空：點擊揭曉或隱藏這一行"'
        rendered_lines.append(f'<span class="{line_cls}"{cloze_attrs}>{ln_html}{body_html}</span>')
    return "".join(rendered_lines), cmt_count > 0, len(cloze_set) > 0


def render_code_block(
    raw_code: str,
    lang: str,
    *,
    allow_modes: bool = True,
    default_mode: str = "full",
    code_id: str | None = None,
    label: str | None = None,
    skeleton_only: bool = False,
) -> tuple[str, bool]:
    """產生支援 5 段切換（含註解 / 關鍵填空 / 註解骨架 / 純淨版 / 全遮）或純骨架模式的程式碼區塊。"""
    is_cpp = lang in ("cpp", "c++", "c")
    use_skeleton_only = bool(skeleton_only and is_cpp)
    if is_cpp:
        rendered, has_comments, has_cloze = render_cpp_lines(raw_code, skeleton_only=use_skeleton_only)
    else:
        rendered = html.escape(raw_code)
        has_comments = False
        has_cloze = False

    mode_cls = " mode-skeleton is-skeleton-only" if use_skeleton_only else (f" mode-{default_mode}" if is_cpp else "")
    btns: list[str] = []
    if use_skeleton_only:
        btns.append('<span class="code-lock-pill">純骨架模式 · 不含程式碼</span>')
        btns.append('<button type="button" class="code-btn code-wrap-btn" onclick="toggleCodeWrap()" title="切換長行自動換行或橫向捲動">換行</button>')
        btns.append('<button type="button" class="code-btn" data-skeleton-mask="1" onclick="toggleSkeletonMask(this)">全遮</button>')
    else:
        if allow_modes and is_cpp:
            def btn(mode: str, text: str) -> str:
                act = " active" if default_mode == mode else ""
                return f'<button class="code-btn{act}" data-mode="{mode}" onclick="setCodeMode(this,\'{mode}\')">{text}</button>'

            btns.append(btn("full", "含註解"))
            if has_cloze:
                btns.append(btn("cloze", "關鍵填空"))
                btns.append('<button type="button" class="code-btn cloze-toggle-all" onclick="toggleAllClozeLines(this)">全部揭曉</button>')
            if has_comments:
                btns.append(btn("skeleton", "註解骨架"))
                btns.append(btn("clean", "純淨版"))
            btns.append(btn("mask", "全遮"))
        btns.append('<button type="button" class="code-btn code-wrap-btn" onclick="toggleCodeWrap()" title="切換長行自動換行或橫向捲動">換行</button>')
        btns.append('<button class="code-btn copy-btn" onclick="copyCode(this)">複製</button>')

    id_attr = f' id="{code_id}"' if code_id else ""
    skel_attr = ' data-skeleton-only="1"' if use_skeleton_only else ""
    head_label = label or (lang.upper() or "CODE")
    raw_textarea = "" if use_skeleton_only else f'<textarea class="code-raw" aria-hidden="true">{html.escape(raw_code)}</textarea>'
    block_html = (
        f'<div class="code-wrap{mode_cls}"{skel_attr}>'
        f'<div class="code-head">'
        f'<span class="code-lang">{html.escape(head_label)}</span>'
        f'<div class="code-actions">{"".join(btns)}</div>'
        f"</div>"
        f'<pre class="code-pre"{id_attr}><code>{rendered}</code></pre>'
        f"{raw_textarea}"
        f"</div>"
    )
    return block_html, has_comments


def render_inline(text: str, valid_cpe56_codes: set[str] | None = None) -> str:
    """處理行內 Markdown：程式碼、連結、粗體、斜體、數學式。"""
    code_spans: list[str] = []

    def save_code(m: re.Match) -> str:
        raw = m.group(2)
        if len(raw) >= 2 and raw.startswith(" ") and raw.endswith(" ") and raw.strip():
            raw = raw[1:-1]
        idx = len(code_spans)
        mc = re.fullmatch(r"(cpe56\d{3})(?:\s*(?:\(\d+\)|/\s*UVa\s*\d+))?", raw.strip(), re.I)
        if mc:
            code = mc.group(1).lower()
            if valid_cpe56_codes is None or code in valid_cpe56_codes:
                code_spans.append(
                    f'<a href="#cpe56/{code}" class="wiki-link prob-code-link" '
                    f'onclick="event.stopPropagation();openCpe56Problem(\'{code}\');return false;" '
                    f'title="開啟 {code} 題目詳情">{html.escape(raw)}</a>'
                )
                return f"\x00CODE{idx}\x00"
        cls_attr = ' class="code-sym"' if raw in ("``", "''") else ""
        code_spans.append(f"<code{cls_attr}>{html.escape(raw)}</code>")
        return f"\x00CODE{idx}\x00"

    text = re.sub(r"(?<!`)(`+)(?!`)(.+?)(?<!`)\1(?!`)", save_code, text)
    text = html.escape(text)
    text = render_inline_math(text)

    def link_repl(m: re.Match) -> str:
        label, target = m.group(1), m.group(2)
        if "concepts/" in target and target.endswith(".md"):
            slug = Path(target).stem
            return f'<a href="#concept/{slug}" class="wiki-link" onclick="openConcept(\'{slug}\');return false;">{label}</a>'
        if "problems/" in target and target.endswith(".md"):
            slug = Path(target).stem
            mc = re.match(r"^cpe56-(\d{3})-", slug)
            if mc:
                code = f"cpe56{mc.group(1)}"
                return f'<a href="#cpe56/{code}" class="wiki-link" onclick="openCpe56Problem(\'{code}\');return false;">{label}</a>'
            return f'<a href="#problem/{slug}" class="wiki-link" onclick="openProblem(\'{slug}\');return false;">{label}</a>'
        if target.endswith(".md"):
            return f'<span class="wiki-ref">{label}</span>'
        if not re.match(r"^(?:https?://|mailto:|#|/)", target, re.I):
            return f'<span class="wiki-ref">{label}</span>'
        return f'<a href="{target}" target="_blank" rel="noopener noreferrer">{label}</a>'

    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link_repl, text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)

    for idx, span in enumerate(code_spans):
        text = text.replace(f"\x00CODE{idx}\x00", span)
    return text


def md_to_html(
    md: str,
    *,
    hide_first_h1: bool = True,
    allow_code_mask: bool = False,
    valid_cpe56_codes: set[str] | None = None,
) -> str:
    """將結構化筆記 Markdown 轉為乾淨的語意化 HTML。"""
    _, md = parse_frontmatter(md)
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
            code_id = f"cb-{code_block_idx}"
            code_block_idx += 1
            block_html, _ = render_code_block(
                raw_code, lang, allow_modes=allow_code_mask, default_mode="full", code_id=code_id
            )
            out.append(block_html)
            continue

        hm = re.match(r"^(#{1,4})\s+(.*)$", stripped)
        if hm:
            lvl = len(hm.group(1))
            if lvl == 1 and hide_first_h1 and not skipped_h1:
                skipped_h1 = True
                i += 1
                continue
            out.append(f"<h{lvl}>{render_inline(hm.group(2), valid_cpe56_codes)}</h{lvl}>")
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
                out.append(f"<blockquote{alert_cls}>" + "<br>".join(render_inline(x, valid_cpe56_codes) for x in q_lines) + "</blockquote>")
            continue

        if "|" in stripped and i + 1 < len(lines) and re.match(r"^\|?[\s:\-|]+\|?$", lines[i + 1].strip()):
            header_cells = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
            rows: list[list[str]] = []
            while i < len(lines) and "|" in lines[i] and lines[i].strip():
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            ths = "".join(f"<th>{render_inline(c, valid_cpe56_codes)}</th>" for c in header_cells)
            trs = "".join(
                "<tr>" + "".join(f"<td>{render_inline(c, valid_cpe56_codes)}</td>" for c in r) + "</tr>"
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
                    items.append(f"<li{cls}>{render_inline(re.sub(r'^[-*]\s+', '', s), valid_cpe56_codes)}</li>")
                    i += 1
                else:
                    break
            out.append("<ul>" + "".join(items) + "</ul>")
            continue

        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < len(lines):
                s = lines[i].strip()
                if re.match(r"^\d+\.\s+", s):
                    items.append(f"<li>{render_inline(re.sub(r'^\d+\.\s+', '', s), valid_cpe56_codes)}</li>")
                    i += 1
                elif re.match(r"^[-*]\s+", s) and (len(lines[i]) - len(lines[i].lstrip())) >= 2:
                    items.append(f'<li class="sub-li">{render_inline(re.sub(r"^[-*]\s+", "", s), valid_cpe56_codes)}</li>')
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
        out.append("<p>" + "<br>".join(render_inline(x, valid_cpe56_codes) for x in p_lines) + "</p>")

    return "\n".join(out)


def parse_cpe56_progress(path: Path) -> dict[str, dict]:
    """從 00_CPE56進度追蹤.md 解析 56 題狀態與備註（以 code 為 key）。"""
    out: dict[str, dict] = {}
    if not path.exists():
        return out
    for line in path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s.startswith("|"):
            continue
        cells = [c.strip() for c in s.strip("|").split("|")]
        if len(cells) == 7 and cells[0].isdigit():
            code = cells[2]
            status_text = cells[5]
            if "已AC" in status_text:
                state, label = "ac", "已 AC"
            elif "進行中" in status_text:
                state, label = "wip", "練習中"
            elif "跳過" in status_text:
                state, label = "skip", "跳過"
            else:
                state, label = "todo", "待練"
            out[code] = {
                "state": state,
                "status_text": label,
                "note": cells[6],
            }
    return out


LEGACY_WORDS = ("12/08", "12-08", "1208", "10878", "命中熱度", "非49", "非 CPE49", "CPE 49", "CPE49", "舊制", "沿用", "Tier A", "Tier B", "Tier C", "實戰復盤")


def sanitize_note_md(body: str) -> str:
    """移除舊制標籤、舊日期狀態與過往場次復盤行，只保留純粹的題解精華。"""
    cleaned_lines: list[str] = []
    for line in body.replace("\r\n", "\n").splitlines():
        s = line.strip()
        if s.startswith("> **狀態**") or s.startswith("> **12/08") or "命中熱度" in s:
            continue
        if any(bad in line for bad in LEGACY_WORDS):
            continue
        cleaned_lines.append(line)
    return "\n".join(cleaned_lines)


def parse_syntax_glossary(path: Path, valid_cpe56_codes: set[str] | None = None) -> list[dict]:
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
            cur_group = {"group": render_inline(s[3:].strip(), valid_cpe56_codes), "items": []}
            groups.append(cur_group)
        elif s.startswith("### ") and cur_group is not None:
            if cur_item:
                cur_group["items"].append(cur_item)
            raw_title = s[4:].strip()
            cur_item = {
                "title_raw": raw_title,
                "title": render_inline(raw_title, valid_cpe56_codes),
                "bullets": [],
                "cppref_path": "",
                "cppref_url": "",
            }
        elif cur_item is not None and s.startswith("> cppref:"):
            raw_ref = s[len("> cppref:") :].strip()
            if "|" in raw_ref:
                ref_path, ref_url = [x.strip() for x in raw_ref.split("|", 1)]
            else:
                ref_path, ref_url = raw_ref, ""
            cur_item["cppref_path"] = ref_path
            cur_item["cppref_url"] = ref_url
        elif cur_item is not None and re.match(r"^(?:[-*]|\d+\.)\s+", s):
            cur_item["bullets"].append(render_inline(re.sub(r"^(?:[-*]|\d+\.)\s+", "", s), valid_cpe56_codes))
    if cur_item and cur_group:
        cur_group["items"].append(cur_item)
    return groups


def parse_log_timeline(log_path: Path) -> list[dict]:
    """將 log.md 解析為完整的 CPE 49 → CPE 56 網站演進時間軸。"""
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
            title_raw = m.group(2).strip()
            current = {"time": m.group(1).strip(), "title": title_raw, "items": []}
            continue
        if current and re.match(r"^[-*]\s+", s):
            current["items"].append(re.sub(r"^[-*]\s+", "", s))
    if current:
        entries.append(current)

    return [
        {
            "time": ent["time"],
            "title": render_inline(ent["title"]),
            "items": [render_inline(x) for x in ent["items"]],
        }
        for ent in entries
    ]


def load_cpe56_knowledge(path: Path) -> dict[str, dict]:
    """讀取 CPE 56 結構化教學知識包與每題客製化易錯便利貼標籤（無外部依賴）。"""
    if not path.exists():
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    probs = raw.get("problems", {}) if isinstance(raw, dict) else {}
    out: dict[str, dict] = {}
    if isinstance(probs, dict):
        for code, entry in probs.items():
            if not isinstance(entry, dict):
                continue
            out[str(code)] = {
                "aliases": [str(x).strip() for x in entry.get("aliases", []) if str(x).strip()],
                "io_spec": str(entry.get("io_spec", "")).strip(),
                "core_pattern": str(entry.get("core_pattern", "")).strip(),
                "pitfalls": [str(x).strip() for x in entry.get("pitfalls", []) if str(x).strip()],
                "hints": [str(x).strip() for x in entry.get("hints", []) if str(x).strip()],
                "common_bugs": [str(x).strip() for x in entry.get("common_bugs", []) if str(x).strip()],
                "hidden_focus": str(entry.get("hidden_focus", "")).strip(),
            }
    return out


def extract_pitfalls_fallback(body: str) -> list[str]:
    """當知識包缺少條目時，從筆記「四、常見地雷」擷取標題作為備援標籤。"""
    m = re.search(r"##\s*四、[^\n]*\n(.*)", body, re.S)
    if not m:
        return []
    out: list[str] = []
    for line in m.group(1).splitlines():
        hm = re.match(r"^\s*\d+\.\s+\*\*(.+?)\*\*", line)
        if hm:
            clean = re.sub(r"`+", "", hm.group(1)).strip("：: ")
            if clean:
                out.append(clean[:26])
    return out[:5]


def extract_summary(body: str) -> str:
    """抓取「題目一句話」作為卡片摘要。"""
    m = re.search(r"##\s*一、題目一句話\s*\n+(.+)", body)
    if m:
        return render_inline(m.group(1).strip())
    return ""


def extract_flash_and_skeleton(body: str) -> tuple[str, str, bool, str]:
    """抽取盲寫專用的「中文註解骨架」與純淨原始程式碼 `raw_code`（閃卡背面改由前端自 `html` 按需擷取，避免重複塞入 ~480 KB HTML）。"""
    m_code = re.search(r"```(?:cpp|c\+\+)\n(.*?)```", body, re.S)
    skeleton_html = ""
    has_comments = False
    raw_code = ""
    if m_code:
        raw_code = m_code.group(1).strip("\n")
        _, has_comments = render_code_block(
            raw_code, "cpp", allow_modes=True, default_mode="full", label="極簡 AC 程式碼"
        )
        if has_comments:
            skeleton_html, _ = render_code_block(
                raw_code, "cpp", allow_modes=False, default_mode="skeleton",
                label="中文註解骨架（照步驟盲寫）", skeleton_only=True
            )
    return "", skeleton_html, has_comments, raw_code


def minify_css_safe(css: str) -> str:
    """安全輕量壓縮 CSS：移除區塊註解、行首尾多餘空白與空白行，不改動屬性值內空白以確保 calc() 與內容零風險。"""
    no_comments = re.sub(r"/\*[\s\S]*?\*/", "", css)
    lines = [ln.strip() for ln in no_comments.splitlines()]
    return "\n".join(ln for ln in lines if ln)


def collect_data() -> dict:
    # 先讀取 CPE 56 清單，僅納管屬於 CPE 56 題庫的參考筆記
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8")) if CATALOG_PATH.exists() else {"meta": {}, "categories": [], "problems": []}
    cpe56_uvas = {str(x["uva"]) for x in catalog.get("problems", [])}
    valid_cpe56_codes = {str(x["code"]).lower() for x in catalog.get("problems", [])}

    problems: list[dict] = []
    prob_by_uva: dict[str, dict] = {}
    prob_dir = WIKI_DIR / "problems"
    if prob_dir.exists():
        for p in sorted(prob_dir.glob("cpe56-*.md")):
            meta, raw_body = parse_frontmatter(p.read_text(encoding="utf-8"))
            uva = str(meta.get("uva", ""))
            if uva not in cpe56_uvas:
                continue

            body = sanitize_note_md(raw_body)
            slug = p.stem
            order = int(meta.get("order", 999))
            cpe56_code = str(meta.get("cpe56", ""))

            flash_back, skeleton_html, has_comments, raw_code = extract_flash_and_skeleton(body)
            prob_obj = {
                "slug": slug,
                "order": order,
                "cpe56": cpe56_code,
                "uva": uva,
                "title": str(meta.get("title", slug)),
                "difficulty": int(meta.get("difficulty", 1)),
                "tags": [t for t in meta.get("tags", []) if not any(b in str(t) for b in LEGACY_WORDS)],
                "concepts": meta.get("concepts", []),
                "summary": extract_summary(body),
                "flash_back": flash_back,
                "skeleton_html": skeleton_html,
                "has_comments": has_comments,
                "raw_code": raw_code,
                "html": md_to_html(body, hide_first_h1=True, allow_code_mask=True),
            }
            problems.append(prob_obj)

            prev = prob_by_uva.get(uva)
            if prev is None or (cpe56_code and not prev.get("cpe56")):
                prob_by_uva[uva] = prob_obj

    problems.sort(key=lambda x: x["order"])

    concepts: list[dict] = []
    concept_dir = WIKI_DIR / "concepts"
    if concept_dir.exists():
        for c in sorted(concept_dir.glob("*.md")):
            meta, body = parse_frontmatter(c.read_text(encoding="utf-8"))
            clean_body = sanitize_note_md(body)
            concepts.append(
                {
                    "slug": c.stem,
                    "title": str(meta.get("title", c.stem)),
                    "tags": meta.get("tags", []),
                    "related_problems": meta.get("related_problems", []),
                    "html": md_to_html(
                        clean_body,
                        hide_first_h1=True,
                        allow_code_mask=False,
                        valid_cpe56_codes=valid_cpe56_codes,
                    ),
                }
            )
    concepts.sort(key=lambda x: (-len(x["related_problems"]), x["slug"]))

    history_stats = json.loads(HISTORY_STATS_PATH.read_text(encoding="utf-8")) if HISTORY_STATS_PATH.exists() else {}
    hist_by_code = history_stats.get("by_code", {})
    knowledge_by_code = load_cpe56_knowledge(KNOWLEDGE_PATH)
    progress_56 = parse_cpe56_progress(CPE56_PROGRESS_PATH)
    testcase_dir = BASE_DIR / "testcases"

    samples_by_key: dict[str, list[dict]] = {}
    if testcase_dir.exists():
        for jf in testcase_dir.glob("*.json"):
            try:
                raw_cases = json.loads(jf.read_text(encoding="utf-8"))
                if isinstance(raw_cases, list):
                    samples_by_key[jf.stem] = [
                        {
                            "name": str(c.get("name") or f"Sample {idx}"),
                            "input": str(c.get("input", ""))[:4000],
                            "output": str(c.get("output", ""))[:4000],
                            "hidden": bool(c.get("hidden", False)),
                        }
                        for idx, c in enumerate(raw_cases[:4], 1)
                        if isinstance(c, dict)
                    ]
            except Exception:
                pass

    cpe56_problems: list[dict] = []
    hist_appeared_clean = 0
    hist_total_app_clean = 0
    for item in catalog.get("problems", []):
        code = item["code"]
        uva = str(item["uva"])
        prog = progress_56.get(code, {"state": "todo", "status_text": "待練", "note": ""})
        hist = hist_by_code.get(code, {})
        clean_apps = [a for a in hist.get("appearances", []) if str(a.get("date", "")) != "2026-12-08"]
        h_cnt = len(clean_apps)
        if h_cnt > 0:
            hist_appeared_clean += 1
            hist_total_app_clean += h_cnt
        last_d = max((str(a.get("date", "")) for a in clean_apps), default="")
        linked = prob_by_uva.get(uva)
        item_samples = samples_by_key.get(code) or samples_by_key.get(uva) or []
        has_tc_dir = (testcase_dir / code).is_dir() or (testcase_dir / uva).is_dir()
        k_entry = knowledge_by_code.get(code, {})
        pitfalls = list(k_entry.get("pitfalls", []))
        if not pitfalls and linked:
            md_path = prob_dir / f"{linked['slug']}.md"
            if md_path.exists():
                _, raw_md_body = parse_frontmatter(md_path.read_text(encoding="utf-8"))
                pitfalls = extract_pitfalls_fallback(sanitize_note_md(raw_md_body))
        knowledge_obj = {
            "aliases": k_entry.get("aliases", []),
            "io_spec": k_entry.get("io_spec", ""),
            "core_pattern": k_entry.get("core_pattern", ""),
            "hints": k_entry.get("hints", []),
            "common_bugs": k_entry.get("common_bugs", []),
            "hidden_focus": k_entry.get("hidden_focus", ""),
        }
        cpe56_problems.append(
            {
                **item,
                "state": prog["state"],
                "status_text": prog["status_text"],
                "note": prog["note"],
                "problem_slug": linked["slug"] if linked else "",
                "pitfalls": pitfalls,
                "knowledge": knowledge_obj,
                "samples": item_samples,
                "has_local_cases": bool(item_samples or has_tc_dir),
                "history_count": h_cnt,
                "last_date": last_d,
                "appearances": clean_apps,
            }
        )

    cheat_path = BASE_DIR / "00_極簡起手式與速查表.md"
    if cheat_path.exists():
        _, cheat_body = parse_frontmatter(cheat_path.read_text(encoding="utf-8"))
        cheat_html = md_to_html(cheat_body, hide_first_h1=True)
    else:
        cheat_html = ""

    exam_path = WIKI_DIR / "exam-guide.md"
    if exam_path.exists():
        _, exam_body = parse_frontmatter(exam_path.read_text(encoding="utf-8"))
        exam_html = md_to_html(exam_body, hide_first_h1=True)
    else:
        exam_html = ""

    uva_to_code = {str(x["uva"]): x["code"] for x in catalog.get("problems", [])}
    syntax_groups = parse_syntax_glossary(WIKI_DIR / "syntax-glossary.md", valid_cpe56_codes)
    log_timeline = parse_log_timeline(WIKI_DIR / "log.md")

    ac_56 = sum(1 for r in cpe56_problems if r["state"] == "ac")
    total_56 = len(cpe56_problems) or 56
    target_exam = catalog.get("meta", {}).get("target_exam", {})

    return {
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "exam_date": target_exam.get("date", "2027-03-23"),
        "exam_label": target_exam.get("label", "2027-03-23（二）正式場"),
        "exams": catalog.get("meta", {}).get("exams", []),
        "meta": catalog.get("meta", {}),
        "ac_count": ac_56,
        "total_count": total_56,
        "cpe56": {
            "categories": catalog.get("categories", []),
            "problems": cpe56_problems,
            "history_summary": {
                "total_exams": max(0, int(history_stats.get("total_exams_in_dataset", 65)) - 1),
                "date_range": ["2010-06-09", "2026-10-06"],
                "appeared_count": hist_appeared_clean,
                "total_appearances": hist_total_app_clean,
            },
        },
        "problems": problems,
        "concepts": concepts,
        "cheat_html": cheat_html,
        "exam_html": exam_html,
        "syntax_groups": syntax_groups,
        "log_timeline": log_timeline,
    }


def build() -> Path:
    required_files = [
        WEB_SRC_DIR / "template.html",
        WEB_SRC_DIR / "styles.css",
        WEB_SRC_DIR / "app.js",
        WEB_SRC_DIR / "ahbi.js",
        WEB_SRC_DIR / "cloud.js",
        WEB_SRC_DIR / "manifest.webmanifest",
        WEB_SRC_DIR / "sw.js",
        WEB_SRC_DIR / "privacy.html",
        WEB_SRC_DIR / "robots.txt",
        WEB_SRC_DIR / "sitemap.xml",
        WEB_SRC_DIR / "assets" / "ahbi_run.png",
        WEB_SRC_DIR / "assets" / "ahbi_sit.png",
        WEB_SRC_DIR / "assets" / "ahbi_sleep.png",
        WEB_SRC_DIR / "assets" / "ahbi_celebrate.png",
        WEB_SRC_DIR / "assets" / "ahbi_confused.png",
    ]
    for f in required_files:
        if not f.exists():
            raise FileNotFoundError(f"缺少前端模組檔案：{f}")

    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    assets_dir = WEB_SRC_DIR / "assets"
    if assets_dir.is_dir():
        for asset in assets_dir.iterdir():
            if asset.is_file():
                shutil.copyfile(asset, DOCS_DIR / asset.name)
    data = collect_data()
    safe_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")

    cfg_path = WEB_SRC_DIR / "firebase_config.json"
    if cfg_path.exists():
        cloud_cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    else:
        cloud_cfg = {"firebase": {}, "ownerEmailHash": ""}

    raw_owner_email = str(cloud_cfg.pop("ownerEmail", "") or "").strip().lower()
    if raw_owner_email and not cloud_cfg.get("ownerEmailHash"):
        cloud_cfg["ownerEmailHash"] = hashlib.sha256(raw_owner_email.encode("utf-8")).hexdigest()

    cloud_marker = '/*__CLOUD_CONFIG__*/{ "firebase": {}, "ownerEmailHash": "" }'
    cloud_js = (WEB_SRC_DIR / "cloud.js").read_text(encoding="utf-8")
    if cloud_marker not in cloud_js:
        raise RuntimeError("cloud.js 缺少 /*__CLOUD_CONFIG__*/ 注入標記")
    cloud_js = cloud_js.replace(
        cloud_marker, json.dumps(cloud_cfg, ensure_ascii=False).replace("</", "<\\/"), 1
    )

    tpl = (WEB_SRC_DIR / "template.html").read_text(encoding="utf-8")
    css = minify_css_safe((WEB_SRC_DIR / "styles.css").read_text(encoding="utf-8"))
    js = (
        (WEB_SRC_DIR / "app.js").read_text(encoding="utf-8")
        + "\n\n"
        + (WEB_SRC_DIR / "ahbi.js").read_text(encoding="utf-8")
        + "\n\n"
        + cloud_js
    )

    output_html = (
        tpl.replace("/*__WIKI_CSS__*/", css)
        .replace("__WIKI_JSON__", safe_json)
        .replace("/*__WIKI_JS__*/", js)
    )
    out_file = DOCS_DIR / "index.html"
    out_file.write_text(output_html, encoding="utf-8")

    privacy_src = (WEB_SRC_DIR / "privacy.html").read_text(encoding="utf-8")
    shutil.copyfile(WEB_SRC_DIR / "privacy.html", DOCS_DIR / "privacy.html")
    shutil.copyfile(WEB_SRC_DIR / "robots.txt", DOCS_DIR / "robots.txt")
    today_iso = datetime.now().strftime("%Y-%m-%d")
    sitemap_src = (WEB_SRC_DIR / "sitemap.xml").read_text(encoding="utf-8")
    (DOCS_DIR / "sitemap.xml").write_text(
        sitemap_src.replace("__LASTMOD__", today_iso), encoding="utf-8"
    )

    manifest_src = (WEB_SRC_DIR / "manifest.webmanifest").read_text(encoding="utf-8")
    shutil.copyfile(WEB_SRC_DIR / "manifest.webmanifest", DOCS_DIR / "manifest.webmanifest")
    sw_src = (WEB_SRC_DIR / "sw.js").read_text(encoding="utf-8")
    if "__PWA_CACHE_VERSION__" not in sw_src:
        raise RuntimeError("sw.js 缺少 __PWA_CACHE_VERSION__ 標記")
    pwa_hash = hashlib.sha256((output_html + privacy_src + manifest_src + sw_src).encode("utf-8")).hexdigest()[:10]
    sw_out = sw_src.replace("__PWA_CACHE_VERSION__", pwa_hash)
    (DOCS_DIR / "sw.js").write_text(sw_out, encoding="utf-8")

    c56_cnt = len(data["cpe56"]["problems"])
    kn_cnt = sum(1 for r in data["cpe56"]["problems"] if r.get("pitfalls") and r.get("knowledge", {}).get("core_pattern"))
    print(f"Built {out_file} ({len(output_html):,} bytes)")
    print(f"  PWA: manifest.webmanifest + sw.js (v{pwa_hash})")
    print(f"  CPE56: {data['ac_count']}/{data['total_count']} AC (catalog={c56_cnt}, ingested={kn_cnt})")
    print(f"  Notes: {len(data['problems'])}, Concepts: {len(data['concepts'])}, Logs: {len(data['log_timeline'])}")
    return out_file


if __name__ == "__main__":
    build()
