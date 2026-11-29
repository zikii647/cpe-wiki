#include <bits/stdc++.h>
using namespace std;

int main() {
    // 直接照著你眼前的鍵盤，從左上角 ` 一路打到右下角 /（注意反斜線要打兩個 \\！）
    string key = "`1234567890-=qwertyuiop[]\\asdfghjkl;'zxcvbnm,./";
    string s;
    while (getline(cin, s)) {                         // 句子裡有空白，必須用 getline 讀整行！
        for (int i = 0; i < (int)s.size(); i++) {
            char c = tolower(s[i]);                   // 先統一轉小寫，才查得到鍵盤表
            int pos = key.find(c);                    // 找這個字在鍵盤表第幾格（找不到會變 -1）
            if (pos != -1 && pos >= 2) cout << key[pos - 2];  // 找得到就往左移 2 格！
            else cout << s[i];                        // 找不到（像空白鍵）就原封不動印出
        }
        cout << endl;
    }
}
