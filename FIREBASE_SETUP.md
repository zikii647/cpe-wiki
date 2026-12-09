# Firebase Google 登入與朋友排行榜設定教學

完成以下步驟後，網站右上角會出現「Google 登入」按鈕，你與朋友皆可登入同步進度並查看「進度 → 👥 朋友排行榜」。

---

## 步驟一：建立 Firebase 專案

1. 前往 [Firebase Console](https://console.firebase.google.com/) 並以 Google 帳號登入。
2. 點擊 **「建立專案」（Create a project）**，輸入專案名稱（例如 `cpe56-study`）。
3. **Google Analytics** 可選擇關閉（不需要），點擊 **「建立專案」** 等待完成。

---

## 步驟二：啟用 Google 登入（Authentication）

1. 左側選單點 **建構（Build） → Authentication**，點 **「開始使用」**。
2. 在 **Sign-in method** 分頁點擊 **「Google」**。
3. 開啟右上方 **「啟用」** 開關，選擇 **「專案支援電子郵件」**（選你自己的 Gmail），點擊 **「儲存」**。

---

## 步驟三：加入授權網域

1. 仍在 Authentication 頁面，切換到 **「設定（Settings） → 授權網域（Authorized domains）」**。
2. 確認預設已有 `localhost`。點擊 **「新增網域」**，依序加入：
   - `zikii647.github.io`
   - `127.0.0.1`（本機使用 `啟動CPE56工作台.bat` 測試時需要）

---

## 步驟四：建立 Firestore 資料庫與發布安全規則

1. 左側選單點 **建構（Build） → Firestore Database**，點擊 **「建立資料庫」**。
2. 位置選擇 **`asia-east1`（台灣）**，點下一步。
3. 安全性規則先選 **「以正式版模式啟動（Start in production mode）」**，點 **「建立」**。
4. 建立完成後切換到頂部 **「規則（Rules）」** 分頁，將專案中的 [firestore.rules](firestore.rules) 內容**完整覆蓋貼上**，然後點擊 **「發布（Publish）」**：

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email is string
        && hashing.sha256(request.auth.token.email.lower().toUtf8()).toHexString().lower()
           == 'a6f31041e1e880b3c214d1ac3920a01b60cb80d3d3a3860bb99fe0e881a0e54d';
    }

    function validLeaderboardPayload() {
      return request.resource.data.acCount is int
        && request.resource.data.acCount >= 0
        && request.resource.data.acCount <= 56;
    }

    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    match /leaderboard/{uid} {
      allow read: if request.auth != null;
      allow create: if isOwner() || (
        request.auth != null
        && request.auth.uid == uid
        && validLeaderboardPayload()
        && !request.resource.data.keys().hasAny(['hidden', 'customName'])
      );
      allow update: if isOwner() || (
        request.auth != null
        && request.auth.uid == uid
        && validLeaderboardPayload()
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['hidden', 'customName'])
      );
      allow delete: if isOwner() || (request.auth != null && request.auth.uid == uid);
    }
  }
}
```

---

## 步驟五：取得 Web 設定（`firebaseConfig`）並回傳給 agy

1. 點擊左側選單左上角 **專案總覽旁的齒輪 → 「專案設定（Project settings）」**。
2. 切到 **「一般（General）」** 分頁，滑到下方 **「您的應用程式」**，點擊網頁圖示 **`</>`**。
3. 輸入應用程式暱稱（例如 `cpe56-web`），**不必勾選 Firebase Hosting**，點擊 **「註冊應用程式」**。
4. 畫面會顯示一段程式碼中的 `const firebaseConfig = { ... };`，請將該物件內容（包含 `apiKey`、`authDomain`、`projectId`、`storageBucket`、`messagingSenderId`、`appId`）**連同你用來管理本站的 Gmail（作為 `ownerEmail`）** 一起貼給 agy，即可填入 `CPE_Practice/web_src/firebase_config.json` 並重建上線。

---

## 安全性說明

- Firebase Web `apiKey` 並非機密金鑰，依 Google 官方設計本來就會公開在前端網頁中；資料讀寫安全由上方 **Firestore 安全規則** 保護（`users/{uid}` 僅本人可讀寫與刪除；`leaderboard/{uid}` 僅登入者可讀、本人可更新成績欄位與刪除自己上榜紀錄，僅站長 `isOwner()` 具排行榜改名／隱藏／移除他人之管理權限）。
- 如需額外鎖定金鑰來源，可到 [Google Cloud Console 憑證頁面](https://console.cloud.google.com/apis/credentials) 編輯該 Browser key，設定 **HTTP 參照網址（Referrer）** 限制為 `https://zikii647.github.io/*` 與 `http://127.0.0.1:8765/*`。

---

## 朋友如何使用？

1. 用 **Chrome 或 Safari** 開啟 <https://zikii647.github.io/cpe-wiki/>。
   > 注意：若從 LINE、Facebook、Instagram 內建瀏覽器點開連結，Google 登入會被阻擋，請點右上或右下選單「以預設瀏覽器開啟」。
2. 點擊網頁右上角 **「Google 登入」**，登入後會自動將本機進度合併同步至雲端。
3. 切換到底部 **「進度 → 👥 朋友排行榜」** 即可查看大家的 AC 進度，點擊任一位朋友可展開 56 題完成格。
4. 個人筆記與程式草稿只儲存在各自帳戶的私有空間，朋友看不到；若朋友想使用右下角 Ahbi AI 陪讀，仍需各自在 Ahbi 設定面板填入自己的 Gemini API key。
