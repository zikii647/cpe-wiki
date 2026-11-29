# CPE LLM Wiki — Ingest 更新日誌（時間軸）

> 由最新到最舊排列，精確記錄每一次解題突破、踩坑收錄與網頁升級。

---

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
