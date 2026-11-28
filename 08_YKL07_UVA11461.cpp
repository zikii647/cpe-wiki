#include <bits/stdc++.h>
using namespace std;

int main() {
    int a, b;
    while (cin >> a >> b) {
        if (a == 0 && b == 0) break;      // 看到 0 0 就下班結束
        int cnt = 0;                      // 計數器：每組都要歸零！
        for (int i = 1; i * i <= b; i++)  // 從 1*1, 2*2, 3*3... 一個一個試到超過 b
            if (i * i >= a) cnt++;        // 只要落在 [a, b] 裡面就 +1
        cout << cnt << endl;
    }
}
