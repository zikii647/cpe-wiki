#include <bits/stdc++.h>
using namespace std;

int main() {
    int n, c = 1;
    while (cin >> n) {
        vector<int> b(n);                             // 先開好 n 格置物櫃放數列
        bool ok = true;
        for (int i = 0; i < n; i++) {
            cin >> b[i];
            if (i == 0 && b[i] < 1) ok = false;       // 關卡 1：第一項必須 >= 1
            if (i > 0 && b[i] <= b[i - 1]) ok = false;// 關卡 2：必須嚴格越來越大
        }
        set<int> seen;                                // 魔法去重點名簿：記下出現過的所有總和
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {             // 注意 j 從 i 開始（包含自己加自己！）
                int sum = b[i] + b[j];
                if (seen.count(sum)) ok = false;      // 關卡 3：點名簿裡已經有這個和 ➔ 淘汰！
                seen.insert(sum);                     // 登記進點名簿
            }
        }
        if (ok) cout << "Case #" << c << ": It is a B2-Sequence." << endl << endl;
        else cout << "Case #" << c << ": It is not a B2-Sequence." << endl << endl;
        c++;
    }
}
