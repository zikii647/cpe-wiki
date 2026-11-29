#include <bits/stdc++.h>
using namespace std;

int main() {
    char c;
    bool open = true;                // 電燈開關：true 印左引號 ``，false 印右引號 ''
    while (cin.get(c)) {             // 一次讀 1 個字元（連空白、換行都會原封不動讀進來！）
        if (c == '"') {
            if (open) cout << "``";  // 鍵盤左上角 Esc 下方那顆反引號 `
            else cout << "''";       // Enter 左邊那顆單引號 '
            open = !open;            // 按一下開關，true 變 false、false 變 true
        } else {
            cout << c;               // 其他字元（含空白與換行）全部原樣印出
        }
    }
}
