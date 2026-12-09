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
      { label: '看速查與踩坑紀錄', fn: () => { cheatSub = 'pitfalls'; switchTab('cheat'); } }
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
  } else if (act === 'report') {
    if (!aiGetKey()) {
      addBotMsg('整理進度回報需要先在右上角設定填入 Gemini API key。', [
        { label: '打開設定', fn: () => aiToggleSettings(true), keep: true }
      ]);
      return;
    }
    if (aiBusy) {
      showToast('Ahbi 還在回覆中，稍等一下');
      return;
    }
    if (!aiHistory.length) {
      addBotMsg('目前還沒有對話紀錄，練完幾題再按「進度回報」，我會幫你整理成給 agy 的同步清單。');
      return;
    }
    const now = new Date();
    const todayFmt = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
    const reportQ = `請根據我們這次的完整對話紀錄，幫我整理一份「給 agy 的 CPE 56 進度回報清單」（今天日期：${todayFmt}），請嚴格依照標準 5 大區塊格式輸出（AC 題目清單含 cpe56xxx 與 UVa 題號、新觀念與語法、個人踩坑紀錄、含逐行中文註解的 AC 程式碼存檔、備註），方便我直接複製貼給 agy 同步更新 Wiki！`;
    aiAsk(reportQ, { fullHistory: true, copyBtn: true });
  } else if (act === 'tour') {
    addBotMsg(
      `<strong>工作台速覽：</strong><br>` +
      `• <strong>題庫</strong>：56 題分 14 主題，站內看片＋即時判題。<br>` +
      `• <strong>雙模 Judge</strong>：本機走 <code>g++</code>，外出自動切雲端編譯。<br>` +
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
    addBotMsg('CodingPass 下載與使用說明放在「速查 → CPE56 & CodingPass」裡：', [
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
    addBotMsg('考場須知與瘋狂程設提醒在「速查」分頁第一項：', [
      { label: '打開考場須知', fn: () => { cheatSub = 'exam'; switchTab('cheat'); } }
    ]);
    return;
  }
  if (ql.includes('起手') || ql.includes('雷') || ql.includes('速查') || ql.includes('坑')) {
    addBotMsg('起手式與個人踩坑紀錄都在「速查」分頁裡：', [
      { label: '極簡起手式', fn: () => { cheatSub = 'cheat'; switchTab('cheat'); } },
      { label: '踩坑紀錄', fn: () => { cheatSub = 'pitfalls'; switchTab('cheat'); } }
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
  '8. 程式碼放 ```cpp 區塊；數學符號優先用 Unicode（×、≤、≥、→、π），避免複雜 LaTeX。',
  '9. 當使用者要求「整理進度回報」或「整理當前對話紀錄給 agy」時，從完整對話提取所有練過題目，嚴格使用以下 5 大區塊格式輸出：',
  '   📋 給 agy 的 CPE 56 進度更新（YYYY/MM/DD）',
  '   1. 本次題目狀態更新：列出每題「cpe56xxx / UVa xxxxx 題目名稱」並標註【已 AC】或【練習中】',
  '   2. 新學到的觀念與 C++ 語法（補進概念卡／語法字典）',
  '   3. 個人踩坑與避雷紀錄（補進考前雷區表）',
  '   4. 本次 AC 程式碼存檔（每題附上「逐行中文白話註解」的精簡 C++ ```cpp 區塊）',
  '   5. 其他備註／下次想練的題目'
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
  if (p.isOwner) return '子齊';
  return p.name || (p.email ? p.email.split('@')[0] : '');
}

function aiBuildSystem() {
  const p = ahbiUserProfile();
  let who = '';
  if (p && p.isOwner) {
    who = '【使用者身分】目前登入的是網站主人 zikii647（劉子齊），可以稱呼他「子齊」。';
  } else if (p) {
    const n = ahbiUserName();
    who = `【使用者身分】目前登入的是「${n}」（Google 帳號名稱），稱呼對方時用「${n}」；對方不是網站主人，絕對不要叫他「子齊」或其他名字。`;
  } else {
    who = '【使用者身分】使用者目前沒有登入，你不知道對方的名字：不要猜或編造名字，也不要叫對方「子齊」，直接用「你」稱呼即可。';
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
  if (DATA.pitfalls && DATA.pitfalls.length) {
    ctx += '■ 使用者的個人踩坑與弱點紀錄：\n' + DATA.pitfalls.map(x =>
      `- ${x.problem}：${aiHtmlToText(x.mistake)} ➔ ${aiHtmlToText(x.tip)}`).join('\n') + '\n\n';
  }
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
        if (opts.copyBtn && full) {
          const row = document.createElement('div');
          row.className = 'bot-links';
          const cp = document.createElement('button');
          cp.className = 'bot-link-btn';
          cp.textContent = '複製回報（貼給 agy）';
          cp.onclick = () => {
            const cpFn = typeof copyTextSafe === 'function' ? copyTextSafe : (t => navigator.clipboard.writeText(t));
            cpFn(full).then(() => {
              cp.textContent = '已複製';
              showToast('已複製進度回報清單');
              setTimeout(() => { cp.textContent = '複製回報（貼給 agy）'; }, 1800);
            });
          };
          row.appendChild(cp);
          body.appendChild(row);
        }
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

// ===== 頂部跑道小雪納瑞 =====
(function initPet() {
  const lane = document.getElementById('petLane');
  const pet = document.getElementById('pet');
  const flip = document.getElementById('petFlip');
  const bubble = document.getElementById('petBubble');
  if (!lane || !pet) return;

  const W = 78, SPEED = 48, SLEEP_AFTER = 45000;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IDLE_MSGS = ['汪！今天也練一題吧 🐾', '試著切到「註解骨架」盲寫！', '記得喝口水', '寫卡住就先拆題 3 問'];
  const BARK_MSGS = ['汪！🐾', '汪汪～'];

  let x = Math.max(0, lane.clientWidth * 0.25), dir = 1;
  let state = reduce ? 'sit' : 'run';
  let until = performance.now() + 5000;
  let last = performance.now();
  let lastActive = Date.now();
  let bubbleTimer = null;
  let bubbleW = 120;
  let rafId = null;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop() {
    if (rafId !== null || document.hidden || reduce || !lane.clientWidth) return;
    last = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function setState(s, ms) {
    state = s;
    until = performance.now() + (ms || 0);
    pet.classList.remove('run', 'sit', 'sleep', 'jump');
    pet.classList.add(s);
  }

  function say(text, ms) {
    if (!lane.clientWidth) return;
    bubble.textContent = text;
    bubble.classList.add('show');
    bubbleW = bubble.offsetWidth || 120;
    placeBubble();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms || 2400);
  }

  function placeBubble() {
    const laneW = lane.clientWidth;
    const left = Math.min(Math.max(0, x + W / 2 - bubbleW / 2), Math.max(0, laneW - bubbleW));
    bubble.style.left = left + 'px';
  }

  function render() {
    pet.style.transform = `translateX(${x}px)`;
    flip.style.transform = `scaleX(${dir})`;
    if (bubble.classList.contains('show')) placeBubble();
  }

  function wake(silent) {
    lastActive = Date.now();
    if (state === 'sleep') {
      setState('sit', 1200);
      if (!silent) say('汪，醒來了 🐾', 1600);
    }
  }

  function tick(now) {
    rafId = null;
    if (document.hidden || reduce) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const laneW = lane.clientWidth;
    if (!laneW) return;
    const maxX = Math.max(0, laneW - W);

    if (state !== 'sleep' && Date.now() - lastActive > SLEEP_AFTER) {
      setState('sleep', 0);
    }

    if (state === 'run' && !reduce) {
      x += dir * SPEED * dt;
      if (x <= 0) { x = 0; dir = 1; }
      if (x >= maxX) { x = maxX; dir = -1; }
      if (now >= until) {
        setState('sit', rand(2600, 4800));
        if (Math.random() < 0.3) say(pick(IDLE_MSGS), 2200);
      }
    } else if (state === 'sit') {
      if (now >= until && !reduce) {
        if (Math.random() < 0.5) dir = -dir;
        setState('run', rand(4500, 9000));
      }
    } else if (state === 'jump') {
      if (now >= until) setState('sit', 1500);
    }
    if (x > maxX) x = maxX;
    render();
    rafId = requestAnimationFrame(tick);
  }

  pet.addEventListener('click', () => {
    lastActive = Date.now();
    setState('jump', 650);
    say(pick(BARK_MSGS), 1500);
    const panel = document.getElementById('botPanel');
    if (panel && !panel.classList.contains('open')) toggleBot();
  });

  ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(ev =>
    window.addEventListener(ev, () => wake(true), { passive: true })
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });
  window.addEventListener('resize', () => {
    render();
    if (!document.hidden && lane.clientWidth > 0) startLoop();
  });

  setState(state, 5000);
  render();
  startLoop();
  setTimeout(() => say('汪！CPE 56 一起加油 🐾', 2400), 900);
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
