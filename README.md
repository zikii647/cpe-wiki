# CPE 56 隨身手帳 × Ahbi 陪讀

![CPE 56 隨身手帳預覽](docs/og-card.png)

> 免費開源、完全無廣告的大學程式能力檢定（CPE）必考 56 題（經典一顆星 49 題升級版）刷題工作台與隨身複習手帳。

👉 **立即開始刷題（Web / PWA 離線可用）**：<https://zikii647.github.io/cpe-wiki/>

## 核心功能

- **CPE 必考 56 題完整整理**：每題皆附一句話題意、考前 10 秒速記、極簡 C++ AC 範本、常見地雷與歷屆考頻統計。
- **盲寫抽考 × 雙雲端 C++ 判題**：內建程式碼編輯器與自建隱藏邊界測資，支援 Judge0／Godbolt 雙雲端自動備援（亦可於本機搭配 `g++` 離線判題）。
- **SRS 間隔重複熟練度**：以「秒寫／卡一下／忘了」三段燈號自動排程複習，搭配錯題原因分析與考場極簡速查表。
- **Ahbi 陪讀與專注環境**：離線可查題庫與常見地雷；填入自己的 API Key（支援 Google Gemini／Anthropic Claude／OpenAI GPT via OpenRouter）即可開啟 AI 漸進提示與逐行抓 Bug（純前端直連，不經中繼伺服器），並附 4 頻道真實取樣＋離線備援的專注背景音與頂部即時時鐘。
- **免登入即可用／選配雲端同步**：預設純本機 `localStorage` 保存；登入 Google 帳號可跨裝置同步進度並加入朋友排行榜，亦可隨時一鍵永久刪除所有雲端資料。

## 目錄結構

- `web_src/`：前端原始碼（`template.html`、`styles.css`、`app.js`、`ahbi.js`、`cloud.js`、`manifest.webmanifest`、`sw.js`、`privacy.html`、`robots.txt`、`sitemap.xml`、`assets/`）
- `docs/`：靜態網頁與 GitHub Pages 部署目錄（由 `build_wiki.py` 自動產出）
- `CPE_Wiki/`：56 題解題筆記（`problems/cpe56-*.md`）、跨題概念卡（`concepts/`）、考場須知（`exam-guide.md`）、白話語法字典（`syntax-glossary.md`）、更新日誌（`log.md`）
- `testcases/`：56 題 × 3 組測資 JSON（含公開範例與自建隱藏邊界測資）
- `00_CPE56進度追蹤.md` / `00_極簡起手式與速查表.md`：題庫進度表與考場速查表
- `build_wiki.py`：讀取 `web_src/` 與 `CPE_Wiki/` 一鍵重建 `docs/`
- `local_judge.py` / `啟動CPE56工作台.bat`：本機練習伺服器與 MinGW `g++` 自動判題引擎
- `firestore.rules` / `FIREBASE_SETUP.md`：Firebase 雲端同步與排行榜安全規則設定指南

## 本機建置與更新網站

```powershell
python build_wiki.py
git add .
git commit -m "Update CPE progress"
git push origin main
```

## 聲明與授權

- 本專案為非官方 CPE 練習輔助工具，與大學程式能力檢定（CPE）主辦單位無任何隸屬關係。
- 原題著作權歸 UVa Online Judge 及原出題者所有；本站僅提供個人整理之解題筆記與公開範例測試輔助。
- 本專案原始碼與原創筆記採 [MIT License](LICENSE) 釋出；隱私與資料刪除說明請見 [privacy.html](https://zikii647.github.io/cpe-wiki/privacy.html)。
