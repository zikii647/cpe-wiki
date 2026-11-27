#include <bits/stdc++.h>
using namespace std;

int main() {
    int t, a, b;
    cin >> t;
    for (int c = 1; c <= t; c++) {
        cin >> a >> b;
        int sum = 0;                          // 存錢筒：每組測資都要重新歸零！
        for (int i = a; i <= b; i++)
            if (i % 2 != 0) sum += i;         // 延用第 1 題口訣：!= 0 就是奇數
        cout << "Case " << c << ": " << sum << endl;
    }
}
