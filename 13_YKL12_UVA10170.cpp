#include <bits/stdc++.h>
using namespace std;

int main() {
    long long s, d;                   // d 最大到 10^15，一定要用超大盒子 long long！
    while (cin >> s >> d) {
        long long sum = 0;            // 累積過了幾天（每組都要歸零！）
        while (sum < d) {             // 還沒走到第 d 天，就讓下一團住進來
            sum += s;                 // 這團有 s 個人，剛好住 s 天
            s++;                      // 下一團會多 1 個人
        }
        cout << s - 1 << endl;        // 迴圈結束前多加了一次 s++，所以要減 1 印出！
    }
}
