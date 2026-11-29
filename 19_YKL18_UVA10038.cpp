#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    while (cin >> n) {
        vector<int> a(n), d;                            // a 存原數列，d 當購物車裝相鄰差值
        for (int i = 0; i < n; i++) cin >> a[i];
        for (int i = 1; i < n; i++)                     // 算每一對相鄰數字的差距
            d.push_back(abs(a[i] - a[i - 1]));
        sort(d.begin(), d.end());                       // 排隊由小排到大！
        bool ok = true;                                 // 預設過關，點名沒點到再改成 false
        for (int i = 0; i < n - 1; i++) {               // 點名檢查：第 0 格要=1、第 1 格要=2...
            if (d[i] != i + 1) ok = false;
        }
        if (ok) cout << "Jolly" << endl;
        else cout << "Not jolly" << endl;               // 注意！Not jolly 的 j 是小寫！
    }
}
