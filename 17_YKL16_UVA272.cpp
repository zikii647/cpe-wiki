#include <bits/stdc++.h>
using namespace std;

int main() {
    char c;
    bool first = true;               // 避開瘋狂程設禁字 open！改叫 first
    while (cin.get(c)) {             // 一次讀 1 個字元（連空白、換行都不放過！）
        if (c == '"') {
            if (first) cout << "``"; // 左上角 Esc 下方那顆反引號 `
            else cout << "''";       // Enter 左邊那顆單引號 '
            first = !first;          // 按一下開關：true 變 false、false 變 true
        } else {
            cout << c;               // 其他字元（含空白與換行）原樣印出
        }
    }
}
