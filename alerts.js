/* تنبيهات المواعيد المهمة. الجهاز يحسب المواعيد ويشفّر نصها، والخدمة ترسلها بوقتها بدون ما تقرأها */
(function (root) {
  const enc = new TextEncoder(), join = (...L) => { const o = new Uint8Array(L.reduce((n, x) => n + x.length, 0)); let i = 0; L.forEach((x) => { o.set(x, i); i += x.length; }); return o; };
  const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const raw = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  // تشفير الإشعار حسب RFC 8291 (aes128gcm): لا يفتحه إلا الجهاز صاحب الاشتراك
  async function seal(text, sub) {
    const pub = raw(sub.p), me = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), mine = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
    const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', pub, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, me.privateKey, 256);
    const hk = async (key, salt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
    const ikm = await hk(shared, raw(sub.a), join(enc.encode('WebPush: info\0'), pub, mine), 32), salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', await hk(ikm, salt, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']), iv = await hk(ikm, salt, enc.encode('Content-Encoding: nonce\0'), 12);
    return b64(join(salt, new Uint8Array([0, 0, 16, 0, 65]), mine, new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(enc.encode(text), new Uint8Array([2]))))));
  }
  const App = root.App, { C, S, U, A, btn, sheet, say, render } = App, Y = root.Sync, KEY = 'planner.push.v1', DAYS = 30, MAXN = 60;

  // إشعارات الأيام الجاية: المهم فقط، صباح يومه وقبله بمدة. بلا ساعة: الصباح فقط
  const plan = (now) => {
    const { am, bef } = S.data.set, out = [], at = (iso, min) => { const p = C.parts(iso); return new Date(p.y, p.m - 1, p.d, 0, min).getTime(); };
    for (let i = 0; i <= DAYS; i++) {
      const d = C.add(C.today(), i);
      S.on(d).filter((t) => t.important && !t.done[d]).forEach((t) => {
        const m = t.time ? C.mins(t.time) : null, w = S.when(t), body = t.title.slice(0, 200) + (w ? '، ' + (t.time ? 'الساعة ' : '') + w : '');
        if (m === null || m - bef > C.mins(am)) out.push({ k: t.id + '|' + d + '|a', at: at(d, C.mins(am)), t: 'موعد مهم اليوم', b: body });
        if (m !== null) out.push({ k: t.id + '|' + d + '|b', at: at(d, m - bef), t: { 15: 'بعد ربع ساعة', 30: 'بعد نص ساعة', 60: 'بعد ساعة', 120: 'بعد ساعتين' }[bef], b: body });
      });
    }
    const L = out.filter((x) => x.at > now).sort((a, b) => a.at - b.at).slice(0, MAXN);
    // المواعيد المهمة أولاً، ثم الأذكار، والماء يأخذ ما بقي من العدد فقط
    L.push(...App.dhikrPlan(now, at).slice(0, MAXN - L.length));
    return L.concat(App.waterPlan(now, at).slice(0, MAXN - L.length)).sort((a, b) => a.at - b.at);
  };

  let st = {}, sub = null, busy = false, again = false, first = true;
  try { st = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { st = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* يُعاد الإرسال بالمرة الجاية */ } };
  const can = 'serviceWorker' in navigator && 'PushManager' in root && 'Notification' in root;
  const here = () => !!(sub && st.on && Notification.permission === 'granted');
  const show = () => { const f = document.activeElement; if (U.view === 'settings' && !sheet.open && !(f && /INPUT|TEXTAREA|SELECT/.test(f.tagName))) render(); };
  const take = (r) => { st.key = r.key; st.subs = r.subs; keep(); };
  const subscribe = async () => { const reg = await navigator.serviceWorker.ready; sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(st.key) }); const k = sub.toJSON().keys; take(await Y.post('/push', { op: 'on', e: sub.endpoint, p: k.p256dh, a: k.auth })); };

  // بعد كل مزامنة ناجحة: نرسل الخطة إذا تغيّرت، من أي جهاز، لكل جهاز مشغّل التنبيهات
  async function refresh() {
    if (busy) { again = true; return; } busy = true; again = false;
    try {
      if (first) {
        take(await Y.post('/push', { op: 'get' }));
        // الاشتراك ممكن يتغير من نظام الجهاز، فنرجّعه إذا كان مشغّلاً
        if (can && st.on && Notification.permission === 'granted') { const reg = await navigator.serviceWorker.ready; sub = await reg.pushManager.getSubscription(); if (!sub || !st.subs.some((x) => x.e === sub.endpoint)) await subscribe(); }
        first = false; show();
      }
      const id = Y.state().cfg, L = plan(Date.now()), subs = st.subs || [], sig = JSON.stringify([id && id.secret ? id.secret.slice(0, 4) : '', subs.map((x) => x.e), L]);
      const h = b64(await crypto.subtle.digest('SHA-256', enc.encode(sig)));
      if (h !== st.sig && (subs.length || st.sig)) {
        const jobs = []; for (const x of L) for (const [i, s] of subs.slice(0, 3).entries()) jobs.push({ k: x.k + '|' + i, at: x.at, e: s.e, body: await seal(JSON.stringify({ t: x.t, b: x.b, k: x.k }), s) });
        await Y.post('/push', { op: 'plan', jobs }); st.sig = h; keep();
      }
      st.err = '';
    } catch (e) { st.err = e.code || 'server'; }
    busy = false; if (again) refresh();
  }
  App.alertsOn = () => can && here();
  App.synced = () => { refresh(); };
  // عند الخروج من الحساب نوقف إشعارات هذا الجهاز
  App.leaving = async () => { try { if (sub) { const e = sub.endpoint; await sub.unsubscribe(); await Y.post('/push', { op: 'off', e }); } } catch (e) { /* الاشتراك الملغى تحذفه الخدمة لحالها */ } sub = null; st = {}; first = true; keep(); };

  const MSG = { old: 'خدمة Cloudflare لسا على الكود القديم.', net: 'ما في اتصال بالإنترنت. جرّبي مرة ثانية.', none: 'اضغطي «زامني هلأ» أول، وبعدها جرّبي.', off: 'التنبيهات بتحتاج حساب المزامنة. سجّلي أول من الأسفل.' };
  A.alon = async () => {
    if (!st.key) { say(MSG[st.err] || 'لحظة، عم بجهّز التنبيهات. جرّبي بعد ثواني'); first = true; refresh(); return; }
    try {
      const p = await Notification.requestPermission(); if (p !== 'granted') { say('الإشعارات مش مسموحة. اسمحي فيها من إعدادات الجهاز، ثم الإشعارات، ثم مخططي'); return render(); }
      await subscribe(); st.on = true; keep(); render(); say('اشتغلت التنبيهات على هذا الجهاز'); refresh();
    } catch (e) { say(MSG[e.code] || 'ما قدرت أشغّل التنبيهات. جرّبي مرة ثانية'); }
  };
  A.aloff = async () => {
    try { if (sub) { const e = sub.endpoint; take(await Y.post('/push', { op: 'off', e })); await sub.unsubscribe(); } sub = null; st.on = false; keep(); render(); say('توقفت التنبيهات على هذا الجهاز'); refresh(); } catch (e) { say(MSG[e.code] || 'ما قدرت أوقفها. جرّبي مرة ثانية'); }
  };
  A.altest = async () => {
    try { const k = sub.toJSON().keys; await Y.post('/push', { op: 'test', e: sub.endpoint, body: await seal(JSON.stringify({ t: 'تجربة من مخططي', b: 'التنبيهات شغّالة على هذا الجهاز', k: 'test' }), { p: k.p256dh, a: k.auth }) }); say('بيوصلك إشعار خلال دقيقة أو دقيقتين. سكّري التطبيق وجرّبي'); } catch (e) { say(MSG[e.code] || 'ما قدرت أرسل. جرّبي مرة ثانية'); }
  };
  App.alerts = () => {
    const s = S.data.set, opt = (v, t, c) => `<option value="${v}" ${String(v) === String(c) ? 'selected' : ''}>${t}</option>`, on = can && here(), cfg = Y.state().cfg;
    const phone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
    const why = !cfg ? 'التنبيهات بتحتاج حساب المزامنة. سجّلي أول من قسم «الحساب والمزامنة» تحت.' : !can ? (phone ? 'افتحي مخططي من أيقونته على الشاشة الرئيسية حتى تشتغل الإشعارات. من Safari: مشاركة، ثم «إضافة إلى الشاشة الرئيسية».' : 'هذا المتصفح ما بيدعم الإشعارات.') : '';
    return `<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">التنبيهات</h2>${on ? '<span class="s">شغّالة على هذا الجهاز</span>' : ''}</div><p class="s">إشعار مكتوب للمهام المعلّمة «موعد مهم». والأذكار والماء إلهم إعداداتهم تحت.</p>${why ? `<p class="s" style="padding-top:6px">${why}</p>` : `
<label class="row set"><span>إشعار الصباح</span><select data-s="am">${[6, 7, 8, 9, 10, 11, 12].map((h) => opt(C.pad(h) + ':00', C.clock(h * 60), s.am)).join('')}</select></label>
<label class="row set"><span>قبل الموعد</span><select data-s="bef">${[[15, 'ربع ساعة'], [30, 'نص ساعة'], [60, 'ساعة'], [120, 'ساعتين']].map(([v, t]) => opt(v, t, s.bef)).join('')}</select></label>
<div class="chips" style="padding:10px 0">${on ? btn('altest', 'جرّبي إشعار', 'pill') + btn('aloff', 'إيقاف على هذا الجهاز', 'pill') : btn('alon', 'شغّلي التنبيهات', 'pill dark')}</div><p class="s">اسم الموعد بيتشفّر على جهازك، والخدمة بتعرف وقت الإرسال بس. الاسم بيظهر على شاشة القفل.</p>`}</section>`;
  };
  // الضغط على إشعار يفتح مكانه. نافذة تعديل مفتوحة لا نغلقها، حتى لا يضيع المكتوب
  const arrive = (k) => { if (!Object.prototype.hasOwnProperty.call(App.arrive, k) || sheet.open) return; U.now = C.today(); App.arrive[k](); };
  const start = App.start;
  App.start = () => { start(); const k = location.hash.slice(1); if (App.arrive[k]) { history.replaceState(null, '', location.pathname); arrive(k); } };
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => arrive(e.data));
  root.Alerts = { plan, seal, refresh };
})(window);
