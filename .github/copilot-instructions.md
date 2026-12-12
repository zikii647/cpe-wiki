# CPE 56 實戰工作台 × Ahbi 陪讀 — Copilot 代理程式指示

## 1. 專案概觀與架構

本專案為 **CPE 56（2027 新制）** 靜態單頁學習網站與本機 C++ 判題工作台，部署於 GitHub Pages（`docs/` 目錄），全程零前端框架與零打包工具：

- **建置管線（Python 標準函式庫）**：`build_wiki.py` 讀取 `web_src/`、`CPE_Wiki/`、`cpe56_catalog.json`、`cpe56_history_stats.json`、`00_CPE56進度追蹤.md`、`00_極簡起手式與速查表.md`、`testcases/*.json`，產出單頁應用 `docs/index.html`、`docs/privacy.html`、`docs/manifest.webmanifest` 與帶雜湊版本號的 `docs/sw.js`。
- **本機練習伺服器與判題引擎**：`local_judge.py`（啟動入口 `啟動CPE56工作台.bat`）於 `http://127.0.0.1:8765` 提供 `docs/` 靜態檔案與本機 API（`/api/health`、`/api/testcases/<code>`、`/api/judge`、`/api/save-code`），呼叫本機 MinGW `g++` 編譯並執行測資，另將存檔寫入被 `.gitignore` 排除的 `my_cpe56/`。線上版則自動走 Judge0 CE / Godbolt 備援。
- **目錄分工（原始碼 vs 建置產物）**：
  - `web_src/`：前端原始碼（`template.html`、`styles.css`、`app.js`、`ahbi.js`、`cloud.js`、`firebase_config.json`、`manifest.webmanifest`、`sw.js`、`privacy.html`）。
  - `CPE_Wiki/`：56 題標準筆記（`problems/cpe56-<3碼>-UVA<題號>.md`）、8 張跨題概念卡（`concepts/*.md`）、語法字典（`syntax-glossary.md`）、考場須知（`exam-guide.md`）、演進更新日誌（`log.md`）。
  - `testcases/`：56 題測資檔（`cpe56NNN.json`），每題標準為 1 組公開 `Sample 1`（`hidden: false`）＋ 2 組隱藏邊界測資（`hidden: true`）。
  - `docs/`：GitHub Pages 發布目錄。**切勿直接手改** `docs/index.html`、`docs/privacy.html`、`docs/manifest.webmanifest`、`docs/sw.js`，一律修改 `web_src/` 或資料源後執行 `python build_wiki.py` 重建；`docs/` 內的圖片／PWA 圖示與 `.nojekyll` 則為靜態資產。
  - `cpe_2026_1208_pack/` 與資料腳本（`analyze_cpe56_history.py`、`ingest_cpe56_samples.py`、`crawl_cpe_history.py`、`merge_cpe_history.py`）：歷屆出題分析與 PDF 範例測資擷取工具。

> 注意：部分舊 docstring 仍寫 `CPE_Practice/...`，目前 Repo 根目錄即為專案根目錄，直接從根目錄執行 `python build_wiki.py` 與 `python local_judge.py`。

---

## 2. 建置管線與注入契約（`build_wiki.py`）

修改 `web_src/`、`build_wiki.py` 或資料源時，務必維持以下契約：

1. **必要前端檔案清單**：`build()` 會檢查 `web_src/` 中的 `template.html`、`styles.css`、`app.js`、`ahbi.js`、`cloud.js`、`manifest.webmanifest`、`sw.js`、`privacy.html`。
2. **傳統 `<script>` 串接順序**：`build_wiki.py` 固定依 `app.js` → `ahbi.js` → `cloud.js` 串接進 `template.html` 的單一 `<script>` 標籤。
   - **禁止**在 `web_src/*.js` 使用頂層靜態 ES `import` / `export`（Firebase Modular SDK 須維持在 `cloud.js` 內以動態 `import()` 載入）。
3. **不可破壞的注入標記**：
   - `web_src/template.html`：`/*__WIKI_CSS__*/`、`__WIKI_JSON__`、`/*__WIKI_JS__*/`
   - `web_src/cloud.js`：`/*__CLOUD_CONFIG__*/{ "firebase": {}, "ownerEmailHash": "" }`
   - `web_src/sw.js`：`__PWA_CACHE_VERSION__`（由 `output_html + privacy_src` 的 SHA-256 前 10 碼替換）
4. **站長身分雜湊**：`web_src/firebase_config.json` 使用 `ownerEmailHash`（SHA-256 hex）判定站長；若暫時填有 `ownerEmail`，`build_wiki.py` 會移除並轉為雜湊。**禁止提交明文個人信箱、API Key 機密或私密金鑰**（Firebase Web `apiKey` 為公開設定，安全邊界由 `firestore.rules` 控管）。
5. **Markdown 解析依賴**：
   - `parse_cpe56_progress()` 依賴 `00_CPE56進度追蹤.md` 的 **7 欄** Markdown 表格格式（`| 順序 | 主題 | 代碼 | UVa | 題目名稱 | 狀態 | 備註 |`）。
   - `extract_summary()` 與 `extract_flash_and_skeleton()` 依賴題目筆記的 `## 一、題目一句話`、`## 二、...` 與第一段 ```` ```cpp ```` 區塊，同時將潔淨 `raw_code` 注入 `DATA` 作為 Ahbi 的唯一範本基準。
   - 行內反引號中的 `cpe56NNN` 會由 `render_inline()` 自動轉成可點擊開啟該題工作台的連結。
   - `collect_data()` 僅納入 `cpe56_catalog.json` 中的題目，並會過濾 `cpe56_history_stats.json` 中的 `2026-12-08` 場次。

---

## 3. 內容、C++ 題解與語言規範

### 語言與協作習慣
- 預設使用**繁體中文（台灣用語）**撰寫文件、註解、UI 文案與 Commit 說明；專有名詞、指令與程式識別字保留英文。
- 吉祥物一律稱呼 **「Ahbi」**，不可寫「智能 Ahbi」。
- 除非使用者明確要求，**不可擅自修改** `00_CPE56進度追蹤.md` 中的題目 AC 狀態。
- 完成顯著的使用者面向功能更新時，同步於 `CPE_Wiki/log.md` 頂部新增 `## [YYYY-MM-DD HH:MM] 標題`（最新在最前）紀錄。

### 題目筆記與 C++ 程式碼鐵律
修改 `CPE_Wiki/problems/cpe56-*.md`、`template.cpp` 或 `CPE_Wiki/concepts/*.md` 時須遵守：
- **筆記結構**：Frontmatter 含 `order`、`cpe56`、`uva`、`title`、`difficulty`、`tags`、`concepts`；內文採四段式標題：`## 一、題目一句話`、`## 二、解題精髓（...）`、`## 三、極簡 AC 程式碼（...）`、`## 四、常見地雷`。
- **C++ 標準與樣板**：
  - 使用 `#include <bits/stdc++.h>` 與 `using namespace std;`。
  - `main()` 結尾省略 `return 0;`；換行使用 `endl`。
  - 須能以舊版 MinGW `g++ -std=c++14 -O2` 編譯通過。
- **絕對禁字與禁用語法**：
  - ```` ```cpp ```` 區塊內（**包含 `//` 註解與字串字面值**）**絕對不可出現 `open`**（瘋狂程設禁字），開關變數統一用 `first` 或 `flag`。
  - 避免使用 `auto`、`size_t`、`string::npos`、三元運算子 `? :`、`rbegin()` / `rend()`。
  - 浮點數比較不可用 `==`，改用 `fabs(a - b) < 1e-9`。
- **可讀性與註解骨架**：
  - 保留考場短變數（如 `t`、`cs`、`cnt`、`rem`、`nxt`）並在宣告行加註英文原字。
  - 僅在關鍵宣告、步驟分段、核心邏輯行加簡潔中文 `//` 註解；**不可**在 `#include`、`using namespace std;`、`int main() {` 或以 `}` 開頭的行加註解，以維持「註解骨架」模式排版整潔。
- **Ahbi 範本鎖定**：`web_src/ahbi.js` 中的 `AI_SYSTEM` 與題目脈絡注入會鎖定本站 `raw_code` 作為唯一標準解，調整 Ahbi 提示詞時不可破壞此約束。

### 舊制資料隔離
- `web_src/`、`00_CPE56進度追蹤.md`、`CPE_Wiki/problems/`、`CPE_Wiki/concepts/` 與產出的 `docs/index.html` 不可引入舊制 CPE 49 / 歷史場次詞彙（如 `YKL`、`CPE49`、`CPE 49`、`12/08`、`2026-12-08`、`1208`、`10878`、`Tier A/B/C`、`命中熱度`、`非49`、`舊制`、`沿用`、`實戰復盤`）。`build_wiki.py` 中的 `LEGACY_WORDS` 會自動濾除筆記內含這些詞的行；僅 `CPE_Wiki/log.md` 允許保留網站演進歷史。

---

## 4. 前端、樣式、雲端同步與 PWA 規範

- **雙主題系統**：僅支援 `cream`（日間奶油玻璃，06:00–18:00 自動）與 `glass`（夜間深色玻璃），偏好儲存於 `localStorage` 的 `cpe_theme_v4`。修改樣式時須同時確認兩種主題的對比度與可讀性。
- **編輯器三層對齊不可破**：`web_src/styles.css` 中 `.code-gutter`、`.code-highlight`、`.code-editor` 必須維持一致的字型度量（`font-size: 13.5px`、`line-height: 22px`、對齊的 `padding`、`white-space: pre`、停用 ligatures），避免行號、高亮與游標錯位。
- **編輯器復原紀錄**：在 `web_src/app.js` 透過程式修改編輯器內容時，一律呼叫 `wsReplaceRange()` 以保留瀏覽器原生 `Ctrl+Z` 復原堆疊。
- **雲端與安全規則同步**：
  - `web_src/cloud.js` 須在未設定 `firebase.apiKey` 或離線狀態下優雅降級，不影響本機刷題。
  - 變更 `users/{uid}` 或 `leaderboard/{uid}` 資料欄位時，須同步檢視 `firestore.rules`（排行榜 `acCount` 限制 `0..56`，`hidden` 與 `customName` 僅限 `isOwner()` 修改）。
  - 保留 `template.html` 中的關鍵互動元素 ID（`#authBtn`、`#accountModal`、`#pwaModal`、`#pdfModal`、`#botPanel`、`#cheatDrawer`）。
- **Service Worker 邊界**：`web_src/sw.js` 僅處理同源 `GET` 請求（`index.html` 與 `privacy.html` 採 Network-First，圖片與 manifest 採 Stale-While-Revalidate），**不可攔截** Firebase、Gemini、Judge0 或 Godbolt 等跨網域請求。

---

## 5. Python 腳本與驗證、部署流程

- **依賴原則**：核心腳本（`build_wiki.py`、`local_judge.py`、`analyze_cpe56_history.py`）保持**僅使用 Python 3 標準函式庫**，遵守單一職責原則。輔助資料腳本之外部依賴須明確標註於檔頭（`ingest_cpe56_samples.py` 需 `pypdf`；`crawl_cpe_history.py` 需 `requests` 與 `beautifulsoup4`；`merge_cpe_history.py` 需 `beautifulsoup4`）。
- **Windows PowerShell 5.1 相容**：本機開發環境為 Windows，指令避免使用 PowerShell 7 專用運算子（`&&`、`||`），改用 `;` 並檢查 `$LASTEXITCODE`。
- **標準驗證順序**（修改程式碼、前端或筆記後必跑）：
  ```powershell
  python -m py_compile build_wiki.py local_judge.py
  node --check web_src\app.js
  node --check web_src\ahbi.js
  node --check web_src\cloud.js
  node --check web_src\sw.js
  python build_wiki.py
  node --check docs\sw.js
  ```
- **題解／測資額外驗證**：若修改 `CPE_Wiki/problems/cpe56-*.md` 或 `testcases/*.json`，請將 `C:\MinGW\bin` 加入 `PATH` 並使用 `g++ -std=c++14 -O2` 編譯對應題目程式碼，實際比對該題所有測資（含隱藏測資）與禁字規則。
- **Git 提交注意事項**：
  - 變更 `web_src/`、`CPE_Wiki/`、測資或目錄資料後，務必連同重建產物（`docs/index.html`、`docs/sw.js`、`docs/manifest.webmanifest`、`docs/privacy.html`）一起提交，確保 GitHub Pages 同步更新。
  - 遵守 `.gitignore`：不提交 `HANDOFF_*.md`、`my_cpe56/`、`__pycache__/` 與編譯產出的 `.exe` / `.out`。
