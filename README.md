# CPE 56 實戰工作台 × Ahbi 陪讀（LLM Wiki）

📱 **手機 / 網頁隨身複習版**：<https://zikii647.github.io/cpe-wiki/>

## 目錄結構
- `web_src/`：前端原始碼（`template.html`、`styles.css`、`app.js`、`ahbi.js`、`cloud.js`、`firebase_config.json`、`manifest.webmanifest`、`sw.js`、`privacy.html`）
- `docs/`：靜態網頁與 GitHub Pages 部署目錄（由 `build_wiki.py` 自動產出 `index.html`、`sw.js`、`manifest.webmanifest`、`privacy.html`）
- `CPE_Wiki/`：56 題筆記（`problems/cpe56-*.md`）、跨題概念卡（`concepts/`）、考場須知（`exam-guide.md`）、語法字典（`syntax-glossary.md`）、更新日誌（`log.md`）
- `testcases/`：56 題 × 3 組測資 JSON（含隱藏邊界測資）
- `00_CPE56進度追蹤.md`：CPE 56 題庫進度表
- `00_極簡起手式與速查表.md`：考場極簡起手式與速查表
- `build_wiki.py`：讀取 `web_src/` 與 `CPE_Wiki/` 一鍵重建 `docs/`
- `local_judge.py` / `啟動CPE56工作台.bat`：本機練習伺服器與 MinGW `g++` 自動判題引擎

## 更新網站
```powershell
python build_wiki.py
git add .
git commit -m "Update CPE progress"
git push origin main
```
