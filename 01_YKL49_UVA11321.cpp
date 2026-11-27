#include <bits/stdc++.h>
using namespace std;

int m;  // 全域變數（寫在黑板上），讓 main 和裁判 cmp 都看得到

// 自訂裁判：回傳 true 代表「a 要排在 b 的前面」
bool cmp(int a, int b) {
    // 1. 先比除以 m 的餘數：小的排前面
    if (a % m != b % m) return a % m < b % m;

    // 餘數平手時，判斷各自是不是奇數（用 != 0 才不怕負數！）
    bool aOdd = (a % 2 != 0);
    bool bOdd = (b % 2 != 0);

    // 2. 一奇一偶：奇數排前面
    if (aOdd != bOdd) return aOdd;

    // 3. 都是奇數：大的排前面
    if (aOdd) return a > b;

    // 4. 都是偶數：小的排前面
    return a < b;
}

int main() {
    int n;
    while (cin >> n >> m) {
        cout << n << " " << m << endl;   // 先印出 N M（連最後的 0 0 也會一起印！）
        if (n == 0 && m == 0) break;     // 看到 0 0 就收工

        vector<int> a(n);                // 開 n 格置物櫃
        for (int i = 0; i < n; i++) cin >> a[i];

        sort(a.begin(), a.end(), cmp);   // 請 sort 照我們的裁判 cmp 排隊

        for (int i = 0; i < n; i++) cout << a[i] << endl;
    }
}
