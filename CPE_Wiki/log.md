# CPE LLM Wiki — Ingest 更新日誌（時間軸）

> 由最新到最舊排列，精確記錄每一次解題突破、踩坑收錄與網頁升級。

---

## [2026-12-09 11:25] 帳號同步彈窗、編輯器復原與全站細節打磨
- **帳號與雲端同步管理彈窗**：點擊頂部頭像按鈕改為開啟帳號彈窗（顯示信箱、最後同步時間、AC 進度、手動「立即同步」、匯出 JSON 備份與登出），不再跳出瀏覽器原生確認窗；斷線恢復時自動補推未同步進度。
- **編輯器與判題工作台升級**：Tab 縮排、Enter 自動縮排、插入積木與快捷符號均保留 `Ctrl+Z` 原生復原紀錄；新增「複製程式碼」按鈕、雲端判題逐題測資進度與防連點鎖定、AC 後即時更新「重設未練」按鈕並自動停錶記錄用時。
- **盲寫閃卡與導覽細節修復**：修正「已 AC 複習／紅黃燈急救」無題目時的空清單提示、閃卡翻面後可直接打卡、支援空白鍵與方向鍵切題；修正「上一頁」重複堆疊問題，並在舊版題解頁補上進度狀態連動與「進入工作台手寫」入口。
- **動態考期與個人化問候**：頂部與 Hero 倒數自動切換下一場未結束考期並加上使用者稱呼；補強深夜主題按鈕文字對比、背景分頁／手機跑道省電迴圈、離線狀態提示與 maskable 圖示預快取。

## [2026-12-09 11:08] 支援 PWA 安裝成 App 與離線快取
- **可安裝成獨立桌面 App（Web App Manifest + 多尺寸圖示）**：由 `ahbi.jpg` 產生 180×180、192×192、512×512 與 maskable 自適應圖示，支援 Android Chrome「安裝應用程式」與 iOS Safari「加入主畫面」，點擊桌面圖示直接以獨立視窗開啟，不再每次另開瀏覽器新分頁。
- **Service Worker 離線快取與自動更新**：對同源頁面採用 Network-First 策略（線上即時取得最新版、離線可正常打開手帳與本機練習），靜態資源採用 Stale-While-Revalidate，跨網域雲端與 API 請求完全不攔截；每次建置自動產生新版快取雜湊。
- **貼合版面的安裝入口**：行動版於首頁提供可關閉的精簡安裝提示條，頁尾亦保留「安裝成 App（加到主畫面）」按鈕與對應裝置操作指引；已處於獨立 App 視窗時自動隱藏提示。

## [2026-12-09 10:55] 介面設計重塑、考場指南淨化與 Ahbi 簡潔回覆
- **霧面紙本編輯台風格（De-slop）**：移除背景點陣雜訊、套娃邊框與粗左線，換上統一線條 SVG 圖示與 CSS 狀態圓點，桌機版新增頂部橫向導覽列與編輯台式 Hero 數據儀表板，次級分類改採底線式分頁。
- **修正考場指南標頭外洩**：在 `build_wiki.py` 的 Markdown 轉檔流程自動剝除 YAML frontmatter，清除「速查」頁面開頭外露的 `title:` / `updated:` / `tags:` 原始資訊。
- **Ahbi 回覆精簡有力**：收緊系統提示詞與內建提問模板，改為先講結論、短句條列、去蕪存菁，手機一屏即可掃完。

## [2026-12-09 10:08] 手機介面精簡、熟練度紅綠燈可取消與雙端互動修復
- **熟練度紅綠燈支援再按一次取消**：在工作台、題解與盲寫頁重複點擊目前亮起的熟練度按鈕即可取消標記，並原地更新畫面不再重置計時器或判題結果。
- **手機端操作優化**：主題章節地圖改為可收合手風琴、工作台切分為「題目與提示／寫程式 Judge」雙分頁、Ahbi 對話改為底部彈窗抽屜並補上遮罩與鍵盤 `Escape` 關閉。
- **桌機與手機體驗修復**：修復中文輸入法（IME）搜尋斷字、工作台右側獨立捲動高度、Toast 頂部間距、判題防連點鎖定，以及雲端登入同步時停留於當前題目不跳回首頁。

## [2026-12-09 04:00] Google 帳號登入、雲端同步與朋友排行榜
- **可選式雲端同步（Firebase Auth + Firestore）**：支援以 Google 帳號登入，自動雙向合併並跨裝置同步 AC 進度、熟練度、SRS 複習排程、草稿程式碼與個人筆記；未登入維持純本機離線運作。
- **朋友排行榜**：於「進度 → 朋友排行榜」即時檢視戰友 AC 進度與秒寫數，點擊任一位朋友可展開 56 題完成格。
- **Ahbi 自動識別稱呼**：依登入 Google 帳號自動調整稱呼（站長稱呼「子齊」、朋友顯示帳號名稱、未登入以「你」稱呼）。

## [2026-12-09 03:12] 全 56 題筆記重構、168 組測資與教練式學習升級
- **56 題參考筆記與 8 張概念卡全面定版**：全數改寫為白話易讀的標準範本並通過 MinGW C++14 編譯驗證；鎖定 Ahbi 拆題與 Debug 100% 對齊本站範本。
- **擴充隱藏邊界測資（共 168 組）**：每題內建 1 組公開 Sample 與 2 組隱藏邊界測資，防止僅過 Sample 假 AC。
- **主動學習閉環補強**：工作台新增不劇透中文題意卡、編譯錯誤（CE）白話診斷與行號跳轉、自動保存的個人易錯便利貼，以及 AC 後的 Ahbi 觀念小測驗。

## [2026-12-09 01:35] 🌱 2027 CPE 56 全新起點 × 雙場次正式日程 ＋ 雲端 Online Judge 雙模上線
- **全新起點（0 / 56 AC）**：網頁全面淨化並專注於 **2027 CPE 56 題庫**，不再顯示過往場次與舊題庫干擾。
- **納入 2027 上半年兩場正式日程**：`2027-03-23（二）`（報名 `2027-03-09 14:25 ~ 2027-03-19 18:00`）與 `2027-05-25（二）`（報名 `2027-05-11 14:25 ~ 2027-05-21 18:00`），支援報名期提醒與雙場倒數。
- **三層 Online Judge 自動備援（電腦＋手機皆可刷）**：電腦開啟本機工作台自動走 `g++`；未開本機或用手機開啟 GitHub Pages 時，自動切換雲端 **Judge0 CE**（失敗再自動降級 **Godbolt**），搭配快速符號鍵列與禁字 `open` 檢查。

## [2026-12-09 01:25] 🧪 升級一體化練習工作台：從零重練 × 精簡註解 × 站內 YT × 本機 g++ Judge × SRS 複習
- **CPE 56 歸零重練（0 / 56 AC）**：依考生決定將 [00_CPE56進度追蹤.md](../00_CPE56進度追蹤.md) 全部 56 題重置為 `⬜ 待練`，從第 1 題踏實手寫累積（舊 CPE 49 維持 49/49 AC 歸檔，舊筆記在工作台內預設折疊不劇透）。
- **精簡註解規則落地**：清理既有的 9 份題解程式碼區塊，移除 `#include`、`using namespace std;`、`int main()` 與收尾 `}` 等無意義註解，只保留變數用途、核心邏輯與邊界陷阱註解，並更新「註解骨架」隱藏無註解樣板行。
- **站內 YouTube ＋ 本機 `g++` 自動 Judge 工作台**：新增零依賴 `local_judge.py` ＆ `啟動CPE56工作台.bat`、建立前 10 題標準範例測資（`testcases/*.json`）；題目頁改版為左右雙欄「看題／站內 YT／Sample／折疊提示 ＋ 直接寫 C++／一鍵 Judge／Whitespace Diff／禁字 `open` 檢查」。
- **主動學習閉環（Coach Ahbi ＋ SRS ＋ 語法抽屜）**：Judge 失敗出現「🐾 問 Ahbi 錯在哪」教練式不劇透引導；AC 自動記錄本地進度與 1→3→7→14→30 天 SRS 複習排程；新增右側滑出式「🧰 語法小抄抽屜」可一鍵複製或插入編輯區。

## [2026-12-09 01:00] 🚀 網站大改版「暖陽手帳 2.0」× 正式升級 2027 新制 CPE 56 題庫！
- **CPE 56 主線啟動（目前 7 / 56 AC）**：匯入銘傳 CPE 官網 `cpelist.php` 全部 **14 大主題 × 4 題 ＝ 56 題**（`cpe56011`–`cpe56144`，建立 `cpe56_catalog.json` 與 [00_CPE56進度追蹤.md](../00_CPE56進度追蹤.md)），並修正官網 `uva12289` PDF 誤植連結、整合官方 YouTube 解答影片與 CodingPass 小黑碼場練習包。
- **沿用 7 題 AC ＋ 12/08 實戰復盤歸檔**：自動銜接舊 CPE 49 重疊 5 題（`272`、`10035`、`948`、`10189`、`10409`）與非 49 一星精選 2 題（`11728`、`10935`）；收錄 12/08 實戰 AC 的 [exam20261208-Q2-UVA10878.md](problems/exam20261208-Q2-UVA10878.md) 與 Q1 [22-YKL21-UVA10922.md](problems/22-YKL21-UVA10922.md) 復盤教訓，並將 7 題 AC 全部補齊**逐行中文白話註解**。
- **歷屆 65 場分析升級（`analyze_cpe56_history.py`）**：納入 `2026/12/08` 實戰紀錄，統計 CPE 56 各題歷屆出現次數（不再做 Tier 放生排除，改為全 56 題均衡輪巡）。
- **暖陽手帳 2.0 學習武器**：拆分 `web_src/` 模組並重構 `build_wiki.py`，上線 **14 主題章節地圖**、**程式碼四段切換（含註解／只留註解骨架／純淨版／全遮）**、**盲寫抽考 & 均衡輪巡引擎（計時器＋🟢🟡🔴熟練度燈號＋JSON 備份）**，同時完整保留舊 CPE 49（49/49 AC）經典歸檔！

## [2026-12-06 23:00] 🎉 非49一星精選 5/5 全數一次 AC 收官！UVa 10282、10935 零踩坑過關
- **新增 AC（非 CPE49 加練最後 2 題，皆於瘋狂程設一次過關、零踩坑；`CPE49` 維持 49/49）**：
  - `UVA10282` Babelfish（空行分段讀取 `getline` ＋ `stringstream` 拆兩詞 ＋ `map<string, string>` 雙語查表與 `mp.count(q) == 0` 防呆）
  - `UVA10935` Throwing cards away I（`queue<int>` 先進先出模擬發牌 ＋ `bool first` 精準控制 `n = 1` 冒號後無多餘空白與單複數 `cards`/`card`）
- **專區與網頁更新（[star1-extra.md](star1-extra.md)）**：完整存檔 5 題 AC 程式碼與實戰口訣，網頁「⭐ 非49一星精選」獨立打卡條正式達成 **5 / 5 完成**！
- **語法字典補強（[syntax-glossary.md](syntax-glossary.md)）**：補入空行分段讀取口訣、`stringstream` 拆固定雙詞、`map<string, string>` 雙語查表、`queue<int>` 丟牌移底標準三行，以及 `bool first` 逗號與 `n = 1` 格式控制。
- **下一步**：第 2 題保底積木的 `stringstream`、`map`、`queue` 均已實戰 AC；下次可補齊最後一塊積木 **`stack`（括號配對題型）**，或直接複習 🔥 Tier A（10 題）。

## [2026-12-06 20:35] ⭐ 非49一星精選連收 3 題（3/5 一次 AC）：UVa 12503、11728、11917
- **新增 AC（非 CPE49 加練 3 題，皆於瘋狂程設一次過關；`CPE49` 維持 49/49）**：
  - `UVA12503` Robot Instructions（歷史動作陣列模擬）
  - `UVA11728` Alternate Task（暴力預處理建表 1..1000 ＋ 大數覆蓋查表）
  - `UVA11917` Do Your Own Homework!（`map<string, int>` ＋ `mp.count(hw) == 0` 防呆）
- **專區與網頁更新（[star1-extra.md](star1-extra.md)）**：完整存檔 3 題 AC 程式碼與口訣，並將網頁「⭐ 非49一星精選」獨立打卡條同步預勾為 **3 / 5 完成**（下一步：`UVA10282 Babelfish`）。
- **語法字典與雷區表補強（[syntax-glossary.md](syntax-glossary.md)、[index.md](index.md)）**：
  - 補入 **1-based 迴圈陣列多開 5 格（`mv[105]`）**、**陣列非 0 初始化地雷**（`= -1` CE、`{-1}` 只填第 0 格，改用 `for` 或 `vector<int> ans(1005, -1);`）與 **`map.count(key) == 0` 守門員防自動補 0**，同步新增 3 筆個人踩坑避雷紀錄（累計 10 筆）。

## [2026-12-06 00:15] ⭐ 新增獨立專區：「非 CPE49 一顆星精選（5 題必練＋2 題速看）」
- **獨立專區（[star1-extra.md](star1-extra.md)）**：對比 64 場歷屆數據、網路 172 題與瘋狂程設 96 題一星題（扣除 48 題已 AC 的 CPE49 後剩 48 新題），收斂出不影響 `CPE49 (49/49 AC)` 計數的獨立衝刺專區。
- **網頁升級**：於「速查」分頁新增獨立子分頁 **`⭐ 非49一星精選 (0/5)`**，內建 5 題必練（`12503`、`11728`、`11917`、`10282`、`10935`）互動式打卡勾選條（`localStorage` 獨立紀錄）、2 題歷屆雙次題（`494`、`10633`）極簡解法與完整冷卻統計。

## [2026-12-05 23:16] 📘 語法字典補強：補入 `main()` 前函式判斷 3 規則與 `' '` vs `" "` 速查表
- **語法字典（[syntax-glossary.md](syntax-glossary.md)）**：
  - 擴充自訂函式條目：整理 49 題統計（43 題不需寫在 `main()` 前，僅 6 題需要）、3 條判斷規則（`sort` 自訂 `cmp`＋全域變數、遞迴、重複呼叫打包）與 4 種回傳型別速查（`int` / `long long` / `bool` / `void`）。
  - 新增 `' '`（`char`）vs `" "`（`string`）速查口訣與考場 4 情境防 CE 重點。
- **考前複習進度**：🔥 **Tier A+（5 題）** 已自主完整複習過一輪！

## [2026-12-05 22:29] 🎉 里程碑達成：CPE 49 / 49 題 100% 全清！（#43 YKL42 一次 AC 收官）
- **收官 AC（第 49 題）**：[43-YKL42-UVA490.md](problems/43-YKL42-UVA490.md)（Rotating Sentences，⭐ Tier B）正式於瘋狂程設送出 AC！自 2026/11/27 啟動衝刺以來，歷時 9 天完成 **49 / 49（100%）** 全制霸！
- **考前最後 3 天策略（12/05～12/07）**：全面轉入精準複習期——優先刷 **🔥 Tier A+（5 題）** 與 **🔥 Tier A（10 題）** 閃卡＋盲打抽考，並熟練 [exam-guide.md](exam-guide.md) 第 2 題保底 4 塊積木（`set` 判環、`stack`、`queue`、`stringstream`），目標 12/08 穩拿 2 題以上！

## [2026-12-05 22:25] 🔄 進度同步：最後 1 題 #43 YKL42 已完碼待送出 AC！（目前維持 48/49 AC）
- **練習中進度（1 題）**：[43-YKL42-UVA490.md](problems/43-YKL42-UVA490.md)（Rotating Sentences，⭐ Tier B）已完成最終程式碼並體檢無誤，先保留 `status: TODO` 待於瘋狂程設確認送出 AC（確認後即正式達成 **49 / 49 全清**！）。註：同份對話紀錄中的 `#49`、`#47`、`#46` 皆已完成 AC 同步，不重複計數。
- **概念卡與語法字典補強**：
  - [simulation-and-2d.md](concepts/simulation-and-2d.md)：新增第 8 塊積木「2D 字元順時針旋轉 90 度（`YKL42`）」與口訣（「外層 `c` 管字數、內層 `r` 倒著數；沒 `[r]` 算幾句，有 `[r]` 算幾個字」）。
  - [syntax-glossary.md](syntax-glossary.md)：於 `s.size()` 補入 `(int)s.size()` / `(int)lines.size()` 轉型防下溢與 `lines.size()` vs `lines[r].size()` 區分口訣。

## [2026-12-05 21:23] ✅ 批次同步：Tier A+ 全 5 題全數 AC！衝破 48/49 AC（#46 YKL45 AC，只剩最後 1 題）
- **新增 AC（1 題）**：[46-YKL45-UVA118.md](problems/46-YKL45-UVA118.md)（Mutant Flatworld Explorers，🔥 Tier A+ #2 全歷史 3 次全 Q3）完成 AC，總進度推進至 **48 / 49（98%）**，Tier A+ 5 題全數收齊，只剩最後 1 題！（註：同份對話紀錄中的 `#47`、`#49` 已於 12/04 完成同步，已去重不重複計算。）
- **個人踩坑紀錄（補進 [index.md](index.md) 雷區表）**：`YKL45 (118)` 把移動的 `else { x = nx; y = ny; }` 誤包進外層出界 `if` 裡，變成跟 `if (!scent[x][y])` 配對吃 WA ➔ 口訣：「巢狀 `if/else` 寫完一定要對齊檢查大括號 `{}`，`else` 要跟外層的出界判斷配對！」
- **概念卡與語法字典補強**：
  - [simulation-and-2d.md](concepts/simulation-and-2d.md)：新增第 7 塊積木「順時針方向表 `NESW` ＋ 伸腳試探 `(nx, ny)` ＋ 氣味表 `scent[x][y]`」，補充右轉 `(d + 1) % 4`、左轉 `(d + 3) % 4` 與 `break;` 僅跳出內層迴圈重點。
  - [syntax-glossary.md](syntax-glossary.md)：補入 `break;` 僅跳出最近迴圈提醒、`bool scent[55][55] = {};` 全初始化為 `false` 與 `dirs.find(ch)` 查方向編號用法。
- **最後 1 題剩餘清單**：`#43 YKL42 / UVa 490`（Rotating Sentences，⭐ Tier B，15 行極短碼，收下即達 49/49 全清）。

## [2026-12-04 22:58] ✅ 批次同步：零踩坑衝破 47/49 AC！（#47 YKL46、#49 YKL48 雙雙 AC，只剩最後 2 題）
- **新增 AC（2 題）**：[47-YKL46-UVA10415.md](problems/47-YKL46-UVA10415.md)（Eb Alto Saxophone Player，🔥 Tier A+ #1 正式提交 AC）與 [49-YKL48-UVA10093.md](problems/49-YKL48-UVA10093.md)（An Easy Problem!，⭐ Tier B 一次 AC 無踩坑），總進度推進至 **47 / 49（96%）**，只剩最後 2 題！
- **概念卡與語法字典補強**：
  - [number-theory-and-base.md](concepts/number-theory-and-base.md)：新增 $b$ 進位整除 $(b-1)$ 判斷法（各位數總和 `sum % (b - 1) == 0`）、62 進位字元轉數值與 `max(2, maxD + 1)` 擋 `0` 防除以 0。
  - [syntax-glossary.md](syntax-glossary.md)：補入 `isdigit(c)` / `isupper(c)` / `islower(c)`（字元身分證小警衛）與 62 進位字元轉換（`c - '0'`、`c - 'A' + 10`、`c - 'a' + 36`）。
- **最後 2 題剩餘清單**：`#46 YKL45 / UVa 118`（🔥 Tier A+ #2）與 `#43 YKL42 / UVa 490`（⭐ Tier B）。

## [2026-12-04 22:42] ✅ 批次同步：收下 Tier A #48 YKL47 衝破 45/49 AC！（另 #47 YKL46 已完碼待確認送出 AC）
- **新增 AC（1 題）**：[48-YKL47-UVA11005.md](problems/48-YKL47-UVA11005.md)（Cheapest Base，🔥 Tier A 補 2026 進位制缺口）釐清題意後一次 AC，總進度推進至 **45 / 49（92%）**！
- **練習中進度（1 題）**：[47-YKL46-UVA10415.md](problems/47-YKL46-UVA10415.md)（Eb Alto Saxophone Player，🔥 Tier A+ #1）已完成最終無 bug 程式碼並存檔，待於瘋狂程設確認送出 AC（確認後即達 46 / 49）。
- **個人踩坑紀錄（補進 [index.md](index.md) 雷區表）**：`YKL46 (10415)` 初始化 `map` 時多處漏打 key 與 value `{...}` 中間的逗號 `,`（如 `{'e'{2,3,4,7,8}}`）吃 CE ➔ 口訣：「`map` 大括號配對裡，`'鍵'` 跟 `{值}` 中間一定要有半形逗號 `,`！」
- **概念卡與語法字典補強**：
  - [array-and-frequency.md](concepts/array-and-frequency.md)：新增 `map<char, vector<int>>` 指法查表字典 ＋ 前後狀態對比 `cur[11]` / `pre[11]`（`cur[i] == 1 && pre[i] == 0` 才計數）。
  - [number-theory-and-base.md](concepts/number-theory-and-base.md)：新增短除法直接查價錢（不轉字串）＋ `do { ... } while (x > 0);` 防 `N = 0` ＋ `long long mn = 1e18;` 找最小。
  - [syntax-glossary.md](syntax-glossary.md)：補入 `do...while`、`long long mn = 1e18;`（「找最小先設超大 `1e18`，找最大先設超小 `0`」）、`map<char, vector<int>>` 查表逗號防雷與 `if (i > 1) cout << " ";` 行尾空白控制。
- **下一站建議**：確認 `#47 (10415)` 送出 AC 後，趁進位制手感接續 `#49 YKL48 (10093)` 或直接攻下最後一題高熱度 `#46 YKL45 (118)`。

## [2026-12-04 02:03] 🚀 補齊銘傳官網全歷史 64 場（444 題）：預測報告全面升級 ＋ 全站熱度標籤與課表大更新
- **補齊 21 場缺漏考題**：透過 `crawl_cpe_history.py` 與 `merge_cpe_history.py` 整合銘傳 CPE 官網 `2010-06-09 ～ 2026-10-06` 全部 64 場（444 題，補入 119 題官方 C++ 解答與全歷史官方答對率），並重跑 `analyze_cpe.py` 更新 `cpe_analysis_metrics.json`。
- **重大數據翻盤與熱度升級**：`🔥 Tier A` 由 6 題擴增至 **15 題**（揭曉 **5 題歷史考過 3 次的 Tier A+ 超高頻王炸**：`10415`、`118`、`11332`、`10035`、`10242`，其中 `10242` 三次全在 12 月），`⭐ Tier B` 20 題，`📋 Tier C` 全歷史未出收斂至僅剩 **3 題**（`10055`、`10057`、`10812`），`❄️ 已考排除` 維持 11 題（低於新制最短重出 2.74 年）。
- **剩餘 5 題順序再校準**：原本標示可跳過的 `#46 YKL45 / UVa 118` 經 64 場覆核實為 **Tier A+ #2（3 次全 Q3）**、`#48 YKL47 / UVa 11005` 晉升 **Tier A（2 次冷卻 12 年）**，剩餘 5 題改排為 `10415 → 11005 → 118 → 490 → 10093`，並同步更新 [2026-12-08_prediction_report.md](../cpe_2026_1208_pack/2026-12-08_prediction_report.md)、全 49 份 [problems/](index.md) 筆記與靜態網頁 `docs/index.html`。

## [2026-12-04 01:15] 🎯 導入 2026/12/08 考前 4 天輪值情報：全站熱度標籤 ＋ 剩餘 5 題重排 ＋ 第 2 題保底 4 塊積木
- **全 49 題命中熱度標籤上線**：新增單一職責腳本 `sync_heat_tags.py` 與 `build_wiki.py` 自動讀取 `cpe_2026_1208_pack/cpe_analysis_metrics.json`，在全部 49 份 [problems/](index.md) 筆記、[index.md](index.md)、[00_進度追蹤.md](../00_進度追蹤.md) 與靜態網頁 `docs/index.html` 加上 `🔥 Tier A`（6 題）、`⭐ Tier B`（17 題）、`📋 Tier C`（15 題）與 `❄️ 近兩年已考排除`（11 題）標籤與一鍵篩選。
- **剩餘 5 題與最後 4 天複習重排**：依輪值風險與 2026 缺口，將原本標示可跳過的 `#47 YKL46 / UVa 10415`（Tier A #2，冷卻 6.0 年＋前次 12 月）升為剩餘 5 題最高優先必補，其次為 `#48 YKL47 / UVa 11005`（Tier B 12.0 年＋進位缺口）、`#43 YKL42 / UVa 490`、`#49 YKL48 / UVa 10093`，僅 `#46 YKL45 / UVa 118` 維持戰略取捨；網頁衝刺課表 12/04–12/08 同步對齊，避開已考排除題。
- **第 2 題保底 4 塊積木急救卡**：於 [exam-guide.md](exam-guide.md) 新增第七章（`set` 判環、`stack` 括號配對、`queue` 發牌模擬、`getline + stringstream + reverse`）與 5 題非 CPE49 Q1–Q3 精選實戰清單（全零 DP / 圖論），並將 `stack` 與 `queue` 補入 [syntax-glossary.md](syntax-glossary.md) 與考場手冊地圖。

## [2026-12-03 21:10] ✅ 批次同步：零踩坑連收三題衝破 44/49 AC！（#39 YKL38、#40 YKL39、#41 YKL40，剩最後 5 題）
- **新增 AC（3 題）**：[39-YKL38-UVA10242.md](problems/39-YKL38-UVA10242.md)（Fourth Point!!）、[40-YKL39-UVA10409.md](problems/40-YKL39-UVA10409.md)（Die Game）、[41-YKL40-UVA10908.md](problems/41-YKL40-UVA10908.md)（Largest Square），三題皆一次送出即 AC 無新增踩坑，總進度推進至 **44 / 49（90%）**，只剩最後 5 題！
- **概念卡與字典補強**：
  - [math-formula.md](concepts/math-formula.md)：補入平行四邊形第四點中點公式 `D = A + B - C`、4 種重合全判斷與 `fixed << setprecision(3)` 口訣。
  - [simulation-and-2d.md](concepts/simulation-and-2d.md)：補入骰子三面模擬（只記上北西、對面用 7 減、`old_t` 暫存、每組重置）與 2D 地圖由中心向外擴圈（「擴半徑、查叛徒、算邊長」、開頭先印 `M N Q`）。
  - [syntax-glossary.md](syntax-glossary.md)：新增暫存替身 `int old_t = t;` 與抓叛徒旗標 `bool ok = true; if (!ok) break;`。
- **考前複習備忘**：`YKL39` 骰子翻滾考場可拿橡皮擦實物推導；`YKL40` 三層迴圈已拆成「擴半徑、查叛徒、算邊長」三步驟方便考前速覽。
- **下一站建議**：`#43 YKL42 / UVa 490`（Rotating Sentences）。

## [2026-12-03 18:36] ✅ 同步進度：41/49 AC！（#38 YKL37 一次 AC，只剩最後 8 題）
- **新增 AC（1 題）**：[38-YKL37-UVA10056.md](problems/38-YKL37-UVA10056.md)（What is the Probability?）一次送出即 AC 無踩坑，總進度推進至 **41 / 49（84%）**，只剩最後 8 題！（註：回報清單中的 `#32`、`#35` 已於前一筆 `18:25` 完成同步）
- **概念卡與字典補強**：
  - [math-formula.md](concepts/math-formula.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入無窮等比級數機率公式 `(p * pow(q, i - 1)) / (1.0 - pow(q, n))`、`pow(q, k)` 小數次方使用時機（對比整數大次方勿用 `pow()`），以及 `p == 0` 必特判印 `"0.0000"` 防除以 0。
- **下一站建議**：`#39 YKL38 / UVa 10242`（Fourth Point!!）。

## [2026-12-03 18:25] ✅ 批次同步：零踩坑突破 40 題大關！（40/49 AC，#32 YKL31、#35 YKL34）
- **新增 AC（2 題）**：[32-YKL31-UVA10268.md](problems/32-YKL31-UVA10268.md)（498'）、[35-YKL34-UVA10101.md](problems/35-YKL34-UVA10101.md)（Bangla Numbers），兩題皆一次送出即 AC 無新增踩坑，總進度正式突破 40 大關來到 **40 / 49（82%）**，只剩最後 9 題！
- **概念卡與字典補強**：
  - [string-and-char.md](concepts/string-and-char.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入 `cin.ignore(1000, '\n')` → `getline` → `stringstream ss(line)` → `while (ss >> c)` 整行未知個數數字「吐詞機」三步口訣。
  - [math-formula.md](concepts/math-formula.md)：補入多項式微分＋霍納法則滾雪球 `ans = ans * x + a[i] * (n - i)`（絕不用 `pow()` 防誤差與 $0^0$ 地雷、全程 `long long`）。
  - [number-theory-and-base.md](concepts/number-theory-and-base.md)、[io-and-types.md](concepts/io-and-types.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入 `void` 函式（只做事不回傳的小幫手）、遞迴切千萬單位 `kuti`＋特判 `0`、`setw(4)` 靠右對齊與空白印單位前防 PE 技巧。
- **下一站建議**：`#38 YKL37 / UVa 10056`（What is the Probability?）。

## [2026-12-03 17:40] ✅ 批次同步：零踩坑連收三題突破 38/49 AC！（#27 YKL26、#37 YKL36、#42 YKL41）
- **新增 AC（3 題）**：[27-YKL26-UVA10057.md](problems/27-YKL26-UVA10057.md)（A mid-summer nights dream）、[37-YKL36-UVA10642.md](problems/37-YKL36-UVA10642.md)（Can You Solve It?）、[42-YKL41-UVA10019.md](problems/42-YKL41-UVA10019.md)（Funny Encryption Method），三題皆一次送出即 AC 無新增踩坑，總進度推進至 **38 / 49（78%）**！
- **概念卡與字典補強**：
  - [sorting-and-median.md](concepts/sorting-and-median.md)：補入奇偶數統一中位數公式 `mid1 = a[(n - 1) / 2]`、`mid2 = a[n / 2]`，以及區分「輸入符合個數」與「整數總種數 `mid2 - mid1 + 1`」的口訣。
  - [number-theory-and-base.md](concepts/number-theory-and-base.md)：新增自訂數 `1` 函式 `int cnt(int x)` 與十六進位逐位切開 `m % 10` 技巧與口訣。
  - [math-formula.md](concepts/math-formula.md) 與 [io-and-types.md](concepts/io-and-types.md)：補入斜對角線號碼牌梯形公式 `s * (s + 1) / 2 + x`、`(1, 1)` 考場 3 秒反推驗算與 `long long` 防溢位提醒。
  - [syntax-glossary.md](syntax-glossary.md)：新增自訂小函式 `int cnt(int x)` 與 `ios::sync_with_stdio(false); cin.tie(0);`（輸入加速小知識，考場不用硬背）。
- **考前小備註**：`#37 YKL36` 斜線公式推導考前可用 `(1, 1)` 或 `(1, 2)` 再手算複習一次手感。
- **下一站建議**：`#40 YKL39 / UVa 10409`（Die Game）或 `#43 YKL42 / UVa 490`（Rotating Sentences）。

## [2026-12-03 15:05] ✅ 批次同步：連收三題突破 35/49 AC！（#33 YKL32、#44 YKL43、#45 YKL44）
- **新增 AC（3 題）**：[33-YKL32-UVA10008.md](problems/33-YKL32-UVA10008.md)（What's Cryptanalysis?）、[44-YKL43-UVA10420.md](problems/44-YKL43-UVA10420.md)（List of Conquests）、[45-YKL44-UVA10226.md](problems/45-YKL44-UVA10226.md)（Hardwood species），今日待辦 3/3 完賽，總進度推進至 **35 / 49（71%）**！
- **概念卡與字典補強**：
  - [array-and-frequency.md](concepts/array-and-frequency.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入 `cnt[26]` 搭配 `maxCnt` 由大到小倒數掃描免 `sort`、`char('A' + i)`、`map<string, int>` 與 `for (auto &p : mp)` 零件拆解口訣（「左邊標籤 `p.first`、右邊數字 `p.second`」），以及 `fixed << setprecision(4)` 搭配 `100.0 * p.second / total` 百分比防整數除法口訣。
  - [string-and-char.md](concepts/string-and-char.md) 與 [io-and-types.md](concepts/io-and-types.md)：補入小掃把 `cin.ignore(1000, '\n');`（連續 `getline` 千萬別加）、`cin >> country; getline(cin, rest);` 吞尾免 `ignore`、兩次 `getline` 吃開頭空行與 `while (getline(cin, s) && s != "")` 讀到空行結束。
- **新增踩坑收錄（[index.md](index.md)）**：
  - `YKL44 (10226)`：`100 * p.second / total` 整數相除吃 WA ➔ 看到比例／百分比分子最前面必乘 `100.0`（或 `1.0`）。
  - `YKL43 (10420)`：`getline(cin，rest)` 誤打全形逗號 `，` ➔ 寫程式全程切半形輸入法。
- **下一站建議**：`#27 YKL26 / UVa 10057`（A mid-summer nights dream）、`#32 YKL31 / UVa 10268`（498'）、`#35 YKL34 / UVa 10101`（Bangla Numbers）。

## [2026-12-03 01:04] ✅ 批次同步：達成保底目標 32/49 AC！（#34 YKL33、#36 YKL35 一次寫對）
- **新增 AC（2 題）**：[34-YKL33-UVA299.md](problems/34-YKL33-UVA299.md)（Train Swapping）、[36-YKL35-UVA11349.md](problems/36-YKL35-UVA11349.md)（Symmetric Matrix），兩題皆一次寫對無新增踩坑，總進度推進至 **32 / 49（65%）**，正式達成保底 32 題里程碑！
- **概念卡與字典補強**：
  - [sorting-and-median.md](concepts/sorting-and-median.md)：補入「逆序數對＝最少相鄰交換次數」原理與白話口訣（「換鄰居一次只能解一對死結；不真換，直接數前面比後面大有幾對就好」）。
  - [simulation-and-2d.md](concepts/simulation-and-2d.md)：新增 2D 中心對稱壓平為 1D 頭尾比對（`a[i] < 0 || a[i] != a[total - 1 - i]`、`vector<long long>`）與口訣。
  - [io-and-types.md](concepts/io-and-types.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入 `char ch; cin >> ch >> ch >> n;` 連續吃掉 `N =` 雜訊符號的技巧。
- **下一站建議**：`#33 YKL32 / UVa 10008`（What's Cryptanalysis?）、`#32 YKL31 / UVa 10268`（498'）、`#35 YKL34 / UVa 10101`（Bangla Numbers）。

## [2026-12-03 00:41] ✅ 批次同步：AC 突破 30 題大關！（30/49，#24 YKL23、#25 YKL24 一次 AC）
- **新增 AC（2 題）**：[24-YKL23-UVA10062.md](problems/24-YKL23-UVA10062.md)（Tell me the frequencies!）、[25-YKL24-UVA10189.md](problems/25-YKL24-UVA10189.md)（Minesweeper），兩題皆無踩坑一次通過，總進度正式突破 30 題來到 **30 / 49（61%）**！
- **概念卡與字典補強**：
  - [array-and-frequency.md](concepts/array-and-frequency.md)：補入 ASCII 128 格計數（`cnt[c]++`、`c >= 32 && c < 128` 擋 `\r` 又防越界）＋雙層迴圈免 `sort` 寫法。
  - [io-and-types.md](concepts/io-and-types.md)：補入 `while (cin >> n >> m && (n || m))` 與組間空行控制（`bool first` / `t > 1`）。
  - [simulation-and-2d.md](concepts/simulation-and-2d.md) 與 [syntax-glossary.md](syntax-glossary.md)：補入 `vector<string> g(n)`（Excel 表格地圖）、九宮格八方位掃描與邊界防護欄口訣。
- **下一站預告**：`#27 YKL26 / UVa 10057`（A mid-summer nights dream）。

## [2026-12-01 19:47] 🧱 28 題概念卡與語法字典總盤點補齊＋Ahbi 新增「📋 整理進度回報」一鍵按鈕
- **概念卡全面對齊（6 張補強）**：總盤點已 AC 的 28 題，補齊 [io-and-types.md](concepts/io-and-types.md)（`while (cin >> n && n)` 與千位數 `string`）、[math-formula.md](concepts/math-formula.md)（補全 `YKL04/05/07`、`i * i` 避開 `sqrt`、`fixed << setprecision(6)`）、[number-theory-and-base.md](concepts/number-theory-and-base.md)（兩層 `while` 壓縮各位數、替身 `t = n` 整數反轉、費氏貪心找零）、[array-and-frequency.md](concepts/array-and-frequency.md)（查表陣列＋`% 7`、`set` 查重）、[string-and-char.md](concepts/string-and-char.md)（補入 `cin.get(c)`＋開關切換、改用 `int pos != -1` 移除舊 `size_t/npos`）、[simulation-and-2d.md](concepts/simulation-and-2d.md)（`min/max` 保護倒序區間）。
- **語法字典補強**：[syntax-glossary.md](syntax-glossary.md) 新增 `isalpha(c)`、整數反轉 `rev = rev * 10 + t % 10`、`abs / min / max`、`fixed << setprecision(6)` 與 `acos(-1.0)`。
- **Ahbi 升級**：系統提示詞新增「給 agy 的標準 5 區塊進度回報格式」，聊天快捷列新增「📋 整理進度回報」按鈕，會讀取整輪完整對話紀錄（不限最近 8 則）產出零落差回報，並附上「📋 一鍵複製回報（貼給 agy）」按鈕。

## [2026-12-01 19:20] ✅ 批次同步：AC 推進至 28/49（12/01 課表 3/3 完賽＋多拿 1 題！）
- **新增 AC（4 題）**：[28-YKL27-UVA11332.md](problems/28-YKL27-UVA11332.md)（Summing Digits）、[29-YKL28-UVA10235.md](problems/29-YKL28-UVA10235.md)（Simply Emirp）、[30-YKL29-UVA11417.md](problems/30-YKL29-UVA11417.md)（GCD）、[31-YKL30-UVA10193.md](problems/31-YKL30-UVA10193.md)（All You Need Is Love），總進度正式過半推進至 **28 / 49（57%）**！
- **掌握概念與字典補強**：已將雙底線 `__gcd(a, b)` 與二進位字串轉十進位 `for (char c : s) res = res * 2 + (c - '0');` 補進 [number-theory-and-base.md](concepts/number-theory-and-base.md) 與 [syntax-glossary.md](syntax-glossary.md)。
- **今日戰績**：12/01 原訂 3 題（`YKL27`、`YKL28`、`YKL29`）全數 AC，外加多收 1 題 `YKL30`，零踩坑順利通關！

## [2026-11-30 22:18] ✅ AC 第 24 題 `YKL25 / UVa 10041`（11/30 課表 3/3 完賽！）
- **新增 AC**：[26-YKL25-UVA10041.md](problems/26-YKL25-UVA10041.md)（Vito's family）無踩坑一次寫對，總進度推進至 **24 / 49（49%）**！
- **掌握概念**：`vector<int> a(n)` 存門牌後 `sort`，取中位數 `a[n / 2]` 累加 `abs(x - mid)`（不用平均數），每組測資 `ans = 0` 正確歸零。
- **今日戰績**：11/30 原訂 3 題（`YKL20`、`YKL21`、`YKL25`）全數 AC，還額外多拿 1 題 `YKL22`（本日共 4 題 AC）！

## [2026-11-30 22:05] ✅ 批次同步：AC 突破 23/49（#21 YKL20、#22 YKL21、#23 YKL22）
- **新增 AC**：`#21 YKL20 (UVa 10050 Hartals)`、`#22 YKL21 (UVa 10922 2 the 9s)`、`#23 YKL22 (UVa 10221 Satellites)`，進度推進至 **23 / 49（47%）**！
- **觀念補強**（已收錄至 `#23 YKL22` 筆記與 `數學公式題解法` 概念卡）：
  - `acos(-1.0)` 原理：因 $\cos(\pi) = -1$，可向電腦取得最高精度 $\pi$，避免手打 `3.14159` 誤差吃 WA。
  - 小數算式加 `.0` 習慣：避免算式中兩個整數先相除（如 `1 / 2 * r`）被截斷成 `0`。

## [2026-11-30 21:42] 🐾 Ahbi 對話框新增「展開／縮小」功能＋統一稱呼為 Ahbi
- 聊天視窗頂部新增 `⤢ / ⤡` 展開按鈕，點擊可放大至大面積視窗（最大寬度 820px、滿高），方便完整閱讀長對話與程式碼。
- 移除所有「智能 Ahbi」字樣，介面與 AI 自稱統一叫「Ahbi」。

## [2026-11-30 21:35] 🧠 網頁升級：智能 Ahbi（自備 Gemini API key）
- 聊天視窗右上角 ⚙️ 可填入 Gemini API key 並選模型（預設 gemini-4-hydrogen）；key 只存在本機 localStorage，只會傳給 Google。
- 每次提問會自動附上：正在看的題目筆記、關鍵字命中的題目/概念卡、49 題清單與進度、個人踩坑紀錄（問考場相關時附考場須知）。
- 回答遵守教學格式（題目一句話 → 考場拆題 3 問 → 註解 C++）；新增「🐛 幫我抓 bug」貼多行程式碼；打字機串流、可中途停止；對話紀錄保存在本機，可一鍵清除。
- 沒填 key 時自動維持原本的離線導覽模式。

## [2026-11-29 22:07] 小雪納瑞新增專屬坐姿與趴睡插畫
- 新增 docs/ahbi_sit.png（真坐姿）與 docs/ahbi_sleep.png（下巴靠前腳趴睡、閉眼）；取代原本重用跑步格的做法。

## [2026-11-29 21:46] 🐕 網頁升級：跑道小狗換成「真・插畫逐格跑步動畫」
- **重畫身體**：先前手繪向量身體太簡陋，改為依你家狗狗外型繪製的 4 格側面跑步插畫（黑銀毛、白眉、銀米鬍、鈴鐺、吐舌），去背後做成逐格動畫素材 `docs/ahbi_run.png`。
- **動作**：跑步＝4 格輪播＋上下彈跳；坐下＝定格搖擺；睡覺＝壓扁趴下＋Zzz；慶祝＝加速跑＋連跳。

## [2026-11-29 21:36] 🐶 網頁升級：頂部跑道小雪納瑞（類 Colab 小動物動畫）
- **跑道小狗**：頂端導覽列上方新增一條跑道，Ahbi（用你家狗狗頭像＋四腳小身體）會來回跑步、跑到邊邊自動轉身。
- **動作狀態**：跑步 → 坐下搖尾巴＋偶爾冒鼓勵氣泡；AC／打卡時跳起來慶祝；45 秒沒操作會趴下睡覺（Zzz），一操作就醒來；點牠會汪汪叫並打開聊天視窗。

## [2026-11-29 21:20] 🗓️ 網頁升級：新增「9 天衝刺日程表」＋ 全站進度條 `xx%` 百分比標識
- **9 天衝刺日程（11/30～12/08）**：於「📋 進度」分頁預設顯示三階段卡片式課表，內含可點擊直達筆記的題目按鈕、今日高亮標記與一鍵打卡（+15 XP 放煙火）。
- **動力百分比進度條**：頂部導覽列進度條加上醒目 `xx%` 標識，日程頁另附「保底 32 題（目前 63%）／49 題總進度（41%）／9 天打卡」三條百分比進度條。

## [2026-11-29 21:10] 🏆 AC 第 20 題 `YKL19 / UVa 11063`（突破 20 題大關！）
- **實戰通過**：[20-YKL19-UVA11063.md](problems/20-YKL19-UVA11063.md)（B2-Sequence）第 4 題全新題一次無失誤 AC（總進度 **`20 / 49`**！）。
- **字典補強**：已將 `set<int>`（`count` / `insert`）收錄進 [syntax-glossary.md](syntax-glossary.md)，並制定最後 9 天「極省 usage ＋ 穩拿 2 題」衝刺課表。

## [2026-11-29 20:54] AC 第 19 題 `YKL18 / UVa 10038`（進度 19 / 49！）
- **實戰通過**：[19-YKL18-UVA10038.md](problems/19-YKL18-UVA10038.md)（Jolly Jumpers）一次無失誤 AC！
- **字典補強**：於 [syntax-glossary.md](syntax-glossary.md) 補上 `vector` 兩種開法（`a(n)` vs 空購物車 `push_back`）與防呆口訣。

## [2026-11-29 20:39] 🎉 AC 第 18 題 `YKL17 / UVa 948`（第 3 題全新解鎖！）
- **實戰通過**：[18-YKL17-UVA948.md](problems/18-YKL17-UVA948.md)（Fibonaccimal Base）兩顆星全新題一次零失誤 AC（進度 `18 / 49`）！

## [2026-11-29 20:30] 🚨 AC 第 17 題 `YKL16 / UVa 272`（發現瘋狂程設禁字 `open`！）
- **實戰通過**：[17-YKL16-UVA272.md](problems/17-YKL16-UVA272.md)（TeX Quotes）改名 `first` 後秒過 AC（進度 `17 / 49`）。
- **超值考場情報**：發現瘋狂程設「語量規範」禁用 `open` 當變數名（整片粉紅報錯），已同步寫入個人踩坑雷區、[exam-guide.md](exam-guide.md) 與 [syntax-glossary.md](syntax-glossary.md)（補上 `cin.get(c)` 與 `!` 開關切換）。

## [2026-11-29 20:20] ⭐ AC 第 16 題 `YKL15 / UVa 10252`（進度 16 / 49）
- **實戰通過**：[16-YKL15-UVA10252.md](problems/16-YKL15-UVA10252.md)（Common Permutation）兩顆星題一次無失誤 AC！
- **字典補強**：已將 `for (char c : s)` 範圍迴圈與 `int ca[26] = {};` 自動歸零技巧收錄進 [syntax-glossary.md](syntax-glossary.md)。

## [2026-11-29 20:07] 🎯 AC 第 15 題 `YKL14 / UVa 10222`（進度 15 / 49）
- **實戰通過**：[15-YKL14-UVA10222.md](problems/15-YKL14-UVA10222.md)（Decode the Mad man）通過 AC，順利掌握 `getline`、`.size()` 與 `.find()`！

## [2026-11-29 20:04] 新增「📖 C++ 白話語法字典」＋「🔥 保底必刷」一鍵篩選
- **白話語法專區**：建立 [syntax-glossary.md](syntax-glossary.md)，用生活譬喻系統整理 `continue`/`break`、字串智慧鉛筆盒（`.size()`、`getline`、`.find()`）、`vector`/`sort`/`reverse`、運算符號與型別口訣。
- **網站優化**：於「🧱 積木」新增 `📖 白話語法字典`（含即時搜尋）與 `🧱 解題抽屜與概念` 子切換；於「📚 題庫」與「🃏 閃卡」新增 **`🔥 保底必刷`** 一鍵篩選（自動過濾掉戰略放棄題，考前衝刺更聚焦！）。

## [2026-11-29 20:00] 補強 C++ Reference 考場速查地圖 ＋ 字串 3 工具白話翻譯
- **考場手冊攻略**：於 [exam-guide.md](exam-guide.md) 新增「C++ Reference 5 秒速查地圖」（直接看底端 Example、最值得查的 6 個頁面）。
- **概念卡升級**：於 [string-and-char.md](concepts/string-and-char.md) 補上 `.size()`、`getline(cin, s)`、`.find(c)` 的智慧鉛筆盒白話解釋。

## [2026-11-29 19:37] AC 第 14 題 `YKL13 / UVa 10929`（進度 14 / 49）
- **實戰通過**：[14-YKL13-UVA10929.md](problems/14-YKL13-UVA10929.md)（You can say 11）一次零失誤 AC，熟練 `string` 讀大數與 `s[i] - '0'` 奇偶位差法！

## [2026-11-28 22:58] 🌙 AC 第 13 題 `YKL12 / UVa 10170`（今日豪取 9 題完美收工！）
- **實戰通過**：[13-YKL12-UVA10170.md](problems/13-YKL12-UVA10170.md)（The Hotel with Infinite Rooms）一次無失誤 AC（總進度 **`13 / 49`**，單日一口氣拿下 9 題！）。
- **明日預告**：第 14 題 `YKL13 / UVa 10929`（You can say 11）＋ 前 15 題完成後來一場 Ahbi 30 秒口頭抽考！

## [2026-11-28 22:48] 升級時分時間軸日誌 ＋ 介面減法與考場抽屜優化
- **精準時間軸**：全部歷史紀錄補齊精確「幾點幾分」並改為最新置頂＋視覺時間軸樣式。
- **介面減法優化**：精簡 49 題卡片視覺（單行標頭、最多顯示 3 個核心標籤、摘要限 2 行），並新增捲動自動出現的「⬆️ 回頂部」鈕。
- **考場反覆強化**：於「🧱 積木」置頂加入「考場四大抽屜速配表」，並在「🃏 閃卡」正面加入「考場拆題 3 問」提示。

## [2026-11-28 22:25] Ingest 官方 CPE 考場須知與瘋狂程設實戰指南
- **新增檔案**：[exam-guide.md](exam-guide.md)（整理 2026/12/08 報到與考試時程、必帶證件與違禁規範、瘋狂程設登入／測試／6 種評測代碼速查、考前 50 分鐘必做 4 件事與打程式撇步）。
- **網站整合**：於「⚡ 速查」分頁新增 `🏛️ 考場須知`、`⚡ 極簡起手式`、`🚨 踩坑雷區`、`📝 更新日誌` 子切換，並讓 Ahbi 支援考場關鍵字直達。

## [2026-11-28 22:18] AC 第 12 題 `YKL11 / UVa 10035`（進度 12 / 49）
- **實戰通過**：[12-YKL11-UVA10035.md](problems/12-YKL11-UVA10035.md)（Primary Arithmetic）補上漏打的 `<<` 後順利通過 AC。
- **效率補充**：整理瘋狂程設調字體、題目區反白複製輸出字串、`Home`/`End` 快捷鍵等實戰技巧。

## [2026-11-28 21:32] AC 第 11 題 `YKL10 / UVa 12019`（進度 11 / 49）
- **實戰通過**：[11-YKL10-UVA12019.md](problems/11-YKL10-UVA12019.md)（Doom's Day Algorithm）查表陣列一次無失誤 AC。
- **方法升級**：建立「考場拆題 3 問（輸入外框 ➔ 哪個抽屜 ➔ 地雷檢查）」與四大解題抽屜歸納法。

## [2026-11-28 21:07] 🏆 AC 第 10 題 `YKL09 / UVa 10931`（破雙位數里程碑！）
- **實戰通過**：[10-YKL09-UVA10931.md](problems/10-YKL09-UVA10931.md)（Parity）成功跨過第 10 題大關！
- **收錄個人踩坑**：宣告空字串誤打成 `string s = " ";`，經過 `reverse` 後尾巴多空白吃 Presentation Error ➔ 改記直接寫 `string s;` 最安全。

## [2026-11-28 20:58] AC 第 09 題 `YKL08 / UVa 100`（進度 9 / 49）
- **實戰通過**：[09-YKL08-UVA100.md](problems/09-YKL08-UVA100.md)（The 3n + 1 problem）一次零失誤通過經典名題！

## [2026-11-28 20:37] 🎉 AC 第 08 題 `YKL07 / UVa 11461`（第 2 題全新解鎖！）
- **實戰通過**：[08-YKL07-UVA11461.md](problems/08-YKL07-UVA11461.md)（Square Numbers）用整數 `i * i` 枚舉零誤差一次 AC。

## [2026-11-28 20:23] 🎉 AC 第 07 題 `YKL06 / UVa 10190`（第 1 題全新解鎖！）
- **實戰通過**：[07-YKL06-UVA10190.md](problems/07-YKL06-UVA10190.md)（Divide, But Not Quite Conquer!）首次挑戰新題一次 AC！
- **觀念補強**：釐清 `continue;`（跳過這一輪直接讀下一組）與 `break;`（整個迴圈直接下班）的差別並收錄進筆記。

## [2026-11-28 14:50] AC 第 06 題 `YKL05 / UVa 11150`（進度 6 / 49）
- **實戰通過**：[06-YKL05-UVA11150.md](problems/06-YKL05-UVA11150.md)（Cola）用創意陰招 `int(n * 1.5)` 5 行秒殺 AC！

## [2026-11-28 14:47] AC 第 05 題 `YKL04 / UVa 10071`（進度 5 / 49）
- **實戰通過**：[05-YKL04-UVA10071.md](problems/05-YKL04-UVA10071.md)（Back to High School Physics）5 行秒殺開機暖手成功！

## [2026-11-28 01:15] 網頁大改造：暖陽手帳 × 3 款主題 × 10 秒翻牌閃卡
- **視覺升級**：新增「☕ 奶油手帳 / 🌙 深夜自習室 / 🌸 草莓牛奶」三款風格主題與 Duolingo 立體按壓按鈕。
- **養成與閃卡**：新增「🃏 10 秒翻牌閃卡」、彩紙慶祝動畫、今日小狗掌進度與 Ahbi 陪讀等級系統。

## [2026-11-28 01:08] 雪納瑞導覽管家「Ahbi」正式誕生 🐶
- **專屬形象**：將網頁 Logo、Favicon 與互動導覽管家全面升級為 Q 版雪納瑞 **Ahbi**，並於頁尾加入製作者署名（`zikii647 × Ahbi`）。

## [2026-11-28 00:52] 補齊全 49 題完整詳解 ＋ 首度上架 GitHub Pages
- **全題庫建置**：補齊剩餘 45 題（第 05～49 題）完整精髓、極簡 AC 碼與地雷紀錄，並新增 5 張跨題概念積木卡（合計 8 張）。
- **雲端同步**：建立 `build_wiki.py` 自動打包 `docs/index.html`，首次推送至 `https://github.com/zikii647/cpe-wiki`。

## [2026-11-27 21:01] AC 第 04 題 `YKL03 / UVa 10812`（進度 4 / 49）
- **實戰通過**：[04-YKL03-UVA10812.md](problems/04-YKL03-UVA10812.md)（Beat the Spread!），掌握聯立方程式與兩種 `impossible` 判斷。
- **新增概念卡**：[math-formula.md](concepts/math-formula.md)（先推公式再寫程式、整數除法砍小數地雷）；於 [io-and-types.md](concepts/io-and-types.md) 補上 `while (t--)`。

## [2026-11-27 20:51] AC 第 03 題 `YKL02 / UVa 10783`（進度 3 / 49）
- **實戰通過**：[03-YKL02-UVA10783.md](problems/03-YKL02-UVA10783.md)（Odd Sum），熟練 T 組外框、`Case` 格式與存錢筒歸零。

## [2026-11-27 20:44] AC 第 02 題 `YKL01 / UVa 10055`（進度 2 / 49）
- **實戰通過**：[02-YKL01-UVA10055.md](problems/02-YKL01-UVA10055.md)（Hashmat the brave warrior）6 行極簡 AC！
- **新增概念卡**：[io-and-types.md](concepts/io-and-types.md)（三大輸入外框與 `int` / `long long` 選擇口訣）。

## [2026-11-27 20:32] 初始化 CPE LLM Wiki ＋ AC 第 01 題 `YKL49 / UVa 11321`
- **建立架構**：建立 `CPE_Wiki/` 知識庫結構（`index.md`、`log.md`、`problems/`、`concepts/`）與 `00_進度追蹤.md`。
- **首戰開張**：[01-YKL49-UVA11321.md](problems/01-YKL49-UVA11321.md) 通過 AC，同時驗證瘋狂程設支援 `#include <bits/stdc++.h>` 與省略 `return 0;`。
- **新增概念卡與踩坑**：新增 [custom-sort.md](concepts/custom-sort.md)，並收錄「`a % m` 誤打成 `a & m` 不報錯但答案錯」的實戰經驗。
