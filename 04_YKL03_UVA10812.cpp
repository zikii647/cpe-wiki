#include <bits/stdc++.h>
using namespace std;

int main() {
    int t, s, d;
    cin >> t;
    while (t--) {                                  // 跑 t 次的偷懶寫法（不用印 Case 時超好用）
        cin >> s >> d;                             // s = 兩隊分數和，d = 兩隊分數差
        if (s < d || (s + d) % 2 != 0) {           // 差比和大 或 和差加起來是奇數 ➔ 無解
            cout << "impossible" << endl;
        } else {
            cout << (s + d) / 2 << " " << (s - d) / 2 << endl;  // 大的先印
        }
    }
}
