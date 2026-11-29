#include <bits/stdc++.h>
using namespace std;

int main() {
    string s;                                        // 最多 1000 位數，long long 裝不下，必用 string！
    while (cin >> s) {
        if (s == "0") break;                         // 讀到字串 "0" 就下班結束
        int diff = 0;                                // 奇數位減偶數位的總和（每組歸零！）
        for (int i = 0; i < (int)s.size(); i++) {
            int d = s[i] - '0';                      // 把字元 '0'~'9' 轉回真正的數字 0~9
            if (i % 2 == 0) diff += d;               // 第 0, 2, 4... 格用加的
            else diff -= d;                          // 第 1, 3, 5... 格用減的
        }
        if (diff % 11 == 0) cout << s << " is a multiple of 11." << endl;
        else cout << s << " is not a multiple of 11." << endl;
    }
}
