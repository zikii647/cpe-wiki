#!/usr/bin/env python3
"""
CPE 56 官方 UVa PDF 範例測資匯入工具（單一職責腳本）

功能：
1. 讀取 CPE_Practice/cpe56_catalog.json 中的 56 題清單與官方 pdf_url。
2. 保留已存在的 CPE_Practice/testcases/<code>.json（除非傳入 --force），
   將其餘題目的官方 PDF 下載至快取目錄並以 pypdf 萃取 Sample Input / Sample Output。
3. 清除頁首頁尾雜訊、保留相對縮排（min_indent dedent），輸出標準 JSON 測資檔與健檢報告。

依賴套件：pypdf（可用 `python -m pip install pypdf` 安裝）
執行指令：
    python CPE_Practice/ingest_cpe56_samples.py
    python CPE_Practice/ingest_cpe56_samples.py --cache-dir <暫存資料夾>
    python CPE_Practice/ingest_cpe56_samples.py --only cpe56012 cpe56073 --force
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
from pathlib import Path
import re
import sys
import tempfile
import urllib.request

try:
    from pypdf import PdfReader
except ImportError as exc:
    raise SystemExit(
        "缺少必要套件 pypdf，請先執行：python -m pip install pypdf"
    ) from exc


BASE_DIR = Path(__file__).resolve().parent
CATALOG_PATH = BASE_DIR / "cpe56_catalog.json"
TESTCASE_DIR = BASE_DIR / "testcases"

SAMPLE_IN_RE = re.compile(r"^\s*Sample\s+Input(?:\s+\d+)?\s*:?\s*$", re.IGNORECASE)
SAMPLE_OUT_RE = re.compile(r"^\s*Sample\s+Output(?:\s+\d+)?\s*:?\s*$", re.IGNORECASE)
INLINE_HDR_RE = re.compile(
    r"^\s*(Sample\s+(?:Input|Output)(?:\s+\d+)?)\s*:?\s+(.+?)\s*$", re.IGNORECASE
)
PAGE_NO_RE = re.compile(r"^\s*Page\s+\d+(?:\s*/\s*\d+)?\s*$", re.IGNORECASE)
LAYOUT_CODES = {"cpe56073", "cpe56074"}
NOISE_KEYWORDS = (
    "universidad de valladolid",
    "online judge",
    "acm international collegiate programming",
)


def normalize_pdf_chars(text: str) -> str:
    """修正 PDF 常見排版字元。"""
    return (
        text.replace("\r\n", "\n")
        .replace("\r", "\n")
        .replace("\x0c", "")
        .replace("\u00a0", " ")
        .replace("\u2212", "-")
        .replace("\ufb01", "fi")
        .replace("\ufb02", "fl")
    )


def is_edge_noise(line: str, uva: str, is_edge: bool) -> bool:
    """判斷是否為 UVa PDF 頁首或頁尾雜訊行。"""
    s = line.strip()
    if not s:
        return False
    low = s.lower()
    if any(k in low for k in NOISE_KEYWORDS):
        return True
    if is_edge:
        if PAGE_NO_RE.match(s):
            return True
        if uva and re.match(rf"^{re.escape(uva)}\s*[-–—:]?\s+\S+", s):
            return True
        if re.match(r"^Problem\s+[A-Z0-9]+\b", s) and len(s) < 60:
            return True
    return False


def clean_page_lines(raw_text: str, uva: str) -> list[str]:
    """清理單頁文字的頁首頁尾，保留主體縮排與空白行。"""
    norm = normalize_pdf_chars(raw_text)
    lines = [ln.rstrip() for ln in norm.split("\n")]
    non_empty_indices = [i for i, ln in enumerate(lines) if ln.strip()]
    edge_indices = set(non_empty_indices[:2] + non_empty_indices[-2:])
    cleaned: list[str] = []
    for i, ln in enumerate(lines):
        if is_edge_noise(ln, uva, i in edge_indices):
            continue
        cleaned.append(ln)
    return cleaned


def dedent_block(lines: list[str]) -> str:
    """去除區塊前後全空行，並扣除共同最小左縮排以保留相對縮排。"""
    start = 0
    while start < len(lines) and not lines[start].strip():
        start += 1
    end = len(lines)
    while end > start and not lines[end - 1].strip():
        end -= 1
    trimmed = lines[start:end]
    if not trimmed:
        return ""

    non_empty = [ln for ln in trimmed if ln.strip()]
    min_indent = min(len(ln) - len(ln.lstrip(" ")) for ln in non_empty)
    out_lines = [ln[min_indent:] if ln.strip() else "" for ln in trimmed]
    return "\n".join(out_lines) + "\n"


def parse_samples_from_lines(lines: list[str]) -> list[dict[str, str]]:
    """從清理後的文字行萃取 Sample Input / Sample Output 配對。"""
    markers: list[tuple[str, int, str | None]] = []
    for idx, ln in enumerate(lines):
        if SAMPLE_IN_RE.match(ln):
            markers.append(("in", idx, None))
        elif SAMPLE_OUT_RE.match(ln):
            markers.append(("out", idx, None))
        else:
            m = INLINE_HDR_RE.match(ln)
            if m:
                kind = "in" if "input" in m.group(1).lower() else "out"
                markers.append((kind, idx, m.group(2)))

    if not markers:
        return []

    cases: list[dict[str, str]] = []
    i = 0
    while i < len(markers) - 1:
        k1, idx1, extra1 = markers[i]
        k2, idx2, extra2 = markers[i + 1]
        if k1 == "in" and k2 == "out":
            idx_end = markers[i + 2][1] if i + 2 < len(markers) else len(lines)
            in_lines = ([extra1] if extra1 else []) + lines[idx1 + 1 : idx2]
            out_lines = ([extra2] if extra2 else []) + lines[idx2 + 1 : idx_end]
            in_txt = dedent_block(in_lines)
            out_txt = dedent_block(out_lines)
            cases.append(
                {
                    "name": f"Sample {len(cases) + 1}",
                    "input": in_txt,
                    "output": out_txt,
                }
            )
            i += 2
        else:
            i += 1
    return cases


def extract_pdf_samples(pdf_path: Path, uva: str, code: str) -> tuple[list[dict[str, str]], str]:
    """讀取 PDF 並依題型選擇 plain 或 layout 模式萃取，回傳 (cases, mode)。"""
    reader = PdfReader(str(pdf_path))
    modes = ("layout", "plain") if code in LAYOUT_CODES else ("plain", "layout")
    for mode in modes:
        all_lines: list[str] = []
        for page in reader.pages:
            try:
                if mode == "layout":
                    txt = page.extract_text(extraction_mode="layout") or ""
                else:
                    txt = page.extract_text() or ""
            except Exception:
                txt = page.extract_text() or ""
            all_lines.extend(clean_page_lines(txt, uva))
        cases = parse_samples_from_lines(all_lines)
        if cases and all(c["input"].strip() or c["output"].strip() for c in cases):
            return cases, mode
    return [], "none"


def download_pdf(url: str, dest: Path) -> None:
    """下載官方 PDF 至快取路徑（若已有有效快取則沿用）。"""
    if dest.exists() and dest.stat().st_size > 1000:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "CPE56-Sample-Ingestor/1.0"
            )
        },
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        data = resp.read()
    dest.write_bytes(data)


def detect_suspects(cases: list[dict[str, str]]) -> list[str]:
    """檢查萃取結果是否有明顯可疑異常。"""
    issues: list[str] = []
    if not cases:
        return ["未找到 Sample Input / Output"]
    for c in cases:
        name = c["name"]
        inp, out = c["input"], c["output"]
        if not inp.strip():
            issues.append(f"{name} input 為空")
        if not out.strip():
            issues.append(f"{name} output 為空")
        if len(inp) > 4000 or len(out) > 4000:
            issues.append(f"{name} 長度超過 4000 字元")
        joined = (inp + "\n" + out).lower()
        for kw in ("universidad", "online judge", "explanation", "note:", "hint:"):
            if kw in joined:
                issues.append(f"{name} 疑混入文字 ({kw})")
    return issues


def process_one(item: dict, cache_dir: Path, force: bool) -> dict:
    """處理單一題目的下載、萃取與寫檔。"""
    code = str(item["code"])
    uva = str(item["uva"])
    url = str(item["pdf_url"])
    out_file = TESTCASE_DIR / f"{code}.json"

    if out_file.exists() and not force:
        existing = json.loads(out_file.read_text(encoding="utf-8"))
        return {
            "code": code,
            "uva": uva,
            "status": "preserved",
            "mode": "existing",
            "count": len(existing),
            "issues": detect_suspects(existing),
        }

    pdf_path = cache_dir / f"{code}_UVA{uva}.pdf"
    try:
        download_pdf(url, pdf_path)
        cases, mode = extract_pdf_samples(pdf_path, uva, code)
        issues = detect_suspects(cases)
        if cases:
            TESTCASE_DIR.mkdir(parents=True, exist_ok=True)
            out_file.write_text(
                json.dumps(cases, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            return {
                "code": code,
                "uva": uva,
                "status": "ingested" if not issues else "suspect",
                "mode": mode,
                "count": len(cases),
                "issues": issues,
            }
        return {
            "code": code,
            "uva": uva,
            "status": "failed",
            "mode": mode,
            "count": 0,
            "issues": issues,
        }
    except Exception as exc:
        return {
            "code": code,
            "uva": uva,
            "status": "error",
            "mode": "none",
            "count": 0,
            "issues": [str(exc)],
        }


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass

    parser = argparse.ArgumentParser(description="匯入 CPE 56 全 56 題官方 PDF 範例測資")
    parser.add_argument("--force", action="store_true", help="覆寫已存在的 JSON 測資檔")
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=Path(tempfile.gettempdir()) / "cpe56_pdf_cache",
        help="PDF 下載快取目錄",
    )
    parser.add_argument("--only", nargs="*", help="僅處理指定的 cpe56 代碼")
    parser.add_argument("--workers", type=int, default=6, help="並行下載與解析執行緒數")
    args = parser.parse_args()

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    problems = catalog.get("problems", [])
    if args.only:
        targets = set(args.only)
        problems = [p for p in problems if p["code"] in targets]

    results: list[dict] = []
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futs = {
            pool.submit(process_one, item, args.cache_dir, args.force): item["code"]
            for item in problems
        }
        for fut in as_completed(futs):
            results.append(fut.result())

    results.sort(key=lambda r: r["code"])
    summary: dict[str, int] = {}
    for r in results:
        summary[r["status"]] = summary.get(r["status"], 0) + 1

    print("=" * 60)
    print(f"匯入完成：{len(results)} 題 -> {summary}")
    for r in results:
        if r["status"] in ("suspect", "failed", "error"):
            print(f"  [{r['status'].upper()}] {r['code']} (UVa {r['uva']}): {r['issues']}")
    print("=" * 60)


if __name__ == "__main__":
    main()
