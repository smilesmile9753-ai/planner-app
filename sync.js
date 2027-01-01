/* المزامنة بين الأجهزة. البيانات تُشفّر على الجهاز قبل إرسالها، والمال لا يدخل هنا أبداً */
(function (root) {
  const LISTS = ['tasks', 'habits', 'goals', 'focus', 'dhikr', 'dtext', 'mood', 'water', 'walk'], MAPS = ['done', 'skip', 'log', 'ord', 'notes', 'ex', 'clog'];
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
    // يوم الأذكار له نفس المعرّف في كل جهاز، فندمج ما في الجهازين حتى قبل أول مزامنة
    if (!b) { if (!/^(\d{4}-\d{2}-\d{2}|b\d{1,4}|order)$/.test(l.id)) return win; b = {}; }
    const pick = (x, y, z, w) => (eq(y, x) ? z : eq(z, x) ? y : w), out = {};
    new Set(Object.keys(l).concat(Object.keys(r))).forEach((k) => {
      // خانة ناقصة من جهاز: نسخته أقدم ولا يعرفها، فنبقيها كما هي في الثاني
      if (l[k] === undefined || r[k] === undefined) out[k] = l[k] === undefined ? r[k] : l[k];
      else if (MAPS.includes(k)) {
        const B = b[k] || {}, L = l[k] || {}, R = r[k] || {}, W = win[k] || {}; out[k] = {};
        new Set(Object.keys(L).concat(Object.keys(R))).forEach((d) => { const v = pick(B[d], L[d], R[d], W[d]); if (v !== undefined) out[k][d] = v; });
      } else if (k === 'steps') {
        // نفس الخطوات ولو بترتيب مختلف: الترتيب من جهاز، والإنجاز من الجهازين. رقم التكرار يميّز الأسماء المتشابهة
        const keys = (x) => { const n = {}; return (x.steps || []).map((s) => { n[s.t] = (n[s.t] || 0) + 1; return n[s.t] + '|' + s.t; }); }, kb = keys(b), kl = keys(l), kr = keys(r), set = (k) => st(k.slice().sort());
        const at = (x, k, i) => x.steps[k.indexOf(i)], did = (s) => (s.n > 1 ? s.c || 0 : s.done ? 1 : 0);
        // الخطوة المكررة: ما أُنجز على كل جهاز منذ آخر اتفاق ينجمع
        const one = (i) => {
          const B = at(b, kb, i), L = at(l, kl, i), R = at(r, kr, i), W = at(win, keys(win), i), o = { t: L.t, done: pick(B.done, L.done, R.done, W.done) };
          const n = L.n === undefined ? R.n : R.n === undefined ? L.n : pick(B.n, L.n, R.n, W.n); if (n === undefined) return o;
          o.n = n; if (n > 1) { o.c = L.n === undefined ? did(R) : R.n === undefined ? did(L) : Math.max(0, Math.min(n, did(L) + did(R) - did(B))); o.done = o.c >= n; } return o;
        };
        out.steps = set(kl) === set(kr) && set(kl) === set(kb) ? pick(kb, kl, kr, keys(win)).map(one) : pick(b.steps, l.steps, r.steps, win.steps);
      } else out[k] = pick(b[k], l[k], r[k], win[k]);
    });
    out.at = Math.max(l.at, r.at);
    return out;
  }
  function merge(base, local, remote) {
    const out = { v: 1, set: {} };
    LISTS.forEach((k) => {
      const B = byId((base && base[k]) || []), L = byId(local[k]), R = byId(remote[k]);
      out[k] = [...new Set([...R.keys(), ...L.keys()])].map((i) => item(B.get(i), L.get(i), R.get(i)));
    });
    new Set(Object.keys(local.set).concat(Object.keys(remote.set))).forEach((k) => { out.set[k] = remote.set[k] === undefined ? local.set[k] : local.set[k] === undefined ? remote.set[k] : base && eq(remote.set[k], base.set[k]) ? local.set[k] : remote.set[k]; });
    return out;
  }
  if (typeof module !== 'undefined') { module.exports = { merge, same }; return; }

  const App = root.App, { S, U, A, F, I, btn, esc, open, top, sheet, say, render } = App;
  const KEY = 'planner.sync.v1', DATA = 'planner.v1';
  const home = () => root.PLANNER_SERVICE || 'https://planner-sync.smilesmile9753.workers.dev';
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
  async function call(c, k, method, q, body, again) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000); let r, j = null;
    try {
      r = await fetch(c.url + '/sync' + q, { method, signal: stop.signal, cache: 'no-store', headers: Object.assign({ Authorization: 'Bearer ' + k.id }, body ? { 'Content-Type': 'application/json' } : {}), body });
      if (r.status !== 204) j = await r.json().catch(() => null);
    } catch (e) { throw fail('net'); } finally { clearTimeout(t); }
    if (r.status === 204) return { status: 204 };
    if (!j) throw fail('server');
    if (r.status === 503 && !again) return call(c, k, method, q, body, true); // أول استعمال ينشئ الجداول
    if ([200, 409].includes(r.status) || (r.status === 404 && j.error === 'none')) return { status: r.status, body: j };
    throw fail(r.status === 413 ? 'size' : j.error === 'full' || j.error === 'closed' ? j.error : 'server');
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
    try { await round(c, await keys(c.secret)); err = ''; if (cfg === c && App.synced) App.synced(); } catch (e) { err = e.code || 'server'; }
    run = false;
    if (U.view === 'settings') show();
    if (cfg && again) plan(300);
  }

  /* الإعدادات */
  const ERR = { login: 'الإيميل أو كلمة السر مش صحيحة.', wait: 'محاولات كثيرة. استني كم دقيقة وجرّبي.', taken: 'هذا الإيميل مسجل من جهاز ثاني. أوقفي المزامنة هون، وبعدها ادخلي من «عندي حساب».', closed: 'في حساب مسجل من قبل. ادخلي من «عندي حساب».', old: 'خدمة المزامنة لسا على الكود القديم.', net: 'ما في اتصال بالإنترنت. بتنعاد المحاولة لحالها.', data: 'ما قدرت أفتح البيانات. تأكدي من رمز الجهاز.', size: 'البيانات أكبر من المسموح للمزامنة.', full: 'الخدمة وصلت لأقصى عدد من المساحات.', disk: 'مساحة هذا الجهاز ممتلئة.', server: 'الخدمة مش شغّالة صح. جرّبي بعد شوي.', none: 'هذا الرمز مش موجود بالخدمة. انسخيه من جديد من الجهاز الأول.', form: 'هذا مش رمز ربط صحيح.' };
  const ago = () => { if (!cfg.last) return 'لسا ما تزامن'; const n = Math.floor((Date.now() - cfg.last) / 60000); return n < 1 ? 'آخر مزامنة: هلأ' : n < 60 ? `آخر مزامنة: قبل ${n} دقيقة` : n < 1440 ? `آخر مزامنة: قبل ${Math.floor(n / 60)} ساعة` : `آخر مزامنة: قبل ${Math.floor(n / 1440)} يوم`; };
  const code = () => cfg.url + '/#' + cfg.secret;
  const field = (t, inner) => `<label class="field">${t}${inner}</label>`, NOTE = '<p class="s" style="padding-top:6px">المال ما بيتزامن أبداً، وبيضل على الآيفون.</p>';
  const box = () => `<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">الحساب والمزامنة</h2>${cfg ? '<span class="s">شغّالة</span>' : ''}</div>${cfg ? `<p class="s">${err ? ERR[err] || ERR.server : ago()}</p>${cfg.mail ? `<div class="row" style="min-height:44px"><span>حسابك</span><span class="s" dir="ltr">${esc(cfg.mail)}</span></div>` : '<p class="s" style="padding-top:6px">سجّلي بإيميلك حتى تدخلي على أي جهاز، وترجع بياناتك إذا ضاع الهاتف.</p>'}<div class="chips" style="padding:10px 0">${cfg.mail ? btn('mailpass', 'تغيير كلمة السر', 'pill') : btn('mailnew', 'تسجيل بإيميل', 'pill dark')}${btn('syncnow', 'زامني هلأ', 'pill')}${cfg.mail ? '' : btn('synccode', 'رمز الربط', 'pill')}</div>${btn('syncoff', cfg.mail ? 'تسجيل الخروج من هذا الجهاز' : 'إيقاف المزامنة على هذا الجهاز', 'link')}` : `<p class="s">سجّلي مرة واحدة، وادخلي بنفس الإيميل على الآيفون والآيباد. بياناتك بتتشفّر على جهازك قبل ما تنرفع.</p><div class="chips" style="padding:10px 0">${btn('mailnew', 'إنشاء حساب', 'pill dark')}${btn('mailin', 'عندي حساب', 'pill')}</div>${btn('codein', 'عندي رمز ربط', 'link')}`}${NOTE}</section>`;

  /* الدخول بالإيميل: كلمة السر لا تغادر الجهاز. نشتق منها إثباتاً للدخول، ومفتاحاً يقفل سر المزامنة */
  const words = (s) => enc.encode(s), sha = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', words(s)));
  const strong = (p) => p.length >= 10 && /[A-Za-z\u0600-\u06FF]/.test(p) && /[0-9٠-٩]/.test(p);
  const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) && m.length <= 200;
  async function derive(mail, pass) {
    const k = await crypto.subtle.importKey('raw', words(pass.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    const x = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: await sha('planner-account-1|' + mail), iterations: 310000 }, k, 512));
    return { acct: b64(await sha('planner-mail-1|' + mail)), auth: b64(x.subarray(0, 32)), key: await crypto.subtle.importKey('raw', x.subarray(32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }
  const wrap = async (secret, key) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, words(secret)))); };
  const unwrap = async (t, key) => { try { const [iv, x] = t.split('.'), s = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(iv) }, key, raw(x))); if (/^[A-Za-z0-9_-]{22}$/.test(s)) return s; } catch (e) { /* رسالة موحدة بالأسفل */ } throw fail('data'); };
  const fresh = (secret, url, mail) => ({ url, secret, rev: 0, base: null, last: 0, mail: mail || '' });
  // يربط هذا الجهاز بمساحة. إذا فشل يرجع كما كان
  async function join(c, must) {
    const k = await keys(c.secret), g = await call(c, k, 'GET', '?rev=0');
    if (must && g.status === 404) throw fail('none');
    if (g.status === 200) await unseal(g.body.data, k);
    if (sheet.open) sheet.close(); // المزامنة تنتظر إغلاق النوافذ
    cfg = c; keep(); await sync();
    if (err) { const e = err; err = ''; cfg = null; localStorage.removeItem(KEY); render(); throw fail(e); }
  }
  const secret = () => b64(crypto.getRandomValues(new Uint8Array(16)));
  // نموذج موحد: يعرض الخطأ داخل النافذة، ويمنع الضغط المكرر
  function form(title, body, cta, fn) {
    open(`${top(title)}${body}<p class="err" data-err role="alert"></p><button class="cta" value="ok">${cta}</button>`);
    const b = sheet.querySelector('.cta'), bad = (t) => { const e = sheet.querySelector('[data-err]'); if (sheet.open && b.isConnected && e) { e.textContent = t; b.disabled = false; b.textContent = cta; } else say(t); };
    sheet.on = { ok: (f) => { if (b.disabled) return false; bad(''); b.disabled = true; b.textContent = 'لحظة…'; fn(f).catch((e) => bad(e.show || ERR[e.code] || ERR.server)); return false; } };
  }
  const stop = (t) => Object.assign(new Error(t), { show: t });
  const mailF = (v) => field('الإيميل', `<input name="mail" type="email" inputmode="email" autocomplete="username" dir="ltr" autocapitalize="off" spellcheck="false" required value="${esc(v || '')}">`);
  const passF = (n, t, a) => field(t, `<input name="${n}" type="password" autocomplete="${a}" dir="ltr" required>`);
  const pair = (f) => { if (!strong(f.p.value)) throw stop('كلمة السر لازم 10 حروف وأرقام على الأقل'); if (f.p.value !== f.p2.value) throw stop('كلمتا السر مش متطابقتين'); return f.p.value; };
  const mailOf = (f) => { const m = f.mail.value.trim().toLowerCase(); if (!mailOk(m)) throw stop('اكتبي الإيميل بشكل صحيح'); return m; };
  const WARN = '<p class="s">10 حروف وأرقام على الأقل. إذا اقترح الآيفون كلمة سر قوية، اقبليها، وبتنحفظ عندك. ما بيوصلك إيميل تأكيد، فتأكدي من كتابته.</p>';
  A.mailnew = () => form(cfg ? 'تسجيل بإيميل' : 'إنشاء حساب', mailF() + passF('p', 'كلمة السر', 'new-password') + passF('p2', 'كلمة السر مرة ثانية', 'new-password') + WARN, 'إنشاء الحساب', async (f) => {
    const m = mailOf(f), p = pair(f), k = await derive(m, p);
    if (!cfg) await join(fresh(secret(), home()));
    await post('/account', { acct: k.acct, auth: k.auth, box: await wrap(cfg.secret, k.key) });
    cfg.mail = m; keep(); if (sheet.open) sheet.close(); render(); say('انعمل حسابك. ادخلي بنفس الإيميل على جهازك الثاني');
  });
  A.mailin = () => form('الدخول لحسابك', mailF() + passF('p', 'كلمة السر', 'current-password') + '<p class="s">اللي على هذا الجهاز بينضاف لبيانات حسابك، وما بينمسح شي.</p>', 'دخول', async (f) => {
    const m = mailOf(f), k = await derive(m, f.p.value), r = await post('/login', { acct: k.acct, auth: k.auth }, true);
    await join(fresh(await unwrap(r.box, k.key), home(), m), true); render(); say('أهلاً، بياناتك وصلت لهذا الجهاز');
  });
  A.mailpass = () => form('تغيير كلمة السر', `<input type="email" autocomplete="username" value="${esc(cfg.mail)}" readonly hidden>` + passF('p', 'كلمة السر الجديدة', 'new-password') + passF('p2', 'الجديدة مرة ثانية', 'new-password') + '<p class="s">الأجهزة الداخلة بتضل داخلة. الجديدة بتلزمك بس لما تدخلي من جهاز ثاني.</p>', 'حفظ', async (f) => {
    const k = await derive(cfg.mail, pair(f)); await post('/account', { acct: k.acct, auth: k.auth, box: await wrap(cfg.secret, k.key) }); sheet.close(); say('تغيّرت كلمة السر');
  });
  A.codein = () => form('رمز الربط', field('الصقي الرمز من الجهاز الأول', '<input name="c" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" required>'), 'ربط', async (f) => {
    const r = read(f.c.value); if (!r || !r.secret) throw fail('form'); await join(fresh(r.secret, r.url), true); render(); say('انربط الجهاز، وبياناته صارت مشتركة');
  });
  function read(v) {
    v = v.trim().replace(/\s+/g, ''); if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    let u; try { u = new URL(v); } catch (e) { return null; }
    const local = /^(localhost|127\.0\.0\.1)$/.test(u.hostname);
    if ((u.protocol !== 'https:' && !local) || (!local && !u.hostname.includes('.'))) return null;
    const secret = u.hash.slice(1); if (secret && !/^[A-Za-z0-9_-]{22}$/.test(secret)) return null;
    return { url: u.origin, secret };
  }
  A.syncnow = async () => { await sync(); if (cfg) say(err ? ERR[err] : 'كل شي متزامن'); };
  A.synccode = () => {
    open(`${top('ربط جهاز ثاني')}<p class="s">انسخي الرمز، وعلى الجهاز الثاني افتحي مخططي من أيقونته، ثم الإعدادات، ثم «عندي رمز ربط».</p><input class="inp" id="codei" dir="ltr" readonly aria-label="رمز الربط" value="${esc(code())}"><button type="button" class="cta" data-x="copy">نسخ الرمز</button><p class="s">هذا الرمز بيفتح كل بياناتك المتزامنة. لا ترسليه لحدا.</p>`);
    sheet.on = { stay: { copy: async () => { const i = document.getElementById('codei'), b = sheet.querySelector('[data-x=copy]'); try { await navigator.clipboard.writeText(i.value); b.textContent = 'انتسخ'; } catch (e) { i.focus(); i.select(); b.textContent = 'انسخيه من الخانة فوق'; } } } };
  };
  A.syncoff = () => {
    open(`${top('إيقاف المزامنة')}<p>بياناتك بتضل على هذا الجهاز، بس ما بتوصله تعديلات الجهاز الثاني. ${cfg.mail ? 'بترجعي بنفس الإيميل وكلمة السر.' : 'إذا هذا آخر جهاز مربوط، سجّلي بإيميل أولاً، لأنه بدونه ما في طريقة ترجعي لبياناتك المتزامنة.'}</p><button type="button" class="cta" data-x="off">إيقاف</button>`);
    sheet.on = { off: async () => { if (App.leaving) await App.leaving(); cfg = null; err = ''; clearTimeout(timer); localStorage.removeItem(KEY); render(); say('توقفت المزامنة على هذا الجهاز'); } };
  };

  const load = () => { cfg = null; try { const c = JSON.parse(localStorage.getItem(KEY)); if (c && c.url && c.secret) { cfg = { url: c.url, secret: c.secret, rev: +c.rev || 0, base: c.base ? S.clean(c.base) : null, last: +c.last || 0, mail: typeof c.mail === 'string' ? c.mail.slice(0, 200) : '' }; if (!cfg.base) cfg.rev = 0; } } catch (e) { /* بدون مزامنة */ } };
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
  const post = async (path, body, open0, again) => {
    if (!cfg && !open0) throw fail('off'); const id = open0 ? '' : (await keys(cfg.secret)).id, stop = new AbortController(), t = setTimeout(() => stop.abort(), 90000); let r, j;
    try { r = await fetch((open0 ? home() : cfg.url) + path, { method: 'POST', signal: stop.signal, cache: 'no-store', headers: Object.assign({ 'Content-Type': 'application/json' }, id ? { Authorization: 'Bearer ' + id } : {}), body: JSON.stringify(body) }); j = await r.json().catch(() => null); } catch (e) { throw fail('net'); } finally { clearTimeout(t); }
    if (r.ok && j) return j;
    if (r.status === 503 && !again) return post(path, body, open0, true);
    throw fail(!j ? 'server' : j.error === 'path' || j.error === 'method' ? 'old' : j.error);
  };
  root.Sync = { box, start, sync, merge, post, state: () => ({ cfg, err, run }) };
})(typeof window !== 'undefined' ? window : globalThis);
