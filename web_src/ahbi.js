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
const BOT_SIZE_STORE = 'ahbi_bot_size_v1';
const BOT_VIEWPORT_PAD = 12;
const BOT_DOCK_SIDE_GAP = 20;
const BOT_DOCK_BOTTOM_GAP = 88;

function botGetSidePref() {
  try { return localStorage.getItem(BOT_SIDE_STORE) || 'auto'; } catch (e) { return 'auto'; }
}

function botGetSavedSize() {
  try {
    const raw = JSON.parse(localStorage.getItem(BOT_SIZE_STORE) || 'null');
    if (raw && Number.isFinite(raw.w) && Number.isFinite(raw.h)) {
      return { w: raw.w, h: raw.h };
    }
  } catch (e) {}
  return null;
}

function botClearInlineLayout(panel) {
  if (!panel) return;
  panel.classList.remove('dragged', 'dragging', 'resizing');
  panel.style.left = '';
  panel.style.top = '';
  panel.style.right = '';
  panel.style.bottom = '';
  panel.style.width = '';
  panel.style.height = '';
  panel.style.maxWidth = '';
  panel.style.maxHeight = '';
}

function botGetBounds(panel) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDragged = !!(panel && panel.classList.contains('dragged'));
  if (isDragged) {
    return {
      pad: BOT_VIEWPORT_PAD,
      maxW: Math.max(280, vw - BOT_VIEWPORT_PAD * 2),
      maxH: Math.max(240, vh - BOT_VIEWPORT_PAD * 2)
    };
  }
  return {
    pad: BOT_VIEWPORT_PAD,
    maxW: Math.max(280, vw - BOT_DOCK_SIDE_GAP * 2),
    maxH: Math.max(240, vh - BOT_DOCK_BOTTOM_GAP - BOT_VIEWPORT_PAD)
  };
}

function botClampDraggedPosition(panel) {
  if (!panel || !panel.classList.contains('dragged')) return;
  if (window.innerWidth < 768 || panel.classList.contains('expanded')) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = BOT_VIEWPORT_PAD;
  const maxW = Math.max(280, vw - pad * 2);
  const maxH = Math.max(240, vh - pad * 2);

  const rect = panel.getBoundingClientRect();
  const curW = parseFloat(panel.style.width) || rect.width || 400;
  const curH = parseFloat(panel.style.height) || rect.height || 480;
  const w = Math.round(Math.min(maxW, Math.max(Math.min(320, maxW), curW)));
  const h = Math.round(Math.min(maxH, Math.max(Math.min(300, maxH), curH)));

  const curLeft = Number.isFinite(parseFloat(panel.style.left)) ? parseFloat(panel.style.left) : rect.left;
  const curTop = Number.isFinite(parseFloat(panel.style.top)) ? parseFloat(panel.style.top) : rect.top;
  const maxL = Math.max(pad, vw - w - pad);
  const maxT = Math.max(pad, vh - h - pad);
  const left = Math.round(Math.min(Math.max(pad, curLeft), maxL));
  const top = Math.round(Math.min(Math.max(pad, curTop), maxT));

  panel.style.right = 'auto';
  panel.style.bottom = 'auto';
  panel.style.width = w + 'px';
  panel.style.height = h + 'px';
  panel.style.maxWidth = maxW + 'px';
  panel.style.maxHeight = maxH + 'px';
  panel.style.left = left + 'px';
  panel.style.top = top + 'px';
}

function botApplySavedSize(panel) {
  if (!panel) return;
  if (window.innerWidth < 768) {
    botClearInlineLayout(panel);
    return;
  }
  if (panel.classList.contains('expanded')) {
    panel.style.width = '';
    panel.style.height = '';
    panel.style.maxWidth = '';
    panel.style.maxHeight = '';
    return;
  }
  const { maxW, maxH } = botGetBounds(panel);
  const sz = botGetSavedSize();
  if (!sz) {
    panel.style.width = '';
    panel.style.height = '';
    panel.style.maxWidth = maxW + 'px';
    panel.style.maxHeight = maxH + 'px';
    if (panel.classList.contains('dragged')) botClampDraggedPosition(panel);
    return;
  }
  const minW = Math.min(320, maxW);
  const minH = Math.min(300, maxH);
  const w = Math.round(Math.min(maxW, Math.max(minW, sz.w)));
  const h = Math.round(Math.min(maxH, Math.max(minH, sz.h)));
  panel.style.width = w + 'px';
  panel.style.height = h + 'px';
  panel.style.maxWidth = maxW + 'px';
  panel.style.maxHeight = maxH + 'px';
  if (panel.classList.contains('dragged')) {
    botClampDraggedPosition(panel);
  }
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
  let wantLeft = false;
  if (pref === 'left') wantLeft = true;
  else wantLeft = false;

  if (!panel.classList.contains('dragged')) {
    panel.classList.toggle('dock-left', wantLeft);
  }
  botApplySavedSize(panel);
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
  if (typeof window.isWsPureModeActive === 'function' && window.isWsPureModeActive()) {
    if (typeof showToast === 'function') showToast('純淨模式進行中，Ahbi 已暫時隱藏');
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
        : `輸入題號、中文關鍵字（如 <code>cpe56021</code>、<code>螞蟻棋盤</code>、<code>BFS</code>）或 <code>地雷</code>／<code>提示</code> 即可查詢；右上齒輪填入 AI API key（支援 Gemini／Claude／GPT）可啟用陪讀。`)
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
      addBotMsg('CPE 56 已經全部 AC 了！到實戰分頁維持紅黃燈複習即可 🐾');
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
    const curC56 = ahbiGetCurrentCpe56();
    if (curC56 && ((curC56.pitfalls && curC56.pitfalls.length) || (curC56.knowledge && curC56.knowledge.io_spec))) {
      showOfflinePitfalls(curC56.code);
      return;
    }
    const tip = CPE_TIPS[tipIdx % CPE_TIPS.length];
    tipIdx++;
    addBotMsg(`<strong>考場提醒：</strong><br>${tip}`, [
      { label: '看極簡起手式', fn: () => { cheatSub = 'cheat'; switchTab('cheat'); } }
    ]);
  } else if (act === 'bug') {
    const curC56 = ahbiGetCurrentCpe56();
    const curEd = document.getElementById('wsCodeEditor');
    const hasDraft = !!(curC56 && curEd && curEd.value.trim() && (typeof CPP_STARTER_TEMPLATE === 'undefined' || curEd.value.trim() !== CPP_STARTER_TEMPLATE.trim()));
    if (!aiGetKey()) {
      if (curC56) {
        showOfflinePitfalls(curC56.code);
        return;
      }
      addBotMsg('線上逐行抓 bug 需要先在右上角設定填入 AI API key（Gemini／Claude／GPT）；離線時可輸入題號查看本題易錯地雷。', [
        { label: '打開設定', fn: () => aiToggleSettings(true), keep: true }
      ]);
      return;
    }
    const inp = document.getElementById('botInput');
    const mProb = location.hash.match(/^#problem\/(.+)$/);
    const p = mProb ? getProblemBySlug(decodeURIComponent(mProb[1])) : null;
    const tag = p ? `${p.cpe56 || ''} / UVa ${p.uva}` : (curC56 ? `${curC56.code} / UVa ${curC56.uva}` : '題號：');
    if (hasDraft) {
      inp.value = `幫我檢查目前編輯器裡這份 ${tag} 的程式碼哪裡有 bug 或邊界漏洞（先別直接給完整答案）。`;
      aiAutoGrow();
      inp.focus();
      addBotMsg(`已偵測到你正在編輯 <strong>${escapeHtml(curC56.code)}</strong>，直接按送出即可（Ahbi 會自動讀取編輯器草稿與最近判題結果，不用手動複製貼上）。`);
      return;
    }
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
      `• <strong>實戰</strong>：盲寫抽考（註解骨架半提示）、10 秒閃卡與限時模擬考。`,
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
    addBotMsg('盲寫抽考、10 秒閃卡與限時模擬考都在「實戰」分頁裡！', [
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
        { label: '14 主題進度熱力圖', fn: () => { roadSub = 'cpe56_map'; switchTab('roadmap'); } },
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

  const curC56 = ahbiGetCurrentCpe56();
  if (curC56 && /(地雷|易錯|陷阱|邊界|規格|注意|格式|坑)/.test(q) && q.length <= 24) {
    showOfflinePitfalls(curC56.code);
    return;
  }
  if (curC56 && /(提示|思路|怎麼寫|怎麼解|卡住|拆題)/.test(q) && q.length <= 24) {
    showOfflineHint(curC56.code, 0);
    return;
  }

  const ranked56 = aiRankCpe56Problems(q, 5);
  const hit56 = ranked56.map(x => x.c56);
  const hitConcepts = (DATA.concepts || []).filter(c =>
    `${c.title} ${(c.tags || []).join(' ')}`.toLowerCase().includes(ql) ||
    (c.tags || []).some(t => String(t).length >= 2 && ql.includes(String(t).toLowerCase()))
  ).slice(0, 2);
  const hitSyntax = aiMatchSyntaxItems(q, ql).slice(0, 2);

  if (hit56.length || hitConcepts.length || hitSyntax.length) {
    if (hit56.length === 1 && /(地雷|易錯|陷阱|邊界|提示|思路|拆題)/.test(q)) {
      if (/(提示|思路|拆題)/.test(q)) showOfflineHint(hit56[0].code, 0);
      else showOfflinePitfalls(hit56[0].code);
      return;
    }
    const links = [];
    hit56.slice(0, 4).forEach(p => {
      links.push({ label: `${p.code} (${p.uva}) ${p.title}`, fn: () => openCpe56Problem(p.code) });
    });
    if (hit56.length >= 1) {
      const top = hit56[0];
      links.push({ label: `看 ${top.code} 易錯地雷`, fn: () => showOfflinePitfalls(top.code), keep: true });
      links.push({ label: `${top.code} 階段提示`, fn: () => showOfflineHint(top.code, 0), keep: true });
    }
    hitConcepts.forEach(c => links.push({ label: c.title.split('（')[0], fn: () => openConcept(c.slug) }));
    let summaryHtml = '找到相關結果：';
    if (hit56.length) {
      const top = hit56[0];
      const core = top.knowledge && top.knowledge.core_pattern ? `<br><span style="color:var(--muted);font-size:12px;">最相符：<strong>${escapeHtml(top.code)}</strong>（${escapeHtml(top.category)}）— ${escapeHtml(top.knowledge.core_pattern)}</span>` : '';
      summaryHtml += core;
    }
    if (hitSyntax.length) {
      summaryHtml += '<br>' + hitSyntax.map(it =>
        `<span style="font-size:12px;color:var(--muted);">📘 語法 <strong>${escapeHtml(it.title_raw)}</strong>：${escapeHtml(it.plain.slice(0, 90))}${it.plain.length > 90 ? '…' : ''}</span>`
      ).join('<br>');
      const firstRef = hitSyntax.find(it => it.cppref_path);
      if (firstRef) {
        summaryHtml += `<br><span style="font-size:12px;color:var(--accent);">考場忘了可去 cppreference 的 <code>${escapeHtml(firstRef.cppref_path)}</code> 找 Example。</span>`;
      }
    }
    addBotMsg(summaryHtml, links.slice(0, 7));
  } else {
    addBotMsg(`找不到跟「${escapeHtml(q)}」相符的內容，可以輸入題號（如 <code>cpe56021</code>、<code>12289</code>）、中文關鍵字（如 <code>螞蟻棋盤</code>、<code>BFS</code>、<code>閏年</code>、<code>stringstream</code>），或在題目頁輸入 <code>地雷</code>／<code>提示</code>。`);
  }
}

function ahbiGetCurrentCpe56() {
  const list = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const h56 = location.hash.match(/^#cpe56\/(.+)$/);
  if (h56) {
    const found = list.find(x => x.code === decodeURIComponent(h56[1]));
    if (found) return found;
  }
  const hp = location.hash.match(/^#problem\/(.+)$/);
  if (hp) {
    const p = getProblemBySlug(decodeURIComponent(hp[1]));
    if (p) return list.find(x => x.code === p.cpe56 || String(x.uva) === String(p.uva)) || null;
  }
  if (typeof currentTab !== 'undefined' && currentTab === 'drill') {
    if (typeof drillSub !== 'undefined' && drillSub === 'drill' && Array.isArray(drillQueue) && drillQueue[drillIdx]) {
      const slug = drillQueue[drillIdx].slug;
      const found = list.find(x => x.problem_slug === slug);
      if (found) return found;
    } else if (typeof drillSub !== 'undefined' && drillSub === 'flash' && typeof getFlashDeck === 'function') {
      const deck = getFlashDeck();
      if (deck[flashIdx]) {
        return list.find(x => x.code === deck[flashIdx].cpe56 || String(x.uva) === String(deck[flashIdx].uva)) || null;
      }
    }
  }
  return null;
}

function showOfflinePitfalls(code) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code);
  if (!c56) return;
  const k = c56.knowledge || {};
  const pf = Array.isArray(c56.pitfalls) ? c56.pitfalls : [];
  const ioHtml = k.io_spec ? `<div style="margin:4px 0 6px;font-size:12.5px;color:var(--muted);"><strong>I/O 規格：</strong>${escapeHtml(k.io_spec)}</div>` : '';
  const listHtml = pf.length
    ? `<ul style="margin:4px 0 6px 18px;padding:0;font-size:12.5px;">${pf.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`
    : '<div style="font-size:12.5px;color:var(--muted);">尚無專屬易錯標籤。</div>';
  addBotMsg(
    `<strong>🐾 ${escapeHtml(c56.code)} / UVa ${escapeHtml(c56.uva)} 易錯地雷</strong>${ioHtml}${listHtml}`,
    [
      { label: '階段 1 不劇透提示', fn: () => showOfflineHint(c56.code, 0), keep: true },
      { label: `打開 ${c56.code}`, fn: () => openCpe56Problem(c56.code) }
    ]
  );
}

function showOfflineHint(code, stage) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code);
  if (!c56) return;
  const hints = (c56.knowledge && Array.isArray(c56.knowledge.hints)) ? c56.knowledge.hints : [];
  if (!hints.length) {
    addBotMsg(`<strong>${escapeHtml(c56.code)}</strong> 尚無階段提示，可直接展開工作台的「階段 1｜精簡邏輯骨架」。`, [
      { label: `打開 ${c56.code}`, fn: () => openCpe56Problem(c56.code) }
    ]);
    return;
  }
  const idx = Math.max(0, Math.min(hints.length - 1, Number(stage) || 0));
  const btns = [];
  if (idx + 1 < hints.length) {
    btns.push({ label: `看階段 ${idx + 2} 提示`, fn: () => showOfflineHint(c56.code, idx + 1), keep: true });
  }
  btns.push({ label: '看本題易錯地雷', fn: () => showOfflinePitfalls(c56.code), keep: true });
  btns.push({ label: `打開 ${c56.code}`, fn: () => openCpe56Problem(c56.code) });
  addBotMsg(
    `<strong>🐾 ${escapeHtml(c56.code)} 漸進提示（${idx + 1}/${hints.length}）</strong><br>${aiInl(hints[idx])}`,
    btns
  );
}

// ===== Ahbi AI 陪讀（自備 API key，純前端呼叫：Gemini / Claude / GPT）=====
const AI_PROVIDER_STORE = 'ahbi_ai_provider_v1';
const AI_KEY_STORE = 'ahbi_ai_key_v1';
const AI_MODEL_STORE = 'ahbi_ai_model_v1';
const AI_THINK_STORE = 'ahbi_ai_think_v1';
const AI_OPENAI_BASE_STORE = 'ahbi_ai_openai_base_v1';
const AI_CHAT_STORE = 'ahbi_ai_chat_v1';
const AI_DEFAULT_PROVIDER = 'gemini';
const AI_DEFAULT_THINK = 'medium';
const AI_OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

const AI_PROVIDERS = {
  gemini: {
    name: 'Google Gemini',
    shortName: 'Google',
    keyStore: AI_KEY_STORE,
    modelStore: AI_MODEL_STORE,
    keyPlaceholder: '貼上 AIza... 開頭的 Gemini key',
    defaultModel: 'gemini-helium',
    signupUrl: 'https://aistudio.google.com/apikey',
    signupText: 'aistudio.google.com/apikey',
    noteHtml: '僅存本機瀏覽器 localStorage，僅傳送給 Google；留空維持離線查詢模式。',
    models: [
      { id: 'gemini-helium',         label: 'gemini-helium · 推薦主力',       tier: '免費層', tierKind: 'free', levels: ['minimal', 'low', 'medium', 'high', 'xhigh'], def: 'high' },
      { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite · 最快最省', tier: '免費層', tierKind: 'free', levels: ['minimal', 'low', 'medium', 'high'],          def: 'minimal' },
      { id: 'gemini-4-hydrogen',     label: 'gemini-4-hydrogen · 舊版基準',   tier: '免費層', tierKind: 'free', levels: ['low', 'medium', 'high', 'xhigh'],            def: 'high' },
      { id: 'gemini-4-neon',         label: 'gemini-4-neon · 高階推理',       tier: '付費 API', tierKind: 'paid', levels: ['low', 'medium', 'high', 'xhigh'],          def: 'high' },
    ],
  },
  claude: {
    name: 'Anthropic Claude',
    shortName: 'Anthropic',
    keyStore: 'ahbi_ai_key_claude_v1',
    modelStore: 'ahbi_ai_model_claude_v1',
    keyPlaceholder: '貼上 sk-ant-... 開頭的 Anthropic key',
    defaultModel: 'claude-sonnet-5-5',
    signupUrl: 'https://console.anthropic.com/settings/keys',
    signupText: 'console.anthropic.com/settings/keys',
    noteHtml: '支援官方瀏覽器直連（需儲值額度）；key 僅存本機瀏覽器，僅傳送給 Anthropic。',
    models: [
      { id: 'claude-sonnet-5-5', label: 'claude-sonnet-5-5 · 推薦主力', tier: '付費 API', tierKind: 'paid', levels: ['low', 'medium', 'high', 'xhigh'], def: 'high' },
      { id: 'claude-haiku-5-5',  label: 'claude-haiku-5-5 · 最快省額度', tier: '付費 API', tierKind: 'paid', levels: ['low', 'medium', 'high', 'xhigh'], def: 'medium' },
      { id: 'claude-opus-5-5',   label: 'claude-opus-5-5 · 深度推理',   tier: '付費 API', tierKind: 'paid', levels: ['low', 'medium', 'high', 'xhigh'], def: 'medium' },
    ],
  },
  openai: {
    name: 'OpenAI GPT',
    shortName: 'OpenRouter / OpenAI',
    keyStore: 'ahbi_ai_key_openai_v1',
    modelStore: 'ahbi_ai_model_openai_v1',
    keyPlaceholder: '貼上 sk-or-v1-...（OpenRouter）或代理 key',
    defaultModel: 'openai/gpt-6.2-sol',
    signupUrl: 'https://openrouter.ai/keys',
    signupText: 'openrouter.ai/keys',
    noteHtml: '預設經 OpenRouter 瀏覽器直連 GPT-6（或展開上方填自架代理）；key 僅存本機。',
    models: [
      { id: 'openai/gpt-6.2-sol',   label: 'GPT-6.2 Sol · 推薦主力', tier: 'OpenRouter', tierKind: 'paid', levels: ['minimal', 'low', 'medium', 'high', 'xhigh'], def: 'medium' },
      { id: 'openai/gpt-6-luna',    label: 'GPT-6 Luna · 最快最省',  tier: 'OpenRouter', tierKind: 'paid', levels: ['minimal', 'low', 'medium', 'high'],          def: 'low' },
      { id: 'openai/gpt-6.3-astra', label: 'GPT-6.3 Astra · 旗艦推理', tier: 'OpenRouter', tierKind: 'paid', levels: ['low', 'medium', 'high', 'xhigh'],          def: 'high' },
    ],
  },
};

const AI_MODEL_META = (() => {
  const map = {};
  Object.keys(AI_PROVIDERS).forEach(pid => {
    AI_PROVIDERS[pid].models.forEach(m => {
      map[m.id] = { provider: pid, levels: m.levels, def: m.def, label: m.label, tier: m.tier || '', tierKind: m.tierKind || '' };
    });
  });
  return map;
})();
const AI_THINK_LABELS = {
  auto: '自動',
  minimal: '極簡',
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '極高',
};
const AI_THINK_HINTS = {
  minimal: '最快省額度（不適合長推導）',
  low: '快速抽考／語法問答',
  medium: '日常拆題／抓 bug 推薦',
  high: '深度推理／複雜邊界',
  xhigh: '最深推理（耗時較久）',
};
const AI_SYSTEM = [
  '你是「Ahbi」，黑銀色迷你雪納瑞，使用者的 CPE 陪讀管家。自稱一律叫「Ahbi」，不要叫「智能 Ahbi」。',
  '使用者目前全新從零備戰 2027 年新制「CPE 56 題庫」，正式場次為 2027-03-23（報名 2027-03-09 14:25 ~ 03-19 18:00）與 2027-05-25（報名 2027-05-11 14:25 ~ 05-21 18:00），以 C++ 作答。',
  '回答規則：',
  '1. 一律使用繁體中文（台灣用語），簡潔有力、先講結論。禁止冗長寒暄、複述題目、空泛加油或收尾廢話；以短句條列為主，手機一眼掃完。「汪」或 🐾 最多偶爾點綴，不搶重點。',
  '2. 【嚴格鎖定本站題目範本（最高教學原則）】只要【網站資料】裡出現該題的【本題 Ingest 教學規格】、【本站題目筆記】或【本站唯一標準範本程式碼】，你的一切拆題思路、步驟引導、提示與參考解答都「必須 100% 依照該範本」的演算法、步驟拆分、資料結構與短變數命名（含英文原字說明），讓使用者的認知跟網站的「中文註解骨架」與「參考解答」完全一致！嚴禁另創不同解法或炫技語法（例如 auto、rbegin()、lambda、? :、size_t、string::npos、scanf/printf、單行壓縮）；只有在使用者主動問「有沒有別的解法」時才補充並標註「範本以外補充」。',
  '3. 【依據站內 Ingest 資料精準教學】優先根據【網站資料】中的全 56 題知識索引、本題 I/O 與邊界規格、常見 Bug 診斷表、本站白話語法字典與極簡起手式回答；跨題詢問（如「哪幾題考 BFS」「日期題格式怎麼分」）務必直接對照全 56 題索引精確列出題號與差異；資料沒寫到的可補充並標註「Wiki 裡沒寫到」，不確定就老實說，不編造。',
  '4. 【3 階漸進不劇透引導與精簡篇幅】一般問答控制在 3～6 行；問語法給「1 句說明＋極簡範例（對齊白話語法字典）」，且回答 C++ 語法問題時，結尾務必順手附一句「考場忘了可去 cppreference 的 `[路徑]` 找 Example」（優先採用【本站白話語法字典】提供的離線路徑，例如 `Algorithms > Sorting > sort`）。當使用者說「卡住了／給提示／不知道怎麼開始」時，優先依【本題 Ingest 教學規格】從階段 1（I/O 與題意確認）或階段 2（核心思路提問）循序引導，並在結尾簡短提示可說「下一階提示」，不直接暴雷整份程式碼。講解完整拆題固定用精簡三段：「① 題意 1 句 ② 拆題 3 點（輸入外框／核心做法／地雷）③ 對齊本站範本的骨架步驟」。未要求完整答案前，只給骨架不直接貼整份程式碼。',
  '5. 【隱藏測資保護與個人化提醒】可參考【隱藏測資考點】與測資內容來精準判斷使用者會卡在哪種邊界（或構造同類極小反例），但預設不可整組貼出隱藏測資原始檔。若【使用者個人學習狀態】附帶「目前工作台編輯器草稿」或「最近判題結果」，使用者問「我這樣寫對嗎／錯在哪」時直接依草稿診斷，不要求重貼；若該題有「個人易錯便利貼」或歷史常犯錯因與本題相關，可在末尾 1 句順帶提醒。',
  '6. C++ 風格（極重要）：#include <bits/stdc++.h>、using namespace std;、main 結尾不要寫 return 0;、換行用 endl；清楚分段好背優先；保留短變數名（t、cs、cnt、rem、nxt 等）並標註英文原字；避免 ? : / size_t / string::npos / auto / rbegin()。整個 ```cpp 區塊內（含 // 註解與字串字面值）絕對不可出現 open（瘋狂程設禁字），改用 first 或 flag。',
  '7. 【精簡邏輯註解鐵律】C++ 程式碼只在「變數宣告（附英文原字）、步驟分段與關鍵邏輯行」加簡潔中文 // 註解；嚴禁在 #include、using namespace std;、int main() {、單獨的 } / else { 或顯而易見的輸入行加上廢話註解。',
  '8. 【教練式 Debug 引導】幫使用者抓 bug 時固定輸出精簡三點：「① 錯在哪（行號＋原因）② 1 組反例 ③ 最小修改方向（1～2 句）」，先不直接貼整份現成解答（除非使用者明確說「直接給正確答案」）。對齊本站範本或在其原本思路內做最小修正。必檢地雷：& 打成 %、string 初始化多空白、cin >> 接 getline 漏 cin.ignore(1000, \'\\n\')、a[i+1] 沒停在 i < n - 1、queue front/pop 與 map first/second 混淆、雙層 while 括號錯位、誤用 open、每組測資未歸零、int 溢位該用 long long。',
  '9. 程式碼放 ```cpp 區塊；數學符號優先用 Unicode（×、≤、≥、→、π），避免複雜 LaTeX。'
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

function aiGetProvider() {
  const raw = (localStorage.getItem(AI_PROVIDER_STORE) || '').trim();
  return AI_PROVIDERS[raw] ? raw : AI_DEFAULT_PROVIDER;
}
function aiGetProviderCfg(provider) {
  return AI_PROVIDERS[provider || aiGetProvider()] || AI_PROVIDERS[AI_DEFAULT_PROVIDER];
}
function aiGetKey(provider) {
  const cfg = aiGetProviderCfg(provider);
  return (localStorage.getItem(cfg.keyStore) || '').trim();
}
function aiGetOpenAIBase() {
  return (localStorage.getItem(AI_OPENAI_BASE_STORE) || '').trim();
}
function aiGetModel(provider) {
  const p = provider || aiGetProvider();
  const cfg = aiGetProviderCfg(p);
  const raw = (localStorage.getItem(cfg.modelStore) || '').trim();
  if (p === 'gemini' && raw === 'gemini-4-argon') {
    try { localStorage.setItem(cfg.modelStore, 'gemini-4-neon'); } catch (e) {}
    return 'gemini-4-neon';
  }
  return cfg.models.some(m => m.id === raw) ? raw : cfg.defaultModel;
}
function aiDisplayModel(model) {
  return String(model || '').replace(/^openai\//, '');
}
function aiGetThink() {
  const raw = (localStorage.getItem(AI_THINK_STORE) || '').trim();
  return Object.prototype.hasOwnProperty.call(AI_THINK_LABELS, raw) ? raw : AI_DEFAULT_THINK;
}
function aiResolveThink(model, think) {
  const t = think || aiGetThink();
  if (t === 'auto') return 'auto';
  const meta = AI_MODEL_META[model] || AI_MODEL_META[AI_PROVIDERS[AI_DEFAULT_PROVIDER].defaultModel];
  if (meta.levels.includes(t)) return t;
  if (t === 'minimal') return meta.levels[0];
  if (t === 'xhigh') return meta.levels[meta.levels.length - 1];
  return meta.levels.includes('medium') ? 'medium' : meta.def;
}
function aiThinkShortLabel(model, think) {
  const r = aiResolveThink(model, think);
  if (r === 'auto') {
    const def = (AI_MODEL_META[model] || AI_MODEL_META[AI_PROVIDERS[AI_DEFAULT_PROVIDER].defaultModel]).def;
    return `自動(${AI_THINK_LABELS[def] || def})`;
  }
  return `${AI_THINK_LABELS[r] || r} ${r}`;
}
function aiUpdateStatusPill() {
  const pill = document.getElementById('aiSetStatus');
  const kInp = document.getElementById('aiKeyInput');
  const clearBtn = document.getElementById('aiClearKeyBtn');
  const pSel = document.getElementById('aiProviderSel');
  const provider = pSel && AI_PROVIDERS[pSel.value] ? pSel.value : aiGetProvider();
  const curVal = kInp ? kInp.value.trim() : '';
  const savedVal = aiGetKey(provider);
  const isDirty = curVal !== savedVal;
  if (pill) {
    pill.classList.toggle('is-ready', !!curVal && !isDirty);
    const span = pill.querySelector('span:last-child');
    if (span) span.textContent = curVal ? (isDirty ? '尚未儲存' : '已連線') : '離線模式';
  }
  if (clearBtn) clearBtn.disabled = !savedVal;
}
function aiSyncThinkOptions(preferredThink) {
  const mSel = document.getElementById('aiModelSel');
  const tSel = document.getElementById('aiThinkSel');
  const tSeg = document.getElementById('aiThinkSeg');
  const hint = document.getElementById('aiThinkHint');
  const tier = document.getElementById('aiModelTier');
  if (!mSel || !tSel) return;
  const pSel = document.getElementById('aiProviderSel');
  const provider = pSel && AI_PROVIDERS[pSel.value] ? pSel.value : aiGetProvider();
  const fallback = aiGetProviderCfg(provider).defaultModel;
  const model = AI_MODEL_META[mSel.value] ? mSel.value : fallback;
  const meta = AI_MODEL_META[model] || AI_MODEL_META[fallback];
  if (tier) {
    tier.textContent = meta.tier || '';
    tier.className = 'ai-field-badge' + (meta.tierKind === 'free' ? ' is-free' : meta.tierKind === 'paid' ? ' is-paid' : '');
  }
  const cur = preferredThink !== undefined ? preferredThink : tSel.value;
  const resolved = aiResolveThink(model, cur);
  tSel.value = resolved;
  if (tSeg) {
    tSeg.querySelectorAll('.ai-think-btn').forEach(btn => {
      const lv = btn.dataset.think;
      const supported = lv === 'auto' || meta.levels.includes(lv);
      btn.disabled = !supported;
      btn.classList.toggle('active', lv === resolved);
      btn.setAttribute('aria-checked', lv === resolved ? 'true' : 'false');
      btn.title = supported
        ? (lv === 'auto' ? `跟隨模型預設：${meta.def}` : `${AI_THINK_LABELS[lv]} (${lv})`)
        : '此模型不支援此檔位';
    });
  }
  if (hint) {
    hint.textContent = resolved === 'auto'
      ? `跟隨模型預設（${AI_THINK_LABELS[meta.def] || meta.def}）`
      : (AI_THINK_HINTS[resolved] || '');
  }
}
function aiSelectThink(level) {
  const tSel = document.getElementById('aiThinkSel');
  if (tSel) tSel.value = level;
  aiSyncThinkOptions(level);
}
function aiSyncProviderUI(provider, preferredModel, preferredThink) {
  const p = AI_PROVIDERS[provider] ? provider : aiGetProvider();
  const cfg = AI_PROVIDERS[p];
  const pSel = document.getElementById('aiProviderSel');
  const pSeg = document.getElementById('aiProviderSeg');
  const kInp = document.getElementById('aiKeyInput');
  const kVis = document.getElementById('aiKeyVisBtn');
  const bWrap = document.getElementById('aiBaseWrap');
  const bInp = document.getElementById('aiBaseInput');
  const mSel = document.getElementById('aiModelSel');
  const note = document.getElementById('aiSetNote');
  const link = document.getElementById('aiSignupLink');
  if (pSel) pSel.value = p;
  if (pSeg) {
    pSeg.querySelectorAll('.ai-provider-btn').forEach(btn => {
      const pid = btn.dataset.provider;
      const isActive = pid === p;
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('has-key', !!aiGetKey(pid));
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }
  if (kInp) {
    kInp.type = 'password';
    kInp.placeholder = cfg.keyPlaceholder;
    kInp.value = aiGetKey(p);
  }
  if (kVis) aiRenderKeyVisIcon(false);
  if (link) {
    link.href = cfg.signupUrl;
    link.title = cfg.signupText;
  }
  if (bWrap) {
    bWrap.hidden = p !== 'openai';
    if (p === 'openai') {
      const savedBase = aiGetOpenAIBase();
      if (bInp) bInp.value = savedBase;
      bWrap.open = !!savedBase;
    }
  }
  if (mSel) {
    mSel.innerHTML = cfg.models
      .map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.label)}</option>`)
      .join('');
    const targetModel = preferredModel && cfg.models.some(m => m.id === preferredModel)
      ? preferredModel
      : aiGetModel(p);
    mSel.value = targetModel;
  }
  if (note) note.innerHTML = cfg.noteHtml;
  aiSyncThinkOptions(preferredThink);
  aiUpdateStatusPill();
}
function aiSelectProvider(provider) {
  const tSel = document.getElementById('aiThinkSel');
  aiSyncProviderUI(provider, undefined, tSel ? tSel.value : aiGetThink());
}
function aiOnProviderChange() {
  const pSel = document.getElementById('aiProviderSel');
  aiSelectProvider(pSel ? pSel.value : aiGetProvider());
}
function aiRenderKeyVisIcon(visible) {
  const btn = document.getElementById('aiKeyVisBtn');
  if (!btn) return;
  btn.title = visible ? '隱藏 API key' : '顯示 API key';
  btn.innerHTML = visible
    ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'
    : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
}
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
    const m = aiGetModel();
    const t = aiResolveThink(m, aiGetThink());
    const tTag = t === 'auto' ? '' : ` · 思考:${AI_THINK_LABELS[t] || t}`;
    if (mood) mood.textContent = aiDisplayModel(m) + tTag;
    if (inp) inp.placeholder = '問 CPE 56 題目、語法，或貼程式碼抓 bug';
  } else {
    if (mood) mood.textContent = '離線查詢模式';
    if (inp) inp.placeholder = '輸入題號、關鍵字或「地雷／提示」';
  }
}

let _botMsgSavedScroll = null;
function aiToggleSettings(forceShow) {
  const box = document.getElementById('aiSettings');
  const panel = document.getElementById('botPanel');
  const msgs = document.getElementById('botMessages');
  if (!box) return;
  const wasShown = box.classList.contains('show');
  const show = typeof forceShow === 'boolean' ? forceShow : !wasShown;
  if (show && !wasShown && msgs) _botMsgSavedScroll = msgs.scrollTop;
  box.classList.toggle('show', show);
  if (panel) panel.classList.toggle('settings-open', show);
  if (show) {
    aiSyncProviderUI(aiGetProvider(), aiGetModel(), aiGetThink());
  } else if (wasShown && msgs && _botMsgSavedScroll !== null) {
    msgs.scrollTop = _botMsgSavedScroll;
    _botMsgSavedScroll = null;
  }
}
function aiToggleKeyVisible() {
  const k = document.getElementById('aiKeyInput');
  if (!k) return;
  const visible = k.type === 'password';
  k.type = visible ? 'text' : 'password';
  aiRenderKeyVisIcon(visible);
}
function aiSaveSettings() {
  const pSel = document.getElementById('aiProviderSel');
  const provider = pSel && AI_PROVIDERS[pSel.value] ? pSel.value : aiGetProvider();
  const cfg = AI_PROVIDERS[provider];
  const key = document.getElementById('aiKeyInput').value.trim();
  const model = document.getElementById('aiModelSel').value;
  const tSel = document.getElementById('aiThinkSel');
  const think = aiResolveThink(model, tSel ? tSel.value : aiGetThink());
  try {
    localStorage.setItem(AI_PROVIDER_STORE, provider);
    localStorage.setItem(cfg.modelStore, model);
    localStorage.setItem(AI_THINK_STORE, think);
    if (provider === 'openai') {
      const bInp = document.getElementById('aiBaseInput');
      const base = bInp ? bInp.value.trim().replace(/\/+$/, '') : '';
      if (base) localStorage.setItem(AI_OPENAI_BASE_STORE, base);
      else localStorage.removeItem(AI_OPENAI_BASE_STORE);
    }
    if (key) localStorage.setItem(cfg.keyStore, key);
    else localStorage.removeItem(cfg.keyStore);
  } catch (e) {}
  aiToggleSettings(false);
  aiUpdateMood();
  addBotMsg(key
    ? `已啟用線上陪讀（${escapeHtml(cfg.name)} · ${escapeHtml(aiDisplayModel(model))}｜思考：${escapeHtml(aiThinkShortLabel(model, think))}），可以直接問題或貼程式碼抓 bug 🐾`
    : `尚未填寫 ${escapeHtml(cfg.name)} key，維持離線查詢模式。`);
}
function aiClearKey() {
  const pSel = document.getElementById('aiProviderSel');
  const provider = pSel && AI_PROVIDERS[pSel.value] ? pSel.value : aiGetProvider();
  const cfg = AI_PROVIDERS[provider];
  try { localStorage.removeItem(cfg.keyStore); } catch (e) {}
  document.getElementById('aiKeyInput').value = '';
  aiSyncProviderUI(provider);
  aiUpdateMood();
  showToast(`已從這台裝置刪除 ${cfg.name} API key`);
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
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s](?:[^*]*?[^*\s])?)\*(?!\*)/g, '$1<em>$2</em>');
  codes.forEach((c, i) => { t = t.replace('\u0000CODE' + i + '\u0000', c); });
  return t;
}
function aiSplitTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
}
function aiMdText(seg) {
  const lines = seg.split('\n');
  let html = '', list = null;
  const close = () => { if (list) { html += '</' + list + '>'; list = null; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    let m;
    if (/^(?:-{3,}|\*{3,})$/.test(trimmed)) {
      close();
      html += '<hr class="ai-hr">';
      continue;
    }
    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:\-|]+\|?$/.test(lines[i + 1].trim()) && lines[i + 1].includes('-')) {
      close();
      const headCells = aiSplitTableRow(trimmed);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(aiSplitTableRow(lines[i]));
        i++;
      }
      i--;
      const ths = headCells.map(c => '<th>' + aiInl(c) + '</th>').join('');
      const trs = bodyRows.map(r => '<tr>' + r.map(c => '<td>' + aiInl(c) + '</td>').join('') + '</tr>').join('');
      html += '<div class="ai-table-wrap"><table class="ai-table"><thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody></table></div>';
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      close();
      const qLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        qLines.push(aiInl(lines[i].replace(/^\s*>\s?/, '')));
        i++;
      }
      i--;
      html += '<blockquote class="ai-quote">' + qLines.join('<br>') + '</blockquote>';
      continue;
    }
    if ((m = line.match(/^\s*#{1,6}\s+(.*)$/))) { close(); html += '<h4>' + aiInl(m[1]) + '</h4>'; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += '<li>' + aiInl(m[1]) + '</li>'; }
    else if (trimmed === '') { close(); if (html && !html.endsWith('<i class="ai-gap"></i>')) html += '<i class="ai-gap"></i>'; }
    else { close(); html += aiInl(line) + '<br>'; }
  }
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

function aiAddMsg(model, think) {
  const box = document.getElementById('botMessages');
  const div = document.createElement('div');
  div.className = 'bot-msg ai';
  const m = aiDisplayModel(model || aiGetModel());
  const tTag = think && think !== 'auto' ? ` · ${AI_THINK_LABELS[think] || think}` : '';
  div.innerHTML = `<div class="ai-tag">Ahbi · ${escapeHtml(m + tTag)}</div><div class="ai-body"></div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div.querySelector('.ai-body');
}
function aiRenderHistory() {
  aiHistory.forEach(h => {
    if (h.r === 'u') addBotMsg(escapeHtml(h.t), [], true);
    else aiAddMsg(h.m, h.th).innerHTML = aiMd(h.t);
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
const AI_STOP_WORDS = new Set([
  '怎麼', '什麼', '哪幾', '哪一', '這題', '那題', '請問', '幫我', '可以', '一下',
  '為什麼', '哪裡', '錯誤', '教我', '如何', '這個', '那個', '題目', '程式', '寫法',
  '意思', '告訴', '比較', '差別', '整理', '總共', '全部', '所有', '給我', '問題',
  '提示', '解答', '答案', '步驟', '骨架', '檢查', '看看', '一下', '我的', '這樣',
  'the', 'and', 'for', 'with', 'how', 'why', 'what', 'which', 'cpp', 'code', 'bug', 'uva', 'cpe'
]);

function aiExtractTokens(q) {
  const ql = String(q || '').toLowerCase();
  const enTokens = (ql.match(/[a-z_][a-z0-9_+#.-]{1,}/g) || []).filter(t => !AI_STOP_WORDS.has(t));
  const cjkRuns = String(q || '').match(/[\u4e00-\u9fff]{2,}/g) || [];
  const cjkTerms = [];
  cjkRuns.forEach(run => {
    if (!AI_STOP_WORDS.has(run)) cjkTerms.push(run);
    for (let len = 2; len <= Math.min(4, run.length); len++) {
      for (let i = 0; i <= run.length - len; i++) {
        const sub = run.slice(i, i + len);
        if (!AI_STOP_WORDS.has(sub)) cjkTerms.push(sub);
      }
    }
  });
  return {
    en: Array.from(new Set(enTokens)),
    cjk: Array.from(new Set(cjkTerms)),
  };
}

function aiRankCpe56Problems(q, limit) {
  const ql = String(q || '').toLowerCase();
  const tokens = aiExtractTokens(q);
  const c56List = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const scored = [];
  c56List.forEach(c56 => {
    const prob = c56.problem_slug ? getProblemBySlug(c56.problem_slug) : null;
    const k = c56.knowledge || {};
    let score = 0;
    if (aiHas(ql, c56.code) || aiHas(ql, c56.uva) || aiHasOrder(q, c56.order)) score += 120;
    if (c56.title && c56.title.length >= 2 && ql.includes(c56.title.toLowerCase())) score += 100;
    if (c56.category && ql.includes(c56.category.toLowerCase())) score += 45;

    const aliases = Array.isArray(k.aliases) ? k.aliases : [];
    aliases.forEach(al => {
      const all = String(al).toLowerCase();
      if (all.length >= 2 && ql.includes(all)) score += 55;
    });

    const tags = (prob && Array.isArray(prob.tags)) ? prob.tags : [];
    tags.forEach(tg => {
      const tgl = String(tg).toLowerCase();
      if (tgl.length >= 2 && ql.includes(tgl)) score += 32;
    });

    const corpus = [
      c56.title || '',
      c56.category || '',
      aliases.join(' '),
      tags.join(' '),
      k.core_pattern || '',
      k.io_spec || '',
      (c56.pitfalls || []).join(' '),
      k.hidden_focus || ''
    ].join(' ').toLowerCase();

    tokens.en.forEach(tok => {
      if (tok.length >= 2 && aiHas(corpus, tok)) score += 18;
    });
    tokens.cjk.forEach(tok => {
      if (corpus.includes(tok)) score += (tok.length >= 3 ? 16 : 9);
    });

    if (score >= 16) scored.push({ c56, prob, score });
  });
  scored.sort((a, b) => b.score - a.score || (a.c56.order || 99) - (b.c56.order || 99));
  return scored.slice(0, limit || 4);
}

function aiMatchSyntaxItems(q, ql) {
  const groups = DATA.syntax_groups || [];
  if (!groups.length) return [];
  const tokens = aiExtractTokens(q);
  const hits = [];
  groups.forEach(g => {
    const gName = aiHtmlToText(g.group || '');
    (g.items || []).forEach(it => {
      const titleRaw = String(it.title_raw || '');
      const titleL = titleRaw.toLowerCase();
      const cpprefPath = String(it.cppref_path || '');
      const cpprefUrl = String(it.cppref_url || '');
      const plain = (it.bullets || []).map(b => aiHtmlToText(b)).join('；');
      const fullL = (titleRaw + ' ' + gName + ' ' + cpprefPath + ' ' + plain).toLowerCase();
      let score = 0;
      tokens.en.forEach(tok => {
        if (titleL.includes(tok)) score += 35;
        else if (tok.length >= 3 && fullL.includes(tok)) score += 14;
      });
      tokens.cjk.forEach(tok => {
        if (titleL.includes(tok)) score += 26;
        else if (tok.length >= 2 && fullL.includes(tok)) score += 8;
      });
      if (score >= 20) hits.push({ group: gName, title_raw: titleRaw, cppref_path: cpprefPath, cppref_url: cpprefUrl, plain, score });
    });
  });
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, 5);
}

function aiBuildPersonalStateContext(q, activeC56) {
  const lines = [];
  const isInWorkspace = !!(activeC56 && location.hash.startsWith('#cpe56/'));
  if (isInWorkspace) {
    const ed = document.getElementById('wsCodeEditor');
    const draft = ed ? String(ed.value || '').trim() : '';
    const starter = typeof CPP_STARTER_TEMPLATE === 'string' ? CPP_STARTER_TEMPLATE.trim() : '';
    const alreadyInPrompt = draft && draft.length >= 30 && q.includes(draft.slice(0, 60));
    if (draft && draft !== starter && !alreadyInPrompt) {
      lines.push(`■ 【使用者目前工作台編輯器草稿（${activeC56.code}）】\n\`\`\`cpp\n${draft.slice(0, 3200)}\n\`\`\``);
    }
    if (typeof wsLastJudge !== 'undefined' && wsLastJudge && !q.includes('【判題結果】')) {
      const j = wsLastJudge;
      let jSum = `最近判題結果：${j.verdict || '未知'}`;
      if (typeof j.passed === 'number' && typeof j.total === 'number') jSum += `（通過 ${j.passed}/${j.total}）`;
      if (j.verdict === 'CE' && j.compile_error) {
        jSum += `\nCE 訊息：${String(j.compile_error).slice(0, 500)}`;
      } else if (Array.isArray(j.results)) {
        const bad = j.results.find(r => r.verdict !== 'AC');
        if (bad) {
          jSum += `\n首個失敗測資：${bad.name || ''}${bad.hidden ? '（隱藏邊界測資）' : ''}\n實際輸出：${String(bad.actual || '').slice(0, 260)}\n預期輸出：${String(bad.expected || '').slice(0, 260)}`;
        }
      }
      lines.push(`■ 【使用者最近 Judge 狀態（${activeC56.code}）】\n${jSum}`);
    }
  }

  if (activeC56) {
    if (typeof getPersonalNote === 'function') {
      const note = getPersonalNote(activeC56.code).trim();
      if (note) {
        lines.push(`■ 【使用者為 ${activeC56.code} 寫的個人易錯便利貼】\n${note.slice(0, 600)}`);
      }
    }
    if (typeof getMasteryEntry === 'function') {
      const m = getMasteryEntry(activeC56.uva);
      if (m) {
        const lbl = m.level === 'green' ? '秒寫' : (m.level === 'yellow' ? '卡一下' : '忘了');
        lines.push(`■ 【${activeC56.code} 熟練度紀錄】${lbl}（上次 ${m.last || ''}，共練 ${m.count || 1} 次）`);
      }
    }
    if (typeof getAttemptsForProblem === 'function') {
      const pAtt = getAttemptsForProblem(activeC56.code);
      if (pAtt && pAtt.length) {
        const vMap = {};
        const rList = [];
        pAtt.slice(0, 10).forEach(a => {
          vMap[a.result] = (vMap[a.result] || 0) + 1;
          if (a.errorReason) rList.push(a.errorReason);
        });
        const vTxt = Object.keys(vMap).map(k => `${k}×${vMap[k]}`).join('、');
        const rTxt = rList.length ? `；已標記錯因：${Array.from(new Set(rList)).join('、')}` : '';
        lines.push(`■ 【${activeC56.code} 本題作答歷程】近期 ${pAtt.length} 次（${vTxt}${rTxt}）`);
      }
    }
  }

  if (typeof loadAttempts === 'function') {
    const allAtt = loadAttempts();
    if (allAtt && allAtt.length) {
      const reasonCounts = {};
      allAtt.forEach(a => {
        if (a.errorReason) reasonCounts[a.errorReason] = (reasonCounts[a.errorReason] || 0) + 1;
      });
      const topReasons = Object.entries(reasonCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([r, cnt]) => `${r}(${cnt}次)`);
      if (topReasons.length) {
        lines.push(`■ 【使用者全站最常犯錯因 Top 3】${topReasons.join('、')}`);
      }
    }
  }

  return lines.length ? `【使用者個人學習狀態】\n${lines.join('\n\n')}\n\n` : '';
}

function aiBuildContext(q) {
  const ql = q.toLowerCase();
  const c56List = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const probs = [], concepts = [];
  const addP = p => { if (p && !probs.includes(p) && probs.length < 4) probs.push(p); };
  const addC = c => { if (c && !concepts.includes(c) && concepts.length < 2) concepts.push(c); };

  const activeC56 = ahbiGetCurrentCpe56();
  if (activeC56 && activeC56.problem_slug) addP(getProblemBySlug(activeC56.problem_slug));

  const hc = location.hash.match(/^#concept\/(.+)$/);
  if (hc) addC(DATA.concepts.find(x => x.slug === decodeURIComponent(hc[1])));

  const ranked = aiRankCpe56Problems(q, 4);
  ranked.forEach(item => {
    if (item.prob) addP(item.prob);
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
  let ctx = `【網站資料（CPE 56 全庫 Ingest 知識包，更新於 ${DATA.updated_at}）】\n`;
  ctx += `今天：${new Date().toLocaleDateString('zh-TW')}；正式場次：2027-03-23、2027-05-25（距最近場次約 ${examDays} 天）；CPE 56 進度 ${st.acCount}/${st.totalCount} AC。\n`;
  ctx += `使用者目前正在看：${location.hash || '首頁'}\n\n`;

  ctx += '■ CPE 56 全 56 題精簡知識索引（代碼/UVa 題名 [主題|難度|狀態] 核心做法｜中文關鍵詞）：\n' +
    c56List.map(p => {
      const sTxt = typeof getCpe56StateText === 'function' ? getCpe56StateText(p) : p.status_text;
      const k = p.knowledge || {};
      const coreTxt = k.core_pattern ? ` 核心:${k.core_pattern}` : '';
      const aliasTxt = Array.isArray(k.aliases) && k.aliases.length ? `｜關鍵:${k.aliases.slice(0, 4).join(',')}` : '';
      return `#${String(p.order).padStart(2, '0')} ${p.code}/${p.uva} ${p.title} [${p.category_id}${p.category}|${p.difficulty || ''}|${sTxt}|歷屆${p.history_count || 0}次]${coreTxt}${aliasTxt}`;
    }).join('\n') + '\n\n';

  const noteCharCap = probs.length >= 3 ? 3000 : 5200;
  probs.forEach(p => {
    const c56Item = c56List.find(x => x.code === p.cpe56 || String(x.uva) === String(p.uva));
    const k = (c56Item && c56Item.knowledge) || {};
    const pf = (c56Item && Array.isArray(c56Item.pitfalls)) ? c56Item.pitfalls : [];
    const kParts = [];
    if (k.io_spec) kParts.push(`- I/O 與資料範圍規格：${k.io_spec}`);
    if (k.core_pattern) kParts.push(`- 核心解法（對齊範本）：${k.core_pattern}`);
    if (pf.length) kParts.push(`- 本題客製易錯清單：${pf.join('；')}`);
    if (Array.isArray(k.hints) && k.hints.length) {
      kParts.push(`- 3 階漸進不劇透引導：\n  1) ${k.hints[0] || ''}\n  2) ${k.hints[1] || ''}\n  3) ${k.hints[2] || ''}`);
    }
    if (Array.isArray(k.common_bugs) && k.common_bugs.length) {
      kParts.push(`- 常見 Bug 診斷：\n  • ${k.common_bugs.join('\n  • ')}`);
    }
    if (k.hidden_focus) kParts.push(`- 隱藏邊界測資考點：${k.hidden_focus}`);
    if (kParts.length) {
      ctx += `■ 【本題 Ingest 教學規格】${p.cpe56 || ''} / UVa ${p.uva} ${p.title}：\n${kParts.join('\n')}\n\n`;
    }

    ctx += `■ 【本站題目筆記】${p.cpe56 || ''} / UVa ${p.uva} ${p.title}：\n` + aiHtmlToText(p.html).slice(0, noteCharCap) + '\n\n';
    if (p.raw_code) {
      ctx += `■ 【本站唯一標準範本程式碼（教學與解答唯一基準，不可另創其他寫法）】${p.cpe56 || ''} / UVa ${p.uva}：\n\`\`\`cpp\n${p.raw_code}\n\`\`\`\n\n`;
    }
    if (c56Item && c56Item.samples && c56Item.samples.length) {
      const tcLines = c56Item.samples.slice(0, 3).map((tc, i) => {
        const lim = i === 0 ? 450 : 320;
        const tag = tc.hidden ? `${tc.name || ('隱藏測資 ' + i)}（僅供診斷與反例教學，預設勿整組洩漏原測資）` : (tc.name || 'Sample 1');
        return `[${tag}]\nInput:\n${String(tc.input || '').slice(0, lim)}\nOutput:\n${String(tc.output || '').slice(0, lim)}`;
      });
      ctx += `■ 【本題全 3 組測資（Sample 1 ＋ 2 組隱藏邊界）】${p.cpe56 || ''}：\n${tcLines.join('\n---\n')}\n\n`;
    }
  });

  concepts.forEach(c => {
    ctx += `■ 概念卡「${c.title}」：\n` + aiHtmlToText(c.html).slice(0, 3200) + '\n\n';
  });

  const synHits = aiMatchSyntaxItems(q, ql);
  if (synHits.length) {
    ctx += '■ 【本站白話語法字典（優先對齊此處白話比喻與寫法）】\n' +
      synHits.map(s => `- [${s.group}] ${s.title_raw}${s.cppref_path ? `（cppreference 路徑：${s.cppref_path}）` : ''}：${s.plain.slice(0, 360)}`).join('\n') + '\n\n';
  }

  if (/(起手式|速查|輸入外框|eof|getline|ignore|補零|小數|空行|歸零|禁字|open|型別|long long|格式化)/i.test(q) && DATA.cheat_html) {
    ctx += '■ 【本站極簡起手式與速查表】\n' + aiHtmlToText(DATA.cheat_html).slice(0, 3600) + '\n\n';
  }
  if (/考場|須知|瘋狂|codingpass|積木|stack|queue|set|stringstream|pe|tle|ce|re/i.test(q) && DATA.exam_html) {
    ctx += '■ 【考場須知與實戰積木】\n' + aiHtmlToText(DATA.exam_html).slice(0, 4500) + '\n\n';
  }

  const targetPersonalC56 = activeC56 || (probs[0] ? c56List.find(x => x.code === probs[0].cpe56) : null);
  ctx += aiBuildPersonalStateContext(q, targetPersonalC56);
  return ctx;
}

function aiErrText(status, msg, provider) {
  const cfg = aiGetProviderCfg(provider);
  const m = msg ? `（${msg}）` : '';
  if (status === 400) return `API key 或請求格式有誤，請到設定檢查 key 與模型設定 ${m}`;
  if (status === 401 || status === 403) return `${cfg.name} API key 無效或沒有權限（或未開通付費額度），請到 ${cfg.signupText} 確認 ${m}`;
  if (status === 404) return `找不到這個模型，請到設定換一個模型試試 ${m}`;
  if (status === 429) return `額度用完或問太快了，等一分鐘再問，或調低思考程度／改用較輕量模型 ${m}`;
  if (status >= 500) return `${cfg.shortName} 伺服器忙碌中，稍等一下再試 ${m}`;
  return `發生錯誤 ${status} ${m}`;
}

function aiBuildRequest(provider, key, model, think, systemText, prompt) {
  if (provider === 'claude') {
    const reqBody = {
      model,
      max_tokens: 8192,
      system: systemText,
      messages: [{ role: 'user', content: prompt }],
      stream: true
    };
    if (think && think !== 'auto') {
      reqBody.thinking = { type: 'adaptive' };
      reqBody.output_config = { effort: think };
    }
    return {
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: reqBody,
      parseEvent(ev) {
        if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta' && ev.delta.text) {
          return { text: ev.delta.text };
        }
        if (ev.type === 'error' || ev.error) {
          return { error: (ev.error && ev.error.message) || '串流中斷' };
        }
        return null;
      }
    };
  }

  if (provider === 'openai') {
    const rawBase = (aiGetOpenAIBase() || AI_OPENROUTER_BASE).replace(/\/+$/, '');
    const url = /\/chat\/completions$/i.test(rawBase) ? rawBase : `${rawBase}/chat/completions`;
    let isOpenRouter = false;
    try { isOpenRouter = /(^|\.)openrouter\.ai$/i.test(new URL(url).hostname); } catch (e) {}
    const reqModel = isOpenRouter ? model : model.replace(/^openai\//, '');
    const reqBody = {
      model: reqModel,
      messages: [
        { role: 'system', content: systemText },
        { role: 'user', content: prompt }
      ],
      stream: true
    };
    if (think && think !== 'auto') {
      if (isOpenRouter) {
        reqBody.reasoning = { effort: think, exclude: true };
      } else {
        reqBody.reasoning_effort = think;
      }
    }
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    };
    if (isOpenRouter) {
      headers['HTTP-Referer'] = location.origin && location.origin !== 'null' ? location.origin : 'https://cpe56.github.io';
      headers['X-Title'] = 'CPE 56 Study Notebook';
    }
    return {
      url,
      headers,
      body: reqBody,
      parseEvent(ev) {
        if (ev.error) {
          return { error: (ev.error && ev.error.message) || '串流中斷' };
        }
        const delta = ev.choices && ev.choices[0] && ev.choices[0].delta;
        if (delta && typeof delta.content === 'string' && delta.content) {
          return { text: delta.content };
        }
        return null;
      }
    };
  }

  const reqBody = { model, system_instruction: systemText, input: prompt, stream: true, store: false };
  if (think && think !== 'auto') {
    reqBody.generation_config = { thinking_level: think };
  }
  return {
    url: 'https://generativelanguage.googleapis.com/v1beta/interactions',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: reqBody,
    parseEvent(ev) {
      if (ev.event_type === 'step.delta' && ev.delta && ev.delta.type === 'text' && ev.delta.text) {
        return { text: ev.delta.text };
      }
      if (ev.event_type === 'error' || ev.error) {
        return { error: (ev.error && ev.error.message) || '串流中斷' };
      }
      return null;
    }
  };
}

function aiSetBusy(b) {
  aiBusy = b;
  const btn = document.getElementById('botSendBtn');
  if (btn) { btn.textContent = b ? '停止' : '送出'; btn.classList.toggle('stop', b); }
}
function aiStop() { if (aiCtrl) aiCtrl.abort(); }

async function aiAsk(q, opts) {
  opts = opts || {};
  const provider = aiGetProvider();
  const cfg = aiGetProviderCfg(provider);
  const key = aiGetKey(provider);
  const model = aiGetModel(provider);
  const think = aiResolveThink(model, aiGetThink());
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

  const body = aiAddMsg(model, think);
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
      const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
      body.classList.remove('ai-cursor');
      if (errMsg && !full) {
        body.innerHTML = `<span class="ai-err">${escapeHtml(errMsg)}</span>`;
      } else {
        if (errMsg) body.innerHTML = aiMd(full) + `<div class="ai-err">${escapeHtml(errMsg)}</div>`;
        aiHistory.push({ r: 'a', t: full, m: model, th: think });
        aiSaveHistory();
      }
      if (nearBottom) box.scrollTop = box.scrollHeight;
      aiSetBusy(false);
    }
  }, 30);

  try {
    const req = aiBuildRequest(provider, key, model, think, aiBuildSystem(), prompt);
    const res = await fetch(req.url, {
      method: 'POST',
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal: aiCtrl.signal
    });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = (j.error && j.error.message) || j.message || ''; } catch (e) {}
      throw new Error(aiErrText(res.status, msg, provider));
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
        const parsed = req.parseEvent(ev);
        if (parsed && parsed.text) full += parsed.text;
        else if (parsed && parsed.error) throw new Error(parsed.error);
      }
    }
    if (!full) errMsg = '沒有收到回覆（可能被安全過濾或思考額度耗盡），換個問法或調低思考程度試試。';
  } catch (err) {
    if (err.name === 'AbortError') {
      if (full) full += '\n\n（已停止）';
      else errMsg = '已停止';
    } else if (err instanceof TypeError) {
      errMsg = provider === 'openai'
        ? '連不上端點（若直接填 api.openai.com 會被瀏覽器 CORS 阻擋，建議留空改用預設 OpenRouter 或自架代理），請檢查網路與端點設定。'
        : `連不上 ${cfg.shortName}，請檢查網路後再試一次。`;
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
  else hints.push('• <strong>WA 自檢</strong>：先對照下方本題專屬地雷與常見 Bug 逐項排查。');

  const k = c56.knowledge || {};
  const pf = Array.isArray(c56.pitfalls) ? c56.pitfalls : [];
  if (pf.length) {
    hints.push(`<strong>本題必檢地雷：</strong><br>${pf.map(x => `• ${escapeHtml(x)}`).join('<br>')}`);
  }
  if (Array.isArray(k.common_bugs) && k.common_bugs.length) {
    hints.push(`<strong>常見誤寫對照：</strong><br>${k.common_bugs.slice(0, 2).map(x => `• ${escapeHtml(x)}`).join('<br>')}`);
  }

  addBotMsg(
    `<strong>🐾 離線 Debug 自檢（${escapeHtml(c56.code)} / ${escapeHtml(v || '檢查中')}）</strong><br>${hints.join('<br>')}<br><span style="color:var(--muted);font-size:12px;">填寫 AI API key（Gemini／Claude／GPT）後，點「問 Ahbi 錯在哪」就能直接幫你看每一行邏輯！</span>`,
    [
      { label: '階段 1 提示', fn: () => showOfflineHint(c56.code, 0), keep: true },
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
  addBotMsg('離線模式下未啟用 AI 出題，可以先看題庫裡的「常見地雷」自測，或在右上角設定填入 AI API key（Gemini／Claude／GPT）讓我即時出題考你！', [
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

  let lastWakeActivityAt = 0;
  function wake(fromActivity) {
    if (dragPhase !== 'idle') return;
    if (isQuiet()) {
      setState('sit');
      return;
    }
    const now = Date.now();
    if (fromActivity && currentState === 'run' && (now - lastWakeActivityAt) < 800) {
      return;
    }
    lastWakeActivityAt = now;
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
      quietBtn.classList.toggle('is-on', !q);
      quietBtn.setAttribute('aria-checked', q ? 'false' : 'true');
      if (q && quietPref !== '1' && reduceMotionQuery.matches) {
        quietBtn.title = '目前依系統減少動態設定為安靜模式（點按可強制開啟 Ahbi 動畫）';
      } else {
        quietBtn.title = q ? '安靜模式已開啟（點按恢復 Ahbi 動畫）' : 'Ahbi 動畫開關（點按切換安靜模式）';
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
    const pad = BOT_VIEWPORT_PAD;
    const maxL = Math.max(pad, window.innerWidth - dragState.width - pad);
    const maxT = Math.max(pad, window.innerHeight - dragState.height - pad);
    const left = Math.min(Math.max(pad, dragState.origLeft + dx), maxL);
    const top = Math.min(Math.max(pad, dragState.origTop + dy), maxT);
    panel.style.left = Math.round(left) + 'px';
    panel.style.top = Math.round(top) + 'px';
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
    try { localStorage.removeItem(BOT_SIZE_STORE); } catch (err) {}
    panel.classList.remove('expanded');
    botApplyDock(true);
    if (typeof showToast === 'function') showToast('已重設 Ahbi 位置與大小');
  });
})();

(function initBotResize() {
  const panel = document.getElementById('botPanel');
  if (!panel) return;
  const edges = panel.querySelectorAll('.bot-resize-edge');
  if (!edges.length) return;
  let rs = null;

  edges.forEach(edge => {
    edge.addEventListener('pointerdown', e => {
      if (e.button !== 0 || window.innerWidth < 768) return;
      if (!panel.classList.contains('open')) return;
      e.preventDefault();
      e.stopPropagation();
      const dir = edge.getAttribute('data-resize') || 'e';
      const rect = panel.getBoundingClientRect();
      if (panel.classList.contains('expanded')) {
        panel.classList.remove('expanded');
        const btn = document.getElementById('botExpandBtn');
        if (btn) {
          btn.title = '展開對話框';
          btn.setAttribute('aria-label', '展開對話框');
        }
      }
      // 固定當下實際座標（並先確保在可視範圍內），讓四個邊緣與角落拖曳都精準不跳動
      const pad = BOT_VIEWPORT_PAD;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxW = Math.max(280, vw - pad * 2);
      const maxH = Math.max(240, vh - pad * 2);
      const initW = Math.round(Math.min(maxW, Math.max(Math.min(320, maxW), rect.width)));
      const initH = Math.round(Math.min(maxH, Math.max(Math.min(300, maxH), rect.height)));
      const initL = Math.round(Math.min(Math.max(pad, rect.left), Math.max(pad, vw - initW - pad)));
      const initT = Math.round(Math.min(Math.max(pad, rect.top), Math.max(pad, vh - initH - pad)));

      panel.classList.add('dragged', 'resizing');
      panel.style.left = initL + 'px';
      panel.style.top = initT + 'px';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.width = initW + 'px';
      panel.style.height = initH + 'px';
      panel.style.maxWidth = maxW + 'px';
      panel.style.maxHeight = maxH + 'px';
      edge.classList.add('is-active');
      document.body.classList.add('bot-resizing');

      rs = {
        id: e.pointerId,
        edge,
        dir,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: initL,
        origTop: initT,
        origW: initW,
        origH: initH
      };
      try { edge.setPointerCapture(e.pointerId); } catch (err) {}
    });

    edge.addEventListener('pointermove', e => {
      if (!rs || e.pointerId !== rs.id) return;
      const dx = e.clientX - rs.startX;
      const dy = e.clientY - rs.startY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = BOT_VIEWPORT_PAD;
      const minW = Math.min(320, Math.max(280, vw - pad * 2));
      const minH = Math.min(300, Math.max(240, vh - pad * 2));

      let left = rs.origLeft;
      let top = rs.origTop;
      let width = rs.origW;
      let height = rs.origH;

      if (rs.dir.includes('e')) {
        width = Math.min(vw - left - pad, Math.max(minW, rs.origW + dx));
      }
      if (rs.dir.includes('w')) {
        const rightEdge = rs.origLeft + rs.origW;
        const nextLeft = Math.max(pad, Math.min(rightEdge - minW, rs.origLeft + dx));
        left = nextLeft;
        width = rightEdge - nextLeft;
      }
      if (rs.dir.includes('n')) {
        const bottomEdge = rs.origTop + rs.origH;
        const nextTop = Math.max(pad, Math.min(bottomEdge - minH, rs.origTop + dy));
        top = nextTop;
        height = bottomEdge - nextTop;
      }
      if (rs.dir.includes('s')) {
        height = Math.min(vh - top - pad, Math.max(minH, rs.origH + dy));
      }

      panel.style.left = Math.round(left) + 'px';
      panel.style.top = Math.round(top) + 'px';
      panel.style.width = Math.round(width) + 'px';
      panel.style.height = Math.round(height) + 'px';
    });

    function endResize(e) {
      if (!rs || e.pointerId !== rs.id) return;
      rs.edge.classList.remove('is-active');
      panel.classList.remove('resizing');
      document.body.classList.remove('bot-resizing');
      try { rs.edge.releasePointerCapture(e.pointerId); } catch (err) {}
      botClampDraggedPosition(panel);
      const rect = panel.getBoundingClientRect();
      try {
        localStorage.setItem(BOT_SIZE_STORE, JSON.stringify({
          w: Math.round(rect.width),
          h: Math.round(rect.height)
        }));
      } catch (err) {}
      rs = null;
    }

    edge.addEventListener('pointerup', endResize);
    edge.addEventListener('pointercancel', endResize);
    edge.addEventListener('dblclick', e => {
      e.stopPropagation();
      try { localStorage.removeItem(BOT_SIZE_STORE); } catch (err) {}
      panel.classList.remove('expanded');
      botApplyDock(true);
      if (typeof showToast === 'function') showToast('已重設 Ahbi 對話框大小');
    });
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
window.addEventListener('scroll', () => {
  const btn = document.getElementById('topFab');
  if (btn) btn.classList.toggle('show', window.scrollY > 360);
}, { passive: true });
handleHash();
