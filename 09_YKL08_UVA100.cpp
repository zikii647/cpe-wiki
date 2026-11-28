#include <bits/stdc++.h>
using namespace std;

int main() {
    int i, j;
    while (cin >> i >> j) {
        int ans = 0;                                   // 記錄這段區間裡「最長的長度」
        for (int x = min(i, j); x <= max(i, j); x++) { // 不動原來的 i、j，用 min~max 走一輪
            long long n = x;                           // 3n+1 中途可能衝破 int，改用 long long
            int len = 1;                               // 起點本身算第 1 個數字！
            while (n != 1) {
                if (n % 2 != 0) n = 3 * n + 1;         // 奇數 ➔ 3n + 1
                else n /= 2;                           // 偶數 ➔ 除以 2
                len++;
            }
            ans = max(ans, len);                       // 更新最高紀錄
        }
        cout << i << " " << j << " " << ans << endl;   // 照原本輸入的 i j 順序印出！
    }
}
