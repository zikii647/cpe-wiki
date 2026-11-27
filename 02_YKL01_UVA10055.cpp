#include <bits/stdc++.h>
using namespace std;

int main() {
    long long a, b;                  // 題目數字最大到 2^32，超過 int 上限，必須用 long long
    while (cin >> a >> b) {          // 沒說有幾組 ➔ 讀到沒資料為止（EOF）
        cout << abs(a - b) << endl;  // 直接取相減的絕對值輸出
    }
}
