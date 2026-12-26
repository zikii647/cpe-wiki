---
title: C++ 白話語法字典（CPE 56 新手零門檻複習專區）
updated: 2026-12-26
tags: [C++, 語法字典, 白話教學, 新手必背]
---

# C++ 白話語法字典

> 專為「**不愛死背名詞、只想看懂這行在幹嘛**」設計！各分組與卡片皆依 **本站 56 題實際使用頻率由高到低** 排列，範例寫法 100% 對齊題解程式碼。

---

## 一、流程控制與輸入輸出格式（最高頻核心）

### `while (T--)` 與 `int cas = 1;` — 跑 `T` 組測資與自動編號（29 / 56 題）
- **生活譬喻**：桌上疊了 `T` 張考卷，每寫完一張抽掉一張（`T` 減 1），抽到 `0` 張就停；要印 `Case 1:` 就在迴圈外加 `int cas = 1;` 配 `cas++`。
- **什麼時候用**：全站超過一半的題目都用這組起手（如 `cpe56012`、`cpe56022`、`cpe56032`、`cpe56063`、`cpe56074`）。
> cppref: C++ language > Statements > while | https://en.cppreference.com/w/cpp/language/while

### `for (auto &x : v)` — 範圍迴圈（18 / 56 題｜全站第一主力）
- **生活譬喻**：從陣列或字串這盒鉛筆裡，**從頭到尾把每一支筆 `x` 依序拿出來**；加上 `&` 代表直接抓本尊，才能用 `cin >> x` 寫入或原地修改！
- **什麼時候用**：讀入 `vector`（`for (auto &v : a) cin >> v;`）、掃描 `string`（`cpe56024`、`cpe56143`）、巡覽 `map`/`set`（`cpe56131`、`cpe56132`）。
> cppref: C++ language > Statements > Range-based for | https://en.cppreference.com/w/cpp/language/range-for

### `while (cin >> n && n)` — 讀到結束訊號就停（19 / 56 題）
- **生活譬喻**：先試著刷下一筆資料，同時檢查「是不是 0（結束暗號）」，讀完檔尾或看到 `0` 都會立刻下班。
- **什麼時候用**：單數讀到 `0` 停（`cpe56051`、`cpe56082`、`cpe56094`、`cpe56141`）；兩數讀到 `0 0` 改寫 `while (cin >> a >> b && (a || b))`；負數結束寫 `a >= 0`（`cpe56041`）；字串哨兵寫 `s != "XXXXXX"`（`cpe56131`）。
> cppref: Input/output > basic_istream > operator>> | https://en.cppreference.com/w/cpp/io/basic_istream/operator_gtgt

### `continue;` 與 `break;` — 跳過本輪 vs 立刻下班
- **生活譬喻**：`continue;` 是刷到壞掉的商品「跳過這件、刷下一件」；`break;` 是聽到打烊廣播「直接關機跳出最近那層迴圈」。
- **什麼時候用**：`cpe56071` 踩地雷遇 `'*'` 直接印出並 `continue;`；`cpe56023` 找到最大重疊或 `cpe56134` 抓到違規時立刻 `break;`。
> cppref: C++ language > Statements > break | https://en.cppreference.com/w/cpp/language/break

### `if (pd++) cout << endl;` 與行尾防空白 — 組間空行與 PE 剋星（9 / 56 題）
- **組間空行**：第 1 組時 `pd` 是 `0`（不進 `if`，印完後變 `1`），第 2 組起 `pd` 非 0 就會先印空行（如 `cpe56072`、`cpe56084`、`cpe56113`）；有 `cas` 編號也可用 `if (cas > 1) cout << endl;`（`cpe56071`）。**切記避開瘋狂程設禁字 `open`！**
- **行尾無空白**：同一行多個數字隔空白時，只在非首項（`if (i) cout << " ";`）或非末項（`if (k) cout << " ";`）才印空白（如 `cpe56054`、`cpe56073`）。
- **逗號清單（`cpe56141`）**：先印 `"Discarded cards:"`，每張牌印 `" " << t`，還有下一張才補 `","`；`n = 1` 時不會多空白。
> cppref: Input/output > Manipulators > endl | https://en.cppreference.com/w/cpp/io/manip/endl

### `printf("%.3lf\n", ans)` 與 `printf("%02d:%02d\n", h, m)` — 補零與固定小數（6 / 56 題）
- **生活譬喻**：幫輸出套上「固定格子模板」：`%02d` 代表整數不滿 2 格自動左邊補 0、`%.3lf` 代表 `double` 固定印到小數點後 3 位。
- **什麼時候用**：全站 6 題格式化題統一使用——日期補零（`cpe56012`、`cpe56032`）、時鐘補零（`cpe56031`、`cpe56034`）、固定小數（`cpe56013` 3 位、`cpe56052` 6 位）。
- **重要提醒**：用 `%s` 印 C++ `string` 時，後面一定要加 **`.data()`**（如 `ms[m].data()`），且結尾記得寫 `\n`！
> cppref: Input/output > C-style I/O > printf | https://en.cppreference.com/w/cpp/io/c/fprintf

### `do { ... } while (...);` — 先執行一次再檢查（2 / 56 題）
- **生活譬喻**：先跑一輪再問要不要繼續，保證至少執行一次。
- **什麼時候用**：搭配 `next_permutation`（`cpe56113`、`cpe56114`）時必寫，才不會漏印第一組起始排列。
> cppref: C++ language > Statements > do-while | https://en.cppreference.com/w/cpp/language/do

### `bool LESS(...)` 與 `operator<` — 自訂排序與輔助函式（10 / 56 題）
- **什麼時候用**：需要自訂排序順序（如 `cpe56114` 大小寫混合字母序、`cpe56124` 絕對值排序）寫 `LESS` 函式；自訂 `struct` 放進 `sort` 或 `priority_queue`（`cpe56084`、`cpe56142`）寫 `operator<`；重複計算邏輯（如 `cpe56052` 的 `gcd`、`cpe56091` 的 `area`）拆成輔助函式放 `main()` 前面。
> cppref: Algorithms > Sorting > sort | https://en.cppreference.com/w/cpp/algorithm/sort

---

## 二、字串「智慧鉛筆盒」與整行解析（28 / 56 題）

### `s.size()` ＋ `(int)s.size()`（19 / 56 題）
- 取得 `string` 或 `vector` 長度；做減法（如 `s.size() - 1`）或跟 `int` 比較時先轉 `(int)`，避免無號整數下溢變成超大數字。
> cppref: Strings > basic_string > size | https://en.cppreference.com/w/cpp/string/basic_string/size

### `getline(cin, s)` 吃換行與指定分隔字元（7 / 56 題）
- **讀整行含空白**：`cin >>` 遇空白會停，`getline(cin, s)` 才會讀到換行為止（連空行都接得住）。
- **`cin >> T;` 後接 `getline`**：多寫一行 **`getline(cin, s);`** 吃掉 `T` 後面的換行（`cpe56123`、`cpe56143`）；若組前還有一條空行（`cpe56084`）就連寫兩次。
- **指定分隔字元**：`getline(cin, s, '-');` 讀到 `'-'` 就停下並吞掉 `'-'`（如 `cpe56012` 拆月份）。
> cppref: Strings > basic_string > getline | https://en.cppreference.com/w/cpp/string/basic_string/getline

### `istringstream sin(s);` — 整行字串「吐詞機」（7 / 56 題）
- **生活譬喻**：把整行 `s` 倒進一個迷你版 `cin`（命名為 `sin`），之後就能像 `cin >>` 一樣輕鬆切開數字、字元或未知個數的欄位！
- **什麼時候用**：`cpe56013`（搭 `isdigit(sin.peek())` 偷看下一格是不是數字）、`cpe56022`（`while (sin >> c >> n)`）、`cpe56054`、`cpe56084`、`cpe56091`、`cpe56123`、`cpe56133`。
> cppref: Input/output > basic_istringstream | https://en.cppreference.com/w/cpp/io/basic_istringstream

### `s.back()` 與 `s.pop_back()` — 砍尾端空白與當堆疊用（5 / 56 題）
- **砍行尾空白防 PE**：`while (!s.empty() && s.back() == ' ') s.pop_back();`（`cpe56054`、`cpe56074`）。
- **用 `string` 直接當 `stack`**：`p.push_back(c)` 壓入、`p.back()` 看頂端、`p.pop_back()` 彈出（`cpe56143` 括號配對，省記一種容器！）。
> cppref: Strings > basic_string > pop_back | https://en.cppreference.com/w/cpp/string/basic_string/pop_back

### `string(n, ch)` — 一行產生 `n` 個重複字元（4 / 56 題）
- **什麼時候用**：`cpe56022` 連續印 `n` 個字母、`cpe56073` 七段顯示器拉長 `n` 格、`cpe56074` 補齊空白、`cpe56061` 建立 13 個 `'0'`。
> cppref: Strings > basic_string > basic_string | https://en.cppreference.com/w/cpp/string/basic_string/basic_string

### `isdigit(c)` / `tolower(c)` / `isspace(c)` 與 `' '` vs `" "`（4 / 56 題）
- **單雙引號口訣**：`char` 配單引號 `' '`，`string` 配雙引號 `" "`；字元換算數字 `c - '0'` 一律用 `' '`。
- **字元分類**：`isdigit(sin.peek())`（`cpe56013`）、`tolower(c)` 忽略大小寫（`cpe56072`、`cpe56114`）、`isspace((unsigned char)s.back())`（`cpe56054`）。
> cppref: Strings > Null-terminated byte strings > <cctype> | https://en.cppreference.com/w/cpp/header/cctype

### `s.substr(pos, len)`、`s.find(c)` 與 `cin.get(c)`（1~2 題）
- **子字串重疊（`cpe56023`）**：`prev.substr(k - ov) == cur.substr(0, ov)`。
- **字元搜尋（`cpe56024`）**：`s.find(c) != string::npos` 查按鍵表。
- **逐字保留空白與換行（`cpe56011`）**：`while (cin.get(c))` 連空白、換行都不漏接。
> cppref: Strings > basic_string > substr | https://en.cppreference.com/w/cpp/string/basic_string/substr

---

## 三、STL 容器、排序與搜尋（依使用頻率排列）

### `vector<int> a(n);` 與 `push_back`（13 / 56 題）
- 已知大小開 `vector<int> a(n);` 並配 `for (auto &v : a) cin >> v;`；不知大小開空 `vector` 再用 `push_back(x)`。
- 2D 畫面／字模可直接開 `vector<string>`（`cpe56072`、`cpe56073`、`cpe56074`）。
> cppref: Containers > vector | https://en.cppreference.com/w/cpp/container/vector

### `map<K, V>` 與 `map<int, map<int, char>>` 2D 防出界網格（6 / 56 題）
- **計數與分組**：`m[c]++`（`cpe56132`）、`map<string, set<string>> m;` 自動把重組字去重並排序（`cpe56131`）。
- **2D 防出界神技**：開 `map<int, map<int, char>> m;` 存棋盤（`cpe56071`、`cpe56144`），讀取 `m[-1][0]` 不會陣列越界當機，自動回傳預設值 `'\0'`！
> cppref: Containers > map | https://en.cppreference.com/w/cpp/container/map

### `sort` ＋ `reverse` ＋ `next_permutation`（6 / 56 題）
- **由小到大**：`sort(a.begin(), a.end());`
- **由大到小**：`sort(a.begin(), a.end()); reverse(a.begin(), a.end());`（`cpe56122`、`cpe56123`，不用額外背 `greater<int>()`）。
- **不重複全排列**：先 `sort` 再配 `do { ... } while (next_permutation(...))`（`cpe56113`、`cpe56114`）。
> cppref: Algorithms > Sorting > sort | https://en.cppreference.com/w/cpp/algorithm/sort

### `set<int>` — 自動去重與快速查詢（4 / 56 題）
- `seen.insert(x)` 自動去重排序，`seen.count(x)` 查有沒有出現過（回傳 `1` 或 `0`）。
- 應用：`cpe56131`（分組字典序）、`cpe56132`（比對頻率是否重複）、`cpe56133`（集合子集交集）、`cpe56134`（檢查等差第三項）。
> cppref: Containers > set | https://en.cppreference.com/w/cpp/container/set

### `queue<T>` 與 `priority_queue<D>`（1~2 題）
- **`queue`（先進先出）**：`Q.push(x)` 進隊尾、`Q.front()` 看隊頭、`Q.pop()` 離隊（`cpe56141` 發牌模擬、`cpe56144` BFS 最短路）。
- **`priority_queue`（最小堆積，`cpe56142`）**：預設大頂堆，想要「時間小的先出」就要在 `operator<` 寫 `return a.t > b.t;`（**符號跟 `sort` 相反**）。
> cppref: Containers > queue | https://en.cppreference.com/w/cpp/container/queue

---

## 四、型別、數論與陣列初始化救命口訣

### `typedef long long ll;`（11 / 56 題）
- `int` 上限約 $2.1 \times 10^9$（9 位數）；遇到 10 位數進位（`cpe56042`）、迴文加法（`cpe56081`）、螺旋平方公式（`cpe56101`～`cpe56104`）、組合數（`cpe56111`）或質因數連乘（`cpe56054`），直接開 `ll` 防溢位。
> cppref: C++ language > Basic concepts > Fundamental types | https://en.cppreference.com/w/cpp/language/types

### 拆位數 `% 10` `/= 10` 與負二進位取餘修正（8 / 56 題）
- **十進位拆位**：`int d = n % 10; n /= 10;`（`cpe56034`、`cpe56042`、`cpe56081`、`cpe56083`、`cpe56093`）。
- **負二進位 `Base -2`（`cpe56063`）**：`ll r = n % (-2); n /= (-2); if (r < 0) { r += 2; n += 1; }`。
- **十六進位讀入（`cpe56061`）**：`cin >> hex >> a;` 直接把十六進位字串讀成整數。
> cppref: Input/output > Manipulators > hex | https://en.cppreference.com/w/cpp/io/manip/hex

### `for (auto &v : S) v = -1;` — 陣列非 0 初始化地雷（`cpe56094`）
- 全歸 0 才可寫 `int a[100] = {};`；若要全部設為 `-1`，寫 `int S[1005] = {-1};` **只會設第 0 格，其餘全變 0**！改用 `for (auto &v : S) v = -1;` 或 `vector<int> S(1005, -1);` 才安全。
> cppref: Containers > vector > vector::vector | https://en.cppreference.com/w/cpp/container/vector/vector

### `abs` / `min` / `max` / 2 行遞迴 `gcd`（1~3 題）
- **絕對值與最值**：`abs(a)`（`cpe56014`、`cpe56063`、`cpe56124`）、`min`/`max`（`cpe56041`、`cpe56074`、`cpe56092`）。
- **最大公因數（`cpe56052`）**：`int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }`，標準 C++ 通用不怕編譯器差異。
> cppref: Algorithms > min / max | https://en.cppreference.com/w/cpp/algorithm/min
