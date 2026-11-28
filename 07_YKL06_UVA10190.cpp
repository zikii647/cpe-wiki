#include <bits/stdc++.h>
using namespace std;

int main() {
    long long n, m;
    while (cin >> n >> m) {
        if (n < 2 || m < 2) {             // 特例防護：m=0 會當機、m=1 會無窮迴圈、n<2 必無解
            cout << "Boring!" << endl;
            continue;
        }
        vector<long long> v;              // 存一路除下來的數字
        while (n > 1 && n % m == 0) {     // 只要還大於 1 且整除，就記下來再除
            v.push_back(n);
            n /= m;
        }
        if (n != 1) {                     // 半路除不盡 ➔ 失敗
            cout << "Boring!" << endl;
        } else {                          // 完美除到 1 ➔ 補上 1 並印出
            v.push_back(1);
            for (int i = 0; i < (int)v.size(); i++) {
                if (i) cout << " ";       // 第 2 個數字起前面才加空白（防行尾多空白）
                cout << v[i];
            }
            cout << endl;
        }
    }
}
