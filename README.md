# CPE 49 題 LLM Wiki（2026/12/8 衝刺版）

📱 **手機 / 網頁隨身複習版**：<https://zikii647.github.io/cpe-wiki/>

## 目錄結構
- `docs/index.html`：自動生成的單頁手機複習網站（GitHub Pages 直接讀取 `/docs`）
- `CPE_Wiki/problems/`：49 題完整筆記（題目一句話、10 秒速記精髓、極簡 C++ 程式碼、地雷紀錄）
- `CPE_Wiki/concepts/`：8 張跨題目共用 C++ 概念積木卡
- `00_進度追蹤.md`：49 題截圖順序進度表
- `00_極簡起手式與速查表.md`：考場極簡起手式與速查表
- `build_wiki.py`：一鍵從 Markdown 重建 `docs/index.html`

## 更新網站
```bash
python build_wiki.py
git add .
git commit -m "Update CPE progress"
git push
```
