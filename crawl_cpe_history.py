"""CPE 歷屆考題爬蟲 (https://cpe.mcu.edu.tw/history.php)

單一職責：解析 CPE 歷屆考試清單，並下載各場次題目頁、題目檔案（PDF / 測資等）、
歷次考題一覽頁，以及選配的歷屆結果報告 PDF，支援斷點續傳與禮貌延遲。

依賴套件：
    pip install requests beautifulsoup4
"""

from __future__ import annotations

import argparse
import csv
import json
import mimetypes
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Iterable
from urllib.parse import unquote, urljoin, urlparse

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://cpe.mcu.edu.tw/"
HISTORY_URL = "https://cpe.mcu.edu.tw/history.php"
PROBLEMS_OVERVIEW_URL = "https://cpe.mcu.edu.tw/cpe/test_data/problems"

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
}

DOWNLOADABLE_EXTS = {
    ".pdf", ".zip", ".rar", ".7z", ".tar", ".gz", ".tgz",
    ".txt", ".in", ".out", ".ans", ".dat", ".csv",
    ".c", ".cpp", ".cc", ".py", ".java",
    ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
}

# 跳過站內導覽與外部無關連結
SKIP_LINK_KEYWORDS = (
    "index.php", "newest.php", "environment.php", "cpe_book.php",
    "history.php", "grade.php", "staff.php", "company.php",
    "contact.php", "linker.php", "short_code.php", "translate.google.com",
    "mailto:", "javascript:", "#",
)


@dataclass
class ExamEntry:
    date: str
    problems_url: str
    scoreboard_url: str = ""
    report_pdf_url: str = ""
    downloaded_files: list[str] = field(default_factory=list)
    linked_pages: list[dict[str, str]] = field(default_factory=list)
    error: str = ""


def sanitize_filename(name: str) -> str:
    name = unquote(name).strip()
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", name)
    name = re.sub(r"\s+", " ", name).strip(" .")
    return name or "unnamed_file"


def filename_from_response(url: str, resp: requests.Response, fallback_stem: str) -> str:
    # 優先讀取 Content-Disposition
    cd = resp.headers.get("Content-Disposition", "")
    match_star = re.search(r"filename\*\s*=\s*UTF-8''([^;\r\n]+)", cd, re.IGNORECASE)
    if match_star:
        return sanitize_filename(match_star.group(1))
    match_plain = re.search(r'filename\s*=\s*"?([^";\r\n]+)"?', cd, re.IGNORECASE)
    if match_plain:
        return sanitize_filename(match_plain.group(1))

    # 次之從 URL path 推斷
    parsed = urlparse(resp.url or url)
    path_name = Path(unquote(parsed.path)).name
    if path_name and "." in path_name and not path_name.lower().endswith(".php"):
        return sanitize_filename(path_name)

    # 最後依 Content-Type 補副檔名
    content_type = (resp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
    ext = mimetypes.guess_extension(content_type) or ""
    if content_type == "text/plain" and not ext:
        ext = ".txt"
    if content_type == "application/pdf":
        ext = ".pdf"
    if not ext:
        ext = ".html" if "html" in content_type else ".bin"
    return sanitize_filename(f"{fallback_stem}{ext}")


def parse_history_html(html: str) -> list[ExamEntry]:
    soup = BeautifulSoup(html, "html.parser")
    entries: list[ExamEntry] = []

    for table in soup.select("table.mtable"):
        for tr in table.find_all("tr"):
            tds = tr.find_all("td")
            if len(tds) < 2:
                continue
            date_text = tds[0].get_text(strip=True)
            if not re.match(r"^\d{4}/\d{2}/\d{2}$", date_text):
                continue

            date_norm = date_text.replace("/", "-")
            problems_url = ""
            scoreboard_url = ""
            report_pdf_url = ""

            for a in tds[1].find_all("a", href=True):
                href = urljoin(HISTORY_URL, a["href"].strip())
                text = a.get_text(strip=True)
                if "考試題目" in text or "/test_data/" in href:
                    problems_url = href
                elif "成績表" in text or "/scoreboard/" in href:
                    scoreboard_url = href
                elif "結果報告" in text or href.lower().endswith(".pdf"):
                    report_pdf_url = href

            if problems_url:
                entries.append(
                    ExamEntry(
                        date=date_norm,
                        problems_url=problems_url,
                        scoreboard_url=scoreboard_url,
                        report_pdf_url=report_pdf_url,
                    )
                )

    return entries


def is_candidate_resource(href: str, base_url: str) -> bool:
    raw = href.strip()
    if not raw:
        return False
    lower = raw.lower()
    if any(k in lower for k in SKIP_LINK_KEYWORDS):
        return False

    full = urljoin(base_url, raw)
    parsed = urlparse(full)
    if parsed.scheme not in ("http", "https"):
        return False

    # 下載已知副檔名，或 cpe.mcu.edu.tw 網域下與題目/檔案相關的路徑
    ext = Path(parsed.path).suffix.lower()
    if ext in DOWNLOADABLE_EXTS:
        return True

    if parsed.netloc.endswith("cpe.mcu.edu.tw"):
        path_lower = parsed.path.lower()
        if any(seg in path_lower for seg in ("/test_data/", "/file/", "/pdf/", "/problem", "/doc/")):
            return True

    return False


def download_file(
    session: requests.Session,
    url: str,
    dest_dir: Path,
    fallback_stem: str,
    timeout: int,
    delay: float,
    overwrite: bool = False,
) -> Path | None:
    parsed = urlparse(url)
    guessed_name = Path(unquote(parsed.path)).name
    if (
        not overwrite
        and guessed_name
        and "." in guessed_name
        and not guessed_name.lower().endswith(".php")
    ):
        candidate = dest_dir / sanitize_filename(guessed_name)
        if candidate.exists() and candidate.stat().st_size > 0:
            return candidate

    time.sleep(delay)
    resp = session.get(url, timeout=timeout, stream=True)
    resp.raise_for_status()

    filename = filename_from_response(url, resp, fallback_stem)
    dest_path = dest_dir / filename
    if not overwrite and dest_path.exists() and dest_path.stat().st_size > 0:
        resp.close()
        return dest_path

    dest_dir.mkdir(parents=True, exist_ok=True)
    with dest_path.open("wb") as f:
        for chunk in resp.iter_content(chunk_size=65536):
            if chunk:
                f.write(chunk)
    return dest_path


def crawl_exam(
    session: requests.Session,
    entry: ExamEntry,
    output_dir: Path,
    with_reports: bool,
    pages_only: bool,
    timeout: int,
    delay: float,
    overwrite: bool,
) -> None:
    exam_dir = output_dir / "exams" / entry.date
    exam_dir.mkdir(parents=True, exist_ok=True)
    page_path = exam_dir / "page.html"

    # 1. 下載該場次的考試題目主頁
    if page_path.exists() and not overwrite:
        html = page_path.read_text(encoding="utf-8", errors="replace")
    else:
        time.sleep(delay)
        resp = session.get(entry.problems_url, timeout=timeout)
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding or "utf-8"
        html = resp.text
        page_path.write_text(html, encoding="utf-8")

    if pages_only:
        return

    # 2. 解析頁面內的題目與測資連結
    soup = BeautifulSoup(html, "html.parser")
    seen_urls: set[str] = set()
    resource_idx = 0

    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        full_url = urljoin(entry.problems_url, href)
        link_text = a.get_text(" ", strip=True)

        if full_url in seen_urls or full_url.rstrip("/") == entry.problems_url.rstrip("/"):
            continue
        seen_urls.add(full_url)

        if not is_candidate_resource(href, entry.problems_url):
            # 保留外部參考連結紀錄（例如 UVa / OnlineJudge）
            if full_url.startswith(("http://", "https://")) and not any(
                k in full_url.lower() for k in SKIP_LINK_KEYWORDS
            ):
                entry.linked_pages.append({"text": link_text, "url": full_url})
            continue

        resource_idx += 1
        stem = sanitize_filename(link_text) if link_text else f"resource_{resource_idx:02d}"
        try:
            saved = download_file(
                session=session,
                url=full_url,
                dest_dir=exam_dir / "files",
                fallback_stem=f"{resource_idx:02d}_{stem}",
                timeout=timeout,
                delay=delay,
                overwrite=overwrite,
            )
            if saved is not None:
                entry.downloaded_files.append(str(saved.relative_to(output_dir)))
        except Exception as exc:
            entry.linked_pages.append(
                {"text": f"[下載失敗: {exc}] {link_text}", "url": full_url}
            )

    # 3. 選配下載結果報告 PDF
    if with_reports and entry.report_pdf_url:
        try:
            saved_report = download_file(
                session=session,
                url=entry.report_pdf_url,
                dest_dir=output_dir / "reports",
                fallback_stem=f"CPE_report_{entry.date}",
                timeout=timeout,
                delay=delay,
                overwrite=overwrite,
            )
            if saved_report is not None:
                entry.downloaded_files.append(str(saved_report.relative_to(output_dir)))
        except Exception as exc:
            entry.error = f"report download failed: {exc}"


def save_indexes(entries: Iterable[ExamEntry], output_dir: Path) -> None:
    items = [asdict(e) for e in entries]
    (output_dir / "index.json").write_text(
        json.dumps(items, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    with (output_dir / "index.csv").open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "date",
            "problems_url",
            "scoreboard_url",
            "report_pdf_url",
            "downloaded_count",
            "external_links_count",
            "error",
        ])
        for e in entries:
            writer.writerow([
                e.date,
                e.problems_url,
                e.scoreboard_url,
                e.report_pdf_url,
                len(e.downloaded_files),
                len(e.linked_pages),
                e.error,
            ])


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="爬取 CPE 官網 (cpe.mcu.edu.tw) 歷屆考試題目、測資與報告。"
    )
    parser.add_argument(
        "-o", "--output",
        type=Path,
        default=Path("cpe_history_dump"),
        help="輸出資料夾路徑（預設：cpe_history_dump）",
    )
    parser.add_argument(
        "--history-html",
        type=Path,
        default=None,
        help="選填：直接讀取本機已存檔的 history.php HTML（省略則線上抓取）",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=0,
        help="僅抓取最新前 N 場（0 表示全部抓取，建議先用 --limit 2 測試）",
    )
    parser.add_argument(
        "--since",
        type=str,
        default="",
        help="僅抓取指定日期（含）之後的場次，格式 YYYY-MM-DD（例如 2022-01-01）",
    )
    parser.add_argument(
        "--dates",
        type=str,
        default="",
        help="精準指定要抓取的場次日期，以逗號分隔（例如 2023-10-17,2023-03-21）",
    )
    parser.add_argument(
        "--missing-from",
        type=Path,
        default=None,
        help="比對既有的 JSON 題庫檔（含 exam_date 欄位），僅抓取缺漏場次",
    )
    parser.add_argument(
        "--pages-only",
        action="store_true",
        help="僅下載各場次 page.html，不下載 PDF / code / 測資檔",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=1,
        help="併發下載執行緒數（預設：1；想加快可設 3~4）",
    )
    parser.add_argument(
        "--with-reports",
        action="store_true",
        help="同時下載各場次結果報告 PDF (CPE_report_YYMMDD.pdf)",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=0.5,
        help="每次 HTTP 請求間隔秒數（預設：0.5）",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=20,
        help="單次請求逾時秒數（預設：20）",
    )
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="強制覆蓋已存在的檔案（預設會跳過以支援斷點續傳）",
    )
    return parser


def main() -> int:
    args = build_arg_parser().parse_args()
    output_dir: Path = args.output
    output_dir.mkdir(parents=True, exist_ok=True)

    session = requests.Session()
    session.headers.update(DEFAULT_HEADERS)

    # 1. 取得 history.php
    if args.history_html:
        history_html = args.history_html.read_text(encoding="utf-8", errors="replace")
        print(f"[INFO] 讀取本機清單：{args.history_html}")
    else:
        print(f"[INFO] 抓取歷屆清單：{HISTORY_URL}")
        resp = session.get(HISTORY_URL, timeout=args.timeout)
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding or "utf-8"
        history_html = resp.text
        (output_dir / "history.html").write_text(history_html, encoding="utf-8")

    # 2. 順便保存「歷次考題一覽」總表頁
    overview_path = output_dir / "problems_overview.html"
    if args.overwrite or not overview_path.exists():
        try:
            print(f"[INFO] 抓取歷次考題一覽：{PROBLEMS_OVERVIEW_URL}")
            time.sleep(args.delay)
            ov = session.get(PROBLEMS_OVERVIEW_URL, timeout=args.timeout)
            ov.raise_for_status()
            ov.encoding = ov.apparent_encoding or "utf-8"
            overview_path.write_text(ov.text, encoding="utf-8")
        except Exception as exc:
            print(f"[WARN] 歷次考題一覽抓取失敗：{exc}")

    # 3. 解析各場次清單並篩選
    entries = parse_history_html(history_html)
    if args.missing_from:
        existing_data = json.loads(args.missing_from.read_text(encoding="utf-8"))
        existing_dates = {
            str(item.get("exam_date", "")).replace("/", "-")
            for item in existing_data
            if isinstance(item, dict) and item.get("exam_date")
        }
        entries = [e for e in entries if e.date not in existing_dates]
        print(f"[INFO] 比對 {args.missing_from}（既有 {len(existing_dates)} 場）-> 缺漏 {len(entries)} 場")
    if args.dates:
        target_dates = {
            d.strip().replace("/", "-")
            for d in args.dates.split(",")
            if d.strip()
        }
        entries = [e for e in entries if e.date in target_dates]
    if args.since:
        entries = [e for e in entries if e.date >= args.since]
    if args.limit > 0:
        entries = entries[: args.limit]

    workers = max(1, args.workers)
    print(
        f"[INFO] 共預計處理 {len(entries)} 場考試（workers={workers}, "
        f"pages_only={args.pages_only}），輸出目錄：{output_dir.resolve()}"
    )

    # 4. 逐場或併發下載
    def _run_one(entry: ExamEntry) -> ExamEntry:
        local_session = requests.Session()
        local_session.headers.update(DEFAULT_HEADERS)
        try:
            crawl_exam(
                session=local_session,
                entry=entry,
                output_dir=output_dir,
                with_reports=args.with_reports,
                pages_only=args.pages_only,
                timeout=args.timeout,
                delay=args.delay,
                overwrite=args.overwrite,
            )
        except Exception as exc:
            entry.error = str(exc)
        finally:
            local_session.close()
        return entry

    if workers == 1:
        for idx, entry in enumerate(entries, start=1):
            print(f"[{idx}/{len(entries)}] {entry.date} -> {entry.problems_url}")
            _run_one(entry)
            if entry.error:
                print(f"    [ERROR] 場次 {entry.date} 抓取失敗：{entry.error}")
            else:
                print(
                    f"    完成：下載 {len(entry.downloaded_files)} 個檔案，"
                    f"紀錄 {len(entry.linked_pages)} 個外部連結"
                )
    else:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = {pool.submit(_run_one, e): e for e in entries}
            done_count = 0
            for fut in as_completed(futures):
                done_count += 1
                entry = fut.result()
                if entry.error:
                    print(f"[{done_count}/{len(entries)}] {entry.date} [ERROR] {entry.error}")
                else:
                    print(
                        f"[{done_count}/{len(entries)}] {entry.date} 完成："
                        f"下載 {len(entry.downloaded_files)} 檔"
                    )

    save_indexes(entries, output_dir)
    print(f"[DONE] 索引已輸出至：{(output_dir / 'index.json').resolve()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
