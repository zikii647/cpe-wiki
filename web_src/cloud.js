(function () {
  const CLOUD_CFG = /*__CLOUD_CONFIG__*/{ "firebase": {}, "ownerEmailHash": "" };
  const FIREBASE_SDK_VER = '10.12.2';
  const SYNC_UID_STORE = 'cpe56_cloud_uid';
  const PENDING_SYNC_STORE = 'cpe56_pending_sync_v1';
  const cloudEnabled = !!(CLOUD_CFG && CLOUD_CFG.firebase && CLOUD_CFG.firebase.apiKey);

  const LB_PUBLIC_DISPLAY_LIMIT = 50;
  const LB_PUBLIC_FETCH_LIMIT = 60;
  const LB_OWNER_FETCH_LIMIT = 100;
  const LB_CACHE_TTL_MS = 5 * 60 * 1000;
  const LB_REFRESH_COOLDOWN_MS = 10 * 1000;

  let fb = null;
  let fbLoading = null;
  let currentUser = null;
  let currentUserIsOwner = false;
  let pushTimer = null;
  let pushInFlight = null;
  let lastSyncAt = null;
  let isApplyingRemote = false;
  let lbShowHidden = true;
  let lbSearchQuery = '';
  let lbRowsByUid = Object.create(null);
  let lbCache = null;
  let isDeletingAccount = false;

  function renderAvatarHtml(photoURL, fallbackLabel, imgCls, fallbackCls) {
    const ch = String(fallbackLabel || '?').trim().slice(0, 1) || '?';
    if (!photoURL) {
      return `<span class="${fallbackCls}">${escapeHtml(ch)}</span>`;
    }
    return `<img class="${imgCls}" src="${escapeHtml(photoURL)}" alt="" referrerpolicy="no-referrer" onerror="var s=document.createElement('span');s.className='${fallbackCls}';s.textContent=this.dataset.fb||'?';this.replaceWith(s);" data-fb="${escapeHtml(ch)}">`;
  }

  async function sha256Hex(str) {
    try {
      if (!window.crypto || !window.crypto.subtle || typeof TextEncoder !== 'function') return '';
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return '';
    }
  }

  window.cloudForeignUser = false;
  window.cloudIsEnabled = function () { return cloudEnabled; };
  window.cloudIsSignedIn = function () { return !!currentUser; };
  window.cloudIsOwner = function () { return currentUserIsOwner; };
  window.cloudGetUserProfile = function () {
    if (!currentUser) return null;
    return {
      name: String(currentUser.displayName || '').trim(),
      email: String(currentUser.email || '').trim(),
      isOwner: currentUserIsOwner
    };
  };

  function fmtHm(d) {
    if (!d) return '';
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function fmtDateStr(ts) {
    if (!ts) return '剛剛';
    try {
      const d = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
      if (isNaN(d.getTime())) return '-';
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch (e) {
      return '-';
    }
  }

  function tsToMs(ts) {
    if (!ts) return 0;
    try {
      if (typeof ts.toMillis === 'function') return ts.toMillis();
      if (typeof ts.toDate === 'function') return ts.toDate().getTime();
      const t = new Date(ts).getTime();
      return isNaN(t) ? 0 : t;
    } catch (e) {
      return 0;
    }
  }

  function safeParseObj(key) {
    try {
      const obj = JSON.parse(localStorage.getItem(key) || '{}');
      return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function hasPendingSync() {
    try { return localStorage.getItem(PENDING_SYNC_STORE) === '1'; } catch (e) { return false; }
  }

  function setPendingSync(flag) {
    try {
      if (flag) localStorage.setItem(PENDING_SYNC_STORE, '1');
      else localStorage.removeItem(PENDING_SYNC_STORE);
    } catch (e) {}
  }

  function clearSyncedLocalData() {
    try { localStorage.removeItem(MASTERY_STORE); } catch (e) {}
    try { localStorage.removeItem(LOCAL_AC_STORE); } catch (e) {}
    try { localStorage.removeItem(SRS_STORE); } catch (e) {}
    try { localStorage.removeItem(NOTES_STORE); } catch (e) {}
    try { localStorage.removeItem(ATTEMPTS_STORE); } catch (e) {}
    try { if (typeof PACING_STORE !== 'undefined') localStorage.removeItem(PACING_STORE); } catch (e) {}
    try { localStorage.removeItem(PENDING_SYNC_STORE); } catch (e) {}
    try { localStorage.removeItem(SYNC_UID_STORE); } catch (e) {}
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(DRAFT_STORE_PREFIX)) toRemove.push(k);
      }
      toRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }

  function writeMergedToLocal(data) {
    try { localStorage.setItem(MASTERY_STORE, JSON.stringify(data.mastery || {})); } catch (e) {}
    try { localStorage.setItem(LOCAL_AC_STORE, JSON.stringify(data.localAc || {})); } catch (e) {}
    try { localStorage.setItem(SRS_STORE, JSON.stringify(data.srs || {})); } catch (e) {}
    try { localStorage.setItem(NOTES_STORE, JSON.stringify(data.notes || {})); } catch (e) {}
    try {
      const attemptsList = typeof mergeAttemptsLists === 'function'
        ? mergeAttemptsLists(data.attempts, [])
        : (Array.isArray(data.attempts) ? data.attempts : []);
      localStorage.setItem(ATTEMPTS_STORE, JSON.stringify(attemptsList));
    } catch (e) {}
    try {
      if (data.pacing && typeof savePacingSettings === 'function') {
        savePacingSettings(data.pacing, { keepUpdatedAt: true, silentCloud: true });
      }
    } catch (e) {}
    try {
      const oldKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(DRAFT_STORE_PREFIX)) oldKeys.push(k);
      }
      oldKeys.forEach(k => localStorage.removeItem(k));
      const drafts = data.drafts || {};
      Object.keys(drafts).forEach(code => {
        const val = drafts[code];
        if (val != null && String(val).trim()) {
          localStorage.setItem(DRAFT_STORE_PREFIX + code, String(val));
        }
      });
    } catch (e) {}
  }

  function mergeLocalAc(a, b) {
    const out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => {
      if (!out[k]) {
        out[k] = b[k];
      } else {
        const t1 = String((out[k] && out[k].at) || '9999-99-99');
        const t2 = String((b[k] && b[k].at) || '9999-99-99');
        out[k] = t2 < t1 ? b[k] : out[k];
      }
    });
    return out;
  }

  function mergeMastery(a, b) {
    const out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => {
      if (!out[k]) {
        out[k] = b[k];
      } else {
        const d1 = String((out[k] && out[k].last) || '');
        const d2 = String((b[k] && b[k].last) || '');
        if (d2 > d1) {
          out[k] = b[k];
        } else if (d2 === d1) {
          const c1 = Number((out[k] && out[k].count) || 0);
          const c2 = Number((b[k] && b[k].count) || 0);
          if (c2 > c1) out[k] = b[k];
        }
      }
    });
    return out;
  }

  function mergeSrs(a, b) {
    const out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => {
      if (!out[k]) {
        out[k] = b[k];
      } else {
        const d1 = String((out[k] && out[k].last) || '');
        const d2 = String((b[k] && b[k].last) || '');
        if (d2 > d1) out[k] = b[k];
      }
    });
    return out;
  }

  function mergeLongerTextMap(a, b) {
    const out = Object.assign({}, a || {});
    Object.keys(b || {}).forEach(k => {
      const s1 = out[k] == null ? '' : String(out[k]);
      const s2 = b[k] == null ? '' : String(b[k]);
      if (!s1 || (s2 !== s1 && s2.length > s1.length)) {
        out[k] = s2;
      }
    });
    return out;
  }

  function mergePacing(localPacing, remotePacing) {
    const norm = typeof normalizePacingSettings === 'function'
      ? normalizePacingSettings
      : (v => v || {});
    const l = norm(localPacing);
    const r = norm(remotePacing);
    if (!remotePacing || typeof remotePacing !== 'object') return l;
    if (!localPacing || typeof localPacing !== 'object') return r;
    return (Number(r.updatedAt) || 0) > (Number(l.updatedAt) || 0) ? r : l;
  }

  function mergeLocalWithRemote(remote, replaceWithRemoteOnly) {
    const r = (remote && typeof remote === 'object') ? remote : {};
    const normAttempts = arr => (typeof mergeAttemptsLists === 'function'
      ? mergeAttemptsLists(arr, [])
      : (Array.isArray(arr) ? arr : []));
    const normPacing = typeof normalizePacingSettings === 'function'
      ? normalizePacingSettings
      : (v => v || {});
    if (replaceWithRemoteOnly) {
      return {
        mastery: (r.mastery && typeof r.mastery === 'object') ? r.mastery : {},
        localAc: (r.localAc && typeof r.localAc === 'object') ? r.localAc : {},
        srs: (r.srs && typeof r.srs === 'object') ? r.srs : {},
        notes: (r.notes && typeof r.notes === 'object') ? r.notes : {},
        drafts: (r.drafts && typeof r.drafts === 'object') ? r.drafts : {},
        attempts: normAttempts(r.attempts),
        pacing: normPacing(r.pacing),
      };
    }
    const localAttempts = typeof loadAttempts === 'function' ? loadAttempts() : [];
    const mergedAttempts = typeof mergeAttemptsLists === 'function'
      ? mergeAttemptsLists(localAttempts, r.attempts)
      : normAttempts(localAttempts);
    const localPacing = typeof loadPacingSettings === 'function' ? loadPacingSettings() : null;
    return {
      mastery: mergeMastery(safeParseObj(MASTERY_STORE), r.mastery),
      localAc: mergeLocalAc(safeParseObj(LOCAL_AC_STORE), r.localAc),
      srs: mergeSrs(safeParseObj(SRS_STORE), r.srs),
      notes: mergeLongerTextMap(safeParseObj(NOTES_STORE), r.notes),
      drafts: mergeLongerTextMap(collectAllDrafts(), r.drafts),
      attempts: mergedAttempts,
      pacing: mergePacing(localPacing, r.pacing),
    };
  }

  function updateAuthBtn() {
    const btn = document.getElementById('authBtn');
    if (!btn) return;
    if (!cloudEnabled) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    if (!currentUser) {
      btn.classList.remove('signed-in');
      btn.innerHTML = 'Google 登入';
      btn.setAttribute('aria-label', 'Google 登入');
      btn.title = '登入 Google 同步個人進度與查看朋友排行榜';
      return;
    }
    btn.classList.add('signed-in');
    const rawName = String(currentUser.displayName || currentUser.email || '已登入').trim();
    const shortName = rawName.split(/\s+/)[0];
    const avatar = renderAvatarHtml(currentUser.photoURL, shortName, 'auth-avatar', 'auth-avatar auth-avatar-fallback');
    btn.innerHTML = avatar;
    btn.setAttribute('aria-label', `${rawName}（帳號與雲端同步）`);
    if (lastSyncAt) {
      btn.title = `${rawName} · 已同步 ${fmtHm(lastSyncAt)}`;
    } else if (currentUser.email && currentUser.email !== rawName) {
      btn.title = `${rawName} (${currentUser.email})`;
    } else {
      btn.title = rawName;
    }
  }

  async function loadFirebase() {
    if (fb) return fb;
    if (fbLoading) return fbLoading;
    fbLoading = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VER}`;
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        import(`${base}/firebase-firestore.js`),
      ]);
      const app = appMod.getApps && appMod.getApps().length
        ? appMod.getApps()[0]
        : appMod.initializeApp(CLOUD_CFG.firebase);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app);
      fb = { app, auth, db, authMod, fsMod };
      return fb;
    })().catch(err => {
      fbLoading = null;
      throw err;
    });
    return fbLoading;
  }

  async function pushNow(silent) {
    if (!currentUser || !fb || isDeletingAccount) return false;
    if (pushInFlight) return pushInFlight;
    const uid = currentUser.uid;
    const btn = document.getElementById('authBtn');
    let ok = false;
    pushInFlight = (async () => {
      try {
        const mastery = loadMastery();
        const localAc = loadLocalAc();
        const srs = loadSrs();
        const notes = loadPersonalNotes();
        const drafts = collectAllDrafts();
        const attempts = typeof loadAttempts === 'function' ? loadAttempts() : [];
        const pacing = typeof loadPacingSettings === 'function' ? loadPacingSettings() : null;
        const { doc, setDoc, serverTimestamp } = fb.fsMod;

        await setDoc(doc(fb.db, 'users', uid), {
          mastery,
          localAc,
          srs,
          notes,
          drafts,
          attempts,
          pacing,
          updatedAt: serverTimestamp(),
        });

        const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
        const acCodes = probs.filter(p => isCpe56Ac(p)).map(p => String(p.code));
        const greenCount = Object.values(mastery).filter(v => v && v.level === 'green').length;
        const st = getCpe56ProgressStats();
        const nextDisplayName = String(currentUser.displayName || '匿名戰友');
        const nextPhotoUrl = String(currentUser.photoURL || '');

        await setDoc(doc(fb.db, 'leaderboard', uid), {
          displayName: nextDisplayName,
          photoURL: nextPhotoUrl,
          acCount: st.acCount,
          acCodes,
          greenCount,
          lastActive: serverTimestamp(),
        }, { merge: true });

        if (lbCache && lbCache.uid === uid) {
          const nowMs = Date.now();
          const nowStr = fmtDateStr(new Date(nowMs));
          const patchRow = r => {
            r.rawDisplayName = nextDisplayName;
            r.displayName = r.customName || nextDisplayName;
            r.photoURL = nextPhotoUrl;
            r.acCount = st.acCount;
            r.acCodes = acCodes.slice();
            r.greenCount = greenCount;
            r.lastActiveMs = nowMs;
            r.lastActiveStr = nowStr;
          };
          const cachedRow = (lbCache.rows || []).find(r => r.uid === uid);
          if (cachedRow) {
            patchRow(cachedRow);
          } else if (lbCache.myOutsideRow && lbCache.myOutsideRow.uid === uid) {
            patchRow(lbCache.myOutsideRow);
          }
        }

        lastSyncAt = new Date();
        setPendingSync(false);
        ok = true;
        if (btn) btn.title = `已同步 ${fmtHm(lastSyncAt)}`;
        const acctSyncEl = document.getElementById('acctSyncTime');
        if (acctSyncEl) acctSyncEl.textContent = fmtHm(lastSyncAt);
      } catch (err) {
        console.warn('Cloud sync push failed:', err);
        setPendingSync(true);
        if (btn) btn.title = '同步失敗，稍後重試';
        if (!silent && typeof showToast === 'function') {
          showToast('同步失敗，請確認網路後再試');
        }
      } finally {
        pushInFlight = null;
      }
      return ok;
    })();
    return pushInFlight;
  }

  window.cloudPushNow = async function () {
    if (!currentUser || !fb) {
      showToast('請先登入 Google 帳號');
      return false;
    }
    const ok = await pushNow(false);
    if (ok) showToast('已同步最新進度到雲端');
    return ok;
  };

  async function flushPush() {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
      await pushNow();
    } else if (pushInFlight) {
      await pushInFlight;
    }
  }

  window.cloudSchedulePush = function () {
    if (!cloudEnabled || isApplyingRemote || isDeletingAccount) return;
    let hasSyncedSession = !!currentUser;
    if (!hasSyncedSession) {
      try { hasSyncedSession = !!localStorage.getItem(SYNC_UID_STORE); } catch (e) {}
    }
    if (!hasSyncedSession) return;
    setPendingSync(true);
    if (!currentUser || !fb || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return;
    }
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      pushNow();
    }, 4000);
  };

  function refreshUiAfterCloud(isSignOut) {
    if (typeof window.refreshViewAfterCloudSync === 'function') {
      window.refreshViewAfterCloudSync(!!isSignOut);
    } else {
      renderMain();
    }
  }

  async function onUser(user) {
    currentUser = user || null;
    if (!user || (lbCache && lbCache.uid !== user.uid)) {
      lbCache = null;
    }
    const ownerHash = String(CLOUD_CFG.ownerEmailHash || '').trim().toLowerCase();
    if (user && ownerHash && user.email) {
      const h = await sha256Hex(String(user.email).trim().toLowerCase());
      if (currentUser !== (user || null)) return;
      currentUserIsOwner = !!h && h === ownerHash;
    } else {
      currentUserIsOwner = false;
    }
    window.cloudForeignUser = !!(user && ownerHash && !currentUserIsOwner);

    if (!user) {
      lastSyncAt = null;
      updateAuthBtn();
      updateHeaderProgress();
      refreshUiAfterCloud(false);
      return;
    }

    updateAuthBtn();
    try {
      const { doc, getDoc } = fb.fsMod;
      const snap = await getDoc(doc(fb.db, 'users', user.uid));
      const remote = snap.exists() ? (snap.data() || {}) : {};
      const prevUid = (() => {
        try { return localStorage.getItem(SYNC_UID_STORE) || ''; } catch (e) { return ''; }
      })();

      isApplyingRemote = true;
      const merged = mergeLocalWithRemote(remote, !!(prevUid && prevUid !== user.uid));
      writeMergedToLocal(merged);
      try { localStorage.setItem(SYNC_UID_STORE, user.uid); } catch (e) {}
      isApplyingRemote = false;

      await pushNow();
      updateAuthBtn();
      updateHeaderProgress();
      refreshUiAfterCloud(false);
      showToast('已同步雲端進度');
    } catch (err) {
      isApplyingRemote = false;
      console.warn('Cloud sync pull failed:', err);
      updateHeaderProgress();
      refreshUiAfterCloud(false);
      const code = err && err.code ? err.code : '';
      if (code === 'permission-denied') {
        showToast('雲端同步權限不足，請確認 Firestore 規則已發布');
      } else {
        showToast('讀取雲端進度失敗，目前使用本機資料');
      }
    }
  }

  window.cloudSignIn = async function () {
    if (!cloudEnabled) return;
    if (/Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent || '')) {
      showToast('請改用 Chrome／Safari 開啟本站再登入（內建瀏覽器不支援 Google 登入）');
      return;
    }
    try {
      const ctx = await loadFirebase();
      const provider = new ctx.authMod.GoogleAuthProvider();
      await ctx.authMod.signInWithPopup(ctx.auth, provider);
    } catch (err) {
      const code = (err && err.code) || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          const ctx = await loadFirebase();
          const provider = new ctx.authMod.GoogleAuthProvider();
          await ctx.authMod.signInWithRedirect(ctx.auth, provider);
        } catch (err2) {
          showToast('登入失敗：' + ((err2 && err2.code) || '無法啟動登入'));
        }
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        showToast('登入失敗：此網域尚未加入 Firebase 授權網域');
        return;
      }
      showToast('登入失敗：' + (code || (err && err.message) || '請稍後再試'));
    }
  };

  window.cloudSignOut = async function () {
    if (!cloudEnabled) return;
    try {
      await flushPush();
      if (fb) await fb.authMod.signOut(fb.auth);
    } catch (err) {
      console.warn('Sign out error:', err);
    }
    clearSyncedLocalData();
    lbCache = null;
    lbRowsByUid = Object.create(null);
    currentUser = null;
    currentUserIsOwner = false;
    window.cloudForeignUser = false;
    lastSyncAt = null;
    updateAuthBtn();
    updateHeaderProgress();
    refreshUiAfterCloud(true);
    showToast('已登出，本機進度已清除（雲端仍保留）');
  };

  window.cloudManualSyncClick = async function (btn) {
    if (!btn) return;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = '同步中...';
    try {
      await window.cloudPushNow();
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  };

  window.openAccountModal = function () {
    const backdrop = document.getElementById('accountModalBackdrop');
    const modal = document.getElementById('accountModal');
    const body = document.getElementById('accountModalBody');
    if (!backdrop || !modal || !body || !currentUser) return;
    const prof = window.cloudGetUserProfile() || { name: '', email: '', isOwner: false };
    const nameStr = prof.name || prof.email || '已登入戰友';
    const emailStr = prof.email || '';
    const avatarHtml = renderAvatarHtml(currentUser.photoURL, nameStr, 'acct-avatar', 'acct-avatar');
    const st = typeof getCpe56ProgressStats === 'function'
      ? getCpe56ProgressStats()
      : { acCount: 0, totalCount: 56, pct: 0 };
    const timeStr = lastSyncAt ? fmtHm(lastSyncAt) : '尚未同步';

    body.innerHTML = `
      <div class="acct-profile">
        ${avatarHtml}
        <div class="acct-info">
          <div class="acct-name-row">
            <span class="acct-name">${escapeHtml(nameStr)}</span>
            ${prof.isOwner ? '<span class="badge badge-ac">站長</span>' : ''}
          </div>
          ${emailStr ? `<div class="acct-email">${escapeHtml(emailStr)}</div>` : ''}
        </div>
      </div>
      <div class="acct-meta">
        <div>雲端同步：已啟用（個人進度、作答歷程、草稿與筆記會自動合併同步）</div>
        <div>最後同步時間：<strong id="acctSyncTime">${escapeHtml(timeStr)}</strong> · 目前 AC：<strong>${st.acCount}/${st.totalCount}（${st.pct}%）</strong></div>
      </div>
      <div class="acct-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="cloudManualSyncClick(this)">立即同步</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportMasteryJson()">匯出備份 JSON</button>
        <button type="button" class="btn btn-danger-ghost btn-sm" onclick="closeAccountModal();cloudSignOut()">登出帳號</button>
      </div>
      <div class="acct-footer">
        <a class="acct-privacy-link" href="privacy.html" target="_blank" rel="noopener">隱私權與資料說明</a>
        <button type="button" class="btn btn-danger-ghost btn-sm" onclick="cloudDeleteMyData()">刪除雲端資料與帳號</button>
      </div>
    `;
    modal.hidden = false;
    backdrop.classList.add('open');
    modal.classList.add('open');
  };

  window.closeAccountModal = function () {
    const backdrop = document.getElementById('accountModalBackdrop');
    const modal = document.getElementById('accountModal');
    if (backdrop) backdrop.classList.remove('open');
    if (modal) {
      modal.classList.remove('open');
      modal.hidden = true;
    }
  };

  window.cloudAuthClick = function () {
    if (!cloudEnabled) return;
    if (!currentUser) {
      window.cloudSignIn();
      return;
    }
    window.openAccountModal();
  };

  window.cloudDeleteMyData = async function () {
    if (!cloudEnabled || !currentUser || !fb || isDeletingAccount) return;
    const confirmed = window.confirm(
      '確定要永久刪除你在雲端的所有資料與帳號嗎？\n\n將清除：\n• 雲端個人刷題進度、作答歷程、熟練度、複習排程、筆記與程式草稿\n• 朋友排行榜上的個人成績紀錄\n• 本機已同步資料並立即登出\n\n建議先按「匯出備份 JSON」保存資料後再繼續。'
    );
    if (!confirmed) return;

    const typed = window.prompt('為避免誤刪，請輸入「刪除」兩字以確認永久清除雲端資料：');
    if (typed === null) return;
    if (typed.trim() !== '刪除') {
      if (typeof showToast === 'function') showToast('輸入不符，已取消刪除');
      return;
    }

    isDeletingAccount = true;
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    if (pushInFlight) {
      await pushInFlight.catch(() => {});
    }

    const user = currentUser;
    const uid = user.uid;
    try {
      const { doc, deleteDoc } = fb.fsMod;
      await deleteDoc(doc(fb.db, 'users', uid));
      await deleteDoc(doc(fb.db, 'leaderboard', uid));
    } catch (err) {
      console.warn('Cloud data delete failed:', err);
      const code = (err && err.code) || '';
      if (typeof showToast === 'function') {
        if (code === 'permission-denied') {
          showToast('刪除失敗：請確認最新 Firestore 安全規則已發布');
        } else {
          showToast('刪除雲端資料失敗：' + (code || '請稍後再試'));
        }
      }
      isDeletingAccount = false;
      return;
    }

    let authDeleted = false;
    try {
      await fb.authMod.deleteUser(user);
      authDeleted = true;
    } catch (err) {
      if (err && err.code === 'auth/requires-recent-login') {
        try {
          const provider = new fb.authMod.GoogleAuthProvider();
          await fb.authMod.reauthenticateWithPopup(user, provider);
          await fb.authMod.deleteUser(user);
          authDeleted = true;
        } catch (err2) {
          console.warn('Reauth/deleteUser skipped or failed:', err2);
        }
      } else {
        console.warn('deleteUser failed:', err);
      }
    }

    try {
      if (!authDeleted) {
        await fb.authMod.signOut(fb.auth).catch(() => {});
      }
      clearSyncedLocalData();
      lbCache = null;
      lbRowsByUid = Object.create(null);
      currentUser = null;
      currentUserIsOwner = false;
      window.cloudForeignUser = false;
      lastSyncAt = null;
      closeAccountModal();
      updateAuthBtn();
      updateHeaderProgress();
      refreshUiAfterCloud(true);
      if (typeof showToast === 'function') {
        showToast(
          authDeleted
            ? '已永久刪除雲端資料與帳號'
            : '雲端進度與排行榜資料已全數刪除並登出（若需移除登入紀錄，請重登後再執行刪除）'
        );
      }
    } finally {
      isDeletingAccount = false;
    }
  };

  function parseLeaderboardDoc(docSnap) {
    const d = docSnap.data() || {};
    const rawDisplayName = String(d.displayName || '匿名戰友');
    const customName = String(d.customName || '').trim();
    return {
      uid: docSnap.id,
      rawDisplayName,
      customName,
      displayName: customName || rawDisplayName,
      hidden: !!d.hidden,
      photoURL: String(d.photoURL || ''),
      acCount: Number(d.acCount || 0),
      acCodes: Array.isArray(d.acCodes) ? d.acCodes.map(String) : [],
      greenCount: Number(d.greenCount || 0),
      lastActiveMs: tsToMs(d.lastActive),
      lastActiveStr: fmtDateStr(d.lastActive),
    };
  }

  function renderLeaderboardRowHtml(r, rankLabel, isTopRank, total, probs, isOwner) {
    const isMe = currentUser && r.uid === currentUser.uid;
    const pct = total ? Math.round((r.acCount / total) * 100) : 0;
    const acSet = new Set(r.acCodes);
    const avatar = renderAvatarHtml(r.photoURL, r.displayName, 'lb-avatar', 'lb-avatar lb-avatar-fallback');
    const cellsHtml = probs.map(p => {
      const done = acSet.has(String(p.code));
      return `<span class="lb-cell ${done ? 'is-ac' : ''}" title="${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)} ${escapeHtml(p.title)}"></span>`;
    }).join('');

    const rankCls = isTopRank ? 'lb-rank lb-rank-top' : 'lb-rank';
    const origNameTitle = (isOwner && r.customName && r.customName !== r.rawDisplayName)
      ? ` title="原名稱：${escapeHtml(r.rawDisplayName)}"`
      : '';
    const adminActionsHtml = isOwner ? `
      <div class="lb-admin-actions" onclick="event.stopPropagation()">
        <button type="button" class="btn btn-ghost lb-admin-btn" onclick="event.stopPropagation();cloudAdminEditName(this)">改名</button>
        <button type="button" class="btn btn-ghost lb-admin-btn" onclick="event.stopPropagation();cloudAdminToggleHide(this, ${r.hidden ? 'false' : 'true'})">${r.hidden ? '恢復顯示' : '隱藏'}</button>
        <button type="button" class="btn btn-danger-ghost lb-admin-btn" onclick="event.stopPropagation();cloudAdminDeleteEntry(this)">移除</button>
      </div>
    ` : '';

    return `
      <div class="lb-row ${isMe ? 'is-me' : ''} ${r.hidden ? 'is-hidden' : ''}" data-uid="${escapeHtml(r.uid)}" onclick="this.classList.toggle('expanded')">
        <div class="lb-main">
          <div class="${rankCls}">${escapeHtml(rankLabel)}</div>
          ${avatar}
          <div class="lb-info">
            <div class="lb-name-row">
              <span class="lb-name-wrap">
                <span class="lb-name"${origNameTitle}>${escapeHtml(r.displayName)}</span>
                ${isMe ? '<span class="badge badge-ac">你</span>' : ''}
                ${r.hidden ? '<span class="badge lb-hidden-badge">已隱藏</span>' : ''}
                <span class="lb-chevron" aria-hidden="true">▾</span>
              </span>
              <span class="lb-stats"><strong>${r.acCount}/${total}</strong> AC · <span class="m-dot green" aria-hidden="true"></span> ${r.greenCount} · ${escapeHtml(r.lastActiveStr)}</span>
            </div>
            <div class="plan-track"><div class="plan-fill all" style="width:${pct}%"></div></div>
          </div>
        </div>
        ${adminActionsHtml}
        <div class="lb-cells">${cellsHtml}</div>
      </div>
    `;
  }

  window.cloudFilterLeaderboard = function (val) {
    lbSearchQuery = String(val || '');
    window.cloudRenderLeaderboard(false);
    const inp = document.getElementById('lbSearchInput');
    if (inp) {
      inp.focus();
      const len = inp.value.length;
      try { inp.setSelectionRange(len, len); } catch (e) {}
    }
  };

  window.cloudRefreshLeaderboard = function () {
    if (lbCache && (Date.now() - lbCache.fetchedAt) < LB_REFRESH_COOLDOWN_MS) {
      const waitSec = Math.ceil((LB_REFRESH_COOLDOWN_MS - (Date.now() - lbCache.fetchedAt)) / 1000);
      if (typeof showToast === 'function') showToast(`剛剛已更新，請 ${waitSec} 秒後再試`);
      return;
    }
    window.cloudRenderLeaderboard(true);
  };

  window.cloudRenderLeaderboard = async function (forceRefresh) {
    const board = document.getElementById('friendsBoard');
    if (!board) return;
    if (!cloudEnabled || !currentUser || !fb) {
      board.innerHTML = '<div class="empty">請先登入 Google 帳號。</div>';
      return;
    }

    const isOwner = !!currentUserIsOwner;
    const cacheValid = !forceRefresh
      && lbCache
      && lbCache.uid === currentUser.uid
      && lbCache.isOwner === isOwner
      && (Date.now() - lbCache.fetchedAt) < LB_CACHE_TTL_MS;

    if (!cacheValid) {
      board.innerHTML = '<div class="empty">讀取排行榜中...</div>';
      try {
        const { collection, doc, getDoc, getDocs, query, orderBy, limit } = fb.fsMod;
        const fetchLimit = isOwner ? LB_OWNER_FETCH_LIMIT : LB_PUBLIC_FETCH_LIMIT;
        const q = query(collection(fb.db, 'leaderboard'), orderBy('acCount', 'desc'), limit(fetchLimit));
        const snap = await getDocs(q);
        const allRows = [];
        snap.forEach(docSnap => {
          allRows.push(parseLeaderboardDoc(docSnap));
        });
        const truncated = snap.size >= fetchLimit;

        let myOutsideRow = null;
        if (!isOwner && !allRows.some(r => r.uid === currentUser.uid)) {
          try {
            const mySnap = await getDoc(doc(fb.db, 'leaderboard', currentUser.uid));
            if (mySnap.exists()) {
              myOutsideRow = parseLeaderboardDoc(mySnap);
            }
          } catch (e) {}
        }

        lbCache = {
          rows: allRows,
          myOutsideRow,
          fetchedAt: Date.now(),
          uid: currentUser.uid,
          isOwner,
          truncated,
        };
      } catch (err) {
        console.warn('Leaderboard load failed:', err);
        const code = (err && err.code) || '';
        const hint = code === 'permission-denied'
          ? 'Firestore 規則尚未發布或權限不足，請確認已依教學發布 firestore.rules。'
          : `讀取排行榜失敗（${escapeHtml(code || '請稍後再試')}）`;
        board.innerHTML = `<div class="empty">${hint}</div>`;
        return;
      }
    }

    const allRows = (lbCache && lbCache.rows) || [];
    lbRowsByUid = Object.create(null);
    allRows.forEach(r => { lbRowsByUid[r.uid] = r; });
    if (lbCache && lbCache.myOutsideRow) {
      lbRowsByUid[lbCache.myOutsideRow.uid] = lbCache.myOutsideRow;
    }

    const sortRows = (a, b) => (
      b.acCount - a.acCount ||
      b.greenCount - a.greenCount ||
      b.lastActiveMs - a.lastActiveMs
    );
    const visibleRows = allRows.filter(r => !r.hidden).sort(sortRows);
    const hiddenRows = allRows.filter(r => r.hidden).sort(sortRows);
    const myOutsideVisible = (!isOwner && lbCache && lbCache.myOutsideRow && !lbCache.myOutsideRow.hidden)
      ? lbCache.myOutsideRow
      : null;

    if (!isOwner && !visibleRows.length && !myOutsideVisible) {
      board.innerHTML = '<div class="empty">目前還沒有朋友上榜，快去解第一題吧！</div>';
      return;
    }

    const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
    const total = probs.length || DATA.total_count || 56;
    const publicTopRows = visibleRows.slice(0, LB_PUBLIC_DISPLAY_LIMIT);
    const renderRows = isOwner
      ? (lbShowHidden ? visibleRows.concat(hiddenRows) : visibleRows)
      : publicTopRows;
    const updatedHm = fmtHm(new Date(lbCache.fetchedAt)) || '剛剛';

    const toolbarHtml = isOwner ? `
      <div class="lb-admin-bar">
        <span class="lb-admin-bar-left">
          <span class="badge badge-ac">站長管理</span>
          <span>公開 ${visibleRows.length} 人${hiddenRows.length > 0 ? ` · 已隱藏 ${hiddenRows.length} 人` : ''}${lbCache.truncated ? ` · 上限 ${LB_OWNER_FETCH_LIMIT} 筆` : ''} · 更新於 ${escapeHtml(updatedHm)}</span>
        </span>
        <span class="lb-admin-bar-right">
          ${hiddenRows.length > 0 ? `<button type="button" class="btn btn-ghost btn-sm" onclick="cloudAdminToggleShowHidden()">${lbShowHidden ? '預覽公開視角' : `顯示已隱藏 (${hiddenRows.length})`}</button>` : ''}
          <button type="button" class="btn btn-ghost btn-sm" onclick="shareCpeSite('leaderboard')">邀請戰友</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="cloudRefreshLeaderboard()">重新整理</button>
        </span>
      </div>
    ` : `
      <div class="lb-meta-bar">
        <span>顯示前 ${LB_PUBLIC_DISPLAY_LIMIT} 名 · 更新於 ${escapeHtml(updatedHm)}</span>
        <span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" onclick="shareCpeSite('leaderboard')">邀請戰友</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="cloudRefreshLeaderboard()">重新整理</button>
        </span>
      </div>
    `;

    const qStr = lbSearchQuery.trim().toLowerCase();
    const rankMap = new Map();
    visibleRows.forEach((r, idx) => { rankMap.set(r.uid, idx + 1); });
    const matchesLbQuery = r => {
      if (!qStr) return true;
      return `${r.displayName} ${r.rawDisplayName || ''}`.toLowerCase().includes(qStr);
    };
    const filteredRenderRows = qStr ? renderRows.filter(matchesLbQuery) : renderRows;
    const searchRowHtml = (renderRows.length >= 2 || qStr) ? `
      <div class="lb-search-row">
        <input class="lb-search-input" id="lbSearchInput" type="search" placeholder="依名稱搜尋朋友或自己（${renderRows.length} 人）..." value="${escapeHtml(lbSearchQuery)}" oninput="cloudFilterLeaderboard(this.value)" aria-label="搜尋排行榜成員">
        ${qStr ? `<button type="button" class="btn btn-ghost btn-sm" onclick="cloudFilterLeaderboard('')">清除</button>` : ''}
      </div>
    ` : '';

    let rowsHtml = filteredRenderRows.length
      ? filteredRenderRows.map(r => {
        const isPublic = !r.hidden;
        const rankNum = rankMap.get(r.uid);
        const rankLabel = isPublic && rankNum ? `#${rankNum}` : '隱藏';
        return renderLeaderboardRowHtml(r, rankLabel, isPublic && rankNum && rankNum <= 3, total, probs, isOwner);
      }).join('')
      : (qStr
        ? `<div class="empty">找不到名稱包含「${escapeHtml(lbSearchQuery.trim())}」的戰友。</div>`
        : '<div class="empty">公開排行榜目前沒有顯示任何成員（已隱藏成員僅站長可見）。</div>');

    if (!isOwner && !qStr) {
      const inTop = publicTopRows.some(r => r.uid === currentUser.uid);
      if (!inTop) {
        const selfRow = visibleRows.find(r => r.uid === currentUser.uid) || myOutsideVisible;
        if (selfRow) {
          rowsHtml += `<div class="lb-self-sep">你的目前進度（未進前 ${LB_PUBLIC_DISPLAY_LIMIT} 名）</div>`;
          rowsHtml += renderLeaderboardRowHtml(selfRow, '50+', false, total, probs, false);
        }
      }
    }

    board.innerHTML = toolbarHtml + searchRowHtml + rowsHtml;
  };

  function getRowUidFromEl(el) {
    const rowEl = el && el.closest ? el.closest('.lb-row') : null;
    return rowEl && rowEl.dataset ? (rowEl.dataset.uid || '') : '';
  }

  function handleAdminFsError(err, actionLabel) {
    console.warn('Admin leaderboard action failed:', err);
    const code = (err && err.code) || '';
    if (code === 'permission-denied') {
      showToast('權限不足：請先將最新 firestore.rules 發布至 Firebase Console');
    } else {
      showToast(actionLabel + '失敗：' + (code || '請稍後再試'));
    }
  }

  window.cloudAdminToggleShowHidden = function () {
    if (!currentUserIsOwner) return;
    lbShowHidden = !lbShowHidden;
    window.cloudRenderLeaderboard(false);
  };

  window.cloudAdminEditName = async function (el) {
    if (!currentUserIsOwner || !currentUser || !fb) return;
    const uid = getRowUidFromEl(el);
    const row = uid ? lbRowsByUid[uid] : null;
    if (!row) return;
    const input = window.prompt(
      `修改「${row.displayName}」在排行榜的顯示名稱（留空恢復原名稱「${row.rawDisplayName}」）：`,
      row.customName || row.rawDisplayName
    );
    if (input === null) return;
    const trimmed = input.trim().slice(0, 40);
    try {
      const { doc, setDoc, deleteField } = fb.fsMod;
      await setDoc(doc(fb.db, 'leaderboard', uid), {
        customName: trimmed ? trimmed : deleteField(),
      }, { merge: true });
      showToast(trimmed ? '已更新排行榜顯示名稱' : '已恢復原顯示名稱');
      lbCache = null;
      window.cloudRenderLeaderboard(true);
    } catch (err) {
      handleAdminFsError(err, '修改名稱');
    }
  };

  window.cloudAdminToggleHide = async function (el, nextHidden) {
    if (!currentUserIsOwner || !currentUser || !fb) return;
    const uid = getRowUidFromEl(el);
    const row = uid ? lbRowsByUid[uid] : null;
    if (!row) return;
    try {
      const { doc, setDoc } = fb.fsMod;
      await setDoc(doc(fb.db, 'leaderboard', uid), {
        hidden: !!nextHidden,
      }, { merge: true });
      showToast(nextHidden ? `已將「${row.displayName}」從排行榜隱藏` : `已恢復「${row.displayName}」在排行榜顯示`);
      lbCache = null;
      window.cloudRenderLeaderboard(true);
    } catch (err) {
      handleAdminFsError(err, nextHidden ? '隱藏' : '恢復顯示');
    }
  };

  window.cloudAdminDeleteEntry = async function (el) {
    if (!currentUserIsOwner || !currentUser || !fb) return;
    const uid = getRowUidFromEl(el);
    const row = uid ? lbRowsByUid[uid] : null;
    if (!row) return;
    const ok = window.confirm(
      `確定要將「${row.displayName}」從排行榜永久移除嗎？\n\n• 僅刪除排行榜紀錄，不會影響對方私人進度。\n• 若對方之後重新登入同步，會再次上榜；若想長期不顯示，請改按「隱藏」。`
    );
    if (!ok) return;
    try {
      const { doc, deleteDoc } = fb.fsMod;
      await deleteDoc(doc(fb.db, 'leaderboard', uid));
      showToast(`已從排行榜移除「${row.displayName}」`);
      lbCache = null;
      window.cloudRenderLeaderboard(true);
    } catch (err) {
      handleAdminFsError(err, '移除');
    }
  };

  window.cloudSubmitFeedback = async function (payload) {
    if (!cloudEnabled) {
      throw new Error('cloud-disabled');
    }
    const ctx = await loadFirebase();
    const { collection, addDoc, serverTimestamp } = ctx.fsMod;
    const p = payload && typeof payload === 'object' ? payload : {};
    const docData = {
      source: String(p.source || '').trim().slice(0, 40),
      sourceOther: String(p.sourceOther || '').trim().slice(0, 120),
      features: Array.isArray(p.features)
        ? p.features.map(x => String(x || '').trim().slice(0, 40)).filter(Boolean).slice(0, 8)
        : [],
      comment: String(p.comment || '').trim().slice(0, 1000),
      contact: String(p.contact || '').trim().slice(0, 120),
      device: window.innerWidth < 768 ? 'mobile' : 'desktop',
      signedIn: !!currentUser,
      uid: currentUser ? String(currentUser.uid || '') : '',
      createdAt: serverTimestamp(),
    };
    await addDoc(collection(ctx.db, 'feedback'), docData);
    return true;
  };

  window.cloudFetchFeedbacks = async function (maxCount) {
    if (!cloudEnabled || !currentUser || !currentUserIsOwner) {
      throw new Error('owner-only');
    }
    const ctx = await loadFirebase();
    const { collection, query, orderBy, limit, getDocs } = ctx.fsMod;
    const q = query(
      collection(ctx.db, 'feedback'),
      orderBy('createdAt', 'desc'),
      limit(Math.min(100, Math.max(10, Number(maxCount) || 50)))
    );
    const snap = await getDocs(q);
    const rows = [];
    snap.forEach(d => {
      const data = d.data() || {};
      rows.push({
        id: d.id,
        source: String(data.source || ''),
        sourceOther: String(data.sourceOther || ''),
        features: Array.isArray(data.features) ? data.features : [],
        comment: String(data.comment || ''),
        contact: String(data.contact || ''),
        device: String(data.device || ''),
        signedIn: !!data.signedIn,
        createdAtMs: tsToMs(data.createdAt),
        createdAtStr: fmtDateStr(data.createdAt),
      });
    });
    return rows;
  };

  window.cloudDeleteFeedback = async function (docId) {
    if (!cloudEnabled || !currentUser || !currentUserIsOwner || !docId) {
      throw new Error('owner-only');
    }
    const ctx = await loadFirebase();
    const { doc, deleteDoc } = ctx.fsMod;
    await deleteDoc(doc(ctx.db, 'feedback', String(docId)));
    return true;
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPush();
    }
  });

  window.addEventListener('online', async () => {
    if (!cloudEnabled) return;
    if (!fb) {
      init();
      return;
    }
    if (!currentUser) return;
    const hadPending = hasPendingSync();
    try {
      const { doc, getDoc } = fb.fsMod;
      const snap = await getDoc(doc(fb.db, 'users', currentUser.uid));
      const remote = snap.exists() ? (snap.data() || {}) : {};
      isApplyingRemote = true;
      const merged = mergeLocalWithRemote(remote, false);
      writeMergedToLocal(merged);
      isApplyingRemote = false;
    } catch (e) {
      isApplyingRemote = false;
    }
    const ok = await pushNow(true);
    updateHeaderProgress();
    refreshUiAfterCloud(false);
    if (ok && hadPending && typeof showToast === 'function') {
      showToast('已恢復連線，離線紀錄已自動同步');
    }
  });

  async function init() {
    try {
      const ctx = await loadFirebase();
      await ctx.authMod.getRedirectResult(ctx.auth).catch(() => {});
      ctx.authMod.onAuthStateChanged(ctx.auth, onUser);
      updateAuthBtn();
    } catch (err) {
      console.warn('Firebase init failed (offline or blocked):', err);
    }
  }

  if (cloudEnabled) {
    init();
  }
})();
