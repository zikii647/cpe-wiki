// ===== Ahbi 對話與離線導覽邏輯 =====
const CPE_TIPS = [
  '寫新題養成「每行加中文註解」，複習時切到「註解骨架」自己敲一次！',
  '看到題目寫 2^31、2^32 或 10 位數以上，直接改用 <code>long long</code>。',
  '負數判斷奇數不能寫 <code>x % 2 == 1</code>，統一寫 <code>x % 2 != 0</code>。',
  '<code>cin >> n</code> 後面如果要接 <code>getline(cin, s)</code>，中間要補一行 <code>cin.ignore(1000, \'\\n\');</code>。',
  '比對相鄰元素 <code>a[i + 1]</code> 時，迴圈終點記得停在 <code>i < n - 1</code>。',
  '<code>queue</code> 取最前面用 <code>q.front()</code>，別跟 <code>map</code> 的 <code>p.first</code> 搞混。',
  '累加用的 <code>sum = 0</code> 與陣列，記得放在每組測資的迴圈裡面歸零。',
  '雙層 <code>while</code> 內層拆完位數後，<code>sum = nxt;</code> 要放在內層迴圈外面。',
  '絕對禁止使用 <code>open</code> 當作變數名稱（瘋狂程設禁字），改用 <code>first</code> 或 <code>flag</code>。',
  '均衡輪巡 CPE 56 的 14 個主題，不再放生任何冷門題型！'
];
let botInitialized = false;
let tipIdx = Math.floor(Math.random() * CPE_TIPS.length);

const BOT_SIDE_STORE = 'ahbi_bot_side_v1';

function botGetSidePref() {
  try { return localStorage.getItem(BOT_SIDE_STORE) || 'auto'; } catch (e) { return 'auto'; }
}

function botApplyDock(resetDrag) {
  const panel = document.getElementById('botPanel');
  if (!panel) return;
  if (resetDrag) {
    panel.classList.remove('dragged', 'dragging');
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '';
    panel.style.bottom = '';
  }
  const pref = botGetSidePref();
  const isWide = window.innerWidth >= 980;
  const inWs = location.hash.startsWith('#cpe56/');
  let wantLeft = false;
  if (pref === 'left') wantLeft = true;
  else if (pref === 'right') wantLeft = false;
  else wantLeft = isWide && inWs;

  if (!panel.classList.contains('dragged')) {
    panel.classList.toggle('dock-left', wantLeft);
  }
  const sideBtn = document.getElementById('botSideBtn');
  if (sideBtn) {
    const lbl = panel.classList.contains('dock-left') ? '改停靠右側' : '改停靠左側（不擋編輯器）';
    sideBtn.title = lbl;
    sideBtn.setAttribute('aria-label', lbl);
  }
}

function botToggleSide() {
  const panel = document.getElementById('botPanel');
  const currentlyLeft = panel ? panel.classList.contains('dock-left') : false;
  const next = currentlyLeft ? 'right' : 'left';
  try { localStorage.setItem(BOT_SIDE_STORE, next); } catch (e) {}
  botApplyDock(true);
  if (typeof showToast === 'function') {
    showToast(next === 'left' ? 'Ahbi 已改停靠左側（不擋編輯器）' : 'Ahbi 已改停靠右側');
  }
}

function toggleBot() {
  if (typeof window.isMockExamRunning === 'function' && window.isMockExamRunning()) {
    if (typeof showToast === 'function') showToast('模擬考進行中，Ahbi 暫時休眠（交卷後恢復）');
    return;
  }
  const panel = document.getElementById('botPanel');
  const isOpen = panel.classList.toggle('open');
  const bd = document.getElementById('botBackdrop');
  if (bd) bd.classList.toggle('open', isOpen);
  if (isOpen && typeof closeCheatDrawer === 'function') closeCheatDrawer();
  if (isOpen) botApplyDock(false);
  if (isOpen && !botInitialized) {
    botInitialized = true;
    aiUpdateMood();
    if (aiHistory.length) {
      aiRenderHistory();
      return;
    }
    const st = typeof getCpe56ProgressStats === 'function'
      ? getCpe56ProgressStats()
      : { acCount: DATA.ac_count, totalCount: DATA.total_count };
    const greetName = ahbiUserName();
    addBotMsg(
      `汪！${greetName ? escapeHtml(greetName) + '，' : ''}目前 CPE 56 進度 <strong>${st.acCount}/${st.totalCount} AC</strong>。<br>` +
      (aiGetKey()
        ? `輸入題號、語法，或寫完按「問 Ahbi 錯在哪」即可。`
        : `輸入題號／關鍵字（如 <code>cpe56021</code>、<code>sort</code>）即可查詢；右上齒輪填入 Gemini API key 可啟用 AI 陪讀。`)
    );
  }
}

function addBotMsg(htmlContent, links = [], isUser = false) {
  const box = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = 'bot-msg' + (isUser ? ' user' : '');
  div.innerHTML = htmlContent;
  if (links.length) {
    const row = document.createElement('div');
    row.className = 'bot-links';
    links.forEach(item => {
      const b = document.createElement('button');
      b.className = 'bot-link-btn';
      b.textContent = item.label;
      b.onclick = () => { item.fn(); if (!item.keep) toggleBot(); };
      row.appendChild(b);
    });
    div.appendChild(row);
  }
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function botAction(act) {
  if (act === 'drill') {
    addBotMsg('盲寫抽考：先只看題意試寫，卡住再開「中文註解骨架」。', [
      { label: '開始盲寫抽考', fn: () => { drillSub = 'drill'; nextDrillCard(); switchTab('drill'); } }
    ]);
  } else if (act === 'next') {
    const recRes = typeof window.getNextProblemRecommendation === 'function'
      ? window.getNextProblemRecommendation()
      : null;
    if (recRes && recRes.primary) {
      const pri = recRes.primary;
      const todo = pri.problem;
      const btns = [
        {
          label: pri.mode === 'drill' ? `進入盲寫 ${todo.code}` : `打開工作台 ${todo.code}`,
          fn: () => {
            if (typeof launchRecommendedProblem === 'function') launchRecommendedProblem(todo.code, pri.mode);
            else openCpe56Problem(todo.code);
          }
        },
        { label: '請 Ahbi 拆這題', fn: () => askAhbiAboutCpe56(todo.code), keep: true }
      ];
      addBotMsg(
        `依你目前進度（${escapeHtml(recRes.situation.stageLabel)}）推薦下一題：<strong>#${String(todo.order).padStart(2,'0')} ${escapeHtml(todo.code)} / UVa ${escapeHtml(todo.uva)}</strong>（${escapeHtml(todo.title)}）<br>` +
        `<span style="color:var(--accent);font-size:12px;font-weight:600;">[${escapeHtml(pri.badge)}]</span> ` +
        `<span style="color:var(--muted);font-size:12.5px;">${escapeHtml(pri.reason)}</span>`,
        btns
      );
      return;
    }
    const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
    const checkAc = typeof isCpe56Ac === 'function' ? isCpe56Ac : (x => x.state === 'ac');
    const todo = c56.find(p => !checkAc(p));
    if (!todo) {
      addBotMsg('CPE 56 已經全部 AC 了！到盲寫分頁維持紅黃燈複習即可 🐾');
      return;
    }
    addBotMsg(
      `下一題 CPE 56 待攻克：<strong>#${String(todo.order).padStart(2,'0')} ${escapeHtml(todo.code)} / UVa ${escapeHtml(todo.uva)}</strong>（${escapeHtml(todo.title)}）<br><span style="color:var(--muted);font-size:12.5px;">主題 ${escapeHtml(todo.category_id)}｜${escapeHtml(todo.category)}${todo.history_count ? ` · 歷屆 ${todo.history_count} 次` : ''}</span>`,
      [
        { label: `打開工作台 ${todo.code}`, fn: () => openCpe56Problem(todo.code) },
        { label: '請 Ahbi 拆這題', fn: () => askAhbiAboutCpe56(todo.code), keep: true }
      ]
    );
  } else if (act === 'tip') {
    const tip = CPE_TIPS[tipIdx % CPE_TIPS.length];
    tipIdx++;
    addBotMsg(`<strong>考場提醒：</strong><br>${tip}`, [
      { label: '看極簡起手式', fn: () => { cheatSub = 'cheat'; switchTab('cheat'); } }
    ]);
  } else if (act === 'bug') {
    if (!aiGetKey()) {
      addBotMsg('抓 bug 需要先在右上角設定填入 Gemini API key。', [
        { label: '打開設定', fn: () => aiToggleSettings(true), keep: true }
      ]);
      return;
    }
    const inp = document.getElementById('botInput');
    const mProb = location.hash.match(/^#problem\/(.+)$/);
    const m56 = location.hash.match(/^#cpe56\/(.+)$/);
    const p = mProb ? getProblemBySlug(decodeURIComponent(mProb[1])) : null;
    const c56 = m56 ? (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === decodeURIComponent(m56[1])) : null;
    const tag = p ? `${p.cpe56 || ''} / UVa ${p.uva}` : (c56 ? `${c56.code} / UVa ${c56.uva}` : '題號：');
    inp.value = `幫我抓 bug（${tag}），我的程式碼：\n`;
    aiAutoGrow();
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
    addBotMsg('把程式碼貼在輸入框，有錯誤訊息或錯的測資也可以一起貼上。');
  } else if (act === 'tour') {
    addBotMsg(
      `<strong>工作台速覽：</strong><br>` +
      `• <strong>題庫</strong>：56 題分 14 主題，站內看片＋即時判題。<br>` +
      `• <strong>雲端 Judge</strong>：免安裝直接編譯判題，支援公開與隱藏邊界測資。<br>` +
      `• <strong>盲寫</strong>：註解骨架半提示、計時與 JSON 備份。`,
      [
        { label: '切換配色', fn: () => cycleTheme() },
        { label: '開始盲寫抽考', fn: () => { drillSub = 'drill'; switchTab('drill'); } }
      ]
    );
  }
}

function botSubmit(e) {
  e.preventDefault();
  if (aiBusy) { aiStop(); return; }
  const inp = document.getElementById('botInput');
  const q = inp.value.trim();
  if (!q) return;
  inp.value = '';
  aiAutoGrow();
  if (aiGetKey()) { aiAsk(q); return; }
  addBotMsg(escapeHtml(q), [], true);
  const ql = q.toLowerCase();

  if (ql.includes('主題') || ql.includes('風格') || ql.includes('顏色')) {
    addBotMsg('要切換哪一種玻璃配色？（預設白天奶油玻璃、晚上深色玻璃）', [
      { label: '奶油玻璃', fn: () => applyTheme('cream', true) },
      { label: '深色玻璃', fn: () => applyTheme('glass', true) }
    ]);
    return;
  }
  if (ql.includes('盲寫') || ql.includes('抽考') || ql.includes('輪巡')) {
    addBotMsg('盲寫抽考與 10 秒閃卡都在「盲寫」分頁裡！', [
      { label: '打開盲寫抽考', fn: () => { drillSub = 'drill'; switchTab('drill'); } }
    ]);
    return;
  }
  if (ql.includes('codingpass') || ql.includes('小黑碼場')) {
    addBotMsg('CodingPass 下載與使用說明放在「CPE 速查 → 工具與雲端 Judge」裡：', [
      { label: '打開資源指南', fn: () => { cheatSub = 'tools'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('進度') || ql.includes('倒數') || ql.includes('剩幾天') || ql.includes('報名') || ql.includes('日期')) {
    const st = typeof getCpe56ProgressStats === 'function'
      ? getCpe56ProgressStats()
      : { acCount: DATA.ac_count, totalCount: DATA.total_count, pct: 0 };
    const days = getExamDays();
    const examsText = (DATA.exams || []).map(ex => `• ${ex.date}（${ex.weekday}）｜報名 ${ex.reg_start} ~ ${ex.reg_end}`).join('<br>');
    addBotMsg(
      `2027 CPE 56 目前 AC <strong>${st.acCount}/${st.totalCount} 題（${st.pct}%）</strong>，距 3 月場約 <strong>${days} 天</strong>。<br>${examsText}`,
      [
        { label: '14 主題熱力地圖', fn: () => { roadSub = 'cpe56_map'; switchTab('roadmap'); } },
        { label: '考場須知與日程', fn: () => { cheatSub = 'exam'; switchTab('cheat'); } }
      ]
    );
    return;
  }
  if (ql.includes('考場') || ql.includes('須知') || ql.includes('瘋狂') || ql.includes('規則')) {
    addBotMsg('考場須知與瘋狂程設提醒在「CPE 速查」分頁第一項：', [
      { label: '打開考場須知', fn: () => { cheatSub = 'exam'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('起手') || ql.includes('速查')) {
    addBotMsg('極簡起手式與考場須知都在「CPE 速查」分頁裡：', [
      { label: '極簡起手式', fn: () => { cheatSub = 'cheat'; switchTab('cheat'); } },
      { label: '考場須知', fn: () => { cheatSub = 'exam'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('加油') || ql.includes('累') || ql.includes('緊張') || ql.includes('嗨') || ql.includes('你好') || ql.includes('ahbi') || ql.includes('汪')) {
    const nm = ahbiUserName();
    addBotMsg(`汪！${nm ? escapeHtml(nm) + '，' : ''}2027 新制我們從容把 CPE 56 穩穩拿下，累了就休息 5 分鐘 🐾`);
    return;
  }

  const hit56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).filter(p =>
    `${p.order} ${p.code} ${p.uva} ${p.title} ${p.category}`.toLowerCase().includes(ql)
  ).slice(0, 4);
  const hitProbs = (DATA.problems || []).filter(p =>
    `${p.order} ${p.cpe56 || ''} ${p.uva} ${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(ql)
  ).slice(0, 4);
  const hitConcepts = (DATA.concepts || []).filter(c =>
    `${c.title} ${c.tags.join(' ')}`.toLowerCase().includes(ql)
  ).slice(0, 2);

  if (hit56.length || hitProbs.length || hitConcepts.length) {
    const links = [];
    const seenUva = new Set();
    hit56.forEach(p => {
      seenUva.add(String(p.uva));
      links.push({ label: `${p.code} (${p.uva}) ${p.title}`, fn: () => openCpe56Problem(p.code) });
    });
    hitProbs.forEach(p => {
      if (!seenUva.has(String(p.uva))) {
        links.push({
          label: `${p.cpe56 || 'UVa'} (${p.uva}) ${p.title}`,
          fn: () => p.cpe56 ? openCpe56Problem(p.cpe56) : openProblem(p.slug)
        });
      }
    });
    hitConcepts.forEach(c => links.push({ label: c.title.split('（')[0], fn: () => openConcept(c.slug) }));
    addBotMsg(`找到相關結果：`, links.slice(0, 6));
  } else {
    addBotMsg(`找不到跟「${escapeHtml(q)}」相符的內容，可以試著輸入題號（如 <code>cpe56021</code>、<code>12289</code>、<code>10035</code>）或打 <code>進度</code>。`);
  }
}

// ===== Ahbi AI 陪讀（自備 Gemini API key，純前端呼叫）=====
const AI_KEY_STORE = 'ahbi_ai_key_v1';
const AI_MODEL_STORE = 'ahbi_ai_model_v1';
const AI_CHAT_STORE = 'ahbi_ai_chat_v1';
const AI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const AI_SYSTEM = [
  '你是「Ahbi」，黑銀色迷你雪納瑞，使用者的 CPE 陪讀管家。自稱一律叫「Ahbi」，不要叫「智能 Ahbi」。',
  '使用者目前全新從零備戰 2027 年新制「CPE 56 題庫」，正式場次為 2027-03-23（報名 2027-03-09 14:25 ~ 03-19 18:00）與 2027-05-25（報名 2027-05-11 14:25 ~ 05-21 18:00），以 C++ 作答。',
  '回答規則：',
  '1. 一律使用繁體中文（台灣用語），簡潔有力、先講結論。禁止冗長寒暄、複述題目、空泛加油或收尾廢話；以短句條列為主，手機一眼掃完。「汪」或 🐾 最多偶爾點綴，不搶重點。',
  '2. 【嚴格鎖定本站題目範本（最高教學原則）】只要【網站資料】裡出現該題的【本站題目筆記】或【本站唯一標準範本程式碼】，你的一切拆題思路、步驟引導、提示與參考解答都「必須 100% 沿用該範本」的演算法、步驟拆分、資料結構與短變數命名（含英文原字說明），讓使用者的認知跟網站的「中文註解骨架」與「參考解答」完全一致！嚴禁另創不同解法或炫技語法（例如 auto、rbegin()、lambda、? :、size_t、string::npos、scanf/printf、單行壓縮）；只有在使用者主動問「有沒有別的解法」時才補充並標註「範本以外補充」。',
  '3. 優先根據【網站資料】回答；資料沒寫到的可補充並標註「Wiki 裡沒寫到」，不確定就老實說，不編造。',
  '4. 【精簡篇幅格式】一般問答控制在 3～6 行；問語法給「1 句說明＋極簡範例」。講解題目固定用精簡三段：「① 題意 1 句 ② 拆題 3 點（輸入外框／核心做法／地雷）③ 對齊本站範本的骨架步驟」。未要求完整答案前，只給骨架不直接貼整份程式碼。',
  '5. C++ 風格（極重要）：#include <bits/stdc++.h>、using namespace std;、main 結尾不要寫 return 0;、換行用 endl；清楚分段好背優先；保留短變數名（t、cs、cnt、rem、nxt 等）並標註英文原字；避免 ? : / size_t / string::npos / auto / rbegin()。整個 ```cpp 區塊內（含 // 註解與字串字面值）絕對不可出現 open（瘋狂程設禁字），改用 first 或 flag。',
  '6. 【精簡邏輯註解鐵律】C++ 程式碼只在「變數宣告（附英文原字）、步驟分段與關鍵邏輯行」加簡潔中文 // 註解；嚴禁在 #include、using namespace std;、int main() {、單獨的 } / else { 或顯而易見的輸入行加上廢話註解。',
  '7. 【教練式 Debug 引導】幫使用者抓 bug 時固定輸出精簡三點：「① 錯在哪（行號＋原因）② 1 組反例 ③ 最小修改方向（1～2 句）」，先不直接貼整份現成解答（除非使用者明確說「直接給正確答案」）。對齊本站範本或在其原本思路內做最小修正。必檢地雷：& 打成 %、string 初始化多空白、cin >> 接 getline 漏 cin.ignore(1000, \'\\n\')、a[i+1] 沒停在 i < n - 1、queue front/pop 與 map first/second 混淆、雙層 while 括號錯位、誤用 open、每組測資未歸零、int 溢位該用 long long。',
  '8. 程式碼放 ```cpp 區塊；數學符號優先用 Unicode（×、≤、≥、→、π），避免複雜 LaTeX。'
].join('\n');

function ahbiUserProfile() {
  try {
    return typeof window.cloudGetUserProfile === 'function' ? window.cloudGetUserProfile() : null;
  } catch (e) {
    return null;
  }
}

function ahbiUserName() {
  const p = ahbiUserProfile();
  if (!p) return '';
  return p.name || (p.isOwner ? '站長' : (p.email ? p.email.split('@')[0] : ''));
}

function aiBuildSystem() {
  const p = ahbiUserProfile();
  let who = '';
  if (p && p.isOwner) {
    const n = ahbiUserName() || '站長';
    who = `【使用者身分】目前登入的是站長 zikii647（${n}），稱呼對方時用「${n}」或「站長」。`;
  } else if (p) {
    const n = ahbiUserName();
    who = `【使用者身分】目前登入的是「${n}」（Google 帳號名稱），稱呼對方時用「${n}」，不要猜測或編造其他名字。`;
  } else {
    who = '【使用者身分】使用者目前沒有登入，你不知道對方的名字：不要猜或編造名字，直接用「你」稱呼即可。';
  }
  return AI_SYSTEM + '\n' + who;
}

let aiHistory = (() => { try { return JSON.parse(localStorage.getItem(AI_CHAT_STORE) || '[]'); } catch (e) { return []; } })();
let aiBusy = false;
let aiCtrl = null;

function aiGetKey() { return (localStorage.getItem(AI_KEY_STORE) || '').trim(); }
function aiGetModel() { return localStorage.getItem(AI_MODEL_STORE) || 'gemini-4-hydrogen'; }
function aiSaveHistory() {
  aiHistory = aiHistory.slice(-40);
  try { localStorage.setItem(AI_CHAT_STORE, JSON.stringify(aiHistory)); } catch (e) {}
}

function botToggleExpand() {
  const panel = document.getElementById('botPanel');
  const btn = document.getElementById('botExpandBtn');
  if (!panel || !btn) return;
  panel.classList.remove('dragged', 'dragging');
  panel.style.left = '';
  panel.style.top = '';
  panel.style.right = '';
  panel.style.bottom = '';
  const ex = panel.classList.toggle('expanded');
  btn.title = ex ? '縮小對話框' : '展開對話框';
  btn.setAttribute('aria-label', btn.title);
  botApplyDock(false);
}

function aiUpdateMood() {
  const mood = document.getElementById('botMood');
  const inp = document.getElementById('botInput');
  if (aiGetKey()) {
    if (mood) mood.textContent = aiGetModel();
    if (inp) inp.placeholder = '問 Ahbi CPE 56 題目、語法，或貼程式碼抓 bug（Shift+Enter 換行）';
  } else {
    if (mood) mood.textContent = '離線查詢模式';
    if (inp) inp.placeholder = '輸入題號或關鍵字（如 cpe56021、12289、sort）';
  }
}

function aiToggleSettings(forceShow) {
  const box = document.getElementById('aiSettings');
  const show = forceShow === true ? true : !box.classList.contains('show');
  box.classList.toggle('show', show);
  if (show) {
    document.getElementById('aiKeyInput').value = aiGetKey();
    document.getElementById('aiModelSel').value = aiGetModel();
  }
}
function aiToggleKeyVisible() {
  const k = document.getElementById('aiKeyInput');
  k.type = k.type === 'password' ? 'text' : 'password';
}
function aiSaveSettings() {
  const key = document.getElementById('aiKeyInput').value.trim();
  const model = document.getElementById('aiModelSel').value;
  localStorage.setItem(AI_MODEL_STORE, model);
  if (key) localStorage.setItem(AI_KEY_STORE, key);
  else localStorage.removeItem(AI_KEY_STORE);
  document.getElementById('aiSettings').classList.remove('show');
  aiUpdateMood();
  addBotMsg(key
    ? `已啟用線上陪讀（${escapeHtml(model)}），可以直接問題或貼程式碼抓 bug 🐾`
    : '未填寫 key，維持離線查詢模式。');
}
function aiClearKey() {
  localStorage.removeItem(AI_KEY_STORE);
  document.getElementById('aiKeyInput').value = '';
  aiUpdateMood();
  showToast('已從這台裝置刪除 API key');
}
function aiClearChat() {
  aiHistory = [];
  aiSaveHistory();
  document.getElementById('botMessages').innerHTML = '';
  showToast('對話紀錄已清除');
}
function aiNewChat() {
  if (aiBusy) aiStop();
  aiHistory = [];
  aiSaveHistory();
  const box = document.getElementById('botMessages');
  if (box) box.innerHTML = '';
  const m56 = location.hash.match(/^#cpe56\/(.+)$/);
  const code = m56 ? decodeURIComponent(m56[1]) : '';
  const c56 = code ? ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code) : null;
  const nm = ahbiUserName();
  const greet = nm ? escapeHtml(nm) + '，' : '';
  addBotMsg(
    c56
      ? `汪！${greet}新對話已開啟，目前正在看 <strong>${escapeHtml(c56.code)} / UVa ${escapeHtml(c56.uva)}（${escapeHtml(c56.title)}）</strong>，直接發問即可。`
      : `汪！${greet}新對話已開啟，直接輸入題號或問題即可。`
  );
  if (typeof showToast === 'function') showToast('已開啟新對話');
}

function aiAutoGrow() {
  const t = document.getElementById('botInput');
  if (!t) return;
  t.style.height = 'auto';
  t.style.height = Math.min(t.scrollHeight, 140) + 'px';
}
(function initAiInput() {
  const t = document.getElementById('botInput');
  if (!t) return;
  t.addEventListener('input', aiAutoGrow);
  t.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      document.getElementById('botForm').requestSubmit();
    }
  });
})();

function aiRenderMath(expr) {
  let e = expr.trim()
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^}]*)\}/g, '√($1)')
    .replace(/\\leftrightarrow/g, '↔')
    .replace(/\\rightarrow|\\to\b/g, '→')
    .replace(/\\leftarrow/g, '←')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\Leftarrow/g, '⇐')
    .replace(/\\times/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\cdot/g, '·')
    .replace(/\\pm/g, '±')
    .replace(/\\leq|\\le\b/g, '≤')
    .replace(/\\geq|\\ge\b/g, '≥')
    .replace(/\\neq|\\ne\b/g, '≠')
    .replace(/\\approx/g, '≈')
    .replace(/\\infty/g, '∞')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\bmod\b/g, ' mod ')
    .replace(/\\[,; ]/g, ' ')
    .replace(/\^\{([^}]+)\}/g, '<sup>$1</sup>')
    .replace(/\^([0-9a-zA-Z]+)/g, '<sup>$1</sup>')
    .replace(/_\{([^}]+)\}/g, '<sub>$1</sub>')
    .replace(/_([0-9a-zA-Z]+)/g, '<sub>$1</sub>');
  return '<span class="math">' + e + '</span>';
}
function aiInl(s) {
  const codes = [];
  let t = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push('<code>' + escapeHtml(c) + '</code>');
    return '\u0000CODE' + (codes.length - 1) + '\u0000';
  });
  t = escapeHtml(t)
    .replace(/\$\$([^$\n]+)\$\$/g, (_, m) => aiRenderMath(m))
    .replace(/\$([^$\n]+)\$/g, (_, m) => aiRenderMath(m))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  codes.forEach((c, i) => { t = t.replace('\u0000CODE' + i + '\u0000', c); });
  return t;
}
function aiMdText(seg) {
  const lines = seg.split('\n');
  let html = '', list = null;
  const close = () => { if (list) { html += '</' + list + '>'; list = null; } };
  lines.forEach(line => {
    let m;
    if ((m = line.match(/^\s*#{1,6}\s+(.*)$/))) { close(); html += '<h4>' + aiInl(m[1]) + '</h4>'; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if (line.trim() === '') { close(); if (html && !html.endsWith('<i class="ai-gap"></i>')) html += '<i class="ai-gap"></i>'; }
    else { close(); html += aiInl(line) + '<br>'; }
  });
  close();
  return html;
}
function aiMd(src) {
  return src.split('```').map((seg, i) => {
    if (i % 2 === 1) {
      const code = seg.replace(/^[a-zA-Z+#]*\n/, '').replace(/\n$/, '');
      return '<pre><button class="ai-copy" onclick="aiCopy(this)">複製</button><code>' + escapeHtml(code) + '</code></pre>';
    }
    return aiMdText(seg);
  }).join('');
}
function aiCopy(btn) {
  const code = btn.nextElementSibling.textContent;
  const cpFn = typeof copyTextSafe === 'function' ? copyTextSafe : (t => navigator.clipboard.writeText(t));
  cpFn(code).then(() => {
    btn.textContent = '已複製';
    setTimeout(() => { btn.textContent = '複製'; }, 1400);
  });
}

function aiAddMsg(model) {
  const box = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = 'bot-msg ai';
  div.innerHTML = `<div class="ai-tag">Ahbi · ${escapeHtml(model || aiGetModel())}</div><div class="ai-body"></div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div.querySelector('.ai-body');
}
function aiRenderHistory() {
  aiHistory.forEach(h => {
    if (h.r === 'u') addBotMsg(escapeHtml(h.t), [], true);
    else aiAddMsg(h.m).innerHTML = aiMd(h.t);
  });
  addBotMsg('以上是上次的對話紀錄，可以繼續問。（可在右上角設定中清除）');
}

function aiHtmlToText(html) {
  const d = document.createElement('div');
  d.innerHTML = html || '';
  d.querySelectorAll('.code-wrap').forEach(w => {
    const ta = w.querySelector('textarea.code-raw');
    const raw = ta ? (ta.value || ta.textContent || '').trim() : (w.querySelector('pre') ? w.querySelector('pre').textContent.trim() : '');
    w.textContent = '\n```cpp\n' + raw + '\n```\n';
  });
  d.querySelectorAll('button, textarea.code-raw, .ln, .code-head').forEach(el => el.remove());
  d.querySelectorAll('pre').forEach(p => { p.textContent = '\n```cpp\n' + p.textContent.trim() + '\n```\n'; });
  d.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  d.querySelectorAll('p,li,h1,h2,h3,h4,h5,h6,tr,blockquote,div').forEach(el => el.append('\n'));
  return d.textContent.replace(/\n{3,}/g, '\n\n').trim();
}
function aiHas(text, token) {
  if (!token) return false;
  const esc = String(token).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^0-9a-z])' + esc + '($|[^0-9a-z])').test(text);
}
function aiHasOrder(text, order) {
  if (!order) return false;
  return new RegExp('(?:^|[^0-9])(?:#|第)\\s*0*' + String(order) + '(?:\\s*題|(?![0-9]))', 'i').test(text);
}
function aiBuildContext(q) {
  const ql = q.toLowerCase();
  const probs = [], concepts = [];
  const addP = p => { if (p && !probs.includes(p) && probs.length < 3) probs.push(p); };
  const addC = c => { if (c && !concepts.includes(c) && concepts.length < 2) concepts.push(c); };
  const hp = location.hash.match(/^#problem\/(.+)$/);
  if (hp) addP(getProblemBySlug(decodeURIComponent(hp[1])));
  const h56 = location.hash.match(/^#cpe56\/(.+)$/);
  if (h56) {
    const c56Cur = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === decodeURIComponent(h56[1]));
    if (c56Cur && c56Cur.problem_slug) addP(getProblemBySlug(c56Cur.problem_slug));
  }
  if (typeof currentTab !== 'undefined' && currentTab === 'drill') {
    if (typeof drillSub !== 'undefined' && drillSub === 'drill' && Array.isArray(drillQueue) && drillQueue[drillIdx]) {
      addP(getProblemBySlug(drillQueue[drillIdx].slug));
    } else if (typeof drillSub !== 'undefined' && drillSub === 'flash' && typeof getFlashDeck === 'function') {
      const deck = getFlashDeck();
      if (deck[flashIdx]) addP(deck[flashIdx]);
    }
  }
  const hc = location.hash.match(/^#concept\/(.+)$/);
  if (hc) addC(DATA.concepts.find(x => x.slug === decodeURIComponent(hc[1])));

  DATA.problems.forEach(p => {
    if (aiHas(ql, p.cpe56) || aiHas(ql, p.uva) || aiHasOrder(q, p.order) || (p.title && ql.includes(p.title.toLowerCase()))) addP(p);
  });
  if (!probs.length && aiHistory.length) {
    const recentHist = aiHistory.slice(-2).map(h => String(h.t || '')).join(' ').toLowerCase();
    DATA.problems.forEach(p => {
      if (aiHas(recentHist, p.cpe56) || aiHas(recentHist, p.uva)) addP(p);
    });
  }
  DATA.concepts.forEach(c => {
    if ((c.tags || []).some(t => String(t).length >= 2 && ql.includes(String(t).toLowerCase()))) addC(c);
  });
  probs.forEach(p => (p.concepts || []).forEach(s => addC(DATA.concepts.find(c => c.slug === s))));

  const examDays = getExamDays();
  const st = typeof getCpe56ProgressStats === 'function'
    ? getCpe56ProgressStats()
    : { acCount: DATA.ac_count, totalCount: DATA.total_count };
  let ctx = `【網站資料（CPE 56 Wiki 節錄，更新於 ${DATA.updated_at}）】\n`;
  ctx += `今天：${new Date().toLocaleDateString('zh-TW')}；正式場次：2027-03-23、2027-05-25（距最近場次約 ${examDays} 天）；CPE 56 進度 ${st.acCount}/${st.totalCount} AC。\n`;
  ctx += `使用者目前正在看：${location.hash || '首頁'}\n\n`;
  ctx += '■ CPE 56 清單（代碼 / UVa 題名 [主題 | 狀態 | 歷屆]）：\n' +
    ((DATA.cpe56 && DATA.cpe56.problems) || []).map(p => {
      const sTxt = typeof getCpe56StateText === 'function' ? getCpe56StateText(p) : p.status_text;
      return `${p.code} / UVa ${p.uva} ${p.title} [${p.category} | ${sTxt} | 歷屆${p.history_count || 0}次]`;
    }).join('\n') + '\n\n';
  const c56List = (DATA.cpe56 && DATA.cpe56.problems) || [];
  probs.forEach(p => {
    ctx += `■ 【本站題目筆記】${p.cpe56 || ''} / UVa ${p.uva} ${p.title}：\n` + aiHtmlToText(p.html).slice(0, 6000) + '\n\n';
    if (p.raw_code) {
      ctx += `■ 【本站唯一標準範本程式碼（教學與解答唯一基準，不可另創其他寫法）】${p.cpe56 || ''} / UVa ${p.uva}：\n\`\`\`cpp\n${p.raw_code}\n\`\`\`\n\n`;
    }
    const c56Item = c56List.find(x => x.code === p.cpe56 || String(x.uva) === String(p.uva));
    if (c56Item && c56Item.samples && c56Item.samples.length) {
      const s1 = c56Item.samples[0];
      ctx += `■ 【Sample 1 I/O 範例】${p.cpe56 || ''}：\nInput：\n${String(s1.input || '').slice(0, 500)}\nOutput：\n${String(s1.output || '').slice(0, 500)}\n\n`;
    }
  });
  concepts.forEach(c => {
    ctx += `■ 概念卡「${c.title}」：\n` + aiHtmlToText(c.html).slice(0, 3500) + '\n\n';
  });
  if (/考場|須知|瘋狂|codingpass|積木|stack|queue|set|stringstream/i.test(q) && DATA.exam_html) {
    ctx += '■ 考場須知與第 2 題保底 4 塊積木：\n' + aiHtmlToText(DATA.exam_html).slice(0, 6000) + '\n\n';
  }
  return ctx;
}

function aiErrText(status, msg) {
  const m = msg ? `（${msg}）` : '';
  if (status === 400) return `API key 或請求格式有誤，請到設定檢查 key 是否完整 ${m}`;
  if (status === 401 || status === 403) return `API key 無效或沒有權限，請重新到 aistudio 產生一把 ${m}`;
  if (status === 404) return `找不到這個模型，請到設定換一個模型試試 ${m}`;
  if (status === 429) return `額度用完或問太快了，等一分鐘再問，或改用 flash-lite ${m}`;
  if (status >= 500) return `Google 伺服器忙碌中，稍等一下再試 ${m}`;
  return `發生錯誤 ${status} ${m}`;
}

function aiSetBusy(b) {
  aiBusy = b;
  const btn = document.getElementById('botSendBtn');
  if (btn) { btn.textContent = b ? '停止' : '送出'; btn.classList.toggle('stop', b); }
}
function aiStop() { if (aiCtrl) aiCtrl.abort(); }

async function aiAsk(q, opts) {
  opts = opts || {};
  const key = aiGetKey();
  const model = aiGetModel();
  addBotMsg(escapeHtml(q), [], true);
  const histSlice = opts.fullHistory ? aiHistory : aiHistory.slice(-8);
  const perLimit = opts.fullHistory ? 1800 : 2500;
  const recent = histSlice.map(h => (h.r === 'u' ? '使用者：' : 'Ahbi：') + h.t.slice(0, perLimit)).join('\n\n');
  aiHistory.push({ r: 'u', t: q });
  aiSaveHistory();

  const histTitle = opts.fullHistory ? '【本次完整對話紀錄】' : '【先前對話（最近幾輪）】';
  const prompt = aiBuildContext(q) +
    (recent ? `${histTitle}\n${recent}\n\n` : '') +
    `【這次的問題】\n${q}`;

  const body = aiAddMsg(model);
  body.classList.add('ai-cursor');
  const box = document.getElementById('botMessages');
  let full = '', shown = 0, finished = false, errMsg = '';

  aiSetBusy(true);
  aiCtrl = new AbortController();

  const timer = setInterval(() => {
    if (shown < full.length) {
      shown = Math.min(full.length, shown + Math.max(2, Math.ceil((full.length - shown) / 14)));
      const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      body.innerHTML = aiMd(full.slice(0, shown));
      if (nearBottom) box.scrollTop = box.scrollHeight;
    } else if (finished) {
      clearInterval(timer);
      body.classList.remove('ai-cursor');
      if (errMsg && !full) {
        body.innerHTML = `<span class="ai-err">${escapeHtml(errMsg)}</span>`;
      } else {
        if (errMsg) body.innerHTML = aiMd(full) + `<div class="ai-err">${escapeHtml(errMsg)}</div>`;
        aiHistory.push({ r: 'a', t: full, m: model });
        aiSaveHistory();
      }
      box.scrollTop = box.scrollHeight;
      aiSetBusy(false);
    }
  }, 30);

  try {
    const res = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ model, system_instruction: aiBuildSystem(), input: prompt, stream: true, store: false }),
      signal: aiCtrl.signal
    });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = (j.error && j.error.message) || ''; } catch (e) {}
      throw new Error(aiErrText(res.status, msg));
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).replace(/\r$/, '');
        buf = buf.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let ev;
        try { ev = JSON.parse(payload); } catch (e) { continue; }
        if (ev.event_type === 'step.delta' && ev.delta && ev.delta.type === 'text' && ev.delta.text) {
          full += ev.delta.text;
        } else if (ev.event_type === 'error' || ev.error) {
          throw new Error((ev.error && ev.error.message) || '串流中斷');
        }
      }
    }
    if (!full) errMsg = '沒有收到回覆（可能被安全過濾），換個問法試試。';
  } catch (err) {
    if (err.name === 'AbortError') {
      if (full) full += '\n\n（已停止）';
      else errMsg = '已停止';
    } else if (err instanceof TypeError) {
      errMsg = '連不上 Google，請檢查網路後再試一次。';
    } else {
      errMsg = err.message;
    }
  } finally {
    finished = true;
    aiCtrl = null;
  }
}

function askAhbiDebug(payload) {
  const c56 = payload && payload.c56;
  const source = (payload && payload.source) || '';
  const judge = payload && payload.judge;
  if (!c56) return;

  const panel = document.getElementById('botPanel');
  if (panel && !panel.classList.contains('open')) toggleBot();

  let failSummary = '目前尚未判題';
  if (judge) {
    if (judge.verdict === 'CE') {
      failSummary = `編譯錯誤 (CE)：\n${String(judge.compile_error || '').slice(0, 800)}`;
    } else if (judge.results && judge.results.length) {
      const bad = judge.results.find(r => r.verdict !== 'AC') || judge.results[0];
      failSummary = `判決 ${judge.verdict}（通過 ${judge.passed}/${judge.total}）\n` +
        `失敗測資 ${bad.name}：\n輸入：\n${String(bad.input || '').slice(0, 400)}\n` +
        `我的輸出：\n${String(bad.actual || '').slice(0, 400)}\n` +
        `預期答案：\n${String(bad.expected || '').slice(0, 400)}`;
    } else if (judge.verdict) {
      failSummary = `判決 ${judge.verdict}：${judge.stderr || judge.stdout || ''}`;
    }
  }

  const promptText =
    `請幫我抓 ${c56.code} / UVa ${c56.uva}（${c56.title}）的 bug：用「① 錯在哪（行號＋原因）② 1 組反例 ③ 最小修改方向」簡短回答，不劇透完整解答，並對齊本站範本。\n\n` +
    `【判題結果】\n${failSummary}\n\n` +
    `【我的程式碼】\n\`\`\`cpp\n${source.slice(0, 3500)}\n\`\`\``;

  if (aiGetKey()) {
    if (aiBusy) {
      showToast('Ahbi 還在回覆中，稍等一下');
      return;
    }
    aiAsk(promptText);
    return;
  }

  const v = (judge && judge.verdict) || '';
  const hints = [];
  if (v === 'PE') hints.push('• <strong>PE 格式錯</strong>：你的數字對了！檢查行尾多印空白、組間空行 <code>if (t > 1) cout << endl;</code>、或大小寫／單複數 <code>s</code>。');
  else if (v === 'CE') hints.push('• <strong>CE 編譯錯</strong>：看錯誤行號上下兩行是否少分號 <code>;</code>、少大括號 <code>}</code>、或變數沒先宣告。');
  else if (v === 'TLE') hints.push('• <strong>TLE 超時</strong>：檢查 <code>while</code> 條件是不是忘記讀取、或迴圈變數沒更新（例如 <code>a /= 10</code> 寫錯位置）。');
  else hints.push('• <strong>WA 自檢</strong>：1) 每組測資變數有歸零嗎？ 2) 超過 10 位數改用 <code>long long</code> 了嗎？ 3) <code>cin >></code> 接 <code>getline</code> 有加 <code>cin.ignore</code> 嗎？');

  addBotMsg(
    `<strong>🐾 離線 Debug 自檢（${escapeHtml(c56.code)} / ${escapeHtml(v || '檢查中')}）</strong><br>${hints.join('<br>')}<br><span style="color:var(--muted);font-size:12px;">填寫 Gemini API key 後，點「問 Ahbi 錯在哪」就能直接幫你看每一行邏輯！</span>`,
    [
      {
        label: '📋 複製提問內容（貼給 AI）',
        fn: () => {
          const cpFn = typeof copyTextSafe === 'function' ? copyTextSafe : (t => navigator.clipboard.writeText(t));
          cpFn(promptText).then(() => showToast('已複製完整程式碼與錯誤訊息'));
        },
        keep: true
      },
      { label: '填入 API key', fn: () => aiToggleSettings(true), keep: true }
    ]
  );
}

function askAhbiQuiz(code) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code);
  if (!c56) return;
  const panel = document.getElementById('botPanel');
  if (panel && !panel.classList.contains('open')) toggleBot();
  const quizQ = `針對 ${c56.code} / UVa ${c56.uva}（${c56.title}）對齊本站範本，只出 1 題 3 行內的觀念或邊界陷阱小測驗（先不公佈答案，等我作答）。`;
  if (aiGetKey()) {
    if (aiBusy) {
      showToast('Ahbi 還在回覆中，稍等一下');
      return;
    }
    aiAsk(quizQ);
    return;
  }
  const inp = document.getElementById('botInput');
  if (inp) {
    inp.value = quizQ;
    if (typeof aiAutoGrow === 'function') aiAutoGrow();
    inp.focus();
  }
  addBotMsg('離線模式下未啟用 AI 出題，可以先看題庫裡的「常見地雷」自測，或在右上角設定填入 Gemini API key 讓我即時出題考你！', [
    { label: '填入 API key', fn: () => aiToggleSettings(true), keep: true }
  ]);
}

// ===== 小 Ahbi 陪讀寵物（單一全身節點 + 跨頁 FLIP 平滑移動 + 純 CSS 動畫） =====
(function initAhbiPet() {
  const pet = document.getElementById('ahbiPet');
  const track = document.getElementById('ahbiPetTrack');
  const runway = document.getElementById('ahbiMobileRunway');
  const bubble = document.getElementById('ahbiPetBubble');
  const bubbleText = document.getElementById('ahbiPetBubbleText');
  const bubbleClose = document.getElementById('ahbiPetBubbleClose');
  const quietBtn = document.getElementById('petQuietBtn');
  if (!pet || !bubble || !bubbleText) return;

  const SIT_AFTER_MS = 25 * 1000;
  const SLEEP_AFTER_MS = 3 * 60 * 1000;
  const CELEBRATE_MS = 950;
  const TILT_MS = 2100;
  const JUDGE_BUBBLE_MS = 3000;
  const LS_QUIET = 'cpe_ahbi_quiet_v1';
  const LS_BUBBLE_DISMISS = 'cpe_ahbi_bubble_dismiss_date';
  const LS_INTRO_SHOWN = 'cpe_ahbi_intro_shown_v1';
  const LS_PACING_BUBBLE_DATE = 'cpe_ahbi_pacing_bubble_date_v1';

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let quietPref = null; // null: 跟隨系統 | '1': 手動安靜 | '0': 手動開啟動畫
  try {
    const saved = localStorage.getItem(LS_QUIET);
    if (saved === '1' || saved === '0') quietPref = saved;
  } catch (e) {}

  let currentRoute = 'home'; // 'home' | 'workspace'
  let currentMode = 'home';  // 'home' | 'workspace' | 'mobile'
  let currentState = 'run';  // 'run' | 'sit' | 'sleep' | 'celebrate' | 'tilt'
  let mobilePane = 'problem';
  let kbdOpen = false;
  let scrollHidden = false;
  let lastScrollY = window.scrollY || 0;
  let scrollDeltaAcc = 0;
  let sitTimer = null;
  let sleepTimer = null;
  let reactTimer = null;
  let bubbleTimer = null;
  let flipTimer = null;
  let pendingFromRect = null;
  let homeBubbleShown = false;

  const DRAG_THRESHOLD = 6;
  const DRAG_MARGIN = 4;
  const RETURN_SPEED = 520;
  let dragPhase = 'idle'; // 'idle' | 'pending' | 'dragging' | 'returning'
  let dragCtx = null;
  let returnRaf = null;
  let returnRestoreState = null;
  let suppressNextClick = false;
  let suppressClickTimer = null;

  function isQuiet() {
    if (quietPref === '1') return true;
    if (quietPref === '0') return false;
    return reduceMotionQuery.matches;
  }

  function todayKey() {
    if (typeof todayStr === 'function') return todayStr();
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function isBubbleDismissedToday() {
    try {
      return localStorage.getItem(LS_BUBBLE_DISMISS) === todayKey();
    } catch (e) {
      return false;
    }
  }

  function dismissBubbleToday() {
    try { localStorage.setItem(LS_BUBBLE_DISMISS, todayKey()); } catch (e) {}
    hideBubble();
  }

  function hideBubble() {
    clearTimeout(bubbleTimer);
    bubbleTimer = null;
    bubble.classList.remove('show');
    bubble.hidden = true;
  }

  function showBubble(text, opts = {}) {
    if (!text || kbdOpen && currentMode === 'mobile') return;
    clearTimeout(bubbleTimer);
    bubbleTimer = null;
    bubbleText.textContent = text;
    if (bubbleClose) {
      bubbleClose.hidden = opts.closable === false;
    }
    bubble.hidden = false;
    requestAnimationFrame(() => bubble.classList.add('show'));
    if (opts.autoHideMs > 0) {
      bubbleTimer = setTimeout(() => {
        hideBubble();
      }, opts.autoHideMs);
    }
  }

  function buildHomeMessage() {
    try {
      if (localStorage.getItem(LS_INTRO_SHOWN) !== '1') {
        localStorage.setItem(LS_INTRO_SHOWN, '1');
        return '我是 Ahbi，點我可以陪你拆題目';
      }
    } catch (e) {}

    try {
      if (typeof getDueSrsProblems === 'function') {
        const due = getDueSrsProblems();
        if (due && due.length > 0) {
          return `今天有 ${due.length} 題複習到期，寫完就輕鬆了`;
        }
      }
    } catch (e) {}

    const now = new Date();
    const h = now.getHours();
    const day = now.getDay();
    if (h >= 23 || h < 5) {
      return '夜深了，早點休息明天再戰';
    }
    if (day === 0 || day === 6) {
      return '週末輕鬆一下，有空再寫一題就好';
    }

    try {
      if (typeof computePacingPlan === 'function') {
        const plan = computePacingPlan();
        if (plan && !plan.inReviewPhase && plan.weeklyRemaining > 0) {
          const today = todayKey();
          let pacingShownToday = false;
          try {
            pacingShownToday = localStorage.getItem(LS_PACING_BUBBLE_DATE) === today;
            if (!pacingShownToday) {
              localStorage.setItem(LS_PACING_BUBBLE_DATE, today);
            }
          } catch (e) {}
          if (!pacingShownToday) {
            return `本週目標 ${plan.weeklyTarget} 題，先拆一題就好`;
          }
        }
      }
    } catch (e) {}

    if (h < 12) return '早安！挑一題暖暖身吧';
    if (h < 18) return '午安！今天也照自己的步調來';
    return '晚上好！靜下心看一題吧';
  }

  function maybeShowHomeBubble() {
    if (currentRoute === 'workspace' || currentMode === 'workspace') return;
    if (homeBubbleShown || isBubbleDismissedToday()) return;
    homeBubbleShown = true;
    showBubble(buildHomeMessage(), { closable: true, autoHideMs: 0 });
  }

  function setState(next) {
    currentState = next;
    pet.setAttribute('data-state', isQuiet() ? 'sit' : next);
  }

  function clearIdleTimers() {
    clearTimeout(sitTimer);
    clearTimeout(sleepTimer);
    sitTimer = null;
    sleepTimer = null;
  }

  function scheduleIdleTimers() {
    clearIdleTimers();
    if (document.hidden || isQuiet()) return;
    sitTimer = setTimeout(() => {
      if (!document.hidden && !isQuiet() && currentState === 'run') {
        setState('sit');
      }
    }, SIT_AFTER_MS);
    sleepTimer = setTimeout(() => {
      if (!document.hidden && !isQuiet() && (currentState === 'run' || currentState === 'sit')) {
        setState('sleep');
      }
    }, SLEEP_AFTER_MS);
  }

  function wake(fromActivity) {
    if (dragPhase !== 'idle') return;
    if (isQuiet()) {
      setState('sit');
      return;
    }
    if (fromActivity && (currentState === 'celebrate' || currentState === 'tilt')) {
      scheduleIdleTimers();
      return;
    }
    if (currentState !== 'run') {
      setState('run');
    }
    scheduleIdleTimers();
  }

  function updateQuietUi() {
    const q = isQuiet();
    const forced = quietPref === '0';
    pet.classList.toggle('is-quiet', q);
    pet.classList.toggle('force-motion', forced);
    if (quietBtn) {
      quietBtn.classList.toggle('is-quiet', q);
      quietBtn.setAttribute('aria-pressed', q ? 'true' : 'false');
      const stateText = document.getElementById('petQuietStateText');
      if (stateText) stateText.textContent = q ? '安靜模式' : '已開啟';
      if (q && quietPref !== '1' && reduceMotionQuery.matches) {
        quietBtn.title = '目前依系統減少動態設定為安靜模式（點按可強制開啟 Ahbi 動畫）';
      } else {
        quietBtn.title = q ? '安靜模式已開啟（點按恢復 Ahbi 動畫）' : 'Ahbi 動畫開關（安靜模式）';
      }
    }
    if (q) {
      if (dragPhase !== 'idle') cancelDragAndReturn({ restoreParent: true });
      clearIdleTimers();
      clearTimeout(reactTimer);
      setState('sit');
    } else {
      wake(false);
    }
  }

  function updatePatrolMetrics() {
    const bottomNav = document.querySelector('.bottom-nav');
    if (bottomNav) {
      const navH = bottomNav.offsetHeight;
      if (navH > 0) {
        const navHVal = `${navH}px`;
        pet.style.setProperty('--ahbi-bottom-nav-h', navHVal);
        document.documentElement.style.setProperty('--ahbi-bottom-nav-h', navHVal);
      }
    }
    if (currentMode === 'home') {
      pet.style.setProperty('--pet-patrol-x', '0px');
      pet.style.removeProperty('--pet-slot-offset');
      pet.style.removeProperty('--pet-mobile-offset');
      pet.style.removeProperty('--pet-bubble-max-w');
      return;
    }
    if (currentMode === 'workspace') {
      const slot = document.getElementById('wsPetSlot');
      const slotW = slot ? slot.clientWidth : 0;
      const petW = pet.offsetWidth || 56;
      const usable = Math.max(0, slotW - petW - 16);
      const travel = Math.min(140, Math.round(usable * 0.65));
      const startOffset = Math.max(0, Math.floor((slotW - petW - travel) / 2));
      pet.style.setProperty('--pet-slot-offset', `${startOffset}px`);
      pet.style.setProperty('--pet-patrol-x', `${travel}px`);
      pet.style.setProperty('--pet-patrol-dur', `${Math.max(6.5, Math.min(13.5, (travel / 18) || 7)).toFixed(1)}s`);
      pet.style.removeProperty('--pet-mobile-offset');
      pet.style.removeProperty('--pet-bubble-max-w');
      return;
    }
    if (currentMode === 'mobile') {
      const vw = window.innerWidth || 390;
      const petW = pet.offsetWidth || Math.round(30 * 1.28);
      const travel = Math.max(40, Math.min(140, Math.round((vw - petW) * 0.42)));
      const startOffset = Math.max(16, Math.floor((vw - petW - travel) / 2));
      const safeHalf = Math.max(72, startOffset + petW / 2 - 10);
      const bubbleMaxW = Math.min(220, Math.floor(safeHalf * 2));
      pet.style.setProperty('--pet-mobile-offset', `${startOffset}px`);
      pet.style.setProperty('--pet-patrol-x', `${travel}px`);
      pet.style.setProperty('--pet-patrol-dur', `${Math.max(8.5, Math.min(16, travel / 16)).toFixed(1)}s`);
      pet.style.setProperty('--pet-bubble-max-w', `${bubbleMaxW}px`);
    }
  }

  function syncRunwayHiddenClass() {
    document.body.classList.toggle('ahbi-runway-hidden', scrollHidden || kbdOpen);
  }

  function setScrollHidden(next) {
    const hidden = currentMode === 'mobile' ? !!next : false;
    if (scrollHidden === hidden) {
      syncRunwayHiddenClass();
      return;
    }
    scrollHidden = hidden;
    pet.classList.toggle('is-scroll-hidden', hidden);
    if (runway) runway.classList.toggle('is-scroll-hidden', hidden);
    bubble.classList.toggle('is-scroll-hidden', hidden);
    document.body.classList.toggle('ahbi-scroll-hidden', hidden);
    syncRunwayHiddenClass();
  }

  function updateKbdVisibility() {
    const vv = window.visualViewport;
    const isNarrow = window.innerWidth < 768;
    const ed = document.getElementById('wsCodeEditor');
    const editorFocused = !!(ed && document.activeElement === ed);
    const vpShrunk = !!(vv && vv.height < window.innerHeight - 100);
    kbdOpen = isNarrow && currentRoute === 'workspace' && mobilePane === 'code' && (vpShrunk || editorFocused);
    pet.classList.toggle('is-kbd-hidden', kbdOpen);
    if (runway) runway.classList.toggle('is-kbd-hidden', kbdOpen);
    document.body.classList.toggle('ahbi-kbd-open', kbdOpen);
    if (kbdOpen) hideBubble();
    syncRunwayHiddenClass();
  }

  function applyModeAndMove(targetMode) {
    cancelDragAndReturn({ restoreParent: false });
    const prevRect = pendingFromRect || pet.getBoundingClientRect();
    pendingFromRect = null;

    currentMode = targetMode;
    pet.setAttribute('data-mode', targetMode);
    pet.setAttribute('tabindex', targetMode === 'workspace' ? '-1' : '0');
    pet.setAttribute('aria-hidden', targetMode === 'workspace' ? 'true' : 'false');

    const slot = targetMode === 'workspace' ? document.getElementById('wsPetSlot') : null;
    const targetParent = slot || document.body;
    if (pet.parentElement !== targetParent) {
      targetParent.appendChild(pet);
    }

    document.body.classList.toggle('ahbi-pet-replaces-fab', targetMode === 'home');

    bubble.classList.remove('is-mobile-bubble');
    if (track && bubble.parentElement !== track) {
      track.insertBefore(bubble, track.firstChild);
    }

    updatePatrolMetrics();
    lastScrollY = window.scrollY || 0;
    scrollDeltaAcc = 0;
    setScrollHidden(false);

    if (currentRoute === 'workspace' || targetMode === 'workspace') {
      hideBubble();
    } else {
      maybeShowHomeBubble();
    }

    if (prevRect && prevRect.width > 0 && prevRect.height > 0) {
      const nextRect = pet.getBoundingClientRect();
      const dx = prevRect.left - nextRect.left;
      const dy = prevRect.top - nextRect.top;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        clearTimeout(flipTimer);
        if (isQuiet()) {
          pet.style.transition = 'none';
          pet.style.opacity = '0';
          void pet.offsetWidth;
          pet.style.transition = 'opacity .26s ease';
          pet.style.opacity = '1';
        } else {
          pet.style.transition = 'none';
          pet.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
          void pet.offsetWidth;
          pet.style.transition = 'transform .42s cubic-bezier(.22, 1, .36, 1), opacity .26s ease';
          pet.style.transform = 'translate3d(0, 0, 0)';
          flipTimer = setTimeout(() => {
            pet.style.transition = '';
            pet.style.transform = '';
          }, 450);
        }
      }
    }
  }

  function resolveMode(route) {
    if (window.innerWidth < 768) return 'mobile';
    if (route === 'workspace') {
      const slot = document.getElementById('wsPetSlot');
      if (slot) return 'workspace';
    }
    return 'home';
  }

  function beforeAppRender() {
    cancelDragAndReturn({ restoreParent: false });
    if (pet.parentElement && pet.parentElement.id === 'wsPetSlot') {
      pendingFromRect = pet.getBoundingClientRect();
      document.body.appendChild(pet);
    } else {
      pendingFromRect = pet.getBoundingClientRect();
    }
  }

  function setRoute(route) {
    currentRoute = route === 'workspace' ? 'workspace' : 'home';
    const nextMode = resolveMode(currentRoute);
    applyModeAndMove(nextMode);
    updateKbdVisibility();
    lastScrollY = window.scrollY || 0;
    scrollDeltaAcc = 0;
    setScrollHidden(false);
  }

  function setMobilePane(pane) {
    mobilePane = pane === 'code' ? 'code' : 'problem';
    updateKbdVisibility();
    lastScrollY = window.scrollY || 0;
    scrollDeltaAcc = 0;
    setScrollHidden(false);
  }

  function triggerReactionState(stateName) {
    if (isQuiet()) {
      setState('sit');
      return;
    }
    if (pet.getAttribute('data-state') === stateName) {
      pet.setAttribute('data-state', 'sit');
      void pet.offsetWidth;
    }
    setState(stateName);
  }

  function onJudgeResult(verdict) {
    const v = String(verdict || '').toUpperCase();
    if (!v || v === 'NO_CASES' || v === 'NO_COMPILER' || v === 'RUN_OK') return;

    if (dragPhase !== 'idle') {
      if (v === 'AC') showBubble('AC！好厲害！', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      else if (v === 'CE') showBubble('語法小卡住，再看一眼括號或分號', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      else showBubble('差一點，再看一次邊界條件', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      return;
    }

    clearTimeout(reactTimer);
    clearIdleTimers();

    if (v === 'AC') {
      showBubble('AC！好厲害！', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      if (isQuiet()) {
        setState('sit');
        return;
      }
      triggerReactionState('celebrate');
      reactTimer = setTimeout(() => {
        if (currentState === 'celebrate') setState('sit');
        scheduleIdleTimers();
      }, CELEBRATE_MS);
    } else if (v === 'CE') {
      showBubble('語法小卡住，再看一眼括號或分號', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      if (isQuiet()) {
        setState('sit');
        return;
      }
      triggerReactionState('tilt');
      reactTimer = setTimeout(() => {
        if (currentState === 'tilt') setState('sit');
        scheduleIdleTimers();
      }, TILT_MS);
    } else {
      showBubble('差一點，再看一次邊界條件', { closable: false, autoHideMs: JUDGE_BUBBLE_MS });
      if (isQuiet()) {
        setState('sit');
        return;
      }
      triggerReactionState('tilt');
      reactTimer = setTimeout(() => {
        if (currentState === 'tilt') setState('sit');
        scheduleIdleTimers();
      }, TILT_MS);
    }
  }

  function canDragPet(e) {
    if (e.button !== 0 || e.pointerType === 'touch') return false;
    if (currentMode !== 'home' && currentMode !== 'workspace') return false;
    if (isQuiet()) return false;
    if (e.target && e.target.closest('#ahbiPetBubble')) return false;
    return true;
  }

  function clampPetPos(x, y, w, h) {
    const maxX = Math.max(DRAG_MARGIN, window.innerWidth - w - DRAG_MARGIN);
    const maxY = Math.max(DRAG_MARGIN, window.innerHeight - h - DRAG_MARGIN);
    return {
      x: Math.min(Math.max(DRAG_MARGIN, x), maxX),
      y: Math.min(Math.max(DRAG_MARGIN, y), maxY)
    };
  }

  function getReturnTarget(w, h) {
    if (currentMode === 'workspace') {
      const slot = document.getElementById('wsPetSlot');
      if (slot) {
        const slotRect = slot.getBoundingClientRect();
        const rawOffset = parseFloat(pet.style.getPropertyValue('--pet-slot-offset'));
        const slotOffset = Number.isFinite(rawOffset) ? rawOffset : 0;
        return {
          x: slotRect.left + slotOffset,
          y: slotRect.bottom - h
        };
      }
    }
    return {
      x: window.innerWidth - 20 - w,
      y: window.innerHeight - 20 - h
    };
  }

  function applyDragTransform(x, y, facing) {
    pet.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    pet.style.setProperty('--pet-drag-facing', String(facing));
  }

  function detachDragWindowListeners() {
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);
    window.removeEventListener('pointercancel', onDragEnd);
    window.removeEventListener('blur', onDragAbort);
  }

  function finishReturnToRest() {
    cancelAnimationFrame(returnRaf);
    returnRaf = null;
    dragPhase = 'idle';
    pet.classList.remove('is-dragging', 'is-returning');
    document.body.classList.remove('ahbi-pet-dragging');
    pet.style.transform = '';
    pet.style.transition = '';
    pet.style.removeProperty('--pet-drag-facing');

    if (currentMode === 'workspace') {
      const slot = document.getElementById('wsPetSlot');
      if (slot && pet.parentElement !== slot) {
        slot.appendChild(pet);
      }
      updatePatrolMetrics();
    }

    const restoreState = isQuiet() ? 'sit' : (returnRestoreState || 'run');
    returnRestoreState = null;
    setState(restoreState);
    if (!isQuiet()) scheduleIdleTimers();
  }

  function cancelDragAndReturn(opts) {
    const restoreParent = !!(opts && opts.restoreParent);
    detachDragWindowListeners();
    cancelAnimationFrame(returnRaf);
    returnRaf = null;
    dragCtx = null;
    dragPhase = 'idle';
    returnRestoreState = null;
    document.body.classList.remove('ahbi-pet-dragging');
    pet.classList.remove('is-dragging', 'is-returning');
    pet.style.transform = '';
    pet.style.transition = '';
    pet.style.removeProperty('--pet-drag-facing');
    if (restoreParent && currentMode === 'workspace') {
      const slot = document.getElementById('wsPetSlot');
      if (slot && pet.parentElement !== slot) {
        slot.appendChild(pet);
      }
      updatePatrolMetrics();
    }
  }

  function startReturn(fromX, fromY, w, h, initialFacing) {
    cancelAnimationFrame(returnRaf);
    dragPhase = 'returning';
    pet.classList.remove('is-dragging');
    pet.classList.add('is-returning');
    pet.setAttribute('data-state', 'run');

    const startTarget = getReturnTarget(w, h);
    const dist = Math.hypot(startTarget.x - fromX, startTarget.y - fromY);
    if (dist < 2) {
      finishReturnToRest();
      return;
    }
    const dur = Math.max(260, Math.min(1150, (dist / RETURN_SPEED) * 1000));
    const startTime = performance.now();
    let facing = initialFacing || (startTarget.x >= fromX ? 1 : -1);
    let curX = fromX;
    let curY = fromY;

    function tick(now) {
      if (dragPhase !== 'returning') return;
      const t = Math.min(1, (now - startTime) / dur);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const target = getReturnTarget(w, h);
      const nextX = fromX + (target.x - fromX) * ease;
      const nextY = fromY + (target.y - fromY) * ease;
      const dx = target.x - curX;
      if (Math.abs(dx) >= 1) facing = dx < 0 ? -1 : 1;
      curX = nextX;
      curY = nextY;
      applyDragTransform(curX, curY, facing);
      if (t >= 1) {
        finishReturnToRest();
        return;
      }
      returnRaf = requestAnimationFrame(tick);
    }

    applyDragTransform(fromX, fromY, facing);
    returnRaf = requestAnimationFrame(tick);
  }

  function onDragMove(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const distFromStart = Math.hypot(e.clientX - dragCtx.startX, e.clientY - dragCtx.startY);
    if (dragPhase === 'pending') {
      if (distFromStart < DRAG_THRESHOLD) return;
      dragPhase = 'dragging';
      clearTimeout(flipTimer);
      clearIdleTimers();
      clearTimeout(reactTimer);

      const rect = (track || pet).getBoundingClientRect();
      const w = rect.width || pet.offsetWidth || 64;
      const h = rect.height || pet.offsetHeight || 50;
      dragCtx.w = w;
      dragCtx.h = h;
      dragCtx.grabOffsetX = Math.min(Math.max(0, e.clientX - rect.left), w);
      dragCtx.grabOffsetY = Math.min(Math.max(0, e.clientY - rect.top), h);

      if (pet.parentElement !== document.body) {
        document.body.appendChild(pet);
      }
      pet.style.transition = 'none';
      pet.classList.remove('is-returning');
      pet.classList.add('is-dragging');
      document.body.classList.add('ahbi-pet-dragging');
      pet.setAttribute('data-state', 'run');
    }

    if (dragPhase !== 'dragging') return;
    const rawX = e.clientX - dragCtx.grabOffsetX;
    const rawY = e.clientY - dragCtx.grabOffsetY;
    const clamped = clampPetPos(rawX, rawY, dragCtx.w, dragCtx.h);
    const stepDx = e.clientX - dragCtx.lastX;
    if (Math.abs(stepDx) >= 1.5) {
      dragCtx.facing = stepDx < 0 ? -1 : 1;
      dragCtx.lastX = e.clientX;
    }
    dragCtx.curX = clamped.x;
    dragCtx.curY = clamped.y;
    applyDragTransform(clamped.x, clamped.y, dragCtx.facing);
  }

  function onDragEnd(e) {
    if (!dragCtx || e.pointerId !== dragCtx.pointerId) return;
    const ctx = dragCtx;
    dragCtx = null;
    detachDragWindowListeners();
    document.body.classList.remove('ahbi-pet-dragging');

    if (dragPhase === 'pending') {
      if (ctx.wasReturning) {
        startReturn(ctx.curX, ctx.curY, ctx.w, ctx.h, ctx.facing);
      } else {
        dragPhase = 'idle';
        returnRestoreState = null;
      }
      return;
    }

    if (dragPhase === 'dragging') {
      suppressNextClick = true;
      clearTimeout(suppressClickTimer);
      suppressClickTimer = setTimeout(() => { suppressNextClick = false; }, 150);
      startReturn(ctx.curX, ctx.curY, ctx.w, ctx.h, ctx.facing);
    }
  }

  function onDragAbort() {
    if (!dragCtx) return;
    onDragEnd({ pointerId: dragCtx.pointerId });
  }

  pet.addEventListener('dragstart', e => e.preventDefault());

  pet.addEventListener('pointerdown', e => {
    if (!canDragPet(e)) return;
    e.preventDefault();
    const wasReturning = dragPhase === 'returning';
    if (wasReturning) {
      cancelAnimationFrame(returnRaf);
      returnRaf = null;
    } else {
      returnRestoreState = (currentState === 'run' || currentState === 'sit' || currentState === 'sleep')
        ? currentState
        : 'run';
    }
    const rect = (track || pet).getBoundingClientRect();
    dragPhase = 'pending';
    dragCtx = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      wasReturning,
      curX: rect.left,
      curY: rect.top,
      w: rect.width || pet.offsetWidth || 64,
      h: rect.height || pet.offsetHeight || 50,
      grabOffsetX: Math.min(Math.max(0, e.clientX - rect.left), rect.width || 64),
      grabOffsetY: Math.min(Math.max(0, e.clientY - rect.top), rect.height || 50),
      facing: parseFloat(pet.style.getPropertyValue('--pet-drag-facing')) || 1
    };
    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
    window.addEventListener('blur', onDragAbort);
  });

  function openChatFromPet() {
    if (currentMode === 'workspace') return;
    if (typeof toggleBot === 'function') toggleBot();
  }

  pet.addEventListener('click', e => {
    if (suppressNextClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClick = false;
      clearTimeout(suppressClickTimer);
      return;
    }
    if (e.target && e.target.closest('#ahbiPetBubbleClose')) return;
    wake(true);
    openChatFromPet();
  });

  pet.addEventListener('keydown', e => {
    if (currentMode === 'workspace') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      wake(true);
      openChatFromPet();
    }
  });

  if (bubbleClose) {
    bubbleClose.addEventListener('click', e => {
      e.stopPropagation();
      dismissBubbleToday();
    });
  }

  ['pointerdown', 'keydown', 'input'].forEach(ev => {
    window.addEventListener(ev, () => wake(true), { passive: true });
  });

  window.addEventListener('scroll', () => {
    if (currentMode !== 'mobile' || kbdOpen) return;
    const y = Math.max(0, window.scrollY || 0);
    const dy = y - lastScrollY;
    lastScrollY = y;
    const docEl = document.documentElement;
    const atTop = y <= 24;
    const atBottom = docEl ? (y + window.innerHeight >= docEl.scrollHeight - 24) : false;
    if (atTop || atBottom) {
      scrollDeltaAcc = 0;
      setScrollHidden(false);
      return;
    }
    if (dy === 0) return;
    if ((dy > 0 && scrollDeltaAcc < 0) || (dy < 0 && scrollDeltaAcc > 0)) {
      scrollDeltaAcc = dy;
    } else {
      scrollDeltaAcc += dy;
    }
    if (scrollDeltaAcc > 18 && y > 40) {
      setScrollHidden(true);
      scrollDeltaAcc = 0;
    } else if (scrollDeltaAcc < -14) {
      setScrollHidden(false);
      scrollDeltaAcc = 0;
    }
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pet.classList.add('is-paused');
      clearIdleTimers();
    } else {
      pet.classList.remove('is-paused');
      if (!isQuiet()) scheduleIdleTimers();
    }
  });

  window.addEventListener('resize', () => {
    const nextMode = resolveMode(currentRoute);
    if (nextMode !== currentMode) {
      applyModeAndMove(nextMode);
    } else {
      updatePatrolMetrics();
    lastScrollY = window.scrollY || 0;
    scrollDeltaAcc = 0;
    setScrollHidden(false);
    }
    updateKbdVisibility();
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', updateKbdVisibility);
  }

  if (typeof reduceMotionQuery.addEventListener === 'function') {
    reduceMotionQuery.addEventListener('change', updateQuietUi);
  }

  window.togglePetQuietMode = function () {
    const nextQuiet = !isQuiet();
    quietPref = nextQuiet ? '1' : '0';
    try { localStorage.setItem(LS_QUIET, quietPref); } catch (e) {}
    updateQuietUi();
    if (typeof showToast === 'function') {
      showToast(nextQuiet ? '已開啟 Ahbi 安靜模式' : '已開啟 Ahbi 陪讀動畫');
    }
  };

  window.AhbiPet = {
    beforeAppRender,
    setRoute,
    setMobilePane,
    onTyping: () => wake(true),
    onEditorFocusChange: () => {
      updateKbdVisibility();
      requestAnimationFrame(updateKbdVisibility);
    },
    onJudgeResult,
    setStateForTest: s => setState(s),
    getState: () => ({ route: currentRoute, mode: currentMode, state: currentState, quiet: isQuiet(), kbdOpen, dragPhase }),
  };

  ['ahbi_sit.png', 'ahbi_sleep.png', 'ahbi_celebrate.png', 'ahbi_confused.png'].forEach(src => {
    const img = new Image();
    img.src = src;
  });

  updateQuietUi();
  setRoute('home');
})();

(function initBotDrag() {
  const panel = document.getElementById('botPanel');
  const head = panel ? panel.querySelector('.bot-head') : null;
  if (!panel || !head) return;
  let dragState = null;

  head.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    if (window.innerWidth < 768 || panel.classList.contains('expanded')) return;
    if (e.target && e.target.closest('button, .bot-icon-btn')) return;
    const rect = panel.getBoundingClientRect();
    dragState = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: rect.left,
      origTop: rect.top,
      width: rect.width,
      height: rect.height,
      moved: false
    };
    try { head.setPointerCapture(e.pointerId); } catch (err) {}
  });

  head.addEventListener('pointermove', e => {
    if (!dragState || e.pointerId !== dragState.id) return;
    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.hypot(dx, dy) < 4) return;
    if (!dragState.moved) {
      dragState.moved = true;
      panel.classList.add('dragged', 'dragging');
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
    }
    const maxL = Math.max(8, window.innerWidth - dragState.width - 8);
    const maxT = Math.max(8, window.innerHeight - dragState.height - 8);
    const left = Math.min(Math.max(8, dragState.origLeft + dx), maxL);
    const top = Math.min(Math.max(8, dragState.origTop + dy), maxT);
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  });

  function endDrag(e) {
    if (!dragState || e.pointerId !== dragState.id) return;
    panel.classList.remove('dragging');
    try { head.releasePointerCapture(e.pointerId); } catch (err) {}
    dragState = null;
  }
  head.addEventListener('pointerup', endDrag);
  head.addEventListener('pointercancel', endDrag);
  head.addEventListener('dblclick', e => {
    if (e.target && e.target.closest('button, .bot-icon-btn')) return;
    botApplyDock(true);
    if (typeof showToast === 'function') showToast('已重置 Ahbi 停靠位置');
  });
})();

function handleHash() {
  const h = location.hash.replace(/^#/, '');
  if (!h.startsWith('cpe56/') && typeof leaveWorkspace === 'function') leaveWorkspace();
  if (h !== 'drill' && typeof stopDrillTimerOnly === 'function') stopDrillTimerOnly();
  if (h.startsWith('problem/')) openProblem(decodeURIComponent(h.slice(8)));
  else if (h.startsWith('cpe56/')) openCpe56Problem(decodeURIComponent(h.slice(6)));
  else if (h.startsWith('concept/')) openConcept(decodeURIComponent(h.slice(8)));
  else if (['problems', 'drill', 'concepts', 'cheat', 'roadmap'].includes(h)) {
    currentTab = h; setNavActive(h); renderMain();
  } else {
    renderMain();
  }
  botApplyDock(false);
}
window.addEventListener('hashchange', handleHash);
window.addEventListener('resize', () => botApplyDock(false));
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const pdfM = document.getElementById('pdfModal');
  if (pdfM && pdfM.classList.contains('open') && typeof closePdfModal === 'function') {
    closePdfModal();
    return;
  }
  const acct = document.getElementById('accountModal');
  if (acct && acct.classList.contains('open') && typeof closeAccountModal === 'function') {
    closeAccountModal();
    return;
  }
  const pwa = document.getElementById('pwaModal');
  if (pwa && pwa.classList.contains('open') && typeof closePwaGuideModal === 'function') {
    closePwaGuideModal();
    return;
  }
  const dr = document.getElementById('cheatDrawer');
  if (dr && dr.classList.contains('open') && typeof closeCheatDrawer === 'function') {
    closeCheatDrawer();
    return;
  }
  const bp = document.getElementById('botPanel');
  if (bp && bp.classList.contains('open')) toggleBot();
});
window.addEventListener('scroll', () => {
  const btn = document.getElementById('topFab');
  if (btn) btn.classList.toggle('show', window.scrollY > 360);
}, { passive: true });
handleHash();
