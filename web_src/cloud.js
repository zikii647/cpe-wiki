(function () {
  const CLOUD_CFG = /*__CLOUD_CONFIG__*/{ "firebase": {}, "ownerEmail": "" };
  const FIREBASE_SDK_VER = '10.12.2';
  const SYNC_UID_STORE = 'cpe56_cloud_uid';
  const cloudEnabled = !!(CLOUD_CFG && CLOUD_CFG.firebase && CLOUD_CFG.firebase.apiKey);

  let fb = null;
  let fbLoading = null;
  let currentUser = null;
  let pushTimer = null;
  let pushInFlight = null;
  let lastSyncAt = null;
  let isApplyingRemote = false;

  window.cloudForeignUser = false;
  window.cloudIsEnabled = function () { return cloudEnabled; };
  window.cloudIsSignedIn = function () { return !!currentUser; };
  window.cloudGetUserProfile = function () {
    if (!currentUser) return null;
    const ownerEmail = String(CLOUD_CFG.ownerEmail || '').trim().toLowerCase();
    const email = String(currentUser.email || '').trim();
    return {
      name: String(currentUser.displayName || '').trim(),
      email: email,
      isOwner: !!ownerEmail && email.toLowerCase() === ownerEmail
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

  function clearSyncedLocalData() {
    try { localStorage.removeItem(MASTERY_STORE); } catch (e) {}
    try { localStorage.removeItem(LOCAL_AC_STORE); } catch (e) {}
    try { localStorage.removeItem(SRS_STORE); } catch (e) {}
    try { localStorage.removeItem(NOTES_STORE); } catch (e) {}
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
      btn.title = '登入 Google 同步個人進度與查看朋友排行榜';
      return;
    }
    btn.classList.add('signed-in');
    const rawName = String(currentUser.displayName || currentUser.email || '已登入').trim();
    const shortName = rawName.split(/\s+/)[0];
    const photo = currentUser.photoURL
      ? `<img class="auth-avatar" src="${escapeHtml(currentUser.photoURL)}" alt="" referrerpolicy="no-referrer">`
      : '';
    btn.innerHTML = `${photo}<span class="auth-name">${escapeHtml(shortName)}</span>`;
    if (lastSyncAt) {
      btn.title = `已同步 ${fmtHm(lastSyncAt)}`;
    } else {
      btn.title = String(currentUser.email || rawName);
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
    if (!currentUser || !fb) return false;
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
        const { doc, setDoc, serverTimestamp } = fb.fsMod;

        await setDoc(doc(fb.db, 'users', uid), {
          mastery,
          localAc,
          srs,
          notes,
          drafts,
          updatedAt: serverTimestamp(),
        });

        const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
        const acCodes = probs.filter(p => isCpe56Ac(p)).map(p => String(p.code));
        const greenCount = Object.values(mastery).filter(v => v && v.level === 'green').length;
        const st = getCpe56ProgressStats();

        await setDoc(doc(fb.db, 'leaderboard', uid), {
          displayName: String(currentUser.displayName || currentUser.email || '匿名戰友'),
          photoURL: String(currentUser.photoURL || ''),
          acCount: st.acCount,
          acCodes,
          greenCount,
          lastActive: serverTimestamp(),
        });

        lastSyncAt = new Date();
        ok = true;
        if (btn) btn.title = `已同步 ${fmtHm(lastSyncAt)}`;
        const acctSyncEl = document.getElementById('acctSyncTime');
        if (acctSyncEl) acctSyncEl.textContent = fmtHm(lastSyncAt);
      } catch (err) {
        console.warn('Cloud sync push failed:', err);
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
    if (!cloudEnabled || !currentUser || isApplyingRemote) return;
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
    const ownerEmail = String(CLOUD_CFG.ownerEmail || '').trim();
    window.cloudForeignUser = !!(
      user &&
      ownerEmail &&
      String(user.email || '').trim().toLowerCase() !== ownerEmail.toLowerCase()
    );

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
      let merged;
      if (prevUid && prevUid !== user.uid) {
        merged = {
          mastery: (remote.mastery && typeof remote.mastery === 'object') ? remote.mastery : {},
          localAc: (remote.localAc && typeof remote.localAc === 'object') ? remote.localAc : {},
          srs: (remote.srs && typeof remote.srs === 'object') ? remote.srs : {},
          notes: (remote.notes && typeof remote.notes === 'object') ? remote.notes : {},
          drafts: (remote.drafts && typeof remote.drafts === 'object') ? remote.drafts : {},
        };
      } else {
        merged = {
          mastery: mergeMastery(safeParseObj(MASTERY_STORE), remote.mastery),
          localAc: mergeLocalAc(safeParseObj(LOCAL_AC_STORE), remote.localAc),
          srs: mergeSrs(safeParseObj(SRS_STORE), remote.srs),
          notes: mergeLongerTextMap(safeParseObj(NOTES_STORE), remote.notes),
          drafts: mergeLongerTextMap(collectAllDrafts(), remote.drafts),
        };
      }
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
    currentUser = null;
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
    const avatarHtml = currentUser.photoURL
      ? `<img class="acct-avatar" src="${escapeHtml(currentUser.photoURL)}" alt="" referrerpolicy="no-referrer">`
      : `<span class="acct-avatar">${escapeHtml(nameStr.slice(0, 1))}</span>`;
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
        <div>雲端同步：已啟用（個人進度、草稿與筆記會自動合併同步）</div>
        <div>最後同步時間：<strong id="acctSyncTime">${escapeHtml(timeStr)}</strong> · 目前 AC：<strong>${st.acCount}/${st.totalCount}（${st.pct}%）</strong></div>
      </div>
      <div class="acct-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="cloudManualSyncClick(this)">立即同步</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="exportMasteryJson()">匯出備份 JSON</button>
        <button type="button" class="btn btn-danger-ghost btn-sm" onclick="closeAccountModal();cloudSignOut()">登出帳號</button>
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

  window.cloudRenderLeaderboard = async function () {
    const board = document.getElementById('friendsBoard');
    if (!board) return;
    if (!cloudEnabled || !currentUser || !fb) {
      board.innerHTML = '<div class="empty">請先登入 Google 帳號。</div>';
      return;
    }
    board.innerHTML = '<div class="empty">讀取排行榜中...</div>';
    try {
      const { collection, getDocs } = fb.fsMod;
      const snap = await getDocs(collection(fb.db, 'leaderboard'));
      const rows = [];
      snap.forEach(docSnap => {
        const d = docSnap.data() || {};
        rows.push({
          uid: docSnap.id,
          displayName: String(d.displayName || '匿名戰友'),
          photoURL: String(d.photoURL || ''),
          acCount: Number(d.acCount || 0),
          acCodes: Array.isArray(d.acCodes) ? d.acCodes.map(String) : [],
          greenCount: Number(d.greenCount || 0),
          lastActiveMs: tsToMs(d.lastActive),
          lastActiveStr: fmtDateStr(d.lastActive),
        });
      });
      rows.sort((a, b) =>
        b.acCount - a.acCount ||
        b.greenCount - a.greenCount ||
        b.lastActiveMs - a.lastActiveMs
      );
      if (!rows.length) {
        board.innerHTML = '<div class="empty">目前還沒有朋友上榜，快去解第一題吧！</div>';
        return;
      }

      const probs = (DATA.cpe56 && DATA.cpe56.problems) || [];
      const total = probs.length || DATA.total_count || 56;

      board.innerHTML = rows.map((r, idx) => {
        const isMe = currentUser && r.uid === currentUser.uid;
        const pct = total ? Math.round((r.acCount / total) * 100) : 0;
        const acSet = new Set(r.acCodes);
        const avatar = r.photoURL
          ? `<img class="lb-avatar" src="${escapeHtml(r.photoURL)}" alt="" referrerpolicy="no-referrer">`
          : `<span class="lb-avatar lb-avatar-fallback">${escapeHtml(r.displayName.slice(0, 1))}</span>`;
        const cellsHtml = probs.map(p => {
          const done = acSet.has(String(p.code));
          return `<span class="lb-cell ${done ? 'is-ac' : ''}" title="${escapeHtml(p.code)} · UVa ${escapeHtml(p.uva)} ${escapeHtml(p.title)}"></span>`;
        }).join('');

        const rankCls = idx < 3 ? 'lb-rank lb-rank-top' : 'lb-rank';
        return `
          <div class="lb-row ${isMe ? 'is-me' : ''}" onclick="this.classList.toggle('expanded')">
            <div class="lb-main">
              <div class="${rankCls}">#${idx + 1}</div>
              ${avatar}
              <div class="lb-info">
                <div class="lb-name-row">
                  <span class="lb-name-wrap">
                    <span class="lb-name">${escapeHtml(r.displayName)}</span>
                    ${isMe ? '<span class="badge badge-ac">你</span>' : ''}
                    <span class="lb-chevron" aria-hidden="true">▾</span>
                  </span>
                  <span class="lb-stats"><strong>${r.acCount}/${total}</strong> AC · <span class="m-dot green" aria-hidden="true"></span> ${r.greenCount} · ${escapeHtml(r.lastActiveStr)}</span>
                </div>
                <div class="plan-track"><div class="plan-fill all" style="width:${pct}%"></div></div>
              </div>
            </div>
            <div class="lb-cells">${cellsHtml}</div>
          </div>
        `;
      }).join('');
    } catch (err) {
      console.warn('Leaderboard load failed:', err);
      const code = (err && err.code) || '';
      const hint = code === 'permission-denied'
        ? 'Firestore 規則尚未發布或權限不足，請確認已依教學發布 firestore.rules。'
        : `讀取排行榜失敗（${escapeHtml(code || '請稍後再試')}）`;
      board.innerHTML = `<div class="empty">${hint}</div>`;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPush();
    }
  });

  window.addEventListener('online', () => {
    if (cloudEnabled && currentUser && fb) {
      pushNow(true);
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
