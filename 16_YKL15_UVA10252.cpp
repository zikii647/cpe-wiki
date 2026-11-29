#include <bits/stdc++.h>
using namespace std;

int main() {
    string a, b;
    while (getline(cin, a) && getline(cin, b)) {         // 必用 getline！題目藏有空行
        int ca[26] = {}, cb[26] = {};                    // 兩張 26 格記帳卡（自動全部歸零）
        for (char c : a)                                 // 把字串 a 裡的每個字元 c 一個一個拿出來
            if (c >= 'a' && c <= 'z') ca[c - 'a']++;     // 'a' 放第 0 格、'b' 放第 1 格...
        for (char c : b)
            if (c >= 'a' && c <= 'z') cb[c - 'a']++;
        for (int i = 0; i < 26; i++) {                   // 從 'a' 掃到 'z'，天然排好字典序！
            for (int k = 0; k < min(ca[i], cb[i]); k++)  // 兩邊都有才算共同字母 ➔ 取比較少的那邊
                cout << char('a' + i);
        }
        cout << endl;
    }
}
