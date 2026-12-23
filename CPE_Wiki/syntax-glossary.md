---
title: C++ 白話語法字典（CPE 56 新手零門檻複習專區）
updated: 2026-12-09
tags: [C++, 語法字典, 白話教學, 新手必背]
---

# C++ 白話語法字典

> 專為「**不愛死背名詞、只想看懂這行在幹嘛**」設計！所有舉例全面對應 **2027 CPE 56** 題庫。

---

## 一、流程控制（迴圈與跳轉）

### `continue;` — 跳過這一輪，直接下一位！
- **生活譬喻**：超商結帳刷條碼遇到壞掉的商品，喊一聲「無效！」就**跳過後面結帳步驟**，直接刷下一件。
- **什麼時候用**：像 `cpe56071 (10189)` 踩地雷遇到 `'*'` 直接印 `'*'` 後 `continue;`，不跑周圍 8 格計數。
> cppref: C++ language > Statements > continue | https://en.cppreference.com/w/cpp/language/continue

### `break;` — 立刻下班，跳出最近的那層迴圈！
- **生活譬喻**：聽到打烊廣播，收銀機直接關機，後面都不刷了。
- **什麼時候用**：讀到結束訊號（如 `if (line == "0") break;`），或像 `cpe56023 (11576)` 跑馬燈找到最大重疊長度、`cpe56134 (10730)` 抓到等差數列時立刻 `break;`。
- **重要提醒**：`break;` **只會跳出離它最近的那層迴圈**。
> cppref: C++ language > Statements > break | https://en.cppreference.com/w/cpp/language/break

### `while (t--)` — 做 `t` 次的偷懶寫法
- **生活譬喻**：桌上疊了 `t` 張考卷，每寫完一張抽掉一張（`t` 減 1），抽到 `0` 張就停。
- **什麼時候用**：題目開頭先給組數 `t`，且**不需要印 `Case 1:` 編號**時（要印 `Case` 就改用 `for (int cs = 1; cs <= t; cs++)`，如 `cpe56012`、`cpe56022`）。
> cppref: C++ language > Statements > while | https://en.cppreference.com/w/cpp/language/while

### `do { ... } while (...);` — 先做一次再檢查條件！
- **生活譬喻**：不管條件如何先執行一次本體，結束才檢查要不要繼續，保證**至少會跑一次**！
- **什麼時候用**：
  - `cpe56081 (10018)` Reverse and Add 規定「至少做 1 次反轉相加」才看是不是迴文。
  - `cpe56113 (729)`、`cpe56114 (10098)` 配 `next_permutation` 時，必寫 `do { cout << s << endl; } while (next_permutation(...))`，否則會漏印第一組起點排列！
> cppref: C++ language > Statements > do-while | https://en.cppreference.com/w/cpp/language/do

### `for (char c : s)` — 範圍迴圈（把每個字元一個一個拿出來！）
- **生活譬喻**：從字串 `s` 這盒鉛筆裡，**從頭到尾把每一支筆 `c` 依序拿出來看**。
- **好處**：比寫 `for (int i = 0; i < (int)s.size(); i++)` 短很多，只要不需要知道索引第幾格（如 `cpe56024`、`cpe56132`、`cpe56143`），用這招最快！
> cppref: C++ language > Statements > Range-based for | https://en.cppreference.com/w/cpp/language/range-for

### `int cnt[26] = {};` / `vector<int> ans(1005, -1);` — 陣列歸零與非 0 初始化地雷
- **全歸 0 速寫**：開一張計數卡或 2D 危險表（如 `cpe56144` 的 `bool bad[105][105] = {};`），後面加上 **`= {}`** 就會瞬間全部初始化為 `0` / `false`！
- **🚨 非 0 初始化地雷（`cpe56094 / UVa 11728`）**：
  - `int ans[1005] = -1;` ➔ 直接 **CE**！
  - `int ans[1005] = {-1};` ➔ **只會把第 0 格設成 `-1`，其餘格子自動補 `0`**（只有全歸 0 才能寫 `{}` / `{0}`）！
  - **正確寫法**：用 `for` 迴圈逐格填值，或直接寫 **`vector<int> ans(1005, -1);`** 一行搞定！
> cppref: Containers > vector > vector::vector | https://en.cppreference.com/w/cpp/container/vector/vector

### `bool first = true; if (!first) cout << endl; first = false;` — 組間空行與行尾防多餘空白
- **組間空行**：題目規定「組與組之間才空一行，最後一組後面不能空」時（如 `cpe56071`、`cpe56084`、`cpe56113`），靠 `first` 旗標或 `if (cs > 0) cout << endl;` 控制。變數記得避開瘋狂程設禁字 `open`！
- **行尾無空白**：同一行印多個數字要隔空白、但行尾不能多空白時，把空白印在前面：**`if (i > 0) cout << " ";`**（如 `cpe56054`、`cpe56093`）。
- **逗號清單與 `n = 1` 防多空白（`cpe56141 / UVa 10935`）**：先印 `"Discarded cards:"`，進入迴圈後第一筆印 `" " << x` 並設 `first = false`，第二筆起印 `", " << x`。口訣：**「`n = 1` 冒號後不可多印空白；第一行 `cards` 有 s、第二行 `card` 沒 s！」**
> cppref: Input/output > Manipulators > endl | https://en.cppreference.com/w/cpp/io/manip/endl

### `bool ok = true;` ＋ `if (!ok) break;` — 抓叛徒布林旗標
- **生活譬喻**：先假設全部合法（`ok = true`），在迴圈裡一抓到違規（如 `cpe56132` 次數重複、`cpe56143` 括號沒配對）就設 `ok = false` 並 `break;`。
> cppref: C++ language > Basic concepts > Fundamental types | https://en.cppreference.com/w/cpp/language/types

### `int old_t = t;` — 狀態更新前的暫存替身
- **生活譬喻**：骰子翻滾模擬（`cpe56082 / UVa 10409`）時，若直接改寫 `t`，原本的頂點數會瞬間消失！一定要先用 `int old_t = t;` 備份再更新。
> cppref: Algorithms > Modifying sequence > swap | https://en.cppreference.com/w/cpp/algorithm/swap

### `bool cmp(...)` 與輔助函式 — 何時要在 `main()` 前面寫東西？
1. **必寫 ①：`sort` 自訂排序規則** ➔ 寫 `bool cmp(const Team &a, const Team &b)`（如 `cpe56084` 三條件計分板、`cpe56124` 絕對值降冪）。
2. **選寫 ②：重複邏輯或清晰分拆** ➔ 如整數反轉 `long long revNum(long long x)`（`cpe56081`）、2D 向量外積 `double cross(...)`（`cpe56091`）。
> cppref: Algorithms > Sorting > sort | https://en.cppreference.com/w/cpp/algorithm/sort

---

## 二、字串「智慧鉛筆盒」（`string` 常用工具）

### `' '`（單引號）vs `" "`（雙引號）
- **考場口訣**：**`char` 配 `' '`，`string` 配 `" "`；字元加減（`c - '0'`、`c - 'A'`）一定用 `' '`！**
- `' '` 裡面只能放 1 個字；`" "` 可放 0 到多個字（空字串寫 `""`）。
> cppref: C++ language > Expressions > Character literal | https://en.cppreference.com/w/cpp/language/character_literal

### `s.size()` ＋ `(int)s.size()`
- 取得字串或 `vector` 長度；做減法或跟 `int` 比 `min`/`max` 時先轉 `(int)`，避免無號整數下溢變成超大數字。
> cppref: Strings > basic_string > size | https://en.cppreference.com/w/cpp/string/basic_string/size

### `getline(cin, s)` 與 `cin.ignore(1000, '\n');`
- **`cin >>` 遇空白就停、`getline(cin, s)` 讀到換行為止**。
- **`cin >> n` 後面要接 `getline`（`cpe56143`）**：中間必加 **`cin.ignore(1000, '\n');`** 掃掉殘留換行！
- **空行分段讀取（`cpe56084`）**：`cin >> t;` 後連寫兩次 `getline` 吃掉換行與第一組前空行，每組用 `while (getline(cin, line) && line != "")` 讀到空行停。
> cppref: Strings > basic_string > getline | https://en.cppreference.com/w/cpp/string/basic_string/getline

### `stringstream ss(line);` — 整行字串「吐詞機」
- 適合「一行裡不知道有幾個數字」或「不規則多欄位」：先把整行用 `getline` 讀進 `line`，再倒進 `stringstream ss(line)` 用 `while (ss >> p >> e)`（如 `cpe56054`）或 `while (ss >> x)`（如 `cpe56133`）。
> cppref: Input/output > basic_stringstream | https://en.cppreference.com/w/cpp/io/basic_stringstream

### `cin.get(c)` — 逐字元讀取（連空白與換行都原樣保留）
- 如 `cpe56011 (272)`，使用 `while (cin.get(c))` 可原封不動把空白、換行都接住再決定怎麼輸出。
> cppref: Input/output > basic_istream > get | https://en.cppreference.com/w/cpp/io/basic_istream/get

### `s.substr(pos, len)` 與 `s.find('-')` — 切割日期與字串重疊
- 日期解析 `2008-January-15`（`cpe56012`）或 `01232009`（`cpe56032`）：用 `s.substr(起點, 長度)` 切下片段，搭配 **`stoi(...)`** 直接轉整數。
- 跑馬燈重疊檢查（`cpe56023`）：`prev.substr(k - ov) == cur.substr(0, ov)`。
> cppref: Strings > basic_string > substr | https://en.cppreference.com/w/cpp/string/basic_string/substr

### `tolower(c)` / `toupper(c)` / `isalpha(c)` / `isdigit(c)` / `isupper(c)`
- 多位數解析搭檔：`while (i < n && isdigit(s[i])) cnt = cnt * 10 + (s[i++] - '0');`（如 `cpe56013`、`cpe56022`）。
- 大小寫無視（`cpe56072`）：統一用 `tolower(c)`。
- 電話查表（`cpe56024`）：`if (isupper(c)) cout << mp[c - 'A'];`。
> cppref: Strings > Null-terminated byte strings > <cctype> | https://en.cppreference.com/w/cpp/header/cctype

---

## 三、STL 容器、排序與圖論搜尋

### `vector<int> a(n);` 與 `vector<string> g(m);`
- 已知大小開 `vector<int> a(n)`；不知大小先開空 `vector<int> v;` 再用 `v.push_back(x)`。
- 2D 地圖（如 `cpe56071`、`cpe56072`、`cpe56144`）直接開 `vector<string> g(m)`，`g[i][j]` 就是第 `i` 列第 `j` 格。
> cppref: Containers > vector | https://en.cppreference.com/w/cpp/container/vector

### `sort` 與 `next_permutation`
- 升冪：`sort(a.begin(), a.end());`
- 降冪（`cpe56122`）：`sort(a.rbegin(), a.rend());`
- 不重複字典序全排列（`cpe56113`、`cpe56114`）：先 `sort(s.begin(), s.end())`，再配 `do { ... } while (next_permutation(s.begin(), s.end()));`。
> cppref: Algorithms > Sorting > sort | https://en.cppreference.com/w/cpp/algorithm/sort

### `set<int>` 與 `map<K, V>`
- **`set<int>`**（`cpe56132`、`cpe56133`）：自動去重且可用 `seen.count(x)` O(log n) 查重與算交集。
- **`map<string, vector<string>>`**（`cpe56131`）：按鍵自動排序分組；**查詢前務必先寫 `if (mp.count(key) == 0)`**，絕不直接寫 `if (mp[key].empty())` 以免無端插入空值。
> cppref: Containers > map | https://en.cppreference.com/w/cpp/container/map

### `stack<char>` — 疊盤子容器（後進先出，`cpe56143`）
- `st.push(c)` 壓入、`st.top()` 看頂端、`st.pop()` 彈出、`st.empty()` 判空。
- **鐵則**：叫 `st.top()` / `st.pop()` 前一定要先寫 `if (st.empty())`！
> cppref: Containers > stack | https://en.cppreference.com/w/cpp/container/stack

### `queue<int>` 與 `queue<pair<int, int>>` — 排隊模擬與 BFS 最短路徑（`cpe56141`、`cpe56144`）
- `q.push(x)` 排隊尾、`q.front()` 看隊頭、`q.pop()` 離開隊頭。
- 二維網格求最少步數（`cpe56144` Crazy King）：用 `vector<vector<int>> dist(m, vector<int>(n, -1))` ＋ `queue<pair<int, int>>` 做 BFS，先走到的層數保證最短！
> cppref: Containers > queue | https://en.cppreference.com/w/cpp/container/queue

### `priority_queue<Med>` — 優先佇列最小堆積（`cpe56142`）
- 預設是大頂堆，想讓「時間小的先出」就要在 `struct` 寫 `bool operator<(const Med &o) const { return tm > o.tm; }`（**用 `>` 大於號，跟 `sort` 剛好相反**）。
> cppref: Containers > priority_queue | https://en.cppreference.com/w/cpp/container/priority_queue

---

## 四、運算符號、型別與格式化救命口訣

### `long long` vs `int` 與 `bitset<13>`
- 10 位以上整數或可能出現乘積平方的公式題（如 `cpe56042`、`cpe56081`、`cpe56101`～`cpe56104`、`cpe56111`）全面開 `long long`。
- `bitset<13>(a)`（`cpe56061`）：自動輸出補滿 13 格前導零的二進位。
> cppref: Utilities > bitset | https://en.cppreference.com/w/cpp/utility/bitset

### `__gcd(a, b)` 與 負數取餘修正
- 兩數最大公因數：`__gcd(a, b) == 1` 判斷互質（`cpe56052`），前面是**兩條底線**。
- **負二進位取餘修正（`cpe56063`）**：`r = n % (-2); n /= (-2); if (r < 0) { r += 2; n += 1; }`。
> cppref: Numerics > gcd | https://en.cppreference.com/w/cpp/numeric/gcd

### `abs(x)` / `min` / `max` / `fixed << setprecision(n)` / `setw(2) << setfill('0')`
- 圓環最短距離：`min(abs(a - b), 100 - abs(a - b))`（`cpe56041`）。
- 固定小數位：`cout << fixed << setprecision(3)`（`cpe56013`）或 `setprecision(6)`（`cpe56052`）；浮點除法前面寫 `6.0 * ...` 防截斷。
- 日期與時鐘補零：`setw(2) << setfill('0') << d`（`cpe56012`、`cpe56031`、`cpe56032`、`cpe56034`）。
> cppref: Input/output > Manipulators > setprecision | https://en.cppreference.com/w/cpp/io/manip/setprecision
