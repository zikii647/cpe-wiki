#!/usr/bin/env python3
"""
CPE 56 本機練習伺服器與 C++ 自動 Judge 引擎（單一職責腳本）

功能：
1. 提供本機 HTTP 服務（預設 http://127.0.0.1:8765/），讓網站支援站內 YouTube 播放與 API 連線。
2. 呼叫本機 MinGW g++ 編譯並執行 C++ 程式碼，提供 AC / PE / WA / CE / TLE / RE 判題與 Diff 比對。
3. 自動掃描瘋狂程設禁字（如變數命名 open），並支援將 AC 程式碼一鍵存檔至 my_cpe56/。

依賴說明：僅使用 Python 標準函式庫 + 本機 g++ 編譯器（無需 pip 安裝任何套件）。
執行指令：
    python local_judge.py
    python local_judge.py --port 8765 --no-open
"""

from __future__ import annotations

import argparse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import webbrowser

BASE_DIR = Path(__file__).resolve().parent
DOCS_DIR = BASE_DIR / "docs"
TESTCASE_DIR = BASE_DIR / "testcases"
SAVE_DIR = BASE_DIR / "my_cpe56"
MAX_OUT_BYTES = 256 * 1024
COMPILE_TIMEOUT = 12.0
RUN_TIMEOUT = 3.0


def find_gpp() -> tuple[str | None, str, str]:
    """尋找本機 g++ 路徑與支援的 C++ 標準版本。"""
    candidates = [
        shutil.which("g++"),
        r"C:\MinGW\bin\g++.exe",
        r"C:\msys64\mingw64\bin\g++.exe",
    ]
    gpp = next((c for c in candidates if c and Path(c).exists()), None)
    if not gpp:
        return None, "", "-std=c++14"

    env = os.environ.copy()
    env["PATH"] = str(Path(gpp).parent) + os.pathsep + env.get("PATH", "")
    version = ""
    std_flag = "-std=c++14"
    try:
        res = subprocess.run(
            [gpp, "-dumpversion"],
            capture_output=True,
            text=True,
            timeout=5,
            env=env,
        )
        version = (res.stdout or "").strip()
        major_m = re.match(r"^(\d+)", version)
        if major_m and int(major_m.group(1)) >= 7:
            std_flag = "-std=c++17"
    except Exception:
        pass
    return gpp, version, std_flag


def build_exec_env(gpp_path: str | None) -> dict[str, str]:
    """確保執行階段可找到 MinGW / GCC 動態連結函式庫。"""
    env = os.environ.copy()
    if gpp_path:
        env["PATH"] = str(Path(gpp_path).parent) + os.pathsep + env.get("PATH", "")
    return env


def strip_cpp_comments_and_strings(source: str) -> str:
    """剝除註解與字串／字元常數，避免禁字掃描誤判註解內容。"""
    out: list[str] = []
    i = 0
    n = len(source)
    state = "code"
    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""
        if state == "code":
            if ch == "/" and nxt == "/":
                state = "line_cmt"
                i += 2
            elif ch == "/" and nxt == "*":
                state = "block_cmt"
                i += 2
            elif ch == '"':
                state = "dq"
                out.append(" ")
                i += 1
            elif ch == "'":
                state = "sq"
                out.append(" ")
                i += 1
            else:
                out.append(ch)
                i += 1
        elif state == "line_cmt":
            if ch == "\n":
                state = "code"
                out.append("\n")
            i += 1
        elif state == "block_cmt":
            if ch == "*" and nxt == "/":
                state = "code"
                i += 2
            else:
                if ch == "\n":
                    out.append("\n")
                i += 1
        elif state == "dq":
            if ch == "\\" and i + 1 < n:
                i += 2
            elif ch == '"':
                state = "code"
                i += 1
            else:
                i += 1
        elif state == "sq":
            if ch == "\\" and i + 1 < n:
                i += 2
            elif ch == "'":
                state = "code"
                i += 1
            else:
                i += 1
    return "".join(out)


def scan_code_warnings(source: str) -> list[dict[str, str]]:
    """掃描瘋狂程設禁字與高風險語法習慣。"""
    cleaned = strip_cpp_comments_and_strings(source)
    warnings: list[dict[str, str]] = []
    if re.search(r"\bopen\b", source, re.I):
        warnings.append({
            "level": "error",
            "title": "瘋狂程設禁字警告：open",
            "detail": "程式碼（含註解與字串）偵測到禁字 `open`，正式考場系統可能會整片標紅報錯，建議改用 `first` 或 `flag`。",
        })
    if re.search(r"\bsize_t\b", cleaned) or "string::npos" in cleaned:
        warnings.append({
            "level": "warn",
            "title": "型別提醒：避免 size_t / string::npos",
            "detail": "建議改用一般 `int` 索引與比對旗標，考場較不容易遇到無號數負值溢位。",
        })
    if "return 0;" in cleaned:
        warnings.append({
            "level": "info",
            "title": "極簡風格小提醒",
            "detail": "CPE C++ `main()` 結尾可省略 `return 0;` 讓程式碼更精簡。",
        })
    return warnings


def load_testcases(code: str, uva: str = "") -> list[dict]:
    """依序從 testcases/<code>.json、testcases/<uva>.json 或資料夾讀取測資。"""
    if not TESTCASE_DIR.exists():
        return []
    safe_code = re.sub(r"[^a-zA-Z0-9_-]", "", code or "")
    safe_uva = re.sub(r"[^a-zA-Z0-9_-]", "", uva or "")

    for key in (safe_code, safe_uva):
        if not key:
            continue
        json_path = TESTCASE_DIR / f"{key}.json"
        if json_path.is_file():
            try:
                raw = json.loads(json_path.read_text(encoding="utf-8"))
                if isinstance(raw, list):
                    return [
                        {
                            "name": str(c.get("name") or f"測資 {idx}"),
                            "input": str(c.get("input", "")),
                            "output": str(c.get("output", "")),
                            "hidden": bool(c.get("hidden", False)),
                        }
                        for idx, c in enumerate(raw, 1)
                    ]
            except Exception:
                pass
        sub_dir = TESTCASE_DIR / key
        if sub_dir.is_dir():
            cases: list[dict] = []
            for in_file in sorted(sub_dir.glob("*.in")):
                out_file = in_file.with_suffix(".out")
                if not out_file.exists():
                    out_file = in_file.with_suffix(".ans")
                if out_file.exists():
                    cases.append({
                        "name": in_file.stem,
                        "input": in_file.read_text(encoding="utf-8", errors="replace"),
                        "output": out_file.read_text(encoding="utf-8", errors="replace"),
                        "hidden": False,
                    })
            if cases:
                return cases
    return []


def list_testcase_codes() -> list[str]:
    """列出目前已有本地測資的題目代碼。"""
    if not TESTCASE_DIR.exists():
        return []
    codes: set[str] = set()
    for item in TESTCASE_DIR.iterdir():
        if item.is_file() and item.suffix == ".json":
            codes.add(item.stem)
        elif item.is_dir():
            if any(item.glob("*.in")):
                codes.add(item.name)
    return sorted(codes)


def normalize_newlines(s: str) -> str:
    return s.replace("\r\n", "\n").replace("\r", "\n")


def find_diff_line(actual: str, expected: str) -> int:
    """找出實際輸出與預期答案第一個不相同的 1-based 行號。"""
    a_lines = normalize_newlines(actual).rstrip("\n").split("\n")
    e_lines = normalize_newlines(expected).rstrip("\n").split("\n")
    limit = min(len(a_lines), len(e_lines))
    for i in range(limit):
        if a_lines[i] != e_lines[i]:
            return i + 1
    if len(a_lines) != len(e_lines):
        return limit + 1
    return 0


def compare_output(actual_raw: str, expected_raw: str) -> tuple[str, int]:
    """嚴格比較輸出，區分 AC / PE（空白換行差異）/ WA。"""
    actual = normalize_newlines(actual_raw).rstrip("\n")
    expected = normalize_newlines(expected_raw).rstrip("\n")
    if actual == expected:
        return "AC", 0
    if re.sub(r"\s+", "", actual) == re.sub(r"\s+", "", expected):
        return "PE", find_diff_line(actual_raw, expected_raw)
    return "WA", find_diff_line(actual_raw, expected_raw)


ANSI_OSC_RE = re.compile(r"\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)")
ANSI_CSI_RE = re.compile(r"\x1b\[[0-9;?]*[a-zA-Z]")
ANSI_ORPHAN_GCC_RE = re.compile(r"\[[0-9;]*m\[K(?!\])")


def strip_ansi(text: str) -> str:
    """移除 ANSI 終端機顏色／游標控制碼，保留原始行號、縮排與 ^ 指標對齊。"""
    cleaned = ANSI_OSC_RE.sub("", text)
    cleaned = ANSI_CSI_RE.sub("", cleaned)
    return ANSI_ORPHAN_GCC_RE.sub("", cleaned)


def compile_cpp(gpp: str, std_flag: str, source: str, work_dir: Path) -> tuple[Path | None, str]:
    """編譯 C++ 原始碼至暫存執行檔，回傳 (exe_path, compile_error)。"""
    src_file = work_dir / "main.cpp"
    exe_file = work_dir / ("main.exe" if os.name == "nt" else "main")
    src_file.write_text(source, encoding="utf-8")
    cmd = [gpp, std_flag, "-O2", "-fdiagnostics-color=never", str(src_file), "-o", str(exe_file)]
    try:
        res = subprocess.run(
            cmd,
            cwd=str(work_dir),
            capture_output=True,
            timeout=COMPILE_TIMEOUT,
            env=build_exec_env(gpp),
        )
    except subprocess.TimeoutExpired:
        return None, "編譯逾時（超過 12 秒），請檢查是否有巨型靜態陣列或無窮樣板展開。"

    if res.returncode != 0 or not exe_file.exists():
        err = (res.stderr or res.stdout or b"").decode("utf-8", errors="replace")
        err = strip_ansi(err).replace(str(src_file), "main.cpp").strip()
        return None, err or f"編譯失敗（exit code {res.returncode}）"
    return exe_file, ""


def run_binary(exe_file: Path, gpp: str, stdin_text: str) -> tuple[str, str, str, int]:
    """執行編譯好的程式並餵入測資，回傳 (status, stdout, stderr, time_ms)。"""
    t0 = time.perf_counter()
    try:
        res = subprocess.run(
            [str(exe_file)],
            cwd=str(exe_file.parent),
            input=stdin_text.encode("utf-8"),
            capture_output=True,
            timeout=RUN_TIMEOUT,
            env=build_exec_env(gpp),
        )
    except subprocess.TimeoutExpired:
        elapsed = int((time.perf_counter() - t0) * 1000)
        return "TLE", "", f"執行逾時（超過 {RUN_TIMEOUT:.0f} 秒），請檢查 while 迴圈終止條件。", elapsed

    elapsed = int((time.perf_counter() - t0) * 1000)
    out_bytes = res.stdout[:MAX_OUT_BYTES]
    truncated = len(res.stdout) > MAX_OUT_BYTES
    stdout_str = out_bytes.decode("utf-8", errors="replace")
    if truncated:
        stdout_str += "\n...[輸出超過 256KB 已截斷]"
    stderr_str = res.stderr[:8192].decode("utf-8", errors="replace").strip()

    if res.returncode != 0:
        return "RE", stdout_str, stderr_str or f"執行期錯誤（exit code {res.returncode}）", elapsed
    return "OK", stdout_str, stderr_str, elapsed


def evaluate_submission(payload: dict, gpp: str | None, std_flag: str) -> dict:
    """處理 /api/judge 與 /api/run 判題請求。"""
    source = str(payload.get("source") or "")
    code = str(payload.get("code") or "")
    uva = str(payload.get("uva") or "")
    mode = str(payload.get("mode") or "judge")
    custom_input = str(payload.get("custom_input") or "")
    warnings = scan_code_warnings(source)

    if not source.strip():
        return {"verdict": "CE", "compile_error": "程式碼是空的，請先輸入 C++ 程式碼。", "warnings": warnings, "results": []}
    if not gpp:
        return {
            "verdict": "NO_COMPILER",
            "compile_error": "找不到本機 g++.exe（請確認 MinGW 已安裝於 C:\\MinGW\\bin\\g++.exe）。",
            "warnings": warnings,
            "results": [],
        }

    with tempfile.TemporaryDirectory(prefix="cpe56_judge_") as tmp:
        work_dir = Path(tmp)
        exe_file, compile_err = compile_cpp(gpp, std_flag, source, work_dir)
        if not exe_file:
            return {
                "verdict": "CE",
                "compile_error": compile_err,
                "warnings": warnings,
                "results": [],
            }

        if mode == "run":
            status, out_s, err_s, ms = run_binary(exe_file, gpp, custom_input)
            verdict = "RUN_OK" if status == "OK" else status
            return {
                "verdict": verdict,
                "stdout": normalize_newlines(out_s),
                "stderr": err_s,
                "time_ms": ms,
                "warnings": warnings,
                "results": [],
            }

        cases = load_testcases(code, uva)
        if not cases and isinstance(payload.get("custom_cases"), list):
            cases = [
                {
                    "name": str(c.get("name") or f"Sample {i}"),
                    "input": str(c.get("input", "")),
                    "output": str(c.get("output", "")),
                    "hidden": bool(c.get("hidden", False)),
                }
                for i, c in enumerate(payload["custom_cases"], 1)
                if isinstance(c, dict)
            ]

        if not cases:
            return {
                "verdict": "NO_CASES",
                "message": "這題尚未匯入自動 Judge 測資；可使用「自訂輸入測試」，或匯入 CodingPass-CPE56 測資包。",
                "warnings": warnings,
                "results": [],
            }

        results: list[dict] = []
        passed = 0
        max_ms = 0
        overall_priority = {"AC": 0, "PE": 1, "WA": 2, "RE": 3, "TLE": 4}
        overall = "AC"

        for idx, case in enumerate(cases, 1):
            status, out_s, err_s, ms = run_binary(exe_file, gpp, case["input"])
            max_ms = max(max_ms, ms)
            if status != "OK":
                v = status
                diff_line = 0
            else:
                v, diff_line = compare_output(out_s, case["output"])

            if v == "AC":
                passed += 1
            if overall_priority.get(v, 9) > overall_priority.get(overall, 0):
                overall = v

            results.append({
                "name": case.get("name") or f"測資 {idx}",
                "verdict": v,
                "hidden": bool(case.get("hidden", False)),
                "time_ms": ms,
                "input": normalize_newlines(case["input"]),
                "expected": normalize_newlines(case["output"]),
                "actual": normalize_newlines(out_s),
                "stderr": err_s,
                "diff_line": diff_line,
            })

        return {
            "verdict": overall,
            "passed": passed,
            "total": len(cases),
            "max_time_ms": max_ms,
            "warnings": warnings,
            "results": results,
        }


class JudgeHandler(SimpleHTTPRequestHandler):
    """提供靜態網頁與本機 C++ Judge API 的 HTTP Handler。"""

    gpp_path: str | None = None
    gpp_version: str = ""
    std_flag: str = "-std=c++14"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DOCS_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:
        # 保留精簡存取紀錄，僅印出 API 呼叫避免刷屏
        if args and "/api/" in str(args[0]):
            super().log_message(format, *args)

    def _allowed_origins(self) -> set[str]:
        port = getattr(self.server, "server_port", 8765)
        origins = {
            f"http://127.0.0.1:{port}",
            f"http://localhost:{port}",
        }
        if port == 80:
            origins.update({"http://127.0.0.1", "http://localhost"})
        return origins

    def _get_origin(self) -> str:
        return (self.headers.get("Origin") or "").strip()

    def _is_origin_allowed(self, origin: str) -> bool:
        if not origin:
            return True
        return origin in self._allowed_origins()

    def _send_cors_headers(self) -> None:
        origin = self._get_origin()
        if origin and self._is_origin_allowed(origin):
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, data: dict, status: int = 200) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors_headers()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json_body(self) -> dict | None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length <= 0 or length > 2 * 1024 * 1024:
            return None
        body = self.rfile.read(length)
        try:
            obj = json.loads(body.decode("utf-8"))
            return obj if isinstance(obj, dict) else None
        except Exception:
            return None

    def do_OPTIONS(self) -> None:
        origin = self._get_origin()
        if not self._is_origin_allowed(origin):
            self.send_response(HTTPStatus.FORBIDDEN)
            self.end_headers()
            return
        self.send_response(HTTPStatus.NO_CONTENT)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json({
                "ok": bool(self.gpp_path),
                "compiler": self.gpp_path or "",
                "compiler_version": self.gpp_version,
                "std_flag": self.std_flag,
                "testcase_codes": list_testcase_codes(),
            })
            return

        if path.startswith("/api/testcases/"):
            code = urllib.parse.unquote(path[len("/api/testcases/") :]).strip("/")
            qs = urllib.parse.parse_qs(parsed.query)
            uva = qs.get("uva", [""])[0]
            cases = load_testcases(code, uva)
            self._send_json({"code": code, "uva": uva, "cases": cases})
            return

        if path == "/" or path == "":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self) -> None:
        origin = self._get_origin()
        if not self._is_origin_allowed(origin):
            self._send_json({"error": "拒絕非本機來源的跨域請求"}, status=403)
            return
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        payload = self._read_json_body()
        if payload is None:
            self._send_json({"error": "無效的 JSON 請求內容"}, status=400)
            return

        if path == "/api/judge":
            result = evaluate_submission(payload, self.gpp_path, self.std_flag)
            self._send_json(result)
            return

        if path == "/api/save-code":
            code = re.sub(r"[^a-zA-Z0-9_-]", "", str(payload.get("code") or ""))
            uva = re.sub(r"[^a-zA-Z0-9_-]", "", str(payload.get("uva") or ""))
            source = str(payload.get("source") or "")
            if not code or not source.strip():
                self._send_json({"ok": False, "error": "缺少題目代碼或程式碼"}, status=400)
                return
            SAVE_DIR.mkdir(parents=True, exist_ok=True)
            fname = f"{code}_UVA{uva}.cpp" if uva else f"{code}.cpp"
            target = (SAVE_DIR / fname).resolve()
            if target.parent != SAVE_DIR.resolve():
                self._send_json({"ok": False, "error": "無效的存檔路徑"}, status=400)
                return
            target.write_text(source, encoding="utf-8")
            self._send_json({"ok": True, "path": str(target)})
            return

        self._send_json({"error": "未知的 API 路徑"}, status=404)


def main() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass
    parser = argparse.ArgumentParser(description="CPE 56 本機練習伺服器與 C++ 自動 Judge")
    parser.add_argument("--port", type=int, default=8765, help="本機伺服器連接埠（預設 8765）")
    parser.add_argument("--no-open", action="store_true", help="啟動後不自動開啟瀏覽器")
    args = parser.parse_args()

    if not DOCS_DIR.exists():
        raise FileNotFoundError(f"找不到 docs 目錄：{DOCS_DIR}，請先執行 python build_wiki.py")

    gpp, ver, std_flag = find_gpp()
    JudgeHandler.gpp_path = gpp
    JudgeHandler.gpp_version = ver
    JudgeHandler.std_flag = std_flag

    server = ThreadingHTTPServer(("127.0.0.1", args.port), JudgeHandler)
    url = f"http://127.0.0.1:{args.port}/"
    print("=" * 56)
    print("  CPE 56 本機工作台與 C++ Judge 已啟動")
    print(f"  網址：{url}")
    print(f"  編譯器：{gpp or '未偵測到 g++'} ({ver or '-'} / {std_flag})")
    print(f"  測資數量：{len(list_testcase_codes())} 題（目錄：{TESTCASE_DIR}）")
    print("  按 Ctrl + C 可關閉伺服器")
    print("=" * 56)

    if not args.no_open:
        webbrowser.open(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止 CPE 56 本機工作台。")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
