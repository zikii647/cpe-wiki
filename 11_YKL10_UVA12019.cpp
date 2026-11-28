#include <bits/stdc++.h>
using namespace std;

int main() {
    // 2011 年是平年（2月28天），第 0 格放 0 方便直接用 md[1]~md[12]
    int md[] = {0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    // 題目範例 1/6 是 Thursday (6%7=6)，往回推 6 格就知道餘數 0 是 Friday！
    string week[] = {"Friday", "Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"};

    int t, m, d;
    cin >> t;
    while (t--) {
        cin >> m >> d;
        int sum = d;                         // 先加上本月的天數 d
        for (int i = 1; i < m; i++)          // 再把前面 1 ~ (m-1) 月的天數加起來
            sum += md[i];
        cout << week[sum % 7] << endl;       // 對 7 取餘數直接查表！
    }
}
