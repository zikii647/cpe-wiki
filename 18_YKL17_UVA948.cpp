#include <bits/stdc++.h>
using namespace std;

int main() {
    // 先把費氏鈔票面額表建出來：1, 2, 3, 5, 8, 13...（40 張就超過 1 億了）
    int f[40] = {1, 2};
    for (int i = 2; i < 40; i++) f[i] = f[i - 1] + f[i - 2];

    int t, n;
    cin >> t;
    while (t--) {
        cin >> n;
        cout << n << " = ";           // 先印原本的 n（等下扣完會變 0！）
        bool started = false;         // 還沒印出第一個 1 之前，前面的 0 都不要印
        for (int i = 39; i >= 0; i--) { // 從最大張鈔票往回試到 1 元
            if (n >= f[i]) {          // 夠錢拿這張鈔票 ➔ 印 1 並扣錢
                cout << 1;
                n -= f[i];
                started = true;
            } else if (started) {     // 已經開始印了但拿不動 ➔ 補 0
                cout << 0;
            }
        }
        cout << " (fib)" << endl;
    }
}
