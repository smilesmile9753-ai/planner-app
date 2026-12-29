/* المزامنة بين الأجهزة. البيانات تُشفّر على الجهاز قبل إرسالها، والمال لا يدخل هنا أبداً */
(function (root) {
  const LISTS = ['tasks', 'habits', 'goals', 'focus'], MAPS = ['done', 'skip', 'log'];
  const st = (v) => JSON.stringify(v === undefined ? null : v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, y) => { o[y] = x[y]; return o; }, {}) : x));
  const eq = (a, b) => st(a) === st(b);
  const byId = (L) => new Map(L.map((x) => [x.id, x]));
  const canon = (d) => st(LISTS.map((k) => d[k].slice().sort((a, b) => (a.id < b.id ? -1 : 1))).concat([d.set]));
  const same = (a, b) => canon(a) === canon(b);

  // دمج ثلاثي: b آخر نسخة اتفق عليها الجهازان، l هذا الجهاز، r الجهاز الثاني
  function item(b, l, r) {
    if (!r) return l;
    if (!l) return b && !r.del ? Object.assign({}, r, { del: true, at: Date.now() }) : r;
    if (eq(l, r)) return r;
    const win = l.at !== r.at ? (l.at > r.at ? l : r) : st(l) > st(r) ? l : r;
    if (!b) return win;
    const pick = (x, y, z, w) => (eq(y, x) ? z : eq(z, x) ? y : w), out = {};
    new Set(Object.keys(l).concat(Object.keys(r))).forEach((k) => {
      if (MAPS.includes(k)) {
        const B = b[k] || {}, L = l[k] || {}, R = r[k] || {}, W = win[k] || {}; out[k] = {};
        new Set(Object.keys(L).concat(Object.keys(R))).forEach((d) => { const v = pick(B[d], L[d], R[d], W[d]); if (v !== undefined) out[k][d] = v; });
      } else if (k === 'steps') {
        const names = (x) => st((x.steps || []).map((s) => s.t));
        out.steps = names(l) === names(r) && names(l) === names(b) ? l.steps.map((s, i) => ({ t: s.t, done: pick(b.steps[i].done, s.done, r.steps[i].done, win.steps[i].done) })) : pick(b.steps, l.steps, r.steps, win.steps);
      } else out[k] = pick(b[k], l[k], r[k], win[k]);
    });
    out.at = Math.max(l.at, r.at);
    return out;
  }
  function merge(base, local, remote) {
    const out = { v: 1, set: {} };
    LISTS.forEach((k) => {
      const B = byId(base ? base[k] : []), L = byId(local[k]), R = byId(remote[k]);
      out[k] = [...new Set([...R.keys(), ...L.keys()])].map((i) => item(B.get(i), L.get(i), R.get(i)));
    });
    Object.keys(remote.set).forEach((k) => { out.set[k] = base && eq(remote.set[k], base.set[k]) ? local.set[k] : remote.set[k]; });
    return out;
  }
  if (typeof module !== 'undefined') { module.exports = { merge, same }; return; }

  const App = root.App, { S, U, A, F, I, btn, esc, open, top, sheet, say, render } = App;
  const KEY = 'planner.sync.v1', DATA = 'planner.v1';
  let cfg = null, run = false, again = false, timer = null, err = '', late = false;
  const enc = new TextEncoder(), copy = (d) => JSON.parse(JSON.stringify(d));
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const raw = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* يبقى في الذاكرة حتى الإغلاق */ } };
  const fail = (code) => Object.assign(new Error(code), { code });

  const memo = {};
  async function keys(secret) {
    if (memo.s === secret) return memo;
    const k = await crypto.subtle.importKey('raw', raw(secret), 'HKDF', false, ['deriveBits', 'deriveKey']);
    const p = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('planner-sync-1'), info: enc.encode(info) });
    memo.id = b64(new Uint8Array(await crypto.subtle.deriveBits(p('id'), k, 256)));
    memo.key = await crypto.subtle.deriveKey(p('data'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    memo.s = secret; return memo;
  }
  const seal = async (d, k) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, enc.encode(JSON.stringify(d))))); };
  const unseal = async (t, k) => { try { const [iv, x] = t.split('.'); return S.clean(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(iv) }, k.key, raw(x))))); } catch (e) { throw fail('data'); } };
  async function call(c, k, method, q, body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000); let r, j = null;
    try {
      r = await fetch(c.url + '/sync' + q, { method, signal: stop.signal, cache: 'no-store', headers: Object.assign({ Authorization: 'Bearer ' + k.id }, body ? { 'Content-Type': 'application/json' } : {}), body });
      if (r.status !== 204) j = await r.json().catch(() => null);
    } catch (e) { throw fail('net'); } finally { clearTimeout(t); }
    if (r.status === 204) return { status: 204 };
    if (!j) throw fail('server');
    if ([200, 409].includes(r.status) || (r.status === 404 && j.error === 'none')) return { status: r.status, body: j };
    throw fail(r.status === 413 ? 'size' : j.error === 'full' ? 'full' : 'server');
  }

  const typing = () => { const f = document.activeElement; return f && /INPUT|TEXTAREA|SELECT/.test(f.tagName); };
  const show = () => { if (sheet.open || typing()) late = true; else { late = false; render(); } };
  const plan = (ms) => { if (!cfg) return; clearTimeout(timer); timer = setTimeout(sync, ms); };

  async function round(c, k) {
    for (let n = 0; n < 5; n++) {
      const g = await call(c, k, 'GET', '?rev=' + (c.base ? c.rev : 0));
      if (cfg !== c) return;
      const remote = g.status === 204 ? c.base : g.status === 200 ? await unseal(g.body.data, k) : null, rev = g.status === 200 ? g.body.rev : g.status === 204 ? c.rev : 0;
      if (cfg !== c) return;
      const m = remote ? merge(c.base, S.data, remote) : copy(S.data);
      if (remote && !same(m, S.data)) {
        if (sheet.open) { plan(3000); return; } // لا نغيّر البيانات تحت نافذة تعديل مفتوحة
        const old = S.data; S.data = copy(m); hush = true; const ok = S.save(); hush = false;
        if (!ok) { S.data = old; throw fail('disk'); }
        App.quiet(); show();
      }
      if (remote) { c.base = copy(remote); c.rev = rev; }
      if (!remote || !same(m, remote)) {
        const p = await call(c, k, 'PUT', '', JSON.stringify({ rev, data: await seal(m, k) }));
        if (cfg !== c) return;
        if (p.status === 409) continue;
        if (p.status === 404) { c.base = null; c.rev = 0; continue; }
        c.base = copy(m); c.rev = p.body.rev;
      }
      c.last = Date.now(); keep(); return;
    }
    throw fail('server');
  }
  let hush = false;
  async function sync() {
    clearTimeout(timer);
    if (!cfg) return; if (run) { again = true; return; }
    run = true; again = false; const c = cfg;
    try { await round(c, await keys(c.secret)); err = ''; } catch (e) { err = e.code || 'server'; }
    run = false;
    if (U.view === 'settings') show();
    if (cfg && again) plan(300);
  }

  /* الإعدادات */
  const ERR = { net: 'ما في اتصال بالإنترنت، أو عنوان الخدمة غلط. بتنعاد المحاولة لحالها.', data: 'ما قدرت أفتح البيانات. تأكدي من رمز الجهاز.', size: 'البيانات أكبر من المسموح للمزامنة.', full: 'الخدمة وصلت لأقصى عدد من المساحات.', disk: 'مساحة هذا الجهاز ممتلئة.', server: 'الخدمة مش شغّالة صح. جرّبي بعد شوي.', none: 'هذا الرمز مش موجود بالخدمة. انسخيه من جديد من الجهاز الأول.', form: 'هذا مش عنوان خدمة ولا رمز جهاز.' };
  const ago = () => { if (!cfg.last) return 'لسا ما تزامن'; const n = Math.floor((Date.now() - cfg.last) / 60000); return n < 1 ? 'آخر مزامنة: هلأ' : n < 60 ? `آخر مزامنة: قبل ${n} دقيقة` : n < 1440 ? `آخر مزامنة: قبل ${Math.floor(n / 60)} ساعة` : `آخر مزامنة: قبل ${Math.floor(n / 1440)} يوم`; };
  const code = () => cfg.url + '/#' + cfg.secret;
  const box = () => `<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">المزامنة</h2>${cfg ? '<span class="s">شغّالة</span>' : ''}</div>${cfg ? `<p class="s">${err ? ERR[err] : ago()}</p><div class="chips" style="padding:10px 0">${btn('synccode', 'ربط جهاز ثاني', 'pill')}${btn('syncnow', 'زامني هلأ', 'pill')}</div>${btn('syncoff', 'إيقاف المزامنة على هذا الجهاز', 'link')}` : `<p class="s">على أول جهاز اكتبي عنوان الخدمة. على الجهاز الثاني الصقي رمز الربط من الجهاز الأول.</p><form data-f="sync" class="row" style="padding-top:10px"><input name="c" id="synci" class="inp" dir="ltr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="عنوان الخدمة أو رمز الربط" placeholder="https://"><button class="pill">تشغيل</button></form>`}<p class="s" style="padding-top:6px">المال ما بيتزامن أبداً، وبيضل على الآيفون.</p></section>`;
  function read(v) {
    v = v.trim().replace(/\s+/g, ''); if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    let u; try { u = new URL(v); } catch (e) { return null; }
    const local = /^(localhost|127\.0\.0\.1)$/.test(u.hostname);
    if ((u.protocol !== 'https:' && !local) || (!local && !u.hostname.includes('.'))) return null;
    const secret = u.hash.slice(1); if (secret && !/^[A-Za-z0-9_-]{22}$/.test(secret)) return null;
    return { url: u.origin, secret };
  }
  F.sync = async (f, form) => {
    const r = read(f.c.value), b = form.querySelector('button'); if (!r) return say(ERR.form);
    b.disabled = true; b.textContent = 'لحظة…';
    const c = { url: r.url, secret: r.secret || b64(crypto.getRandomValues(new Uint8Array(16))), rev: 0, base: null, last: 0 };
    try {
      const k = await keys(c.secret), g = await call(c, k, 'GET', '?rev=0').catch((e) => (e.code === 'server' ? call(c, k, 'GET', '?rev=0') : Promise.reject(e)));
      if (r.secret && g.status === 404) throw fail('none');
      if (g.status === 200) await unseal(g.body.data, k);
      cfg = c; keep(); await sync();
      if (err) { const e = err; cfg = null; localStorage.removeItem(KEY); throw fail(e); }
      if (document.activeElement) document.activeElement.blur();
      say(r.secret ? 'انربط الجهاز، وبياناته صارت مشتركة' : 'اشتغلت المزامنة. اربطي الجهاز الثاني'); render();
    } catch (e) { err = ''; say(ERR[e.code] || ERR.server); b.disabled = false; b.textContent = 'تشغيل'; }
  };
  A.syncnow = async () => { await sync(); if (cfg) say(err ? ERR[err] : 'كل شي متزامن'); };
  A.synccode = () => {
    open(`${top('ربط جهاز ثاني')}<p class="s">انسخي الرمز، وعلى الجهاز الثاني افتحي مخططي من أيقونته، ثم الإعدادات، والصقيه بخانة المزامنة.</p><input class="inp" id="codei" dir="ltr" readonly aria-label="رمز الربط" value="${esc(code())}"><button type="button" class="cta" data-x="copy">نسخ الرمز</button><p class="s">هذا الرمز بيفتح كل بياناتك المتزامنة. لا ترسليه لحدا.</p>`);
    sheet.on = { stay: { copy: async () => { const i = document.getElementById('codei'), b = sheet.querySelector('[data-x=copy]'); try { await navigator.clipboard.writeText(i.value); b.textContent = 'انتسخ'; } catch (e) { i.focus(); i.select(); b.textContent = 'انسخيه من الخانة فوق'; } } } };
  };
  A.syncoff = () => {
    open(`${top('إيقاف المزامنة')}<p>بياناتك بتضل على هذا الجهاز، بس ما بتوصله تعديلات الجهاز الثاني. إذا هذا آخر جهاز مربوط، احفظي الرمز أولاً من «ربط جهاز ثاني»، لأنه ما بيرجع.</p><button type="button" class="cta" data-x="off">إيقاف</button>`);
    sheet.on = { off: () => { cfg = null; err = ''; clearTimeout(timer); localStorage.removeItem(KEY); render(); say('توقفت المزامنة على هذا الجهاز'); } };
  };

  const load = () => { cfg = null; try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && c.url && c.secret) { cfg = { url: c.url, secret: c.secret, rev: +c.rev || 0, base: c.base ? S.clean(c.base) : null, last: +c.last || 0 }; if (!cfg.base) cfg.rev = 0; } } catch (e) { /* بدون مزامنة */ } };
  const start = () => {
    load();
    // إذا ضاعت بيانات الجهاز نرجّعها من الخدمة، ولا نعتبرها محذوفة
    if (cfg && (S.broken || !localStorage.getItem(DATA))) { cfg.base = null; cfg.rev = 0; }
    S.changed = () => { if (!hush) plan(1500); };
    S.join = (a, b) => (cfg ? merge(null, a, b) : b);
    addEventListener('online', () => plan(500));
    document.addEventListener('visibilitychange', () => { if (cfg) (document.hidden ? sync() : plan(200)); });
    setInterval(() => { if (!document.hidden) sync(); }, 60000);
    const settle = () => setTimeout(() => { if (late && !sheet.open && !typing()) { late = false; render(); } }, 250);
    document.addEventListener('focusout', settle); sheet.addEventListener('close', settle);
    // نافذة ثانية لنفس التطبيق على نفس الجهاز
    addEventListener('storage', (e) => { if (e.key === DATA || e.key === KEY) { if (localStorage.getItem(DATA)) S.load(); load(); show(); } });
    plan(300);
  };
  // طلب لخدمات أخرى على نفس الخدمة، مثل محادثة الأهداف، بإذن مساحة المزامنة
  const post = async (path, body) => {
    if (!cfg) throw fail('off'); const k = await keys(cfg.secret), stop = new AbortController(), t = setTimeout(() => stop.abort(), 90000); let r, j;
    try { r = await fetch(cfg.url + path, { method: 'POST', signal: stop.signal, cache: 'no-store', headers: { Authorization: 'Bearer ' + k.id, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); j = await r.json().catch(() => null); } catch (e) { throw fail('net'); } finally { clearTimeout(t); }
    if (r.ok && j) return j;
    throw fail(!j ? 'server' : j.error === 'path' || j.error === 'method' ? 'old' : j.error);
  };
  root.Sync = { box, start, sync, merge, post, state: () => ({ cfg, err, run }) };
})(typeof window !== 'undefined' ? window : globalThis);
