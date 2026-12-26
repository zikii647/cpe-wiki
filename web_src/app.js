const DATA = JSON.parse(document.getElementById('wiki-data').textContent);
let currentTab = 'problems';
let searchQuery = '';
let syntaxQuery = '';

// 題庫狀態
let cpe56View = 'map';   // 'map' | 'list'
let probFilter = 'all';  // 'all' | 'ac' | 'todo' | 'history' | 'weak'
let diffFilter = 'all';  // 'all' | '入門' | '進階' | '挑戰'
let catOpenIds = new Set();
let catMobileInited = false;
let wsMobilePane = 'problem'; // 'problem' | 'code'
let wsMobileScrollPos = { problem: 0, code: 0 };
let wsFocusCode = false;
const WS_PURE_MODE_STORE = 'cpe56_ws_pure_v1';
let wsPureMode = (() => { try { return localStorage.getItem(WS_PURE_MODE_STORE) === '1'; } catch (e) { return false; } })();
const CODE_WRAP_STORE = 'cpe_code_wrap_v1';
let codeWrapEnabled = (() => { try { return localStorage.getItem(CODE_WRAP_STORE) !== '0'; } catch (e) { return true; } })();
document.body.classList.toggle('code-wrap-on', codeWrapEnabled);
let lastProblemsScrollY = 0;
let lastVisitedProblemCode = '';

// 盲寫與閃卡狀態
let drillSub = 'drill'; // 'drill' | 'flash'
let drillScope = 'cpe56_all'; // 'due' | 'cpe56_all' | 'cpe56_ac' | 'weak'
let drillScopeUserPicked = false;
let drillTargetCode = '';
let drillQueue = [];
let drillIdx = 0;
let drillReveal = 0; // 0: 題意, 1: 註解骨架, 2: 完整解答
let drillLastCat = '';

// 閃卡狀態與 10 秒倒數
let flashMode = 'cpe56_notes'; // 'due' | 'cpe56_notes' | 'cpe56_ac' | 'weak'
let flashIdx = 0;
let flashFlipped = false;
const FLASH_COUNTDOWN_SEC = 10;
let flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
let flashCountdownEndAt = 0;
let flashCountdownRunning = false;
let flashCountdownPaused = false;
let flashCountdownHandle = null;
let flashTimerCardKey = '';
let flashAutoFlipped = false;

// 積木 / 速查 / 進度子頁
let conceptSub = 'syntax';
let cheatSub = 'exam';
let roadSub = 'cpe56_map';

const MASTERY_STORE = 'cpe_mastery_v1';
const LOCAL_AC_STORE = 'cpe56_local_ac_v1';
const SRS_STORE = 'cpe56_srs_v1';
const DRAFT_STORE_PREFIX = 'cpe56_draft_';
const NOTES_STORE = 'cpe56_notes_v1';
const ATTEMPTS_STORE = 'cpe56_attempts_v1';
const PACING_STORE = 'cpe56_pacing_v1';
const DEFAULT_PACING_EXAM = '2027-03-23';
const VALID_PACING_EXAMS = ['2027-03-23', '2027-05-25'];
const DEFAULT_PACING_BUFFER = 14;
const VALID_PACING_BUFFERS = [0, 7, 14, 21];
const MAX_ATTEMPTS_STORE = 2000;
const MOCK_ACTIVE_STORE = 'cpe56_mock_active_v1';
const MOCK_HISTORY_STORE = 'cpe56_mock_history_v1';
const MOCK_DRAFT_PREFIX = 'cpe56_mock_draft_v1_';
const MAX_MOCK_HISTORY = 20;
const VALID_ATTEMPT_RESULTS = new Set(['AC', 'WA', 'CE', 'RE', 'TLE']);
const ATTEMPT_ERROR_REASONS = [
  '題意理解',
  '想不到方法',
  '邊界條件',
  '輸入格式',
  '輸出格式',
  '型別溢位',
  '邏輯錯誤',
  '語法錯誤',
  '寫太慢',
  '其他',
];
const ATTEMPT_ERROR_REASON_SET = new Set(ATTEMPT_ERROR_REASONS);
const ERROR_REASON_TIPS = {
  '題意理解': '先圈出輸入結束條件、輸出格式與每筆測資是否要空行，再動手寫。',
  '想不到方法': '先看輸入規模判斷能否暴力模擬，再套用常見積木（排序、map、DP、BFS）。',
  '邊界條件': '送出前必測最小值（0/1）、最大值、全相同與空行輸入。',
  '輸入格式': '確認是 EOF、0 結尾還是 T 筆；混用 cin 與 getline 前記得清掉換行。',
  '輸出格式': '逐字核對大小寫、單複數、行尾空白與測資間空行規則。',
  '型別溢位': '平方、階乘或累加容易爆 int，預設改用 long long 更保險。',
  '邏輯錯誤': '用小測資手跑一次迴圈狀態，確認初始化與重置變數沒有漏掉。',
  '語法錯誤': '記熟標頭檔（<iostream>、<vector>、<algorithm>、<string>）與分號結尾。',
  '寫太慢': '先在腦中列 3 行步驟骨架再打字，善用 STL sort/map 避免手刻輪子。',
  '其他': '把卡住的點寫進該題「我的易錯便利貼」，考前快速複習最有感。',
};
const SRS_INTERVALS = [1, 3, 7, 14, 30];
const SEARCH_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
function uiSvg(pathHtml, size = 14) {
  return `<span class="ui-ico" aria-hidden="true"><svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${pathHtml}</svg></span>`;
}
const UI_ICONS = {
  play: uiSvg('<polygon points="6 3 20 12 6 21 6 3"/>', 13),
  target: uiSvg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>', 14),
  book: uiSvg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>', 14),
  code: uiSvg('<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>', 14),
  calendar: uiSvg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>', 14),
  map: uiSvg('<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>', 13),
  list: uiSvg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>', 13),
  file: uiSvg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>', 13),
  video: uiSvg('<rect x="2" y="6" width="14" height="12" rx="2"/><polygon points="22 8 16 12 22 16 22 8"/>', 13),
  lightbulb: uiSvg('<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>', 14),
  note: uiSvg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 13),
  chart: uiSvg('<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>', 13),
  clock: uiSvg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>', 14),
  download: uiSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>', 13),
  upload: uiSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>', 13),
  check: uiSvg('<polyline points="20 6 9 17 4 12"/>', 14),
  alert: uiSvg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>', 14),
  x: uiSvg('<circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>', 14),
  lock: uiSvg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', 13),
  refresh: uiSvg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', 13),
  terminal: uiSvg('<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>', 13),
  layers: uiSvg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>', 14),
  users: uiSvg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 14),
  flag: uiSvg('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>', 13),
  trophy: uiSvg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>', 14),
  sparkles: uiSvg('<path d="M12 3v3"/><path d="M12 18v3"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m5.6 5.6 2.1 2.1"/><path d="m16.3 16.3 2.1 2.1"/><path d="m18.4 5.6-2.1 2.1"/><path d="m7.7 16.3-2.1 2.1"/>', 14),
  printer: uiSvg('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>', 13),
};
function mDot(level) {
  return `<span class="m-dot ${level}" aria-hidden="true"></span>`;
}
function cloudNotifyChange() { if (typeof window.cloudSchedulePush === 'function') window.cloudSchedulePush(); }

function addDaysStr(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function daysBetween(d1, d2) {
  if (!d1 || !d2) return 999;
  const t1 = new Date(d1 + 'T00:00:00');
  const t2 = new Date(d2 + 'T00:00:00');
  return Math.max(0, Math.round((t2 - t1) / 86400000));
}

function signedDaysBetween(fromDateStr, toDateStr) {
  if (!fromDateStr || !toDateStr) return 0;
  const t1 = new Date(fromDateStr + 'T00:00:00');
  const t2 = new Date(toDateStr + 'T00:00:00');
  return Math.round((t2 - t1) / 86400000);
}

function getWeekBounds(dateStr) {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || '')) ? String(dateStr) : todayStr();
  const d = new Date(base + 'T00:00:00');
  const diffToMon = (d.getDay() + 6) % 7;
  const start = addDaysStr(base, -diffToMon);
  const end = addDaysStr(start, 6);
  return { start, end };
}

function normalizePacingSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const examDate = VALID_PACING_EXAMS.includes(String(src.examDate || ''))
    ? String(src.examDate)
    : DEFAULT_PACING_EXAM;
  const bufNum = Number(src.bufferDays);
  const bufferDays = VALID_PACING_BUFFERS.includes(bufNum)
    ? bufNum
    : DEFAULT_PACING_BUFFER;
  const rawUpd = Number(src.updatedAt);
  const updatedAt = Number.isFinite(rawUpd) && rawUpd > 0 ? rawUpd : 0;
  return { examDate, bufferDays, updatedAt };
}

function loadPacingSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(PACING_STORE) || 'null');
    return normalizePacingSettings(raw);
  } catch (e) {
    return normalizePacingSettings(null);
  }
}

function savePacingSettings(next, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const norm = normalizePacingSettings(next);
  if (!options.keepUpdatedAt) {
    norm.updatedAt = Date.now();
  }
  try { localStorage.setItem(PACING_STORE, JSON.stringify(norm)); } catch (e) {}
  if (!options.silentCloud) cloudNotifyChange();
  return norm;
}

function getTargetExam() {
  const settings = loadPacingSettings();
  const exams = DATA.exams || [];
  const matched = exams.find(ex => ex && ex.date === settings.examDate);
  if (matched) return matched;
  return getNextUpcomingExam();
}

function getNextUpcomingExam() {
  const exams = DATA.exams || [];
  const now = new Date();
  const upcoming = exams.find(ex => ex && ex.date && new Date(ex.date + 'T18:00:00+08:00') >= now);
  if (upcoming) return upcoming;
  if (exams.length) return exams[exams.length - 1];
  return { date: DATA.exam_date || '', label: DATA.exam_label || '' };
}

function getExamShortMonth(dateStr) {
  const m = String(dateStr || '').match(/^\d{4}-0?(\d{1,2})-/);
  return m ? `${m[1]} 月場` : '目標場次';
}

function getExamDays(dateStr) {
  const target = dateStr || getNextUpcomingExam().date || DATA.exam_date;
  if (!target) return 0;
  return Math.max(0, signedDaysBetween(todayStr(), target));
}

function getExamRegStatus(ex) {
  if (!ex || !ex.reg_start || !ex.reg_end) return '';
  const now = new Date();
  const s = new Date(ex.reg_start.replace(' ', 'T') + ':00+08:00');
  const e = new Date(ex.reg_end.replace(' ', 'T') + ':00+08:00');
  if (now < s) {
    const d = Math.ceil((s - now) / 86400000);
    return `距開放報名約 ${d} 天`;
  }
  if (now <= e) return '報名進行中';
  return '報名已截止';
}

function buildExamIcsContent(ex) {
  if (!ex || !ex.date) return '';
  const escIcs = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const ymd = String(ex.date).replace(/-/g, '');
  const nextDayYmd = addDaysStr(ex.date, 1).replace(/-/g, '');
  const nowUtc = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CPE 56 Study Notebook//ZH-HANT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  const regStartM = String(ex.reg_start || '').match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (regStartM) {
    const dtStart = `${regStartM[1]}${regStartM[2]}${regStartM[3]}T${regStartM[4]}${regStartM[5]}00`;
    const startH = Number(regStartM[4]);
    const endH = String(Math.min(23, startH + 1)).padStart(2, '0');
    const dtEnd = `${regStartM[1]}${regStartM[2]}${regStartM[3]}T${endH}${regStartM[5]}00`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:cpe56-reg-${ymd}@cpe-wiki`,
      `DTSTAMP:${nowUtc}`,
      `DTSTART;TZID=Asia/Taipei:${dtStart}`,
      `DTEND;TZID=Asia/Taipei:${dtEnd}`,
      `SUMMARY:${escIcs(`CPE 開放報名：${ex.label || ex.date}`)}`,
      `DESCRIPTION:${escIcs(`報名時段：${ex.reg_start} ~ ${ex.reg_end}\\n記得準時搶考場名額！\\nCPE 56 隨身手帳：https://zikii647.github.io/cpe-wiki/`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT30M',
      `DESCRIPTION:${escIcs('30 分鐘後 CPE 開放報名')}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push(
    'BEGIN:VEVENT',
    `UID:cpe56-exam-${ymd}@cpe-wiki`,
    `DTSTAMP:${nowUtc}`,
    `DTSTART;VALUE=DATE:${ymd}`,
    `DTEND;VALUE=DATE:${nextDayYmd}`,
    `SUMMARY:${escIcs(`CPE 正式檢定：${ex.label || ex.date}`)}`,
    `DESCRIPTION:${escIcs(`2027 新制 CPE 56 檢定場次（${ex.date}）。\\n記得攜帶證件、提早進場並檢查禁字 open 與歸零細節！\\nhttps://zikii647.github.io/cpe-wiki/`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P1D',
    `DESCRIPTION:${escIcs('明天是 CPE 檢定日，早點休息！')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  );
  return lines.join('\r\n') + '\r\n';
}

function downloadExamIcs(dateStr) {
  const ex = (DATA.exams || []).find(item => item && item.date === dateStr);
  if (!ex) return;
  const ics = buildExamIcsContent(ex);
  if (!ics) return;
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cpe-${ex.date}.ics`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`已下載 ${ex.date} 行事曆檔（含報名開放與檢定日提醒）`);
}

function renderExamScheduleCards() {
  const exams = DATA.exams || [];
  if (!exams.length) return '';
  return `
    <div class="exam-schedule-grid">
      ${exams.map(ex => {
        const dLeft = getExamDays(ex.date);
        const regHint = getExamRegStatus(ex);
        return `
          <div class="exam-card">
            <div class="exam-card-head">
              <span class="exam-card-title">${UI_ICONS.calendar} ${escapeHtml(ex.label || ex.date)}</span>
              <span class="tag">${dLeft > 0 ? `距檢定 ${dLeft} 天` : '檢定日'}</span>
            </div>
            <div class="exam-reg-line">
              檢定日：<strong>${escapeHtml(ex.date)}（${escapeHtml(ex.weekday || '二')}）</strong><br>
              報名時段：<code>${escapeHtml(ex.reg_start)}</code> ~ <code>${escapeHtml(ex.reg_end)}</code><br>
              狀態：<span style="font-weight:600;color:var(--accent);">${escapeHtml(regHint)}</span>
            </div>
            <div class="print-hide" style="margin-top:8px;">
              <button type="button" class="btn btn-ghost btn-sm" onclick="downloadExamIcs('${escapeHtml(ex.date)}')">${UI_ICONS.calendar} 加入行事曆 .ics（含報名提醒）</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}
function copyTextSafe(text) {
  const str = String(text == null ? '' : text);
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    return navigator.clipboard.writeText(str).catch(() => copyTextFallback(str));
  }
  return copyTextFallback(str);
}
function copyTextFallback(str) {
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) resolve();
      else reject(new Error('copy failed'));
    } catch (err) {
      reject(err);
    }
  });
}

// ===== 熟練度、本地 AC 與 SRS 記憶曲線儲存 =====
function loadMastery() {
  try { return JSON.parse(localStorage.getItem(MASTERY_STORE) || '{}') || {}; }
  catch (e) { return {}; }
}
function saveMastery(m) {
  try { localStorage.setItem(MASTERY_STORE, JSON.stringify(m)); } catch (e) {}
  cloudNotifyChange();
}
function loadLocalAc() {
  try { return JSON.parse(localStorage.getItem(LOCAL_AC_STORE) || '{}') || {}; }
  catch (e) { return {}; }
}
function saveLocalAc(m) {
  try { localStorage.setItem(LOCAL_AC_STORE, JSON.stringify(m)); } catch (e) {}
  cloudNotifyChange();
}
function isCpe56Ac(item) {
  if (!item) return false;
  if (item.state === 'ac' && !window.cloudForeignUser) return true;
  const lac = loadLocalAc();
  return !!lac[String(item.code)];
}
function getCpe56State(item) {
  if (isCpe56Ac(item)) return 'ac';
  if (window.cloudForeignUser) return 'todo';
  return item && item.state ? item.state : 'todo';
}
function getCpe56StateText(item) {
  if (isCpe56Ac(item)) return '已 AC';
  if (window.cloudForeignUser) return '待練';
  return item && item.status_text ? item.status_text : '待練';
}
function setLocalCpe56Ac(code, flag, meta) {
  const key = String(code);
  const lac = loadLocalAc();
  if (flag) {
    const prev = lac[key] && typeof lac[key] === 'object' ? lac[key] : null;
    const prevAt = prev && /^\d{4}-\d{2}-\d{2}$/.test(String(prev.at || '')) ? String(prev.at) : '';
    const item = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => String(x.code) === key);
    const isStaticOldAc = !!(item && item.state === 'ac' && !window.cloudForeignUser);
    const nextRec = Object.assign({}, prev || {}, meta || {});
    if (prevAt) {
      nextRec.at = prevAt;
    } else if (!isStaticOldAc) {
      nextRec.at = todayStr();
    } else {
      delete nextRec.at;
    }
    lac[key] = nextRec;
  } else {
    delete lac[key];
  }
  saveLocalAc(lac);
  updateHeaderProgress();
  if (typeof updatePacingUi === 'function') updatePacingUi();
  if (flag && typeof maybeShowFeedbackNudge === 'function') {
    setTimeout(() => maybeShowFeedbackNudge('ac'), 1200);
  }
}
function getCpe56ProgressStats() {
  const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const totalCount = probs.length || DATA.total_count || 56;
  const acCount = probs.filter(p => isCpe56Ac(p)).length;
  const pct = totalCount ? Math.round((acCount / totalCount) * 100) : 0;
  return { acCount, totalCount, pct };
}
function computePacingPlan(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(o.today || '')) ? String(o.today) : todayStr();
  const saved = loadPacingSettings();
  const norm = normalizePacingSettings({
    examDate: o.examDate !== undefined ? o.examDate : saved.examDate,
    bufferDays: o.bufferDays !== undefined ? o.bufferDays : saved.bufferDays,
    updatedAt: saved.updatedAt,
  });
  const probs = Array.isArray(o.problems) ? o.problems : ((DATA.cpe56 && DATA.cpe56.problems) || []);
  const lac = o.localAc && typeof o.localAc === 'object' ? o.localAc : loadLocalAc();
  const totalCount = probs.length || DATA.total_count || 56;
  const week = getWeekBounds(today);
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;

  let acCount = 0;
  let weeklyDone = 0;
  let undatedAcCount = 0;
  const remStars = { star1: 0, star2: 0, star3: 0 };

  probs.forEach(p => {
    const codeKey = String(p.code);
    const localRec = lac[codeKey];
    const hasLocalRec = !!(localRec && typeof localRec === 'object');
    const isStaticAc = !!(p.state === 'ac' && !window.cloudForeignUser);
    const isAc = o.problems && o.localAc ? (isStaticAc || hasLocalRec) : isCpe56Ac(p);
    if (isAc) {
      acCount++;
      const atStr = hasLocalRec && dateRe.test(String(localRec.at || '')) ? String(localRec.at) : '';
      if (atStr) {
        if (atStr >= week.start && atStr <= week.end) weeklyDone++;
      } else {
        undatedAcCount++;
      }
    } else {
      if (p.difficulty === '入門') remStars.star1++;
      else if (p.difficulty === '進階') remStars.star2++;
      else if (p.difficulty === '挑戰') remStars.star3++;
    }
  });

  const remainingCount = Math.max(0, totalCount - acCount);
  const effectiveDeadline = addDaysStr(norm.examDate, -norm.bufferDays);
  const rawDaysToExam = signedDaysBetween(today, norm.examDate);
  const daysToExam = Math.max(0, rawDaysToExam);
  const rawDaysToDeadline = signedDaysBetween(today, effectiveDeadline);
  const daysToDeadline = Math.max(0, rawDaysToDeadline);
  const isPastDeadline = rawDaysToDeadline < 0;
  const inReviewPhase = remainingCount === 0 || isPastDeadline;
  const remainingWeeks = inReviewPhase ? 0 : Math.max(1, Math.ceil(daysToDeadline / 7));
  const weeklyTarget = inReviewPhase ? 0 : Math.ceil(remainingCount / remainingWeeks);
  const weeklyRemaining = inReviewPhase ? 0 : Math.max(0, weeklyTarget - weeklyDone);

  let statusKind = 'progress';
  let statusText = `還差 ${weeklyRemaining} 題，慢慢來`;
  if (remainingCount === 0) {
    statusKind = 'done';
    statusText = '新題已完成，進入複習期';
  } else if (isPastDeadline) {
    statusKind = 'review';
    statusText = '已進入考前複習緩衝期';
  } else if (weeklyDone >= weeklyTarget) {
    statusKind = 'met';
    statusText = '本週配速達標';
  }

  const dueSrsCount = typeof o.dueSrsCount === 'number' ? o.dueSrsCount : getDueSrsProblems().length;
  return {
    today,
    examDate: norm.examDate,
    bufferDays: norm.bufferDays,
    effectiveDeadline,
    daysToExam,
    daysToDeadline,
    isPastDeadline,
    inReviewPhase,
    acCount,
    totalCount,
    remainingCount,
    remStars,
    remainingWeeks,
    weeklyTarget,
    weeklyDone,
    weeklyRemaining,
    undatedAcCount,
    week,
    statusKind,
    statusText,
    dueSrsCount,
  };
}
function loadSrs() {
  try { return JSON.parse(localStorage.getItem(SRS_STORE) || '{}') || {}; }
  catch (e) { return {}; }
}
function saveSrs(m) {
  try { localStorage.setItem(SRS_STORE, JSON.stringify(m)); } catch (e) {}
  cloudNotifyChange();
}
function getSrsEntry(code) {
  const srs = loadSrs();
  const raw = srs[String(code)];
  if (!raw || typeof raw !== 'object') return null;
  let step = raw.step != null ? Number(raw.step) : SRS_INTERVALS.indexOf(Number(raw.days));
  if (!Number.isFinite(step) || step < 0) step = 0;
  step = Math.min(SRS_INTERVALS.length - 1, Math.floor(step));
  const days = Number(raw.days) > 0 ? Number(raw.days) : (SRS_INTERVALS[step] || 1);
  const last = raw.last ? String(raw.last) : '';
  let next = raw.next ? String(raw.next) : '';
  if (!next && last) next = addDaysStr(last, days);
  if (!next) return null;
  return { step, days, last, next };
}
function getSrsMeta(code, today = todayStr()) {
  const rec = getSrsEntry(code);
  if (!rec) {
    return { hasSrs: false, isDue: false, overdue: 0, daysUntil: 999, days: 0, step: -1, last: '', next: '' };
  }
  const isDue = rec.next <= today;
  const overdue = isDue ? daysBetween(rec.next, today) : 0;
  const daysUntil = isDue ? 0 : daysBetween(today, rec.next);
  return { hasSrs: true, isDue, overdue, daysUntil, days: rec.days, step: rec.step, last: rec.last, next: rec.next };
}
function recordSrsReview(code, quality) {
  const srs = loadSrs();
  const key = String(code);
  const prev = srs[key] || { step: -1 };
  let step = prev.step == null ? -1 : prev.step;
  if (quality === 'good') step = Math.min(SRS_INTERVALS.length - 1, step + 1);
  else if (quality === 'hard') step = Math.max(0, Math.min(step, 1));
  else step = 0;
  const days = SRS_INTERVALS[step] || 1;
  const today = todayStr();
  srs[key] = { step, days, last: today, next: addDaysStr(today, days) };
  saveSrs(srs);
  return srs[key];
}
function getDueSrsProblems() {
  const today = todayStr();
  const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const due = [];
  probs.forEach(p => {
    const rec = getSrsEntry(p.code);
    if (rec && rec.next && rec.next <= today) {
      due.push({ problem: p, srs: rec, overdue: daysBetween(rec.next, today) });
    }
  });
  due.sort((a, b) => b.overdue - a.overdue || a.srs.days - b.srs.days || a.problem.order - b.problem.order);
  return due;
}
function getUpcomingSrsProblems() {
  const today = todayStr();
  const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const upcoming = [];
  probs.forEach(p => {
    const rec = getSrsEntry(p.code);
    if (rec && rec.next && rec.next > today) {
      upcoming.push({ problem: p, srs: rec, daysUntil: daysBetween(today, rec.next) });
    }
  });
  upcoming.sort((a, b) => a.srs.next.localeCompare(b.srs.next) || a.problem.order - b.problem.order);
  return upcoming;
}
function renderSrsBadgeHtml(code, showTrail = false) {
  const meta = getSrsMeta(code);
  let pillHtml = '';
  if (!meta.hasSrs) {
    pillHtml = `<span class="srs-meta-pill is-none">尚未排程 · 間隔 ${SRS_INTERVALS.join(' / ')} 天</span>`;
  } else {
    const cls = meta.isDue ? (meta.overdue > 0 ? 'is-overdue' : 'is-due') : 'is-upcoming';
    const stateLabel = meta.isDue
      ? (meta.overdue > 0 ? `已逾期 ${meta.overdue} 天` : '今日到期')
      : `${meta.daysUntil} 天後到期`;
    pillHtml = `<span class="srs-meta-pill ${cls}">${escapeHtml(stateLabel)} · 下次複習 ${escapeHtml(meta.next)} · 間隔 ${meta.days} 天</span>`;
  }
  if (!showTrail) return pillHtml;
  const trailHtml = `<div class="srs-steps-trail" aria-label="複習間隔階段">${SRS_INTERVALS.map((d, idx) => {
    const curCls = meta.hasSrs && meta.step === idx ? 'is-cur' : (meta.hasSrs && meta.step > idx ? 'is-passed' : '');
    return `<span class="srs-step-chip ${curCls}">${d}天</span>`;
  }).join('<span class="srs-step-arrow" aria-hidden="true">→</span>')}</div>`;
  return `${pillHtml}${trailHtml}`;
}
function getMasteryEntry(uva) {
  const m = loadMastery();
  return m[String(uva)] || null;
}
function setMastery(uva, level, reRender) {
  if (level === 'green' && (reRender === 'workspace' || reRender === 'drill') && wsMaxHintStage >= 2) {
    showToast(getMasteryLockReason());
    return;
  }
  const m = loadMastery();
  const key = String(uva);
  const prev = m[key];
  const c56 = findCpe56ByUva(key);
  const today = todayStr();
  const srsCur = c56 ? getSrsEntry(c56.code) : null;
  const isDueNow = !!(srsCur && srsCur.next <= today);
  const canToggleOff = !!(prev && prev.level === level && prev.last === today && !isDueNow);
  if (canToggleOff) {
    delete m[key];
    saveMastery(m);
    if (c56 && !isCpe56Ac(c56)) {
      const srs = loadSrs();
      if (srs[String(c56.code)]) {
        delete srs[String(c56.code)];
        saveSrs(srs);
      }
    }
    showToast(`已取消 UVa ${key} 熟練度燈號`);
  } else {
    m[key] = { level, last: today, count: ((prev && prev.count) || 0) + 1 };
    saveMastery(m);
    let srsInfo = '';
    if (c56) {
      const nextRec = recordSrsReview(c56.code, level === 'green' ? 'good' : (level === 'yellow' ? 'hard' : 'again'));
      srsInfo = ` · 下次複習 ${nextRec.next}（間隔 ${nextRec.days} 天）`;
    }
    const lbl = level === 'green' ? '秒寫出來' : level === 'yellow' ? '卡一下' : '忘了重練';
    const cancelHint = isDueNow ? '' : '（再按一次可取消）';
    showToast(`已記錄 UVa ${key}：${lbl}${srsInfo}${cancelHint}`);
  }
  if (reRender === 'drill') {
    if (drillScope === 'due') {
      if (wsCurrentCode) delete drillCodeDrafts[wsCurrentCode];
      wsResetTimer();
      drillQueue = buildDrillPool();
      drillIdx = 0;
      drillReveal = 0;
      renderDrill();
    } else {
      updateDrillMasteryUi(key, wsCurrentCode);
    }
  } else if (reRender === 'flash') {
    if (flashMode === 'due' && !canToggleOff) {
      flashFlipped = false;
      flashAutoFlipped = false;
      flashTimerCardKey = '';
      flashIdx = 0;
    }
    renderDrill();
  } else if (reRender === 'workspace') updateWorkspaceMasteryUi(key, wsCurrentCode);
  else if (reRender === 'problem') updateProblemMasteryUi(key);
}
function renderMasteryButtonsHtml(uva, mode, labels, extraHtml, opts) {
  const mEntry = getMasteryEntry(uva);
  const c56 = findCpe56ByUva(uva);
  const srsCur = c56 ? getSrsEntry(c56.code) : null;
  const today = todayStr();
  const isDueNow = !!(srsCur && srsCur.next <= today);
  const blockGreen = !!(opts && opts.blockGreen);
  const blockGreenReason = (opts && opts.blockGreenReason) || '已看過解答，最高只能選「卡一下」';
  const lvls = [
    ['green', 'active-green', labels[0] || '秒寫'],
    ['yellow', 'active-yellow', labels[1] || '卡一下'],
    ['red', 'active-red', labels[2] || '忘了'],
  ];
  const uEsc = escapeHtml(uva);
  const mEsc = escapeHtml(mode);
  return lvls.map(([lv, cls, lbl]) => {
    const isBlocked = lv === 'green' && blockGreen;
    const active = !isBlocked && !!(mEntry && mEntry.level === lv);
    if (isBlocked) {
      return `<button type="button" class="m-btn is-disabled" disabled aria-disabled="true" title="${escapeHtml(blockGreenReason)}">${mDot(lv)}${lbl}</button>`;
    }
    const tip = isDueNow
      ? '今日到期，點此記錄本次複習'
      : (active && mEntry && mEntry.last === today ? '目前狀態，再按一次可取消' : '點此標記');
    return `<button type="button" class="m-btn ${active ? cls : ''}" aria-pressed="${active}" title="${tip}" onclick="setMastery('${uEsc}','${lv}','${mEsc}')">${mDot(lv)}${lbl}</button>`;
  }).join('') + (extraHtml || '');
}
function updateDrillMasteryUi(uva, code) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code) || findCpe56ByUva(uva);
  const targetUva = c56 ? c56.uva : uva;
  const dotSlot = document.getElementById('drillMasteryDotSlot');
  if (dotSlot) dotSlot.innerHTML = masteryDotHtml(targetUva);
  const srsStrip = document.getElementById('drillCardSrsStrip');
  if (srsStrip && c56) srsStrip.innerHTML = renderSrsBadgeHtml(c56.code, true);
  const tagSlot = document.getElementById('drillMasteryTagSlot');
  if (tagSlot) {
    const mEntry = getMasteryEntry(targetUva);
    tagSlot.textContent = mEntry ? `上次 ${mEntry.last} · 練 ${mEntry.count || 1} 次` : '尚未盲寫';
  }
  const bar = document.getElementById('drillMasteryBarSlot');
  if (bar) {
    const blockGreen = wsMaxHintStage >= 2;
    bar.innerHTML = renderMasteryButtonsHtml(targetUva, 'drill', ['秒寫出來', '卡一下', '忘了重練'], '', {
      blockGreen,
      blockGreenReason: getMasteryLockReason(),
    });
  }
  const lockNote = document.getElementById('drillMasteryLockNote');
  if (lockNote) {
    if (wsMaxHintStage >= 2) {
      lockNote.hidden = false;
      lockNote.innerHTML = `${UI_ICONS.lock} <span>${escapeHtml(getMasteryLockReason())}</span>`;
    } else {
      lockNote.hidden = true;
      lockNote.innerHTML = '';
    }
  }
}
function updateWorkspaceMasteryUi(uva, code) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code) || findCpe56ByUva(uva);
  const targetUva = c56 ? c56.uva : uva;
  const dotSlot = document.getElementById('wsMasteryDotSlot');
  if (dotSlot) dotSlot.innerHTML = masteryDotHtml(targetUva);
  const bar = document.getElementById('wsMasteryBarSlot');
  if (bar) {
    const mEntry = getMasteryEntry(targetUva);
    const blockGreen = wsMaxHintStage >= 2;
    const lockReason = getMasteryLockReason();
    const extraBtn = c56 && isCpe56Ac(c56)
      ? `<button type="button" class="m-btn" onclick="resetLocalAcForCurrent()" title="清除本機 AC 紀錄重新練習">${UI_ICONS.refresh} 重設未練</button>`
      : '';
    bar.innerHTML = `
      <span style="font-size:12.5px;color:var(--muted);">寫完打卡${mEntry ? `（上次 ${escapeHtml(mEntry.last)}）` : ''}：</span>
      <div class="mastery-btns">${renderMasteryButtonsHtml(targetUva, 'workspace', ['秒寫', '卡一下', '忘了'], extraBtn, { blockGreen, blockGreenReason: lockReason })}</div>
      ${blockGreen ? `<div class="mastery-lock-note" id="wsMasteryLockNote">${UI_ICONS.lock} <span>${escapeHtml(lockReason)}</span></div>` : ''}
    `;
  }
}
function updateProblemMasteryUi(uva) {
  const dotSlot = document.getElementById('probMasteryDotSlot');
  if (dotSlot) dotSlot.innerHTML = masteryDotHtml(uva);
  const bar = document.getElementById('probMasteryBarSlot');
  if (bar) {
    const mEntry = getMasteryEntry(uva);
    bar.innerHTML = `
      <span style="font-size:12.5px;color:var(--muted);">熟練度打卡${mEntry ? `（上次 ${escapeHtml(mEntry.last)}）` : ''}：</span>
      <div class="mastery-btns">${renderMasteryButtonsHtml(uva, 'problem', ['秒寫', '卡一下', '忘了'], '')}</div>
    `;
  }
}
function masteryDotHtml(uva) {
  const e = getMasteryEntry(uva);
  const lvl = e ? e.level : 'none';
  const tip = e
    ? `${e.level === 'green' ? '秒寫' : e.level === 'yellow' ? '卡一下' : '忘了'} · 上次 ${e.last}（練過 ${e.count || 1} 次）`
    : '尚未盲寫紀錄';
  return `<span class="mastery-dot ${lvl}" title="${escapeHtml(tip)}"></span>`;
}
function loadPersonalNotes() {
  try { return JSON.parse(localStorage.getItem(NOTES_STORE) || '{}') || {}; }
  catch (e) { return {}; }
}
function getPersonalNote(code) {
  const m = loadPersonalNotes();
  return String(m[String(code)] || '');
}
const DEFAULT_NOTE_CHIPS = ['要開 long long', 'cin.ignore 吃換行', '邊界 n=0 / 負數', '注意輸出空行', '讀到 EOF 結束'];

function getNoteChipsForProblem(code) {
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === String(code || ''));
  if (c56 && Array.isArray(c56.pitfalls) && c56.pitfalls.length) return c56.pitfalls;
  return DEFAULT_NOTE_CHIPS;
}

function isNoteChipPresent(noteText, chipText) {
  const cur = String(noteText || '');
  const chip = String(chipText || '').trim();
  return !!(chip && cur.includes(chip));
}

function renderPersonalNoteChipsHtml(code, noteText) {
  const chips = getNoteChipsForProblem(code);
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === String(code || ''));
  const hasCustom = !!(c56 && Array.isArray(c56.pitfalls) && c56.pitfalls.length);
  const btns = chips.map((t, idx) => {
    const added = isNoteChipPresent(noteText, t);
    const title = added ? '已加入便利貼（再點一次可移除）' : '點擊加入便利貼';
    return `<button type="button" class="note-quick-chip${added ? ' is-added' : ''}" data-note-code="${escapeHtml(code)}" data-chip-idx="${idx}" aria-pressed="${added ? 'true' : 'false'}" title="${title}" onclick="appendPersonalNoteChip('${escapeHtml(code)}', ${idx})">${added ? '✓' : '+'} ${escapeHtml(t)}</button>`;
  }).join('');
  return `
    <div class="note-quick-chips" data-note-chips-for="${escapeHtml(code)}" aria-label="${hasCustom ? '本題易錯推薦標籤' : '快速插入常見地雷'}">
      <span class="note-quick-label">${hasCustom ? '本題易錯' : '常見地雷'}</span>
      ${btns}
    </div>
  `;
}

function syncPersonalNoteChipsUi(code, noteText) {
  const wrap = document.querySelector(`.note-quick-chips[data-note-chips-for="${String(code || '')}"]`);
  if (!wrap) return;
  const chips = getNoteChipsForProblem(code);
  wrap.querySelectorAll('.note-quick-chip[data-chip-idx]').forEach(btn => {
    const idx = Number(btn.dataset.chipIdx);
    const t = chips[idx];
    if (t == null) return;
    const added = isNoteChipPresent(noteText, t);
    btn.classList.toggle('is-added', added);
    btn.setAttribute('aria-pressed', added ? 'true' : 'false');
    btn.title = added ? '已加入便利貼（再點一次可移除）' : '點擊加入便利貼';
    btn.textContent = `${added ? '✓' : '+'} ${t}`;
  });
}

function savePersonalNote(code, text) {
  const m = loadPersonalNotes();
  const key = String(code);
  const val = String(text || '');
  if (val.trim()) m[key] = val;
  else delete m[key];
  try { localStorage.setItem(NOTES_STORE, JSON.stringify(m)); } catch (e) {}
  cloudNotifyChange();
  const st = document.getElementById('wsNoteSaved');
  if (st) st.textContent = val.trim() ? '已自動保存' : '尚未填寫';
  syncPersonalNoteChipsUi(key, val);
}

// ===== 作答歷程（attempts）與錯誤原因標記 =====
function generateAttemptUuid() {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(16);
      window.crypto.getRandomValues(buf);
      buf[6] = (buf[6] & 0x0f) | 0x40;
      buf[8] = (buf[8] & 0x3f) | 0x80;
      const hex = Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  } catch (e) {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const r = Math.floor(Math.random() * 16);
    const v = ch === 'x' ? r : ((r & 0x3) | 0x8);
    return v.toString(16);
  });
}

function normalizeAttemptResult(raw) {
  const r = String(raw || '').trim().toUpperCase();
  return VALID_ATTEMPT_RESULTS.has(r) ? r : 'OTHER';
}

function normalizeAttemptRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = String(raw.id || '').trim();
  const problemId = String(raw.problemId || '').trim();
  if (!id || !problemId) return null;

  const tsMs = Date.parse(raw.timestamp || '');
  const timestamp = Number.isFinite(tsMs) ? new Date(tsMs).toISOString() : new Date().toISOString();
  const updMs = Date.parse(raw.updatedAt || '');
  const updatedAt = Number.isFinite(updMs) ? new Date(updMs).toISOString() : timestamp;

  const rawDur = Number(raw.durationSec);
  const durationSec = Number.isFinite(rawDur) && rawDur >= 0 ? Math.round(rawDur) : 0;

  const rawHint = Number(raw.maxHintStage);
  const maxHintStage = Number.isFinite(rawHint) ? Math.max(0, Math.min(2, Math.floor(rawHint))) : 0;

  const result = normalizeAttemptResult(raw.result);
  const rawReason = raw.errorReason == null ? '' : String(raw.errorReason).trim();
  const errorReason = result !== 'AC' && ATTEMPT_ERROR_REASON_SET.has(rawReason) ? rawReason : null;

  return {
    id,
    problemId,
    timestamp,
    result,
    durationSec,
    maxHintStage,
    usedAhbi: !!raw.usedAhbi,
    errorReason,
    updatedAt,
  };
}

function mergeAttemptsLists(listA, listB) {
  const byId = new Map();
  const ingest = arr => {
    if (!Array.isArray(arr)) return;
    for (let i = 0; i < arr.length; i++) {
      const rec = normalizeAttemptRecord(arr[i]);
      if (!rec) continue;
      const prev = byId.get(rec.id);
      if (!prev) {
        byId.set(rec.id, rec);
        continue;
      }
      const prevMs = Date.parse(prev.updatedAt || prev.timestamp) || 0;
      const curMs = Date.parse(rec.updatedAt || rec.timestamp) || 0;
      if (curMs > prevMs) {
        byId.set(rec.id, rec);
      } else if (curMs === prevMs && !prev.errorReason && rec.errorReason) {
        byId.set(rec.id, rec);
      }
    }
  };
  ingest(listA);
  ingest(listB);
  const merged = Array.from(byId.values());
  merged.sort((a, b) => (Date.parse(a.timestamp) || 0) - (Date.parse(b.timestamp) || 0));
  return merged.length > MAX_ATTEMPTS_STORE ? merged.slice(-MAX_ATTEMPTS_STORE) : merged;
}

function loadAttempts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ATTEMPTS_STORE) || '[]');
    if (!Array.isArray(raw)) return [];
    return mergeAttemptsLists(raw, []);
  } catch (e) {
    return [];
  }
}

function saveAttempts(list, skipCloudNotify = false) {
  const cleaned = mergeAttemptsLists(list, []);
  try { localStorage.setItem(ATTEMPTS_STORE, JSON.stringify(cleaned)); } catch (e) {}
  if (!skipCloudNotify) cloudNotifyChange();
  return cleaned;
}

function recordAttempt({ problemId, result, durationSec, maxHintStage, usedAhbi }) {
  const nowIso = new Date().toISOString();
  const rec = normalizeAttemptRecord({
    id: generateAttemptUuid(),
    problemId: String(problemId || ''),
    timestamp: nowIso,
    result: normalizeAttemptResult(result),
    durationSec,
    maxHintStage,
    usedAhbi: !!usedAhbi,
    errorReason: null,
    updatedAt: nowIso,
  });
  if (!rec) return null;
  const list = loadAttempts();
  list.push(rec);
  saveAttempts(list);
  return rec;
}

function getAttemptsForProblem(code) {
  const key = String(code || '');
  return loadAttempts()
    .filter(a => a.problemId === key)
    .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
}

function updateAttemptErrorReason(attemptId, reason) {
  const idStr = String(attemptId || '');
  const cleanReason = String(reason || '').trim();
  if (!idStr || !ATTEMPT_ERROR_REASON_SET.has(cleanReason)) return;
  const list = loadAttempts();
  const target = list.find(a => a.id === idStr);
  if (!target || target.result === 'AC') return;

  const nextReason = target.errorReason === cleanReason ? null : cleanReason;
  target.errorReason = nextReason;
  target.updatedAt = new Date().toISOString();
  saveAttempts(list);

  renderWorkspaceReasonSlot(target);
  if (wsCurrentCode && target.problemId === wsCurrentCode) {
    updateWorkspaceHistoryUi(wsCurrentCode);
  }
  showToast(nextReason ? `已標記錯誤原因：${nextReason}` : '已取消錯誤原因標記');
}
function collectAllDrafts() {
  const drafts = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DRAFT_STORE_PREFIX)) {
        const code = k.slice(DRAFT_STORE_PREFIX.length);
        const v = localStorage.getItem(k);
        if (v !== null && v.trim() && v !== CPP_STARTER_TEMPLATE) drafts[code] = v;
      }
    }
  } catch (e) {}
  return drafts;
}
function restoreAllDrafts(drafts) {
  if (!drafts || typeof drafts !== 'object') return;
  Object.keys(drafts).forEach(code => {
    try { localStorage.setItem(DRAFT_STORE_PREFIX + code, String(drafts[code])); } catch (e) {}
  });
  cloudNotifyChange();
}
function exportMasteryJson() {
  const payload = {
    exported_at: new Date().toISOString(),
    mastery: loadMastery(),
    localAc: loadLocalAc(),
    srs: loadSrs(),
    drafts: collectAllDrafts(),
    notes: loadPersonalNotes(),
    attempts: loadAttempts(),
    pacing: loadPacingSettings(),
    mockHistory: typeof loadMockHistory === 'function' ? loadMockHistory() : []
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cpe56-backup-${todayStr()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('已匯出完整備份（含 AC、熟練度、草稿、筆記、作答歷程、配速與模擬考紀錄）');
}
function triggerImportMastery() {
  const isPlainObj = v => !!(v && typeof v === 'object' && !Array.isArray(v));
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.onchange = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const obj = JSON.parse(String(ev.target.result || '{}'));
        if (isPlainObj(obj) && isPlainObj(obj.mastery)) {
          saveMastery(obj.mastery);
          if (isPlainObj(obj.localAc)) saveLocalAc(obj.localAc);
          if (isPlainObj(obj.srs)) saveSrs(obj.srs);
          if (isPlainObj(obj.drafts)) restoreAllDrafts(obj.drafts);
          if (isPlainObj(obj.notes)) {
            try { localStorage.setItem(NOTES_STORE, JSON.stringify(obj.notes)); } catch (err) {}
            cloudNotifyChange();
          }
          if (Array.isArray(obj.attempts)) {
            saveAttempts(mergeAttemptsLists(loadAttempts(), obj.attempts));
          }
          if (isPlainObj(obj.pacing)) {
            savePacingSettings(obj.pacing);
          }
          if (Array.isArray(obj.mockHistory) && typeof loadMockHistory === 'function' && typeof saveMockHistory === 'function') {
            const mergedMap = new Map();
            loadMockHistory().concat(obj.mockHistory).forEach(item => {
              if (item && typeof item === 'object' && item.id) {
                mergedMap.set(String(item.id), item);
              }
            });
            const mergedMock = Array.from(mergedMap.values())
              .sort((a, b) => (Number(b.finishedAt) || 0) - (Number(a.finishedAt) || 0))
              .slice(0, 20);
            saveMockHistory(mergedMock);
          }
          updateHeaderProgress();
          showToast('已成功還原完整學習紀錄（含草稿、筆記、作答歷程、配速與模擬考）！');
          renderMain();
        } else {
          showToast('JSON 格式不符，找不到有效的 mastery 物件');
        }
      } catch (err) {
        showToast('讀取 JSON 失敗，請確認檔案格式');
      }
    };
    reader.readAsText(file);
  };
  inp.click();
}

// ===== 索引 helper =====
function getProblemBySlug(slug) {
  return (DATA.problems || []).find(x => x.slug === slug) || null;
}
function getProblemFlashBackHtml(prob) {
  if (!prob) return '';
  if (prob.flash_back) return prob.flash_back;
  if (prob._flashBackCache) return prob._flashBackCache;
  const rawHtml = String(prob.html || '');
  if (!rawHtml) return '';
  try {
    const startIdx = rawHtml.search(/<h2[^>]*>\s*二、/);
    if (startIdx >= 0) {
      let slice = rawHtml.slice(startIdx);
      const endIdx = slice.search(/<h2[^>]*>\s*四、/);
      if (endIdx > 0) slice = slice.slice(0, endIdx);
      slice = slice.replace(/<hr\s*\/?>\s*$/i, '').trim();
      if (slice) {
        prob._flashBackCache = slice;
        return slice;
      }
    }
  } catch (e) {}
  prob._flashBackCache = rawHtml;
  return rawHtml;
}
function findProblemSlugByUva(uva) {
  const u = String(uva);
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => String(x.uva) === u && x.problem_slug);
  if (c56) return c56.problem_slug;
  const p = (DATA.problems || []).find(x => String(x.uva) === u);
  return p ? p.slug : '';
}
function findCpe56ByUva(uva) {
  const u = String(uva);
  return (DATA.cpe56 && DATA.cpe56.problems || []).find(x => String(x.uva) === u) || null;
}

// ===== 雙玻璃主題切換（日間奶油玻璃 06:00–17:59／夜間深色玻璃 18:00–05:59）=====
const THEME_STORE_KEY = 'cpe_theme_v4';
const THEMES = [
  { id: 'cream', label: '奶油', fullLabel: '奶油玻璃', meta: '#f6f1e7' },
  { id: 'glass', label: '玻璃', fullLabel: '深色玻璃', meta: '#09090b' },
];
function getAutoThemeByTime() {
  const h = new Date().getHours();
  return (h >= 6 && h < 18) ? 'cream' : 'glass';
}
function isThemeManualSaved() {
  try {
    const s = localStorage.getItem(THEME_STORE_KEY);
    return s === 'cream' || s === 'glass';
  } catch (e) {
    return false;
  }
}
function applyTheme(id, persist = true) {
  const fallbackId = getAutoThemeByTime();
  const t = THEMES.find(x => x.id === id) || THEMES.find(x => x.id === fallbackId) || THEMES[0];
  document.documentElement.setAttribute('data-theme', t.id);
  if (persist) {
    try { localStorage.setItem(THEME_STORE_KEY, t.id); } catch (e) {}
  }
  const manual = isThemeManualSaved();
  const optAuto = document.getElementById('themeOptAuto');
  const optCream = document.getElementById('themeOptCream');
  const optGlass = document.getElementById('themeOptGlass');
  if (optAuto) {
    const isAuto = !manual;
    optAuto.classList.toggle('active', isAuto);
    optAuto.setAttribute('aria-pressed', isAuto ? 'true' : 'false');
  }
  if (optCream) {
    const isCream = manual && t.id === 'cream';
    optCream.classList.toggle('active', isCream);
    optCream.setAttribute('aria-pressed', isCream ? 'true' : 'false');
  }
  if (optGlass) {
    const isGlass = manual && t.id === 'glass';
    optGlass.classList.toggle('active', isGlass);
    optGlass.setAttribute('aria-pressed', isGlass ? 'true' : 'false');
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.meta);
  const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleMeta) appleMeta.setAttribute('content', t.id === 'glass' ? 'black-translucent' : 'default');
  // 通知 Ahbi 寵物重新評估跑道狀態
  try { window.dispatchEvent(new Event('resize')); } catch (e) {}
}
function selectThemeAuto() {
  try { localStorage.removeItem(THEME_STORE_KEY); } catch (e) {}
  const autoId = getAutoThemeByTime();
  applyTheme(autoId, false);
  const t = THEMES.find(x => x.id === autoId) || THEMES[0];
  showToast(`已恢復日夜自動切換（目前：${t.fullLabel}）`);
}
function selectThemeManual(id) {
  const cur = document.documentElement.getAttribute('data-theme') || getAutoThemeByTime();
  const wasManual = isThemeManualSaved();
  const t = THEMES.find(x => x.id === id);
  if (!t) return;
  applyTheme(t.id, true);
  if (cur !== t.id || !wasManual) {
    showToast(`已固定為「${t.fullLabel}」主題`);
  }
}
function cycleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || getAutoThemeByTime();
  const idx = THEMES.findIndex(x => x.id === cur);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.id, true);
  showToast(`已切換為「${next.fullLabel}」主題`);
}

function setSettingsMenuOpen(open) {
  const menu = document.getElementById('settingsMenu');
  const btn = document.getElementById('settingsBtn');
  if (!menu || !btn) return;
  menu.hidden = !open;
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  btn.classList.toggle('is-open', open);
}
function toggleSettingsMenu(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  if (typeof setTopClockPopOpen === 'function') setTopClockPopOpen(false);
  const menu = document.getElementById('settingsMenu');
  if (!menu) return;
  setSettingsMenuOpen(menu.hidden);
}
document.addEventListener('click', e => {
  const wrap = document.getElementById('settingsWrap');
  const menu = document.getElementById('settingsMenu');
  if (!wrap || !menu || menu.hidden) return;
  if (!wrap.contains(e.target)) {
    setSettingsMenuOpen(false);
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const isModalOpen = el => !!(el && (!el.hidden || el.classList.contains('open')));
  const shareM = document.getElementById('shareCardModal');
  if (isModalOpen(shareM) && typeof closeShareCardModal === 'function') {
    closeShareCardModal();
    return;
  }
  const kbdM = document.getElementById('kbdModal');
  if (isModalOpen(kbdM) && typeof closeKbdModal === 'function') {
    closeKbdModal();
    return;
  }
  const examDocsM = document.getElementById('examDocsModal');
  if (isModalOpen(examDocsM) && typeof closeExamDocsModal === 'function') {
    closeExamDocsModal();
    return;
  }
  const supModal = document.getElementById('supportModal');
  if (isModalOpen(supModal) && typeof closeSupportModal === 'function') {
    closeSupportModal();
    return;
  }
  const fbModal = document.getElementById('feedbackModal');
  if (isModalOpen(fbModal) && typeof closeFeedbackModal === 'function') {
    closeFeedbackModal();
    return;
  }
  const pdfM = document.getElementById('pdfModal');
  if (isModalOpen(pdfM) && typeof closePdfModal === 'function') {
    closePdfModal();
    return;
  }
  const acct = document.getElementById('accountModal');
  if (isModalOpen(acct) && typeof closeAccountModal === 'function') {
    closeAccountModal();
    return;
  }
  const pwa = document.getElementById('pwaModal');
  if (isModalOpen(pwa) && typeof closePwaGuideModal === 'function') {
    closePwaGuideModal();
    return;
  }
  const clockPop = document.getElementById('topClockPop');
  if (clockPop && !clockPop.hidden && typeof setTopClockPopOpen === 'function') {
    setTopClockPopOpen(false);
    const btn = document.getElementById('topClockBtn');
    if (btn && typeof btn.focus === 'function') btn.focus();
    return;
  }
  const menu = document.getElementById('settingsMenu');
  if (menu && !menu.hidden) {
    setSettingsMenuOpen(false);
    const btn = document.getElementById('settingsBtn');
    if (btn && typeof btn.focus === 'function') btn.focus();
    return;
  }
  const dr = document.getElementById('cheatDrawer');
  if (dr && dr.classList.contains('open') && typeof closeCheatDrawer === 'function') {
    closeCheatDrawer();
    return;
  }
  const bp = document.getElementById('botPanel');
  if (bp && bp.classList.contains('open')) {
    const aiSet = document.getElementById('aiSettings');
    if (aiSet && aiSet.classList.contains('show') && typeof aiToggleSettings === 'function') {
      aiToggleSettings(false);
      return;
    }
    if (typeof toggleBot === 'function') {
      toggleBot();
    }
  }
});
(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_STORE_KEY); } catch (e) {}
  if (saved === 'cream' || saved === 'glass') applyTheme(saved, false);
  else applyTheme(getAutoThemeByTime(), false);
})();

// ===== 頂部列初始化與同步 =====
function updateHeaderProgress() {
  const st = getCpe56ProgressStats();
  const fill = document.getElementById('progFill');
  const acEl = document.getElementById('acPill');
  const miniFill = document.getElementById('progMiniFill');
  if (miniFill) miniFill.style.width = st.pct + '%';
  if (fill) fill.style.width = st.pct + '%';
  if (acEl) acEl.textContent = `${st.acCount}/${st.totalCount}`;
  const dueCnt = getDueSrsProblems().length;
  document.querySelectorAll('[data-due-badge]').forEach(el => {
    if (dueCnt > 0) {
      el.textContent = dueCnt > 99 ? '99+' : String(dueCnt);
      el.hidden = false;
    } else {
      el.textContent = '';
      el.hidden = true;
    }
  });
}
(function initHeader() {
  updateHeaderProgress();
  const updatedEl = document.getElementById('updatedText');
  if (updatedEl) {
    const shortDate = String(DATA.updated_at || '').slice(0, 10);
    updatedEl.textContent = shortDate ? `更新 ${shortDate}` : 'CPE 56 工作台';
    updatedEl.title = `CPE 56 實戰工作台 · 更新於 ${DATA.updated_at}`;
  }
})();

const TAB_TITLES = {
  problems: '題庫',
  drill: '盲寫',
  concepts: '概念積木',
  cheat: 'CPE 速查',
  roadmap: '練功地圖',
};

function setNavActive(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.title = (TAB_TITLES[tab] ? TAB_TITLES[tab] + '｜' : '') + 'CPE 56 隨身手帳';
}

function setWorkspaceWide(isWide) {
  const app = document.getElementById('app');
  if (app) app.classList.toggle('wide', !!isWide);
}

function stopDrillTimerOnly() {
  if (wsDraftMode === 'drill' && wsTimerRunning) {
    wsStopTimer(false);
  }
  if (typeof stopFlashCountdown === 'function') stopFlashCountdown();
}

function leaveWorkspace() {
  if (window.AhbiPet) window.AhbiPet.beforeAppRender();
  document.body.classList.remove('ws-mobile-code-active');
  stopMockCountdownTicker();
  wsJudgeRunToken++;
  wsJudgeRunning = false;
  wsFocusCode = false;
  wsCurrentCode = '';
  wsUsedHint = false;
  wsMaxHintStage = 0;
  wsSolutionSource = '';
  wsUsedAhbi = false;
  wsEnteredAt = 0;
  wsCurrentAttemptId = '';
  wsResetTimer();
  setWorkspaceWide(false);
  document.body.classList.remove('ws-pure-mode');
  closePdfModal();
  if (typeof closeExamDocsModal === 'function') closeExamDocsModal();
}

function backToProblems() {
  switchTab('problems', { restoreScroll: true });
}

function switchTab(tab, opts) {
  const restoreScroll = !!(opts && opts.restoreScroll && tab === 'problems');
  leaveWorkspace();
  if (tab !== 'drill') stopDrillTimerOnly();
  currentTab = tab;
  setNavActive(tab);
  history.replaceState(null, '', '#' + tab);
  renderMain();
  const appEl = document.getElementById('app');
  if (appEl) {
    appEl.classList.remove('page-enter');
    void appEl.offsetWidth;
    appEl.classList.add('page-enter');
  }
  if (restoreScroll && lastProblemsScrollY > 0) {
    const targetY = lastProblemsScrollY;
    const visitCode = lastVisitedProblemCode;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetY, behavior: 'instant' });
      if (visitCode) {
        const el = document.querySelector(`[data-prob-code="${CSS.escape ? CSS.escape(visitCode) : visitCode}"]`);
        if (el) {
          el.classList.remove('just-visited');
          void el.offsetWidth;
          el.classList.add('just-visited');
          setTimeout(() => el.classList.remove('just-visited'), 1600);
        }
      }
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function renderMain() {
  if (window.AhbiPet) window.AhbiPet.beforeAppRender();
  if (currentTab === 'problems') renderProblems();
  else if (currentTab === 'drill') renderDrill();
  else if (currentTab === 'concepts') renderConcepts();
  else if (currentTab === 'cheat') renderCheat();
  else if (currentTab === 'roadmap') renderRoadmap();
  if (window.AhbiPet) window.AhbiPet.setRoute('home');
}

function statusBadgeHtml(state, text) {
  const cls = state === 'ac' ? 'badge-ac' : state === 'wip' ? 'badge-wip' : 'badge-todo';
  return `<span class="badge ${cls}">${escapeHtml(text || (state === 'ac' ? '已 AC' : state === 'wip' ? '練習中' : '待練'))}</span>`;
}

function historyBadgeHtml(item) {
  const cnt = item && item.history_count ? item.history_count : 0;
  if (!cnt) return '';
  const tip = (item.appearances || []).map(a => `${a.date} Q${a.pos || '?'}`).join(' / ');
  return `<span class="badge badge-hist" title="歷屆考過：${escapeHtml(tip)}">歷屆 ${cnt} 次</span>`;
}

const DIFFICULTY_META = {
  '入門': { stars: '★', label: '入門', cls: 'badge-diff-1' },
  '進階': { stars: '★★', label: '進階', cls: 'badge-diff-2' },
  '挑戰': { stars: '★★★', label: '挑戰', cls: 'badge-diff-3' },
};
function difficultyBadgeHtml(diff) {
  const meta = DIFFICULTY_META[diff];
  if (!meta) return '';
  return `<span class="badge badge-diff ${meta.cls}" title="難度：${meta.label}" aria-label="難度：${meta.label}"><span class="diff-stars" aria-hidden="true">${meta.stars}</span><span>${meta.label}</span></span>`;
}

function timeGreeting() {
  const nm = typeof ahbiUserName === 'function' ? ahbiUserName() : '';
  const who = nm ? `${escapeHtml(nm)}，` : '';
  const h = new Date().getHours();
  if (h < 5)  return `夜深了，${who}寫完這題就早點休息。`;
  if (h < 12) return `早安，${who}選一題用註解骨架暖身吧。`;
  if (h < 18) return `午安，${who}今天也穩穩推進進度。`;
  return `晚上好，${who}靜下心把下一題拆乾淨。`;
}

const WELCOME_DISMISSED_KEY = 'cpe56_welcome_dismissed_v1';
let welcomeForceShow = false;
let diffFilterExpanded = false;
let recSkipOffset = 0;

function computeLearningStreak() {
  const today = todayStr();
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const activeDates = new Set();
  const todayProblems = new Set();
  let todayActions = 0;

  const attempts = loadAttempts();
  attempts.forEach(a => {
    const dStr = String(a.timestamp || '').slice(0, 10);
    if (dateRe.test(dStr)) {
      activeDates.add(dStr);
      if (dStr === today) {
        todayActions++;
        if (a.problemId) todayProblems.add(String(a.problemId));
      }
    }
  });

  const lac = loadLocalAc();
  Object.keys(lac).forEach(code => {
    const rec = lac[code];
    const dStr = rec && typeof rec === 'object' ? String(rec.at || '') : '';
    if (dateRe.test(dStr)) {
      activeDates.add(dStr);
      if (dStr === today) {
        todayActions++;
        todayProblems.add(String(code));
      }
    }
  });

  const mastery = loadMastery();
  Object.keys(mastery).forEach(uva => {
    const rec = mastery[uva];
    const dStr = rec && typeof rec === 'object' ? String(rec.last || '') : '';
    if (dateRe.test(dStr)) {
      activeDates.add(dStr);
      if (dStr === today) {
        todayActions++;
        todayProblems.add('uva:' + String(uva));
      }
    }
  });

  let streakDays = 0;
  let cursor = activeDates.has(today) ? today : addDaysStr(today, -1);
  if (activeDates.has(cursor)) {
    while (activeDates.has(cursor)) {
      streakDays++;
      cursor = addDaysStr(cursor, -1);
    }
  }
  return {
    streakDays,
    todayActiveCount: todayProblems.size,
    todayActions,
    practicedToday: activeDates.has(today),
  };
}

function analyzeUserSituation() {
  const today = todayStr();
  const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const cats = (DATA.cpe56 && DATA.cpe56.categories) || [];
  const plan = computePacingPlan({ today });
  const dueList = getDueSrsProblems();
  const mastery = loadMastery();
  const attempts = loadAttempts();
  const drafts = collectAllDrafts();
  const localAc = loadLocalAc();
  const streak = computeLearningStreak();

  const catStats = {};
  cats.forEach(c => {
    catStats[c.id] = { id: c.id, name: c.name, total: 0, ac: 0, green: 0, weak: 0, nonAcAttempts: 0 };
  });

  let acCount = 0;
  c56.forEach(p => {
    const cs = catStats[p.category_id] || (catStats[p.category_id] = {
      id: p.category_id, name: p.category, total: 0, ac: 0, green: 0, weak: 0, nonAcAttempts: 0
    });
    cs.total++;
    const isAc = isCpe56Ac(p);
    if (isAc) {
      acCount++;
      cs.ac++;
    }
    const me = mastery[String(p.uva)];
    if (me && me.level === 'green') cs.green++;
    if (me && (me.level === 'red' || me.level === 'yellow')) cs.weak++;
  });

  const recentCutoff = addDaysStr(today, -7);
  const recentFailedByCode = {};
  const sortedAttempts = [...attempts].sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  let recentFailStreak = 0;
  for (let i = 0; i < sortedAttempts.length; i++) {
    if (sortedAttempts[i].result === 'AC') break;
    recentFailStreak++;
  }

  sortedAttempts.forEach(a => {
    const dStr = String(a.timestamp || '').slice(0, 10);
    const pObj = c56.find(x => String(x.code) === String(a.problemId));
    if (pObj && a.result !== 'AC' && catStats[pObj.category_id]) {
      catStats[pObj.category_id].nonAcAttempts++;
    }
    if (a.result !== 'AC' && dStr >= recentCutoff) {
      const rec = recentFailedByCode[a.problemId] || {
        failCount: 0,
        lastDate: dStr,
        lastResult: a.result,
        lastErrorReason: a.errorReason || '',
      };
      rec.failCount++;
      if (!rec.lastErrorReason && a.errorReason) rec.lastErrorReason = a.errorReason;
      recentFailedByCode[a.problemId] = rec;
    }
  });

  let stage = 'starter';
  let stageLabel = '新手暖身期';
  if (acCount >= 56 || plan.inReviewPhase) {
    stage = 'mastery';
    stageLabel = acCount >= 56 ? '全制霸維持期' : '考前複習衝刺期';
  } else if (acCount >= 28) {
    stage = 'advancing';
    stageLabel = '進階攻克期';
  } else if (acCount >= 8) {
    stage = 'building';
    stageLabel = '穩健推進期';
  }

  return {
    today,
    acCount,
    totalCount: c56.length || 56,
    stage,
    stageLabel,
    plan,
    dueList,
    mastery,
    drafts,
    localAc,
    catStats,
    recentFailedByCode,
    recentFailStreak,
    streak,
  };
}

function computeSmartRecommendations(opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const excludeSet = new Set(Array.isArray(o.excludeCodes) ? o.excludeCodes.map(String) : []);
  const offset = Number.isFinite(Number(o.offset)) ? Math.max(0, Math.floor(Number(o.offset))) : 0;
  const sit = analyzeUserSituation();
  const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const candidates = c56.filter(p => !excludeSet.has(String(p.code)));
  const poolSource = candidates.length ? candidates : c56;

  // 1. 軌道 A：到期複習與接續未完
  const reviewCandidates = [];
  sit.dueList.forEach(d => {
    const p = d.problem;
    if (!p || excludeSet.has(String(p.code))) return;
    const score = 150 + Math.min(80, d.overdue * 20) + Math.max(0, 14 - d.srs.days);
    const reason = d.overdue > 0
      ? `記憶曲線已逾期 ${d.overdue} 天，趁還沒完全忘記用盲寫搶救記憶最有效率。`
      : `今天是這題的記憶曲線到期日（間隔 ${d.srs.days} 天），完成盲寫可推進下一輪長期記憶。`;
    reviewCandidates.push({
      problem: p,
      mode: 'drill',
      track: 'review',
      badge: d.overdue > 0 ? `逾期 ${d.overdue} 天` : '今日到期複習',
      badgeTone: d.overdue > 0 ? 'warn' : 'accent',
      actionLabel: '進入盲寫複習 →',
      reason,
      signals: [
        d.overdue > 0 ? `SRS 逾期 ${d.overdue} 天` : 'SRS 今日到期',
        `間隔 ${d.srs.days} 天`,
        `${p.category_id} ${p.category}`,
      ],
      score,
    });
  });

  // 2. 軌道 B：最佳新題推進（含近期失敗續戰與草稿優先）
  const newCandidates = [];
  poolSource.filter(p => !isCpe56Ac(p)).forEach(p => {
    const cs = sit.catStats[p.category_id] || { total: 4, ac: 0 };
    const failInfo = sit.recentFailedByCode[p.code] || null;
    const hasDraft = !!sit.drafts[p.code];
    const hasNote = !!p.problem_slug;
    const hasSamples = !!(p.samples && p.samples.length);

    let diffScore = 0;
    if (sit.stage === 'starter') {
      diffScore = p.difficulty === '入門' ? 45 : (p.difficulty === '進階' ? 10 : -30);
    } else if (sit.stage === 'building') {
      diffScore = p.difficulty === '入門' ? 30 : (p.difficulty === '進階' ? 35 : 5);
    } else {
      diffScore = p.difficulty === '入門' ? 20 : (p.difficulty === '進階' ? 35 : 38);
    }
    if (sit.recentFailStreak >= 3 && p.difficulty === '入門') {
      diffScore += 22;
    }

    const histScore = Math.min(28, (p.history_count || 0) * 6);
    let catMomentumScore = 0;
    if (cs.ac === cs.total - 1 && cs.total > 1) catMomentumScore = 24;
    else if (cs.ac > 0 && cs.ac < cs.total) catMomentumScore = 14;
    else if (cs.ac === 0) catMomentumScore = 6;

    const friendScore = (hasSamples ? 8 : 0) + (hasNote ? 6 : 0) + Math.max(0, 12 - Math.floor(((p.order || 56) - 1) / 5));
    const resumeScore = (failInfo ? 34 + Math.min(12, failInfo.failCount * 4) : 0) + (hasDraft ? 20 : 0);
    const totalScore = diffScore + histScore + catMomentumScore + friendScore + resumeScore;

    let badge = '推進新題';
    let badgeTone = 'accent';
    let reason = '';
    const signals = [];

    if (failInfo) {
      badge = '接續攻克';
      badgeTone = 'warn';
      const errNote = failInfo.lastErrorReason ? `（上次標記「${failInfo.lastErrorReason}」）` : `（上次 ${failInfo.lastResult}）`;
      reason = `近期已嘗試 ${failInfo.failCount} 次${errNote}，趁解法記憶還熱著再調一次就過！`;
      signals.push(`近期 ${failInfo.failCount} 次未過`);
      if (hasDraft) signals.push('已有草稿');
    } else if (hasDraft) {
      badge = '續寫草稿';
      badgeTone = 'accent';
      reason = `這題編輯器裡已有你寫到一半的草稿，直接接續完成最省時間。`;
      signals.push('保留未完草稿');
    } else if (cs.ac === cs.total - 1 && cs.total > 1) {
      badge = '主題收尾';
      badgeTone = 'good';
      reason = `主題 ${p.category_id}「${p.category}」只差這 1 題就能 ${cs.total}/${cs.total} 全破！`;
      signals.push(`主題差 1 題全破`);
    } else if (sit.recentFailStreak >= 3 && p.difficulty === '入門') {
      badge = '重拾手感';
      badgeTone = 'good';
      reason = `連卡幾題後先寫這題高友善「${p.difficulty}」題，快速找回 AC 節奏。`;
      signals.push('入門暖身');
    } else if (sit.stage === 'starter' && p.difficulty === '入門') {
      reason = p.history_count > 0
        ? `目前為${sit.stageLabel}，這題是「${p.category}」歷屆考過 ${p.history_count} 次的入門高頻題，適合穩穩拿分。`
        : `目前為${sit.stageLabel}，這題難度「入門」且${hasSamples ? '內建範例測資' : '適合打底'}，最適合快速累積進度。`;
    } else if ((p.history_count || 0) >= 3) {
      reason = `歷屆大考出現過 ${p.history_count} 次的「${p.category}」${p.difficulty || ''}必刷題，投資報酬率高。`;
    } else if (cs.ac > 0 && cs.ac < cs.total) {
      reason = `延續你在「${p.category}」（目前 ${cs.ac}/${cs.total}）的解題手感，趁熱推進下一題。`;
    } else {
      reason = `展開新主題 ${p.category_id}「${p.category}」（${p.difficulty || '入門'}），均衡推進本週目標。`;
    }

    if (p.difficulty) signals.push(p.difficulty);
    if (p.history_count > 0) signals.push(`歷屆 ${p.history_count} 次`);
    if (hasSamples) signals.push('含測資');

    newCandidates.push({
      problem: p,
      mode: 'workspace',
      track: failInfo || hasDraft ? 'resume' : 'new',
      badge,
      badgeTone,
      actionLabel: hasDraft ? '續寫這題 →' : '立即開始寫題 →',
      reason,
      signals: signals.slice(0, 3),
      score: totalScore,
    });
  });
  newCandidates.sort((a, b) => b.score - a.score || (a.problem.order || 999) - (b.problem.order || 999));

  // 3. 軌道 C：弱項補強（已 AC 但紅黃燈 / 當初看提示過關 / 從未盲寫）
  const weakCandidates = [];
  poolSource.filter(p => isCpe56Ac(p)).forEach(p => {
    const me = sit.mastery[String(p.uva)];
    const lacRec = sit.localAc[p.code];
    const usedHint = !!(lacRec && typeof lacRec === 'object' && lacRec.usedHint);
    let score = 0;
    let badge = '弱項複習';
    let reason = '';
    const signals = [];

    if (me && me.level === 'red') {
      score = 120;
      badge = '紅燈急救';
      reason = `這題上次標記「忘了重練」，建議不看程式碼再盲寫一次把解法刻進記憶裡。`;
      signals.push('紅燈待補強');
    } else if (me && me.level === 'yellow') {
      score = 92;
      badge = '黃燈鞏固';
      reason = `這題上次「卡一下」，趁記憶還在用盲寫挑戰一次「秒寫」綠燈！`;
      signals.push('黃燈待鞏固');
    } else if (usedHint) {
      score = 76;
      badge = '無提示重練';
      reason = `上次看過提示才 AC，建議嘗試不開提示獨立寫過一次。`;
      signals.push('曾看提示 AC');
    } else if (!me) {
      score = 62;
      badge = '盲寫驗證';
      reason = `這題已 AC 但尚未做過盲寫抽考，花幾分鐘驗證自己真的能秒寫！`;
      signals.push('尚未盲寫打卡');
    } else {
      score = 25;
      badge = '維持手感';
      reason = `高頻題定期保鮮，用盲寫計時測驗一下自己的手速。`;
      signals.push('綠燈保鮮');
    }

    const daysAgo = me && me.last ? daysBetween(me.last, sit.today) : 10;
    score += Math.min(30, daysAgo * 3) + Math.min(18, (p.history_count || 0) * 3);
    if (p.difficulty) signals.push(p.difficulty);
    if (p.history_count > 0) signals.push(`歷屆 ${p.history_count} 次`);

    weakCandidates.push({
      problem: p,
      mode: 'drill',
      track: 'weak',
      badge,
      badgeTone: me && me.level === 'red' ? 'warn' : 'good',
      actionLabel: '進入盲寫補強 →',
      reason,
      signals: signals.slice(0, 3),
      score,
    });
  });
  weakCandidates.sort((a, b) => b.score - a.score || (a.problem.order || 999) - (b.problem.order || 999));

  // 4. 依情境組合主推薦清單與雙備選
  const hasUrgentReview = reviewCandidates.length > 0 && (
    sit.dueList[0].overdue > 0 ||
    sit.dueList.length >= 3 ||
    sit.plan.statusKind === 'met' ||
    sit.plan.inReviewPhase ||
    newCandidates.length === 0
  );

  let ranked = [];
  if (hasUrgentReview) {
    ranked = [...reviewCandidates, ...newCandidates, ...weakCandidates];
  } else if (newCandidates.length > 0) {
    const resumeTop = newCandidates.filter(x => x.track === 'resume');
    const pureNew = newCandidates.filter(x => x.track === 'new');
    ranked = [...resumeTop, ...pureNew, ...reviewCandidates, ...weakCandidates];
  } else {
    ranked = [...reviewCandidates, ...weakCandidates];
  }

  // 依 problem.code 去重，保留高優先項目
  const uniqueRanked = [];
  const seenCode = new Set();
  ranked.forEach(item => {
    const k = String(item.problem.code);
    if (!seenCode.has(k)) {
      seenCode.add(k);
      uniqueRanked.push(item);
    }
  });

  const poolSize = Math.min(uniqueRanked.length, 8);
  const primaryIdx = poolSize > 0 ? (offset % poolSize) : 0;
  const primary = uniqueRanked[primaryIdx] || null;

  // 挑出最多 2 個不同視角的備選題
  const alternatives = [];
  const pickedCodes = new Set(primary ? [String(primary.problem.code)] : []);
  const pickFirstFrom = list => {
    const found = list.find(x => !pickedCodes.has(String(x.problem.code)));
    if (found) {
      pickedCodes.add(String(found.problem.code));
      alternatives.push(found);
    }
  };

  if (primary) {
    if (primary.track === 'review') {
      pickFirstFrom(newCandidates);
      pickFirstFrom(weakCandidates);
    } else if (primary.track === 'new' || primary.track === 'resume') {
      if (reviewCandidates.length) pickFirstFrom(reviewCandidates);
      else pickFirstFrom(weakCandidates);
      pickFirstFrom(newCandidates.filter(x => x.problem.category_id !== primary.problem.category_id));
    } else {
      pickFirstFrom(newCandidates);
      pickFirstFrom(reviewCandidates);
    }
    while (alternatives.length < 2 && uniqueRanked.length > pickedCodes.size) {
      pickFirstFrom(uniqueRanked);
    }
  }

  return {
    situation: sit,
    primary,
    alternatives: alternatives.slice(0, 2),
  };
}

function cycleNextRecommendation() {
  recSkipOffset = (recSkipOffset + 1) % 8;
  const slot = document.getElementById('todayTaskSlot');
  if (slot) slot.innerHTML = renderTodayTaskCard();
  if (currentTab === 'problems' && document.getElementById('problemsListSlot')) {
    updateProblemsList();
  }
}

function launchRecommendedProblem(code, mode) {
  if (!code) return;
  if (mode === 'drill') {
    const due = getDueSrsProblems();
    const isDue = due.some(d => String(d.problem.code) === String(code));
    drillTargetCode = String(code);
    drillSub = 'drill';
    drillScope = isDue ? 'due' : 'cpe56_all';
    drillScopeUserPicked = true;
    drillQueue = [];
    drillIdx = 0;
    drillReveal = 0;
    switchTab('drill');
    return;
  }
  openCpe56Problem(code);
}

window.getNextProblemRecommendation = function (opts) {
  return computeSmartRecommendations(opts);
};

function openDrillDueQueue() {
  drillTargetCode = '';
  drillSub = 'drill';
  drillScope = 'due';
  drillScopeUserPicked = true;
  drillQueue = [];
  drillIdx = 0;
  drillReveal = 0;
  switchTab('drill');
}

function openDrillForCode(code) {
  drillTargetCode = String(code || '');
  drillSub = 'drill';
  drillScope = 'due';
  drillScopeUserPicked = true;
  drillQueue = [];
  drillIdx = 0;
  drillReveal = 0;
  switchTab('drill');
}

function shouldShowWelcomeCard() {
  if (welcomeForceShow) return true;
  try {
    if (localStorage.getItem(WELCOME_DISMISSED_KEY) === '1') return false;
  } catch (e) {}
  const st = getCpe56ProgressStats();
  if (st.acCount > 0) return false;
  return true;
}

function dismissWelcomeCard() {
  welcomeForceShow = false;
  try { localStorage.setItem(WELCOME_DISMISSED_KEY, '1'); } catch (e) {}
  if (currentTab === 'problems' && !wsCurrentCode) {
    renderProblems();
    return;
  }
  const slot = document.getElementById('welcomeCardSlot');
  if (slot) slot.innerHTML = '';
}

function startPracticeFromWelcome() {
  dismissWelcomeCard();
  const rec = computeSmartRecommendations();
  if (rec && rec.primary) {
    launchRecommendedProblem(rec.primary.problem.code, rec.primary.mode);
    return;
  }
  const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const nextTodo = c56.find(p => !isCpe56Ac(p)) || c56[0];
  if (nextTodo) {
    openCpe56Problem(nextTodo.code);
  }
}

function reopenWelcomeCard() {
  welcomeForceShow = true;
  if (typeof setSettingsMenuOpen === 'function') setSettingsMenuOpen(false);
  if (currentTab !== 'problems' || wsCurrentCode) {
    switchTab('problems');
    return;
  }
  renderProblems();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startFlashcardsFromWelcome() {
  dismissWelcomeCard();
  drillSub = 'flashcards';
  switchTab('drill');
}

function renderWelcomeCardHtml() {
  if (!shouldShowWelcomeCard()) return '';
  return `
    <section class="welcome-card" aria-label="新手引導歡迎卡">
      <div class="welcome-head">
        <div class="welcome-title">${UI_ICONS.sparkles} 歡迎來到 CPE 56 隨身手帳（3 步快速上手）</div>
        <button type="button" class="welcome-close-x" onclick="dismissWelcomeCard()" aria-label="關閉歡迎卡" title="關閉">×</button>
      </div>
      <div class="welcome-steps">
        <div class="welcome-step">
          <div class="welcome-step-num">STEP 01</div>
          <div class="welcome-step-title">題庫看解題思路</div>
          <div class="welcome-step-desc">精選 56 題一星必考題，每題皆附考點口訣、陷阱提醒與精簡 C++ 範例。</div>
        </div>
        <div class="welcome-step">
          <div class="welcome-step-num">STEP 02</div>
          <div class="welcome-step-title">瀏覽器直接寫程式判題</div>
          <div class="welcome-step-desc">免安裝編譯器！點題目進工作台就能寫 C++ 並一鍵跑公開與隱藏測資。</div>
        </div>
        <div class="welcome-step">
          <div class="welcome-step-num">STEP 03</div>
          <div class="welcome-step-title">盲寫抽考＋10 秒閃卡</div>
          <div class="welcome-step-desc">系統依記憶曲線（SRS）自動排複習，通勤時也能用手機快刷保溫。</div>
        </div>
      </div>
      <div class="welcome-tip">
        電腦適合在工作台實戰寫程式（按 <strong>?</strong> 看快捷鍵）；手機適合看筆記與刷閃卡。登入 Google 可跨裝置同步，不登入也能直接離線使用。
      </div>
      <div class="welcome-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="startPracticeFromWelcome()">${UI_ICONS.play} 開始第一題練習</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="startFlashcardsFromWelcome()">試刷 10 秒閃卡</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="dismissWelcomeCard()">先自己逛逛</button>
      </div>
    </section>
  `;
}

function renderTodayTaskCard() {
  const plan = computePacingPlan();
  const due = getDueSrsProblems();
  const isPacingOk = plan.statusKind === 'met' || plan.statusKind === 'done';
  const isAllClear = due.length === 0 && isPacingOk;
  const weekPct = plan.inReviewPhase
    ? 100
    : (plan.weeklyTarget > 0 ? Math.min(100, Math.round((plan.weeklyDone / plan.weeklyTarget) * 100)) : 100);

  const badgeText = isAllClear
    ? '今日達標'
    : (plan.inReviewPhase ? plan.statusText : `本週 ${plan.weeklyDone}/${plan.weeklyTarget} 題`);
  const badgeCls = isPacingOk ? 'is-ok' : 'is-soft';

  const rec = computeSmartRecommendations({ offset: recSkipOffset });
  const pri = rec && rec.primary ? rec.primary : null;
  const sit = rec && rec.situation ? rec.situation : null;

  const pacingSummaryHtml = isAllClear
    ? `<span>${UI_ICONS.check} 本週配速與今日複習已全數達標（本週 ${plan.weeklyDone}${plan.inReviewPhase ? '' : `/${plan.weeklyTarget}`} 題）</span>`
    : (plan.inReviewPhase
      ? `<span>本週已新 AC <strong>${plan.weeklyDone}</strong> 題（${escapeHtml(plan.statusText)}）${due.length === 0 ? ' · 今日無到期複習' : ''}</span>`
      : `<span>本週新題 <strong>${plan.weeklyDone}/${plan.weeklyTarget}</strong> 題${plan.weeklyRemaining > 0 ? `（還差 ${plan.weeklyRemaining} 題）` : ''}${due.length === 0 ? ' · 今日無到期複習' : ''}</span>`);

  const srsInlineHtml = due.length > 0 ? `
    <div class="today-hub-srs">
      <span class="today-hub-srs-lbl">到期複習 <strong>${due.length}</strong> 題</span>
      <div class="today-hub-srs-pills">
        ${due.slice(0, 3).map(d => {
          const dueTag = d.overdue > 0 ? `逾期${d.overdue}天` : '今日';
          return `<button type="button" class="today-hub-srs-pill" onclick="openDrillForCode('${escapeHtml(d.problem.code)}')" title="${escapeHtml(d.problem.title)}（${dueTag}）">${escapeHtml(d.problem.code)} · ${dueTag}</button>`;
        }).join('')}
      </div>
      <button type="button" class="today-task-link" onclick="openDrillDueQueue()">全部盲寫 →</button>
    </div>
  ` : '';

  let recHtml = '';
  if (pri) {
    const p = pri.problem;
    const cEsc = escapeHtml(p.code);
    const modeEsc = escapeHtml(pri.mode);
    const metaParts = [
      `主題 ${p.category_id}｜${p.category}`,
      p.history_count > 0 ? `歷屆 ${p.history_count} 次` : '',
      sit ? sit.stageLabel : '',
    ].filter(Boolean);

    const altsHtml = rec.alternatives.length ? `
      <div class="today-hub-alts">
        <span class="today-hub-alts-lbl">也可改練</span>
        <div class="today-hub-alt-list">
          ${rec.alternatives.map(alt => {
            const ap = alt.problem;
            return `
              <button type="button" class="today-hub-alt-btn" onclick="launchRecommendedProblem('${escapeHtml(ap.code)}','${escapeHtml(alt.mode)}')">
                <span class="today-hub-alt-tag">${escapeHtml(alt.badge)}</span>
                <strong>${escapeHtml(ap.code)}</strong>
                <span class="today-hub-alt-title">${escapeHtml(ap.title)}</span>
                <span class="today-hub-alt-arr">→</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    recHtml = `
      <div class="today-hub-rec">
        <div class="today-hub-rec-top">
          <div class="today-hub-rec-main" onclick="launchRecommendedProblem('${cEsc}','${modeEsc}')">
            <div class="today-hub-rec-meta">
              <span class="rec-badge is-${escapeHtml(pri.badgeTone || 'accent')}">${escapeHtml(pri.badge)}</span>
              <span class="card-id">#${String(p.order).padStart(2,'0')} · ${cEsc} · UVa ${escapeHtml(p.uva)}</span>
              ${difficultyBadgeHtml(p.difficulty)}
              ${masteryDotHtml(p.uva)}
            </div>
            <div class="today-hub-rec-title">${escapeHtml(p.title)}</div>
            <div class="today-hub-rec-sub">${escapeHtml(metaParts.join(' · '))}</div>
            <div class="today-hub-rec-reason">${escapeHtml(pri.reason)}</div>
          </div>
          <div class="today-hub-rec-cta">
            <button type="button" class="btn btn-primary today-hub-cta-btn" onclick="launchRecommendedProblem('${cEsc}','${modeEsc}')">${UI_ICONS.play} ${escapeHtml(pri.actionLabel)}</button>
            ${pri.mode === 'drill' ? `<button type="button" class="btn btn-ghost btn-sm" onclick="openCpe56Problem('${cEsc}')">改開工作台</button>` : ''}
          </div>
        </div>
        ${altsHtml}
      </div>
    `;
  }

  return `
    <section class="today-task-card today-hub-card ${isAllClear ? 'is-clear' : ''}" aria-label="今日任務與建議下一題">
      <div class="today-hub-head">
        <div class="today-task-title-row">
          <div class="today-task-title">${UI_ICONS.target} 今日任務</div>
          <span class="pacing-status-pill ${badgeCls}">${escapeHtml(badgeText)}</span>
        </div>
        <div class="today-hub-head-actions">
          ${pri ? `<button type="button" class="rec-swap-btn" onclick="cycleNextRecommendation()" title="換另一道推薦題目">${UI_ICONS.refresh} 換一題</button>` : ''}
          <button type="button" class="today-task-link" onclick="openPacingCard()" title="前往進度分頁查看完整配速計畫">配速計畫 →</button>
        </div>
      </div>

      <div class="today-hub-progress">
        <div class="today-hub-progress-row">${pacingSummaryHtml}</div>
        <div class="plan-track"><div class="plan-fill ${isPacingOk ? 'core' : 'all'}" style="width:${weekPct}%"></div></div>
        ${srsInlineHtml}
      </div>

      ${recHtml}
    </section>
  `;
}

function openPacingCard() {
  roadSub = 'cpe56_map';
  switchTab('roadmap');
  setTimeout(() => {
    const el = document.getElementById('pacingCard');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 40);
}

function setPacingExamDate(dateStr) {
  const cur = loadPacingSettings();
  savePacingSettings({ examDate: dateStr, bufferDays: cur.bufferDays });
  updateHeaderProgress();
  updatePacingUi();
  showToast(`目標考試日已切換為 ${dateStr}`);
}

function setPacingBufferDays(days) {
  const cur = loadPacingSettings();
  savePacingSettings({ examDate: cur.examDate, bufferDays: Number(days) });
  updatePacingUi();
  showToast(`考前緩衝期已設為 ${Number(days)} 天`);
}

function renderPacingCardHtml() {
  const plan = computePacingPlan();
  const isPositive = plan.statusKind === 'met' || plan.statusKind === 'done';
  const weekPct = plan.inReviewPhase
    ? 100
    : (plan.weeklyTarget > 0 ? Math.min(100, Math.round((plan.weeklyDone / plan.weeklyTarget) * 100)) : 100);
  const examOptions = VALID_PACING_EXAMS.map(d => {
    const active = plan.examDate === d;
    return `<button type="button" class="pacing-opt-btn ${active ? 'active' : ''}" aria-pressed="${active}" onclick="setPacingExamDate('${d}')">${escapeHtml(d)}</button>`;
  }).join('');
  const bufferOptions = VALID_PACING_BUFFERS.map(d => {
    const active = plan.bufferDays === d;
    return `<button type="button" class="pacing-opt-btn ${active ? 'active' : ''}" aria-pressed="${active}" onclick="setPacingBufferDays(${d})">${d} 天</button>`;
  }).join('');

  return `
    <section class="pacing-card" id="pacingCard" aria-label="配速計畫">
      <div class="pacing-head">
        <div class="pacing-title-row">
          <div class="pacing-title">${UI_ICONS.target} 配速計畫</div>
          <span class="pacing-status-pill ${isPositive ? 'is-ok' : 'is-soft'}">${escapeHtml(plan.statusText)}</span>
        </div>
        <span class="analytics-privacy-pill">${UI_ICONS.lock} 僅自己可見</span>
      </div>

      <div class="pacing-controls">
        <div class="pacing-ctrl-group">
          <span class="pacing-ctrl-lbl">目標考試日</span>
          <div class="pacing-opt-row" role="group" aria-label="目標考試日">${examOptions}</div>
        </div>
        <div class="pacing-ctrl-group">
          <span class="pacing-ctrl-lbl">考前複習緩衝</span>
          <div class="pacing-opt-row" role="group" aria-label="考前複習緩衝天數">${bufferOptions}</div>
        </div>
      </div>

      <div class="pacing-kpi-grid">
        <div class="pacing-kpi">
          <div class="pacing-kpi-lbl">距離考試</div>
          <div class="pacing-kpi-val">${plan.daysToExam}<span class="unit">天</span></div>
          <div class="pacing-kpi-sub">目標 ${escapeHtml(plan.examDate)}</div>
        </div>
        <div class="pacing-kpi">
          <div class="pacing-kpi-lbl">距離有效截止日</div>
          <div class="pacing-kpi-val">${plan.isPastDeadline ? '複習期' : `${plan.daysToDeadline}<span class="unit">天</span>`}</div>
          <div class="pacing-kpi-sub">${escapeHtml(plan.effectiveDeadline)}（緩衝 ${plan.bufferDays} 天）</div>
        </div>
        <div class="pacing-kpi">
          <div class="pacing-kpi-lbl">剩餘新題</div>
          <div class="pacing-kpi-val">${plan.remainingCount}<span class="unit">題</span></div>
          <div class="pacing-kpi-sub">★ ${plan.remStars.star1} · ★★ ${plan.remStars.star2} · ★★★ ${plan.remStars.star3}</div>
        </div>
        <div class="pacing-kpi">
          <div class="pacing-kpi-lbl">每週新題目標</div>
          <div class="pacing-kpi-val">${plan.inReviewPhase ? '0' : plan.weeklyTarget}<span class="unit">${plan.inReviewPhase ? '題' : '題/週'}</span></div>
          <div class="pacing-kpi-sub">${plan.inReviewPhase ? '專心 SRS 複習與模擬考' : `有效截止前剩 ${plan.remainingWeeks} 週`}</div>
        </div>
      </div>

      <div class="pacing-week-box">
        <div class="pacing-week-head">
          <span>本週新題（${escapeHtml(plan.week.start.slice(5))} ～ ${escapeHtml(plan.week.end.slice(5))}）</span>
          <span>${plan.inReviewPhase
            ? `本週已新 AC <strong>${plan.weeklyDone}</strong> 題`
            : `已完成 <strong>${plan.weeklyDone}</strong> / ${plan.weeklyTarget} 題${plan.weeklyRemaining > 0 ? ` · 還差 ${plan.weeklyRemaining} 題` : ''}`
          }</span>
        </div>
        <div class="plan-track"><div class="plan-fill ${isPositive ? 'core' : 'all'}" style="width:${weekPct}%"></div></div>
      </div>

      <div class="pacing-srs-row">
        <span>今日 SRS 到期複習：<strong>${plan.dueSrsCount}</strong> 題（與新題配速分開計算）</span>
        ${plan.dueSrsCount > 0 ? `<button type="button" class="btn btn-ghost btn-sm" onclick="openDrillDueQueue()">前往盲寫複習 →</button>` : ''}
      </div>

      ${plan.undatedAcCount > 0 ? `<div class="pacing-note">註：原有 ${plan.undatedAcCount} 題已 AC 紀錄沒有完成日期，本週進度從有日期紀錄的新 AC 題目開始統計。</div>` : ''}
    </section>
  `;
}

function updatePacingUi() {
  const todaySlot = document.getElementById('todayTaskSlot');
  if (todaySlot) todaySlot.innerHTML = renderTodayTaskCard();
  const cardSlot = document.getElementById('pacingCardSlot');
  if (cardSlot) cardSlot.innerHTML = renderPacingCardHtml();
  const heroDaysEl = document.getElementById('heroExamDaysVal');
  const heroMonthEl = document.getElementById('heroExamMonthLbl');
  if (heroDaysEl || heroMonthEl) {
    const targetEx = getTargetExam();
    if (heroDaysEl) heroDaysEl.innerHTML = `${getExamDays(targetEx.date)}<span class="unit">天</span>`;
    if (heroMonthEl) heroMonthEl.textContent = `距 ${getExamShortMonth(targetEx.date)}`;
  }
}

function renderHero() {
  const st = getCpe56ProgressStats();
  const nextEx = getTargetExam();
  const diffDays = getExamDays(nextEx.date);
  const shortMonth = getExamShortMonth(nextEx.date);
  const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const mastery = loadMastery();
  const weakCnt = c56.filter(p => {
    const e = mastery[String(p.uva)];
    return isCpe56Ac(p) && e && (e.level === 'red' || e.level === 'yellow');
  }).length;
  const neverDrilledAc = c56.filter(p => isCpe56Ac(p) && !mastery[String(p.uva)]).length;
  const streak = computeLearningStreak();
  const streakHtml = (streak.streakDays > 0 || streak.todayActiveCount > 0) ? `
    <div class="hero-streak-row">
      ${streak.streakDays > 0 ? `<span class="streak-pill">${UI_ICONS.sparkles} 連續練習 ${streak.streakDays} 天</span>` : ''}
      ${streak.todayActiveCount > 0 ? `<span class="streak-pill is-today">${UI_ICONS.check} 今日已練 ${streak.todayActiveCount} 題</span>` : ''}
    </div>
  ` : '';

  const showingWelcome = shouldShowWelcomeCard();
  const heroCardHtml = showingWelcome ? '' : `
    <section class="hero-card">
      <div class="hero-grid">
        <div class="hero-left">
          <div class="hero-top-row">
            <p class="hero-greet">${timeGreeting()}</p>
            ${streakHtml}
          </div>
          <div class="hero-actions">
            <button class="btn btn-ghost" onclick="drillSub='drill';switchTab('drill')">${UI_ICONS.target} 盲寫抽考</button>
            <button class="btn btn-ghost" onclick="openCheatDrawer()">${UI_ICONS.code} 語法小抄</button>
            <button class="btn btn-ghost" onclick="openShareCardModal()">${UI_ICONS.sparkles} 分享進度卡</button>
          </div>
        </div>
        <div class="hero-stats" aria-label="目前學習統計">
          <div class="hero-stat-item">
            <div class="hero-stat-val">${st.acCount}<span class="unit">/${st.totalCount}</span></div>
            <div class="hero-stat-lbl">已 AC（${st.pct}%）</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-val" id="heroExamDaysVal">${diffDays}<span class="unit">天</span></div>
            <div class="hero-stat-lbl" id="heroExamMonthLbl">距 ${escapeHtml(shortMonth)}</div>
          </div>
          <div class="hero-stat-item">
            <div class="hero-stat-val">${weakCnt + neverDrilledAc}<span class="unit">題</span></div>
            <div class="hero-stat-lbl">待覆盤盲寫</div>
          </div>
        </div>
      </div>
      <div class="hero-prog" aria-hidden="true"><div class="hero-prog-fill" style="width:${st.pct}%"></div></div>
    </section>
  `;

  return `
    <div id="welcomeCardSlot">${renderWelcomeCardHtml()}</div>
    ${heroCardHtml}
    <div id="todayTaskSlot">${renderTodayTaskCard()}</div>
    <div id="pwaStripSlot">${renderPwaStripHtml()}</div>
  `;
}

// ===== 分頁 1：CPE 56 題庫 =====
function ensureCatMobileInit(c56Cats, c56Probs) {
  if (catMobileInited) return;
  catMobileInited = true;
  if (window.innerWidth < 860) {
    const firstTodo = c56Probs.find(p => !isCpe56Ac(p));
    if (firstTodo && firstTodo.category_id) catOpenIds.add(firstTodo.category_id);
    else if (c56Cats.length) catOpenIds.add(c56Cats[0].id);
  } else {
    c56Cats.forEach(c => catOpenIds.add(c.id));
  }
}
function toggleCatCard(catId) {
  if (catOpenIds.has(catId)) catOpenIds.delete(catId);
  else catOpenIds.add(catId);
  const isOpen = catOpenIds.has(catId);
  const card = document.querySelector(`.cat-card[data-cat-id="${catId}"]`);
  if (card) {
    card.classList.toggle('is-collapsed', !isOpen);
    const head = card.querySelector('.cat-head');
    if (head) head.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }
  const btn = document.getElementById('catExpandAllBtn');
  const totalCats = (DATA.cpe56 && DATA.cpe56.categories || []).length;
  if (btn) btn.textContent = catOpenIds.size < totalCats ? '全部展開' : '全部收合';
}
function toggleAllCats() {
  const c56Cats = (DATA.cpe56 && DATA.cpe56.categories) || [];
  if (catOpenIds.size < c56Cats.length) c56Cats.forEach(c => catOpenIds.add(c.id));
  else catOpenIds.clear();
  updateProblemsList();
}

function toggleDiffFilterPanel() {
  diffFilterExpanded = !diffFilterExpanded;
  updateProblemsList();
}

function exportPersonalNotesMd() {
  const notes = loadPersonalNotes();
  const c56Probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const rows = c56Probs
    .map(p => ({ p, text: String(notes[String(p.code)] || '').trim() }))
    .filter(item => item.text);
  if (!rows.length) {
    showToast('目前還沒有填寫任何個人易錯便利貼');
    return;
  }
  const lines = [
    `# CPE 56 個人易錯便利貼總整理（共 ${rows.length} 題）`,
    '',
    `> 匯出日期：${todayStr()} ｜ 來源：CPE 56 隨身手帳`,
    '',
  ];
  let lastCat = '';
  rows.forEach(({ p, text }) => {
    const catTitle = `${p.category_id} ${p.category}`;
    if (catTitle !== lastCat) {
      lines.push(`## ${catTitle}`, '');
      lastCat = catTitle;
    }
    const status = isCpe56Ac(p) ? '已 AC' : '待練';
    lines.push(`- **#${String(p.order).padStart(2, '0')} ${p.code} / UVa ${p.uva}（${p.title}）** [${status}]`);
    text.split(/\r?\n/).forEach(ln => {
      if (ln.trim()) lines.push(`  - ${ln.trim()}`);
    });
  });
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `cpe56-notes-${todayStr()}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`已匯出 ${rows.length} 題個人易錯便利貼（Markdown）`);
}

function resetAllProblemFilters() {
  searchQuery = '';
  probFilter = 'all';
  diffFilter = 'all';
  const inp = document.getElementById('probSearchInput');
  if (inp) inp.value = '';
  updateProblemsList();
}

function buildProblemsResultsHtml() {
  const c56Probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const c56Cats = (DATA.cpe56 && DATA.cpe56.categories) || [];
  const q = searchQuery.trim().toLowerCase();
  const mastery = loadMastery();
  const personalNotes = loadPersonalNotes();
  const getNoteText = code => String(personalNotes[String(code)] || '').trim();
  const acCnt = c56Probs.filter(p => isCpe56Ac(p)).length;
  const todoCnt = c56Probs.filter(p => !isCpe56Ac(p)).length;
  const histCnt = c56Probs.filter(p => p.history_count > 0).length;
  const weakCnt = c56Probs.filter(p => {
    const e = mastery[String(p.uva)];
    return e && (e.level === 'red' || e.level === 'yellow');
  }).length;
  const notedCnt = c56Probs.filter(p => !!getNoteText(p.code)).length;

  const matchesStatus = p => {
    const pAc = isCpe56Ac(p);
    if (probFilter === 'ac' && !pAc) return false;
    if (probFilter === 'todo' && pAc) return false;
    if (probFilter === 'history' && !(p.history_count > 0)) return false;
    if (probFilter === 'weak') {
      const e = mastery[String(p.uva)];
      if (!e || (e.level !== 'red' && e.level !== 'yellow')) return false;
    }
    if (probFilter === 'noted' && !getNoteText(p.code)) return false;
    return true;
  };
  const matchesSearch = p => {
    if (!q) return true;
    const pNote = getNoteText(p.code);
    const k = p.knowledge || {};
    const aliases = Array.isArray(k.aliases) ? k.aliases.join(' ') : '';
    const pitfalls = Array.isArray(p.pitfalls) ? p.pitfalls.join(' ') : '';
    return `${p.order} ${p.code} ${p.uva} ${p.title} ${p.category} ${p.difficulty || ''} ${p.note || ''} ${pNote} ${aliases} ${k.core_pattern || ''} ${pitfalls}`.toLowerCase().includes(q);
  };
  const matchesDiff = p => diffFilter === 'all' || p.difficulty === diffFilter;

  const baseForDiff = c56Probs.filter(p => matchesStatus(p) && matchesSearch(p));
  const diffCnt = { '入門': 0, '進階': 0, '挑戰': 0 };
  baseForDiff.forEach(p => {
    if (diffCnt[p.difficulty] !== undefined) diffCnt[p.difficulty]++;
  });

  const filtered = baseForDiff.filter(matchesDiff);
  const hasActiveFilter = !!(q || probFilter !== 'all' || diffFilter !== 'all');

  const filters = [
    ['all', `全部 (${c56Probs.length})`],
    ['ac', `已 AC (${acCnt})`],
    ['todo', `待練 (${todoCnt})`],
    ['history', `歷屆考過 (${histCnt})`],
    ['weak', `紅黃燈補強 (${weakCnt})`],
    ...(notedCnt > 0 || probFilter === 'noted' ? [['noted', `便利貼 (${notedCnt})`]] : []),
  ];

  const diffFilters = [
    ['all', `全部 (${baseForDiff.length})`],
    ['入門', `★ 入門 (${diffCnt['入門']})`],
    ['進階', `★★ 進階 (${diffCnt['進階']})`],
    ['挑戰', `★★★ 挑戰 (${diffCnt['挑戰']})`],
  ];

  const moreLabel = diffFilter !== 'all'
    ? `難度：${escapeHtml(diffFilter)} ${diffFilterExpanded ? '▴' : '▾'}`
    : (diffFilterExpanded ? '收合篩選 ▴' : '更多篩選 ▾');

  const activeFilterBar = hasActiveFilter ? `
    <div class="filter-active-bar">
      <span>篩選結果：<strong>${filtered.length}</strong> / ${c56Probs.length} 題</span>
      <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
        ${probFilter === 'noted' && notedCnt > 0 ? `<button type="button" class="filter-reset-btn" onclick="exportPersonalNotesMd()">${UI_ICONS.download} 匯出便利貼 .md</button>` : ''}
        <button type="button" class="filter-reset-btn" onclick="resetAllProblemFilters()">重設全部篩選</button>
      </span>
    </div>
  ` : '';

  const filterBar = `
    <div class="filter-bar-row">
      <div class="filter-row">
        ${filters.map(([k, lbl]) => `<button class="chip ${probFilter === k ? 'active' : ''}" onclick="probFilter='${k}';updateProblemsList()">${lbl}</button>`).join('')}
      </div>
      <button type="button" class="chip filter-more-btn ${diffFilter !== 'all' ? 'active' : ''}" onclick="toggleDiffFilterPanel()" aria-expanded="${diffFilterExpanded ? 'true' : 'false'}" aria-controls="diffFilterRow">${moreLabel}</button>
    </div>
    ${diffFilterExpanded ? `
      <div class="filter-row diff-filter-row" id="diffFilterRow" role="group" aria-label="題目難度篩選">
        <span class="filter-group-lbl">難度</span>
        ${diffFilters.map(([k, lbl]) => `<button class="chip ${diffFilter === k ? 'active' : ''}" onclick="diffFilter='${k}';updateProblemsList()">${lbl}</button>`).join('')}
      </div>
    ` : ''}
    ${activeFilterBar}
  `;

  const emptyHtml = `
    <div class="empty">
      <div>找不到符合條件的 CPE 56 題目</div>
      ${hasActiveFilter ? '<div style="margin-top:10px;"><button type="button" class="btn btn-ghost btn-sm" onclick="resetAllProblemFilters()">清除全部篩選</button></div>' : ''}
    </div>
  `;

  if (cpe56View === 'map') {
    ensureCatMobileInit(c56Cats, c56Probs);
    const recInfo = computeSmartRecommendations({ offset: recSkipOffset });
    const recCode = recInfo && recInfo.primary ? String(recInfo.primary.problem.code) : '';
    const catCards = c56Cats.map(cat => {
      const items = filtered.filter(p => p.category_id === cat.id);
      if (hasActiveFilter && !items.length) return '';
      const catAc = items.filter(p => isCpe56Ac(p)).length;
      const catPct = items.length ? Math.round((catAc / items.length) * 100) : 0;
      const isComplete = !hasActiveFilter && items.length > 0 && catAc === items.length;
      const isOpen = hasActiveFilter ? true : catOpenIds.has(cat.id);
      const cidEsc = escapeHtml(cat.id);
      return `
        <div class="cat-card ${isOpen ? '' : 'is-collapsed'} ${isComplete ? 'is-complete' : ''}" data-cat-id="${cidEsc}">
          <div class="cat-head" role="button" tabindex="0" aria-expanded="${isOpen}" onclick="toggleCatCard('${cidEsc}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCatCard('${cidEsc}');}">
            <div class="cat-title"><span class="cat-num">${cidEsc}</span>${escapeHtml(cat.name)}</div>
            <span class="cat-head-right">
              <span class="cat-mini-bar" aria-hidden="true"><span class="cat-mini-fill" style="width:${catPct}%"></span></span>
              <span class="cat-prog">${catAc}/${items.length}</span>
              ${isComplete ? `<span class="cat-done-ico" title="本主題已全破">${UI_ICONS.check}</span>` : ''}
              <span class="cat-chevron" aria-hidden="true">▾</span>
            </span>
          </div>
          <div class="cat-prob-list">
            ${items.map(p => {
              const pState = getCpe56State(p);
              const isRec = String(p.code) === recCode;
              const pNote = getNoteText(p.code);
              const pNoteLine = pNote ? pNote.replace(/\s+/g, ' ') : '';
              return `
                <div class="cat-prob-row ${pState === 'ac' ? 'is-ac' : ''} ${isRec ? 'is-recommended' : ''}" data-prob-code="${escapeHtml(p.code)}" onclick="openCpe56Problem('${p.code}')">
                  <div class="cat-prob-main">
                    <div class="cat-prob-code-row">
                      <span class="cat-prob-code">${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)}</span>
                      ${isRec ? '<span class="badge badge-rec">推薦</span>' : ''}
                      ${difficultyBadgeHtml(p.difficulty)}
                      ${pNoteLine && probFilter !== 'noted' ? `<span class="prob-note-ico" title="便利貼：${escapeHtml(pNote)}" aria-label="已有個人便利貼">${UI_ICONS.note}</span>` : ''}
                    </div>
                    <div class="cat-prob-name">${escapeHtml(p.title)}</div>
                    ${pNoteLine && probFilter === 'noted' ? `<div class="prob-note-preview" title="${escapeHtml(pNote)}">${UI_ICONS.note} <span>${escapeHtml(pNoteLine)}</span></div>` : ''}
                  </div>
                  <div class="cat-prob-right">
                    ${masteryDotHtml(p.uva)}
                    ${historyBadgeHtml(p)}
                    ${statusBadgeHtml(pState, getCpe56StateText(p))}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
    const expandBar = hasActiveFilter ? '' : `
      <div class="cat-expand-bar">
        <span>${c56Cats.length} 個主題 · 點擊展開題目</span>
        <button type="button" class="bot-qbtn" id="catExpandAllBtn" onclick="toggleAllCats()">${catOpenIds.size < c56Cats.length ? '全部展開' : '全部收合'}</button>
      </div>
    `;
    const mapBody = catCards ? `<div class="cat-grid">${catCards}</div>` : emptyHtml;
    return `${filterBar}${expandBar}${mapBody}`;
  }

  const recInfoList = computeSmartRecommendations({ offset: recSkipOffset });
  const recCodeList = recInfoList && recInfoList.primary ? String(recInfoList.primary.problem.code) : '';
  const cards = filtered.length ? filtered.map(p => {
    const pState = getCpe56State(p);
    const isRec = String(p.code) === recCodeList;
    const pNote = getNoteText(p.code);
    const pNoteLine = pNote ? pNote.replace(/\s+/g, ' ') : '';
    return `
      <div class="card ${isRec ? 'is-recommended' : ''}" data-prob-code="${escapeHtml(p.code)}" onclick="openCpe56Problem('${p.code}')">
        <div class="card-top">
          <span class="card-id">#${String(p.order).padStart(2,'0')} · ${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)}</span>
          <div class="card-badges">
            ${isRec ? '<span class="badge badge-rec">推薦</span>' : ''}
            ${masteryDotHtml(p.uva)}
            ${difficultyBadgeHtml(p.difficulty)}
            ${historyBadgeHtml(p)}
            ${statusBadgeHtml(pState, getCpe56StateText(p))}
          </div>
        </div>
        <div class="card-title">${escapeHtml(p.title)}</div>
        <div class="card-summary">${escapeHtml(p.category)}${p.note ? ' · ' + escapeHtml(p.note) : ''}${p.last_date ? ' · 最近考出 ' + escapeHtml(p.last_date) : ''}</div>
        ${pNoteLine ? `<div class="prob-note-preview is-card" title="${escapeHtml(pNote)}">${UI_ICONS.note} <span>${escapeHtml(pNoteLine)}</span></div>` : ''}
        <div class="tag-row">
          <span class="tag">${escapeHtml(p.category_id)} ${escapeHtml(p.category)}</span>
          <button type="button" class="ext-link-pill hide-mobile" onclick="event.stopPropagation();openPdfModal('${escapeHtml(p.code)}')">原題 PDF</button>
          <a class="ext-link-pill hide-mobile" href="${escapeHtml(p.video_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">解答影片 ↗</a>
        </div>
      </div>
    `;
  }).join('') : emptyHtml;
  return `${filterBar}<div class="card-list grid-2">${cards}</div>`;
}

function updateProblemsList() {
  const slot = document.getElementById('problemsListSlot');
  if (!slot) {
    renderProblems();
    return;
  }
  slot.innerHTML = buildProblemsResultsHtml();
  const showingMap = cpe56View === 'map';
  document.querySelectorAll('.view-seg-btn').forEach(b => {
    const isMapBtn = b.dataset.view === 'map';
    b.classList.toggle('active', isMapBtn ? showingMap : !showingMap);
  });
}

function switchCpe56View(v) {
  cpe56View = v === 'list' ? 'list' : 'map';
  updateProblemsList();
}

function renderProblems() {
  setWorkspaceWide(false);
  const showingMap = cpe56View === 'map';
  document.getElementById('app').innerHTML = `
    ${renderHero()}
    <div class="search-row">
      <div class="search-wrap">
        <span class="search-ico">${SEARCH_SVG}</span>
        <input class="search-box" id="probSearchInput" type="search" placeholder="搜尋題號、主題、別名或語法" value="${escapeHtml(searchQuery)}" oninput="onSearch(this.value)">
        <kbd class="search-kbd hide-mobile" aria-hidden="true">/</kbd>
      </div>
      <div class="view-seg" role="group" aria-label="檢視模式">
        <button type="button" class="view-seg-btn ${showingMap ? 'active' : ''}" data-view="map" onclick="switchCpe56View('map')">${UI_ICONS.map} 主題</button>
        <button type="button" class="view-seg-btn ${!showingMap ? 'active' : ''}" data-view="list" onclick="switchCpe56View('list')">${UI_ICONS.list} 列表</button>
      </div>
    </div>
    <div id="problemsListSlot">${buildProblemsResultsHtml()}</div>
  `;
}

function onSearch(val) {
  searchQuery = val;
  updateProblemsList();
}

// ===== 站內 YouTube、本機 Judge 工作台與語法小抄抽屜 =====
let wsDraftMode = 'workspace'; // 'workspace' | 'drill'
const drillCodeDrafts = {};
let wsCurrentCode = '';
let wsUsedHint = false;
let wsMaxHintStage = 0;
let wsSolutionSource = '';
let wsUsedAhbi = false;
let wsEnteredAt = 0;
let wsCurrentAttemptId = '';
let wsShowPdf = false;
let wsPdfTall = false;
let pdfViewerMode = '';
let pdfModalCode = '';
let wsShowYt = false;
let wsJudgeOnline = null; // null | true | false
let wsJudgeBase = '';
let wsLastJudge = null;
let wsJudgeRunning = false;
let wsJudgeRunToken = 0;
let cloudJudgePreferGodboltUntil = 0;
let wsCustomInOpen = false;
let wsTimerSec = 0;
let wsTimerRunning = false;
let wsTimerHandle = null;
let wsTimerManualPaused = false;
let cheatDrawerQuery = '';

const CPP_STARTER_TEMPLATE = `#include <bits/stdc++.h>
using namespace std;

int main() {
\t
}
`;

const CPE_SNIPPETS = [
  {
    title: '極簡 4 行起手式（免 return 0）',
    freq: '56 題',
    tags: 'main 標頭 起手式 template bits long long ll',
    code: `#include <bits/stdc++.h>\nusing namespace std;\n// typedef long long ll; // 數字超過 20 億時打開\n\nint main() {\n\t\n}`,
    cpprefPath: 'Input/output > iostream',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/header/iostream'
  },
  {
    title: '三大輸入外框（T組 / 結束訊號 / EOF）',
    freq: '56 題',
    tags: 'while cin eof t組 0結束 輸入 框架 cas',
    code: `// 1. 先給 T 組（29 題最高頻；要印編號加 int cas = 1;）\nint T;\ncin >> T;\nwhile (T--) {\n}\n\n// 2. 讀到 0 或 0 0 結束（19 題）\nint n;\nwhile (cin >> n && n) {\n}\n\n// 3. 讀到檔尾 EOF（8 題）\nstring s;\nwhile (cin >> s) {\n}`,
    cpprefPath: 'Input/output > basic_istream > operator>>',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/io/basic_istream/operator_gtgt'
  },
  {
    title: '範圍迴圈 for (auto &x : v)',
    freq: '18 題',
    tags: 'auto range for 迴圈 讀入 巡覽',
    code: `vector<int> a(n);\nfor (auto &v : a) cin >> v;\nfor (auto &c : s) {\n\t// 逐一處理每個字元 c\n}`,
    cpprefPath: 'C++ language > Statements > Range-based for',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/language/range-for'
  },
  {
    title: 'vector 置物櫃 ＋ push_back',
    freq: '13 題',
    tags: 'vector push_back 陣列 動態',
    code: `vector<int> a(n); // 已知 n 格\nvector<int> ans;\nans.push_back(x);`,
    cpprefPath: 'Containers > vector',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/container/vector'
  },
  {
    title: 'Case 編號 ＋ 組間空行（避禁字 open）',
    freq: '9 題',
    tags: 'case cas 空行 pd pe 輸出格式',
    code: `int pd = 0, cas = 1;\nwhile (T--) {\n\tif (pd++) cout << endl; // 第 2 組起才先空一行\n\tcout << "Case " << cas++ << ": " << ans << endl;\n}`,
    cpprefPath: 'Input/output > Manipulators > endl',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/io/manip/endl'
  },
  {
    title: '拆位數（% 10 / 10）與進制短除法',
    freq: '8 題',
    tags: 'mod 10 拆位數 進制 base 負二進位',
    code: `while (n > 0) {\n\tint d = n % 10; // 取個位數\n\tn /= 10;        // 砍個位數\n}`,
    cpprefPath: 'C++ language > Expressions > Arithmetic operators',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/language/operator_arithmetic'
  },
  {
    title: 'getline 吃換行 ＋ istringstream 拆詞',
    freq: '7 題',
    tags: 'getline istringstream sstream split 整行 空白 換行',
    code: `int T;\ncin >> T;\nstring s;\ngetline(cin, s); // 吃掉 T 後面的殘留換行\nwhile (T--) {\n\tgetline(cin, s);\n\tistringstream sin(s);\n\tint x;\n\twhile (sin >> x) {\n\t\t// 逐一處理每個數字或單字\n\t}\n}`,
    cpprefPath: 'Input/output > basic_istringstream',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/io/basic_istringstream'
  },
  {
    title: 'map 計數分組 ＋ 2D 防出界網格',
    freq: '6 題',
    tags: 'map 計數 count 2d 網格 棋盤 auto',
    code: `map<char, int> m;\nfor (auto &c : s) m[c]++;\nfor (auto &kv : m) {\n\tcout << kv.first << " " << kv.second << endl;\n}\n\n// 2D 免檢查出界（如踩地雷 / 迷宮）\nmap<int, map<int, char>> g;`,
    cpprefPath: 'Containers > map',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/container/map'
  },
  {
    title: 'printf 補零與固定小數位（%02d / %.3lf）',
    freq: '6 題',
    tags: 'printf 補零 小數 格式化 double lf data',
    code: `printf("%.3lf\\n", ans);            // 固定 3 位小數\nprintf("%02d:%02d\\n", h, m);       // 不滿 2 位自動補 0\nprintf("%d-%s-%02d\\n", y, s.data(), d); // string 需加 .data()`,
    cpprefPath: 'Input/output > C-style I/O > printf',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/io/c/fprintf'
  },
  {
    title: 'sort 排序 ＋ reverse 降冪 ＋ 自訂 LESS',
    freq: '6 題',
    tags: 'sort reverse 降冪 自訂比較 less operator',
    code: `sort(a.begin(), a.end());    // 由小到大\nreverse(a.begin(), a.end()); // 反轉即由大到小\n\n// 自訂比較函式：bool LESS(int a, int b) { return abs(a) < abs(b); }\n// sort(a.begin(), a.end(), LESS);`,
    cpprefPath: 'Algorithms > Sorting > sort',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/algorithm/sort'
  },
  {
    title: '.back() / .pop_back()（砍尾端空白・string 堆疊）',
    freq: '5 題',
    tags: 'back pop_back push_back stack 堆疊 括號 空白 pe',
    code: `// 1. 砍掉行尾空白防 PE\nwhile (!s.empty() && s.back() == ' ') s.pop_back();\n\n// 2. 用 string 當 stack 做括號配對\nstring p;\np.push_back(c);\nif (!p.empty() && p.back() == '(') p.pop_back();`,
    cpprefPath: 'Strings > basic_string > pop_back',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/string/basic_string/pop_back'
  },
  {
    title: 'set 自動去重查重 ＋ string(n, c) 重複字元',
    freq: '4 題',
    tags: 'set count insert 去重 string 重複字元',
    code: `set<int> seen;\nseen.insert(x);\nif (seen.count(x)) { /* 已存在 */ }\n\nstring pad = string(n, ' '); // 產生 n 個空白`,
    cpprefPath: 'Containers > set',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/container/set'
  },
  {
    title: '進階：next_permutation / queue / priority_queue / gcd',
    freq: '1~2 題',
    tags: 'next_permutation queue bfs priority_queue gcd 排列 佇列 堆積',
    code: `// 1. 不重複字典序全排列（先 sort 再 do-while）\nsort(s.begin(), s.end());\ndo { cout << s << endl; } while (next_permutation(s.begin(), s.end()));\n\n// 2. queue 先進先出（發牌 / BFS）\nqueue<int> Q; Q.push(x); Q.front(); Q.pop();\n\n// 3. 2 行遞迴 gcd\n// int gcd(int a, int b) { return b ? gcd(b, a % b) : a; }`,
    cpprefPath: 'Algorithms > next_permutation',
    cpprefUrl: 'https://en.cppreference.com/w/cpp/algorithm/next_permutation'
  }
];

function extractYoutubeId(url) {
  if (!url) return '';
  let m = String(url).match(/youtu\.be\/([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  m = String(url).match(/[?&]v=([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  m = String(url).match(/\/embed\/([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  return '';
}

function renderYtEmbedHtml(url, code) {
  const vid = extractYoutubeId(url);
  if (!vid) {
    return `<div class="yt-wrap"><div class="yt-warn">此題影片網址格式無法內嵌，請點擊 <a href="${escapeHtml(url)}" target="_blank" rel="noopener">原頁開啟 YouTube</a>。</div></div>`;
  }
  if (location.protocol === 'file:') {
    return `
      <div class="yt-wrap">
        <div class="yt-warn">
          <strong>提示：以本機檔案（<code>file://</code>）開啟時，YouTube 安全政策會擋下內嵌播放器（錯誤 153）。</strong><br>
          建議直接使用線上網頁版觀看站內解答影片，或點下方按鈕於新分頁開啟：
          <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
            <a class="btn btn-primary btn-sm" href="${escapeHtml(url)}" target="_blank" rel="noopener">↗ 前往 YouTube 觀看</a>
            <button class="btn btn-ghost btn-sm" onclick="toggleYtPlayer('${escapeHtml(code)}')">收起</button>
          </div>
        </div>
      </div>
    `;
  }
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?rel=0`;
  return `
    <div class="yt-wrap">
      <div class="yt-frame-box">
        <iframe src="${embedSrc}" title="CPE 56 解答影片" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      </div>
      <div class="yt-bar">
        <span>站內播放（若學校網路或頻道限制內嵌，可改用原頁開啟）</span>
        <div style="display:flex;gap:6px;">
          <a class="ext-link-pill" href="${escapeHtml(url)}" target="_blank" rel="noopener">↗ 原頁開啟</a>
          <button class="ext-link-pill" onclick="toggleYtPlayer('${escapeHtml(code)}')">收起影片</button>
        </div>
      </div>
    </div>
  `;
}

function toggleYtPlayer(code) {
  wsShowYt = !wsShowYt;
  if (wsShowYt) wsMarkSolutionViewed('video');
  const slot = document.getElementById('ytSlot');
  const btn = document.getElementById('ytToggleBtn');
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  if (!slot || !c56) return;
  slot.innerHTML = wsShowYt ? renderYtEmbedHtml(c56.video_url, code) : '';
  if (btn) btn.innerHTML = wsShowYt ? '收起影片' : `${UI_ICONS.video} 解答影片`;
}

function isMobilePdfBrowser() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

function getPdfViewerMode() {
  if (pdfViewerMode === 'direct' || pdfViewerMode === 'gview') return pdfViewerMode;
  return isMobilePdfBrowser() ? 'gview' : 'direct';
}

function getPdfEmbedSrc(url, mode) {
  if (!url) return '';
  if (mode === 'gview') {
    return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`;
  }
  return `${url}#view=FitH`;
}

function renderPdfEmbedHtml(c56) {
  const mode = getPdfViewerMode();
  const embedSrc = getPdfEmbedSrc(c56.pdf_url, mode);
  const cEsc = escapeHtml(c56.code);
  const switchLabel = mode === 'gview' ? '切換為原生 PDF' : '切換為 Google 檢視器';
  const modeLabel = mode === 'gview' ? 'Google 檢視器' : '瀏覽器原生檢視';
  return `
    <div class="pdf-wrap${wsPdfTall ? ' tall' : ''}" id="wsPdfWrap">
      <div class="pdf-frame-box">
        <iframe src="${escapeHtml(embedSrc)}" title="${cEsc} 原題 PDF" loading="lazy"></iframe>
      </div>
      <div class="pdf-bar">
        <span>站內原題 PDF（${modeLabel} · 若無法顯示可切換檢視模式）</span>
        <div class="pdf-bar-btns">
          <button type="button" class="ext-link-pill" onclick="togglePdfEngine('inline', '${cEsc}')">${switchLabel}</button>
          <button type="button" class="ext-link-pill" id="wsPdfHeightBtn" onclick="togglePdfHeight()">${wsPdfTall ? '標準高度' : '加高檢視'}</button>
          <button type="button" class="ext-link-pill" onclick="openPdfModal('${cEsc}')">放大檢視</button>
          <a class="ext-link-pill" href="${escapeHtml(c56.pdf_url)}" target="_blank" rel="noopener">新分頁 ↗</a>
          <button type="button" class="ext-link-pill" onclick="togglePdfViewer('${cEsc}')">收起 PDF</button>
        </div>
      </div>
    </div>
  `;
}

function togglePdfViewer(code) {
  wsShowPdf = !wsShowPdf;
  const slot = document.getElementById('pdfSlot');
  const btn = document.getElementById('pdfToggleBtn');
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  if (!slot || !c56) return;
  slot.innerHTML = wsShowPdf ? renderPdfEmbedHtml(c56) : '';
  if (btn) btn.innerHTML = wsShowPdf ? `${UI_ICONS.file} 收起原題 PDF` : `${UI_ICONS.file} 原題 PDF`;
}

function togglePdfHeight() {
  wsPdfTall = !wsPdfTall;
  const wrap = document.getElementById('wsPdfWrap');
  const btn = document.getElementById('wsPdfHeightBtn');
  if (wrap) wrap.classList.toggle('tall', wsPdfTall);
  if (btn) btn.textContent = wsPdfTall ? '標準高度' : '加高檢視';
}

function togglePdfEngine(target, code) {
  pdfViewerMode = getPdfViewerMode() === 'gview' ? 'direct' : 'gview';
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  if (!c56) return;
  if (target === 'inline' && wsShowPdf) {
    const slot = document.getElementById('pdfSlot');
    if (slot) slot.innerHTML = renderPdfEmbedHtml(c56);
  } else if (target === 'modal' && pdfModalCode) {
    renderPdfModalContent(c56);
  }
}

function renderPdfModalContent(c56) {
  const titleEl = document.getElementById('pdfModalTitle');
  const actionsEl = document.getElementById('pdfModalActions');
  const bodyEl = document.getElementById('pdfModalBody');
  if (!titleEl || !actionsEl || !bodyEl) return;
  const mode = getPdfViewerMode();
  const embedSrc = getPdfEmbedSrc(c56.pdf_url, mode);
  const cEsc = escapeHtml(c56.code);
  const switchLabel = mode === 'gview' ? '切換為原生 PDF' : '切換為 Google 檢視器';
  const modeLabel = mode === 'gview' ? 'Google 檢視器' : '瀏覽器原生檢視';
  titleEl.textContent = `${c56.code} · UVa ${c56.uva} — ${c56.title}`;
  actionsEl.innerHTML = `
    <button type="button" class="bot-qbtn" onclick="togglePdfEngine('modal', '${cEsc}')">${switchLabel}</button>
    ${wsCurrentCode !== c56.code ? `<button type="button" class="bot-qbtn" onclick="closePdfModal();openCpe56Problem('${cEsc}')">進入工作台</button>` : ''}
    <a class="ext-link-pill" href="${escapeHtml(c56.pdf_url)}" target="_blank" rel="noopener">新分頁 ↗</a>
  `;
  bodyEl.innerHTML = `
    <iframe class="pdf-modal-frame" src="${escapeHtml(embedSrc)}" title="${cEsc} 原題 PDF 預覽"></iframe>
    <div class="pdf-modal-foot">
      <span>目前模式：${modeLabel}（若空白或手機無法載入，可點右上角切換檢視器或改用新分頁）</span>
      <span>按 Esc 或點背景可關閉</span>
    </div>
  `;
}

function openPdfModal(code) {
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  const backdrop = document.getElementById('pdfModalBackdrop');
  const modal = document.getElementById('pdfModal');
  if (!c56 || !backdrop || !modal) return;
  pdfModalCode = code;
  renderPdfModalContent(c56);
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
  document.body.classList.add('pdf-modal-open');
  document.body.style.overflow = 'hidden';
}

function closePdfModal() {
  const backdrop = document.getElementById('pdfModalBackdrop');
  const modal = document.getElementById('pdfModal');
  const bodyEl = document.getElementById('pdfModalBody');
  const actionsEl = document.getElementById('pdfModalActions');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
  if (bodyEl) bodyEl.innerHTML = '';
  if (actionsEl) actionsEl.innerHTML = '';
  pdfModalCode = '';
  document.body.classList.remove('pdf-modal-open');
  document.body.style.overflow = '';
}

function getJudgeCandidates() {
  if (location.protocol.startsWith('http') && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    return [''];
  }
  return [];
}

async function probeJudgeServer() {
  const pill = document.getElementById('judgeStatusPill');
  const saveBtn = document.getElementById('wsSaveBtn');
  for (const base of getJudgeCandidates()) {
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 1300);
      const res = await fetch(base + '/api/health', { signal: ctrl.signal });
      clearTimeout(tid);
      if (res.ok) {
        const info = await res.json();
        wsJudgeBase = base;
        wsJudgeOnline = !!info.ok;
        if (pill) {
          pill.className = 'judge-status-pill ' + (wsJudgeOnline ? 'online' : 'cloud');
          pill.innerHTML = wsJudgeOnline
            ? `<span class="status-dot" aria-hidden="true"></span><span>本機 g++ 已連線 (${escapeHtml(info.std_flag || 'g++')})</span>`
            : `<span class="status-dot" aria-hidden="true"></span><span>雲端 Judge 就緒</span>`;
        }
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.classList.toggle('is-offline-hidden', !wsJudgeOnline);
        }
        return info;
      }
    } catch (e) {}
  }
  wsJudgeOnline = false;
  if (pill) {
    pill.className = 'judge-status-pill cloud';
    pill.innerHTML = '<span class="status-dot" aria-hidden="true"></span><span>雲端 Judge 就緒</span>';
  }
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.classList.add('is-offline-hidden');
  }
  return null;
}

function stripCppCommentsStringsClient(src) {
  return String(src || '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''");
}
function scanCodeWarningsClient(source) {
  const raw = String(source || '');
  const cleaned = stripCppCommentsStringsClient(raw);
  const warnings = [];
  if (/\bopen\b/i.test(raw)) {
    warnings.push({ level: 'error', title: '瘋狂程設禁字警告：open', detail: '程式碼（含註解與字串）偵測到禁字 `open`，考場系統可能會整片報紅，請改用 `first` 或 `flag`。' });
  }
  if (/\bsize_t\b/.test(cleaned) || cleaned.includes('string::npos')) {
    warnings.push({ level: 'warn', title: '型別提醒：避免 size_t / string::npos', detail: '建議改用一般 `int` 索引與比對旗標，比較不易溢位。' });
  }
  if (cleaned.includes('return 0;')) {
    warnings.push({ level: 'info', title: '極簡風格小提醒', detail: 'CPE C++ `main()` 結尾可省略 `return 0;`。' });
  }
  return warnings;
}
function compareOutputClient(actualRaw, expectedRaw) {
  const norm = s => String(s || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const aStr = norm(actualRaw).replace(/\n+$/, '');
  const eStr = norm(expectedRaw).replace(/\n+$/, '');
  const findDiff = () => {
    const al = aStr.split('\n'), el = eStr.split('\n');
    const lim = Math.min(al.length, el.length);
    for (let i = 0; i < lim; i++) if (al[i] !== el[i]) return i + 1;
    return al.length !== el.length ? lim + 1 : 0;
  };
  if (aStr === eStr) return { verdict: 'AC', diff_line: 0 };
  if (aStr.replace(/\s+/g, '') === eStr.replace(/\s+/g, '')) return { verdict: 'PE', diff_line: findDiff() };
  return { verdict: 'WA', diff_line: findDiff() };
}

function stripAnsiCodes(text) {
  return String(text || '')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '')
    .replace(/\[[0-9;]*m\[K(?!\])/g, '');
}

async function execViaJudge0(source, stdin) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source_code: source, language_id: 54, stdin: stdin || '' }),
      signal: ctrl.signal
    });
    clearTimeout(tid);
    if (!res.ok) throw new Error('Judge0 HTTP ' + res.status);
    const j = await res.json();
    const sid = j.status && j.status.id;
    const ms = j.time ? Math.round(parseFloat(j.time) * 1000) : 0;
    if (sid === 6) return { ok: true, engine: '雲端 Judge0', ce: stripAnsiCodes(j.compile_output) || 'Compilation Error', status: 'CE', stdout: '', stderr: '', time_ms: ms };
    if (sid === 5) return { ok: true, engine: '雲端 Judge0', ce: '', status: 'TLE', stdout: j.stdout || '', stderr: '執行逾時', time_ms: ms };
    if (sid >= 7 && sid <= 12) return { ok: true, engine: '雲端 Judge0', ce: '', status: 'RE', stdout: j.stdout || '', stderr: j.stderr || j.message || (j.status && j.status.description) || 'Runtime Error', time_ms: ms };
    if (sid === 3 || sid === 4) return { ok: true, engine: '雲端 Judge0', ce: '', status: 'OK', stdout: j.stdout || '', stderr: j.stderr || '', time_ms: ms };
    return { ok: true, engine: '雲端 Judge0', ce: '', status: 'OTHER', stdout: j.stdout || '', stderr: j.stderr || j.message || (j.status && j.status.description) || '未分類判題狀態', time_ms: ms };
  } catch (e) {
    clearTimeout(tid);
    throw e;
  }
}

async function execViaGodbolt(source, stdin) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('https://godbolt.org/api/compiler/g142/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        source,
        compiler: 'g142',
        options: {
          userArguments: '-O2 -fdiagnostics-color=never',
          compilerOptions: { executorRequest: true },
          executeParameters: { stdin: stdin || '' },
          filters: { execute: true }
        }
      }),
      signal: ctrl.signal
    });
    clearTimeout(tid);
    if (!res.ok) throw new Error('Godbolt HTTP ' + res.status);
    const g = await res.json();
    const joinLines = arr => Array.isArray(arr) ? arr.map(x => x.text || '').join('\n') : '';
    const buildErr = g.buildResult ? stripAnsiCodes(joinLines(g.buildResult.stderr)) : '';
    if (g.buildResult && g.buildResult.code !== 0) {
      return { ok: true, engine: '雲端 Godbolt', ce: buildErr || 'Compilation Error', status: 'CE', stdout: '', stderr: '', time_ms: g.execTime || 0 };
    }
    if (g.timedOut) {
      return { ok: true, engine: '雲端 Godbolt', ce: '', status: 'TLE', stdout: joinLines(g.stdout), stderr: '執行逾時', time_ms: g.execTime || 0 };
    }
    const outStr = Array.isArray(g.stdout) ? g.stdout.map(x => x.text || '').join('\n') : '';
    const errStr = joinLines(g.stderr);
    let status = 'OTHER';
    if (g.didExecute === false) status = 'OTHER';
    else if (g.code === 0) status = 'OK';
    else if (typeof g.code === 'number') status = 'RE';
    return { ok: true, engine: '雲端 Godbolt', ce: '', status, stdout: outStr, stderr: errStr, time_ms: g.execTime || 0 };
  } catch (e) {
    clearTimeout(tid);
    throw e;
  }
}

async function execCloudCpp(source, stdin) {
  const preferGodbolt = Date.now() < cloudJudgePreferGodboltUntil;
  if (preferGodbolt) {
    try {
      return await execViaGodbolt(source, stdin);
    } catch (e1) {
      const res = await execViaJudge0(source, stdin);
      cloudJudgePreferGodboltUntil = 0;
      return res;
    }
  }
  try {
    return await execViaJudge0(source, stdin);
  } catch (e1) {
    const res = await execViaGodbolt(source, stdin);
    cloudJudgePreferGodboltUntil = Date.now() + 3 * 60 * 1000;
    return res;
  }
}

async function runCloudJudge(c56, source, mode, customIn, onProgress, isCancelled) {
  const warnings = scanCodeWarningsClient(source);
  if (!source.trim()) {
    return { engine: '雲端 Judge', verdict: 'CE', compile_error: '程式碼是空的，請先輸入 C++ 程式碼。', warnings, results: [] };
  }
  if (mode === 'run') {
    const r = await execCloudCpp(source, customIn);
    if (r.status === 'CE') return { engine: r.engine, verdict: 'CE', compile_error: r.ce, warnings, results: [] };
    return {
      engine: r.engine,
      verdict: r.status === 'OK' ? 'RUN_OK' : r.status,
      stdout: String(r.stdout || '').replace(/\r\n/g, '\n'),
      stderr: r.stderr || '',
      time_ms: r.time_ms || 0,
      warnings,
      results: []
    };
  }
  const cases = c56.samples || [];
  if (!cases.length) {
    return {
      engine: '雲端 Judge',
      verdict: 'NO_CASES',
      message: '這題尚未匯入範例測資，請先用「自訂輸入測試」貼上原題範例測試，或於電腦匯入 CodingPass 測資包。',
      warnings,
      results: []
    };
  }
  const evalOneCase = async idx => {
    const c = cases[idx];
    const r = await execCloudCpp(source, c.input || '');
    return { idx, c, r };
  };

  if (typeof onProgress === 'function') onProgress(1, cases.length);
  const first = await evalOneCase(0);
  if (typeof isCancelled === 'function' && isCancelled()) return null;
  let engineUsed = first.r.engine || '雲端 Judge';
  if (first.r.status === 'CE') {
    return { engine: engineUsed, verdict: 'CE', compile_error: first.r.ce, warnings, results: [] };
  }

  const rawRuns = new Array(cases.length);
  rawRuns[0] = first;
  if (cases.length > 1) {
    let completed = 1;
    if (typeof onProgress === 'function') onProgress(completed, cases.length);
    const rest = await Promise.all(
      cases.slice(1).map((_, offset) =>
        evalOneCase(offset + 1).then(item => {
          completed++;
          if (!(typeof isCancelled === 'function' && isCancelled()) && typeof onProgress === 'function') {
            onProgress(completed, cases.length);
          }
          return item;
        })
      )
    );
    if (typeof isCancelled === 'function' && isCancelled()) return null;
    rest.forEach(item => { rawRuns[item.idx] = item; });
  }

  const results = [];
  let passed = 0, maxMs = 0, overall = 'AC';
  const prio = { AC: 0, PE: 1, WA: 2, RE: 3, TLE: 4, OTHER: 5 };
  for (let i = 0; i < rawRuns.length; i++) {
    const { c, r } = rawRuns[i];
    engineUsed = r.engine || engineUsed;
    if (r.status === 'CE') {
      return { engine: engineUsed, verdict: 'CE', compile_error: r.ce, warnings, results: [] };
    }
    maxMs = Math.max(maxMs, r.time_ms || 0);
    let verdict = r.status, diffLine = 0;
    if (r.status === 'OK') {
      const cmp = compareOutputClient(r.stdout || '', c.output || '');
      verdict = cmp.verdict;
      diffLine = cmp.diff_line;
    }
    if (verdict === 'AC') passed++;
    if ((prio[verdict] ?? 5) > (prio[overall] ?? 0)) overall = verdict;
    results.push({
      name: c.name || `Sample ${i + 1}`,
      verdict,
      hidden: !!c.hidden,
      time_ms: r.time_ms || 0,
      input: String(c.input || '').replace(/\r\n/g, '\n'),
      expected: String(c.output || '').replace(/\r\n/g, '\n'),
      actual: String(r.stdout || '').replace(/\r\n/g, '\n'),
      stderr: r.stderr || '',
      diff_line: diffLine
    });
  }
  return { engine: engineUsed, verdict: overall, passed, total: cases.length, max_time_ms: maxMs, warnings, results };
}

function highlightCppEditor(code, ghost) {
  const src = String(code || '').replace(/\r\n/g, '\n');
  const re = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|^([ \t]*#\s*include)([ \t]*)(<[^>\n]+>|"(?:\\.|[^"\\\n])*")|^([ \t]*#[a-zA-Z_]\w*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(open)\b|\b(using|namespace|return|if|else|for|while|do|switch|case|default|break|continue|struct|class|const|static|true|false|nullptr|sizeof|typedef|typename|template)\b|\b(int|long|double|float|char|bool|void|short|unsigned|signed|string|vector|map|set|unordered_map|unordered_set|queue|stack|deque|priority_queue|pair|auto)\b|\b(std|cin|cout|endl|getline|sort|reverse|min|max|abs|swap|push_back|pop_back|push|pop|front|top|empty|size|clear|begin|end|find|insert|erase|count|substr|stoi|stoll|to_string|printf|scanf|main)\b|\b(0x[0-9a-fA-F]+|\d+(?:\.\d+)?[uUlLfF]*)\b/gm;
  const gPos = ghost && typeof ghost.pos === 'number' && ghost.pos >= 0 && ghost.pos <= src.length ? ghost.pos : -1;
  const gHtml = gPos >= 0 ? String(ghost.html || '') : '';
  let gInserted = gPos < 0;
  const emitPlain = (from, to) => {
    if (!gInserted && gPos >= from && gPos <= to) {
      gInserted = true;
      return escapeHtml(src.slice(from, gPos)) + gHtml + escapeHtml(src.slice(gPos, to));
    }
    return from < to ? escapeHtml(src.slice(from, to)) : '';
  };
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) out += emitPlain(last, m.index);
    else if (!gInserted && gPos === m.index) {
      gInserted = true;
      out += gHtml;
    }
    if (m[1] !== undefined) out += `<span class="ed-cmt">${escapeHtml(m[1])}</span>`;
    else if (m[2] !== undefined) out += `<span class="ed-pre">${escapeHtml(m[2])}</span>${escapeHtml(m[3])}<span class="ed-str">${escapeHtml(m[4])}</span>`;
    else if (m[5] !== undefined) out += `<span class="ed-pre">${escapeHtml(m[5])}</span>`;
    else if (m[6] !== undefined) out += `<span class="ed-str">${escapeHtml(m[6])}</span>`;
    else if (m[7] !== undefined) out += `<span class="ed-ban" title="瘋狂程設禁字">${escapeHtml(m[7])}</span>`;
    else if (m[8] !== undefined) out += `<span class="ed-kw">${escapeHtml(m[8])}</span>`;
    else if (m[9] !== undefined) out += `<span class="ed-type">${escapeHtml(m[9])}</span>`;
    else if (m[10] !== undefined) out += `<span class="ed-fn">${escapeHtml(m[10])}</span>`;
    else if (m[11] !== undefined) out += `<span class="ed-num">${escapeHtml(m[11])}</span>`;
    last = re.lastIndex;
    if (!gInserted && gPos === last) {
      gInserted = true;
      out += gHtml;
    }
  }
  out += emitPlain(last, src.length);
  if (!gInserted) out += gHtml;
  return out;
}

function wsSyncScroll() {
  const ed = document.getElementById('wsCodeEditor');
  const hl = document.getElementById('wsCodeHighlight');
  const gut = document.getElementById('wsEditorGutter');
  if (!ed) return;
  if (hl) {
    hl.scrollTop = ed.scrollTop;
    hl.scrollLeft = ed.scrollLeft;
  }
  if (gut) gut.scrollTop = ed.scrollTop;
}

const WS_SCROLL_MARGIN_LINES = 6;
let wsCaretScrollRaf = 0;

function wsGetCaretLineIndex(ed) {
  if (!ed) return 0;
  const pos = ed.selectionDirection === 'backward' ? (ed.selectionStart || 0) : (ed.selectionEnd || 0);
  const val = ed.value || '';
  let line = 0;
  for (let i = 0; i < pos && i < val.length; i++) {
    if (val.charCodeAt(i) === 10) line++;
  }
  return line;
}

function wsEnsureCaretVisibleInViewport(ed, caretTop, lineH) {
  if (!ed || document.activeElement !== ed) return;
  const vv = window.visualViewport;
  const keyboardOpen = !!(vv && vv.height < window.innerHeight - 100);
  if (!keyboardOpen && window.innerWidth > 979) return;
  const rect = ed.getBoundingClientRect();
  const caretScreenTop = rect.top + (caretTop - ed.scrollTop);
  const caretScreenBottom = caretScreenTop + lineH;
  const vpTop = vv ? vv.offsetTop : 0;
  const vpHeight = vv ? vv.height : window.innerHeight;
  const safeTop = vpTop + 96;
  const safeBottom = vpTop + vpHeight - 24;
  if (caretScreenBottom > safeBottom) {
    window.scrollBy({ top: caretScreenBottom - safeBottom, behavior: 'auto' });
  } else if (caretScreenTop < safeTop) {
    window.scrollBy({ top: caretScreenTop - safeTop, behavior: 'auto' });
  }
}

function wsEnsureCaretMargin(ed, ensureViewport = false) {
  if (!ed) return;
  const cs = getComputedStyle(ed);
  const lineH = parseFloat(cs.lineHeight) || 22;
  const padTop = parseFloat(cs.paddingTop) || 12;
  const lineIdx = wsGetCaretLineIndex(ed);
  const caretTop = padTop + lineIdx * lineH;
  const caretBottom = caretTop + lineH;
  const viewH = ed.clientHeight;
  if (!viewH) return;
  const maxMargin = Math.max(0, Math.floor((viewH - lineH * 2) / 2));
  const margin = Math.min(WS_SCROLL_MARGIN_LINES * lineH, maxMargin);
  const minScrollTop = caretBottom + margin - viewH;
  const maxScrollTop = caretTop - margin;
  let nextTop = ed.scrollTop;
  if (ed.scrollTop < minScrollTop) {
    nextTop = minScrollTop;
  } else if (ed.scrollTop > maxScrollTop) {
    nextTop = maxScrollTop;
  }
  const maxPossible = Math.max(0, ed.scrollHeight - viewH);
  nextTop = Math.max(0, Math.min(maxPossible, nextTop));
  if (Math.abs(nextTop - ed.scrollTop) >= 1) {
    ed.scrollTop = nextTop;
  }
  wsSyncScroll();
  if (ensureViewport) {
    wsEnsureCaretVisibleInViewport(ed, caretTop, lineH);
  }
}

function wsScheduleCaretMargin(ed, ensureViewport = false) {
  if (!ed) return;
  if (wsCaretScrollRaf) cancelAnimationFrame(wsCaretScrollRaf);
  wsCaretScrollRaf = requestAnimationFrame(() => {
    wsCaretScrollRaf = 0;
    wsEnsureCaretMargin(ed, ensureViewport);
  });
}

if (typeof window !== 'undefined' && window.visualViewport && !window.__wsVvBound) {
  window.__wsVvBound = true;
  window.visualViewport.addEventListener('resize', () => {
    const ed = document.getElementById('wsCodeEditor');
    if (ed && document.activeElement === ed) {
      wsScheduleCaretMargin(ed, true);
    }
  });
}

function wsUpdateCaretLineUi(ed) {
  const editor = ed || document.getElementById('wsCodeEditor');
  const lcEl = document.getElementById('wsLineCount');
  if (!editor || !lcEl) return;
  const val = String(editor.value || '').replace(/\r\n/g, '\n');
  const total = Math.max(1, val.split('\n').length);
  const cur = wsGetCaretLineIndex(editor) + 1;
  lcEl.textContent = `第 ${cur} 行 · 共 ${total} 行`;
}

const WS_CPP_TEMPLATE_WORDS = new Set([
  'using', 'namespace', 'std', 'include', 'iostream', 'main', 'return',
  'int', 'long', 'double', 'float', 'char', 'bool', 'void', 'short',
  'unsigned', 'signed', 'const', 'static', 'auto', 'true', 'false', 'nullptr',
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default',
  'break', 'continue', 'struct', 'class', 'sizeof', 'typedef', 'typename', 'template',
  'ios', 'sync_with_stdio', 'cin', 'tie', 'cout', 'endl'
]);
let wsGhostState = null;
let wsGhostDismissedAt = null;

function wsStripCppNonCodeKeepLen(src) {
  return String(src || '').replace(
    /\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#\s*include[ \t]*(?:<[^>\n]+>|"(?:\\.|[^"\\\n])*")|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/gm,
    m => m.replace(/[^\n]/g, ' ')
  );
}

function wsComputeGhostSuggestion(ed) {
  if (!ed || document.activeElement !== ed) return null;
  if (ed.selectionStart !== ed.selectionEnd) return null;
  const raw = String(ed.value || '');
  const val = raw.replace(/\r\n/g, '\n');
  const pos = ed.selectionStart || 0;
  if (wsGhostDismissedAt && wsGhostDismissedAt.pos === pos && wsGhostDismissedAt.len === val.length) {
    return null;
  }
  const nextCh = val[pos] || '';
  if (/[A-Za-z0-9_]/.test(nextCh)) return null;
  const before = val.slice(0, pos);
  const m = before.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
  if (!m) return null;
  const prefix = m[1];
  if (prefix.length < 2) return null;
  const prefixStart = pos - prefix.length;
  if (prefixStart > 0 && val[prefixStart - 1] === '#') return null;
  if (!wsScanCppContext(before).inCode) return null;

  const cleaned = wsStripCppNonCodeKeepLen(val);
  const wordRe = /\b[A-Za-z_][A-Za-z0-9_]{2,}\b/g;
  const stats = new Map();
  let wm;
  while ((wm = wordRe.exec(cleaned)) !== null) {
    const w = wm[0];
    const start = wm.index;
    const end = start + w.length;
    if (start === prefixStart && end === pos) continue;
    if (w.length <= prefix.length || !w.startsWith(prefix)) continue;
    let info = stats.get(w);
    if (!info) {
      info = {
        word: w,
        count: 0,
        lastBefore: -1,
        nearestDist: Infinity,
        isBuiltin: WS_CPP_TEMPLATE_WORDS.has(w)
      };
      stats.set(w, info);
    }
    info.count++;
    if (end <= prefixStart && start > info.lastBefore) {
      info.lastBefore = start;
    }
    const dist = end <= prefixStart ? (prefixStart - end) : (start - pos);
    if (dist < info.nearestDist) info.nearestDist = dist;
  }
  if (!stats.size) return null;

  let best = null;
  for (const cand of stats.values()) {
    if (!best) { best = cand; continue; }
    const aBefore = cand.lastBefore >= 0;
    const bBefore = best.lastBefore >= 0;
    if (aBefore !== bBefore) { if (aBefore) best = cand; continue; }
    if (cand.isBuiltin !== best.isBuiltin) { if (!cand.isBuiltin) best = cand; continue; }
    if (aBefore && cand.lastBefore !== best.lastBefore) {
      if (cand.lastBefore > best.lastBefore) best = cand;
      continue;
    }
    if (!aBefore && cand.nearestDist !== best.nearestDist) {
      if (cand.nearestDist < best.nearestDist) best = cand;
      continue;
    }
    if (cand.count !== best.count) {
      if (cand.count > best.count) best = cand;
      continue;
    }
    if (cand.word.length < best.word.length) best = cand;
  }
  if (!best) return null;

  const nlIdx = val.indexOf('\n', pos);
  const restOfLine = nlIdx === -1 ? val.slice(pos) : val.slice(pos, nlIdx);
  return {
    prefix,
    word: best.word,
    suffix: best.word.slice(prefix.length),
    pos,
    inline: /^[ \t]*$/.test(restOfLine),
    onFirstLine: before.indexOf('\n') === -1
  };
}

function wsSyncHighlight() {
  const ed = document.getElementById('wsCodeEditor');
  const inner = document.getElementById('wsCodeHighlightInner');
  const gut = document.getElementById('wsEditorGutter');
  if (!ed) return;
  const val = String(ed.value || '').replace(/\r\n/g, '\n');
  wsGhostState = wsComputeGhostSuggestion(ed);
  if (inner) {
    let ghost = null;
    if (wsGhostState) {
      const ghostHtml = wsGhostState.inline
        ? `<span class="ed-ghost">${escapeHtml(wsGhostState.suffix)}</span>`
        : `<span class="ed-ghost-anchor"><span class="ed-ghost-pill${wsGhostState.onFirstLine ? ' below' : ''}">${escapeHtml(wsGhostState.word)}<span class="ed-ghost-kbd">Tab</span></span></span>`;
      ghost = { pos: wsGhostState.pos, html: ghostHtml };
    }
    const html = highlightCppEditor(val, ghost);
    inner.innerHTML = val.endsWith('\n') ? html + ' ' : (html || ' ');
  }
  if (gut) {
    const count = Math.max(1, val.split('\n').length);
    const nums = [];
    for (let i = 1; i <= count; i++) nums.push(i);
    gut.textContent = nums.join('\n');
  }
  wsUpdateCaretLineUi(ed);
  wsSyncScroll();
}

function wsScanCppContext(text) {
  let state = 'code';
  let lineStart = 0;
  const braceIndents = [];
  const src = String(text || '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '\n') {
      if (state === 'lineComment' || state === 'string' || state === 'char') state = 'code';
      lineStart = i + 1;
      continue;
    }
    if (state === 'lineComment') continue;
    if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i++;
      }
      continue;
    }
    if (state === 'string') {
      if (ch === '\\') i++;
      else if (ch === '"') state = 'code';
      continue;
    }
    if (state === 'char') {
      if (ch === '\\') i++;
      else if (ch === '\'') state = 'code';
      continue;
    }
    if (ch === '/' && next === '/') {
      state = 'lineComment';
      i++;
    } else if (ch === '/' && next === '*') {
      state = 'blockComment';
      i++;
    } else if (ch === '"') {
      state = 'string';
    } else if (ch === '\'') {
      state = 'char';
    } else if (ch === '{') {
      const m = src.slice(lineStart, i).match(/^[ \t]*/);
      braceIndents.push(m ? m[0] : '');
    } else if (ch === '}') {
      if (braceIndents.length) braceIndents.pop();
    }
  }
  return {
    inCode: state === 'code',
    matchingIndent: braceIndents.length ? braceIndents[braceIndents.length - 1] : null
  };
}

function wsReplaceRange(ed, start, end, text, newSelStart, newSelEnd) {
  if (!ed) return;
  ed.focus();
  ed.setSelectionRange(start, end);
  let ok = false;
  try {
    if (document.execCommand) ok = document.execCommand('insertText', false, text);
  } catch (e) { ok = false; }
  if (!ok) {
    ed.value = ed.value.slice(0, start) + text + ed.value.slice(end);
  }
  ed.setSelectionRange(newSelStart, newSelEnd);
  if (ed.id === 'wsCodeEditor') wsAutoStartTimer();
}

function wsInsertSym(sym) {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  const s = ed.selectionStart || 0;
  const end = ed.selectionEnd || 0;
  const pos = sym === '""' || sym === '{}' || sym === '()' ? s + 1 : s + sym.length;
  wsReplaceRange(ed, s, end, sym, pos, pos);
  wsSaveDraft(wsCurrentCode, ed.value);
  wsSyncHighlight();
  wsScheduleCaretMargin(ed, true);
}

function wsCopyCode() {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  if (!ed.value.trim()) {
    showToast('目前編輯區是空的');
    return;
  }
  copyTextSafe(ed.value).then(() => showToast('已複製程式碼'));
}

function wsUpdateTimerUi() {
  const el = document.getElementById('wsTimerVal');
  const btn = document.getElementById('wsTimerBtn');
  if (el) el.textContent = formatTimer(wsTimerSec);
  if (btn) btn.textContent = wsTimerRunning ? '暫停' : '計時';
}
function wsStartTimer() {
  if (wsTimerRunning) return;
  clearInterval(wsTimerHandle);
  wsTimerRunning = true;
  wsTimerManualPaused = false;
  wsTimerHandle = setInterval(() => {
    wsTimerSec++;
    const el = document.getElementById('wsTimerVal');
    if (el) el.textContent = formatTimer(wsTimerSec);
  }, 1000);
  wsUpdateTimerUi();
}
function wsStopTimer(manual = false) {
  if (manual) wsTimerManualPaused = true;
  if (!wsTimerRunning) {
    wsUpdateTimerUi();
    return;
  }
  clearInterval(wsTimerHandle);
  wsTimerHandle = null;
  wsTimerRunning = false;
  wsUpdateTimerUi();
}
function wsAutoStartTimer() {
  if (wsTimerRunning || wsTimerManualPaused || wsJudgeRunning) return;
  if (!wsCurrentCode) return;
  wsStartTimer();
}
function wsToggleTimer() {
  if (wsTimerRunning) {
    wsStopTimer(true);
  } else {
    wsStartTimer();
  }
}
function wsResetTimer() {
  clearInterval(wsTimerHandle);
  wsTimerHandle = null;
  wsTimerRunning = false;
  wsTimerManualPaused = false;
  wsTimerSec = 0;
  wsUpdateTimerUi();
}

function wsLoadDraft(code) {
  if (wsDraftMode === 'mock') {
    try {
      const saved = localStorage.getItem(MOCK_DRAFT_PREFIX + code);
      return saved !== null ? saved : CPP_STARTER_TEMPLATE;
    } catch (e) { return CPP_STARTER_TEMPLATE; }
  }
  if (wsDraftMode === 'drill') {
    return Object.prototype.hasOwnProperty.call(drillCodeDrafts, code)
      ? drillCodeDrafts[code]
      : CPP_STARTER_TEMPLATE;
  }
  try {
    const saved = localStorage.getItem(DRAFT_STORE_PREFIX + code);
    return saved !== null ? saved : CPP_STARTER_TEMPLATE;
  } catch (e) { return CPP_STARTER_TEMPLATE; }
}
function wsSaveDraft(code, val) {
  if (wsDraftMode === 'mock') {
    try { localStorage.setItem(MOCK_DRAFT_PREFIX + code, val); } catch (e) {}
    return;
  }
  if (wsDraftMode === 'drill') {
    drillCodeDrafts[code] = val;
    return;
  }
  try { localStorage.setItem(DRAFT_STORE_PREFIX + code, val); } catch (e) {}
  cloudNotifyChange();
}
function formatCppIndent(src) {
  const lines = String(src || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let depth = 0;
  let inBlockCmt = false;
  const out = [];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }

    // 計算開頭的 } 數量以及整行的淨 { / } 變化（忽略註解與字串）
    let leadingClose = 0;
    let countingLead = !inBlockCmt;
    let netDelta = 0;
    let inDq = false;
    let inSq = false;
    let j = 0;
    while (j < trimmed.length) {
      const ch = trimmed[j];
      const nxt = trimmed[j + 1] || '';
      if (inBlockCmt) {
        if (ch === '*' && nxt === '/') {
          inBlockCmt = false;
          j += 2;
          continue;
        }
        j++;
        continue;
      }
      if (inDq) {
        if (ch === '\\') { j += 2; continue; }
        if (ch === '"') inDq = false;
        j++;
        continue;
      }
      if (inSq) {
        if (ch === '\\') { j += 2; continue; }
        if (ch === "'") inSq = false;
        j++;
        continue;
      }
      if (ch === '/' && nxt === '/') break;
      if (ch === '/' && nxt === '*') {
        inBlockCmt = true;
        countingLead = false;
        j += 2;
        continue;
      }
      if (ch === '"') { inDq = true; countingLead = false; j++; continue; }
      if (ch === "'") { inSq = true; countingLead = false; j++; continue; }
      if (ch === '}' && countingLead) {
        leadingClose++;
      } else if (ch !== ' ' && ch !== '\t') {
        countingLead = false;
        if (ch === '{') netDelta++;
        else if (ch === '}') netDelta--;
      }
      j++;
    }

    const lineDepth = Math.max(0, depth - leadingClose);
    const isPreproc = trimmed.startsWith('#');
    const isLabel = /^(?:case\b[^:]*:|default\s*:|(?:public|private|protected)\s*:)/.test(trimmed);
    const finalDepth = isPreproc ? 0 : (isLabel ? Math.max(0, lineDepth - 1) : lineDepth);
    out.push('\t'.repeat(finalDepth) + trimmed);
    depth = Math.max(0, lineDepth + netDelta);
  }
  return out.join('\n');
}

function wsFormatCode() {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  const orig = ed.value;
  if (!orig.trim()) {
    showToast('編輯區目前是空的');
    return;
  }
  const formatted = formatCppIndent(orig);
  if (formatted === orig.replace(/\r\n/g, '\n')) {
    showToast('縮排已經很整齊囉');
    return;
  }
  const prevCaret = Math.min(ed.selectionStart || 0, formatted.length);
  wsReplaceRange(ed, 0, orig.length, formatted, prevCaret, prevCaret);
  wsSaveDraft(wsCurrentCode, ed.value);
  wsSyncHighlight();
  showToast('已自動整理縮排（可按 Ctrl+Z 復原）');
}

function wsInsertTemplate() {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  if (ed.value.trim() && !confirm('目前編輯區有內容，確定要用空白起手式覆蓋嗎？')) return;
  ed.value = CPP_STARTER_TEMPLATE;
  wsSaveDraft(wsCurrentCode, ed.value);
  wsSyncHighlight();
  const pos = CPP_STARTER_TEMPLATE.indexOf('\t') + 1;
  ed.focus();
  if (pos > 0) ed.setSelectionRange(pos, pos);
}
function wsClearEditor() {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  if (ed.value.trim() && !confirm('確定清空目前程式碼？')) return;
  ed.value = '';
  wsSaveDraft(wsCurrentCode, '');
  wsSyncHighlight();
  ed.focus();
}
function wsUseSampleInput(encodedInput) {
  const txt = decodeURIComponent(encodedInput);
  if (window.innerWidth < 980) setWsMobilePane('code');
  const box = document.getElementById('wsCustomInput');
  const det = document.getElementById('wsCustomDetails');
  if (det) det.open = true;
  if (box) {
    box.value = txt;
    box.focus();
    showToast('已將範例輸入帶入自訂測試區');
  }
}

function visualizeWhitespace(line) {
  return escapeHtml(line)
    .replace(/ /g, '<span class="diff-ws">·</span>')
    .replace(/\t/g, '<span class="diff-ws">→</span>');
}
function renderDiffLinesHtml(text, hitLine) {
  const norm = String(text || '').replace(/\r\n/g, '\n');
  if (!norm) return '<span style="color:var(--muted);">（無輸出）</span>';
  return norm.split('\n').map((ln, idx) => {
    const content = visualizeWhitespace(ln) + '<span class="diff-ws">↵</span>';
    return hitLine && idx + 1 === hitLine
      ? `<span class="diff-line-hit">${content}</span>`
      : `<span>${content}\n</span>`;
  }).join('');
}

function translateCppCompileError(errText) {
  const lines = String(errText || '').split('\n');
  const tips = [];
  const seen = new Set();
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const m = ln.match(/(?:^|\b(?:main\.cpp|<source>|[^:\s]+\.cpp)):(\d+):(?:\d+:)?\s*error:\s*(.+)$/i);
    if (!m) continue;
    const lineNo = parseInt(m[1], 10);
    const body = m[2];
    let msg = '';
    if (/stray ['`‘]?\\/.test(body)) msg = `第 ${lineNo} 行混入了全形字元（例如中文分號；、全形空白或引號），請改成半形英文符號`;
    else if (/expected ['`‘]?;['`’]?/.test(body)) msg = `第 ${lineNo} 行（或上一行結尾）可能少了分號 ;`;
    else if (/was not declared in this scope/.test(body)) msg = `第 ${lineNo} 行出現未宣告的變數或函式（檢查拼字、大小寫或宣告位置）`;
    else if (/does not name a type/.test(body)) msg = `第 ${lineNo} 行型別拼寫錯誤（如 string/vector），或把執行語句寫在 main() 外面了`;
    else if (/expected ['`‘]?\}['`’]?/.test(body)) msg = `第 ${lineNo} 行附近可能少了右大括號 }`;
    else if (/expected ['`‘]?\)['`’]?/.test(body)) msg = `第 ${lineNo} 行可能少了右括號 )`;
    else if (/expected ['`‘]?\][\x27`’]?/.test(body)) msg = `第 ${lineNo} 行陣列或索引可能少了右中括號 ]`;
    else if (/missing terminating|unterminated/.test(body)) msg = `第 ${lineNo} 行的字串 " " 或字元 ' ' 少了收尾引號`;
    else if (/no match for ['`‘]?operator(<<|>>)['`’]?/.test(body)) msg = `第 ${lineNo} 行的 cin >> 或 cout << 型別不合，無法直接輸入／輸出整個物件`;
    else if (/no matching function for call to/.test(body)) msg = `第 ${lineNo} 行呼叫函式的參數個數或型別不符（例如 min/max 兩邊型別不同，或 vector 需用 begin()/end()）`;
    else if (/cannot convert|invalid conversion/.test(body)) msg = `第 ${lineNo} 行型別無法自動轉換（檢查 string、char、int 或陣列指標是否混用）`;
    else if (/invalid operands of types/.test(body)) msg = `第 ${lineNo} 行運算子兩側型別不相容（例如對 double 取餘數 % 或字串直接加數字）`;
    else if (/conflicting declaration/.test(body)) msg = `第 ${lineNo} 行的變數名稱與同一區塊既有變數型別衝突`;
    else if (/redeclaration of/.test(body)) msg = `第 ${lineNo} 行的變數在同一區塊被重複宣告了`;
    else if (/lvalue required/.test(body)) msg = `第 ${lineNo} 行賦值符號 = 左邊不是可修改的變數（檢查是否把比較 == 誤打成 =）`;
    else if (/invalid types/.test(body)) msg = `第 ${lineNo} 行疑似拿非陣列變數當陣列用 [ ]（例如把 int 當陣列）`;
    else if (/expected primary-expression/.test(body)) msg = `第 ${lineNo} 行語法不完整（檢查是否多打符號、漏寫條件或括號不對稱）`;
    if (msg) {
      const key = `${lineNo}:${msg}`;
      if (!seen.has(key)) {
        seen.add(key);
        tips.push({ line: lineNo, msg });
        if (tips.length >= 4) break;
      }
    }
  }
  return tips;
}

function wsJumpToLine(lineNo) {
  const ed = document.getElementById('wsCodeEditor');
  if (!ed) return;
  const lines = ed.value.split('\n');
  const target = Math.max(1, Math.min(lineNo, lines.length));
  let pos = 0;
  for (let i = 0; i < target - 1; i++) pos += lines[i].length + 1;
  ed.focus();
  ed.setSelectionRange(pos, pos + (lines[target - 1] || '').length);
  ed.scrollTop = Math.max(0, (target - 4) * 22);
  wsSyncScroll();
}

function formatDurationHuman(sec) {
  const n = Math.max(0, Math.round(Number(sec) || 0));
  if (n < 60) return `${n} 秒`;
  const m = Math.floor(n / 60);
  const s = n % 60;
  if (m < 60) return `${m} 分 ${String(s).padStart(2, '0')} 秒`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h} 小時 ${rm} 分`;
}

function formatDurationCompact(sec) {
  const n = Math.max(0, Math.round(Number(sec) || 0));
  if (n < 60) return `${n}s`;
  const m = Math.floor(n / 60);
  const s = n % 60;
  if (m < 60) return `${m}m ${String(s).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return `${h}h ${rm}m`;
}

function formatAttemptTimeShort(isoStr) {
  const ms = Date.parse(isoStr || '');
  if (!Number.isFinite(ms)) return '-';
  const d = new Date(ms);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function computeWorkspaceDurationSec() {
  if (wsTimerRunning || wsTimerSec > 0) return Math.max(0, Math.round(wsTimerSec));
  if (wsEnteredAt > 0) return Math.max(0, Math.round((Date.now() - wsEnteredAt) / 1000));
  return 0;
}

function getMasteryLockReason() {
  return wsSolutionSource === 'video'
    ? '已看過解答影片，「秒寫」已停用，本次最高只能選「卡一下」'
    : '已看過解答，「秒寫」已停用，本次最高只能選「卡一下」';
}

function wsMarkSolutionViewed(source = 'solution') {
  wsUsedHint = true;
  if (wsMaxHintStage < 2) {
    wsMaxHintStage = 2;
  }
  if (!wsSolutionSource) {
    wsSolutionSource = source || 'solution';
  }
  if (wsCurrentCode) {
    const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === wsCurrentCode);
    if (c56) {
      if (wsDraftMode === 'drill') updateDrillMasteryUi(c56.uva, c56.code);
      else updateWorkspaceMasteryUi(c56.uva, c56.code);
    }
  }
}

function wsOnHintToggle(stage, isOpen) {
  if (!isOpen) return;
  wsUsedHint = true;
  if (stage >= 2) {
    wsMarkSolutionViewed('solution');
    return;
  }
  if (stage > wsMaxHintStage) {
    wsMaxHintStage = stage;
  }
}

function renderWorkspaceReasonSlot(attempt) {
  const slot = document.getElementById('wsReasonSlot');
  if (!slot) return;
  if (!attempt || attempt.result === 'AC') {
    slot.innerHTML = '';
    return;
  }
  const curReason = attempt.errorReason || '';
  const idEsc = escapeHtml(attempt.id);
  slot.innerHTML = `
    <div class="attempt-reason-box" aria-label="標記錯誤原因">
      <div class="attempt-reason-head">
        <span>標記這次錯在哪（選填，可隨時修改）</span>
        <span class="attempt-reason-status">${curReason ? `已標記：${escapeHtml(curReason)}` : '未標記'}</span>
      </div>
      <div class="attempt-reason-chips">
        ${ATTEMPT_ERROR_REASONS.map(reason => {
          const active = curReason === reason;
          const rEsc = escapeHtml(reason);
          return `<button type="button" class="reason-chip ${active ? 'active' : ''}" aria-pressed="${active}" onclick="updateAttemptErrorReason('${idEsc}','${rEsc}')">${rEsc}</button>`;
        }).join('')}
      </div>
    </div>
  `;
}

function renderWorkspaceHistoryHtml(code, keepOpen) {
  const list = getAttemptsForProblem(code);
  const recent = list.slice(0, 10);
  const badgeClsMap = {
    AC: 'is-ac',
    WA: 'is-wa',
    CE: 'is-ce',
    RE: 'is-re',
    TLE: 'is-tle',
    OTHER: 'is-other',
  };
  const bodyHtml = recent.length
    ? `
      <div class="ws-history-list">
        ${recent.map(a => {
          const bCls = badgeClsMap[a.result] || 'is-other';
          const hintTag = a.maxHintStage >= 2
            ? '<span class="ws-history-tag">看解答</span>'
            : (a.maxHintStage === 1 ? '<span class="ws-history-tag">看骨架</span>' : '');
          const ahbiTag = a.usedAhbi ? '<span class="ws-history-tag">Ahbi</span>' : '';
          const reasonTag = a.errorReason
            ? `<span class="ws-history-reason">${escapeHtml(a.errorReason)}</span>`
            : '';
          return `
            <div class="ws-history-row">
              <div class="ws-history-main">
                <span class="ws-history-badge ${bCls}">${escapeHtml(a.result)}</span>
                <span class="ws-history-time">${escapeHtml(formatAttemptTimeShort(a.timestamp))}</span>
                <span class="ws-history-dur">${escapeHtml(formatDurationCompact(a.durationSec))}</span>
                ${reasonTag}
                ${hintTag}
                ${ahbiTag}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `
    : `<div class="ws-history-empty">本題尚未有判題歷程，按下「編譯並 Judge」後會自動記錄（既有 AC 不會補造舊紀錄）。</div>`;

  const countLabel = list.length ? `最近 ${recent.length}${list.length > recent.length ? ` / 共 ${list.length}` : ''} 次` : '尚無紀錄';
  return `
    <details class="note-details ws-history-details" ${keepOpen ? 'open' : ''}>
      <summary>
        <span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.clock} 本題作答歷程</span>
        <span style="font-size:11.5px;color:var(--muted);font-weight:500;">${escapeHtml(countLabel)}</span>
      </summary>
      ${bodyHtml}
    </details>
  `;
}

function updateWorkspaceHistoryUi(code) {
  const slot = document.getElementById('wsHistorySlot');
  if (!slot || !code) return;
  const det = slot.querySelector('details');
  const wasOpen = !!(det && det.open);
  slot.innerHTML = renderWorkspaceHistoryHtml(code, wasOpen);
}

function renderJudgeResult(res, c56, attempt) {
  const box = document.getElementById('wsJudgeResult');
  if (!box) return;
  if (res && typeof res.compile_error === 'string') {
    res.compile_error = stripAnsiCodes(res.compile_error);
  }
  wsLastJudge = res;
  const v = res.verdict || 'ERR';
  const warnsHtml = (res.warnings || []).map(w => `
    <div class="warn-banner ${escapeHtml(w.level || 'warn')}">
      <strong>${escapeHtml(w.title)}</strong>：${escapeHtml(w.detail)}
    </div>
  `).join('');

  if (v === 'NO_CASES' || v === 'NO_COMPILER') {
    box.innerHTML = `${warnsHtml}<div class="verdict-banner v-info"><span>${escapeHtml(res.message || res.compile_error || '無法判題')}</span></div>`;
    renderWorkspaceReasonSlot(null);
    return;
  }

  if (v === 'CE') {
    const ceTips = translateCppCompileError(res.compile_error || '');
    const ceTipsHtml = ceTips.length ? `
      <div class="ce-tips-box">
        <div class="ce-tips-title">${UI_ICONS.lightbulb} 白話診斷提示</div>
        ${ceTips.map(t => `
          <div class="ce-tip-item">
            <span>• ${escapeHtml(t.msg)}</span>
            <button type="button" class="ce-line-link" onclick="wsJumpToLine(${t.line})">跳到第 ${t.line} 行</button>
          </div>
        `).join('')}
      </div>
    ` : '';
    box.innerHTML = `
      ${warnsHtml}
      <div class="verdict-banner v-ce">
        <span class="verdict-title">${UI_ICONS.x} Compilation Error（編譯錯誤）</span>
        <button class="btn btn-ghost btn-sm ws-ahbi-btn" onclick="triggerDebugFromWorkspace()">${UI_ICONS.sparkles} 問 Ahbi 錯在哪</button>
      </div>
      ${ceTipsHtml}
      <pre class="ce-pre">${escapeHtml(res.compile_error || '未知編譯錯誤')}</pre>
    `;
    renderWorkspaceReasonSlot(attempt);
    if (c56) updateWorkspaceHistoryUi(c56.code);
    if (window.AhbiPet) window.AhbiPet.onJudgeResult('CE');
    return;
  }

  if (v === 'RUN_OK' || (res.stdout !== undefined && (!res.results || !res.results.length))) {
    const cls = v === 'RUN_OK' ? 'v-ac' : 'v-tle';
    const title = v === 'RUN_OK' ? `${UI_ICONS.play} 自訂執行完成（${res.time_ms || 0} ms）` : `${UI_ICONS.alert} ${escapeHtml(v)}（${res.time_ms || 0} ms）`;
    box.innerHTML = `
      ${warnsHtml}
      <div class="verdict-banner ${cls}">
        <span class="verdict-title">${title}</span>
        ${v !== 'RUN_OK' ? `<button class="btn btn-ghost btn-sm ws-ahbi-btn" onclick="triggerDebugFromWorkspace()">${UI_ICONS.sparkles} 問 Ahbi</button>` : ''}
      </div>
      <div class="case-res">
        <div class="case-res-head"><span>程式標準輸出 (stdout)</span></div>
        <div class="diff-col" style="border:none;"><pre class="diff-pre">${renderDiffLinesHtml(res.stdout || '', 0)}</pre></div>
        ${res.stderr ? `<div class="diff-col" style="border-top:1px solid var(--border);color:var(--red);"><pre class="diff-pre">${escapeHtml(res.stderr)}</pre></div>` : ''}
      </div>
    `;
    renderWorkspaceReasonSlot(null);
    return;
  }

  const allAc = v === 'AC';
  let acExtra = '';
  if (allAc && c56) {
    const usedTimeSec = wsTimerSec;
    if (wsTimerRunning) {
      wsStopTimer(false);
    }
    setLocalCpe56Ac(c56.code, true, { usedHint: wsUsedHint, timeSec: usedTimeSec });
    const srsRec = recordSrsReview(c56.code, wsUsedHint ? 'hard' : 'good');
    const recAfterAc = computeSmartRecommendations({ excludeCodes: [c56.code] });
    const recPrimary = recAfterAc && recAfterAc.primary ? recAfterAc.primary : null;
    const badgeEl = document.getElementById('wsAcBadgeSlot');
    if (badgeEl) badgeEl.innerHTML = statusBadgeHtml('ac', '已 AC');
    if (wsDraftMode === 'drill') updateDrillMasteryUi(c56.uva, c56.code);
    else updateWorkspaceMasteryUi(c56.uva, c56.code);
    const timeNote = usedTimeSec > 0 ? ` · 用時 ${formatTimer(usedTimeSec)}` : '';
    const nextBtnHtml = wsDraftMode === 'drill'
      ? `<button class="btn btn-primary btn-sm" onclick="nextDrillCard()">抽下一題 →</button>`
      : (recPrimary ? `<button class="btn btn-primary btn-sm" onclick="launchRecommendedProblem('${escapeHtml(recPrimary.problem.code)}','${escapeHtml(recPrimary.mode)}')">推薦下一題：${escapeHtml(recPrimary.problem.code)}（${escapeHtml(recPrimary.badge)}）→</button>` : '');
    acExtra = `
      <div style="font-size:12.5px;margin-top:4px;font-weight:500;">
        已標記本題 AC${timeNote}（${wsUsedHint ? '看過提示 → SRS ' + srsRec.days + ' 天後再不看提示重寫一次' : '獨立無提示完成 → SRS ' + srsRec.days + ' 天後複習'}）
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
          ${nextBtnHtml}
          <button class="btn btn-ghost btn-sm ws-ahbi-btn" onclick="askAhbiQuiz('${escapeHtml(c56.code)}')">${UI_ICONS.sparkles} 請 Ahbi 出 1 題觀念小測驗</button>
        </div>
      </div>
    `;
  }

  const engineTag = res.engine ? ` · ${escapeHtml(res.engine)}` : '';
  const bannerCls = v === 'AC' ? 'v-ac' : (v === 'PE' ? 'v-pe' : (v === 'OTHER' ? 'v-other' : 'v-wa'));
  const titleMap = {
    AC: `${UI_ICONS.check} Accepted（通過 ${res.passed}/${res.total} · ${res.max_time_ms || 0} ms${engineTag}）`,
    PE: `${UI_ICONS.alert} Presentation Error（空白或換行格式差異 · ${res.passed}/${res.total}${engineTag}）`,
    WA: `${UI_ICONS.x} Wrong Answer（答案不符 · 通過 ${res.passed}/${res.total}${engineTag}）`,
    TLE: `${UI_ICONS.clock} Time Limit Exceeded（超時${engineTag}）`,
    RE: `${UI_ICONS.alert} Runtime Error（執行期崩潰${engineTag}）`,
    OTHER: `${UI_ICONS.alert} 其他未分類狀態（${res.passed || 0}/${res.total || 0}${engineTag}）`
  };

  const casesHtml = (res.results || []).map(r => {
    const badge = r.verdict === 'AC'
      ? '<span class="badge badge-ac">AC</span>'
      : (r.verdict === 'PE' ? '<span class="badge badge-wip">PE</span>' : `<span class="badge" style="background:var(--red-soft);color:var(--red);">${escapeHtml(r.verdict)}</span>`);
    const showDiff = r.verdict !== 'AC';
    const caseTitle = r.hidden ? `${UI_ICONS.lock} ${escapeHtml(r.name)}` : escapeHtml(r.name);
    return `
      <div class="case-res">
        <div class="case-res-head">
          <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">${caseTitle} ${badge}${r.diff_line ? `（第 ${r.diff_line} 行差異）` : ''}</span>
          <span style="color:var(--muted);">${r.time_ms || 0} ms</span>
        </div>
        ${showDiff ? `
          ${r.input ? `<details class="case-in-details"><summary>查看這組測試輸入（找出沒考慮到的邊界條件）</summary><pre class="diff-pre">${escapeHtml(r.input)}</pre></details>` : ''}
          <div class="diff-grid">
            <div class="diff-col">
              <div class="sample-col-lbl">你的輸出（· 代表空白 / ↵ 代表換行）</div>
              <pre class="diff-pre">${renderDiffLinesHtml(r.actual, r.diff_line)}</pre>
            </div>
            <div class="diff-col">
              <div class="sample-col-lbl">預期答案</div>
              <pre class="diff-pre">${renderDiffLinesHtml(r.expected, r.diff_line)}</pre>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  box.innerHTML = `
    ${warnsHtml}
    <div class="verdict-banner ${bannerCls}">
      <div style="flex:1;min-width:200px;">
        <div class="verdict-title">${titleMap[v] || escapeHtml(v)}</div>
        ${acExtra}
      </div>
      ${!allAc ? `<button class="btn btn-ghost btn-sm ws-ahbi-btn" onclick="triggerDebugFromWorkspace()">${UI_ICONS.sparkles} 問 Ahbi 錯在哪（不劇透）</button>` : ''}
    </div>
    ${casesHtml}
  `;
  renderWorkspaceReasonSlot(attempt);
  if (c56) updateWorkspaceHistoryUi(c56.code);
  const codePaneBtn = document.querySelector('#wsPaneSwitch .ws-pane-btn[data-pane="code"]');
  if (codePaneBtn) {
    let dot = codePaneBtn.querySelector('.ws-pane-dot');
    if (!dot) {
      dot = document.createElement('span');
      dot.className = 'ws-pane-dot';
      dot.setAttribute('aria-hidden', 'true');
      codePaneBtn.appendChild(dot);
    }
    dot.className = `ws-pane-dot ${allAc ? 'is-ac' : 'is-err'}`;
  }
  if (window.AhbiPet) window.AhbiPet.onJudgeResult(v);
  if (typeof box.scrollIntoView === 'function') {
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

async function runWorkspaceJudge(mode) {
  if (wsJudgeRunning) {
    showToast('判題執行中，請稍候...');
    return;
  }
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === wsCurrentCode);
  const ed = document.getElementById('wsCodeEditor');
  const box = document.getElementById('wsJudgeResult');
  const customIn = (document.getElementById('wsCustomInput') || {}).value || '';
  if (!ed || !c56 || !box) return;
  const source = ed.value;
  wsSaveDraft(c56.code, source);
  if (mode === 'judge') {
    wsStopTimer(false);
  }

  const judgeBtn = document.getElementById('wsJudgeBtn');
  const runBtn = document.getElementById('wsRunCustomBtn');
  const runToken = ++wsJudgeRunToken;
  const isStale = () => runToken !== wsJudgeRunToken || wsCurrentCode !== c56.code;
  if (judgeBtn) judgeBtn.disabled = true;
  if (runBtn) runBtn.disabled = true;
  wsJudgeRunning = true;
  wsCurrentAttemptId = '';
  renderWorkspaceReasonSlot(null);
  try {
    if (wsJudgeOnline) {
      box.innerHTML = `<div class="verdict-banner v-info"><span class="verdict-title">本機 g++ 編譯判題中...</span></div>`;
      const base = wsJudgeBase || getJudgeCandidates()[0] || '';
      try {
        const res = await fetch(base + '/api/judge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: c56.code,
            uva: c56.uva,
            source,
            mode,
            custom_input: customIn,
            custom_cases: c56.samples || []
          })
        });
        if (isStale()) return;
        const data = await res.json();
        if (isStale()) return;
        data.engine = '本機 g++';
        let attempt = null;
        if (mode === 'judge' && data.verdict !== 'NO_CASES' && data.verdict !== 'NO_COMPILER') {
          const durationSec = computeWorkspaceDurationSec();
          attempt = recordAttempt({
            problemId: c56.code,
            result: normalizeAttemptResult(data.verdict),
            durationSec,
            maxHintStage: wsMaxHintStage,
            usedAhbi: wsUsedAhbi,
          });
          if (attempt) wsCurrentAttemptId = attempt.id;
        }
        renderJudgeResult(data, c56, attempt);
        if (mode === 'judge' && wsDraftMode === 'mock') {
          recordMockJudgeOutcome(c56.code, data.verdict);
        }
        return;
      } catch (err) {
        if (isStale()) return;
        wsJudgeOnline = false;
      }
    }

    box.innerHTML = `<div class="verdict-banner v-info"><span class="verdict-title">雲端 Online Judge 編譯判題中（約 1–3 秒）...</span></div>`;
    try {
      const data = await runCloudJudge(
        c56,
        source,
        mode,
        customIn,
        (cur, tot) => {
          if (isStale()) return;
          box.innerHTML = `<div class="verdict-banner v-info"><span class="verdict-title">雲端 Online Judge 編譯判題中（測資 ${cur}/${tot}）...</span></div>`;
        },
        isStale
      );
      if (!data || isStale()) return;
      const pill = document.getElementById('judgeStatusPill');
      if (pill) {
        pill.className = 'judge-status-pill cloud';
        pill.innerHTML = `<span class="status-dot" aria-hidden="true"></span><span>${escapeHtml(data.engine || '雲端 Online Judge')} 就緒</span>`;
      }
      let attempt = null;
      if (mode === 'judge' && data.verdict !== 'NO_CASES' && data.verdict !== 'NO_COMPILER') {
        const durationSec = computeWorkspaceDurationSec();
        attempt = recordAttempt({
          problemId: c56.code,
          result: normalizeAttemptResult(data.verdict),
          durationSec,
          maxHintStage: wsMaxHintStage,
          usedAhbi: wsUsedAhbi,
        });
        if (attempt) wsCurrentAttemptId = attempt.id;
      }
      renderJudgeResult(data, c56, attempt);
      if (mode === 'judge' && wsDraftMode === 'mock') {
        recordMockJudgeOutcome(c56.code, data.verdict);
      }
    } catch (err2) {
      if (isStale()) return;
      const errMsg = String((err2 && err2.message) || '');
      const isRateLimited = /\b429\b|rate|quota|too many/i.test(errMsg);
      box.innerHTML = `
        <div class="verdict-banner v-wa">
          <div>
            <div class="verdict-title">${UI_ICONS.alert} ${isRateLimited ? '雲端編譯目前人潮較多（限流中）' : '雲端 Online Judge 暫時無法連線'}</div>
            <div style="font-size:12.5px;font-weight:500;margin-top:4px;">
              ${isRateLimited
                ? '目前同時送出判題的使用者較多，請稍候 5–10 秒再按一次 Ctrl+Enter，或先改用本機編譯器／CodingPass 測試。'
                : '請確認網路連線後重試；若雲端編譯服務忙碌，可稍候數秒再送出，或搭配官方 CodingPass 離線練習。'}
            </div>
          </div>
        </div>
      `;
    }
  } finally {
    if (runToken === wsJudgeRunToken) {
      wsJudgeRunning = false;
      if (judgeBtn) judgeBtn.disabled = false;
      if (runBtn) runBtn.disabled = false;
    }
  }
}

async function saveWorkspaceCode() {
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === wsCurrentCode);
  const ed = document.getElementById('wsCodeEditor');
  if (!c56 || !ed) return;
  const base = wsJudgeBase || getJudgeCandidates()[0] || '';
  try {
    const res = await fetch(base + '/api/save-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: c56.code, uva: c56.uva, source: ed.value })
    });
    const data = await res.json();
    if (data.ok) showToast(`已存檔至 my_cpe56/${c56.code}_UVA${c56.uva}.cpp`);
    else showToast(data.error || '存檔失敗');
  } catch (e) {
    showToast('此功能僅於本機開發模式可用');
  }
}

function triggerDebugFromWorkspace() {
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === wsCurrentCode);
  const ed = document.getElementById('wsCodeEditor');
  if (!c56 || !ed) return;
  wsUsedAhbi = true;
  if (typeof askAhbiDebug === 'function') {
    askAhbiDebug({ c56, source: ed.value, judge: wsLastJudge });
  }
}

function resetLocalAcForCurrent() {
  if (!wsCurrentCode) return;
  if (!confirm('確定要清除本題的 AC 紀錄並重設為「待練」嗎？')) return;
  const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === wsCurrentCode);
  setLocalCpe56Ac(wsCurrentCode, false);
  const srs = loadSrs();
  delete srs[wsCurrentCode];
  saveSrs(srs);
  const badgeEl = document.getElementById('wsAcBadgeSlot');
  if (badgeEl && c56) badgeEl.innerHTML = statusBadgeHtml(getCpe56State(c56), getCpe56StateText(c56));
  if (c56) updateWorkspaceMasteryUi(c56.uva, c56.code);
  showToast('已重置本題為「待練」狀態');
}

// ===== 語法小抄滑出抽屜 =====
function renderCheatDrawerBody() {
  const q = cheatDrawerQuery.trim().toLowerCase();
  const list = CPE_SNIPPETS.filter(it => !q || `${it.title} ${it.tags} ${it.code} ${it.cpprefPath || ''}`.toLowerCase().includes(q));
  const itemsHtml = list.length ? list.map((it, idx) => `
    <div class="snippet-card">
      <div class="snippet-top">
        <span class="snippet-title">${escapeHtml(it.title)}${it.freq ? ` <span class="tag" style="margin-left:4px;font-size:11px;vertical-align:middle;">${escapeHtml(it.freq)}</span>` : ''}</span>
        <div style="display:flex;gap:5px;">
          <button class="bot-qbtn" onclick="copySnippet(${idx})">複製</button>
          ${wsCurrentCode ? `<button class="bot-qbtn" onclick="insertSnippet(${idx})">插入編輯區</button>` : ''}
        </div>
      </div>
      <pre class="snippet-pre">${escapeHtml(it.code)}</pre>
      ${it.cpprefPath ? `
        <div class="syn-cppref-row">
          <span class="syn-cppref-path">離線查表：<code>${escapeHtml(it.cpprefPath)}</code></span>
          ${it.cpprefUrl ? `<a class="syn-cppref-link" href="${escapeHtml(it.cpprefUrl)}" target="_blank" rel="noopener noreferrer">cppreference ↗</a>` : ''}
        </div>
      ` : ''}
    </div>
  `).join('') : '<div class="empty">找不到符合的語法積木</div>';

  const bodyEl = document.getElementById('cheatDrawerList');
  if (bodyEl) bodyEl.innerHTML = itemsHtml;
}
function copySnippet(idx) {
  const q = cheatDrawerQuery.trim().toLowerCase();
  const list = CPE_SNIPPETS.filter(it => !q || `${it.title} ${it.tags} ${it.code} ${it.cpprefPath || ''}`.toLowerCase().includes(q));
  const item = list[idx];
  if (!item) return;
  copyTextSafe(item.code).then(() => showToast(`已複製：${item.title}`));
}
function insertSnippet(idx) {
  const q = cheatDrawerQuery.trim().toLowerCase();
  const list = CPE_SNIPPETS.filter(it => !q || `${it.title} ${it.tags} ${it.code} ${it.cpprefPath || ''}`.toLowerCase().includes(q));
  const item = list[idx];
  const ed = document.getElementById('wsCodeEditor');
  if (!item || !ed) return;
  const start = ed.selectionStart || 0;
  const end = ed.selectionEnd || 0;
  closeCheatDrawer();
  if (window.innerWidth < 980) setWsMobilePane('code');
  const pos = start + item.code.length;
  wsReplaceRange(ed, start, end, item.code, pos, pos);
  wsSaveDraft(wsCurrentCode, ed.value);
  wsSyncHighlight();
  showToast(`已插入：${item.title}`);
}
function openCheatDrawer() {
  if (isWsPureModeActive()) {
    showToast('純淨模式進行中，已隱藏語法小抄');
    return;
  }
  const bp = document.getElementById('botPanel');
  if (bp && bp.classList.contains('open') && window.innerWidth < 768 && typeof toggleBot === 'function') {
    toggleBot();
  }
  const bd = document.getElementById('cheatDrawerBackdrop');
  const dr = document.getElementById('cheatDrawer');
  if (!bd || !dr) return;
  dr.innerHTML = `
    <div class="drawer-head">
      <strong style="font-size:15px;display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.code} 考場語法小抄</strong>
      <button class="bot-qbtn" onclick="closeCheatDrawer()">✕ 關閉</button>
    </div>
    <div style="padding:10px 14px;border-bottom:1px solid var(--border);background:var(--surface);">
      <input class="search-box" style="padding-left:12px;" type="search" placeholder="篩選語法（如 getline、sort）" value="${escapeHtml(cheatDrawerQuery)}" oninput="cheatDrawerQuery=this.value;renderCheatDrawerBody()">
    </div>
    <div class="drawer-body" id="cheatDrawerList"></div>
  `;
  renderCheatDrawerBody();
  bd.classList.add('open');
  dr.classList.add('open');
}
function closeCheatDrawer() {
  const bd = document.getElementById('cheatDrawerBackdrop');
  const dr = document.getElementById('cheatDrawer');
  if (bd) bd.classList.remove('open');
  if (dr) dr.classList.remove('open');
}

// ===== 工作台考場工具：主題對應 cppreference 文件（Alt+D）＆ 純淨模式 =====
const EXAM_DOCS_BY_CATEGORY = {
  '01': [
    { name: 'std::getline', path: 'Strings > basic_string > getline', url: 'https://en.cppreference.com/w/cpp/string/basic_string/getline', note: '整行含空白讀取，搭配 cin.ignore 清殘留換行' },
    { name: 'istream::ignore / get', path: 'Input/output > basic_istream > ignore', url: 'https://en.cppreference.com/w/cpp/io/basic_istream/ignore', note: '略過殘留換行或逐字元讀取（cin.get）' },
    { name: 'std::stringstream', path: 'Input/output > basic_stringstream', url: 'https://en.cppreference.com/w/cpp/io/basic_stringstream', note: '一行內不固定欄位的拆詞／拆數字工具' }
  ],
  '02': [
    { name: 'std::string::substr', path: 'Strings > basic_string > substr', url: 'https://en.cppreference.com/w/cpp/string/basic_string/substr', note: '切片取子字串（起點 pos、長度 count）' },
    { name: '<cctype>', path: 'Strings > Null-terminated byte strings > <cctype>', url: 'https://en.cppreference.com/w/cpp/header/cctype', note: 'tolower / toupper / isalpha / isdigit / isupper' },
    { name: 'std::string::find', path: 'Strings > basic_string > find', url: 'https://en.cppreference.com/w/cpp/string/basic_string/find', note: '搜尋字元或子字串位置' }
  ],
  '03': [
    { name: 'std::setw / setfill', path: 'Input/output > Manipulators > setw', url: 'https://en.cppreference.com/w/cpp/io/manip/setw', note: '日期與時鐘固定寬度補零（setw(2) << setfill(\'0\')）' },
    { name: 'std::stoi', path: 'Strings > basic_string > stol / stoi', url: 'https://en.cppreference.com/w/cpp/string/basic_string/stol', note: '將日期片段字串轉成 int' },
    { name: 'std::string::substr', path: 'Strings > basic_string > substr', url: 'https://en.cppreference.com/w/cpp/string/basic_string/substr', note: '切割年月日與時間欄位' }
  ],
  '04': [
    { name: 'std::abs', path: 'Numerics > Common math > abs', url: 'https://en.cppreference.com/w/cpp/numeric/math/abs', note: '整數／浮點數絕對值計算' },
    { name: 'std::min / std::max', path: 'Algorithms > Minimum/maximum > min', url: 'https://en.cppreference.com/w/cpp/algorithm/min', note: '快速取最小／最大值（如圓環最短距離）' },
    { name: 'Fundamental types (long long)', path: 'C++ language > Basic concepts > Fundamental types', url: 'https://en.cppreference.com/w/cpp/language/types', note: '超過 10 位數或防溢位改用 64 位元 long long' }
  ],
  '05': [
    { name: 'std::gcd', path: 'Numerics > gcd', url: 'https://en.cppreference.com/w/cpp/numeric/gcd', note: '最大公因數與互質判斷（GCC 亦可用 __gcd）' },
    { name: 'std::sqrt', path: 'Numerics > Common math > sqrt', url: 'https://en.cppreference.com/w/cpp/numeric/math/sqrt', note: '試除法上界與浮點開根號' },
    { name: 'std::setprecision', path: 'Input/output > Manipulators > setprecision', url: 'https://en.cppreference.com/w/cpp/io/manip/setprecision', note: '搭配 fixed 輸出固定小數位（如估算 π）' }
  ],
  '06': [
    { name: 'std::bitset', path: 'Utilities > bitset', url: 'https://en.cppreference.com/w/cpp/utility/bitset', note: '固定位寬二進位轉換與補零輸出' },
    { name: 'std::stoi (base)', path: 'Strings > basic_string > stol / stoi', url: 'https://en.cppreference.com/w/cpp/string/basic_string/stol', note: '指定進制（如 stoi(s, 0, 16)）安全轉十進位' },
    { name: 'std::reverse', path: 'Algorithms > Modifying sequence > reverse', url: 'https://en.cppreference.com/w/cpp/algorithm/reverse', note: '短除法收集餘數後反轉輸出' }
  ],
  '07': [
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: '二維網格常用 vector<string> g(m) 開圖' },
    { name: 'std::string', path: 'Strings > basic_string', url: 'https://en.cppreference.com/w/cpp/string/basic_string', note: '逐列讀圖與字串初始化（string(len, ch)）' },
    { name: '<cctype> (tolower)', path: 'Strings > Null-terminated byte strings > <cctype>', url: 'https://en.cppreference.com/w/cpp/header/cctype', note: '大小寫不敏感的網格單字比對' }
  ],
  '08': [
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: '儲存物件狀態或 struct 陣列模擬' },
    { name: 'std::sort', path: 'Algorithms > Sorting > sort', url: 'https://en.cppreference.com/w/cpp/algorithm/sort', note: '搭配自訂 bool cmp 排序計分板' },
    { name: 'std::stringstream', path: 'Input/output > basic_stringstream', url: 'https://en.cppreference.com/w/cpp/io/basic_stringstream', note: '空行分段讀取後逐行拆欄位' }
  ],
  '09': [
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: '批次初始化與建表（vector<int> ans(n, -1)）' },
    { name: 'std::min / std::max', path: 'Algorithms > Minimum/maximum > min', url: 'https://en.cppreference.com/w/cpp/algorithm/min', note: '窮舉過程持續更新最佳解' },
    { name: 'std::fabs / std::sqrt', path: 'Numerics > Common math > fabs', url: 'https://en.cppreference.com/w/cpp/numeric/math/fabs', note: '幾何點在圖形內與浮點距離判斷' }
  ],
  '10': [
    { name: 'Fundamental types (long long)', path: 'C++ language > Basic concepts > Fundamental types', url: 'https://en.cppreference.com/w/cpp/language/types', note: '大座標、平方與等差級數避免 int 溢位' },
    { name: 'std::sqrt', path: 'Numerics > Common math > sqrt', url: 'https://en.cppreference.com/w/cpp/numeric/math/sqrt', note: '螺旋／對角線定位所在層數' },
    { name: 'std::swap', path: 'Algorithms > Modifying sequence > swap', url: 'https://en.cppreference.com/w/cpp/algorithm/swap', note: '依奇偶層交換座標 (x, y)' }
  ],
  '11': [
    { name: 'std::next_permutation', path: 'Algorithms > Permutation > next_permutation', url: 'https://en.cppreference.com/w/cpp/algorithm/next_permutation', note: '先 sort 再配 do-while 產生不重複字典序排列' },
    { name: 'std::sort', path: 'Algorithms > Sorting > sort', url: 'https://en.cppreference.com/w/cpp/algorithm/sort', note: '產生全排列前先排成最小起點' },
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: 'DP 表格與組合數暫存' }
  ],
  '12': [
    { name: 'std::sort', path: 'Algorithms > Sorting > sort', url: 'https://en.cppreference.com/w/cpp/algorithm/sort', note: '升冪、降冪或自訂 cmp 排序規則' },
    { name: 'std::abs', path: 'Numerics > Common math > abs', url: 'https://en.cppreference.com/w/cpp/numeric/math/abs', note: '絕對值降冪或相鄰差值排序' },
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: '收集待排序序列' }
  ],
  '13': [
    { name: 'std::map', path: 'Containers > map', url: 'https://en.cppreference.com/w/cpp/container/map', note: '按鍵自動排序分組，查詢前先用 mp.count(k)' },
    { name: 'std::set', path: 'Containers > set', url: 'https://en.cppreference.com/w/cpp/container/set', note: '自動去重與 O(log n) 查重／集合比對' },
    { name: 'std::sort', path: 'Algorithms > Sorting > sort', url: 'https://en.cppreference.com/w/cpp/algorithm/sort', note: '字串排序作 anagram 簽章鍵值' }
  ],
  '14': [
    { name: 'std::stack', path: 'Containers > stack', url: 'https://en.cppreference.com/w/cpp/container/stack', note: '後進先出括號配對，取 top 前先判 empty()' },
    { name: 'std::queue', path: 'Containers > queue', url: 'https://en.cppreference.com/w/cpp/container/queue', note: '排隊模擬與二維網格 BFS 最短路徑' },
    { name: 'std::priority_queue', path: 'Containers > priority_queue', url: 'https://en.cppreference.com/w/cpp/container/priority_queue', note: '最小堆排程（operator< 用 > 反轉順序）' }
  ]
};

function getExamDocsForProblem(c56) {
  const cid = c56 ? String(c56.category_id || '') : '';
  return EXAM_DOCS_BY_CATEGORY[cid] || [
    { name: 'std::vector', path: 'Containers > vector', url: 'https://en.cppreference.com/w/cpp/container/vector', note: '動態陣列與常用序列容器' },
    { name: 'std::sort', path: 'Algorithms > Sorting > sort', url: 'https://en.cppreference.com/w/cpp/algorithm/sort', note: '排序與自訂比較函式' },
    { name: 'std::string', path: 'Strings > basic_string', url: 'https://en.cppreference.com/w/cpp/string/basic_string', note: '字串操作與 getline' }
  ];
}

function openExamDocsModal() {
  const bd = document.getElementById('examDocsModalBackdrop');
  const modal = document.getElementById('examDocsModal');
  const titleEl = document.getElementById('examDocsModalTitle');
  const bodyEl = document.getElementById('examDocsModalBody');
  if (!bd || !modal || !bodyEl) return;
  const c56 = wsCurrentCode
    ? ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === wsCurrentCode)
    : null;
  const docs = getExamDocsForProblem(c56);
  if (titleEl) {
    titleEl.textContent = c56
      ? `考場文件 · 主題 ${c56.category_id} ${c56.category}`
      : '考場文件（cppreference）';
  }
  bodyEl.innerHTML = `
    <p class="exam-docs-meta">${c56 ? `針對 <strong>${escapeHtml(c56.code)}</strong>（${escapeHtml(c56.category)}）精選 ${docs.length} 份常用 cppreference 條目，離線考場可依下方路徑查找：` : '常用 C++ cppreference 條目：'}</p>
    <div class="exam-docs-list">
      ${docs.map(d => `
        <a class="exam-doc-item" href="${escapeHtml(d.url)}" target="_blank" rel="noopener noreferrer">
          <div class="exam-doc-info">
            <span class="exam-doc-name">${escapeHtml(d.name)}</span>
            <span class="exam-doc-path">${escapeHtml(d.path)}</span>
            ${d.note ? `<span class="exam-doc-note">${escapeHtml(d.note)}</span>` : ''}
          </div>
          <span class="exam-doc-go">開啟 ↗</span>
        </a>
      `).join('')}
    </div>
    <div class="exam-docs-tip">
      <strong>cppreference 3 步：</strong>① 跳過頂部 Template → ② 看 <code>Defined in header</code> → ③ <code>Ctrl+F</code> 搜 <code>Example</code> 直接抄。
    </div>
  `;
  bd.classList.add('open');
  modal.hidden = false;
  modal.classList.add('open');
}

function closeExamDocsModal() {
  const bd = document.getElementById('examDocsModalBackdrop');
  const modal = document.getElementById('examDocsModal');
  if (bd) bd.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

function toggleExamDocsModal() {
  const modal = document.getElementById('examDocsModal');
  if (modal && (!modal.hidden || modal.classList.contains('open'))) {
    closeExamDocsModal();
  } else {
    openExamDocsModal();
  }
}

function isWsPureModeActive() {
  return !!(wsCurrentCode && wsDraftMode === 'workspace' && wsPureMode);
}
window.isWsPureModeActive = isWsPureModeActive;

function syncWsPureModeUi() {
  const active = isWsPureModeActive();
  document.querySelectorAll('[data-ws-pure-toggle]').forEach(btn => {
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', active ? 'true' : 'false');
  });
}

function applyWsPureModeBody(isMock = false) {
  const active = !isMock && isWsPureModeActive();
  document.body.classList.toggle('ws-pure-mode', active);
  if (active) {
    const bp = document.getElementById('botPanel');
    if (bp && bp.classList.contains('open')) {
      bp.classList.remove('open');
      const bbd = document.getElementById('botBackdrop');
      if (bbd) bbd.classList.remove('open');
    }
    closeCheatDrawer();
    if (wsShowYt) {
      wsShowYt = false;
      const ytSlot = document.getElementById('ytSlot');
      if (ytSlot) ytSlot.innerHTML = '';
      const ytBtn = document.getElementById('ytToggleBtn');
      if (ytBtn) ytBtn.innerHTML = `${UI_ICONS.video} 解答影片`;
    }
  }
  syncWsPureModeUi();
}

function toggleWsPureMode() {
  if (!wsCurrentCode || wsDraftMode !== 'workspace') return;
  wsPureMode = !wsPureMode;
  try { localStorage.setItem(WS_PURE_MODE_STORE, wsPureMode ? '1' : '0'); } catch (e) {}
  applyWsPureModeBody(false);
  showToast(wsPureMode ? '已開啟純淨模式（隱藏口訣、範例、Ahbi 與速查入口）' : '已關閉純淨模式，恢復完整工作台');
}

// ===== 打開 CPE 56 雙欄練習工作台（不先劇透，56 題統一入口） =====
function toggleWsFocusCode() {
  wsFocusCode = !wsFocusCode;
  const grid = document.getElementById('wsGrid');
  if (grid) grid.classList.toggle('is-code-focus', wsFocusCode);
  const btn = document.getElementById('wsFocusBtn');
  if (btn) {
    btn.textContent = wsFocusCode ? '恢復雙欄' : '全寬寫碼';
    btn.setAttribute('aria-pressed', wsFocusCode ? 'true' : 'false');
    btn.classList.toggle('active', wsFocusCode);
  }
  if (typeof showToast === 'function') {
    showToast(wsFocusCode ? '已展開全寬編輯器（點「恢復雙欄」可返回對照）' : '已恢復題目與編輯器雙欄對照');
  }
}

function setWsMobilePane(pane) {
  const nextPane = pane === 'code' ? 'code' : 'problem';
  if (nextPane !== wsMobilePane) {
    wsMobileScrollPos[wsMobilePane] = window.scrollY || 0;
  }
  wsMobilePane = nextPane;
  document.body.classList.toggle('ws-mobile-code-active', wsMobilePane === 'code');
  const grid = document.getElementById('wsGrid');
  if (grid) grid.setAttribute('data-mobile-pane', wsMobilePane);
  document.querySelectorAll('#wsPaneSwitch .ws-pane-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.pane === wsMobilePane);
  });
  requestAnimationFrame(() => {
    if (wsMobilePane === 'code') wsSyncHighlight();
    const savedY = wsMobileScrollPos[wsMobilePane] || 0;
    window.scrollTo({ top: savedY, behavior: 'instant' });
  });
  if (window.AhbiPet) window.AhbiPet.setMobilePane(wsMobilePane);
}

function renderSamplesHtml(samples) {
  if (!samples || !samples.length) {
    return '<div style="font-size:13px;color:var(--muted);padding:8px 0;">此題尚無內建範例測資（請開左側原題 PDF 看題目範例，並可用右側「自訂輸入測試」驗證）。</div>';
  }
  const visibleSamples = samples.filter(s => !s.hidden);
  const hiddenCnt = samples.length - visibleSamples.length;
  const shown = visibleSamples.length ? visibleSamples : samples.slice(0, 1);
  return shown.map(s => `
    <div class="sample-box">
      <div class="sample-head">
        <span>${escapeHtml(s.name || 'Sample')}</span>
        <button class="bot-qbtn" onclick="wsUseSampleInput('${encodeURIComponent(s.input || '')}')">帶入自訂輸入 ↗</button>
      </div>
      <div class="sample-cols">
        <div class="sample-col col-in">
          <div class="sample-col-lbl">Sample Input</div>
          <button type="button" class="copy-fab" onclick="copySampleText(this)" aria-label="複製 Sample Input">複製</button>
          <pre class="sample-pre">${escapeHtml(s.input || '')}</pre>
        </div>
        <div class="sample-col col-out">
          <div class="sample-col-lbl">Sample Output</div>
          <button type="button" class="copy-fab" onclick="copySampleText(this)" aria-label="複製 Sample Output">複製</button>
          <pre class="sample-pre">${escapeHtml(s.output || '')}</pre>
        </div>
      </div>
    </div>
  `).join('') + (hiddenCnt > 0 ? `<div class="hidden-tc-pill">${UI_ICONS.lock} 另含 ${hiddenCnt} 組隱藏邊界測資（送出 Judge 時自動驗證）</div>` : '');
}

function renderCodeEditorPanelHtml(c56, draftCode, isMock = false) {
  const initPillCls = wsJudgeOnline === true ? 'judge-status-pill online' : 'judge-status-pill cloud';
  const initPillText = wsJudgeOnline === true ? '本機 g++ 已連線' : '雲端 Judge 就緒';
  const initSaveCls = wsJudgeOnline === true ? 'btn btn-ghost' : 'btn btn-ghost is-offline-hidden';
  const initSaveAttr = wsJudgeOnline === true ? '' : 'disabled';
  return `
    <section class="ws-card ws-right">
      <div class="ws-mobile-code-ctx">
        <span class="ws-mobile-ctx-title">${escapeHtml(c56.code)} · ${escapeHtml(c56.title)}</span>
        <div style="display:flex;gap:5px;flex-shrink:0;">
          <button type="button" class="bot-qbtn" onclick="toggleExamDocsModal()">考場文件</button>
          <button type="button" class="bot-qbtn" onclick="setWsMobilePane('problem')">看題意</button>
        </div>
      </div>
      <div class="ide-head">
        <div class="ide-head-left">
          <span class="${initPillCls}" id="judgeStatusPill"><span class="status-dot" aria-hidden="true"></span><span>${initPillText}</span></span>
          <span class="ws-line-count" id="wsLineCount">1 行</span>
        </div>
        <div class="timer-bar" title="開始寫程式碼自動計時，按編譯並 Judge 自動停止">
          ${UI_ICONS.clock}
          <span id="wsTimerVal">00:00</span>
          <button class="btn btn-ghost btn-sm" id="wsTimerBtn" onclick="wsToggleTimer()">計時</button>
          <button class="btn btn-ghost btn-sm" onclick="wsResetTimer()">歸零</button>
        </div>
      </div>

      <div class="ide-toolbar-bar">
        <div class="ide-tool-group" role="toolbar" aria-label="程式碼編輯工具">
          <button type="button" class="ide-tbtn ws-pure-hide" onclick="wsInsertTemplate()" title="填入 4 行極簡 C++ 起手式模板">起手式</button>
          <button type="button" class="ide-tbtn" onclick="wsFormatCode()" title="依大括號層級自動對齊縮排（支援 Ctrl+Z 復原）">整理縮排</button>
          <button type="button" class="ide-tbtn" onclick="wsCopyCode()" title="複製目前編輯器內全部程式碼">複製</button>
          <button type="button" class="ide-tbtn is-danger" onclick="wsClearEditor()" title="清空編輯器內容">清空</button>
          ${isMock ? '' : '<span class="ide-tool-sep ws-pure-hide" aria-hidden="true"></span><button type="button" class="ide-tbtn ws-pure-hide" onclick="openCheatDrawer()" title="開啟語法小抄並一鍵插入常用 C++ 片段">插入積木</button>'}
        </div>
        <div class="ide-tool-group ide-tool-right">
          <button type="button" class="ide-tbtn ide-focus-doc-btn" onclick="toggleExamDocsModal()" title="依本題主題查看相關 cppreference（Alt+D）">考場文件</button>
          <button type="button" class="ide-tbtn hide-mobile ${wsFocusCode ? 'active' : ''}" id="wsFocusBtn" onclick="toggleWsFocusCode()" aria-pressed="${wsFocusCode ? 'true' : 'false'}" title="隱藏左側題目，展開全寬編輯器專注寫碼">${wsFocusCode ? '恢復雙欄' : '全寬寫碼'}</button>
        </div>
      </div>
      <div class="ide-kbd-row">
        <span class="ide-kbd-hint">Ctrl+Enter 判題 · Alt+D 考場文件 · Ctrl+/ 註解 · <button type="button" class="footer-link" style="font-size:11.5px;" onclick="openKbdModal()">快捷鍵 (?)</button></span>
      </div>

      <div class="code-editor-shell">
        <div class="code-gutter" id="wsEditorGutter" aria-hidden="true">1</div>
        <div class="code-stage">
          <pre class="code-highlight" id="wsCodeHighlight" aria-hidden="true"><code id="wsCodeHighlightInner"></code></pre>
          <textarea class="code-editor" id="wsCodeEditor" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" placeholder="在這裡寫 C++ 程式碼...">${escapeHtml(draftCode)}</textarea>
        </div>
      </div>
      <div class="mobile-sym-bar" aria-label="快速插入 C++ 符號">
        <button type="button" class="sym-btn" onclick="wsInsertSym('for ')">for</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('int ')">int</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('cin >> ')">cin</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('cout << ')">cout</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('{}')">{}</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('()')">()</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('[]')">[]</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(';')">;</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(' << ')">&lt;&lt;</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(' >> ')">&gt;&gt;</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(' &amp;&amp; ')">&amp;&amp;</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(' || ')">||</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym(' != ')">!=</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('&quot;&quot;')">""</button>
        <button type="button" class="sym-btn" onclick="wsInsertSym('endl;')">endl;</button>
      </div>

      <div class="ide-run-row">
        <button type="button" class="btn btn-primary" id="wsJudgeBtn" onclick="runWorkspaceJudge('judge')">${UI_ICONS.play} 編譯並 Judge <kbd class="btn-kbd hide-mobile">Ctrl↵</kbd></button>
        <button type="button" class="btn btn-ghost" id="wsRunCustomBtn" onclick="runWorkspaceJudge('run')">${UI_ICONS.terminal} 自訂輸入測試</button>
        <button type="button" class="${initSaveCls}" id="wsSaveBtn" ${initSaveAttr} onclick="saveWorkspaceCode()">${UI_ICONS.download} 存檔 .cpp</button>
      </div>

      <details id="wsCustomDetails" style="margin-top:10px;">
        <summary style="font-size:12.5px;font-weight:600;color:var(--muted);cursor:pointer;">自訂測資輸入（Custom Input）</summary>
        <textarea class="custom-in-box" id="wsCustomInput" spellcheck="false" placeholder="貼上你想自己測的輸入資料..."></textarea>
      </details>

      <div class="judge-result" id="wsJudgeResult"></div>
      <div id="wsReasonSlot"></div>
      <div id="wsHistorySlot">${renderWorkspaceHistoryHtml(c56.code, false)}</div>
    </section>
  `;
}

function bindWorkspaceEditorEvents(c56) {
  const code = c56.code;
  const ed = document.getElementById('wsCodeEditor');
  if (ed) {
    wsGhostState = null;
    wsGhostDismissedAt = null;
    wsSyncHighlight();
    ed.addEventListener('input', () => {
      wsGhostDismissedAt = null;
      wsAutoStartTimer();
      wsSaveDraft(code, ed.value);
      wsSyncHighlight();
      wsScheduleCaretMargin(ed, true);
      if (window.AhbiPet) window.AhbiPet.onTyping();
    });
    ed.addEventListener('paste', () => {
      wsGhostDismissedAt = null;
      wsScheduleCaretMargin(ed, true);
    });
    ed.addEventListener('mouseup', () => {
      wsSyncHighlight();
      if (ed.selectionStart === ed.selectionEnd) {
        wsScheduleCaretMargin(ed, true);
      }
    });
    ed.addEventListener('keyup', e => {
      if (e.key === 'Escape') return;
      wsSyncHighlight();
    });
    ed.addEventListener('focus', () => {
      wsSyncHighlight();
      wsScheduleCaretMargin(ed, true);
      if (window.AhbiPet) window.AhbiPet.onEditorFocusChange();
    });
    ed.addEventListener('blur', () => {
      wsGhostState = null;
      wsGhostDismissedAt = null;
      wsSyncHighlight();
      if (window.AhbiPet) window.AhbiPet.onEditorFocusChange();
    });
    ed.addEventListener('scroll', wsSyncScroll);
    ed.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape' && wsGhostState) {
        e.preventDefault();
        e.stopPropagation();
        wsGhostDismissedAt = { pos: ed.selectionStart || 0, len: String(ed.value || '').replace(/\r\n/g, '\n').length };
        wsGhostState = null;
        wsSyncHighlight();
        return;
      }
      if (
        e.key === 'ArrowUp' || e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' || e.key === 'ArrowRight' ||
        e.key === 'PageUp' || e.key === 'PageDown' ||
        e.key === 'Home' || e.key === 'End'
      ) {
        wsScheduleCaretMargin(ed, true);
        return;
      }
      if (e.key === 'Tab' && e.shiftKey) {
        e.preventDefault();
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const lineStart = val.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
        let lineEnd = val.indexOf('\n', end);
        if (lineEnd === -1) lineEnd = val.length;
        const block = val.slice(lineStart, lineEnd);
        let removedBeforeStart = 0, totalRemoved = 0;
        const lines = block.split('\n').map((ln, idx) => {
          const m = ln.match(/^(?: {1,4}|\t)/);
          const d = m ? m[0].length : 0;
          if (idx === 0) removedBeforeStart = Math.min(d, s - lineStart);
          totalRemoved += d;
          return ln.slice(d);
        });
        const joined = lines.join('\n');
        wsReplaceRange(ed, lineStart, lineEnd, joined, Math.max(lineStart, s - removedBeforeStart), Math.max(lineStart, end - totalRemoved));
        wsSaveDraft(code, ed.value);
        wsSyncHighlight();
        wsEnsureCaretMargin(ed, true);
        wsScheduleCaretMargin(ed, true);
      } else if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        if (wsGhostState && s === end && s === wsGhostState.pos && wsGhostState.suffix) {
          const suf = wsGhostState.suffix;
          wsGhostState = null;
          wsGhostDismissedAt = null;
          wsReplaceRange(ed, s, s, suf, s + suf.length, s + suf.length);
          wsSaveDraft(code, ed.value);
          wsSyncHighlight();
          wsEnsureCaretMargin(ed, true);
          wsScheduleCaretMargin(ed, true);
          return;
        }
        if (s !== end && val.slice(s, end).includes('\n')) {
          const lineStart = val.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
          let lineEnd = val.indexOf('\n', end);
          if (lineEnd === -1) lineEnd = val.length;
          const lines = val.slice(lineStart, lineEnd).split('\n');
          const joined = lines.map(ln => '\t' + ln).join('\n');
          wsReplaceRange(ed, lineStart, lineEnd, joined, s + 1, end + lines.length);
        } else {
          wsReplaceRange(ed, s, end, '\t', s + 1, s + 1);
        }
        wsSaveDraft(code, ed.value);
        wsSyncHighlight();
        wsEnsureCaretMargin(ed, true);
        wsScheduleCaretMargin(ed, true);
      } else if (e.key === '/' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const lineStart = val.lastIndexOf('\n', Math.max(0, s - 1)) + 1;
        let lineEnd = val.indexOf('\n', end);
        if (lineEnd === -1) lineEnd = val.length;
        const lines = val.slice(lineStart, lineEnd).split('\n');
        const allCommented = lines.every(ln => !ln.trim() || /^\s*\/\//.test(ln));
        const newLines = lines.map(ln => {
          if (!ln.trim()) return ln;
          if (allCommented) return ln.replace(/^(\s*)\/\/\s?/, '$1');
          return ln.replace(/^(\s*)/, '$1// ');
        });
        const joined = newLines.join('\n');
        wsReplaceRange(ed, lineStart, lineEnd, joined, lineStart, lineStart + joined.length);
        wsSaveDraft(code, ed.value);
        wsSyncHighlight();
        wsEnsureCaretMargin(ed, true);
        wsScheduleCaretMargin(ed, true);
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        runWorkspaceJudge('judge');
      } else if (e.key === '{' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const before = val.slice(0, s), after = val.slice(end);
        if (s === end && (after.length === 0 || /^[\s)\];,]/.test(after[0])) && wsScanCppContext(before).inCode) {
          e.preventDefault();
          wsReplaceRange(ed, s, end, '{}', s + 1, s + 1);
          wsSaveDraft(code, ed.value);
          wsSyncHighlight();
          wsEnsureCaretMargin(ed, true);
          wsScheduleCaretMargin(ed, true);
        }
      } else if (e.key === '}' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const before = val.slice(0, s), after = val.slice(end);
        const lineStart = before.lastIndexOf('\n') + 1;
        const lineBefore = before.slice(lineStart);
        const ctx = wsScanCppContext(before);
        if (ctx.inCode) {
          if (/^[ \t]*$/.test(lineBefore)) {
            e.preventDefault();
            const targetIndent = ctx.matchingIndent !== null ? ctx.matchingIndent : lineBefore.replace(/(?:\t| {1,4})$/, '');
            const replEnd = (s === end && after[0] === '}') ? s + 1 : end;
            const caret = lineStart + targetIndent.length + 1;
            wsReplaceRange(ed, lineStart, replEnd, targetIndent + '}', caret, caret);
            wsSaveDraft(code, ed.value);
            wsSyncHighlight();
            wsEnsureCaretMargin(ed, true);
            wsScheduleCaretMargin(ed, true);
          } else if (s === end && after[0] === '}') {
            e.preventDefault();
            ed.setSelectionRange(s + 1, s + 1);
            wsSyncScroll();
            wsScheduleCaretMargin(ed, true);
          }
        }
      } else if ((e.key === '(' || e.key === '[' || e.key === '"' || e.key === "'") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const before = val.slice(0, s), after = val.slice(end);
        const pairMap = { '(': ')', '[': ']', '"': '"', "'": "'" };
        const closeCh = pairMap[e.key];
        if (s === end && (e.key === '"' || e.key === "'") && after[0] === e.key && before.slice(-1) !== '\\') {
          e.preventDefault();
          ed.setSelectionRange(s + 1, s + 1);
          wsSyncScroll();
          wsScheduleCaretMargin(ed, true);
        } else if (s === end && (after.length === 0 || /^[\s)\]}\;,:<]/.test(after[0])) && wsScanCppContext(before).inCode) {
          e.preventDefault();
          wsReplaceRange(ed, s, end, e.key + closeCh, s + 1, s + 1);
          wsSaveDraft(code, ed.value);
          wsSyncHighlight();
          wsEnsureCaretMargin(ed, true);
          wsScheduleCaretMargin(ed, true);
        }
      } else if ((e.key === ')' || e.key === ']') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const before = val.slice(0, s), after = val.slice(end);
        if (s === end && after[0] === e.key && wsScanCppContext(before).inCode) {
          e.preventDefault();
          ed.setSelectionRange(s + 1, s + 1);
          wsSyncScroll();
          wsScheduleCaretMargin(ed, true);
        }
      } else if (e.key === 'Backspace' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const pairMatch = s === end && s > 0 && (
          (val[s - 1] === '{' && val[s] === '}') ||
          (val[s - 1] === '(' && val[s] === ')') ||
          (val[s - 1] === '[' && val[s] === ']') ||
          (val[s - 1] === '"' && val[s] === '"') ||
          (val[s - 1] === "'" && val[s] === "'")
        );
        if (pairMatch) {
          e.preventDefault();
          wsReplaceRange(ed, s - 1, s + 1, '', s - 1, s - 1);
          wsSaveDraft(code, ed.value);
          wsSyncHighlight();
          wsEnsureCaretMargin(ed, true);
          wsScheduleCaretMargin(ed, true);
        }
      } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        const val = ed.value;
        const s = ed.selectionStart, end = ed.selectionEnd;
        const before = val.slice(0, s), after = val.slice(end);
        const lineStart = before.lastIndexOf('\n') + 1;
        const lineBefore = before.slice(lineStart);
        const indentMatch = lineBefore.match(/^[ \t]*/);
        const indent = indentMatch ? indentMatch[0] : '';
        const opensBlock = lineBefore.trimEnd().endsWith('{');
        if (opensBlock && after.startsWith('}')) {
          const insert = '\n' + indent + '\t\n' + indent;
          const caret = s + 1 + indent.length + 1;
          wsReplaceRange(ed, s, end, insert, caret, caret);
        } else if (opensBlock) {
          const insert = '\n' + indent + '\t';
          const caret = s + insert.length;
          wsReplaceRange(ed, s, end, insert, caret, caret);
        } else {
          const insert = '\n' + indent;
          const caret = s + insert.length;
          wsReplaceRange(ed, s, end, insert, caret, caret);
        }
        wsSaveDraft(code, ed.value);
        wsSyncHighlight();
        wsEnsureCaretMargin(ed, true);
        wsScheduleCaretMargin(ed, true);
      }
    });
  }

  probeJudgeServer().then(info => {
    if (!info) return;
    if (!(c56.samples && c56.samples.length)) {
      const base = wsJudgeBase || '';
      fetch(`${base}/api/testcases/${encodeURIComponent(c56.code)}?uva=${encodeURIComponent(c56.uva)}`)
        .then(r => r.ok ? r.json() : null)
        .then(d => {
          if (d && d.cases && d.cases.length) {
            const slot = document.getElementById('sampleSlot');
            if (slot) slot.innerHTML = renderSamplesHtml(d.cases.slice(0, 2));
          }
        }).catch(() => {});
    }
  });
}

function openCpe56Problem(code, opts = {}) {
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  if (!c56) return;
  if (!wsCurrentCode && currentTab === 'problems') {
    lastProblemsScrollY = window.scrollY || 0;
  }
  lastVisitedProblemCode = String(c56.code);
  if (window.AhbiPet) window.AhbiPet.beforeAppRender();
  stopDrillTimerOnly();
  stopMockCountdownTicker();
  const isMock = !!(opts && opts.mockExam && isMockExamProblemActive(code));
  setNavActive(isMock ? 'drill' : 'problems');
  setWorkspaceWide(true);
  if (!isMock) {
    const targetHash = '#cpe56/' + encodeURIComponent(code);
    if (location.hash !== targetHash && location.hash !== '#cpe56/' + code) {
      history.pushState(null, '', '#cpe56/' + code);
    }
  } else {
    const botPanel = document.getElementById('botPanel');
    if (botPanel && botPanel.classList.contains('open') && typeof toggleBot === 'function') {
      botPanel.classList.remove('open');
      const bd = document.getElementById('botBackdrop');
      if (bd) bd.classList.remove('open');
    }
    if (typeof closeCheatDrawer === 'function') closeCheatDrawer();
  }

  closePdfModal();
  wsJudgeRunToken++;
  wsJudgeRunning = false;
  wsDraftMode = isMock ? 'mock' : 'workspace';
  wsCurrentCode = code;
  wsUsedHint = false;
  wsMaxHintStage = 0;
  wsSolutionSource = '';
  wsUsedAhbi = false;
  wsEnteredAt = Date.now();
  wsCurrentAttemptId = '';
  wsShowPdf = false;
  wsPdfTall = false;
  wsShowYt = false;
  wsLastJudge = null;
  wsMobilePane = 'problem';
  document.body.classList.remove('ws-mobile-code-active');
  wsMobileScrollPos = { problem: 0, code: 0 };
  wsFocusCode = false;
  wsResetTimer();

  const prob = c56.problem_slug ? getProblemBySlug(c56.problem_slug) : null;
  const idx = DATA.cpe56.problems.findIndex(x => x.code === code);
  const prev = idx > 0 ? DATA.cpe56.problems[idx - 1] : null;
  const next = idx < DATA.cpe56.problems.length - 1 ? DATA.cpe56.problems[idx + 1] : null;
  const pState = getCpe56State(c56);
  const pStateText = getCpe56StateText(c56);
  const mEntry = getMasteryEntry(c56.uva);

  const totalExams = (DATA.cpe56 && DATA.cpe56.history_summary && DATA.cpe56.history_summary.total_exams) || 64;
  const appsHtml = (c56.appearances && c56.appearances.length)
    ? c56.appearances.map(a => `<span class="tag">${escapeHtml(a.date)} · Q${a.pos || '?'}${a.ac_rate != null ? ` (AC率 ${a.ac_rate}%)` : ''}</span>`).join('')
    : `<span class="tag">${totalExams} 場歷屆未曾出現（新題型）</span>`;

  const statementHtml = prob && prob.summary ? `
    <div class="stmt-card">
      <div class="stmt-label">中文題意（不劇透解法，看懂再開始寫）</div>
      <div>${prob.summary}</div>
    </div>
  ` : '';

  const hintStageHtml = isMock
    ? `
      <div class="mock-lock-card">
        <div class="mock-lock-title">${UI_ICONS.lock} 模擬考模式：參考提示與解答已鎖定</div>
        <div class="mock-lock-sub">考試期間已隱藏邏輯骨架、解題精髓、參考程式碼、解答影片、語法小抄與 Ahbi 陪讀；交卷後即可進入一般工作台查看詳解與訂正。</div>
      </div>
    `
    : (prob ? `
    <details class="hint-details" ontoggle="wsOnHintToggle(1, this.open)">
      <summary><span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.lightbulb} 階段 1｜精簡邏輯骨架</span><span class="hint-pill hint-pill-safe">純骨架 · 不影響秒寫</span></summary>
      <div class="hint-body">
        ${prob.skeleton_html || '<div class="empty" style="padding:12px;">此題無註解骨架，請看下方完整參考。</div>'}
      </div>
    </details>
    <details class="hint-details" ontoggle="wsOnHintToggle(2, this.open)">
      <summary><span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.book} 階段 2｜解題精髓與參考程式碼</span><span class="hint-pill hint-pill-lock">展開後鎖定秒寫</span></summary>
      <div class="hint-body">
        ${getProblemFlashBackHtml(prob)}
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" onclick="askAhbiQuiz('${escapeHtml(c56.code)}')">${UI_ICONS.sparkles} 看完了？請 Ahbi 出 1 題觀念小測驗</button>
        </div>
      </div>
    </details>
  ` : `
    <div style="padding:11px 13px;border-radius:10px;background:var(--surface-2);font-size:13.5px;line-height:1.65;">
      這題尚未寫入參考筆記：可以先看原題 PDF 或站內解答影片，自己寫寫看；若卡住可點上方 <strong>請 Ahbi 拆這題</strong>（給方向不直接劇透）。
    </div>
  `);

  const draftCode = wsLoadDraft(code);
  const personalNote = getPersonalNote(code);
  const topHeaderHtml = isMock
    ? renderMockExamBarHtml(code)
    : `
      <div class="ws-topbar">
        <div class="ws-topbar-left">
          <button class="back-btn" style="margin:0;" onclick="backToProblems()">← 回題庫</button>
          <span class="ws-breadcrumb hide-mobile">主題 ${escapeHtml(c56.category_id)}｜${escapeHtml(c56.category)} · #${String(c56.order).padStart(2,'0')}/56</span>
        </div>
        <div class="ws-pet-slot" id="wsPetSlot" aria-hidden="true"></div>
        <div class="ws-topbar-nav" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" role="switch" class="ws-pure-switch ${wsPureMode ? 'is-active' : ''}" data-ws-pure-toggle="1" onclick="toggleWsPureMode()" aria-checked="${wsPureMode ? 'true' : 'false'}" title="模擬考場環境：隱藏提示、解答、Ahbi 與速查入口，只留題目、編輯器、判題與考場文件">
            <span class="ws-pure-switch-track" aria-hidden="true"><span class="ws-pure-switch-thumb"></span></span>
            <span>純淨模式</span>
          </button>
          ${prev ? `<button class="btn btn-ghost btn-sm" onclick="openCpe56Problem('${escapeHtml(prev.code)}')" title="上一題：${escapeHtml(prev.title)}（Alt+←）">← ${escapeHtml(prev.code)}</button>` : ''}
          ${next ? `<button class="btn btn-ghost btn-sm" onclick="openCpe56Problem('${escapeHtml(next.code)}')" title="下一題：${escapeHtml(next.title)}（Alt+→）">${escapeHtml(next.code)} →</button>` : ''}
        </div>
      </div>
    `;
  const wsActionsHtml = isMock
    ? `
      <div class="ws-actions">
        <button type="button" class="btn btn-primary btn-sm" id="pdfToggleBtn" onclick="togglePdfViewer('${escapeHtml(c56.code)}')">${UI_ICONS.file} 原題 PDF</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleExamDocsModal()" title="依本題主題列出相關 cppreference（快捷鍵 Alt+D）">${UI_ICONS.book} 考場文件</button>
        <span class="tag">${UI_ICONS.lock} 考場防劇透鎖定中</span>
      </div>
    `
    : `
      <div class="ws-actions">
        <button type="button" class="btn btn-primary btn-sm" id="pdfToggleBtn" onclick="togglePdfViewer('${escapeHtml(c56.code)}')">${UI_ICONS.file} 原題 PDF</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleExamDocsModal()" title="依本題主題列出相關 cppreference（快捷鍵 Alt+D）">${UI_ICONS.book} 考場文件</button>
        <button type="button" class="btn btn-ghost btn-sm ws-pure-hide" id="ytToggleBtn" onclick="toggleYtPlayer('${escapeHtml(c56.code)}')" title="站內展開解答影片（內附 YouTube 原頁連結）">${UI_ICONS.video} 解答影片</button>
        <button type="button" class="btn btn-ghost btn-sm ws-pure-hide" onclick="askAhbiAboutCpe56('${escapeHtml(c56.code)}')" title="請 Ahbi 依本站範本拆解思路（不劇透解答）">${UI_ICONS.sparkles} Ahbi 拆題</button>
      </div>
    `;
  const extraPanelsHtml = isMock
    ? ''
    : `
      <details class="note-details" ${personalNote.trim() ? 'open' : ''}>
        <summary>
          <span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.note} 我的易錯便利貼</span>
          <span id="wsNoteSaved" style="font-size:11.5px;color:var(--muted);font-weight:500;">${personalNote.trim() ? '已自動保存' : '尚未填寫'}</span>
        </summary>
        ${renderPersonalNoteChipsHtml(code, personalNote)}
        <textarea class="personal-note-box" id="wsPersonalNote" placeholder="記下剛才錯哪裡、特別注意的邊界條件或輸入結束符號（自動存檔，會顯示在題庫卡片上並同步雲端）...">${escapeHtml(personalNote)}</textarea>
      </details>

      <details class="note-details">
        <summary>
          <span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.chart} 歷屆出題紀錄（${totalExams} 場統計）</span>
          <span style="font-size:11.5px;color:var(--muted);font-weight:500;">${c56.history_count ? '考過 ' + c56.history_count + ' 次' : '新題型'}</span>
        </summary>
        <div style="padding:10px 12px;border-top:1px solid var(--border);"><div class="tag-row">${appsHtml}</div></div>
      </details>

      <div class="mastery-bar" id="wsMasteryBarSlot" style="margin-top:14px;padding-top:10px;">
        <span style="font-size:12.5px;color:var(--muted);">寫完打卡${mEntry ? `（上次 ${escapeHtml(mEntry.last)}）` : ''}：</span>
        <div class="mastery-btns">
          ${renderMasteryButtonsHtml(c56.uva, 'workspace', ['秒寫', '卡一下', '忘了'], isCpe56Ac(c56) ? `<button type="button" class="m-btn" onclick="resetLocalAcForCurrent()" title="清除本機 AC 紀錄重新練習">${UI_ICONS.refresh} 重設未練</button>` : '')}
        </div>
      </div>

      <div class="ws-errata-row">
        <span>發現題意、測資或題解有誤？</span>
        <a class="ws-errata-link" href="${escapeHtml(buildErrataIssueUrl(c56, prob))}" target="_blank" rel="noopener">${UI_ICONS.flag} 回報勘誤 ↗</a>
      </div>
    `;

  document.getElementById('app').innerHTML = `
    ${topHeaderHtml}

    ${isMock ? '' : `
      <div class="ws-pure-banner" role="status">
        <span>純淨模式開啟中：已隱藏口訣、範例、Ahbi 與速查入口，僅留題目、編輯器、判題與考場文件（Alt+D）。</span>
        <button type="button" class="btn btn-ghost btn-sm" onclick="toggleWsPureMode()">結束純淨模式</button>
      </div>
    `}

    <div class="ws-pane-switch" id="wsPaneSwitch">
      <button type="button" class="ws-pane-btn active" data-pane="problem" onclick="setWsMobilePane('problem')">${UI_ICONS.book} 題目與提示</button>
      <button type="button" class="ws-pane-btn" data-pane="code" onclick="setWsMobilePane('code')">${UI_ICONS.code} 寫程式 / Judge</button>
    </div>

    <div class="ws-grid" id="wsGrid" data-mobile-pane="problem">
      <section class="ws-card ws-left">
        <div class="card-top">
          <span class="card-id">#${String(c56.order).padStart(2,'0')} · ${escapeHtml(c56.code)} · UVa ${escapeHtml(c56.uva)}</span>
          <div class="card-badges">
            ${difficultyBadgeHtml(c56.difficulty)}
            ${isMock ? '' : `<span id="wsMasteryDotSlot">${masteryDotHtml(c56.uva)}</span>`}
            ${isMock ? '' : `<span id="wsAcBadgeSlot">${statusBadgeHtml(pState, pStateText)}</span>`}
          </div>
        </div>
        <h1 class="ws-title">${escapeHtml(c56.title)}</h1>
        <div class="tag-row">
          <span class="tag">主題 ${escapeHtml(c56.category_id)}｜${escapeHtml(c56.category)}</span>
          ${c56.note ? `<span class="tag ws-pure-hide">${escapeHtml(c56.note)}</span>` : ''}
        </div>

        ${wsActionsHtml}

        <div id="pdfSlot"></div>
        <div id="ytSlot" class="ws-pure-hide"></div>

        ${statementHtml}

        <div class="ws-sec-title">Sample 測資預覽</div>
        <div id="sampleSlot">${renderSamplesHtml(c56.samples || [])}</div>

        <div class="${isMock ? '' : 'ws-pure-hide'}">
          <div class="ws-sec-title">${isMock ? '考場鎖定狀態' : '分階段提示（預設隱藏，卡住再拆鎖）'}</div>
          ${hintStageHtml}
        </div>

        <div class="ws-pure-hide">${extraPanelsHtml}</div>
      </section>

      ${renderCodeEditorPanelHtml(c56, draftCode, isMock)}
    </div>
  `;

  if (isMock) startMockCountdownTicker();
  applyWsPureModeBody(isMock);

  const noteEl = document.getElementById('wsPersonalNote');
  if (noteEl) {
    noteEl.addEventListener('input', () => savePersonalNote(code, noteEl.value));
  }

  bindWorkspaceEditorEvents(c56);
  if (typeof botApplyDock === 'function') botApplyDock(false);

  if (window.AhbiPet) {
    window.AhbiPet.setRoute('workspace');
    window.AhbiPet.setMobilePane(wsMobilePane);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function askAhbiAboutCpe56(code) {
  const c56 = (DATA.cpe56 && DATA.cpe56.problems || []).find(x => x.code === code);
  if (!c56) return;
  wsUsedHint = true;
  if (wsCurrentCode === code) wsUsedAhbi = true;
  const panel = document.getElementById('botPanel');
  if (panel && !panel.classList.contains('open')) toggleBot();
  const inp = document.getElementById('botInput');
  if (inp) {
    inp.value = `請對齊本站範本，用精簡三點帶我拆 ${c56.code} / UVa ${c56.uva}（${c56.title}）：① 題意 1 句 ② 拆題 3 問（輸入／核心／地雷）③ 骨架步驟，簡潔條列、不劇透完整程式碼。`;
    if (typeof aiAutoGrow === 'function') aiAutoGrow();
    inp.focus();
  }
}

function buildErrataIssueUrl(c56, prob) {
  const code = c56 ? c56.code : (prob && prob.cpe56 ? prob.cpe56 : '');
  const uva = (c56 && c56.uva) || (prob && prob.uva) || '';
  const title = (c56 && c56.title) || (prob && prob.title) || '';
  const tag = [code, uva ? `UVa ${uva}` : ''].filter(Boolean).join(' / ');
  const issueTitle = `[勘誤] ${tag}${title ? `（${title}）` : ''}`;
  const bodyLines = [
    `題目：${tag || '未指定'}${title ? ` - ${title}` : ''}`,
    `回報類型：（請保留或勾選）[ ] 題意敘述 [ ] Sample 測資 [ ] 參考程式碼 [ ] 原題連結失效`,
    '',
    '問題說明：',
    '（請簡述哪裡需要修正或補充）',
  ];
  return `https://github.com/zikii647/cpe-wiki/issues/new?title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
}

function appendPersonalNoteChip(code, chipIdxOrText) {
  const ta = document.getElementById('wsPersonalNote') || document.getElementById('probPersonalNote');
  if (!ta) return;
  const chips = getNoteChipsForProblem(code);
  const chipText = typeof chipIdxOrText === 'number'
    ? String(chips[chipIdxOrText] || '')
    : String(chipIdxOrText || '');
  if (!chipText) return;
  const cur = ta.value.trim();
  if (cur.includes(chipText)) {
    const parts = cur.split(/\s*[；;]\s*/).map(s => s.trim()).filter(Boolean);
    const filtered = parts.filter(p => p !== chipText);
    if (filtered.length !== parts.length) {
      ta.value = filtered.join('；');
      savePersonalNote(code, ta.value);
    }
    ta.focus();
    return;
  }
  ta.value = cur ? `${cur}；${chipText}` : chipText;
  savePersonalNote(code, ta.value);
  ta.focus();
}

function openProblem(slug, defaultMode) {
  const p = getProblemBySlug(slug);
  if (!p) return;
  if (!wsCurrentCode && currentTab === 'problems') {
    lastProblemsScrollY = window.scrollY || 0;
  }
  const c56ForVisit = findCpe56ByUva(p.uva);
  if (c56ForVisit) lastVisitedProblemCode = String(c56ForVisit.code);
  leaveWorkspace();
  stopDrillTimerOnly();
  setNavActive('problems');
  const targetProbHash = '#problem/' + encodeURIComponent(slug);
  if (location.hash !== targetProbHash && location.hash !== '#problem/' + slug) {
    history.pushState(null, '', '#problem/' + slug);
  }

  const idx = DATA.problems.findIndex(x => x.slug === slug);
  const prev = idx > 0 ? DATA.problems[idx - 1] : null;
  const next = idx < DATA.problems.length - 1 ? DATA.problems[idx + 1] : null;
  const c56 = findCpe56ByUva(p.uva);
  const mEntry = getMasteryEntry(p.uva);

  const extLinks = c56 ? `
    <div class="ws-actions print-hide" style="margin-top:10px;">
      <button type="button" class="btn btn-primary btn-sm" onclick="openCpe56Problem('${escapeHtml(c56.code)}')">進入工作台手寫 ↗</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="openPdfModal('${escapeHtml(c56.code)}')">${UI_ICONS.file} 原題 PDF</button>
      <a class="btn btn-ghost btn-sm" href="${escapeHtml(c56.video_url)}" target="_blank" rel="noopener">${UI_ICONS.video} 解答影片 ↗</a>
      <button type="button" class="btn btn-ghost btn-sm" onclick="window.print()">${UI_ICONS.printer} 列印筆記</button>
    </div>
  ` : '';

  document.getElementById('app').innerHTML = `
    <button class="back-btn" onclick="backToProblems()">← 回題庫</button>
    <article class="article">
      <div class="article-header">
        <div class="card-top">
          <span class="card-id">${c56 ? escapeHtml(c56.code) + ' · ' : (p.cpe56 ? escapeHtml(p.cpe56) + ' · ' : '')}UVa ${escapeHtml(p.uva)}</span>
          <div class="card-badges">
            ${c56 && c56.difficulty ? difficultyBadgeHtml(c56.difficulty) : `<span class="card-stars">${'★'.repeat(p.difficulty || 1)}</span>`}
            <span id="probMasteryDotSlot">${masteryDotHtml(p.uva)}</span>
            ${statusBadgeHtml(c56 ? getCpe56State(c56) : p.state, c56 ? getCpe56StateText(c56) : p.status_text)}
          </div>
        </div>
        <h1>${escapeHtml(p.title)}</h1>
        <div class="tag-row">
          ${c56 ? `<span class="badge badge-hist">主題 ${escapeHtml(c56.category_id)}｜${escapeHtml(c56.category)}</span>` : ''}
          ${c56 && c56.history_count ? `<span class="tag">歷屆考過 ${c56.history_count} 次</span>` : ''}
          ${(p.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
        </div>
        ${extLinks}
        <div class="mastery-bar" id="probMasteryBarSlot" style="margin-top:12px;padding-top:10px;">
          <span style="font-size:12.5px;color:var(--muted);">熟練度打卡${mEntry ? `（上次 ${escapeHtml(mEntry.last)}）` : ''}：</span>
          <div class="mastery-btns">
            ${renderMasteryButtonsHtml(p.uva, 'problem', ['秒寫', '卡一下', '忘了'], '')}
          </div>
        </div>
        ${c56 ? (() => {
          const pNote = getPersonalNote(c56.code);
          return `
            <details class="note-details" style="margin-top:10px;" ${pNote.trim() ? 'open' : ''}>
              <summary>
                <span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.note} 我的易錯便利貼</span>
                <span id="wsNoteSaved" style="font-size:11.5px;color:var(--muted);font-weight:500;">${pNote.trim() ? '已自動保存' : '尚未填寫'}</span>
              </summary>
              ${renderPersonalNoteChipsHtml(c56.code, pNote)}
              <textarea class="personal-note-box" id="probPersonalNote" placeholder="記下這題的考場避坑提醒（自動存檔，會同步顯示於題庫卡片）...">${escapeHtml(pNote)}</textarea>
            </details>
          `;
        })() : ''}
      </div>
      ${p.html}
      ${c56 ? `
        <div class="ws-errata-row">
          <span>發現題意、測資或題解有誤？</span>
          <a class="ws-errata-link" href="${escapeHtml(buildErrataIssueUrl(c56, p))}" target="_blank" rel="noopener">${UI_ICONS.flag} 回報勘誤 ↗</a>
        </div>
      ` : ''}
    </article>
    <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;max-width:780px;margin-left:auto;margin-right:auto;">
      ${prev ? `<button class="back-btn" style="margin:0;" onclick="openProblem('${prev.slug}')">← ${escapeHtml(prev.cpe56 || prev.uva)}</button>` : '<span></span>'}
      ${next ? `<button class="back-btn" style="margin:0;" onclick="openProblem('${next.slug}')">${escapeHtml(next.cpe56 || next.uva)} →</button>` : '<span></span>'}
    </div>
  `;
  const probNoteEl = document.getElementById('probPersonalNote');
  if (probNoteEl && c56) {
    probNoteEl.addEventListener('input', () => savePersonalNote(c56.code, probNoteEl.value));
  }
  if (defaultMode) {
    document.querySelectorAll('.code-wrap').forEach(w => applyCodeWrapMode(w, defaultMode));
  }
  if (window.AhbiPet) window.AhbiPet.setRoute('home');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ===== 程式碼 5 模式控制（含註解 / 關鍵填空 / 註解骨架 / 純淨版 / 全遮） =====
function syncClozeToggleBtn(wrap) {
  if (!wrap) return;
  const btn = wrap.querySelector('.cloze-toggle-all');
  if (!btn) return;
  const all = wrap.querySelectorAll('.code-line.is-cloze');
  const rev = wrap.querySelectorAll('.code-line.is-cloze.is-revealed');
  if (!all.length) return;
  btn.textContent = rev.length === all.length
    ? `重新遮蔽 (${rev.length}/${all.length})`
    : `全部揭曉 (${rev.length}/${all.length})`;
}

function applyCodeWrapMode(wrap, mode) {
  if (!wrap) return;
  wrap.classList.remove('mode-full', 'mode-cloze', 'mode-skeleton', 'mode-clean', 'mode-mask', 'masked');
  wrap.classList.add('mode-' + mode);
  if (mode === 'cloze') {
    wrap.querySelectorAll('.code-line.is-cloze.is-revealed').forEach(ln => ln.classList.remove('is-revealed'));
    syncClozeToggleBtn(wrap);
  }
  wrap.querySelectorAll('.code-btn[data-mode]').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
}

function toggleCodeWrap() {
  codeWrapEnabled = !codeWrapEnabled;
  try { localStorage.setItem(CODE_WRAP_STORE, codeWrapEnabled ? '1' : '0'); } catch (e) {}
  document.body.classList.toggle('code-wrap-on', codeWrapEnabled);
  if (typeof showToast === 'function') {
    showToast(codeWrapEnabled ? '已開啟程式碼自動換行' : '已切回橫向捲動（可用 Shift＋滾輪左右捲動）');
  }
}

function setCodeMode(btn, mode) {
  const wrap = btn && btn.closest('.code-wrap');
  if (!wrap) return;
  if (wrap.dataset.skeletonOnly === '1' && mode !== 'skeleton' && mode !== 'mask') {
    return;
  }
  if (wsCurrentCode && (mode === 'full' || mode === 'clean' || mode === 'cloze')) {
    wsMarkSolutionViewed('solution');
  }
  applyCodeWrapMode(wrap, mode);
  if (mode === 'cloze') {
    const cnt = wrap.querySelectorAll('.code-line.is-cloze').length;
    if (cnt > 0 && typeof showToast === 'function') {
      showToast(`關鍵填空模式：已遮蔽 ${cnt} 行核心邏輯，點擊虛線框逐行揭曉`);
    }
  }
}

function toggleClozeLine(lineEl) {
  if (!lineEl) return;
  const wrap = lineEl.closest('.code-wrap');
  if (!wrap || !wrap.classList.contains('mode-cloze')) return;
  lineEl.classList.toggle('is-revealed');
  syncClozeToggleBtn(wrap);
  const all = wrap.querySelectorAll('.code-line.is-cloze');
  const revealed = wrap.querySelectorAll('.code-line.is-cloze.is-revealed');
  if (all.length > 0 && revealed.length === all.length && typeof showToast === 'function') {
    showToast(`已揭曉全部 ${all.length} 行關鍵填空！`);
  }
}

function toggleAllClozeLines(btn) {
  const wrap = btn && btn.closest('.code-wrap');
  if (!wrap || !wrap.classList.contains('mode-cloze')) return;
  const all = wrap.querySelectorAll('.code-line.is-cloze');
  if (!all.length) return;
  const allRevealed = Array.from(all).every(ln => ln.classList.contains('is-revealed'));
  all.forEach(ln => ln.classList.toggle('is-revealed', !allRevealed));
  syncClozeToggleBtn(wrap);
}

function toggleSkeletonMask(btn) {
  const wrap = btn && btn.closest('.code-wrap');
  if (!wrap) return;
  const toMask = !wrap.classList.contains('mode-mask');
  wrap.classList.remove('mode-full', 'mode-clean', 'masked');
  wrap.classList.toggle('mode-skeleton', !toMask);
  wrap.classList.toggle('mode-mask', toMask);
  btn.classList.toggle('active', toMask);
  btn.textContent = toMask ? '顯示骨架' : '全遮';
}

function toggleMask(btn) {
  const wrap = btn.closest('.code-wrap');
  if (!wrap) return;
  if (wrap.dataset.skeletonOnly === '1') {
    const skBtn = wrap.querySelector('[data-skeleton-mask="1"]');
    if (skBtn) toggleSkeletonMask(skBtn);
    return;
  }
  const isMask = wrap.classList.contains('mode-mask') || wrap.classList.contains('masked');
  applyCodeWrapMode(wrap, isMask ? 'full' : 'mask');
}

function copySampleText(btn) {
  const col = btn.closest('.sample-col');
  const pre = col ? col.querySelector('.sample-pre') : null;
  if (!pre) return;
  copyTextSafe(pre.textContent || '').then(() => {
    const orig = btn.textContent;
    btn.textContent = '已複製';
    btn.classList.add('done');
    setTimeout(() => { btn.textContent = orig; btn.classList.remove('done'); }, 1400);
  });
}

function copyCode(btn) {
  const wrap = btn && btn.closest('.code-wrap');
  if (!wrap || wrap.dataset.skeletonOnly === '1') return;
  const rawEl = wrap.querySelector('.code-raw');
  if (!rawEl) return;
  if (wsCurrentCode) {
    wsMarkSolutionViewed('solution');
  }
  const raw = rawEl.value;
  copyTextSafe(raw).then(() => {
    const orig = btn.textContent;
    btn.textContent = '已複製';
    setTimeout(() => btn.textContent = orig, 1400);
  });
}

// ===== 分頁 2：盲寫抽考 & 均衡輪巡 ＋ 10 秒閃卡（純 CPE 56） =====
function toDrillItem(x, today) {
  const meta = getSrsMeta(x.code, today);
  return {
    uva: String(x.uva),
    code: x.code,
    order: x.order || 999,
    title: x.title,
    catId: x.category_id,
    catName: x.category,
    slug: x.problem_slug || '',
    srs: meta.hasSrs ? { step: meta.step, days: meta.days, last: meta.last, next: meta.next } : null,
    isDue: meta.isDue,
    overdue: meta.overdue,
    daysUntil: meta.daysUntil,
    nextDate: meta.next,
    intervalDays: meta.days,
  };
}

function buildDrillPool() {
  const c56Probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const mastery = loadMastery();
  const today = todayStr();

  let rawList = [];
  if (drillScope === 'due') {
    rawList = getDueSrsProblems().map(d => d.problem);
  } else if (drillScope === 'cpe56_ac') {
    rawList = c56Probs.filter(x => isCpe56Ac(x));
  } else if (drillScope === 'weak') {
    rawList = c56Probs.filter(x => {
      const e = mastery[String(x.uva)];
      return !e || e.level === 'red' || e.level === 'yellow';
    });
  } else if (drillScope.startsWith('cat_')) {
    const cid = drillScope.slice(4);
    rawList = c56Probs.filter(x => x.category_id === cid);
  } else {
    rawList = c56Probs;
  }

  let pool = rawList.map(x => toDrillItem(x, today));
  if (drillScope === 'due') {
    pool = pool.filter(item => item.isDue);
    pool.sort((a, b) => b.overdue - a.overdue || a.intervalDays - b.intervalDays || a.order - b.order);
    return pool;
  }

  // 到期題目優先排最前面；其餘依均衡輪巡權重：紅燈 > 黃燈 > 沒練過 > 久沒寫，避免連續同主題
  pool.forEach(item => {
    const e = mastery[item.uva];
    let score = 0;
    if (!e) score += 450;
    else if (e.level === 'red') score += 1000;
    else if (e.level === 'yellow') score += 650;
    else score += 100;
    score += Math.min(300, daysBetween(e ? e.last : '', today) * 25);
    if (drillLastCat && item.catId === drillLastCat) score -= 120;
    item._weight = score + Math.random() * 40;
  });
  pool.sort((a, b) => {
    if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
    if (a.isDue && b.isDue) {
      return b.overdue - a.overdue || a.intervalDays - b.intervalDays || b._weight - a._weight;
    }
    return b._weight - a._weight;
  });
  return pool;
}

function setDrillScope(scope) {
  if (wsCurrentCode) delete drillCodeDrafts[wsCurrentCode];
  wsResetTimer();
  drillScope = scope;
  drillScopeUserPicked = true;
  drillQueue = buildDrillPool();
  drillIdx = 0;
  drillReveal = 0;
  renderDrill();
}

function selectDrillDueProblem(code) {
  if (wsCurrentCode) delete drillCodeDrafts[wsCurrentCode];
  wsResetTimer();
  drillScope = 'due';
  drillScopeUserPicked = true;
  drillQueue = buildDrillPool();
  const idx = drillQueue.findIndex(x => x.code === code);
  drillIdx = idx >= 0 ? idx : 0;
  drillReveal = 0;
  renderDrill();
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function nextDrillCard() {
  wsJudgeRunToken++;
  wsJudgeRunning = false;
  if (wsCurrentCode) delete drillCodeDrafts[wsCurrentCode];
  wsResetTimer();
  if (drillScope === 'due') {
    const freshDue = buildDrillPool();
    if (!freshDue.length) {
      drillQueue = [];
      drillIdx = 0;
    } else {
      const curCode = drillQueue[drillIdx] ? drillQueue[drillIdx].code : '';
      drillQueue = freshDue;
      const curPos = curCode ? drillQueue.findIndex(x => x.code === curCode) : -1;
      drillIdx = curPos >= 0 ? (curPos + 1) % drillQueue.length : 0;
    }
  } else if (drillQueue.length > 1 && drillIdx + 1 < drillQueue.length) {
    drillIdx += 1;
  } else {
    drillQueue = buildDrillPool();
    drillIdx = 0;
  }
  drillReveal = 0;
  renderDrill();
}

let _subTabsResizeBound = false;
function renderSubTabsHtml(ariaLabel, buttonsHtml) {
  return `
    <div class="sub-tabs-wrap">
      <div class="sub-tabs" role="tablist" aria-label="${escapeHtml(ariaLabel)}">
        ${buttonsHtml}
      </div>
      <button type="button" class="sub-tabs-hint" aria-label="向右滑動查看更多分頁" title="向右滑動查看更多分頁" onclick="scrollSubTabsRight(this)">
        <span class="sub-tabs-hint-ico" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span>
      </button>
    </div>
  `;
}

function scrollSubTabsRight(btn) {
  const wrap = btn && btn.closest('.sub-tabs-wrap');
  const tabs = wrap && wrap.querySelector('.sub-tabs');
  if (!tabs) return;
  tabs.scrollBy({ left: Math.max(140, Math.round(tabs.clientWidth * 0.6)), behavior: 'smooth' });
}

function updateSubTabsHint(wrap) {
  if (!wrap) return;
  const tabs = wrap.querySelector('.sub-tabs');
  if (!tabs) return;
  const canRight = tabs.scrollWidth - tabs.clientWidth - tabs.scrollLeft > 4;
  wrap.classList.toggle('can-scroll-right', canRight);
}

function initSubTabsHints() {
  if (!_subTabsResizeBound) {
    _subTabsResizeBound = true;
    window.addEventListener('resize', () => {
      document.querySelectorAll('.sub-tabs-wrap').forEach(updateSubTabsHint);
    }, { passive: true });
  }
  document.querySelectorAll('.sub-tabs-wrap').forEach(wrap => {
    const tabs = wrap.querySelector('.sub-tabs');
    if (!tabs) return;
    if (!tabs.dataset.hintBound) {
      tabs.dataset.hintBound = '1';
      tabs.addEventListener('scroll', () => updateSubTabsHint(wrap), { passive: true });
    }
    const activeTab = tabs.querySelector('.sub-tab.active');
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
    requestAnimationFrame(() => updateSubTabsHint(wrap));
  });
}

function renderDrillRevealHtml(prob, stage) {
  if (stage === 0) {
    return `
      <div class="think-steps">
        <div class="think-steps-title">不看程式碼，先在腦中或右側編輯區試著想出骨架：</div>
        <div class="think-step"><span class="think-n">1</span><span>輸入外框怎麼寫？（EOF / <code>t</code> 組 / <code>0 0</code>）</span></div>
        <div class="think-step"><span class="think-n">2</span><span>核心資料結構與迴圈邊界？</span></div>
        <div class="think-step"><span class="think-n">3</span><span>輸出空白、換行、型別（<code>long long</code>）地雷？</span></div>
      </div>
    `;
  }
  if (stage === 1) {
    return `
      <div style="margin-top:14px;">
        <div class="sec-heading" style="margin:0 0 6px;">步驟 2｜中文註解骨架（看著步驟寫出 C++）</div>
        ${(prob && prob.skeleton_html) || '<div class="empty" style="padding:14px;">此題尚未撰寫骨架筆記，點「查看題目詳情 ↗」看原題與解答影片！</div>'}
      </div>
    `;
  }
  return `
    <div class="flash-back" style="margin-top:14px;">
      ${getProblemFlashBackHtml(prob) || '<div class="empty" style="padding:14px;">此題尚未撰寫個人筆記，點「查看題目詳情 ↗」看原題 PDF 與解答影片！</div>'}
    </div>
  `;
}

function setDrillReveal(stage) {
  const nextStage = Number(stage) || 0;
  drillReveal = nextStage;
  if (nextStage > 0) {
    wsUsedHint = true;
    if (nextStage >= 2) {
      wsMarkSolutionViewed('solution');
    } else if (nextStage > wsMaxHintStage) {
      wsMaxHintStage = nextStage;
    }
  }
  const slot = document.getElementById('drillRevealSlot');
  if (slot) {
    const item = drillQueue[drillIdx] || null;
    const prob = item ? getProblemBySlug(item.slug) : null;
    slot.innerHTML = renderDrillRevealHtml(prob, nextStage);
  }
  document.querySelectorAll('.drill-steps .chip[data-stage]').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.stage) === nextStage);
  });
}

function renderDrill() {
  const mockLive = isMockExamActive();
  document.body.classList.remove('ws-mobile-code-active');
  const subBar = `
    <h1 class="tab-page-title">實戰演練</h1>
    ${renderSubTabsHtml('盲寫與模擬考模式', `
      <button type="button" class="sub-tab ${drillSub === 'drill' ? 'active' : ''}" onclick="drillSub='drill';stopFlashCountdown();renderDrill()">${UI_ICONS.target} 盲寫抽考與輪巡</button>
      <button type="button" class="sub-tab ${drillSub === 'flash' ? 'active' : ''}" onclick="drillSub='flash';flashTimerCardKey='';renderDrill()">${UI_ICONS.layers} 10 秒快刷閃卡</button>
      <button type="button" class="sub-tab ${drillSub === 'mock' ? 'active' : ''}" onclick="drillSub='mock';stopFlashCountdown();renderDrill()">${UI_ICONS.clock} 限時模擬考${mockLive ? '<span class="mock-live-dot" aria-label="進行中"></span>' : ''}</button>
    `)}
  `;

  if (drillSub === 'mock') {
    setWorkspaceWide(false);
    wsCurrentCode = '';
    wsResetTimer();
    renderMockExamView(subBar);
    return;
  }

  if (drillSub === 'flash') {
    setWorkspaceWide(false);
    wsCurrentCode = '';
    wsResetTimer();
    renderFlashContent(subBar);
    return;
  }

  stopFlashCountdown();
  const dueList = getDueSrsProblems();
  const upcomingList = getUpcomingSrsProblems();
  if (!drillScopeUserPicked) {
    const autoScope = dueList.length > 0 ? 'due' : 'cpe56_all';
    if (drillScope !== autoScope) {
      drillScope = autoScope;
      drillQueue = [];
    }
  }

  if (drillScope === 'due') {
    const dueCodes = dueList.map(d => String(d.problem.code));
    const dueCodeSet = new Set(dueCodes);
    const hasMismatch = drillQueue.some(q => !dueCodeSet.has(String(q.code))) || drillQueue.length !== dueCodes.length;
    if (!drillQueue.length || hasMismatch) {
      drillQueue = buildDrillPool();
      if (drillIdx >= drillQueue.length) drillIdx = 0;
    }
  } else if (!drillQueue.length) {
    drillQueue = buildDrillPool();
    drillIdx = 0;
  }

  if (drillIdx >= drillQueue.length) drillIdx = 0;
  if (drillTargetCode) {
    const targetIdx = drillQueue.findIndex(q => String(q.code) === String(drillTargetCode));
    if (targetIdx >= 0) drillIdx = targetIdx;
    drillTargetCode = '';
  }
  const item = drillQueue[drillIdx] || null;
  const prob = item ? getProblemBySlug(item.slug) : null;
  const c56 = item ? ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === item.code) : null;
  const mEntry = item ? getMasteryEntry(item.uva) : null;

  const c56AcCnt = ((DATA.cpe56 && DATA.cpe56.problems) || []).filter(x => isCpe56Ac(x)).length;
  const scopes = [
    ['due', `今日到期複習 (${dueList.length})`],
    ['cpe56_all', '全部 56 題輪巡'],
    ['cpe56_ac', `CPE 56 已 AC (${c56AcCnt})`],
    ['weak', '紅黃燈 / 尚未盲寫'],
  ];

  const dueQueueBodyHtml = dueList.length ? `
    <div class="drill-due-list" id="drillDueQueueList">
      ${dueList.map(d => {
        const isActive = !!(item && item.code === d.problem.code);
        const dueLabel = d.overdue > 0 ? `已逾期 ${d.overdue} 天` : '今日到期';
        const dueBadgeCls = d.overdue > 0 ? 'badge-wip' : 'badge-hist';
        return `
          <button type="button" class="drill-due-item ${isActive ? 'is-active' : ''}" data-code="${escapeHtml(d.problem.code)}" onclick="selectDrillDueProblem('${escapeHtml(d.problem.code)}')">
            <span class="drill-due-item-main">
              <span class="badge ${dueBadgeCls}">${escapeHtml(dueLabel)}</span>
              <strong>${escapeHtml(d.problem.code)}</strong>
              <span style="color:var(--muted);font-family:var(--font-mono);font-size:12px;">UVa ${escapeHtml(d.problem.uva)}</span>
              <span>${escapeHtml(d.problem.title)}</span>
            </span>
            <span class="drill-due-item-meta">下次複習 ${escapeHtml(d.srs.next)} · 間隔 ${d.srs.days} 天</span>
          </button>
        `;
      }).join('')}
    </div>
  ` : `
    <div class="drill-due-empty" id="drillDueQueueList">
      今日沒有到期複習題目。${upcomingList.length ? `另有 ${upcomingList.length} 題尚未到期（最近一題：${escapeHtml(upcomingList[0].srs.next)}），未到期題目不會混入今日佇列。` : '完成工作台 AC 或在下方打卡後，系統將依 1 → 3 → 7 → 14 → 30 天自動排程。'}
    </div>
  `;

  const dueQueuePanelHtml = `
    <section class="srs-card drill-due-queue" id="drillDueQueuePanel" aria-label="今日到期複習佇列">
      <div class="srs-head">
        <div>
          <div class="srs-title">
            <span>今日到期複習佇列</span>
            <span class="badge ${dueList.length ? 'badge-wip' : 'badge-ac'}">${dueList.length} 題到期</span>
            ${upcomingList.length ? `<span class="tag">另有 ${upcomingList.length} 題未到期</span>` : ''}
          </div>
          <div class="srs-sub">依 1 → 3 → 7 → 14 → 30 天間隔排程，到期題目優先排序；未到期題目不會混入今日佇列。</div>
        </div>
        ${dueList.length && drillScope !== 'due' ? `<button type="button" class="btn btn-primary btn-sm" onclick="setDrillScope('due')">只刷今日到期</button>` : ''}
      </div>
      ${dueQueueBodyHtml}
    </section>
  `;

  let mainAreaHtml = drillScope === 'due'
    ? `
      <div class="empty">
        <div>今日到期複習題目已全數完成！${upcomingList.length ? `（另有 ${upcomingList.length} 題尚未到期，未混入今日佇列）` : ''}</div>
        <div style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-sm" onclick="setDrillScope('cpe56_all')">切回全部 56 題輪巡</button>
        </div>
      </div>
    `
    : '<div class="empty">目前此範圍沒有題目，切回「全部 56 題輪巡」或到題庫工作台開始練習吧！</div>';
  if (item && c56) {
    drillLastCat = item.catId;
    setWorkspaceWide(true);
    wsDraftMode = 'drill';
    wsCurrentCode = c56.code;
    wsShowPdf = false;
    wsUsedHint = drillReveal > 0;
    if (drillReveal >= 2) {
      wsMaxHintStage = 2;
      if (!wsSolutionSource) wsSolutionSource = 'solution';
    } else {
      wsMaxHintStage = drillReveal;
      wsSolutionSource = '';
    }
    wsUsedAhbi = false;
    wsEnteredAt = Date.now();
    wsCurrentAttemptId = '';
    wsLastJudge = null;
    wsMobilePane = 'problem';
    wsResetTimer();
    const draftCode = wsLoadDraft(c56.code);
    const revealArea = renderDrillRevealHtml(prob, drillReveal);

    mainAreaHtml = `
      <div class="ws-pane-switch" id="wsPaneSwitch">
        <button type="button" class="ws-pane-btn active" data-pane="problem" onclick="setWsMobilePane('problem')">${UI_ICONS.book} 題目與提示</button>
        <button type="button" class="ws-pane-btn" data-pane="code" onclick="setWsMobilePane('code')">${UI_ICONS.code} 寫程式 / Judge</button>
      </div>
      <div class="ws-grid" id="wsGrid" data-mobile-pane="problem">
        <section class="ws-card ws-left drill-card">
          <div class="card-top">
            <span class="card-id">${escapeHtml(item.code)} · UVa ${escapeHtml(item.uva)} · ${escapeHtml(item.catName)}</span>
            <div class="card-badges">
              <span id="drillMasteryDotSlot">${masteryDotHtml(item.uva)}</span>
              <span class="tag" id="drillMasteryTagSlot">${mEntry ? `上次 ${escapeHtml(mEntry.last)} · 練 ${mEntry.count || 1} 次` : '尚未盲寫'}</span>
            </div>
          </div>
          <div class="drill-srs-strip" id="drillCardSrsStrip">
            ${renderSrsBadgeHtml(item.code, true)}
          </div>
          <h2 class="flash-title" style="margin:6px 0 10px;">${escapeHtml(item.title)}</h2>
          <div class="ws-actions" style="margin-top:8px;">
            <button type="button" class="btn btn-primary btn-sm" id="pdfToggleBtn" onclick="togglePdfViewer('${escapeHtml(c56.code)}')">${UI_ICONS.file} 原題 PDF</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="openPdfModal('${escapeHtml(c56.code)}')" title="以放大視窗預覽原題 PDF">${UI_ICONS.file} 放大檢視</button>
            <button type="button" class="btn btn-ghost btn-sm" onclick="toggleExamDocsModal()" title="依本題主題列出相關 cppreference（快捷鍵 Alt+D）">${UI_ICONS.book} 考場文件</button>
          </div>
          <div id="pdfSlot"></div>
          <div class="flash-q">
            <div class="flash-q-label">題目一句話</div>
            ${(prob && prob.summary) || `主題 ${escapeHtml(item.catId)} ${escapeHtml(item.catName)} 經典題，建議直接在右側寫 C++ 並 Judge！`}
          </div>
          <details class="note-details" open style="margin-top:10px;">
            <summary>
              <span style="display:inline-flex;align-items:center;gap:6px;">${UI_ICONS.file} Sample 測資</span>
              <span style="font-size:11.5px;color:var(--muted);font-weight:500;">可一鍵帶入自訂輸入</span>
            </summary>
            <div id="sampleSlot" style="padding:8px 10px;">${renderSamplesHtml(c56.samples || [])}</div>
          </details>
          <div class="drill-steps">
            <div class="drill-steps-seg" role="group" aria-label="提示階段切換">
              <button type="button" class="chip ${drillReveal === 0 ? 'active' : ''}" data-stage="0" onclick="setDrillReveal(0)">1. 題意</button>
              ${prob ? `<button type="button" class="chip ${drillReveal === 1 ? 'active' : ''}" data-stage="1" onclick="setDrillReveal(1)">2. 骨架</button>` : ''}
              ${prob ? `<button type="button" class="chip ${drillReveal === 2 ? 'active' : ''}" data-stage="2" onclick="setDrillReveal(2)">3. 解答</button>` : ''}
            </div>
            <button type="button" class="btn btn-ghost btn-sm drill-detail-link" onclick="openCpe56Problem('${escapeHtml(item.code)}')">完整題頁 ↗</button>
          </div>
          <div id="drillRevealSlot">${revealArea}</div>
          <div class="mastery-bar">
            <div class="mastery-btns" id="drillMasteryBarSlot">
              ${renderMasteryButtonsHtml(item.uva, 'drill', ['秒寫出來', '卡一下', '忘了重練'], '', { blockGreen: wsMaxHintStage >= 2, blockGreenReason: getMasteryLockReason() })}
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="nextDrillCard()">抽下一題 →</button>
            <div class="mastery-lock-note" id="drillMasteryLockNote" ${wsMaxHintStage >= 2 ? '' : 'hidden'}>${wsMaxHintStage >= 2 ? `${UI_ICONS.lock} <span>${escapeHtml(getMasteryLockReason())}</span>` : ''}</div>
          </div>
        </section>
        ${renderCodeEditorPanelHtml(c56, draftCode)}
      </div>
    `;
  } else {
    setWorkspaceWide(false);
    wsCurrentCode = '';
    wsResetTimer();
  }

  document.getElementById('app').innerHTML = `
    ${subBar}
    ${dueQueuePanelHtml}
    <div class="drill-toolbar">
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        ${scopes.map(([k, lbl]) => `<button class="chip ${drillScope === k ? 'active' : ''}" onclick="setDrillScope('${k}')">${lbl}</button>`).join('')}
      </div>
    </div>
    ${mainAreaHtml}
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:14px;">
      <span style="font-size:12.5px;color:var(--muted);">輪巡優先序：今日到期複習 → 忘了重練 → 卡一下 → 尚未盲寫 → 最久沒練（進度備份與還原位於右上「設定」）</span>
    </div>
  `;
  if (item && c56) {
    bindWorkspaceEditorEvents(c56);
  }
  initSubTabsHints();
}

// ===== 10 秒快刷閃卡（純 CPE 56） =====
// ===== 限時 CPE 模擬考模式 =====
const MOCK_PRESETS = {
  quick: { id: 'quick', label: '快速暖身', minutes: 45, counts: { '入門': 1, '進階': 1, '挑戰': 0 }, desc: '45 分鐘 · 2 題（1 入門 + 1 進階），適合平日小測' },
  standard: { id: 'standard', label: '標準實戰', minutes: 90, counts: { '入門': 1, '進階': 1, '挑戰': 1 }, desc: '90 分鐘 · 3 題（入門／進階／挑戰各 1 題），推薦考前演練' },
  full: { id: 'full', label: '完整衝刺', minutes: 180, counts: { '入門': 2, '進階': 2, '挑戰': 1 }, desc: '180 分鐘 · 5 題（2 入門 + 2 進階 + 1 挑戰），模擬正式 3 小時節奏' },
};
const MOCK_SCOPES = {
  smart: '智慧混合（優先未 AC／非秒寫題）',
  all: '全部 56 題隨機盲抽',
  weak: '弱點加強（優先近期 WA／紅黃燈）',
};
let mockSelectedPreset = 'standard';
let mockSelectedScope = 'smart';
let mockTimerHandle = null;
let mockLastSummary = null;
let mockConfirmFinish = false;
let mockConfirmAbandon = false;

function loadActiveMockExam() {
  try {
    const raw = JSON.parse(localStorage.getItem(MOCK_ACTIVE_STORE) || 'null');
    if (!raw || !Array.isArray(raw.problems) || !raw.problems.length) return null;
    return raw;
  } catch (e) { return null; }
}
function saveActiveMockExam(exam) {
  try { localStorage.setItem(MOCK_ACTIVE_STORE, JSON.stringify(exam)); } catch (e) {}
}
function clearActiveMockExam() {
  try { localStorage.removeItem(MOCK_ACTIVE_STORE); } catch (e) {}
}
function loadMockHistory() {
  try {
    const arr = JSON.parse(localStorage.getItem(MOCK_HISTORY_STORE) || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}
function saveMockHistory(list) {
  const trimmed = Array.isArray(list) ? list.slice(0, MAX_MOCK_HISTORY) : [];
  try { localStorage.setItem(MOCK_HISTORY_STORE, JSON.stringify(trimmed)); } catch (e) {}
}
function isMockExamActive() {
  return !!loadActiveMockExam();
}
function isMockExamProblemActive(code) {
  const exam = loadActiveMockExam();
  if (!exam) return false;
  return exam.problems.some(p => String(p.code) === String(code));
}
window.isMockExamRunning = () => isMockExamActive() && wsDraftMode === 'mock';

function formatCountdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickMockExamProblems(presetId, scope) {
  const preset = MOCK_PRESETS[presetId] || MOCK_PRESETS.standard;
  const allProbs = ((DATA.cpe56 && DATA.cpe56.problems) || []).slice();
  const mastery = loadMastery();
  const attempts = loadAttempts();
  const failCountMap = new Map();
  attempts.forEach(a => {
    if (a.result !== 'AC' && a.problemId) {
      failCountMap.set(String(a.problemId), (failCountMap.get(String(a.problemId)) || 0) + 1);
    }
  });

  const scoreWeight = (p) => {
    if (scope === 'all') return 1;
    const isAc = isCpe56Ac(p);
    const lv = (mastery[String(p.uva)] || {}).level || '';
    const fails = failCountMap.get(String(p.code)) || 0;
    if (scope === 'weak') {
      return (fails > 0 ? 4 : 0) + (lv === 'red' || lv === 'yellow' ? 3 : 0) + (!isAc ? 2 : 0);
    }
    return (!isAc ? 3 : 0) + (lv !== 'green' ? 2 : 0) + (fails > 0 ? 1 : 0);
  };

  const rankPool = (pool) => {
    const grouped = new Map();
    pool.forEach(p => {
      const w = scoreWeight(p);
      if (!grouped.has(w)) grouped.set(w, []);
      grouped.get(w).push(p);
    });
    const weights = Array.from(grouped.keys()).sort((a, b) => b - a);
    const out = [];
    weights.forEach(w => out.push(...shuffleInPlace(grouped.get(w))));
    return out;
  };

  const chosen = [];
  const chosenSet = new Set();
  const diffs = ['入門', '進階', '挑戰'];
  diffs.forEach(diff => {
    const need = preset.counts[diff] || 0;
    if (!need) return;
    const pool = rankPool(allProbs.filter(p => (p.difficulty || '入門') === diff && !chosenSet.has(p.code)));
    for (let i = 0; i < need && i < pool.length; i++) {
      chosen.push(pool[i]);
      chosenSet.add(pool[i].code);
    }
  });

  const totalNeed = Object.values(preset.counts).reduce((a, b) => a + b, 0);
  if (chosen.length < totalNeed) {
    const rest = rankPool(allProbs.filter(p => !chosenSet.has(p.code)));
    while (chosen.length < totalNeed && rest.length) {
      const p = rest.shift();
      chosen.push(p);
      chosenSet.add(p.code);
    }
  }

  return chosen.map((p, idx) => ({
    slot: idx + 1,
    code: p.code,
    uva: p.uva,
    title: p.title,
    difficulty: p.difficulty || '入門',
    category: p.category || '',
    ac: false,
    submissions: 0,
    lastVerdict: '',
    acElapsedSec: null,
  }));
}

function stopMockCountdownTicker() {
  if (mockTimerHandle) {
    clearInterval(mockTimerHandle);
    mockTimerHandle = null;
  }
}

function startMockCountdownTicker() {
  stopMockCountdownTicker();
  const tick = () => {
    const exam = loadActiveMockExam();
    if (!exam) {
      stopMockCountdownTicker();
      return;
    }
    const remSec = Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000));
    const el = document.getElementById('mockTimerDisplay');
    const pill = document.getElementById('mockTimerPill');
    if (el) el.textContent = formatCountdown(remSec);
    if (pill) {
      pill.classList.toggle('is-warn', remSec > 180 && remSec <= 600);
      pill.classList.toggle('is-danger', remSec <= 180);
    }
    if (remSec <= 0) {
      stopMockCountdownTicker();
      finishMockExam(true);
    }
  };
  tick();
  mockTimerHandle = setInterval(tick, 1000);
}

function renderMockExamBarHtml(activeCode) {
  const exam = loadActiveMockExam();
  if (!exam) return '';
  const remSec = Math.max(0, Math.ceil((exam.endsAt - Date.now()) / 1000));
  const timerCls = remSec <= 180 ? 'is-danger' : (remSec <= 600 ? 'is-warn' : '');
  const finishCtrlHtml = mockConfirmFinish
    ? `
      <div class="mock-confirm-group">
        <button type="button" class="btn btn-primary btn-sm" onclick="finishMockExam(false)">確定交卷</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="cancelFinishMockExam()">繼續作答</button>
      </div>
    `
    : `<button type="button" class="btn btn-primary btn-sm" onclick="requestFinishMockExam()">提前交卷</button>`;

  return `
    <div class="mock-exam-bar" id="mockExamBar" role="region" aria-label="模擬考狀態列">
      <div class="mock-exam-bar-left">
        <span class="mock-timer-pill ${timerCls}" id="mockTimerPill">
          ${UI_ICONS.clock}
          <span>剩餘</span>
          <strong id="mockTimerDisplay">${formatCountdown(remSec)}</strong>
        </span>
        <div class="mock-q-pills">
          ${exam.problems.map((p, idx) => {
            const isCur = String(p.code) === String(activeCode);
            const cls = isCur ? 'is-active' : (p.ac ? 'is-ac' : (p.submissions > 0 ? 'is-tried' : ''));
            return `<button type="button" class="mock-q-pill ${cls}" onclick="openMockExamProblem(${idx})" title="${escapeHtml(p.code)} ${escapeHtml(p.title)}">Q${idx + 1}${p.ac ? ' ✓' : ''}</button>`;
          }).join('')}
        </div>
      </div>
      <div class="mock-exam-bar-right">
        <button type="button" class="btn btn-ghost btn-sm" onclick="drillSub='mock';switchTab('drill')">模擬考大廳</button>
        ${finishCtrlHtml}
      </div>
    </div>
  `;
}

function startMockExam() {
  if (isMockExamActive()) {
    openMockExamProblem(loadActiveMockExam().currentIdx || 0);
    return;
  }
  const preset = MOCK_PRESETS[mockSelectedPreset] || MOCK_PRESETS.standard;
  const problems = pickMockExamProblems(preset.id, mockSelectedScope);
  if (!problems.length) {
    showToast('題庫資料尚未載入完成');
    return;
  }
  problems.forEach(p => {
    try { localStorage.removeItem(MOCK_DRAFT_PREFIX + p.code); } catch (e) {}
  });
  const now = Date.now();
  const exam = {
    id: 'mock_' + now,
    presetId: preset.id,
    presetLabel: preset.label,
    scope: mockSelectedScope,
    startedAt: now,
    durationSec: preset.minutes * 60,
    endsAt: now + preset.minutes * 60 * 1000,
    currentIdx: 0,
    problems,
  };
  mockLastSummary = null;
  mockConfirmFinish = false;
  mockConfirmAbandon = false;
  saveActiveMockExam(exam);
  openMockExamProblem(0);
}

function openMockExamProblem(idx) {
  const exam = loadActiveMockExam();
  if (!exam) return;
  if (Date.now() >= exam.endsAt) {
    finishMockExam(true);
    return;
  }
  const safeIdx = Math.max(0, Math.min(exam.problems.length - 1, Number(idx) || 0));
  exam.currentIdx = safeIdx;
  mockConfirmFinish = false;
  saveActiveMockExam(exam);
  openCpe56Problem(exam.problems[safeIdx].code, { mockExam: true });
}

function recordMockJudgeOutcome(code, verdict) {
  const exam = loadActiveMockExam();
  if (!exam) return;
  const target = exam.problems.find(p => String(p.code) === String(code));
  if (!target) return;
  target.submissions = (target.submissions || 0) + 1;
  target.lastVerdict = String(verdict || 'ERR');
  if (verdict === 'AC' && !target.ac) {
    target.ac = true;
    target.acElapsedSec = Math.max(0, Math.round((Date.now() - exam.startedAt) / 1000));
  }
  saveActiveMockExam(exam);
  const bar = document.getElementById('mockExamBar');
  if (bar) {
    bar.outerHTML = renderMockExamBarHtml(wsCurrentCode);
    startMockCountdownTicker();
  }
  if (exam.problems.every(p => p.ac)) {
    showToast('模擬考全部題目皆已 AC！可點右上「提前交卷」結算成績');
  }
}

function requestFinishMockExam() {
  mockConfirmFinish = true;
  const bar = document.getElementById('mockExamBar');
  if (bar) {
    bar.outerHTML = renderMockExamBarHtml(wsCurrentCode);
    startMockCountdownTicker();
  }
}

function cancelFinishMockExam() {
  mockConfirmFinish = false;
  const bar = document.getElementById('mockExamBar');
  if (bar) {
    bar.outerHTML = renderMockExamBarHtml(wsCurrentCode);
    startMockCountdownTicker();
  }
}

function finishMockExam(isTimeout = false) {
  const exam = loadActiveMockExam();
  stopMockCountdownTicker();
  mockConfirmFinish = false;
  mockConfirmAbandon = false;
  if (!exam) return;

  const now = Date.now();
  const elapsedSec = Math.min(exam.durationSec, Math.max(0, Math.round((now - exam.startedAt) / 1000)));
  const acCount = exam.problems.filter(p => p.ac).length;
  const totalCount = exam.problems.length;
  const summary = {
    id: exam.id,
    presetId: exam.presetId,
    presetLabel: exam.presetLabel,
    scope: exam.scope,
    startedAt: exam.startedAt,
    finishedAt: now,
    durationSec: exam.durationSec,
    elapsedSec,
    timedOut: !!isTimeout,
    acCount,
    totalCount,
    problems: exam.problems.map(p => ({ ...p })),
  };

  const hist = loadMockHistory();
  hist.unshift(summary);
  saveMockHistory(hist);
  clearActiveMockExam();
  mockLastSummary = summary;
  wsDraftMode = 'workspace';
  drillSub = 'mock';
  switchTab('drill');
  showToast(isTimeout ? '模擬考時間到！已自動交卷結算' : `模擬考已交卷：${acCount}/${totalCount} AC`);
}

function requestAbandonMockExam() {
  mockConfirmAbandon = true;
  renderDrill();
}

function cancelAbandonMockExam() {
  mockConfirmAbandon = false;
  renderDrill();
}

function abandonMockExam() {
  stopMockCountdownTicker();
  clearActiveMockExam();
  mockConfirmAbandon = false;
  mockConfirmFinish = false;
  renderDrill();
  showToast('已放棄本次模擬考');
}

function markMockProblemNeedsReview(uva, code, btnEl) {
  if (!uva) return;
  setMastery(uva, 'red', true);
  if (btnEl) {
    btnEl.textContent = '已標記待複習';
    btnEl.disabled = true;
  }
  showToast(`已將 ${code || uva} 標記為紅燈（加入待複習）`);
}

function renderMockSummaryCardHtml(summary) {
  if (!summary) return '';
  const pct = summary.totalCount ? Math.round((summary.acCount / summary.totalCount) * 100) : 0;
  const passText = summary.acCount >= Math.ceil(summary.totalCount * 0.6) ? '表現穩健' : '繼續打底';
  return `
    <section class="mock-summary-card" aria-label="模擬考成績結算">
      <div class="mock-summary-head">
        <div>
          <div class="mock-summary-badge">${UI_ICONS.trophy} ${escapeHtml(summary.presetLabel)} · ${summary.timedOut ? '時間到自動交卷' : '已完成交卷'}</div>
          <h2 class="mock-summary-title">本次成績：${summary.acCount} / ${summary.totalCount} AC（${pct}%）</h2>
          <div class="mock-summary-sub">總耗時 ${escapeHtml(formatDurationHuman(summary.elapsedSec))} / 限時 ${Math.round(summary.durationSec / 60)} 分鐘 · ${passText}</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="mockLastSummary=null;renderDrill()">收合</button>
      </div>
      <div class="mock-summary-list">
        ${summary.problems.map((p, idx) => `
          <div class="mock-summary-row ${p.ac ? 'is-ac' : 'is-miss'}">
            <div class="mock-summary-row-info">
              <div class="mock-summary-row-head">
                <span class="badge ${p.ac ? 'badge-ac' : 'badge-wip'}">Q${idx + 1} · ${p.ac ? 'AC' : (p.lastVerdict || '未通過')}</span>
                <strong>${escapeHtml(p.code)}</strong>
                <span class="tag">UVa ${escapeHtml(p.uva)}</span>
                ${difficultyBadgeHtml(p.difficulty)}
              </div>
              <div class="mock-summary-row-title">${escapeHtml(p.title)}</div>
              <div class="mock-summary-row-meta">
                送出 ${p.submissions || 0} 次${p.ac && p.acElapsedSec != null ? ` · 於 ${escapeHtml(formatDurationHuman(p.acElapsedSec))} 解出` : ''}
              </div>
            </div>
            <div class="mock-summary-row-actions">
              <button type="button" class="btn btn-primary btn-sm" onclick="openCpe56Problem('${escapeHtml(p.code)}')">看詳解訂正 →</button>
              ${!p.ac ? `<button type="button" class="btn btn-ghost btn-sm" onclick="markMockProblemNeedsReview('${escapeHtml(p.uva)}','${escapeHtml(p.code)}',this)">加入待複習</button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function renderMockExamView(subBar) {
  const activeExam = loadActiveMockExam();
  const history = loadMockHistory();

  let resumeBannerHtml = '';
  if (activeExam) {
    const remSec = Math.max(0, Math.ceil((activeExam.endsAt - Date.now()) / 1000));
    const acDone = activeExam.problems.filter(p => p.ac).length;
    resumeBannerHtml = `
      <section class="mock-resume-banner" aria-label="進行中的模擬考">
        <div class="mock-resume-info">
          <div class="mock-resume-title"><span class="mock-live-dot"></span> 你有一場進行中的「${escapeHtml(activeExam.presetLabel)}」模擬考</div>
          <div class="mock-resume-sub">已完成 ${acDone}/${activeExam.problems.length} 題 AC · 剩餘時間 <strong>${formatCountdown(remSec)}</strong>（離開考場不會中斷計時）</div>
        </div>
        <div class="mock-resume-actions">
          <button type="button" class="btn btn-primary" onclick="openMockExamProblem(${activeExam.currentIdx || 0})">${UI_ICONS.play} 回到考場繼續作答</button>
          ${mockConfirmAbandon
            ? `<button type="button" class="btn btn-ghost btn-sm" onclick="abandonMockExam()">確定放棄</button><button type="button" class="btn btn-ghost btn-sm" onclick="cancelAbandonMockExam()">保留</button>`
            : `<button type="button" class="btn btn-ghost btn-sm" onclick="requestAbandonMockExam()">放棄本場</button>`}
        </div>
      </section>
    `;
  }

  const summaryHtml = mockLastSummary ? renderMockSummaryCardHtml(mockLastSummary) : '';

  const presetsHtml = Object.values(MOCK_PRESETS).map(pr => {
    const selected = mockSelectedPreset === pr.id;
    return `
      <button type="button" class="mock-preset-card ${selected ? 'active' : ''}" onclick="mockSelectedPreset='${pr.id}';renderDrill()" aria-pressed="${selected ? 'true' : 'false'}">
        <div class="mock-preset-head">
          <strong>${escapeHtml(pr.label)}</strong>
          <span class="badge ${selected ? 'badge-ac' : 'badge-todo'}">${pr.minutes} 分鐘</span>
        </div>
        <div class="mock-preset-desc">${escapeHtml(pr.desc)}</div>
      </button>
    `;
  }).join('');

  const scopesHtml = Object.entries(MOCK_SCOPES).map(([key, label]) => `
    <button type="button" class="chip ${mockSelectedScope === key ? 'active' : ''}" onclick="mockSelectedScope='${key}';renderDrill()">${escapeHtml(label)}</button>
  `).join('');

  const historyHtml = history.length ? `
    <section class="mock-history-card" aria-label="歷史模擬考紀錄">
      <div class="mock-history-title">${UI_ICONS.chart} 歷史模擬考紀錄（最近 ${history.length} 場）</div>
      <div class="mock-history-list">
        ${history.map(h => {
          const dt = new Date(h.finishedAt || h.startedAt);
          const dateLabel = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
          return `
            <details class="mock-history-item">
              <summary>
                <span class="mock-history-main">
                  <span class="badge ${h.acCount === h.totalCount ? 'badge-ac' : 'badge-hist'}">${h.acCount}/${h.totalCount} AC</span>
                  <strong>${escapeHtml(h.presetLabel)}</strong>
                  <span class="mock-history-date">${escapeHtml(dateLabel)}</span>
                </span>
                <span class="mock-history-dur">耗時 ${escapeHtml(formatDurationHuman(h.elapsedSec))}</span>
              </summary>
              <div class="mock-history-body">
                ${(h.problems || []).map((p, i) => `
                  <div class="mock-history-prob">
                    <span>Q${i + 1} · <strong>${escapeHtml(p.code)}</strong> ${escapeHtml(p.title)}</span>
                    <span class="mock-history-prob-right">
                      <span class="badge ${p.ac ? 'badge-ac' : 'badge-wip'}">${p.ac ? 'AC' : (p.lastVerdict || '未過')}</span>
                      <button type="button" class="analytics-inline-link" onclick="openCpe56Problem('${escapeHtml(p.code)}')">訂正 →</button>
                    </span>
                  </div>
                `).join('')}
              </div>
            </details>
          `;
        }).join('')}
      </div>
    </section>
  ` : '';

  document.getElementById('app').innerHTML = `
    ${subBar}
    ${resumeBannerHtml}
    ${summaryHtml}
    <section class="mock-lobby-card" aria-label="限時 CPE 模擬考設定">
      <div class="mock-lobby-head">
        <div>
          <h2 class="plan-hero-title" style="margin:0 0 4px;">限時 CPE 模擬考</h2>
          <div class="mock-lobby-sub">模擬真實考場環境：開考後自動倒數計時，並鎖定解答、邏輯骨架、影片、語法小抄與 Ahbi 陪讀。</div>
        </div>
      </div>
      <div class="mock-sec-label">1. 選擇考卷規格</div>
      <div class="mock-preset-grid">${presetsHtml}</div>
      <div class="mock-sec-label">2. 選擇抽題範圍</div>
      <div class="filter-row" style="margin-bottom:14px;">${scopesHtml}</div>
      <div class="mock-lobby-foot">
        <div class="mock-rules-note">${UI_ICONS.lock} 使用獨立考場空白草稿，不洩漏平時練習程式碼；交卷後才可進入工作台看詳解與訂正。</div>
        <button type="button" class="btn btn-primary" onclick="startMockExam()" ${activeExam ? 'disabled title="請先完成或放棄進行中的模擬考"' : ''}>${UI_ICONS.play} 開始限時模擬考</button>
      </div>
    </section>
    ${historyHtml}
  `;
}

function stopFlashCountdown() {
  if (flashCountdownHandle) {
    clearInterval(flashCountdownHandle);
    flashCountdownHandle = null;
  }
  flashCountdownRunning = false;
}

function updateFlashCountdownDom() {
  const valEl = document.getElementById('flashCountdownVal');
  const fillEl = document.getElementById('flashCountdownFill');
  const btnEl = document.getElementById('flashCountdownToggleBtn');
  const secLeft = Math.max(0, Math.ceil(flashCountdownMs / 1000));
  const pct = Math.max(0, Math.min(100, (flashCountdownMs / (FLASH_COUNTDOWN_SEC * 1000)) * 100));

  if (valEl) {
    if (flashFlipped) {
      valEl.textContent = flashAutoFlipped ? '時間到！已自動翻卡' : `已翻面（剩餘 ${secLeft}s）`;
    } else if (flashCountdownPaused) {
      valEl.textContent = `已暫停（${secLeft}s）`;
    } else {
      valEl.textContent = `${secLeft}s`;
    }
    valEl.classList.toggle('is-warn', !flashFlipped && secLeft <= 3 && secLeft > 1);
    valEl.classList.toggle('is-urgent', !flashFlipped && secLeft <= 1);
  }
  if (fillEl) {
    fillEl.style.width = (flashFlipped ? 0 : pct) + '%';
    fillEl.classList.toggle('is-warn', !flashFlipped && secLeft <= 3 && secLeft > 1);
    fillEl.classList.toggle('is-urgent', !flashFlipped && secLeft <= 1);
    fillEl.classList.toggle('is-done', !!flashFlipped);
  }
  if (btnEl) {
    btnEl.textContent = flashCountdownPaused ? '繼續' : '暫停';
  }
}

function startFlashCountdown(forceReset = false) {
  stopFlashCountdown();
  if (forceReset || flashCountdownMs <= 0) {
    flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
    flashCountdownPaused = false;
    flashAutoFlipped = false;
  }
  if (flashCountdownPaused || flashFlipped) {
    updateFlashCountdownDom();
    return;
  }
  flashCountdownEndAt = Date.now() + flashCountdownMs;
  flashCountdownRunning = true;
  updateFlashCountdownDom();
  flashCountdownHandle = setInterval(() => {
    const h = location.hash || '';
    if (currentTab !== 'drill' || drillSub !== 'flash' || flashFlipped || h.startsWith('#cpe56/') || h.startsWith('#problem/') || h.startsWith('#concept/')) {
      stopFlashCountdown();
      return;
    }
    const rem = Math.max(0, flashCountdownEndAt - Date.now());
    flashCountdownMs = rem;
    updateFlashCountdownDom();
    if (rem <= 0) {
      stopFlashCountdown();
      flipFlashCard(true);
    }
  }, 100);
}

function toggleFlashCountdown() {
  if (flashFlipped) return;
  if (flashCountdownRunning) {
    flashCountdownMs = Math.max(0, flashCountdownEndAt - Date.now());
    stopFlashCountdown();
    flashCountdownPaused = true;
    updateFlashCountdownDom();
  } else {
    flashCountdownPaused = false;
    startFlashCountdown(false);
  }
}

function resetFlashCountdown() {
  if (flashFlipped) return;
  startFlashCountdown(true);
}

function flipFlashCard(isAuto = false) {
  if (flashFlipped) return;
  stopFlashCountdown();
  flashFlipped = true;
  flashAutoFlipped = !!isAuto;
  renderDrill();
}

function retestFlashCard() {
  flashFlipped = false;
  flashAutoFlipped = false;
  flashTimerCardKey = '';
  flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
  flashCountdownPaused = false;
  renderDrill();
}

function setFlashMode(mode) {
  stopFlashCountdown();
  flashMode = mode;
  flashIdx = 0;
  flashFlipped = false;
  flashAutoFlipped = false;
  flashTimerCardKey = '';
  flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
  flashCountdownPaused = false;
  renderDrill();
}

function getFlashDeck() {
  const c56Probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const today = todayStr();
  const sortDueFirst = list => {
    const dueMap = new Map();
    list.forEach(p => {
      const c56 = findCpe56ByUva(p.uva);
      const m = c56 ? getSrsMeta(c56.code, today) : { isDue: false, overdue: 0, days: 0 };
      dueMap.set(p.slug, m);
    });
    return [...list].sort((a, b) => {
      const ma = dueMap.get(a.slug);
      const mb = dueMap.get(b.slug);
      if (ma.isDue !== mb.isDue) return ma.isDue ? -1 : 1;
      if (ma.isDue && mb.isDue) {
        return mb.overdue - ma.overdue || ma.days - mb.days || (a.order || 999) - (b.order || 999);
      }
      return (a.order || 999) - (b.order || 999);
    });
  };

  if (flashMode === 'due') {
    return getDueSrsProblems()
      .map(d => d.problem.problem_slug ? getProblemBySlug(d.problem.problem_slug) : null)
      .filter(Boolean);
  }
  if (flashMode === 'cpe56_ac') {
    return sortDueFirst(c56Probs.filter(x => isCpe56Ac(x) && x.problem_slug).map(x => getProblemBySlug(x.problem_slug)).filter(Boolean));
  }
  if (flashMode === 'weak') {
    const mastery = loadMastery();
    return sortDueFirst((DATA.problems || []).filter(p => {
      const e = mastery[String(p.uva)];
      return e && (e.level === 'red' || e.level === 'yellow');
    }));
  }
  return sortDueFirst(DATA.problems || []);
}

function renderFlashContent(subBar) {
  const deck = getFlashDeck();
  const c56Probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const dueFlashCnt = getDueSrsProblems().filter(d => d.problem.problem_slug && getProblemBySlug(d.problem.problem_slug)).length;
  const acDeckCnt = c56Probs.filter(x => isCpe56Ac(x) && x.problem_slug).length;
  const mastery = loadMastery();
  const weakDeckCnt = (DATA.problems || []).filter(p => {
    const e = mastery[String(p.uva)];
    return e && (e.level === 'red' || e.level === 'yellow');
  }).length;
  const modes = [
    ['due', `今日到期複習 (${dueFlashCnt})`],
    ['cpe56_notes', `CPE 56 參考閃卡 (${DATA.problems.length})`],
    ['cpe56_ac', `已 AC 複習 (${acDeckCnt})`],
    ['weak', `紅黃燈急救 (${weakDeckCnt})`],
  ];
  const filterRowHtml = `
    <div class="filter-row" style="margin-bottom:0;">
      ${modes.map(([k, lbl]) => `<button type="button" class="chip ${flashMode === k ? 'active' : ''}" onclick="setFlashMode('${k}')">${lbl}</button>`).join('')}
      ${deck.length ? `<button type="button" class="chip" onclick="shuffleFlash()">隨機抽題</button>` : ''}
    </div>
  `;
  if (!deck.length) {
    stopFlashCountdown();
    const emptyMsg = flashMode === 'due'
      ? '今日到期複習閃卡已全數完成！未到期題目不會混入今日佇列。'
      : (flashMode === 'cpe56_ac'
        ? '目前還沒有已 AC 的複習題目，先在工作台完成一題再來刷！'
        : (flashMode === 'weak' ? '目前沒有紅黃燈題目，繼續保持！' : '目前沒有閃卡內容，先到題庫工作台練習！'));
    document.getElementById('app').innerHTML = `
      ${subBar}
      <div class="flash-wrap">
        ${filterRowHtml}
        <div class="empty">
          <div>${emptyMsg}</div>
          <div style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" onclick="setFlashMode('cpe56_notes')">切回全部 56 題</button>
          </div>
        </div>
      </div>
    `;
    initSubTabsHints();
    return;
  }
  if (flashIdx >= deck.length) flashIdx = 0;
  const p = deck[flashIdx];
  const c56Item = findCpe56ByUva(p.uva);
  const c56State = c56Item ? getCpe56State(c56Item) : 'todo';
  const c56Text = c56Item ? getCpe56StateText(c56Item) : '參考筆記';
  const srsBadge = c56Item ? renderSrsBadgeHtml(c56Item.code, false) : '';

  const secLeftInit = Math.max(0, Math.ceil(flashCountdownMs / 1000));
  const pctInit = flashFlipped ? 0 : Math.max(0, Math.min(100, (flashCountdownMs / (FLASH_COUNTDOWN_SEC * 1000)) * 100));
  const countdownTextInit = flashFlipped
    ? (flashAutoFlipped ? '時間到！已自動翻卡' : `已翻面（剩餘 ${secLeftInit}s）`)
    : (flashCountdownPaused ? `已暫停（${secLeftInit}s）` : `${secLeftInit}s`);

  const countdownBarHtml = `
    <div class="flash-countdown-bar" id="flashCountdownBar" role="timer" aria-live="off">
      <div class="flash-cd-top">
        <div class="flash-cd-left">
          ${UI_ICONS.clock}
          <span class="flash-cd-label">10 秒快刷倒數</span>
          <span class="flash-cd-val" id="flashCountdownVal">${countdownTextInit}</span>
        </div>
        <div class="flash-cd-actions">
          ${!flashFlipped ? `
            <button type="button" class="bot-qbtn" id="flashCountdownToggleBtn" onclick="toggleFlashCountdown()">${flashCountdownPaused ? '繼續' : '暫停'}</button>
            <button type="button" class="bot-qbtn" onclick="resetFlashCountdown()">重設 10s</button>
          ` : `
            <button type="button" class="bot-qbtn" onclick="retestFlashCard()">翻回題面重測</button>
          `}
        </div>
      </div>
      <div class="flash-cd-track" aria-hidden="true">
        <div class="flash-cd-fill ${flashFlipped ? 'is-done' : ''}" id="flashCountdownFill" style="width:${pctInit}%"></div>
      </div>
    </div>
  `;

  const cardInner = !flashFlipped ? `
    <div class="card-top">
      <span class="card-id">${p.cpe56 ? escapeHtml(p.cpe56) + ' · ' : ''}UVa ${escapeHtml(p.uva)}</span>
      <div class="card-badges">
        ${masteryDotHtml(p.uva)}
        ${statusBadgeHtml(c56State, c56Text)}
      </div>
    </div>
    ${srsBadge ? `<div class="drill-srs-strip">${srsBadge}</div>` : ''}
    <div class="flash-front-center">
      <h2 class="flash-title">${escapeHtml(p.title)}</h2>
      <div class="flash-q">
        <div class="flash-q-label">題目一句話</div>
        ${p.summary || '點擊翻面看重點與程式碼'}
      </div>
      <div class="flash-3q">
        <strong>翻面前先在腦中確認 3 件事：</strong><br>
        1. 輸入外框是哪種？（EOF / <code>t</code> 組 / <code>0 0</code>）<br>
        2. 屬於哪一類解法？（公式 / 迴圈拆位 / 查表計數 / 排序）<br>
        3. 有沒有 <code>long long</code> 或空白格式地雷？
      </div>
      <div class="flash-hint">點擊卡片翻面核對（或等待 10 秒自動翻卡）</div>
    </div>
  ` : `
    <div class="card-top" style="margin-bottom:10px;">
      <span class="card-id">${p.cpe56 ? escapeHtml(p.cpe56) + ' · ' : ''}UVa ${escapeHtml(p.uva)}</span>
      ${c56Item ? `<button class="btn btn-primary btn-sm" onclick="event.stopPropagation();openCpe56Problem('${escapeHtml(c56Item.code)}')">進入工作台手寫 ↗</button>` : ''}
    </div>
    ${srsBadge ? `<div class="drill-srs-strip" style="margin-bottom:8px;">${srsBadge}</div>` : ''}
    <div class="flash-back" onclick="event.stopPropagation()">
      ${getProblemFlashBackHtml(p)}
      <div class="mastery-bar" style="margin-top:14px;padding-top:12px;">
        <span style="font-size:12.5px;color:var(--muted);">快刷自評（同步盲寫熟練度）：</span>
        <div class="mastery-btns">
          ${renderMasteryButtonsHtml(p.uva, 'flash', ['秒寫', '卡一下', '忘了'], '')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('app').innerHTML = `
    ${subBar}
    <div class="flash-wrap">
      ${filterRowHtml}
      <div class="flash-meta">
        <span>第 ${flashIdx + 1} / ${deck.length} 張</span>
        <span><span class="hide-mobile">空白鍵翻面 · 1/2/3 打卡 · ←/→ 換張 · </span>${flashFlipped ? '點下方切換下一張' : '點擊卡片翻面或等 10s 自動翻卡'}</span>
      </div>
      ${countdownBarHtml}
      <div class="flash-card ${flashFlipped ? 'flipped' : ''}" onclick="if(!flashFlipped){flipFlashCard(false);}">
        ${cardInner}
      </div>
      <div class="flash-btns">
        <button class="btn btn-ghost" onclick="stepFlash(-1)">← 上一張</button>
        <button class="btn btn-primary" onclick="stepFlash(1)">下一張 →</button>
      </div>
    </div>
  `;
  initSubTabsHints();

  if (flashFlipped) {
    stopFlashCountdown();
    updateFlashCountdownDom();
  } else {
    const cardKey = `${flashMode}|${p.slug}|${flashIdx}`;
    if (flashTimerCardKey !== cardKey) {
      flashTimerCardKey = cardKey;
      startFlashCountdown(true);
    } else if (!flashCountdownPaused && !flashCountdownRunning) {
      startFlashCountdown(false);
    } else {
      updateFlashCountdownDom();
    }
  }
}

function stepFlash(delta) {
  const deck = getFlashDeck();
  if (!deck.length) return;
  stopFlashCountdown();
  flashIdx = (flashIdx + delta + deck.length) % deck.length;
  flashFlipped = false;
  flashAutoFlipped = false;
  flashTimerCardKey = '';
  flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
  flashCountdownPaused = false;
  renderDrill();
}

function shuffleFlash() {
  const deck = getFlashDeck();
  if (!deck.length) return;
  stopFlashCountdown();
  flashIdx = Math.floor(Math.random() * deck.length);
  flashFlipped = false;
  flashAutoFlipped = false;
  flashTimerCardKey = '';
  flashCountdownMs = FLASH_COUNTDOWN_SEC * 1000;
  flashCountdownPaused = false;
  renderDrill();
}

// ===== 分頁 3：積木 =====
function buildSyntaxResultsHtml() {
  const sq = syntaxQuery.trim().toLowerCase();
  const sections = (DATA.syntax_groups || []).map(g => {
    const items = g.items.filter(it => !sq || (it.title_raw + ' ' + it.bullets.join(' ') + ' ' + (it.cppref_path || '')).toLowerCase().includes(sq));
    if (!items.length) return '';
    return `
      <div class="sec-heading">${g.group}</div>
      <div class="card-list grid-2">
        ${items.map(it => `
          <div class="card static syn-card">
            <div class="card-title syn-title">${it.title}</div>
            <ul class="syn-list">
              ${it.bullets.map(b => {
                const head = b.slice(0, 40);
                const kind = head.indexOf('生活譬喻') >= 0 ? 'syn-analogy' : (head.indexOf('什麼時候用') >= 0 ? 'syn-when' : '');
                return `<li class="syn-b ${kind}">${b}</li>`;
              }).join('')}
            </ul>
            ${(it.cppref_path || it.cppref_url) ? `
              <div class="syn-cppref-row">
                <span class="syn-cppref-path" title="考場離線 cppreference 查表路徑">離線查表：<code>${escapeHtml(it.cppref_path || '')}</code></span>
                ${it.cppref_url ? `<a class="syn-cppref-link" href="${escapeHtml(it.cppref_url)}" target="_blank" rel="noopener noreferrer">cppreference ↗</a>` : ''}
              </div>
            ` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }).join('');
  return sections || '<div class="empty">找不到符合的語法</div>';
}

function renderConcepts() {
  const subs = [
    ['syntax', '白話語法字典'],
    ['drawers', '四大抽屜與概念卡'],
  ];

  let body = '';
  if (conceptSub === 'syntax') {
    body = `
      <div class="search-wrap">
        <span class="search-ico">${SEARCH_SVG}</span>
        <input class="search-box" id="syntaxSearchInput" type="search" placeholder="查語法（如 getline、map、queue）" value="${escapeHtml(syntaxQuery)}" oninput="onSyntaxSearch(this.value)">
        <kbd class="search-kbd hide-mobile" aria-hidden="true">/</kbd>
      </div>
      <div id="syntaxListSlot">${buildSyntaxResultsHtml()}</div>
    `;
  } else {
    const drawers = `
      <div class="sec-heading">考場四大抽屜（看到題型直接對應工具）</div>
      <div class="drawer-grid">
        <div class="drawer-box">
          <div class="drawer-head">抽屜 A｜直接算公式</div>
          <div class="drawer-desc">相差、位移、換可樂、和差、幾何：先在紙上推 1 行算式，注意 <code>long long</code> 與整數除法。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 B｜迴圈算 / 拆位數</div>
          <div class="drawer-desc">奇數和、平方數、3n+1、進位、二進位、GCD：用 <code>for/while</code> 搭配 <code>%</code> 與 <code>/</code> 逐步拆解。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 C｜查表 / 計數本</div>
          <div class="drawer-desc">星期幾、鍵盤解碼、字母或國家統計：建陣列查表、<code>cnt[26]</code> 或 <code>map</code> 計數。</div>
        </div>
        <div class="drawer-box">
          <div class="drawer-head">抽屜 D｜裝進 vector 排序</div>
          <div class="drawer-desc">中位數、特殊排隊規則、相鄰差值：放進 <code>vector</code> 再用 <code>sort</code> 排列。</div>
        </div>
      </div>
      <div class="sec-heading">跨題 C++ 概念卡（${DATA.concepts.length} 張）</div>
    `;
    const cards = DATA.concepts.map(c => `
      <div class="card" onclick="openConcept('${c.slug}')">
        <div class="card-top">
          <span class="card-id">概念卡</span>
          <span class="tag">${c.related_problems.length} 題關聯</span>
        </div>
        <div class="card-title">${escapeHtml(c.title)}</div>
        <div class="tag-row">${c.tags.slice(0, 4).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
      </div>
    `).join('');
    body = `${drawers}<div class="card-list grid-2">${cards || '<div class="empty">尚無概念卡</div>'}</div>`;
  }

  document.getElementById('app').innerHTML = `
    <h1 class="tab-page-title">概念積木</h1>
    ${renderSubTabsHtml('概念積木分類', subs.map(([k, lbl]) => `<button type="button" class="sub-tab ${conceptSub === k ? 'active' : ''}" onclick="conceptSub='${k}';renderConcepts()">${lbl}</button>`).join(''))}
    ${body}
  `;
  initSubTabsHints();
}

function onSyntaxSearch(val) {
  syntaxQuery = val;
  const slot = document.getElementById('syntaxListSlot');
  if (slot) slot.innerHTML = buildSyntaxResultsHtml();
}

function openConcept(slug) {
  const c = DATA.concepts.find(x => x.slug === slug);
  if (!c) return;
  leaveWorkspace();
  stopDrillTimerOnly();
  setNavActive('concepts');
  const targetConceptHash = '#concept/' + encodeURIComponent(slug);
  if (location.hash !== targetConceptHash && location.hash !== '#concept/' + slug) {
    history.pushState(null, '', '#concept/' + slug);
  }
  document.getElementById('app').innerHTML = `
    <button class="back-btn" onclick="switchTab('concepts')">← 回概念積木</button>
    <article class="article">
      <div class="article-header">
        <span class="card-id">概念卡</span>
        <h1>${escapeHtml(c.title)}</h1>
        <div class="tag-row">${c.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
      </div>
      ${c.html}
    </article>
  `;
  if (window.AhbiPet) window.AhbiPet.setRoute('home');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ===== 分頁 4：速查（考場日程 / 雲端 Judge 與工具 / 起手式 / 更新日誌） =====
function renderCheat() {
  const subs = [
    ['exam', '考場與 2027 日程'],
    ['tools', '工具與雲端 Judge'],
    ['cheat', '極簡起手式'],
    ['log', '更新日誌'],
  ];

  const meta = DATA.meta || {};
  let body = '';
  if (cheatSub === 'exam') {
    body = `
      ${renderExamScheduleCards()}
      <article class="article">
        <div class="article-header">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="card-id">2027 新制考場指南</span>
            <button type="button" class="btn btn-ghost btn-sm print-hide" onclick="window.print()">${UI_ICONS.printer} 列印／存成 PDF</button>
          </div>
          <h1>CPE 考場須知、瘋狂程設介面與實戰技巧</h1>
        </div>
        ${DATA.exam_html}
      </article>
    `;
  } else if (cheatSub === 'tools') {
    body = `
      <article class="article">
        <div class="article-header">
          <span class="card-id">免安裝雲端 Online Judge × 官方題單 × CodingPass</span>
          <h1>CPE 56 練習環境與雲端 Judge 指南</h1>
        </div>
        <h2>一、免安裝雲端 Online Judge 運作方式</h2>
        <ul>
          <li><strong>雲端 Online Judge（桌機／手機皆可用）</strong>：免安裝任何編譯器，直接於工作台送出 C++ 程式碼即可由雲端 <strong>Judge0 CE</strong>（忙碌時自動降級 <strong>Godbolt</strong>）編譯並逐組比對公開 Sample 與隱藏邊界測資，同時自動提醒考場禁字 <code>open</code>。</li>
          <li><strong>官方雙軌搭配</strong>：平時可使用官方 <code>CodingPass-CPE56.7z</code> 小黑碼場或本站工作台刷題，考前可回瘋狂程設（CodingFrenzy）熟悉實際考場介面。</li>
          <li><strong>選配開發模式</strong>：若自行從 GitHub clone 專案並於本機啟動開發伺服器，工作台會自動連線本機 <code>g++</code> 進行零延遲判題。</li>
        </ul>
        <div class="hero-actions" style="margin:14px 0 18px;">
          <a class="btn btn-primary" href="${escapeHtml(meta.codingpass_url || 'https://www.codingpass.com/ebooks/CodingPass-CPE56.7z')}" target="_blank" rel="noopener">${UI_ICONS.download} 下載 CodingPass-CPE56.7z</a>
          <a class="btn btn-ghost" href="${escapeHtml(meta.source_url || 'https://cpe.mcu.edu.tw/cpelist.php')}" target="_blank" rel="noopener">銘傳 CPE56 官方題單 ↗</a>
          <a class="btn btn-ghost" href="${escapeHtml(meta.compiler_pack_url || 'https://cpe.mcu.edu.tw/doc/setup/cpe_setup220419.exe')}" target="_blank" rel="noopener">CPE 編譯器軟體包 ↗</a>
        </div>
        <h2>二、四步主動學習閉環</h2>
        <ol>
          <li><strong>直接試寫＋Judge 判題</strong>：先不看提示動手敲 C++，卡住再依序解鎖階段 1（精簡註解骨架）→ 階段 2（參考解答）。</li>
          <li><strong>錯了問 Ahbi 教練</strong>：WA / PE / CE 時點 <code>問 Ahbi 錯在哪</code>，只點出盲點與反例不劇透。</li>
          <li><strong>SRS 記憶曲線自動複習</strong>：AC 後依 1→3→7→14→30 天自動排程「今日到期複習題」。</li>
          <li><strong>雲端同步／匯出備份</strong>：登入 Google 帳號可跨裝置同步進度，或於「盲寫」分頁匯出 JSON 備份。</li>
        </ol>
      </article>
    `;
  } else if (cheatSub === 'cheat') {
    body = `
      <article class="article">
        <div class="article-header">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="card-id">速查表</span>
            <button type="button" class="btn btn-ghost btn-sm print-hide" onclick="window.print()">${UI_ICONS.printer} 列印考前小抄 / PDF</button>
          </div>
          <h1>CPE C++ 極簡起手式與常用積木</h1>
        </div>
        ${DATA.cheat_html}
      </article>
    `;
  } else {
    const tl = (DATA.log_timeline || []).map(item => `
      <div class="tl-item">
        <span class="tl-time">${escapeHtml(item.time)}</span>
        <div class="tl-title">${item.title}</div>
        <ul class="tl-list">${item.items.map(li => `<li>${li}</li>`).join('')}</ul>
      </div>
    `).join('');
    body = `
      <div class="sec-heading">網站演進與更新日誌（CPE 49 → CPE 56，共 ${(DATA.log_timeline || []).length} 筆，最新在最上方）</div>
      <div class="timeline">${tl || '<div class="empty">暫無日誌</div>'}</div>
    `;
  }

  const examToolsQuickHtml = `
    <details class="exam-tools-quick">
      <summary>
        <span class="exam-tools-quick-head">
          <span>${UI_ICONS.terminal} 考場工具速看</span>
          <span class="exam-tools-quick-sub">cppreference 3 步 ＆ 考場真實環境</span>
        </span>
        <span class="exam-tools-chevron" aria-hidden="true">▾</span>
      </summary>
      <div class="exam-tools-grid">
        <div class="exam-tools-box">
          <div class="exam-tools-box-title">cppreference 3 步</div>
          <div>① 跳過頂部 Template → ② 看 <code>Defined in header</code> → ③ <code>Ctrl+F</code> 搜 <code>Example</code> 直接抄。</div>
        </div>
        <div class="exam-tools-box">
          <div class="exam-tools-box-title">考場真實環境</div>
          <div>考場有內網英文字典、Linux 終端機可用 <code>diff</code> 比對輸出空白／換行、編輯器無 AI 自動補全、會發空白草稿紙。</div>
        </div>
      </div>
    </details>
  `;

  document.getElementById('app').innerHTML = `
    <h1 class="tab-page-title">CPE 速查</h1>
    ${examToolsQuickHtml}
    ${renderSubTabsHtml('CPE 速查分類', subs.map(([k, lbl]) => `<button type="button" class="sub-tab ${cheatSub === k ? 'active' : ''}" onclick="cheatSub='${k}';renderCheat()">${lbl}</button>`).join(''))}
    ${body}
  `;
  initSubTabsHints();
}

// ===== 分頁 5：進度（2027 考期 + 14 主題熱力地圖 + 歷屆統計） =====
function renderSampleFriendsLeaderboard(c56, cloudEnabled) {
  const probs = (c56 && c56.problems) || [];
  const total = probs.length || DATA.total_count || 56;
  const sampleFriends = [
    { rank: '#1', isTop: true, avatar: 'A', name: '匿名戰友 A', acCount: 42, greenCount: 28, step: 1, offset: 0 },
    { rank: '#2', isTop: true, avatar: 'B', name: '匿名戰友 B', acCount: 29, greenCount: 16, step: 3, offset: 2 },
    { rank: '#3', isTop: true, avatar: 'C', name: '匿名戰友 C', acCount: 15, greenCount: 7, step: 5, offset: 4 },
  ];

  const rowsHtml = sampleFriends.map(friend => {
    const acCount = Math.min(friend.acCount, total);
    const greenCount = Math.min(friend.greenCount, acCount);
    const pct = total ? Math.round((acCount / total) * 100) : 0;
    const acIndices = new Set();
    if (total > 0) {
      let cursor = friend.offset % total;
      while (acIndices.size < acCount) {
        if (!acIndices.has(cursor)) {
          acIndices.add(cursor);
          cursor = (cursor + friend.step) % total;
        } else {
          cursor = (cursor + 1) % total;
        }
      }
    }

    const cellsHtml = probs.length
      ? probs.map((p, idx) => {
          const done = acIndices.has(idx);
          return `<span class="lb-cell ${done ? 'is-ac' : ''}" title="${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)} ${escapeHtml(p.title)}"></span>`;
        }).join('')
      : Array.from({ length: total }, (_, idx) => `<span class="lb-cell ${acIndices.has(idx) ? 'is-ac' : ''}"></span>`).join('');

    return `
      <div class="lb-row is-demo" onclick="this.classList.toggle('expanded')">
        <div class="lb-main">
          <div class="lb-rank ${friend.isTop ? 'lb-rank-top' : ''}">${escapeHtml(friend.rank)}</div>
          <span class="lb-avatar lb-avatar-fallback">${escapeHtml(friend.avatar)}</span>
          <div class="lb-info">
            <div class="lb-name-row">
              <span class="lb-name-wrap">
                <span class="lb-name">${escapeHtml(friend.name)}</span>
                <span class="lb-chevron" aria-hidden="true">▾</span>
              </span>
              <span class="lb-stats"><strong>${acCount}/${total}</strong> AC · <span class="m-dot green" aria-hidden="true"></span> ${greenCount} · 範例進度</span>
            </div>
            <div class="plan-track"><div class="plan-fill all" style="width:${pct}%"></div></div>
          </div>
        </div>
        <div class="lb-cells">${cellsHtml}</div>
      </div>
    `;
  }).join('');

  const loginCtaHtml = cloudEnabled
    ? `
      <section class="plan-hero lb-login-cta" aria-label="登入加入真實排行榜">
        <div class="plan-hero-title">登入加入真實排行榜</div>
        <div class="plan-hero-sub">登入 Google 帳號後，即可將本機刷題進度自動同步到雲端（換裝置不遺失），並切換顯示真實朋友排行榜。</div>
        <button type="button" class="btn btn-primary" onclick="cloudSignIn()">用 Google 登入加入排行榜</button>
        <div class="lb-privacy-hint">登入僅用於雲端進度同步與排行榜，個人筆記與草稿維持僅自己可見，可隨時一鍵刪除資料，詳見 <a href="privacy.html" target="_blank" rel="noopener">隱私權與資料刪除說明</a>。</div>
      </section>
    `
    : `
      <section class="plan-hero lb-login-cta" aria-label="朋友排行榜與雲端同步">
        <div class="plan-hero-title">朋友排行榜與雲端同步</div>
        <div class="plan-hero-sub" style="margin-bottom:0;">雲端功能尚未設定（站長需完成 Firebase 設定並填入設定檔，才會啟用 Google 登入與朋友排行榜）。</div>
      </section>
    `;

  return `
    <section class="lb-demo-section" aria-label="匿名範例排行榜">
      <div class="lb-meta-bar lb-demo-meta">
        <span class="lb-demo-meta-text"><span class="badge lb-demo-badge">範例預覽</span> 匿名範例進度（非真實資料）· 點擊任一列可預覽 56 題完成格</span>
      </div>
      ${rowsHtml}
    </section>
    <section class="lb-howto-card" aria-label="如何加朋友說明">
      <div class="lb-howto-title">如何加朋友一起刷題？</div>
      <ol class="lb-howto-list">
        <li class="lb-howto-item">
          <span class="lb-howto-num" aria-hidden="true">1</span>
          <div>
            <strong>分享邀請代碼或頁面連結</strong>把本頁連結分享給同學與朋友，邀請大家一起加入 CPE 56 練功排行榜。
            <div style="margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" onclick="shareCpeSite('leaderboard')">一鍵分享給戰友 ↗</button></div>
          </div>
        </li>
        <li class="lb-howto-item">
          <span class="lb-howto-num" aria-hidden="true">2</span>
          <div><strong>搜尋帳號與對照進度</strong>雙方登入後，就能在排行榜中依顯示名稱搜尋帳號、查看彼此的 AC 題數與 56 題完成格，互相督促。</div>
        </li>
        <li class="lb-howto-item">
          <span class="lb-howto-num" aria-hidden="true">3</span>
          <div><strong>個人筆記與草稿僅自己可見</strong>排行榜只公開 AC 題數、秒寫熟練數與完成格；個人筆記與程式碼草稿永遠只有自己可見，也不會出現在範例資料中。</div>
        </li>
      </ol>
    </section>
    ${loginCtaHtml}
  `;
}

function computeAttemptAnalytics(attempts) {
  const list = Array.isArray(attempts) ? attempts : [];
  const total = list.length;
  const acList = list.filter(a => a.result === 'AC');
  const acCount = acList.length;
  const acRate = total > 0 ? Math.round((acCount / total) * 100) : null;

  let avgAcDurationSec = null;
  if (acCount > 0) {
    const validDur = acList.filter(a => Number.isFinite(a.durationSec) && a.durationSec >= 0);
    if (validDur.length > 0) {
      const sum = validDur.reduce((acc, a) => acc + a.durationSec, 0);
      avgAcDurationSec = Math.round(sum / validDur.length);
    }
  }

  const stage2Count = list.filter(a => Number(a.maxHintStage) >= 2).length;
  const stage2Rate = total > 0 ? Math.round((stage2Count / total) * 100) : null;

  const reasonMap = new Map();
  const reasonProbMap = new Map();
  let taggedErrorTotal = 0;
  let untaggedFailCount = 0;
  const probMetaMap = new Map();
  ((DATA.cpe56 && DATA.cpe56.problems) || []).forEach(p => {
    probMetaMap.set(String(p.code), p);
  });

  list.forEach(a => {
    if (a.result !== 'AC') {
      if (a.errorReason && ATTEMPT_ERROR_REASON_SET.has(a.errorReason)) {
        taggedErrorTotal++;
        reasonMap.set(a.errorReason, (reasonMap.get(a.errorReason) || 0) + 1);
        if (!reasonProbMap.has(a.errorReason)) reasonProbMap.set(a.errorReason, new Map());
        const pMap = reasonProbMap.get(a.errorReason);
        const code = String(a.problemId || '');
        if (code) {
          const prev = pMap.get(code) || { code, count: 0, lastAt: '' };
          prev.count++;
          if (String(a.timestamp || '') > prev.lastAt) prev.lastAt = String(a.timestamp || '');
          pMap.set(code, prev);
        }
      } else {
        untaggedFailCount++;
      }
    }
  });
  const reasonOrder = new Map(ATTEMPT_ERROR_REASONS.map((r, i) => [r, i]));
  const reasonCounts = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      pct: taggedErrorTotal > 0 ? Math.round((count / taggedErrorTotal) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || (reasonOrder.get(a.reason) ?? 99) - (reasonOrder.get(b.reason) ?? 99));

  const reasonProblems = {};
  reasonProbMap.forEach((pMap, reason) => {
    reasonProblems[reason] = Array.from(pMap.values())
      .map(item => {
        const meta = probMetaMap.get(item.code) || {};
        return {
          code: item.code,
          uva: meta.uva || '',
          title: meta.title || item.code,
          count: item.count,
          lastAt: item.lastAt,
        };
      })
      .sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt));
  });

  const probCatMap = new Map();
  ((DATA.cpe56 && DATA.cpe56.problems) || []).forEach(p => {
    probCatMap.set(String(p.code), {
      catId: String(p.category_id || ''),
      catName: String(p.category || '未分類'),
    });
  });

  const topicMap = new Map();
  const probFailMap = new Map();
  const probDurMap = new Map();
  list.forEach(a => {
    const code = String(a.problemId || '');
    const meta = probCatMap.get(code) || { catId: '99', catName: '其他題目' };
    const key = meta.catId + '|' + meta.catName;
    if (!topicMap.has(key)) {
      topicMap.set(key, { catId: meta.catId, catName: meta.catName, total: 0, wa: 0, ac: 0, durSum: 0, durCnt: 0, failCodes: new Map() });
    }
    const row = topicMap.get(key);
    row.total++;
    const durSec = Number(a.durationSec);
    const hasDur = Number.isFinite(durSec) && durSec > 0 && durSec <= 24 * 3600;
    if (a.result === 'WA') row.wa++;
    if (a.result === 'AC') {
      row.ac++;
      if (hasDur) {
        row.durSum += durSec;
        row.durCnt++;
      }
    } else if (code) {
      row.failCodes.set(code, (row.failCodes.get(code) || 0) + 1);
    }

    if (code) {
      if (hasDur) {
        if (!probDurMap.has(code)) {
          probDurMap.set(code, { code, sum: 0, cnt: 0, maxSec: 0, acSum: 0, acCnt: 0 });
        }
        const pd = probDurMap.get(code);
        pd.sum += durSec;
        pd.cnt++;
        if (durSec > pd.maxSec) pd.maxSec = durSec;
        if (a.result === 'AC') {
          pd.acSum += durSec;
          pd.acCnt++;
        }
      }
      if (!probFailMap.has(code)) {
        probFailMap.set(code, { code, total: 0, fail: 0, lastAt: '', lastResult: '', reasons: new Map() });
      }
      const pf = probFailMap.get(code);
      pf.total++;
      if (a.result !== 'AC') {
        pf.fail++;
        if (a.errorReason && ATTEMPT_ERROR_REASON_SET.has(a.errorReason)) {
          pf.reasons.set(a.errorReason, (pf.reasons.get(a.errorReason) || 0) + 1);
        }
      }
      if (String(a.timestamp || '') >= pf.lastAt) {
        pf.lastAt = String(a.timestamp || '');
        pf.lastResult = a.result || '';
      }
    }
  });

  const SLOW_THRESHOLD_SEC = 25 * 60;
  const topicStats = Array.from(topicMap.values())
    .map(row => {
      let weakCode = '';
      if (row.failCodes.size > 0) {
        weakCode = Array.from(row.failCodes.entries()).sort((a, b) => b[1] - a[1])[0][0];
      } else {
        const catProbs = ((DATA.cpe56 && DATA.cpe56.problems) || []).filter(p => String(p.category_id || '') === row.catId);
        const todo = catProbs.find(p => !isCpe56Ac(p)) || catProbs[0];
        if (todo) weakCode = String(todo.code);
      }
      const avgDurSec = row.durCnt > 0 ? Math.round(row.durSum / row.durCnt) : null;
      return {
        catId: row.catId,
        catName: row.catName,
        total: row.total,
        wa: row.wa,
        ac: row.ac,
        avgDurSec,
        isSlow: avgDurSec !== null && avgDurSec >= SLOW_THRESHOLD_SEC,
        weakCode,
      };
    })
    .sort((a, b) => b.wa - a.wa || (b.avgDurSec || 0) - (a.avgDurSec || 0) || b.total - a.total || a.catId.localeCompare(b.catId));

  const slowProblems = Array.from(probDurMap.values())
    .map(pd => {
      const avgSec = pd.acCnt > 0 ? Math.round(pd.acSum / pd.acCnt) : Math.round(pd.sum / pd.cnt);
      const meta = probMetaMap.get(pd.code) || {};
      return {
        code: pd.code,
        uva: meta.uva || '',
        title: meta.title || pd.code,
        category: meta.category || '',
        avgSec,
        maxSec: pd.maxSec,
        cnt: pd.cnt,
        over25m: avgSec >= SLOW_THRESHOLD_SEC || pd.maxSec >= SLOW_THRESHOLD_SEC,
      };
    })
    .filter(item => item.avgSec >= 15 * 60 || item.maxSec >= SLOW_THRESHOLD_SEC)
    .sort((a, b) => Number(b.over25m) - Number(a.over25m) || b.avgSec - a.avgSec || b.maxSec - a.maxSec)
    .slice(0, 5);

  const weakProblems = Array.from(probFailMap.values())
    .filter(pf => pf.fail > 0)
    .map(pf => {
      const meta = probMetaMap.get(pf.code) || {};
      const topReason = pf.reasons.size > 0
        ? Array.from(pf.reasons.entries()).sort((a, b) => b[1] - a[1])[0][0]
        : '';
      return {
        code: pf.code,
        uva: meta.uva || '',
        title: meta.title || pf.code,
        total: pf.total,
        fail: pf.fail,
        isAc: meta.code ? isCpe56Ac(meta) : false,
        lastResult: pf.lastResult,
        lastAt: pf.lastAt,
        topReason,
      };
    })
    .sort((a, b) => b.fail - a.fail || b.lastAt.localeCompare(a.lastAt))
    .slice(0, 6);

  return {
    total,
    acCount,
    acRate,
    avgAcDurationSec,
    stage2Count,
    stage2Rate,
    taggedErrorTotal,
    untaggedFailCount,
    reasonCounts,
    reasonProblems,
    topicStats,
    weakProblems,
    slowProblems,
  };
}

let analyticsSelectedReason = '';

function toggleAnalyticsReason(reason) {
  analyticsSelectedReason = (analyticsSelectedReason === reason) ? '' : String(reason || '');
  renderRoadmap();
}

function openWeakTopicProblem(catId) {
  const attempts = loadAttempts();
  const stats = computeAttemptAnalytics(attempts);
  const found = stats.topicStats.find(t => String(t.catId) === String(catId));
  if (found && found.weakCode) {
    openCpe56Problem(found.weakCode);
    return;
  }
  const first = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(p => String(p.category_id || '') === String(catId));
  if (first) openCpe56Problem(first.code);
}

function renderErrorAnalyticsSection() {
  const attempts = loadAttempts();
  if (!attempts.length) {
    return `
      <section class="analytics-card" id="errorAnalyticsSection" aria-label="錯誤分析">
        <div class="analytics-head">
          <div class="analytics-title-wrap">
            <div class="plan-hero-title" style="margin:0;">錯誤分析與作答統計</div>
            <span class="analytics-privacy-pill">${UI_ICONS.lock} 僅自己可見</span>
          </div>
        </div>
        <div class="analytics-empty">
          <div class="analytics-empty-main">歷程從現在開始記錄，判幾題後這裡就會有分析。</div>
          <div class="analytics-empty-sub">到題庫工作台按下「編譯並 Judge」即可自動累計；既有 AC 紀錄沒有歷程，系統不會補造舊資料。</div>
        </div>
      </section>
    `;
  }

  const stats = computeAttemptAnalytics(attempts);
  const maxReason = stats.reasonCounts.length ? stats.reasonCounts[0].count : 1;
  const maxTopic = stats.topicStats.length ? Math.max(...stats.topicStats.map(t => t.total)) : 1;

  const reasonListHtml = stats.reasonCounts.length
    ? stats.reasonCounts.map(item => {
        const w = Math.max(8, Math.round((item.count / maxReason) * 100));
        const isOpen = analyticsSelectedReason === item.reason;
        const probs = stats.reasonProblems[item.reason] || [];
        const probsHtml = isOpen && probs.length ? `
          <div class="analytics-reason-probs">
            ${probs.map(pr => `
              <button type="button" class="analytics-reason-prob-pill" onclick="openCpe56Problem('${escapeHtml(pr.code)}')" title="開啟 ${escapeHtml(pr.code)} 工作台">
                <strong>${escapeHtml(pr.code)}</strong>
                <span>${escapeHtml(pr.title)}</span>
                <span class="analytics-reason-cnt">×${pr.count}</span>
              </button>
            `).join('')}
          </div>
        ` : '';
        return `
          <div class="analytics-bar-row ${isOpen ? 'is-open' : ''}">
            <button type="button" class="analytics-bar-btn" onclick="toggleAnalyticsReason('${escapeHtml(item.reason)}')" aria-expanded="${isOpen ? 'true' : 'false'}">
              <div class="analytics-bar-head">
                <span class="analytics-bar-label">${escapeHtml(item.reason)} <span class="analytics-bar-caret">${isOpen ? '▾' : '▸'}</span></span>
                <span class="analytics-bar-val">${item.count} 次 · ${item.pct}%</span>
              </div>
              <div class="analytics-bar-track"><div class="analytics-bar-fill reason" style="width:${w}%"></div></div>
            </button>
            ${probsHtml}
          </div>
        `;
      }).join('')
    : '<div class="analytics-panel-empty">尚無已標記的錯誤原因（判題非 AC 時可在結果區下方一鍵標記）。</div>';

  const topicListHtml = stats.topicStats.length
    ? stats.topicStats.map(t => {
        const w = Math.max(8, Math.round((t.total / maxTopic) * 100));
        const durTag = t.avgDurSec !== null ? ` · 均 ${escapeHtml(formatDurationCompact(t.avgDurSec))}` : '';
        const slowTag = t.isSlow ? ' <span class="badge badge-slow" title="該主題平均 AC 耗時達 25 分鐘以上">偏慢</span>' : '';
        return `
          <div class="analytics-bar-row">
            <div class="analytics-bar-head">
              <span class="analytics-bar-label">${t.catId !== '99' ? `${escapeHtml(t.catId)} ` : ''}${escapeHtml(t.catName)}${slowTag}</span>
              <span class="analytics-bar-val">
                判題 ${t.total} 次 · WA ${t.wa} 次${durTag}
                ${t.weakCode ? `<button type="button" class="analytics-inline-link" onclick="openWeakTopicProblem('${escapeHtml(t.catId)}')">重練弱題 →</button>` : ''}
              </span>
            </div>
            <div class="analytics-bar-track"><div class="analytics-bar-fill topic" style="width:${w}%"></div></div>
          </div>
        `;
      }).join('')
    : '<div class="analytics-panel-empty">尚無主題判題紀錄。</div>';

  const topTips = stats.reasonCounts.slice(0, 2);
  const tipsHtml = topTips.length ? `
    <div class="analytics-tips-box">
      <div class="analytics-tips-title">${UI_ICONS.lightbulb} 考前避雷對策（依你的前 ${topTips.length} 大錯因）</div>
      <div class="analytics-tips-grid">
        ${topTips.map(item => `
          <div class="analytics-tip-item">
            <div class="analytics-tip-head">
              <strong>${escapeHtml(item.reason)}</strong>
              <span class="tag">${item.count} 次 · ${item.pct}%</span>
            </div>
            <div class="analytics-tip-body">${escapeHtml(ERROR_REASON_TIPS[item.reason] || ERROR_REASON_TIPS['其他'])}</div>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const untaggedHintHtml = stats.untaggedFailCount > 0
    ? `<div class="analytics-sparse-note">目前有 ${stats.untaggedFailCount} 次非 AC 紀錄尚未標記錯因；之後判題非 AC 時可在結果區一鍵點選原因，避雷統計會更精準。</div>`
    : '';

  const weakListHtml = stats.weakProblems.length ? `
    <div class="analytics-weak-box">
      <div class="analytics-panel-title">最常卡關的題目（Top ${stats.weakProblems.length}）</div>
      <div class="analytics-weak-list">
        ${stats.weakProblems.map(wp => `
          <div class="analytics-weak-row">
            <div class="analytics-weak-info">
              <div class="analytics-weak-head">
                <strong>${escapeHtml(wp.code)}</strong>
                ${wp.uva ? `<span class="tag">UVa ${escapeHtml(wp.uva)}</span>` : ''}
                <span class="badge ${wp.isAc ? 'badge-ac' : 'badge-wip'}">${wp.isAc ? '已補 AC' : '待克服'}</span>
                ${wp.topReason ? `<span class="tag">${escapeHtml(wp.topReason)}</span>` : ''}
              </div>
              <div class="analytics-weak-title">${escapeHtml(wp.title)}</div>
              <div class="analytics-weak-meta">非 AC ${wp.fail} 次 / 共判題 ${wp.total} 次</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="openCpe56Problem('${escapeHtml(wp.code)}')">進工作台重練 →</button>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const slowListHtml = (stats.slowProblems && stats.slowProblems.length) ? `
    <div class="analytics-weak-box">
      <div class="analytics-panel-title">${UI_ICONS.clock} 耗時較長題目（考場配速加強 · ≥15 分鐘）</div>
      <div class="analytics-weak-list">
        ${stats.slowProblems.map(sp => `
          <div class="analytics-weak-row">
            <div class="analytics-weak-info">
              <div class="analytics-weak-head">
                <strong>${escapeHtml(sp.code)}</strong>
                ${sp.uva ? `<span class="tag">UVa ${escapeHtml(sp.uva)}</span>` : ''}
                ${sp.over25m ? '<span class="badge badge-slow">超過 25 分鐘</span>' : '<span class="badge badge-wip">偏慢</span>'}
                ${sp.category ? `<span class="tag">${escapeHtml(sp.category)}</span>` : ''}
              </div>
              <div class="analytics-weak-title">${escapeHtml(sp.title)}</div>
              <div class="analytics-weak-meta">平均用時 ${escapeHtml(formatDurationHuman(sp.avgSec))} · 最長 ${escapeHtml(formatDurationHuman(sp.maxSec))}（共 ${sp.cnt} 次計時）</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" onclick="openCpe56Problem('${escapeHtml(sp.code)}')">刷快速度 →</button>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const sparseHintHtml = stats.total < 3
    ? `<div class="analytics-sparse-note">目前累計 ${stats.total} 筆判題紀錄，多練幾題後錯誤趨勢與用時分析會更完整。</div>`
    : '';

  return `
    <section class="analytics-card" id="errorAnalyticsSection" aria-label="錯誤分析">
      <div class="analytics-head">
        <div class="analytics-title-wrap">
          <div class="plan-hero-title" style="margin:0;">錯因弱點分析與作答統計</div>
          <span class="analytics-privacy-pill">${UI_ICONS.lock} 僅自己可見</span>
        </div>
        <div class="analytics-sub">自本功能上線後開始記錄；既有 AC 紀錄不會補造舊歷程。點擊錯因可展開對應題目。</div>
      </div>
      ${sparseHintHtml}
      ${untaggedHintHtml}
      <div class="analytics-kpi-grid">
        <div class="analytics-kpi">
          <div class="analytics-kpi-label">總判題次數</div>
          <div class="analytics-kpi-val">${stats.total} 次</div>
          <div class="analytics-kpi-sub">非 AC ${stats.total - stats.acCount} 次</div>
        </div>
        <div class="analytics-kpi">
          <div class="analytics-kpi-label">AC 率</div>
          <div class="analytics-kpi-val">${stats.acRate}%</div>
          <div class="analytics-kpi-sub">${stats.acCount} / ${stats.total} 次</div>
        </div>
        <div class="analytics-kpi">
          <div class="analytics-kpi-label">平均 AC 用時</div>
          <div class="analytics-kpi-val">${stats.avgAcDurationSec !== null ? escapeHtml(formatDurationHuman(stats.avgAcDurationSec)) : '尚無 AC'}</div>
          <div class="analytics-kpi-sub">${stats.acCount > 0 ? `依 ${stats.acCount} 次 AC 計算` : '完成第一次 AC 後顯示'}</div>
        </div>
        <div class="analytics-kpi">
          <div class="analytics-kpi-label">提示使用率</div>
          <div class="analytics-kpi-val">${stats.stage2Rate}%</div>
          <div class="analytics-kpi-sub">開過階段 2 解答 ${stats.stage2Count}/${stats.total} 次</div>
        </div>
      </div>
      ${tipsHtml}
      <div class="analytics-split">
        <div class="analytics-panel">
          <div class="analytics-panel-title">最常出現的錯誤原因</div>
          ${reasonListHtml}
        </div>
        <div class="analytics-panel">
          <div class="analytics-panel-title">各主題判題與 WA 次數</div>
          ${topicListHtml}
        </div>
      </div>
      ${weakListHtml}
      ${slowListHtml}
      <div class="analytics-foot-note">作答歷程與錯誤原因僅存於個人空間，不會出現在朋友排行榜或任何公開欄位。</div>
    </section>
  `;
}

function renderAnalyticsTeaserBar() {
  const attempts = loadAttempts();
  if (!attempts.length) {
    return `
      <div class="analytics-teaser-bar">
        <div class="analytics-teaser-text">
          <strong>${UI_ICONS.chart} 錯因弱點分析</strong>
          <span>到題庫工作台判幾題後，這裡會自動統計你的常見錯因與考前避雷對策。</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" onclick="roadSub='analytics';renderRoadmap()">查看分析頁 →</button>
      </div>
    `;
  }
  const stats = computeAttemptAnalytics(attempts);
  const topReason = stats.reasonCounts[0];
  return `
    <div class="analytics-teaser-bar">
      <div class="analytics-teaser-text">
        <strong>${UI_ICONS.chart} 錯因弱點分析</strong>
        <span>累計判題 ${stats.total} 次 · AC 率 ${stats.acRate}%${topReason ? ` · 最常錯因：<strong>${escapeHtml(topReason.reason)}</strong>（${topReason.count} 次）` : ''}</span>
      </div>
      <button type="button" class="btn btn-primary btn-sm" onclick="roadSub='analytics';renderRoadmap()">展開完整弱點分析 →</button>
    </div>
  `;
}

function renderRoadmap() {
  const st = getCpe56ProgressStats();
  const subs = [
    ['cpe56_map', `14 主題熱力地圖 (${st.acCount}/${st.totalCount})`],
    ['analytics', `${UI_ICONS.chart} 錯因弱點分析`],
    ['history', '歷屆出題次數統計'],
    ['friends', `${UI_ICONS.users} 朋友排行榜`],
  ];

  const c56 = DATA.cpe56 || { categories: [], problems: [], history_summary: {} };
  const mastery = loadMastery();
  let body = '';
  let loadFriendsAfterRender = false;

  if (roadSub === 'cpe56_map') {
    const pct = st.pct;
    const greenCnt = c56.problems.filter(p => (mastery[String(p.uva)] || {}).level === 'green').length;
    const greenPct = st.totalCount ? Math.round((greenCnt / st.totalCount) * 100) : 0;

    const rowsHtml = (c56.categories || []).map(cat => {
      const items = c56.problems.filter(p => p.category_id === cat.id);
      return `
        <div class="hm-row">
          <div class="hm-label"><span class="cat-num">${escapeHtml(cat.id)}</span>${escapeHtml(cat.name)}</div>
          <div class="hm-cells">
            ${items.map(p => `
              <div class="hm-cell ${isCpe56Ac(p) ? 'is-ac' : ''}" onclick="openCpe56Problem('${p.code}')" title="${escapeHtml(p.code)} UVa ${escapeHtml(p.uva)} ${escapeHtml(p.title)}">
                <span style="font-family:var(--font-mono);font-weight:600;">${escapeHtml(p.uva)}</span>
                <span>${masteryDotHtml(p.uva)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    body = `
      <section class="plan-hero">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="plan-hero-title">2027 新制 CPE 56 總進度儀表板</div>
          <button type="button" class="btn btn-ghost btn-sm" onclick="cheatSub='exam';switchTab('cheat')">${UI_ICONS.calendar} 2027 考期與行事曆 .ics ↗</button>
        </div>
        <div class="plan-hero-sub">
          <span>14 大主題 × 4 題 ＝ 56 題。綠底代表已 AC；圓點代表盲寫熟練度：</span>
          <span style="display:inline-flex;align-items:center;gap:4px;">${mDot('green')} 秒寫</span>
          <span style="display:inline-flex;align-items:center;gap:4px;">${mDot('yellow')} 卡一下</span>
          <span style="display:inline-flex;align-items:center;gap:4px;">${mDot('red')} 忘了</span>
        </div>
        <div class="plan-bar-row">
          <div class="plan-bar-head">
            <span>AC 完賽進度（${st.acCount} / ${st.totalCount}）</span>
            <span class="plan-bar-pct">${pct}%</span>
          </div>
          <div class="plan-track"><div class="plan-fill all" style="width:${pct}%"></div></div>
        </div>
        <div class="plan-bar-row">
          <div class="plan-bar-head">
            <span>盲寫秒寫掌握（${greenCnt} / ${st.totalCount}）</span>
            <span class="plan-bar-pct green">${greenPct}%</span>
          </div>
          <div class="plan-track"><div class="plan-fill core" style="width:${greenPct}%"></div></div>
        </div>
      </section>
      <div id="pacingCardSlot">${renderPacingCardHtml()}</div>
      <div class="heatmap-grid">${rowsHtml}</div>
      ${renderAnalyticsTeaserBar()}
    `;
  } else if (roadSub === 'analytics') {
    body = `${renderErrorAnalyticsSection()}`;
  } else if (roadSub === 'friends') {
    const cloudEnabled = typeof window.cloudIsEnabled === 'function' && window.cloudIsEnabled();
    const signedIn = cloudEnabled && typeof window.cloudIsSignedIn === 'function' && window.cloudIsSignedIn();
    if (!signedIn) {
      body = renderSampleFriendsLeaderboard(c56, cloudEnabled);
    } else {
      body = `
        <section class="plan-hero">
          <div class="plan-hero-title">朋友排行榜</div>
          <div class="plan-hero-sub" style="margin-bottom:0;">點擊任一位朋友可展開 56 題完成格；個人筆記與草稿僅自己可見。</div>
        </section>
        <div id="friendsBoard" class="empty">載入中...</div>
      `;
      loadFriendsAfterRender = true;
    }
  } else {
    const hs = c56.history_summary || {};
    const appeared = [...(c56.problems || [])]
      .filter(p => p.history_count > 0)
      .sort((a, b) => b.history_count - a.history_count || a.order - b.order);

    body = `
      <div class="heat-banner" style="margin-top:0;margin-bottom:12px;">
        <strong>歷屆考試出題統計（${escapeHtml((hs.date_range || []).join(' ~ '))}，共 ${hs.total_exams || 64} 場）</strong>
        <span>CPE 56 中有 <strong>${hs.appeared_count || appeared.length} / 56 題</strong>曾出現在歷屆考場（累計 ${hs.total_appearances || 0} 次）；全部 56 題皆納入均衡練習，不跳過任何主題。</span>
      </div>
      <div>
        ${appeared.map(p => {
          const ps = getCpe56State(p);
          return `
          <div class="road-item state-${ps} clickable" onclick="openCpe56Problem('${p.code}')">
            <div class="road-left">
              <div class="road-num">${p.history_count}次</div>
              <div class="road-info">
                <div class="road-name">${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)} · ${escapeHtml(p.title)}</div>
                <div class="road-sub">${escapeHtml(p.category)} · 最近考出：${escapeHtml(p.last_date || '-')}</div>
              </div>
            </div>
            <div class="card-badges">
              ${masteryDotHtml(p.uva)}
              ${statusBadgeHtml(ps, getCpe56StateText(p))}
            </div>
          </div>
        `;
        }).join('')}
      </div>
    `;
  }

  document.getElementById('app').innerHTML = `
    <h1 class="tab-page-title">進度與統計</h1>
    ${renderSubTabsHtml('進度與統計分類', subs.map(([k, lbl]) => `<button type="button" class="sub-tab ${roadSub === k ? 'active' : ''}" onclick="roadSub='${k}';renderRoadmap()">${lbl}</button>`).join(''))}
    ${body}
  `;
  initSubTabsHints();
  if (loadFriendsAfterRender && typeof window.cloudRenderLeaderboard === 'function') {
    window.cloudRenderLeaderboard();
  }
}

window.refreshViewAfterCloudSync = function (isSignOut) {
  const h = location.hash.replace(/^#/, '');
  if (h.startsWith('cpe56/')) {
    const code = wsCurrentCode || decodeURIComponent(h.slice(6));
    const c56 = ((DATA.cpe56 && DATA.cpe56.problems) || []).find(x => x.code === code);
    const ed = document.getElementById('wsCodeEditor');
    if (c56 && ed) {
      const badgeEl = document.getElementById('wsAcBadgeSlot');
      if (badgeEl) badgeEl.innerHTML = statusBadgeHtml(getCpe56State(c56), getCpe56StateText(c56));
      updateWorkspaceMasteryUi(c56.uva, c56.code);
      updateWorkspaceHistoryUi(c56.code);
      const noteEl = document.getElementById('wsPersonalNote');
      const noteSaved = document.getElementById('wsNoteSaved');
      if (isSignOut) {
        wsCurrentAttemptId = '';
        renderWorkspaceReasonSlot(null);
        ed.value = CPP_STARTER_TEMPLATE;
        wsSyncHighlight();
        if (noteEl) noteEl.value = '';
        if (noteSaved) noteSaved.textContent = '尚未填寫';
        syncPersonalNoteChipsUi(c56.code, '');
      } else {
        const syncedDraft = wsLoadDraft(c56.code);
        if (ed.value === CPP_STARTER_TEMPLATE && syncedDraft !== CPP_STARTER_TEMPLATE) {
          ed.value = syncedDraft;
          wsSyncHighlight();
        }
        const syncedNote = getPersonalNote(c56.code);
        if (noteEl && !noteEl.value.trim() && syncedNote.trim()) {
          noteEl.value = syncedNote;
          if (noteSaved) noteSaved.textContent = '已自動保存';
        }
        syncPersonalNoteChipsUi(c56.code, noteEl ? noteEl.value : syncedNote);
      }
      return;
    }
  } else if (h.startsWith('problem/')) {
    const p = getProblemBySlug(decodeURIComponent(h.slice(8)));
    if (p && document.getElementById('probMasteryBarSlot')) {
      updateProblemMasteryUi(p.uva);
      return;
    }
  } else if (h.startsWith('concept/')) {
    return;
  }
  renderMain();
};

// ===== PWA 安裝與離線快取 =====
const PWA_DISMISS_KEY = 'cpe56_pwa_dismissed_v1';
let pwaDeferredPrompt = null;

function isPwaStandalone() {
  return !!(
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
}

function isAndroidBrowser() {
  return /Android/i.test(navigator.userAgent || '');
}

function isPwaDismissed() {
  try { return localStorage.getItem(PWA_DISMISS_KEY) === '1'; } catch (e) { return false; }
}

function shouldShowPwaStrip() {
  if (isPwaStandalone() || isPwaDismissed()) return false;
  return !!(pwaDeferredPrompt || isIosSafari() || isAndroidBrowser());
}

function renderPwaStripHtml() {
  if (!shouldShowPwaStrip()) return '';
  return `
    <div class="pwa-strip" id="pwaStrip">
      <div class="pwa-strip-text">
        ${UI_ICONS.download}
        <span><strong>安裝成 App</strong>：從桌面直接開啟，不另開瀏覽器分頁</span>
      </div>
      <div class="pwa-strip-actions">
        <button type="button" class="pwa-strip-install" onclick="triggerPwaInstall()">安裝</button>
        <button type="button" class="pwa-strip-close" onclick="dismissPwaStrip()" aria-label="關閉安裝提示">先不要</button>
      </div>
    </div>
  `;
}

function dismissPwaStrip() {
  try { localStorage.setItem(PWA_DISMISS_KEY, '1'); } catch (e) {}
  const el = document.getElementById('pwaStrip');
  if (el) el.hidden = true;
}

function updatePwaInstallUi() {
  const footerRow = document.getElementById('footerPwaRow');
  if (footerRow) footerRow.hidden = isPwaStandalone();
  const slot = document.getElementById('pwaStripSlot');
  if (slot) slot.innerHTML = renderPwaStripHtml();
}

function openPwaGuideModal(kind) {
  const backdrop = document.getElementById('pwaModalBackdrop');
  const modal = document.getElementById('pwaModal');
  const body = document.getElementById('pwaModalBody');
  if (!backdrop || !modal || !body) return;
  if (kind === 'ios') {
    body.innerHTML = `
      <ol>
        <li>點 Safari 底部工具列的「<strong>分享</strong>」按鈕（方框加向上箭頭）。</li>
        <li>往下滑點選「<strong>加入主畫面</strong>」，再點右上角「新增」即可。</li>
      </ol>
      <p class="pwa-modal-note">之後從主畫面打開會是獨立 App 視窗，不會每次都開新分頁。</p>
    `;
  } else if (kind === 'android') {
    body.innerHTML = `
      <ol>
        <li>點瀏覽器右上角選單（⋮）。</li>
        <li>選擇「<strong>安裝應用程式</strong>」或「<strong>加到主畫面</strong>」→「安裝」。</li>
      </ol>
      <p class="pwa-modal-note">若曾在 LINE／IG 內建瀏覽器開啟，請先改用 Chrome 開啟再安裝。</p>
    `;
  } else {
    body.innerHTML = `
      <ol>
        <li>在 Chrome 或 Edge 網址列右側點「<strong>安裝 CPE 56</strong>」圖示（或選單 → 儲存並分享 → 安裝網頁應用程式）。</li>
        <li>確認安裝後，可釘選到桌面或工作列獨立啟動。</li>
      </ol>
      <p class="pwa-modal-note">安裝後會保持獨立視窗與同一組 Google 登入狀態。</p>
    `;
  }
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
}

function closePwaGuideModal() {
  const backdrop = document.getElementById('pwaModalBackdrop');
  const modal = document.getElementById('pwaModal');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

function openKbdModal() {
  if (typeof setSettingsMenuOpen === 'function') setSettingsMenuOpen(false);
  const backdrop = document.getElementById('kbdModalBackdrop');
  const modal = document.getElementById('kbdModal');
  if (!backdrop || !modal) return;
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
}

function closeKbdModal() {
  const backdrop = document.getElementById('kbdModalBackdrop');
  const modal = document.getElementById('kbdModal');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

let shareCardRatio = 'landscape';
let shareCardTheme = 'cream';
let shareCardAhbiImg = null;
let shareCardAhbiLoaded = false;

function ensureShareCardAhbiImage(onReady) {
  if (shareCardAhbiImg && shareCardAhbiLoaded) {
    if (typeof onReady === 'function') onReady(shareCardAhbiImg);
    return;
  }
  if (!shareCardAhbiImg) {
    shareCardAhbiImg = new Image();
    shareCardAhbiImg.onload = () => {
      shareCardAhbiLoaded = true;
      renderShareCardCanvas();
    };
    shareCardAhbiImg.onerror = () => {
      shareCardAhbiLoaded = false;
    };
    shareCardAhbiImg.src = 'ahbi.jpg';
  }
}

function getShareCardQuote(acCount, totalCount, streakDays) {
  if (acCount >= totalCount && totalCount > 0) return 'Ahbi：「56 題全制霸！考場上穩穩拿分吧！」';
  if (acCount >= 40) return 'Ahbi：「最後衝刺階段，把紅黃燈題目刷成綠燈！」';
  if (acCount >= 15) return 'Ahbi：「手感越來越順了，持續保持每天推進的節奏！」';
  if (streakDays >= 3) return `Ahbi：「已經連續練習 ${streakDays} 天了，這個習慣超棒！」`;
  if (acCount >= 1) return 'Ahbi：「踏出第一步最難，今天也一起穩穩推進！」';
  return 'Ahbi：「從第一題開始，我陪你一起征服 CPE 56！」';
}

function shareRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function openShareCardModal() {
  if (typeof setSettingsMenuOpen === 'function') setSettingsMenuOpen(false);
  const backdrop = document.getElementById('shareCardModalBackdrop');
  const modal = document.getElementById('shareCardModal');
  if (!backdrop || !modal) return;
  const curTheme = document.documentElement.getAttribute('data-theme');
  shareCardTheme = curTheme === 'glass' ? 'glass' : 'cream';
  const nameInput = document.getElementById('shareCardNameInput');
  if (nameInput && !nameInput.dataset.touched) {
    const prof = (typeof window.cloudGetUserProfile === 'function') ? window.cloudGetUserProfile() : null;
    nameInput.value = (prof && prof.name) ? prof.name.slice(0, 20) : '';
  }
  syncShareCardButtons();
  const copyBtn = document.getElementById('shareCardCopyBtn');
  if (copyBtn) {
    copyBtn.textContent = (navigator.share && navigator.canShare) ? '分享／複製圖片' : '複製圖片';
  }
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
  ensureShareCardAhbiImage();
  renderShareCardCanvas();
}

function closeShareCardModal() {
  const backdrop = document.getElementById('shareCardModalBackdrop');
  const modal = document.getElementById('shareCardModal');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

function syncShareCardButtons() {
  const map = [
    ['shareRatioLandscape', shareCardRatio === 'landscape'],
    ['shareRatioPortrait', shareCardRatio === 'portrait'],
    ['shareThemeCream', shareCardTheme === 'cream'],
    ['shareThemeGlass', shareCardTheme === 'glass']
  ];
  map.forEach(([id, active]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('active', active);
    el.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function setShareCardRatio(ratio) {
  shareCardRatio = ratio === 'portrait' ? 'portrait' : 'landscape';
  syncShareCardButtons();
  renderShareCardCanvas();
}

function setShareCardTheme(theme) {
  shareCardTheme = theme === 'glass' ? 'glass' : 'cream';
  syncShareCardButtons();
  renderShareCardCanvas();
}

function renderShareCardCanvas() {
  const canvas = document.getElementById('shareCardCanvas');
  if (!canvas || !canvas.getContext) return;
  const isPortrait = shareCardRatio === 'portrait';
  const W = isPortrait ? 1080 : 1200;
  const H = isPortrait ? 1350 : 630;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  const dark = shareCardTheme === 'glass';

  const st = getCpe56ProgressStats();
  const streak = computeLearningStreak();
  const nextEx = getTargetExam();
  const diffDays = getExamDays(nextEx.date);
  const shortMonth = getExamShortMonth(nextEx.date);
  const c56 = (DATA.cpe56 && DATA.cpe56.problems) || [];
  const mastery = loadMastery();
  const greenCount = c56.filter(p => {
    const e = mastery[String(p.uva)];
    return e && e.level === 'green';
  }).length;
  const nameInput = document.getElementById('shareCardNameInput');
  if (nameInput && nameInput.value.trim()) nameInput.dataset.touched = '1';
  const displayName = (nameInput && nameInput.value.trim()) || 'CPE 56 挑戰者';
  const todayStr = new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const quote = getShareCardQuote(st.acCount, st.totalCount, streak.streakDays);

  const pal = dark ? {
    bg1: '#090b12', bg2: '#111626',
    card: 'rgba(22, 26, 40, 0.94)', cardBorder: 'rgba(139, 148, 255, 0.24)',
    tile: 'rgba(255, 255, 255, 0.05)', tileBorder: 'rgba(255, 255, 255, 0.1)',
    pillBg: 'rgba(129, 140, 248, 0.16)', pillText: '#a5b4fc',
    text: '#f4f4f8', muted: '#9ca3af', accent: '#818cf8', accent2: '#34d399',
    track: 'rgba(255, 255, 255, 0.1)', dot: 'rgba(255, 255, 255, 0.05)'
  } : {
    bg1: '#f5efe4', bg2: '#ede4d3',
    card: '#fffdf9', cardBorder: 'rgba(104, 83, 58, 0.16)',
    tile: '#f7f1e7', tileBorder: 'rgba(104, 83, 58, 0.12)',
    pillBg: 'rgba(67, 83, 218, 0.1)', pillText: '#3f51b5',
    text: '#1f1b16', muted: '#6b6257', accent: '#4353da', accent2: '#1f8a5b',
    track: 'rgba(104, 83, 58, 0.12)', dot: 'rgba(104, 83, 58, 0.08)'
  };

  // 背景漸層
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, pal.bg1);
  bgGrad.addColorStop(1, pal.bg2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 背景點點紙張／深色微光
  if (dark) {
    const g1 = ctx.createRadialGradient(W * 0.18, H * 0.15, 20, W * 0.18, H * 0.15, W * 0.45);
    g1.addColorStop(0, 'rgba(99, 102, 241, 0.22)');
    g1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.85, H * 0.85, 20, W * 0.85, H * 0.85, W * 0.42);
    g2.addColorStop(0, 'rgba(52, 211, 153, 0.14)');
    g2.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = pal.dot;
    for (let x = 28; x < W; x += 34) {
      for (let y = 28; y < H; y += 34) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 主卡片外框
  const pad = isPortrait ? 58 : 44;
  const cx = pad, cy = pad, cw = W - pad * 2, ch = H - pad * 2;
  ctx.save();
  ctx.shadowColor = dark ? 'rgba(0,0,0,0.45)' : 'rgba(65,50,30,0.12)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  shareRoundRect(ctx, cx, cy, cw, ch, 34);
  ctx.fillStyle = pal.card;
  ctx.fill();
  ctx.restore();
  shareRoundRect(ctx, cx, cy, cw, ch, 34);
  ctx.lineWidth = 2;
  ctx.strokeStyle = pal.cardBorder;
  ctx.stroke();

  const fontSans = '"Noto Sans TC", "Inter", system-ui, -apple-system, sans-serif';
  const fontMono = '"JetBrains Mono", ui-monospace, monospace';

  const drawAhbiAvatar = (ax, ay, radius) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ax, ay, radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.accent;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay, radius, 0, Math.PI * 2);
    ctx.clip();
    if (shareCardAhbiImg && shareCardAhbiLoaded) {
      ctx.drawImage(shareCardAhbiImg, ax - radius, ay - radius, radius * 2, radius * 2);
    } else {
      ctx.fillStyle = pal.tile;
      ctx.fillRect(ax - radius, ay - radius, radius * 2, radius * 2);
      ctx.fillStyle = pal.accent;
      ctx.font = `700 ${Math.round(radius * 0.55)}px ${fontSans}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ahbi', ax, ay);
    }
    ctx.restore();
  };

  const drawStatTile = (tx, ty, tw, th, label, valText, accentColor) => {
    shareRoundRect(ctx, tx, ty, tw, th, 20);
    ctx.fillStyle = pal.tile;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.tileBorder;
    ctx.stroke();

    ctx.fillStyle = accentColor || pal.text;
    ctx.font = `700 ${isPortrait ? 44 : 36}px ${fontMono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(valText, tx + 24, ty + (isPortrait ? 72 : 58));

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${isPortrait ? 22 : 18}px ${fontSans}`;
    ctx.fillText(label, tx + 24, ty + th - (isPortrait ? 24 : 20));
  };

  const drawProgressBar = (bx, by, bw, bh, pct) => {
    shareRoundRect(ctx, bx, by, bw, bh, bh / 2);
    ctx.fillStyle = pal.track;
    ctx.fill();
    const fillW = Math.max(bh, Math.round((bw * Math.max(0, Math.min(100, pct))) / 100));
    if (pct > 0) {
      shareRoundRect(ctx, bx, by, fillW, bh, bh / 2);
      const pGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      pGrad.addColorStop(0, pal.accent);
      pGrad.addColorStop(1, pal.accent2);
      ctx.fillStyle = pGrad;
      ctx.fill();
    }
  };

  if (!isPortrait) {
    // ===== 橫式 1200×630 =====
    const ix = cx + 52, iy = cy + 46;
    // 頂部膠囊標籤
    shareRoundRect(ctx, ix, iy, 286, 40, 20);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.fillStyle = pal.pillText;
    ctx.font = `700 18px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CPE 56 隨身手帳 · 學習進度', ix + 20, iy + 21);

    // 日期
    ctx.fillStyle = pal.muted;
    ctx.font = `500 18px ${fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(todayStr, cx + cw - 52, iy + 21);

    // 署名與主標題
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.text;
    ctx.font = `700 40px ${fontSans}`;
    ctx.fillText(displayName, ix, iy + 104);

    // 大進度數字
    ctx.fillStyle = pal.accent;
    ctx.font = `700 76px ${fontMono}`;
    const bigNum = `${st.acCount}`;
    ctx.fillText(bigNum, ix, iy + 194);
    const numW = ctx.measureText(bigNum).width;
    ctx.fillStyle = pal.muted;
    ctx.font = `600 32px ${fontMono}`;
    ctx.fillText(` / ${st.totalCount} 題  (${st.pct}%)`, ix + numW + 6, iy + 190);

    // 進度條
    drawProgressBar(ix, iy + 216, 680, 18, st.pct);

    // 三格統計卡
    const tileY = iy + 260;
    const tileW = 214, tileH = 104, tileGap = 19;
    drawStatTile(ix, tileY, tileW, tileH, '連續練習天數', `${streak.streakDays} 天`, pal.text);
    drawStatTile(ix + tileW + tileGap, tileY, tileW, tileH, '綠燈熟練題數', `${greenCount} 題`, pal.accent2);
    drawStatTile(ix + (tileW + tileGap) * 2, tileY, tileW, tileH, `距離 ${shortMonth} 考期`, `${diffDays} 天`, pal.accent);

    // 右側 Ahbi 頭像
    drawAhbiAvatar(cx + cw - 178, cy + 225, 108);
    ctx.fillStyle = pal.muted;
    ctx.font = `600 18px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.fillText('Ahbi 陪讀中', cx + cw - 178, cy + 368);

    // 底部語錄與網址
    const footY = cy + ch - 46;
    ctx.strokeStyle = pal.tileBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ix, footY - 34);
    ctx.lineTo(cx + cw - 52, footY - 34);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.text;
    ctx.font = `600 19px ${fontSans}`;
    ctx.fillText(quote, ix, footY);

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.muted;
    ctx.font = `600 18px ${fontMono}`;
    ctx.fillText('zikii647.github.io/cpe-wiki', cx + cw - 52, footY);
  } else {
    // ===== 直式 1080×1350（IG 限動／貼文） =====
    const ix = cx + 56, iy = cy + 56;
    const innerW = cw - 112;

    // 頂部標籤＋日期
    shareRoundRect(ctx, ix, iy, 336, 48, 24);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.fillStyle = pal.pillText;
    ctx.font = `700 22px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CPE 56 隨身手帳 · 學習進度', ix + 24, iy + 25);

    ctx.fillStyle = pal.muted;
    ctx.font = `500 22px ${fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(todayStr, cx + cw - 56, iy + 25);

    // 置中 Ahbi 頭像與署名
    drawAhbiAvatar(W / 2, iy + 204, 114);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.text;
    ctx.font = `700 48px ${fontSans}`;
    ctx.fillText(displayName, W / 2, iy + 394);
    ctx.fillStyle = pal.muted;
    ctx.font = `500 24px ${fontSans}`;
    ctx.fillText('大學程式能力檢定 一星必考 56 題挑戰', W / 2, iy + 436);

    // 大進度區塊
    const heroY = iy + 480;
    shareRoundRect(ctx, ix, heroY, innerW, 210, 26);
    ctx.fillStyle = pal.tile;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = pal.tileBorder;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.muted;
    ctx.font = `600 24px ${fontSans}`;
    ctx.fillText('目前累積完成', ix + 34, heroY + 48);

    ctx.fillStyle = pal.accent;
    ctx.font = `700 84px ${fontMono}`;
    const pNum = `${st.acCount}`;
    ctx.fillText(pNum, ix + 34, heroY + 138);
    const pNumW = ctx.measureText(pNum).width;
    ctx.fillStyle = pal.muted;
    ctx.font = `600 36px ${fontMono}`;
    ctx.fillText(` / ${st.totalCount} 題`, ix + 42 + pNumW, heroY + 134);

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.accent2;
    ctx.font = `700 44px ${fontMono}`;
    ctx.fillText(`${st.pct}%`, ix + innerW - 34, heroY + 134);

    drawProgressBar(ix + 34, heroY + 164, innerW - 68, 20, st.pct);

    // 三格統計卡
    const tileY = heroY + 242;
    const tileGap = 20;
    const tileW = Math.floor((innerW - tileGap * 2) / 3);
    const tileH = 140;
    drawStatTile(ix, tileY, tileW, tileH, '連續練習', `${streak.streakDays} 天`, pal.text);
    drawStatTile(ix + tileW + tileGap, tileY, tileW, tileH, '綠燈熟練', `${greenCount} 題`, pal.accent2);
    drawStatTile(ix + (tileW + tileGap) * 2, tileY, tileW, tileH, `距 ${shortMonth}`, `${diffDays} 天`, pal.accent);

    // Ahbi 語錄氣泡
    const qY = tileY + tileH + 34;
    shareRoundRect(ctx, ix, qY, innerW, 96, 22);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.text;
    ctx.font = `600 25px ${fontSans}`;
    ctx.fillText(quote, W / 2, qY + 49);

    // 底部網址
    const footY = cy + ch - 52;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.muted;
    ctx.font = `600 24px ${fontMono}`;
    ctx.fillText('zikii647.github.io/cpe-wiki', W / 2, footY - 14);
    ctx.font = `500 20px ${fontSans}`;
    ctx.fillText('免費開源 · 線上 C++ 判題 · 離線 PWA', W / 2, footY + 20);
  }
}

function getShareCardBlob() {
  return new Promise((resolve, reject) => {
    const canvas = document.getElementById('shareCardCanvas');
    if (!canvas) return reject(new Error('找不到圖卡畫布'));
    renderShareCardCanvas();
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('圖卡匯出失敗'));
    }, 'image/png');
  });
}

async function downloadShareCardPng() {
  try {
    const blob = await getShareCardBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cpe56-progress-${dateTag}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('已下載學習進度圖卡 PNG');
  } catch (e) {
    showToast('匯出失敗，請重試');
  }
}

async function copyOrShareCardPng() {
  try {
    const blob = await getShareCardBlob();
    const dateTag = new Date().toISOString().slice(0, 10);
    const file = new File([blob], `cpe56-progress-${dateTag}.png`, { type: 'image/png' });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: '我的 CPE 56 學習進度卡',
        text: '一起刷 CPE 必考 56 題！ https://zikii647.github.io/cpe-wiki/',
        files: [file]
      });
      return;
    }
    if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('已複製圖卡到剪貼簿，可直接貼到 LINE／Discord！');
      return;
    }
    await downloadShareCardPng();
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    showToast('此瀏覽器不支援直接複製圖片，已改為下載 PNG');
    await downloadShareCardPng();
  }
}

let pwaWaitingWorker = null;
function showPwaUpdateBanner(waitingWorker) {
  if (waitingWorker) pwaWaitingWorker = waitingWorker;
  const el = document.getElementById('pwaUpdateBanner');
  if (el) el.hidden = false;
}
function dismissPwaUpdateBanner() {
  const el = document.getElementById('pwaUpdateBanner');
  if (el) el.hidden = true;
}
function applyPwaUpdate() {
  dismissPwaUpdateBanner();
  if (pwaWaitingWorker) {
    try { pwaWaitingWorker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {}
  }
  location.reload();
}

function openSupportModal() {
  if (typeof setSettingsMenuOpen === 'function') setSettingsMenuOpen(false);
  const backdrop = document.getElementById('supportModalBackdrop');
  const modal = document.getElementById('supportModal');
  if (!backdrop || !modal) return;
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
}

function closeSupportModal() {
  const backdrop = document.getElementById('supportModalBackdrop');
  const modal = document.getElementById('supportModal');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

const FEEDBACK_STATE_STORE = 'cpe56_feedback_state_v1';
const FEEDBACK_LAST_SENT_STORE = 'cpe56_feedback_last_sent_v1';
const FEEDBACK_VISIT_STORE = 'cpe56_visit_count_v1';
let fbSelectedSource = '';
let fbSelectedFeatures = new Set();
let fbSubmitting = false;

function getFeedbackState() {
  try { return localStorage.getItem(FEEDBACK_STATE_STORE) || ''; } catch (e) { return ''; }
}

function setFeedbackState(val) {
  try { localStorage.setItem(FEEDBACK_STATE_STORE, val); } catch (e) {}
}

function resetFeedbackForm() {
  fbSelectedSource = '';
  fbSelectedFeatures.clear();
  document.querySelectorAll('#fbSourceChips .fb-chip').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  });
  document.querySelectorAll('#fbFeatureChips .fb-chip').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  });
  const otherEl = document.getElementById('fbSourceOther');
  if (otherEl) { otherEl.value = ''; otherEl.hidden = true; }
  const cmtEl = document.getElementById('fbComment');
  if (cmtEl) cmtEl.value = '';
  const contactEl = document.getElementById('fbContact');
  if (contactEl) contactEl.value = '';
  const errEl = document.getElementById('fbErr');
  if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
}

function showFeedbackError(msg) {
  const errEl = document.getElementById('fbErr');
  if (!errEl) return;
  if (!msg) {
    errEl.textContent = '';
    errEl.hidden = true;
  } else {
    errEl.textContent = msg;
    errEl.hidden = false;
  }
}

function openFeedbackModal(initialTab) {
  if (typeof setSettingsMenuOpen === 'function') setSettingsMenuOpen(false);
  const nudge = document.getElementById('feedbackNudge');
  if (nudge) nudge.hidden = true;
  const backdrop = document.getElementById('feedbackModalBackdrop');
  const modal = document.getElementById('feedbackModal');
  if (!backdrop || !modal) return;
  const isOwner = typeof window.cloudIsOwner === 'function' && window.cloudIsOwner();
  const ownerTabs = document.getElementById('feedbackOwnerTabs');
  if (ownerTabs) ownerTabs.hidden = !isOwner;
  resetFeedbackForm();
  const formEl = document.getElementById('feedbackForm');
  const thanksEl = document.getElementById('fbThanks');
  const inboxEl = document.getElementById('fbInbox');
  if (formEl) formEl.hidden = false;
  if (thanksEl) thanksEl.hidden = true;
  if (inboxEl) inboxEl.hidden = true;
  modal.hidden = false;
  backdrop.classList.add('open');
  modal.classList.add('open');
  if (isOwner && initialTab === 'inbox') {
    switchFeedbackTab('inbox');
  } else {
    switchFeedbackTab('form');
  }
}

function closeFeedbackModal() {
  const backdrop = document.getElementById('feedbackModalBackdrop');
  const modal = document.getElementById('feedbackModal');
  if (backdrop) backdrop.classList.remove('open');
  if (modal) {
    modal.classList.remove('open');
    modal.hidden = true;
  }
}

function selectFeedbackSource(btn) {
  if (!btn) return;
  const val = btn.getAttribute('data-source') || '';
  fbSelectedSource = val;
  document.querySelectorAll('#fbSourceChips .fb-chip').forEach(b => {
    const on = b === btn;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  const otherEl = document.getElementById('fbSourceOther');
  if (otherEl) {
    otherEl.hidden = val !== '其他';
    if (val === '其他') otherEl.focus();
  }
  showFeedbackError('');
}

function toggleFeedbackFeature(btn) {
  if (!btn) return;
  const val = btn.getAttribute('data-feature') || '';
  if (!val) return;
  if (fbSelectedFeatures.has(val)) {
    fbSelectedFeatures.delete(val);
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  } else {
    fbSelectedFeatures.add(val);
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
  }
  showFeedbackError('');
}

async function submitFeedbackForm(e) {
  if (e) e.preventDefault();
  if (fbSubmitting) return;
  if (!fbSelectedSource) {
    showFeedbackError('請先選擇第 1 題：你是怎麼找到這個網站的？');
    return;
  }
  if (!fbSelectedFeatures.size) {
    showFeedbackError('請至少勾選 1 項第 2 題的功能喔！');
    return;
  }
  try {
    const lastSent = Number(localStorage.getItem(FEEDBACK_LAST_SENT_STORE) || '0');
    if (lastSent && Date.now() - lastSent < 60 * 1000) {
      showFeedbackError('剛剛已送出過回饋，請稍候 1 分鐘再送出。');
      return;
    }
  } catch (err) {}
  if (typeof window.cloudSubmitFeedback !== 'function') {
    showFeedbackError('目前為離線模式或雲端服務尚未啟用，請稍後再試。');
    return;
  }

  const submitBtn = document.getElementById('fbSubmitBtn');
  fbSubmitting = true;
  showFeedbackError('');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '送出中...';
  }
  try {
    const otherEl = document.getElementById('fbSourceOther');
    const cmtEl = document.getElementById('fbComment');
    const contactEl = document.getElementById('fbContact');
    await window.cloudSubmitFeedback({
      source: fbSelectedSource,
      sourceOther: fbSelectedSource === '其他' && otherEl ? otherEl.value : '',
      features: Array.from(fbSelectedFeatures),
      comment: cmtEl ? cmtEl.value : '',
      contact: contactEl ? contactEl.value : '',
    });
    try { localStorage.setItem(FEEDBACK_LAST_SENT_STORE, String(Date.now())); } catch (err) {}
    setFeedbackState('submitted');
    const formEl = document.getElementById('feedbackForm');
    const thanksEl = document.getElementById('fbThanks');
    if (formEl) formEl.hidden = true;
    if (thanksEl) thanksEl.hidden = false;
    if (typeof showToast === 'function') showToast('已收到你的回饋，謝謝你 🐾');
  } catch (err) {
    console.warn('Feedback submit failed:', err);
    const code = err && err.code ? err.code : '';
    if (code === 'permission-denied') {
      showFeedbackError('送出權限尚未開通，請稍後再試或改至 GitHub 回報。');
    } else {
      showFeedbackError('送出失敗，請確認網路連線後再試一次。');
    }
  } finally {
    fbSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = '送出回饋';
    }
  }
}

function switchFeedbackTab(tab) {
  const formEl = document.getElementById('feedbackForm');
  const thanksEl = document.getElementById('fbThanks');
  const inboxEl = document.getElementById('fbInbox');
  const tForm = document.getElementById('fbTabForm');
  const tInbox = document.getElementById('fbTabInbox');
  const isInbox = tab === 'inbox' && typeof window.cloudIsOwner === 'function' && window.cloudIsOwner();
  if (tForm) { tForm.classList.toggle('active', !isInbox); tForm.setAttribute('aria-selected', !isInbox ? 'true' : 'false'); }
  if (tInbox) { tInbox.classList.toggle('active', isInbox); tInbox.setAttribute('aria-selected', isInbox ? 'true' : 'false'); }
  if (isInbox) {
    if (formEl) formEl.hidden = true;
    if (thanksEl) thanksEl.hidden = true;
    if (inboxEl) inboxEl.hidden = false;
    loadFeedbackInbox(false);
  } else {
    if (inboxEl) inboxEl.hidden = true;
    if (thanksEl) thanksEl.hidden = true;
    if (formEl) formEl.hidden = false;
  }
}

async function loadFeedbackInbox() {
  const metaEl = document.getElementById('fbInboxMeta');
  const statsEl = document.getElementById('fbInboxStats');
  const listEl = document.getElementById('fbInboxList');
  if (!listEl) return;
  if (metaEl) metaEl.textContent = '讀取中...';
  listEl.innerHTML = '';
  if (statsEl) statsEl.innerHTML = '';
  try {
    const rows = await window.cloudFetchFeedbacks(60);
    if (metaEl) metaEl.textContent = `共 ${rows.length} 則回饋`;
    const srcCounts = Object.create(null);
    rows.forEach(r => {
      const k = r.source || '未填';
      srcCounts[k] = (srcCounts[k] || 0) + 1;
    });
    if (statsEl) {
      const statKeys = Object.keys(srcCounts).sort((a, b) => srcCounts[b] - srcCounts[a]);
      statsEl.innerHTML = statKeys.map(k => `<span class="fb-stat-pill">${escapeHtml(k)}：${srcCounts[k]}</span>`).join('');
    }
    if (!rows.length) {
      listEl.innerHTML = '<div class="fb-item"><div class="fb-item-comment" style="color:var(--muted);">目前還沒有回饋留言 🐾</div></div>';
      return;
    }
    listEl.innerHTML = rows.map(r => {
      const srcLabel = r.source === '其他' && r.sourceOther ? `其他（${r.sourceOther}）` : r.source;
      const featTags = (r.features || []).map(f => `<span class="fb-item-tag">${escapeHtml(f)}</span>`).join('');
      const commentHtml = r.comment
        ? `<div class="fb-item-comment">${escapeHtml(r.comment)}</div>`
        : '<div class="fb-item-comment" style="color:var(--muted);">（未填寫文字建議）</div>';
      const contactText = r.contact ? `聯絡：${escapeHtml(r.contact)}` : '匿名';
      const devText = r.device === 'mobile' ? '手機' : '桌機';
      const loginText = r.signedIn ? '已登入' : '未登入';
      return `<div class="fb-item" data-fb-id="${escapeHtml(r.id)}">` +
        `<div class="fb-item-head"><div class="fb-item-tags"><span class="fb-item-src">${escapeHtml(srcLabel)}</span>${featTags}</div><span class="fb-item-date">${escapeHtml(r.createdAtStr)}</span></div>` +
        commentHtml +
        `<div class="fb-item-foot"><span>${contactText} · ${devText} · ${loginText}</span><button type="button" class="fb-item-del" onclick="deleteFeedbackItem('${escapeHtml(r.id)}')">刪除</button></div>` +
        `</div>`;
    }).join('');
  } catch (err) {
    console.warn('Load feedback inbox failed:', err);
    if (metaEl) metaEl.textContent = '讀取失敗（請確認已發布 Firestore 規則）';
  }
}

async function deleteFeedbackItem(docId) {
  if (!docId || typeof window.cloudDeleteFeedback !== 'function') return;
  if (!window.confirm('確定要刪除這則回饋嗎？')) return;
  try {
    await window.cloudDeleteFeedback(docId);
    if (typeof showToast === 'function') showToast('已刪除該則回饋');
    loadFeedbackInbox(true);
  } catch (err) {
    if (typeof showToast === 'function') showToast('刪除失敗，請稍後再試');
  }
}

function maybeShowFeedbackNudge() {
  if (getFeedbackState()) return;
  if (typeof window.cloudIsEnabled === 'function' && !window.cloudIsEnabled()) return;
  if (typeof window.cloudIsOwner === 'function' && window.cloudIsOwner()) return;
  if (typeof window.isMockExamRunning === 'function' && window.isMockExamRunning()) return;
  if (typeof window.isWsPureModeActive === 'function' && window.isWsPureModeActive()) return;
  const otherOpen = document.querySelector('#botPanel.open, #feedbackModal.open, #pwaModal.open, #accountModal.open, #supportModal.open');
  if (otherOpen) return;
  const nudge = document.getElementById('feedbackNudge');
  if (nudge) nudge.hidden = false;
}

function acceptFeedbackNudge() {
  setFeedbackState('dismissed');
  const nudge = document.getElementById('feedbackNudge');
  if (nudge) nudge.hidden = true;
  openFeedbackModal('form');
}

function dismissFeedbackNudge() {
  setFeedbackState('dismissed');
  const nudge = document.getElementById('feedbackNudge');
  if (nudge) nudge.hidden = true;
}

(function initFeedbackVisitNudge() {
  try {
    const cnt = (Number(localStorage.getItem(FEEDBACK_VISIT_STORE) || '0') || 0) + 1;
    localStorage.setItem(FEEDBACK_VISIT_STORE, String(cnt));
    if (cnt >= 2 && !getFeedbackState()) {
      setTimeout(() => maybeShowFeedbackNudge('revisit'), 6000);
    }
  } catch (e) {}
})();

async function shareCpeSite(source) {
  if (source === 'settings' && typeof setSettingsMenuOpen === 'function') {
    setSettingsMenuOpen(false);
  }
  const url = 'https://zikii647.github.io/cpe-wiki/';
  const title = 'CPE 56 隨身手帳｜免費開源 CPE 必考題刷題工具';
  let acCount = 0;
  let total = 56;
  try {
    if (typeof getCpe56ProgressStats === 'function') {
      const st = getCpe56ProgressStats();
      acCount = Number(st && st.acCount) || 0;
      total = Number(st && (st.totalCount || st.total)) || 56;
    }
  } catch (e) {}
  const text = acCount > 0
    ? `我在「CPE 56 隨身手帳」已刷過 ${acCount}/${total} 題！免費無廣告、支援盲寫抽考與線上 C++ 判題，一起來刷 CPE 必考 56 題：`
    : '推一個免費無廣告的 CPE 必考 56 題刷題手帳，支援盲寫抽考、線上 C++ 判題與隱藏測資，一起來練：';

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  const payload = `${text}\n${url}`;
  const ok = () => showToast('已複製分享文案與連結，快貼給戰友一起刷題！');
  if (typeof copyTextSafe === 'function') {
    copyTextSafe(payload).then(ok).catch(() => showToast(url));
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(payload).then(ok).catch(() => showToast(url));
  } else {
    showToast(url);
  }
}

async function triggerPwaInstall() {
  if (isPwaStandalone()) {
    showToast('目前已處於 App 獨立視窗模式');
    return;
  }
  if (pwaDeferredPrompt) {
    const promptEv = pwaDeferredPrompt;
    pwaDeferredPrompt = null;
    try {
      await promptEv.prompt();
      const choice = await promptEv.userChoice;
      if (choice && choice.outcome === 'accepted') {
        updatePwaInstallUi();
      }
    } catch (e) {
      openPwaGuideModal(isAndroidBrowser() ? 'android' : 'desktop');
    }
    return;
  }
  if (isIosSafari()) openPwaGuideModal('ios');
  else if (isAndroidBrowser()) openPwaGuideModal('android');
  else openPwaGuideModal('desktop');
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  pwaDeferredPrompt = e;
  updatePwaInstallUi();
});

window.addEventListener('appinstalled', () => {
  pwaDeferredPrompt = null;
  updatePwaInstallUi();
  closePwaGuideModal();
  showToast('已安裝成 App！下次可直接從主畫面開啟');
});

window.addEventListener('load', () => {
  updatePwaInstallUi();
  const okProto = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && okProto) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) showPwaUpdateBanner(null);
    });
    navigator.serviceWorker.register('./sw.js', { scope: './' }).then(reg => {
      if (reg.waiting && navigator.serviceWorker.controller) {
        showPwaUpdateBanner(reg.waiting);
      }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            showPwaUpdateBanner(nw);
          }
        });
      });
    }).catch(() => {});
  }
});

window.addEventListener('offline', () => {
  showToast('目前已離線，仍可瀏覽題目與筆記');
});

window.addEventListener('online', () => {
  showToast('網路已恢復');
});

window.addEventListener('keydown', e => {
  const active = document.activeElement;
  const inEditable = !!(active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable));
  const kbdModalEl = document.getElementById('kbdModal');
  const kbdOpen = !!(kbdModalEl && (!kbdModalEl.hidden || kbdModalEl.classList.contains('open')));
  if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !inEditable) {
    const otherOpen = document.querySelector('#botPanel.open, #cheatDrawer.open, #pwaModal.open, #accountModal.open, #pdfModal.open, #supportModal.open, #feedbackModal.open, #shareCardModal.open, #examDocsModal.open');
    if (!otherOpen) {
      e.preventDefault();
      if (kbdOpen) closeKbdModal();
      else openKbdModal();
      return;
    }
  }
  // 工作台 Alt+D 開啟／關閉考場文件（cppreference），編輯器內亦可用
  if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyD' || String(e.key || '').toLowerCase() === 'd') && wsCurrentCode) {
    const otherBlocking = document.querySelector('#botPanel.open, #cheatDrawer.open, #pwaModal.open, #accountModal.open, #pdfModal.open, #supportModal.open, #feedbackModal.open, #kbdModal.open, #shareCardModal.open');
    if (!otherBlocking) {
      e.preventDefault();
      toggleExamDocsModal();
      return;
    }
  }
  const modalsOpen = document.querySelector('#botPanel.open, #cheatDrawer.open, #pwaModal.open, #accountModal.open, #pdfModal.open, #supportModal.open, #feedbackModal.open, #kbdModal.open, #shareCardModal.open, #examDocsModal.open');
  if (modalsOpen) return;

  // 工作台 Alt+← / Alt+→ 快速切換上一題／下一題（模擬考模式不啟用）
  if (e.altKey && !e.ctrlKey && !e.metaKey && !inEditable && wsCurrentCode && wsDraftMode === 'workspace') {
    const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
    const idx = probs.findIndex(x => x.code === wsCurrentCode);
    if (idx >= 0) {
      if (e.key === 'ArrowLeft' && idx > 0) {
        e.preventDefault();
        openCpe56Problem(probs[idx - 1].code);
        return;
      }
      if (e.key === 'ArrowRight' && idx < probs.length - 1) {
        e.preventDefault();
        openCpe56Problem(probs[idx + 1].code);
        return;
      }
    }
  }

  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (currentTab !== 'drill' || drillSub !== 'flash') return;
  const h = location.hash || '';
  if (h.startsWith('#cpe56/') || h.startsWith('#problem/') || h.startsWith('#concept/')) return;
  if (inEditable) return;
  const deck = getFlashDeck();
  if (!deck.length) return;
  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    if (!flashFlipped) {
      flipFlashCard(false);
    }
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    stepFlash(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepFlash(-1);
  } else if (flashFlipped && (e.key === '1' || e.key === '2' || e.key === '3')) {
    const p = deck[flashIdx];
    if (p) {
      e.preventDefault();
      const lv = e.key === '1' ? 'green' : (e.key === '2' ? 'yellow' : 'red');
      setMastery(p.uva, lv, 'flash');
    }
  }
});

// ===== 右上角專注背景音合成引擎與狀態控制（4 頻道立體聲合成、離線可用、不自動播放） =====
const LOFI_STORAGE_KEY = 'cpe_lofi_v1';
let lofiEnabled = false;
let lofiVolume = 35;
let lofiPreset = 'lofi';
let lofiPlaying = false;

let lofiCtx = null;
let lofiMasterGain = null;
let lofiCompressor = null;
let lofiToneFilter = null;
let lofiVoiceBus = null;
let lofiReverbInBus = null;
let lofiDelayInBus = null;
let lofiDryPans = [];
let lofiWetPans = [];
let lofiEchoPans = [];
let lofiReverb = null;
let lofiReverbGain = null;
let lofiDelayL = null;
let lofiDelayGain = null;
let lofiPianoBodyWave = null;
let lofiShortNoiseBuf = null;
let lofiLoopBufCache = {};
let lofiAmbientNodes = [];
let lofiAmbientSources = [];
let lofiRainBedFilter = null;
let lofiRainDrizzleGain = null;
let lofiTimerId = null;
let lofiNextStepTime = 0;
let lofiStepIndex = 0;
let lofiLoopCount = 0;
let lofiRainSwellCountdown = 24;
let lofiSmplrMod = null;
let lofiSmplrStorage = null;
let lofiSmplrLoading = false;
let lofiSmplrInsts = {};
let lofiSmplrBuses = {};
let lofiSwitchGen = 0;

function lofiMidi(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const LOFI_PRESETS = {
  lofi: {
    name: '暖陽 Lo-Fi',
    desc: '真實取樣 Rhodes 電鋼琴與柔和節拍，適合日常刷題',
    bpm: 78,
    toneFreq: 4200,
    reverbGain: 0.24,
    delayTime: 0.288,
    delayGain: 0.14,
    gainScale: 1.0,
    mode: 'lofi',
    bars: [
      { bass: 48, notes: [60, 64, 67, 71, 74], mel: [[2, 76, 0.56, 3.5], [6, 74, 0.5, 2.5], [10, 71, 0.52, 4.5]] },
      { bass: 47, notes: [59, 62, 66, 69, 74], mel: [[2, 74, 0.54, 4.0], [8, 71, 0.48, 3.5], [12, 69, 0.46, 3.5]] },
      { bass: 45, notes: [57, 60, 64, 67, 71], mel: [[0, 72, 0.56, 5.0], [6, 74, 0.5, 2.5], [8, 76, 0.58, 5.5]] },
      { bass: 43, notes: [55, 59, 62, 66, 69], mel: [[2, 74, 0.52, 5.5], [10, 71, 0.46, 4.5]] },
      { bass: 48, notes: [60, 64, 67, 71, 74], mel: [[2, 79, 0.58, 3.5], [6, 76, 0.52, 2.5], [10, 74, 0.54, 4.5]] },
      { bass: 50, notes: [60, 66, 69, 71, 76], mel: [[2, 78, 0.56, 4.0], [8, 76, 0.5, 3.5], [12, 74, 0.48, 3.5]] },
      { bass: 40, notes: [59, 62, 66, 67, 74], mel: [[0, 76, 0.56, 5.5], [8, 74, 0.5, 3.5], [12, 71, 0.48, 3.5]] },
      { bass: 45, bass2: 50, notes: [61, 64, 67, 71], notes2: [60, 66, 69, 74], mel: [[4, 74, 0.5, 3.5], [10, 76, 0.52, 4.5]] }
    ]
  },
  night: {
    name: '深夜爵士',
    desc: '真實 Steinway 鋼琴、行走低音提琴、鐵琴與搖擺刷鼓',
    bpm: 56,
    toneFreq: 5800,
    reverbGain: 0.34,
    delayTime: 0.34,
    delayGain: 0.05,
    gainScale: 1.04,
    mode: 'night',
    bars: [
      { walk: [38, 41, 45, 44], comp: [53, 57, 60, 64], mel: [[2, 69, 0.62, 4.5], [10, 72, 0.54, 4.5]] },
      { walk: [43, 47, 50, 41], comp: [53, 57, 59, 64], mel: [[0, 71, 0.58, 5.5], [8, 74, 0.56, 3.5], [12, 72, 0.5, 3.5]] },
      { walk: [36, 40, 43, 42], comp: [52, 55, 59, 62], mel: [[2, 71, 0.6, 5.5], [10, 67, 0.5, 4.5]] },
      { walk: [45, 43, 40, 37], comp: [55, 58, 61, 64], mel: [[4, 69, 0.54, 4.0], [10, 67, 0.5, 4.5]] },
      { walk: [38, 40, 41, 45], comp: [53, 57, 60, 64], mel: [[0, 65, 0.56, 3.5], [4, 69, 0.6, 4.5], [10, 72, 0.58, 4.5]] },
      { walk: [46, 45, 43, 41], comp: [57, 60, 62, 64], mel: [[2, 74, 0.62, 5.5], [10, 72, 0.52, 4.5]] },
      { walk: [40, 43, 46, 44], comp: [55, 58, 62, 64], mel: [[2, 70, 0.58, 4.5], [8, 69, 0.54, 3.5], [12, 67, 0.5, 3.5]] },
      { walk: [45, 43, 41, 40], comp: [55, 58, 61, 65], mel: [[2, 69, 0.56, 5.5], [12, 64, 0.46, 3.5]] }
    ]
  },
  piano: {
    name: '純鋼琴',
    desc: '真實 Steinway 平台鋼琴 16 小節抒情獨奏，適合閱讀複習',
    bpm: 60,
    toneFreq: 9500,
    reverbGain: 0.34,
    delayTime: 0.3,
    delayGain: 0.0,
    gainScale: 1.12,
    mode: 'piano',
    bars: [
      // Section A：溫暖溫柔主題（F 大調）
      { lh: [41, 48, 53, 55, 57, 55, 53, 48], rh: [[0, [69], 0.68, 6.0], [6, [67], 0.54, 2.5], [8, [65], 0.62, 4.5], [12, [67], 0.52, 4.0]] },
      { lh: [40, 48, 55, 57, 60, 55, 52, 48], rh: [[0, [72, 64], 0.72, 8.0], [8, [67], 0.56, 5.5], [14, [69], 0.5, 2.5]] },
      { lh: [38, 45, 50, 52, 53, 52, 50, 45], rh: [[0, [69, 65], 0.68, 4.5], [4, [65], 0.54, 4.0], [8, [64], 0.6, 4.5], [12, [65], 0.52, 4.0]] },
      { lh: [45, 52, 55, 60, 57, 55, 52, 48], rh: [[0, [67, 64], 0.66, 8.0], [8, [64], 0.52, 4.5], [12, [62], 0.48, 4.0]] },
      { lh: [46, 53, 57, 58, 62, 58, 57, 53], rh: [[0, [69, 65], 0.7, 6.0], [6, [67], 0.54, 2.5], [8, [69], 0.62, 4.5], [12, [72], 0.66, 4.5]] },
      { lh: [45, 53, 57, 60, 62, 60, 57, 53], rh: [[0, [74, 65], 0.74, 4.5], [4, [72], 0.62, 4.0], [8, [69], 0.58, 6.0], [14, [67], 0.5, 2.5]] },
      { lh: [43, 50, 53, 57, 58, 57, 53, 50], rh: [[0, [69, 62], 0.66, 6.0], [6, [67], 0.54, 2.5], [8, [65], 0.6, 4.5], [12, [67], 0.54, 4.0]] },
      { lh: [36, 43, 48, 53, 55, 52, 48, 43], rh: [[0, [67, 62], 0.64, 7.5], [8, [67, 64], 0.58, 6.5]] },
      // Section B：微揚抒情過門與溫柔回落
      { lh: [38, 45, 50, 53, 57, 53, 50, 45], rh: [[0, [74, 69], 0.72, 6.0], [6, [72], 0.58, 2.5], [8, [69], 0.62, 4.5], [12, [72], 0.58, 4.0]] },
      { lh: [46, 53, 58, 60, 62, 60, 58, 53], rh: [[0, [74, 65], 0.74, 6.0], [6, [76], 0.62, 2.5], [8, [74], 0.64, 4.5], [12, [72], 0.58, 4.0]] },
      { lh: [36, 43, 48, 52, 55, 52, 48, 43], rh: [[0, [72, 67], 0.7, 8.0], [8, [69], 0.56, 4.5], [12, [67], 0.52, 4.0]] },
      { lh: [41, 48, 53, 57, 60, 57, 53, 48], rh: [[0, [69, 65], 0.68, 8.0], [8, [65], 0.52, 6.0]] },
      { lh: [43, 50, 53, 58, 57, 53, 50, 43], rh: [[0, [70, 65], 0.68, 6.0], [6, [69], 0.56, 2.5], [8, [67], 0.6, 4.5], [12, [65], 0.54, 4.0]] },
      { lh: [45, 52, 55, 57, 60, 57, 55, 52], rh: [[0, [69, 64], 0.66, 6.0], [6, [67], 0.54, 2.5], [8, [64], 0.58, 6.5]] },
      { lh: [46, 53, 57, 58, 60, 58, 57, 53], rh: [[0, [67, 62], 0.64, 6.0], [6, [65], 0.52, 2.5], [8, [67], 0.58, 4.5], [12, [69], 0.56, 4.0]] },
      { lh: [36, 43, 48, 52, 55, 53, 52, 48], rh: [[0, [67, 64], 0.62, 8.0], [8, [64], 0.5, 6.5]] }
    ]
  },
  rain: {
    name: '雨聲白噪',
    desc: '立體聲窗外細雨、輕柔雨滴與微風起伏，純淨無節拍干擾',
    bpm: 60,
    toneFreq: 11200,
    reverbGain: 0.22,
    delayTime: 0.25,
    delayGain: 0.0,
    gainScale: 0.96,
    mode: 'rain',
    bars: []
  }
};

function getCurrentLofiPreset() {
  return LOFI_PRESETS[lofiPreset] || LOFI_PRESETS.lofi;
}

function clampLofiVol(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 35;
  return Math.max(0, Math.min(100, n));
}

function loadLofiState() {
  try {
    const raw = localStorage.getItem(LOFI_STORAGE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (obj && typeof obj === 'object') {
      lofiEnabled = Boolean(obj.enabled);
      if (obj.volume !== undefined) lofiVolume = clampLofiVol(obj.volume);
      if (obj.preset && LOFI_PRESETS[obj.preset]) lofiPreset = obj.preset;
    }
  } catch (e) {}
}

function saveLofiState() {
  try {
    localStorage.setItem(LOFI_STORAGE_KEY, JSON.stringify({
      enabled: lofiEnabled,
      volume: lofiVolume,
      preset: lofiPreset
    }));
  } catch (e) {}
}

function lofiTargetGain() {
  const preset = getCurrentLofiPreset();
  return (lofiVolume / 100) * 0.5 * (preset.gainScale || 1.0);
}

function updateLofiUi() {
  const preset = getCurrentLofiPreset();
  const settingsBtn = document.getElementById('settingsBtn');
  const musicDot = document.getElementById('settingsMusicDot');
  const stateEl = document.getElementById('musicPopState');
  const volInput = document.getElementById('musicVol');
  const volVal = document.getElementById('musicVolVal');
  const toggleBtn = document.getElementById('musicPopToggle');
  const offBtn = document.getElementById('musicPopOff');
  const noteEl = document.getElementById('musicPopNote');
  const presetBtns = document.querySelectorAll('#musicPresetGrid .music-preset-btn');

  const isStandby = lofiEnabled && !lofiPlaying;
  if (settingsBtn) {
    settingsBtn.classList.toggle('has-music', lofiPlaying);
  }
  if (musicDot) {
    musicDot.hidden = !lofiPlaying;
  }
  if (presetBtns && presetBtns.length) {
    presetBtns.forEach(b => {
      const active = b.dataset.preset === lofiPreset;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  if (volInput && Number(volInput.value) !== lofiVolume) {
    volInput.value = String(lofiVolume);
  }
  if (volVal) volVal.textContent = lofiVolume + '%';

  if (stateEl) {
    stateEl.className = 'music-pop-state' + (lofiPlaying ? ' is-playing' : (isStandby ? ' is-standby' : ''));
    stateEl.textContent = lofiSmplrLoading ? '載入真實音源...' : (lofiPlaying ? preset.name : (isStandby ? '待點擊' : '已關閉'));
  }
  if (toggleBtn) {
    toggleBtn.textContent = lofiPlaying ? '關閉背景音' : (isStandby ? '繼續播放' : '開啟播放');
  }
  if (offBtn) {
    offBtn.hidden = !isStandby;
  }
  if (noteEl) {
    noteEl.textContent = isStandby
      ? '點「繼續播放」即可恢復背景音'
      : preset.desc;
  }
}

function lofiCreatePanner(ctx, pan) {
  if (typeof ctx.createStereoPanner === 'function') {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    return p;
  }
  return ctx.createGain();
}

function lofiCreateReverbIR(ctx, durationSec, decay) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const ir = ctx.createBuffer(2, len, sr);
  const attackSamples = Math.floor(sr * 0.022);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let lp1 = 0;
    let lp2 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const white = Math.random() * 2 - 1;
      lp1 = lp1 * 0.62 + white * 0.38;
      lp2 = lp2 * 0.48 + lp1 * 0.52;
      const env = (i < attackSamples ? (i / attackSamples) : 1) * Math.pow(1 - t, decay);
      data[i] = lp2 * env * 0.85;
    }
  }
  return ir;
}

function lofiCreateShortNoiseBuf(ctx) {
  const len = Math.floor(ctx.sampleRate * 1.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    ch[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function lofiCreateStereoLoopBuffer(ctx, durationSec, mode) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const fadeLen = Math.floor(sr * 0.3);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    if (mode === 'rain-sheet') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.085;
        b6 = w * 0.115926;
        // 混合極細微的高頻空氣感讓細雨聽起來清澈自然，不悶成低頻底噪
        data[i] = Math.max(-1, Math.min(1, pink * 0.78 + w * 0.14));
      }
    } else if (mode === 'rain-warm') {
      let last = 0;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.06 * w) / 1.06;
        lp = lp * 0.84 + last * 0.16;
        data[i] = Math.max(-1, Math.min(1, lp * 2.2));
      }
    } else {
      // 柔和黑膠暖感：極低底噪加上偶發微粒感，不刺耳
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.03 * w) / 1.03;
        let sample = last * 0.55;
        if (Math.random() < 0.00028) {
          sample += (Math.random() * 2 - 1) * 0.24;
        }
        data[i] = Math.max(-1, Math.min(1, sample));
      }
    }
    // 首尾等功率平滑淡接，循環時完全無接縫爆音
    for (let i = 0; i < fadeLen; i++) {
      const a = i / fadeLen;
      const wIn = Math.sin(a * Math.PI * 0.5);
      const wOut = Math.cos(a * Math.PI * 0.5);
      const tailIdx = len - fadeLen + i;
      data[i] = data[i] * wIn + data[tailIdx] * wOut;
    }
  }
  return buf;
}

function lofiGetCachedStereoLoop(ctx, durationSec, mode) {
  if (lofiLoopBufCache[mode]) return lofiLoopBufCache[mode];
  const buf = lofiCreateStereoLoopBuffer(ctx, durationSec, mode);
  lofiLoopBufCache[mode] = buf;
  return buf;
}

function lofiInitPianoWaves(ctx) {
  if (lofiPianoBodyWave) return;
  try {
    // 原聲鋼琴擊弦 1/7 弦長物理泛音分布（第 7 泛音自然偏弱），搭配動態濾波即可呈現真實鋼琴擊弦與延音
    const bodyReal = new Float32Array(15);
    const bodyImag = new Float32Array([
      0, 1.0, 0.62, 0.42, 0.28, 0.19, 0.13, 0.04, 0.08, 0.055, 0.036, 0.024, 0.015, 0.01, 0.006
    ]);
    lofiPianoBodyWave = ctx.createPeriodicWave(bodyReal, bodyImag, { disableNormalization: false });
  } catch (e) {
    lofiPianoBodyWave = null;
  }
}

function lofiAutoDisconnect(sourceNode, nodes) {
  if (!sourceNode || !nodes || !nodes.length) return;
  sourceNode.onended = () => {
    for (let i = 0; i < nodes.length; i++) {
      try { nodes[i].disconnect(); } catch (e) {}
    }
  };
}

function lofiRouteNode(node, pan, reverbSendAmt, delaySendAmt) {
  if (!lofiCtx || !lofiVoiceBus) return;
  const p = pan || 0;
  if (delaySendAmt && lofiEchoPans.length) {
    const idx = p < -0.1 ? 0 : (p > 0.1 ? 2 : 1);
    node.connect(lofiEchoPans[idx]);
    return;
  }
  if (reverbSendAmt && lofiWetPans.length) {
    const idx = Math.max(0, Math.min(4, Math.round((p + 0.65) / 0.325)));
    node.connect(lofiWetPans[idx]);
    return;
  }
  if (lofiDryPans.length) {
    const idx = Math.max(0, Math.min(4, Math.round((p + 0.65) / 0.325)));
    node.connect(lofiDryPans[idx]);
    return;
  }
  node.connect(lofiVoiceBus);
}

// ===== 音色 1：暖陽 Lo-Fi 電鋼琴 (Vintage Rhodes) =====
function lofiPlayRhodes(ctx, midi, time, dur, peakGain, pan, useDelay) {
  const freq = lofiMidi(midi);
  const out = ctx.createGain();
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(Math.min(5200, freq * 5.2), time);
  filt.frequency.exponentialRampToValueAtTime(Math.max(600, freq * 1.9), time + 0.24);
  filt.Q.setValueAtTime(0.7, time);

  // 溫暖基音 + 雙弦微走音厚度
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  osc2.detune.setValueAtTime(3.2, time);
  const osc2G = ctx.createGain();
  osc2G.gain.setValueAtTime(0.24, time);

  // Rhodes 標誌性音叉鐘聲泛音（快速閃過）
  const tine = ctx.createOscillator();
  tine.type = 'sine';
  tine.frequency.setValueAtTime(freq * 4, time);
  const tineG = ctx.createGain();
  tineG.gain.setValueAtTime(0.0001, time);
  tineG.gain.linearRampToValueAtTime(0.18, time + 0.006);
  tineG.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

  out.gain.setValueAtTime(0.0001, time);
  out.gain.linearRampToValueAtTime(peakGain, time + 0.012);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakGain * 0.42), time + Math.min(0.45, dur * 0.4));
  out.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc1.connect(filt);
  osc2.connect(osc2G);
  osc2G.connect(filt);
  tine.connect(tineG);
  tineG.connect(filt);
  filt.connect(out);
  lofiRouteNode(out, pan || 0, 0.28, useDelay ? 0.35 : 0);

  osc1.start(time);
  osc2.start(time);
  tine.start(time);
  osc1.stop(time + dur + 0.05);
  osc2.stop(time + dur + 0.05);
  tine.stop(time + 0.18);
  lofiAutoDisconnect(osc1, [osc1, osc2, osc2G, tine, tineG, filt, out]);
}

function lofiPlayWarmBass(ctx, midi, time, dur, amp) {
  const freq = lofiMidi(midi);
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);

  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(320, time);
  filt.frequency.exponentialRampToValueAtTime(175, time + Math.min(0.25, dur));

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.28, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(amp || 0.22, time + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc1.connect(filt);
  osc2.connect(g2);
  g2.connect(filt);
  filt.connect(gain);
  lofiRouteNode(gain, 0, 0.04, 0);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + dur + 0.05);
  osc2.stop(time + dur + 0.05);
  lofiAutoDisconnect(osc1, [osc1, osc2, g2, filt, gain]);
}

function lofiPlayKick(ctx, time, scale) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(128, time);
  osc.frequency.exponentialRampToValueAtTime(43, time + 0.11);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.26 * (scale || 1), time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
  osc.connect(gain);
  lofiRouteNode(gain, 0, 0, 0);
  osc.start(time);
  osc.stop(time + 0.24);
  lofiAutoDisconnect(osc, [osc, gain]);
}

function lofiPlaySnare(ctx, time, scale) {
  if (!lofiShortNoiseBuf) return;
  const s = scale || 1;
  // 清脆木質邊擊音頭 + 柔和濾波雜訊響弦
  const body = ctx.createOscillator();
  const bodyG = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(225, time);
  body.frequency.exponentialRampToValueAtTime(135, time + 0.06);
  bodyG.gain.setValueAtTime(0.0001, time);
  bodyG.gain.linearRampToValueAtTime(0.095 * s, time + 0.004);
  bodyG.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
  body.connect(bodyG);
  lofiRouteNode(bodyG, -0.06, 0.16, 0);
  body.start(time);
  body.stop(time + 0.09);

  const src = ctx.createBufferSource();
  src.buffer = lofiShortNoiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(1850, time);
  filt.Q.setValueAtTime(1.1, time);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.14 * s, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
  src.connect(filt);
  filt.connect(gain);
  lofiRouteNode(gain, -0.06, 0.18, 0);
  src.start(time, Math.random() * 0.7, 0.15);
  lofiAutoDisconnect(src, [body, bodyG, src, filt, gain]);
}

function lofiPlayHat(ctx, time, accent, open, scale) {
  if (!lofiShortNoiseBuf) return;
  const dur = open ? 0.16 : 0.042;
  const src = ctx.createBufferSource();
  src.buffer = lofiShortNoiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = 'highpass';
  filt.frequency.setValueAtTime(open ? 5600 : 6400, time);
  const gain = ctx.createGain();
  const amp = (open ? 0.042 : (accent ? 0.042 : 0.022)) * (scale || 1);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(amp, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(filt);
  filt.connect(gain);
  lofiRouteNode(gain, 0.18, 0, 0);
  src.start(time, Math.random() * 0.7, dur + 0.02);
  lofiAutoDisconnect(src, [src, filt, gain]);
}

// ===== 音色 2：深夜爵士三重奏（行走低音提琴 + 爵士搖擺銅鈸 + 刷鼓 + 鐵琴） =====
function lofiPlayUprightBass(ctx, midi, time, dur, vel) {
  const freq = lofiMidi(midi);
  const v = vel || 0.75;
  const out = ctx.createGain();
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(720, time);
  filt.frequency.exponentialRampToValueAtTime(165, time + 0.11);
  filt.Q.setValueAtTime(1.2, time);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'sawtooth';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);
  const sawG = ctx.createGain();
  sawG.gain.setValueAtTime(0.32, time);

  // 原聲低音提琴手指撥弦木質瞬態
  if (lofiShortNoiseBuf) {
    const pluck = ctx.createBufferSource();
    pluck.buffer = lofiShortNoiseBuf;
    const pFilt = ctx.createBiquadFilter();
    pFilt.type = 'bandpass';
    pFilt.frequency.setValueAtTime(520, time);
    pFilt.Q.setValueAtTime(2.0, time);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, time);
    pGain.gain.linearRampToValueAtTime(0.28 * v, time + 0.003);
    pGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.025);
    pluck.connect(pFilt);
    pFilt.connect(pGain);
    pGain.connect(out);
    pluck.start(time, Math.random() * 0.7, 0.03);
  }

  out.gain.setValueAtTime(0.0001, time);
  out.gain.linearRampToValueAtTime(0.26 * v, time + 0.008);
  out.gain.exponentialRampToValueAtTime(0.11 * v, time + 0.16);
  out.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc1.connect(filt);
  osc2.connect(sawG);
  sawG.connect(filt);
  filt.connect(out);
  lofiRouteNode(out, -0.16, 0.14, 0);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + dur + 0.05);
  osc2.stop(time + dur + 0.05);
  lofiAutoDisconnect(osc1, [osc1, osc2, sawG, filt, out]);
}

function lofiPlayJazzRide(ctx, time, accent) {
  if (!lofiShortNoiseBuf) return;
  const dur = accent ? 0.34 : 0.2;
  const amp = accent ? 0.032 : 0.019;

  // 爵士 Ride 銅鈸金屬清脆叮聲（2 組金屬泛音 + 高頻氣音延展，輕量低耗能）
  const pingMix = ctx.createGain();
  const cleanup = [pingMix];
  [3380, 5120].forEach((f, idx) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f + (Math.random() - 0.5) * 40, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp * (idx === 0 ? 0.4 : 0.26), time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.65);
    o.connect(g);
    g.connect(pingMix);
    o.start(time);
    o.stop(time + dur + 0.02);
    cleanup.push(o, g);
  });

  const src = ctx.createBufferSource();
  src.buffer = lofiShortNoiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(accent ? 7400 : 8100, time);
  hp.Q.setValueAtTime(1.1, time);
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.0001, time);
  ng.gain.linearRampToValueAtTime(amp * 1.15, time + 0.004);
  ng.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(hp);
  hp.connect(ng);
  ng.connect(pingMix);
  src.start(time, Math.random() * 0.7, dur + 0.03);
  cleanup.push(src, hp, ng);

  lofiRouteNode(pingMix, 0.3, 0.22, 0);
  lofiAutoDisconnect(src, cleanup);
}

function lofiPlayJazzBrush(ctx, time) {
  if (!lofiShortNoiseBuf) return;
  const dur = 0.22;
  const src = ctx.createBufferSource();
  src.buffer = lofiShortNoiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1750, time);
  bp.frequency.exponentialRampToValueAtTime(3400, time + dur);
  bp.Q.setValueAtTime(0.9, time);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.095, time + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(bp);
  bp.connect(gain);
  lofiRouteNode(gain, -0.2, 0.24, 0);
  src.start(time, Math.random() * 0.7, dur + 0.03);
  lofiAutoDisconnect(src, [src, bp, gain]);
}

function lofiPlayVibes(ctx, midi, time, dur, vel, pan) {
  const freq = lofiMidi(midi);
  const v = vel || 0.55;
  const tremGain = ctx.createGain();
  tremGain.gain.setValueAtTime(1.0, time);
  const out = ctx.createGain();

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);

  // 爵士鐵琴柔和 4 倍泛音槌擊聲
  const mallet = ctx.createOscillator();
  mallet.type = 'sine';
  mallet.frequency.setValueAtTime(freq * 4, time);
  const mGain = ctx.createGain();
  mGain.gain.setValueAtTime(0.0001, time);
  mGain.gain.linearRampToValueAtTime(0.11 * v, time + 0.004);
  mGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

  // 經典鐵琴 5Hz 溫柔馬達顫音（獨立於包絡，收尾完全歸零無雜音）
  const tremDepth = ctx.createGain();
  tremDepth.gain.setValueAtTime(0.18, time);
  const tremLfo = ctx.createOscillator();
  tremLfo.type = 'sine';
  tremLfo.frequency.setValueAtTime(5.1, time);
  tremLfo.connect(tremDepth);
  tremDepth.connect(tremGain.gain);

  out.gain.setValueAtTime(0.0001, time);
  out.gain.linearRampToValueAtTime(0.098 * v, time + 0.006);
  out.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  osc.connect(tremGain);
  tremGain.connect(out);
  mallet.connect(mGain);
  mGain.connect(out);
  lofiRouteNode(out, pan || 0.2, 0.45, 0.14);

  osc.start(time);
  mallet.start(time);
  tremLfo.start(time);
  osc.stop(time + dur + 0.05);
  mallet.stop(time + 0.08);
  tremLfo.stop(time + dur + 0.05);
  lofiAutoDisconnect(osc, [osc, tremGain, tremDepth, tremLfo, mallet, mGain, out]);
}

// ===== 音色 3：物理擬真原聲鋼琴 (Acoustic Felt / Grand Piano，輕量高音質版) =====
function lofiPlayAcousticPiano(ctx, midi, startTime, dur, vel, darkMode) {
  const time = Math.max(ctx.currentTime + 0.001, startTime);
  const freq = lofiMidi(midi);
  const v = Math.max(0.15, Math.min(1.0, vel || 0.65));
  const pitchDecayFactor = Math.max(0.55, Math.min(1.45, 1.35 - (midi - 40) * 0.016));
  const totalDur = Math.max(0.45, dur * pitchDecayFactor);
  const pan = Math.max(-0.46, Math.min(0.46, (midi - 60) / 34));

  const out = ctx.createGain();
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.Q.setValueAtTime(0.7, time);

  // 擊弦瞬間高頻明亮閃現，150ms 內快速收斂成溫潤琴身共鳴
  const brightScale = darkMode ? 0.58 : 1.0;
  const openCutoff = Math.min(7600, Math.max(920, freq * (4.2 + v * 5.4) * brightScale));
  const midCutoff = Math.min(3400, Math.max(520, freq * 2.25 * brightScale));
  const tailCutoff = Math.min(1800, Math.max(360, freq * 1.28));
  filt.frequency.setValueAtTime(openCutoff, time);
  filt.frequency.exponentialRampToValueAtTime(midCutoff, time + 0.14);
  filt.frequency.exponentialRampToValueAtTime(tailCutoff, time + totalDur * 0.85);

  // 雙弦微走音（±1.2 cents）呈現真實鋼琴多弦同音共鳴厚度
  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  if (lofiPianoBodyWave) {
    oscA.setPeriodicWave(lofiPianoBodyWave);
    oscB.setPeriodicWave(lofiPianoBodyWave);
  } else {
    oscA.type = 'triangle';
    oscB.type = 'triangle';
  }
  oscA.frequency.setValueAtTime(freq, time);
  oscB.frequency.setValueAtTime(freq, time);
  oscA.detune.setValueAtTime(-1.2, time);
  oscB.detune.setValueAtTime(1.4, time);

  const cleanup = [oscA, oscB, filt, out];

  // 重音與主旋律補上極短羊毛琴槌敲擊木質瞬態（兼顧真實手感與低 CPU 負擔）
  if (lofiShortNoiseBuf && !darkMode && v >= 0.54) {
    const hammer = ctx.createBufferSource();
    hammer.buffer = lofiShortNoiseBuf;
    const hFilt = ctx.createBiquadFilter();
    hFilt.type = 'bandpass';
    hFilt.frequency.setValueAtTime(Math.min(3200, Math.max(650, freq * 3.1)), time);
    hFilt.Q.setValueAtTime(1.4, time);
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.0001, time);
    hGain.gain.linearRampToValueAtTime(0.13 * v, time + 0.0025);
    hGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.017);
    hammer.connect(hFilt);
    hFilt.connect(hGain);
    hGain.connect(out);
    hammer.start(time, Math.random() * 0.7, 0.022);
    cleanup.push(hammer, hFilt, hGain);
  }

  // 兩段式鋼琴振幅包絡：3.5ms 瞬發敲擊 → 初始能量快速跌落 → 踏板延音溫潤消散
  const peakAmp = (darkMode ? 0.088 : 0.14) * v;
  const stage1Time = Math.min(0.26, totalDur * 0.25);
  out.gain.setValueAtTime(0.0001, time);
  out.gain.linearRampToValueAtTime(peakAmp, time + 0.0035);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakAmp * 0.44), time + stage1Time);
  out.gain.exponentialRampToValueAtTime(0.0001, time + totalDur);

  oscA.connect(filt);
  oscB.connect(filt);
  filt.connect(out);

  lofiRouteNode(out, pan, darkMode ? 0.34 : 0.42, 0);

  oscA.start(time);
  oscB.start(time);
  oscA.stop(time + totalDur + 0.05);
  oscB.stop(time + totalDur + 0.05);
  lofiAutoDisconnect(oscA, cleanup);
}

// ===== 音色 4：多層立體聲真實雨聲與隨機雨滴（葉片細雨 + 水滴氣泡音 + 窗台輕敲） =====
function lofiSpawnRainDrop(ctx, time, type) {
  const pan = (Math.random() * 1.6) - 0.8;
  if (type === 'plip') {
    const f0 = 880 + Math.random() * 1450;
    const dur = 0.018 + Math.random() * 0.015;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(f0 * (1.6 + Math.random() * 0.45), time + dur);
    const g = ctx.createGain();
    const amp = 0.006 + Math.random() * 0.011;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.0025);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    lofiRouteNode(g, pan, 0.34, 0);
    osc.start(time);
    osc.stop(time + dur + 0.015);
    lofiAutoDisconnect(osc, [osc, g]);
    return;
  }

  if (!lofiShortNoiseBuf) return;
  const src = ctx.createBufferSource();
  src.buffer = lofiShortNoiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  const g = ctx.createGain();

  if (type === 'tap') {
    const dur = 0.022 + Math.random() * 0.024;
    bp.frequency.setValueAtTime(520 + Math.random() * 820, time);
    bp.Q.setValueAtTime(2.0 + Math.random() * 1.4, time);
    const amp = 0.16 + Math.random() * 0.2;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(bp);
    bp.connect(g);
    lofiRouteNode(g, pan, 0, 0);
    src.start(time, Math.random() * 0.8, dur + 0.02);
    lofiAutoDisconnect(src, [src, bp, g]);
  } else {
    const dur = 0.011 + Math.random() * 0.022;
    bp.frequency.setValueAtTime(2300 + Math.random() * 4900, time);
    bp.Q.setValueAtTime(1.8 + Math.random() * 2.0, time);
    const amp = 0.09 + Math.random() * 0.16;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.0015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(bp);
    bp.connect(g);
    lofiRouteNode(g, pan, 0, 0);
    src.start(time, Math.random() * 0.8, dur + 0.015);
    lofiAutoDisconnect(src, [src, bp, g]);
  }
}

// ===== 真實取樣音源庫 (danigb/smplr，支援 CacheStorage 本機離線快取；載入失敗自動降級合成器) =====
async function loadSmplrModule() {
  if (lofiSmplrMod) return lofiSmplrMod;
  const urls = [
    'https://cdn.jsdelivr.net/npm/smplr@1/dist/index.mjs',
    'https://unpkg.com/smplr@1/dist/index.mjs'
  ];
  for (let i = 0; i < urls.length; i++) {
    try {
      const mod = await import(urls[i]);
      if (mod && (mod.SplendidGrandPiano || mod.Soundfont)) {
        lofiSmplrMod = mod;
        try {
          if (typeof mod.CacheStorage === 'function' && typeof caches !== 'undefined') {
            lofiSmplrStorage = mod.CacheStorage('cpe-smplr-v1');
          }
        } catch (e) {
          lofiSmplrStorage = null;
        }
        return lofiSmplrMod;
      }
    } catch (e) {}
  }
  return null;
}

function getSmplrBus(key, gainVal, wetSend) {
  if (!lofiCtx || !lofiToneFilter) return null;
  if (lofiSmplrBuses[key]) return lofiSmplrBuses[key];
  const bus = lofiCtx.createGain();
  bus.gain.setValueAtTime(gainVal || 0.7, lofiCtx.currentTime);
  bus.connect(lofiToneFilter);
  if (wetSend && lofiReverb) {
    const revSend = lofiCtx.createGain();
    revSend.gain.setValueAtTime(wetSend, lofiCtx.currentTime);
    bus.connect(revSend);
    revSend.connect(lofiReverb);
  }
  lofiSmplrBuses[key] = bus;
  return bus;
}

function stopAllSmplrVoices() {
  Object.keys(lofiSmplrInsts).forEach(k => {
    const inst = lofiSmplrInsts[k];
    if (inst && typeof inst.stop === 'function') {
      try { inst.stop(); } catch (e) {}
    }
  });
}

async function ensureSmplrForPreset(presetId, gen) {
  if (!lofiCtx || presetId === 'rain') return;
  const need = presetId === 'piano'
    ? ['piano']
    : (presetId === 'night' ? ['piano', 'bass', 'vibes'] : ['ep', 'bass']);
  const missing = need.filter(k => !lofiSmplrInsts[k]);
  if (!missing.length) return;

  lofiSmplrLoading = true;
  updateLofiUi();
  try {
    const mod = await loadSmplrModule();
    if (!mod || gen !== lofiSwitchGen || !lofiCtx) return;
    const storageOpt = lofiSmplrStorage ? { storage: lofiSmplrStorage } : {};

    const tasks = missing.map(async key => {
      if (lofiSmplrInsts[key]) return;
      let inst = null;
      if (key === 'piano' && mod.SplendidGrandPiano) {
        const dest = getSmplrBus('piano', 0.62, 0.28);
        inst = mod.SplendidGrandPiano(lofiCtx, Object.assign({ destination: dest, volume: 96, decayTime: 0.52 }, storageOpt));
      } else if (key === 'ep' && mod.Soundfont) {
        const dest = getSmplrBus('ep', 0.56, 0.22);
        inst = mod.Soundfont(lofiCtx, Object.assign({ instrument: 'electric_piano_1', kit: 'FluidR3_GM', destination: dest, volume: 96 }, storageOpt));
      } else if (key === 'bass' && mod.Soundfont) {
        const dest = getSmplrBus('bass', 0.66, 0.06);
        inst = mod.Soundfont(lofiCtx, Object.assign({ instrument: 'acoustic_bass', kit: 'FluidR3_GM', destination: dest, volume: 96 }, storageOpt));
      } else if (key === 'vibes' && mod.Soundfont) {
        const dest = getSmplrBus('vibes', 0.48, 0.34);
        inst = mod.Soundfont(lofiCtx, Object.assign({ instrument: 'vibraphone', kit: 'FluidR3_GM', destination: dest, volume: 90 }, storageOpt));
      }
      if (!inst) return;
      const readyPromise = inst.ready || inst.load;
      if (readyPromise && typeof readyPromise.then === 'function') {
        await Promise.race([
          readyPromise,
          new Promise((_, rej) => setTimeout(() => rej(new Error('smplr timeout')), 12000))
        ]);
      }
      lofiSmplrInsts[key] = inst;
    });
    await Promise.allSettled(tasks);
  } catch (e) {
    // 離線或 CDN 無法存取時靜默降級為內建合成器
  } finally {
    if (gen === lofiSwitchGen) {
      lofiSmplrLoading = false;
      updateLofiUi();
    }
  }
}

function lofiPlaySampledPiano(ctx, midi, time, dur, vel, darkMode) {
  const inst = lofiSmplrInsts.piano;
  if (inst && typeof inst.start === 'function') {
    const t = Math.max(ctx.currentTime + 0.002, time);
    const vMidi = Math.max(18, Math.min(115, Math.round((vel || 0.62) * (darkMode ? 84 : 108))));
    try {
      inst.start({ note: midi, time: t, duration: Math.max(0.25, dur), velocity: vMidi });
      return;
    } catch (e) {}
  }
  lofiPlayAcousticPiano(ctx, midi, time, dur, vel, darkMode);
}

function lofiPlaySampledRhodes(ctx, midi, time, dur, vel, pan, useDelay) {
  const inst = lofiSmplrInsts.ep;
  if (inst && typeof inst.start === 'function') {
    const t = Math.max(ctx.currentTime + 0.002, time);
    const vMidi = Math.max(20, Math.min(112, Math.round((vel || 0.55) * 105)));
    try {
      inst.start({ note: midi, time: t, duration: Math.max(0.25, dur), velocity: vMidi });
      return;
    } catch (e) {}
  }
  lofiPlayRhodes(ctx, midi, time, dur, (vel || 0.5) * 0.09, pan, useDelay);
}

function lofiPlaySampledBass(ctx, midi, time, dur, vel, isJazz) {
  const inst = lofiSmplrInsts.bass;
  if (inst && typeof inst.start === 'function') {
    const t = Math.max(ctx.currentTime + 0.002, time);
    const vMidi = Math.max(24, Math.min(115, Math.round((vel || 0.72) * 106)));
    try {
      inst.start({ note: midi, time: t, duration: Math.max(0.2, dur), velocity: vMidi });
      return;
    } catch (e) {}
  }
  if (isJazz) lofiPlayUprightBass(ctx, midi, time, dur, vel);
  else lofiPlayWarmBass(ctx, midi, time, dur, (vel || 0.7) * 0.25);
}

function lofiPlaySampledVibes(ctx, midi, time, dur, vel, pan) {
  const inst = lofiSmplrInsts.vibes;
  if (inst && typeof inst.start === 'function') {
    const t = Math.max(ctx.currentTime + 0.002, time);
    const vMidi = Math.max(20, Math.min(108, Math.round((vel || 0.55) * 102)));
    try {
      inst.start({ note: midi, time: t, duration: Math.max(0.3, dur), velocity: vMidi });
      return;
    } catch (e) {}
  }
  lofiPlayVibes(ctx, midi, time, dur, vel, pan);
}

function lofiScheduleStep(step, time) {
  if (!lofiCtx) return;
  const preset = getCurrentLofiPreset();
  const stepDur = 60 / preset.bpm / 4;
  const beatDur = stepDur * 4;

  if (preset.mode === 'rain') {
    // 每個時間切片（約 0.25s）撒入 2~3 顆立體聲隨機雨滴；降低正弦水滴音比例讓雨聲更像真實窗外自然細雨
    const dropCount = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < dropCount; i++) {
      const dt = Math.random() * stepDur;
      const r = Math.random();
      const type = r < 0.74 ? 'patter' : (r < 0.80 ? 'plip' : 'tap');
      lofiSpawnRainDrop(lofiCtx, time + dt, type);
    }
    lofiRainSwellCountdown -= 1;
    if (lofiRainSwellCountdown <= 0) {
      lofiRainSwellCountdown = 28 + Math.floor(Math.random() * 24);
      if (lofiRainBedFilter && lofiRainDrizzleGain) {
        const peakFreq = 7200 + Math.random() * 2200;
        lofiRainBedFilter.frequency.setTargetAtTime(peakFreq, time, 1.1);
        lofiRainBedFilter.frequency.setTargetAtTime(6400, time + 2.8, 1.6);
        lofiRainDrizzleGain.gain.setTargetAtTime(0.16, time, 0.9);
        lofiRainDrizzleGain.gain.setTargetAtTime(0.095, time + 2.8, 1.5);
      }
    }
    return;
  }

  const barCount = preset.bars.length;
  const barIdx = Math.floor(step / 16) % barCount;
  const beatStep = step % 16;
  const bar = preset.bars[barIdx];
  if (!bar) return;

  if (preset.mode === 'piano') {
    // 真實 Steinway 平台鋼琴 16 小節完整抒情獨奏（細微真人彈性速度與踏板延音）
    if (beatStep % 2 === 0) {
      const lhIdx = beatStep / 2;
      const midi = bar.lh[lhIdx];
      if (midi !== undefined) {
        const rubato = (Math.random() - 0.5) * 0.014;
        const lhVel = lhIdx === 0 ? 0.62 : (lhIdx === 4 ? 0.52 : 0.42);
        const lhDur = lhIdx === 0 ? stepDur * 14.5 : stepDur * 8.5;
        lofiPlaySampledPiano(lofiCtx, midi, time + rubato, lhDur, lhVel, false);
      }
    }
    const octLift = (lofiLoopCount % 2 === 1 && barIdx >= 8) ? 12 : 0;
    bar.rh.forEach(ev => {
      if (ev[0] !== beatStep) return;
      const notes = ev[1];
      const baseVel = ev[2] * (octLift ? 0.88 : 1.0);
      const dur = stepDur * ev[3];
      notes.forEach((n, idx) => {
        const roll = idx * 0.024 + (Math.random() - 0.5) * 0.01;
        lofiPlaySampledPiano(lofiCtx, n + (idx === 0 ? octLift : 0), time + roll, dur, baseVel * (idx === 0 ? 1 : 0.78), false);
      });
    });
    return;
  }

  if (preset.mode === 'night') {
    // 深夜爵士三重奏：真實行走低音提琴 + 真實 Steinway 爵士伴奏 + 真實鐵琴抒情完整樂句 + 搖擺刷鼓
    if (beatStep % 4 === 0) {
      const beatNum = beatStep / 4;
      const walkMidi = bar.walk[beatNum];
      if (walkMidi !== undefined) {
        lofiPlaySampledBass(lofiCtx, walkMidi, time, beatDur * 0.96, beatNum === 0 ? 0.82 : 0.68, true);
      }
      lofiPlayJazzRide(lofiCtx, time, beatNum === 0 || beatNum === 2);
      if (beatNum === 1 || beatNum === 3) {
        lofiPlayJazzRide(lofiCtx, time + beatDur * 0.66, false);
        lofiPlayJazzBrush(lofiCtx, time);
      }
    }
    if (beatStep === 0) {
      bar.comp.forEach((m, idx) => {
        lofiPlaySampledPiano(lofiCtx, m, time + idx * 0.03, beatDur * 2.2, 0.5, true);
      });
    } else if (beatStep === 4 && (barIdx % 2 === 0 || lofiLoopCount % 2 === 1)) {
      const compTime = time + beatDur * 0.66;
      bar.comp.forEach((m, idx) => {
        lofiPlaySampledPiano(lofiCtx, m, compTime + idx * 0.02, beatDur * 1.45, 0.4, true);
      });
    }
    if (bar.mel) {
      bar.mel.forEach(ev => {
        if (ev[0] !== beatStep) return;
        const swingOff = (beatStep % 4 === 2) ? stepDur * 0.24 : 0;
        lofiPlaySampledVibes(lofiCtx, ev[1], time + swingOff, stepDur * ev[3] * 1.15, ev[2], 0.2);
      });
    }
    return;
  }

  // 暖陽 Lo-Fi：真實取樣 Fender Rhodes + 原聲溫暖低音 + 8 小節日系咖啡廳完整編曲 + 柔和 Boom-Bap
  if (beatStep === 0) {
    const chordDur = bar.notes2 ? stepDur * 7.8 : stepDur * 14.2;
    bar.notes.forEach((m, idx) => {
      const pan = -0.22 + idx * 0.11;
      lofiPlaySampledRhodes(lofiCtx, m, time + idx * 0.026, chordDur, 0.5, pan, false);
    });
    lofiPlaySampledBass(lofiCtx, bar.bass, time, stepDur * 6.8, 0.72, false);
  } else if (beatStep === 7) {
    lofiPlaySampledBass(lofiCtx, bar.bass2 || bar.bass, time + 0.01, stepDur * 3.0, 0.54, false);
  } else if (beatStep === 8 && bar.notes2) {
    bar.notes2.forEach((m, idx) => {
      const pan = -0.18 + idx * 0.12;
      lofiPlaySampledRhodes(lofiCtx, m, time + idx * 0.024, stepDur * 7.5, 0.48, pan, false);
    });
  } else if (beatStep === 10) {
    lofiPlaySampledBass(lofiCtx, bar.bass2 || bar.bass, time, stepDur * 5.4, 0.66, false);
  }

  if (bar.mel) {
    bar.mel.forEach(ev => {
      if (ev[0] !== beatStep) return;
      const swingOff = (beatStep % 4 === 2) ? 0.016 : 0;
      lofiPlaySampledRhodes(lofiCtx, ev[1], time + swingOff, stepDur * ev[3], ev[2], 0.18, true);
    });
  }

  // 溫柔不刺耳的 Lo-Fi 節拍
  if (beatStep === 0 || beatStep === 10) lofiPlayKick(lofiCtx, time, 0.78);
  if (beatStep === 7 && (barIdx % 2 === 1)) lofiPlayKick(lofiCtx, time + 0.01, 0.45);
  if (beatStep === 4 || beatStep === 12) lofiPlaySnare(lofiCtx, time, 0.72);
  if (beatStep % 2 === 0) {
    const swing = (beatStep % 4 === 2) ? 0.016 : 0;
    const isOpen = beatStep === 14 && barIdx % 2 === 1;
    lofiPlayHat(lofiCtx, time + swing, beatStep % 4 === 0, isOpen, 0.68);
  }
}

function lofiSchedulerTick() {
  if (!lofiCtx || !lofiPlaying) return;
  const preset = getCurrentLofiPreset();
  const stepDur = 60 / preset.bpm / 4;
  const totalSteps = preset.bars.length ? preset.bars.length * 16 : 64;
  // 若分頁長時間休眠導致排程落後超過 0.5 秒才重對齊，一般操作微卡頓由 0.45 秒預讀緩衝吸收
  if (lofiNextStepTime < lofiCtx.currentTime - 0.5) {
    lofiNextStepTime = lofiCtx.currentTime + 0.06;
  }
  while (lofiNextStepTime < lofiCtx.currentTime + 0.45) {
    lofiScheduleStep(lofiStepIndex, lofiNextStepTime);
    lofiNextStepTime += stepDur;
    lofiStepIndex = (lofiStepIndex + 1) % totalSteps;
    if (lofiStepIndex === 0) lofiLoopCount += 1;
  }
}

function stopLofiAmbientLayers() {
  lofiAmbientSources.forEach(s => {
    try { s.stop(); } catch (e) {}
    try { s.disconnect(); } catch (e) {}
  });
  lofiAmbientNodes.forEach(n => {
    try { n.disconnect(); } catch (e) {}
  });
  lofiAmbientSources = [];
  lofiAmbientNodes = [];
  lofiRainBedFilter = null;
  lofiRainDrizzleGain = null;
}

function resetLofiVoiceBus() {
  if (!lofiCtx || !lofiToneFilter) return;
  const now = lofiCtx.currentTime;
  const oldPans = lofiDryPans.concat(lofiWetPans, lofiEchoPans);
  const fadeOutBus = oldBus => {
    if (!oldBus) return;
    try {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), now);
      oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.07);
      setTimeout(() => { try { oldBus.disconnect(); } catch (e) {} }, 140);
    } catch (e) {}
  };
  fadeOutBus(lofiVoiceBus);
  fadeOutBus(lofiReverbInBus);
  fadeOutBus(lofiDelayInBus);
  if (oldPans.length) {
    setTimeout(() => {
      oldPans.forEach(p => { try { p.disconnect(); } catch (e) {} });
    }, 150);
  }

  lofiVoiceBus = lofiCtx.createGain();
  lofiVoiceBus.gain.setValueAtTime(0.0001, now);
  lofiVoiceBus.gain.linearRampToValueAtTime(1.0, now + 0.06);
  lofiVoiceBus.connect(lofiToneFilter);

  if (lofiReverb) {
    lofiReverbInBus = lofiCtx.createGain();
    lofiReverbInBus.gain.setValueAtTime(0.0001, now);
    lofiReverbInBus.gain.linearRampToValueAtTime(0.42, now + 0.06);
    lofiReverbInBus.connect(lofiReverb);
  } else {
    lofiReverbInBus = null;
  }

  if (lofiDelayL) {
    lofiDelayInBus = lofiCtx.createGain();
    lofiDelayInBus.gain.setValueAtTime(0.0001, now);
    lofiDelayInBus.gain.linearRampToValueAtTime(0.35, now + 0.06);
    lofiDelayInBus.connect(lofiDelayL);
  } else {
    lofiDelayInBus = null;
  }

  // 共用立體聲聲像匯流排：每顆音符與雨滴零新增 Panner/Send 節點，徹底避免音訊執行緒 GC 卡頓
  const panPositions = [-0.65, -0.28, 0, 0.28, 0.65];
  lofiDryPans = panPositions.map(pos => {
    const p = lofiCreatePanner(lofiCtx, pos);
    p.connect(lofiVoiceBus);
    return p;
  });
  lofiWetPans = panPositions.map(pos => {
    const p = lofiCreatePanner(lofiCtx, pos);
    p.connect(lofiVoiceBus);
    if (lofiReverbInBus) p.connect(lofiReverbInBus);
    return p;
  });
  lofiEchoPans = [-0.25, 0, 0.25].map(pos => {
    const p = lofiCreatePanner(lofiCtx, pos);
    p.connect(lofiVoiceBus);
    if (lofiReverbInBus) p.connect(lofiReverbInBus);
    if (lofiDelayInBus) p.connect(lofiDelayInBus);
    return p;
  });
}

function applyLofiPresetNodes() {
  if (!lofiCtx) return;
  const preset = getCurrentLofiPreset();
  const now = lofiCtx.currentTime;

  resetLofiVoiceBus();
  stopLofiAmbientLayers();

  if (lofiToneFilter) {
    lofiToneFilter.frequency.setTargetAtTime(preset.toneFreq, now, 0.06);
  }
  if (lofiReverbGain) {
    lofiReverbGain.gain.setTargetAtTime(preset.reverbGain, now, 0.08);
  }
  if (lofiDelayL) {
    lofiDelayL.delayTime.setTargetAtTime(preset.delayTime, now, 0.08);
  }
  if (lofiDelayGain) {
    lofiDelayGain.gain.setTargetAtTime(preset.delayGain, now, 0.08);
  }
  if (lofiMasterGain && lofiPlaying) {
    lofiMasterGain.gain.setTargetAtTime(lofiTargetGain(), now, 0.08);
  }

  if (preset.mode === 'rain') {
    // 第一層：立體聲開闊窗外雨幕（快取 6 秒無縫立體聲緩衝，切頻道零重算卡頓）
    const sheetSrc = lofiCtx.createBufferSource();
    sheetSrc.buffer = lofiGetCachedStereoLoop(lofiCtx, 6, 'rain-sheet');
    sheetSrc.loop = true;

    const hp = lofiCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(175, now);

    const midScoop = lofiCtx.createBiquadFilter();
    midScoop.type = 'peaking';
    midScoop.frequency.setValueAtTime(1180, now);
    midScoop.Q.setValueAtTime(0.75, now);
    midScoop.gain.setValueAtTime(-7.5, now);

    const airShelf = lofiCtx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.setValueAtTime(4200, now);
    airShelf.gain.setValueAtTime(2.6, now);

    const lp = lofiCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(6600, now);
    lofiRainBedFilter = lp;

    const sheetGain = lofiCtx.createGain();
    sheetGain.gain.setValueAtTime(0.0001, now);
    sheetGain.gain.setTargetAtTime(0.17, now, 0.35);

    // 緩慢風勢呼吸調變（獨立增益節點，12 秒週期自然起伏）
    const windMod = lofiCtx.createGain();
    windMod.gain.setValueAtTime(1.0, now);
    const windLfo = lofiCtx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.082, now);
    const windDepth = lofiCtx.createGain();
    windDepth.gain.setValueAtTime(0.16, now);
    windLfo.connect(windDepth);
    windDepth.connect(windMod.gain);

    sheetSrc.connect(hp);
    hp.connect(midScoop);
    midScoop.connect(airShelf);
    airShelf.connect(lp);
    lp.connect(sheetGain);
    sheetGain.connect(windMod);
    windMod.connect(lofiVoiceBus);

    // 第二層：室內聽見窗外雨景的柔和低頻包圍感（快取重用）
    const warmSrc = lofiCtx.createBufferSource();
    warmSrc.buffer = lofiGetCachedStereoLoop(lofiCtx, 5, 'rain-warm');
    warmSrc.loop = true;
    const warmBp = lofiCtx.createBiquadFilter();
    warmBp.type = 'bandpass';
    warmBp.frequency.setValueAtTime(380, now);
    warmBp.Q.setValueAtTime(0.65, now);
    const warmGain = lofiCtx.createGain();
    warmGain.gain.setValueAtTime(0.0001, now);
    warmGain.gain.setTargetAtTime(0.15, now, 0.4);
    warmSrc.connect(warmBp);
    warmBp.connect(warmGain);
    warmGain.connect(lofiVoiceBus);

    // 第三層：樹梢與雨棚的細密高頻雨霧層
    const drizzleBp = lofiCtx.createBiquadFilter();
    drizzleBp.type = 'bandpass';
    drizzleBp.frequency.setValueAtTime(4400, now);
    drizzleBp.Q.setValueAtTime(0.6, now);
    const drizzleGain = lofiCtx.createGain();
    drizzleGain.gain.setValueAtTime(0.0001, now);
    drizzleGain.gain.setTargetAtTime(0.085, now, 0.35);
    lofiRainDrizzleGain = drizzleGain;
    sheetSrc.connect(drizzleBp);
    drizzleBp.connect(drizzleGain);
    drizzleGain.connect(lofiVoiceBus);

    sheetSrc.start(now);
    warmSrc.start(now);
    windLfo.start(now);

    lofiAmbientSources.push(sheetSrc, warmSrc, windLfo);
    lofiAmbientNodes.push(hp, midScoop, airShelf, lp, sheetGain, windMod, windDepth, warmBp, warmGain, drizzleBp, drizzleGain);
    lofiRainSwellCountdown = 18;
    return;
  }

  if (preset.mode === 'lofi') {
    // 暖陽 Lo-Fi 保留極輕微黑膠暖度（快取重用）
    const vinylSrc = lofiCtx.createBufferSource();
    vinylSrc.buffer = lofiGetCachedStereoLoop(lofiCtx, 4, 'vinyl');
    vinylSrc.loop = true;
    const bp = lofiCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.Q.setValueAtTime(0.7, now);
    const vg = lofiCtx.createGain();
    vg.gain.setValueAtTime(0.0001, now);
    vg.gain.setTargetAtTime(0.018, now, 0.2);
    vinylSrc.connect(bp);
    bp.connect(vg);
    vg.connect(lofiVoiceBus);
    vinylSrc.start(now);
    lofiAmbientSources.push(vinylSrc);
    lofiAmbientNodes.push(bp, vg);
  }
}

async function startLofiEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    if (typeof showToast === 'function') showToast('此瀏覽器不支援 Web Audio 背景音');
    return false;
  }
  try {
    if (!lofiCtx || lofiCtx.state === 'closed') {
      const preset = getCurrentLofiPreset();
      lofiCtx = new AudioCtx();
      lofiInitPianoWaves(lofiCtx);
      lofiShortNoiseBuf = lofiCreateShortNoiseBuf(lofiCtx);

      lofiMasterGain = lofiCtx.createGain();
      lofiMasterGain.gain.setValueAtTime(0.0001, lofiCtx.currentTime);

      lofiCompressor = lofiCtx.createDynamicsCompressor();
      lofiCompressor.threshold.setValueAtTime(-14, lofiCtx.currentTime);
      lofiCompressor.knee.setValueAtTime(18, lofiCtx.currentTime);
      lofiCompressor.ratio.setValueAtTime(3.2, lofiCtx.currentTime);
      lofiCompressor.attack.setValueAtTime(0.008, lofiCtx.currentTime);
      lofiCompressor.release.setValueAtTime(0.18, lofiCtx.currentTime);

      lofiToneFilter = lofiCtx.createBiquadFilter();
      lofiToneFilter.type = 'lowpass';
      lofiToneFilter.frequency.setValueAtTime(preset.toneFreq, lofiCtx.currentTime);

      // 輕量立體聲自然空間殘響（1.35 秒溫潤尾音，較原版省 ~36% 卷積 CPU）
      try {
        lofiReverb = lofiCtx.createConvolver();
        lofiReverb.buffer = lofiCreateReverbIR(lofiCtx, 1.35, 2.5);
        lofiReverbGain = lofiCtx.createGain();
        lofiReverbGain.gain.setValueAtTime(preset.reverbGain, lofiCtx.currentTime);
        lofiReverb.connect(lofiReverbGain);
        lofiReverbGain.connect(lofiToneFilter);
      } catch (e) {
        lofiReverb = null;
        lofiReverbGain = null;
      }

      // 柔和立體聲回音（僅用於 Lo-Fi / 爵士點綴，純鋼琴與雨聲關閉）
      lofiDelayL = lofiCtx.createDelay(1.0);
      lofiDelayL.delayTime.setValueAtTime(preset.delayTime, lofiCtx.currentTime);
      const echoFilter = lofiCtx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.setValueAtTime(1800, lofiCtx.currentTime);
      lofiDelayGain = lofiCtx.createGain();
      lofiDelayGain.gain.setValueAtTime(preset.delayGain, lofiCtx.currentTime);
      const echoOutGain = lofiCtx.createGain();
      echoOutGain.gain.setValueAtTime(0.65, lofiCtx.currentTime);

      lofiDelayL.connect(echoFilter);
      echoFilter.connect(lofiDelayGain);
      lofiDelayGain.connect(lofiDelayL);
      echoFilter.connect(echoOutGain);
      echoOutGain.connect(lofiToneFilter);

      lofiToneFilter.connect(lofiCompressor);
      lofiCompressor.connect(lofiMasterGain);
      lofiMasterGain.connect(lofiCtx.destination);
    }

    if (lofiCtx.state === 'suspended') {
      await lofiCtx.resume();
    }

    const gen = ++lofiSwitchGen;
    lofiPlaying = true;
    stopAllSmplrVoices();
    applyLofiPresetNodes();
    lofiMasterGain.gain.setTargetAtTime(lofiTargetGain(), lofiCtx.currentTime, 0.08);
    if (lofiTimerId) {
      clearInterval(lofiTimerId);
      lofiTimerId = null;
    }

    // 優先載入真實取樣樂器（首次下載並寫入本機 CacheStorage，後續秒開；離線則自動降級內建合成器）
    await ensureSmplrForPreset(lofiPreset, gen);
    if (!lofiPlaying || gen !== lofiSwitchGen) return false;

    lofiStepIndex = 0;
    lofiLoopCount = 0;
    lofiNextStepTime = lofiCtx.currentTime + 0.06;
    lofiSchedulerTick();
    lofiTimerId = setInterval(lofiSchedulerTick, 75);
    return true;
  } catch (e) {
    lofiPlaying = false;
    return false;
  }
}

function stopLofiEngine() {
  lofiSwitchGen += 1;
  lofiPlaying = false;
  lofiSmplrLoading = false;
  if (lofiTimerId) {
    clearInterval(lofiTimerId);
    lofiTimerId = null;
  }
  stopAllSmplrVoices();
  stopLofiAmbientLayers();
  if (lofiCtx && lofiMasterGain) {
    try {
      lofiMasterGain.gain.setTargetAtTime(0.0001, lofiCtx.currentTime, 0.04);
    } catch (e) {}
  }
  if (lofiCtx && lofiCtx.state === 'running') {
    const ctxRef = lofiCtx;
    setTimeout(() => {
      if (!lofiPlaying && ctxRef && ctxRef.state === 'running') {
        ctxRef.suspend().catch(() => {});
      }
    }, 150);
  }
}

async function selectLofiPreset(presetId) {
  if (!LOFI_PRESETS[presetId]) return;
  const changed = lofiPreset !== presetId;
  lofiPreset = presetId;
  lofiEnabled = true;
  saveLofiState();

  if (lofiPlaying && lofiCtx) {
    if (changed) {
      const gen = ++lofiSwitchGen;
      if (lofiTimerId) {
        clearInterval(lofiTimerId);
        lofiTimerId = null;
      }
      stopAllSmplrVoices();
      applyLofiPresetNodes();
      updateLofiUi();
      await ensureSmplrForPreset(presetId, gen);
      if (!lofiPlaying || gen !== lofiSwitchGen) return;
      lofiStepIndex = 0;
      lofiLoopCount = 0;
      lofiNextStepTime = lofiCtx.currentTime + 0.06;
      lofiSchedulerTick();
      lofiTimerId = setInterval(lofiSchedulerTick, 75);
    }
  } else {
    await startLofiEngine();
  }
  updateLofiUi();
  if (lofiPlaying && typeof showToast === 'function') {
    showToast('背景音：' + getCurrentLofiPreset().name);
  }
}

async function toggleLofiMusic() {
  const preset = getCurrentLofiPreset();
  if (!lofiEnabled) {
    lofiEnabled = true;
    saveLofiState();
    await startLofiEngine();
    updateLofiUi();
    if (lofiPlaying && typeof showToast === 'function') {
      showToast('已開啟背景音：' + preset.name);
    }
    return;
  }

  if (!lofiPlaying) {
    await startLofiEngine();
    saveLofiState();
    updateLofiUi();
    if (lofiPlaying && typeof showToast === 'function') {
      showToast('繼續播放：' + preset.name);
    }
    return;
  }

  lofiEnabled = false;
  stopLofiEngine();
  saveLofiState();
  updateLofiUi();
}

function toggleLofiFromPopover() {
  toggleLofiMusic();
}

function turnOffLofiMusic() {
  lofiEnabled = false;
  stopLofiEngine();
  saveLofiState();
  updateLofiUi();
}

function setLofiVolume(val) {
  lofiVolume = clampLofiVol(val);
  saveLofiState();
  if (lofiCtx && lofiMasterGain && lofiPlaying) {
    lofiMasterGain.gain.setTargetAtTime(lofiTargetGain(), lofiCtx.currentTime, 0.03);
  }
  updateLofiUi();
}

// 僅還原狀態與 UI，不自動播放音樂
loadLofiState();
updateLofiUi();

// ===== 頂部列即時時鐘（常駐顯示；hover/點擊顯示日期與星期） =====
const TOP_CLOCK_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
let topClockTickHandle = null;

function pad2(n) {
  return String(n).padStart(2, '0');
}

function renderTopClockNow() {
  const now = new Date();
  const hhmm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const hhmmss = `${hhmm}:${pad2(now.getSeconds())}`;
  const wk = TOP_CLOCK_WEEKDAYS[now.getDay()];
  const fullDate = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 星期${wk}`;
  const tipDate = `${now.getFullYear()}/${pad2(now.getMonth() + 1)}/${pad2(now.getDate())}（${wk}）${hhmm}`;

  const timeEl = document.getElementById('topClockTime');
  if (timeEl && timeEl.textContent !== hhmm) timeEl.textContent = hhmm;

  const btnEl = document.getElementById('topClockBtn');
  if (btnEl && btnEl.title !== tipDate) btnEl.title = tipDate;

  const popEl = document.getElementById('topClockPop');
  if (popEl && !popEl.hidden) {
    const popTime = document.getElementById('topClockPopTime');
    const popDate = document.getElementById('topClockPopDate');
    if (popTime) popTime.textContent = hhmmss;
    if (popDate) popDate.textContent = fullDate;
  }
}

function scheduleTopClockTick() {
  if (topClockTickHandle) {
    clearTimeout(topClockTickHandle);
    topClockTickHandle = null;
  }
  const popEl = document.getElementById('topClockPop');
  const popOpen = !!(popEl && !popEl.hidden);
  const now = new Date();
  const delay = popOpen
    ? (1000 - now.getMilliseconds()) + 20
    : ((60 - now.getSeconds()) * 1000 - now.getMilliseconds()) + 50;
  topClockTickHandle = setTimeout(() => {
    renderTopClockNow();
    scheduleTopClockTick();
  }, Math.max(250, delay));
}

function setTopClockPopOpen(open) {
  const pop = document.getElementById('topClockPop');
  const btn = document.getElementById('topClockBtn');
  if (!pop || !btn) return;
  pop.hidden = !open;
  btn.classList.toggle('is-open', !!open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) renderTopClockNow();
  scheduleTopClockTick();
}

function toggleTopClockPop(e) {
  if (e && e.stopPropagation) e.stopPropagation();
  const pop = document.getElementById('topClockPop');
  if (!pop) return;
  if (pop.hidden && typeof setSettingsMenuOpen === 'function') {
    setSettingsMenuOpen(false);
  }
  setTopClockPopOpen(pop.hidden);
}

function updateTopClockUi() {
  const wrap = document.getElementById('topClockWrap');
  if (!wrap) return;
  wrap.hidden = false;
  renderTopClockNow();
  scheduleTopClockTick();
}

document.addEventListener('click', e => {
  const wrap = document.getElementById('topClockWrap');
  const pop = document.getElementById('topClockPop');
  if (!wrap || !pop || pop.hidden) return;
  if (!wrap.contains(e.target)) {
    setTopClockPopOpen(false);
  }
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    renderTopClockNow();
    scheduleTopClockTick();
  }
});

try { localStorage.removeItem('cpe_top_clock_v1'); } catch (e) {}
updateTopClockUi();

document.addEventListener('keydown', e => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
  const isEditing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
  if (e.key === '/' && !isEditing && !wsCurrentCode) {
    const inp = document.getElementById('probSearchInput') || document.getElementById('syntaxSearchInput');
    if (inp) {
      e.preventDefault();
      inp.focus();
      inp.select();
    }
  } else if (e.key === 'Escape' && e.target && (e.target.id === 'probSearchInput' || e.target.id === 'syntaxSearchInput')) {
    if (e.target.value) {
      e.target.value = '';
      if (e.target.id === 'probSearchInput') onSearch('');
      else onSyntaxSearch('');
    }
    e.target.blur();
  }
});
