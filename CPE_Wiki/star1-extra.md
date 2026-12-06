---
title: 非 CPE49 一顆星精選（2026/12/08 考前第 2 題衝刺專區）
updated: 2026-12-06
tags: [非CPE49, 一顆星, 第2題保底, 64場歷屆分析, 瘋狂程設]
---

# 非 CPE49 一顆星精選（獨立於 CPE49）

> 本區專門整理「**不在 CPE49 裡面**、但歷屆高機率出現或能補齊第 2 題保底積木」的一顆星題目，與 `CPE49（49/49 AC）` 完全分開追蹤，考前最後 2 天用來**練陌生題實戰手感**！

---

## 一、64 場歷屆真實數據（為什麼要看這區？）

對比本機 64 場歷屆考題（2010–2026）與「網路 CPE 一顆星其餘 172 題」＆「瘋狂程設 CPE 一顆星 96 題」：

- **Q1–Q3 出題比例**：
  - 全 64 場 Q1–Q3：`CPE49` 佔 **36.5%**、非 49 一星題佔 **40.1%**（平均每場 Q1–Q3 會出 1 題以上）。
  - 近 3 年（2024–2026）Q1–Q3：`CPE49` 穩佔 **33.3%**（每場約 1 題）、非 49 一星題佔 **27.3%**（約每場 1 題）。
- **瘋狂程設「CPE 一顆星（96 題）」拆解**：
  - 其中 **48 題**就是已全清的 `CPE49`（僅少 `YKL49 / 11321`）。
  - 真正沒寫過的新題共 **48 題**：3 題近 3 年剛考過（冷卻排除）、**16 題歷屆考過且已冷卻**、29 題從未考過。
- **回鍋規律**：近 3 年考出的非 49 一星題裡，有一半（5/10 題）都是**冷卻 7～13 年後回鍋第 2 次**的題目！

---

## 二、✅ 必練 5 題（5 / 5 全數 AC 🎉，全部在瘋狂程設「CPE 一顆星」）

這 5 題同時收錄於兩份清單，而且剛好把 `CPE49` 較少練到的題型與第 2 題保底積木（`map`、`stringstream`、`queue`、建表反查、指令模擬）一次補齊：

| # | 狀態 | 瘋狂程設題號 | 歷屆紀錄與冷卻 | 必練原因與核心技巧 |
| :---: | :---: | :--- | :--- | :--- |
| **1** | **✅ 已 AC** | **`UVA12503`** Robot Instructions | 2013-05 Q2（**冷卻 13.5 年**） | 陣列 `mv[i]` 存第 `i` 步移動量（`-1` / `+1`），遇到 `SAME AS k` 直接查 `mv[k]`！ |
| **2** | **✅ 已 AC** | **`UVA11728`** Alternate Task | **2021-12 Q2**（12 月考過、冷卻 5 年） | 範圍只有 `S <= 1000`，開程式先暴力建表算 `1..1000` 的因數總和，大數覆蓋小數查表秒殺！ |
| **3** | **✅ 已 AC** | **`UVA11917`** Do Your Own Homework! | **2013-12 Q3**（12 月考過、冷卻 13 年） | 純 `map<string, int>` 存科目天數，用 `mp.count(hw) == 0` 防呆再比對 `<= d`、`<= d + 5`。 |
| **4** | **✅ 已 AC** | **`UVA10282`** Babelfish | 兩份清單雙收錄（保底積木） | 一次練完 **空行分隔 ＋ `stringstream` 拆兩詞 ＋ `map<string, string>` 翻譯查詢**！ |
| **5** | **✅ 已 AC** | **`UVA10935`** Throwing cards away I | 2026-10 Q3（冷卻中，練積木用） | **`queue<int>`（先進先出）** 最標準 15 行練習題，寫過一次考場遇到佇列就穩拿。 |

---

## 二之二、💾 已 AC 程式碼存檔與實戰口訣（5 / 5 全清 🎉）

### 1. `UVA12503` Robot Instructions（2026/12/06 一次 AC）
- **核心觀念**：模擬指令 ＋ 紀錄歷史動作陣列（用 `mv[i]` 記住第 `i` 步位移，遇到 `SAME AS k` 直接查 `mv[k]`）。
- **避雷提醒**：1-based 迴圈（`1` 到 `n`）時陣列永遠多開 5 格寫 `int mv[105];`，避免 `n == 100` 時 `mv[100]` 剛好越界 1 格！

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    while (t--) {
        int n;
        cin >> n;
        int mv[105]; // 1-based 迴圈到 n<=100，多開 5 格防越界！
        int pos = 0;
        for (int i = 1; i <= n; i++) {
            string cmd;
            cin >> cmd;
            if (cmd == "LEFT") mv[i] = -1;
            else if (cmd == "RIGHT") mv[i] = 1;
            else {
                int k;
                cin >> cmd >> k; // 吃掉 "AS" 再讀 k
                mv[i] = mv[k];
            }
            pos += mv[i];
        }
        cout << pos << endl;
    }
}
```

### 2. `UVA11728` Alternate Task（2026/12/06 一次 AC）
- **核心觀念**：暴力預處理建表 ＋ 陣列查表（「考前先寫好小抄」）。枚舉 `n = 1 ~ 1000` 算出因數和，由小到大更新 `ans[sum] = n` 讓較大的 `n` 自動覆蓋較小的 `n`，讀到 `S` 直接查表 `ans[S]`。
- **避雷口訣**：「範圍小先建表，大數在後自動蓋；`{x}` 只填第一格，全體設非 0 值用 `for` 迴圈或 `vector<int> ans(1005, -1);`！」

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int ans[1005];
    for (int i = 0; i <= 1000; i++) ans[i] = -1; // 非 0 預設值不能寫 = -1 或 = {-1}
    for (int n = 1; n <= 1000; n++) {
        int sum = 0;
        for (int d = 1; d <= n; d++) {
            if (n % d == 0) sum += d;
        }
        if (sum <= 1000) ans[sum] = n; // 由小到大枚舉，大的 n 自動覆蓋
    }
    int s, c = 1;
    while (cin >> s && s != 0) {
        cout << "Case " << c++ << ": " << ans[s] << endl;
    }
}
```

### 3. `UVA11917` Do Your Own Homework!（2026/12/06 一次 AC）
- **核心觀念**：`map<string, int>` 記帳本查表（宣告在每組測資迴圈內即可自動清空）。
- **避雷口訣**：「查無此人先用 `mp.count(hw) == 0` 當守門員，別直接寫 `mp[hw]` 否則會自動補 `0` 導致誤判成 `0 <= d` 吃 WA！」

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int t;
    cin >> t;
    for (int c = 1; c <= t; c++) {
        int n, d, days;
        string sub, hw;
        map<string, int> mp;
        cin >> n;
        while (n--) {
            cin >> sub >> days;
            mp[sub] = days;
        }
        cin >> d >> hw;
        cout << "Case " << c << ": ";
        if (mp.count(hw) == 0 || mp[hw] > d + 5) {
            cout << "Do your own homework!" << endl;
        } else if (mp[hw] <= d) {
            cout << "Yesss" << endl;
        } else {
            cout << "Late" << endl;
        }
    }
}
```

### 4. `UVA10282` Babelfish（2026/12/06 一次 AC）
- **核心觀念**：**空行分段讀取**（`while (getline(cin, line) && line != "")`）＋ **`stringstream` 拆兩詞**（`ss >> eng >> fgn;`）＋ **`map<string, string>` 雙語查表**（外文當 key、英文當 value）。
- **實戰口訣**：「遇到空行分段要用 `getline`，不能直接 `cin >>` 會把空行跳過吃錯段；查無此字一樣先用 `mp.count(q) == 0` 當守門員，避免自動補空字串吃 WA！」

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    map<string, string> mp;
    string line;
    while (getline(cin, line) && line != "") {
        stringstream ss(line);
        string eng, fgn;
        ss >> eng >> fgn;
        mp[fgn] = eng;
    }
    string q;
    while (cin >> q) {
        if (mp.count(q) == 0) cout << "eh" << endl;
        else cout << mp[q] << endl;
    }
}
```

### 5. `UVA10935` Throwing cards away I（2026/12/06 一次 AC）
- **核心觀念**：**`queue<int>` 先進先出模擬排隊**（「丟 1 張、下 1 張移到底」寫成 `q.pop(); q.push(q.front()); q.pop();`）＋ **`bool first = true;`** 精準控制逗號與 `n = 1` 格式。
- **實戰口訣**：「`n = 1` 冒號後不可多印空白（第一張才印 `" " + q.front()`，之後印 `", " + q.front()`）；第一行 `cards` 有 `s`、第二行 `card` 沒 `s`！」

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    while (cin >> n && n) {
        queue<int> q;
        for (int i = 1; i <= n; i++) q.push(i);
        cout << "Discarded cards:";
        bool first = true;
        while (q.size() > 1) {
            if (first) {
                cout << " " << q.front();
                first = false;
            } else {
                cout << ", " << q.front();
            }
            q.pop();
            q.push(q.front());
            q.pop();
        }
        cout << endl;
        cout << "Remaining card: " << q.front() << endl;
    }
}
```

---

## 三、👀 加碼 2 題「只看思路就好」（只在網路清單，但歷屆考過 2 次！）

這 2 題不在瘋狂程設一星清單裡，但都是 64 場**考過 2 次且冷卻完畢**的最高回鍋訊號，考前花 5 分鐘記住核心寫法即可：

### 1. `UVa 494` Kindergarten Counting Game（考過 2 次：2013-03 Q2、**2014-12 Q1**，冷卻 12 年）
- **題意**：每行算有幾個英文單字（連續英文字母算 1 個單字，其他符號都當分隔）。
- **核心口訣**：開 `bool inWord = false;`，掃每個字元 `c`：看到 `isalpha(c)` 且原本不在單字裡就 `cnt++` 並設 `inWord = true`，否則設 `inWord = false`。

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;
    while (getline(cin, s)) {
        int cnt = 0;
        bool inWord = false;
        for (char c : s) {
            if (isalpha(c)) {
                if (!inWord) {
                    cnt++;
                    inWord = true;
                }
            } else {
                inWord = false;
            }
        }
        cout << cnt << endl;
    }
}
```

### 2. `UVa 10633` Rare Easy Problem（考過 2 次：2013-03 Q4、2018-03 Q2，冷卻 8.7 年，通過率 52.3%）
- **題意**：已知 $X = N - \lfloor N / 10 \rfloor$（$N$ 扣掉砍掉個位數後的數），反推原本所有可能的 $N$（範圍到 $10^{18}$，開 `long long`）。
- **核心口訣**：因為 $X \approx \frac{9}{10} N$，令 `q = x / 9`；若 `x % 9 == 0` 會有**兩個解**（`x + q - 1` 與 `x + q`），否則**唯一解** `x + q`！

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
    long long x;
    while (cin >> x && x != 0) {
        long long q = x / 9;
        if (x % 9 == 0) {
            cout << x + q - 1 << " " << x + q << endl;
        } else {
            cout << x + q << endl;
        }
    }
}
```

---

## 四、⭐ 瘋狂程設其餘「已冷卻高 AC 率」參考（與 CPE49 高度相似，有餘力再瞄）

以下同樣在瘋狂程設「CPE 一顆星」裡且已冷卻 6～11 年，因為解法跟 `CPE49` 非常相近，看題意確認思路即可：

| 瘋狂程設題號 | 歷屆紀錄（冷卻） | 全體 AC 率 | 對應已會的 CPE49 觀念 |
| :--- | :--- | :---: | :--- |
| **`UVA11764`** Jumping Mario | 2016-03 Q1（10.7 年） | **69.6%** | 掃陣列比前後大小（10 行） |
| **`UVA11689`** Soda Surpler | **2020-12 Q1**（6.0 年） | **62.1%** | 空瓶換汽水，同 `YKL05 (11150) Cola` |
| **`UVA10082`** WERTYU | 2016-03 Q2（10.7 年） | 31.5% | 鍵盤右移一格，同 `YKL14 (10222)` |
| **`UVA10550`** Combination Lock | **2018-12 Q2**（8.0 年） | 20.5% | 密碼鎖轉盤刻度 `(a - b + 40) % 40` 公式 |
| **`UVA10474`** Where is the Marble? | 2015-05 Q2（11.5 年） | 34.8% | `sort` 排序後線性掃描找第一個出現位置 |
| **`UVA11000`** Bee | 2022-05 Q2（4.5 年） | **84.6%** | 費氏數列遞推（開 `long long`） |

> **❄️ 近 3 年剛考過排除（瘋狂程設一星中短期難再出）**：`UVA10696`（2026-10 Q1）、`UVA10935`（2026-10 Q3，僅拿來練 `queue`）、`UVA10229`（2024-04 Q7，矩陣快速冪超綱）。
