/* حفظ البيانات على الجهاز. كل عنصر له معرّف ووقت تعديل، تعتمد عليهما المزامنة */
(function () {
  const C = window.Core, P = window.Parse, KEY = 'planner.v1';
  const blank = () => ({ v: 1, tasks: [], habits: [], goals: [], focus: [], dhikr: [], dtext: [], mood: [], water: [], walk: [], set: { hijri: 0, week: 0, am: '10:00', bef: 60 } });
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const str = (s, n) => String(s == null ? '' : s).slice(0, n);
  const PRAY = Object.keys(C.PRAYERS), COL = ['vi', 'pi', 'am', 'bl'], ICONS = ['walk', 'book', 'chat', 'pen', 'cup', 'star'];

  // فترات إيقاف العادة: من يوم a حتى قبل يوم b، و b فارغ ما دامت متوقفة
  const pauses = (L) => (Array.isArray(L) ? L : []).filter((p) => p && isDay(p.a) && (p.b == null || (isDay(p.b) && p.b > p.a))).map((p) => ({ a: p.a, b: p.b || null }));
  function cleanRepeat(r) {
    if (!r) return null;
    if (r.type === 'daily') return { type: 'daily' };
    if (r.type === 'weekly' && Array.isArray(r.days)) { const days = r.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7); return days.length ? { type: 'weekly', days } : null; }
    if (r.type === 'monthly' && r.day >= 1 && r.day <= 31) return { type: 'monthly', day: Math.floor(r.day) };
    return null;
  }
  // خانات جديدة تُكتب فقط إذا كانت موجودة، حتى لا يمسحها جهاز ما زال على نسخة أقدم
  const extra = (g) => ({ ...course(g),
    ...(g.from === '' || isDay(g.from) ? { from: g.from } : {}), ...(typeof g.hab === 'string' ? { hab: str(g.hab, 40) } : {}), ...(typeof g.gift === 'string' ? { gift: str(g.gift, 120) } : {}), ...(typeof g.par === 'string' ? { par: str(g.par, 40), ps: str(g.ps, 200) } : {}),
    ...(g.notes && typeof g.notes === 'object' ? { notes: Object.fromEntries(Object.entries(g.notes).filter(([k, x]) => /^[a-z0-9]{6,24}$/.test(k) && x && isDay(x.d) && x.t).map(([k, x]) => [k, { d: x.d, t: str(x.t, 200) }])) } : {}) });
  // هدف الكورس بالدقائق: cl مدته، cp ما خلص قبل البداية، cs الجلسة، wk أيام الأسبوع، ex يوم محدد اه أو لا، clog ما انعمل بكل يوم
  const course = (g) => { const n = (v, a, b) => Number.isInteger(v) && v >= a && v <= b; if (!n(g.cl, 1, 60000)) return {}; return { cl: g.cl, cp: n(g.cp, 0, g.cl) ? g.cp : 0, cs: n(g.cs, 5, 600) ? g.cs : 45, wk: (Array.isArray(g.wk) ? [...new Set(g.wk)] : []).filter((d) => n(d, 0, 6)).sort(), ex: map(g.ex, (x) => typeof x === 'boolean'), clog: map(g.clog, (x) => n(x, 1, 1440)), ...(typeof g.off === 'boolean' ? { off: g.off } : {}) }; };
  // n كم مرة، وc كم خلص منها. الخطوة العادية بدونهما
  const step = (s) => { const o = { t: str(s.t, 200), done: !!s.done }; if (Number.isInteger(s.n) && s.n >= 1 && s.n <= 99) { o.n = s.n; if (s.n > 1) { o.c = Number.isInteger(s.c) ? Math.max(0, Math.min(s.n, s.c)) : s.done ? s.n : 0; o.done = o.c >= s.n; } } return o; };
  const wset = (s) => { const t = Array.isArray(s.wt) ? [...new Set(s.wt.filter((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)))].sort().slice(0, 8) : []; return { ...(Number.isInteger(s.wg) && s.wg >= 300 && s.wg <= 3000 ? { wg: s.wg } : {}), ...(Number.isInteger(s.ws) && s.ws >= 50 && s.ws <= 1000 ? { ws: s.ws } : {}), ...(t.length ? { wt: t } : {}), ...(typeof s.wn === 'boolean' ? { wn: s.wn } : {}), ...(typeof s.dn === 'boolean' ? { dn: s.dn } : {}), ...(/^(1[5-9]|2[0-3]):[03]0$/.test(s.dt) ? { dt: s.dt } : {}) }; };
  const map = (o, ok) => { const out = {}; for (const k in o || {}) if (isDay(k) && ok(o[k])) out[k] = o[k]; return out; };
  // يقبل البيانات السليمة فقط، سواء من الجهاز أو من ملف نسخة احتياطية
  function clean(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.tasks) || !Array.isArray(d.habits)) throw new Error('bad');
    const s = d.set || {}, b = blank();
    b.tasks = d.tasks.filter((t) => t && t.id && isDay(t.date)).map((t) => ({
      id: str(t.id, 40), title: str(t.title, 300), date: t.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) ? t.time : null,
      part: P.PARTS[t.part] ? t.part : null, anchor: t.anchor && PRAY.includes(t.anchor.p) ? { p: t.anchor.p, w: /^(قبل|وقت)$/.test(t.anchor.w) ? t.anchor.w : 'بعد' } : null,
      repeat: cleanRepeat(t.repeat), important: !!t.important, mind: !!t.mind && !t.repeat, gid: t.gid ? str(t.gid, 40) : null, gs: t.gid ? str(t.gs, 200) : '', done: map(t.done, (x) => x === true), skip: map(t.skip, (x) => x === true), ord: map(t.ord, (x) => Number.isInteger(x) && x >= 0), at: +t.at || 0, del: !!t.del }));
    b.habits = d.habits.filter((h) => h && h.id && isDay(h.from)).map((h) => ({
      id: str(h.id, 40), title: str(h.title, 80), from: h.from, repeat: cleanRepeat(h.repeat) || { type: 'daily' }, color: COL.includes(h.color) ? h.color : 'vi',
      icon: ICONS.includes(h.icon) ? h.icon : 'star', log: map(h.log, (x) => x === 'done' || x === 'rest'), pause: pauses(h.pause), at: +h.at || 0, del: !!h.del }));
    const list = (k, ok, fn) => { b[k] = (Array.isArray(d[k]) ? d[k] : []).filter((x) => x && x.id && ok(x)).map((x) => Object.assign({ id: str(x.id, 40), at: +x.at || 0, del: !!x.del }, fn(x))); };
    const num = (n) => (Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0);
    list('goals', (g) => g.title, (g) => ({ title: str(g.title, 120), due: isDay(g.due) ? g.due : null, ...extra(g), month: /^\d{4}-(0[1-9]|1[0-2])$/.test(g.month) ? g.month : null, year: !g.month && /^20\d{2}$/.test(g.year) ? String(g.year) : null, fin: !!g.fin, fd: isDay(g.fd) ? g.fd : null, color: COL.includes(g.color) ? g.color : 'vi', icon: ICONS.includes(g.icon) || g.icon === 'goal' ? g.icon : 'goal', steps: (Array.isArray(g.steps) ? g.steps : []).filter((s) => s && s.t).map(step) }));
    // يوم الماء: معرّفه تاريخه، وlog كل شربة بالمل، فتنجمع شربات الجهازين
    list('water', (x) => isDay(x.id), (x) => ({ log: Object.fromEntries(Object.entries(x.log || {}).filter(([k, n]) => /^[a-z0-9]{6,24}$/.test(k) && num(n) > 0 && n <= 2000)) }));
    // المشي: YYYY-MM-DD خطوات اليوم، وYYYY-MM هدف الشهر
    list('walk', (x) => isDay(x.id) || /^\d{4}-(0[1-9]|1[0-2])$/.test(x.id), (x) => ({ n: Math.max(0, Math.min(x.id.length > 7 ? 100000 : 3100000, Math.round(num(x.n)) || 0)) }));
    list('focus', (f) => isDay(f.date) && num(f.min) > 0, (f) => ({ date: f.date, min: num(f.min), label: str(f.label, 80) }));
    // يوم الأذكار: معرّفه تاريخه، فيندمج من الجهازين. log عدد كل ذكر، وt مجموع التسبيح
    list('dhikr', (x) => isDay(x.id), (x) => ({ done: { ...(x.done && x.done.m === true ? { m: true } : {}), ...(x.done && x.done.e === true ? { e: true } : {}) }, log: Object.fromEntries(Object.entries(x.log || {}).filter(([k, n]) => /^[me]\|.{1,40}$/.test(k) && num(n) > 0)), t: num(x.t) }));
    list('mood', (x) => isDay(x.id) && Number.isInteger(x.v) && x.v >= 1 && x.v <= 5, (x) => ({ v: x.v, t: str(x.t, 300) }));
    // tasbih ذكر خاص للتسبيح، dhikr ذكر أضافته، base تعديل على ذكر أصلي (معرّفه b ورقمه)، order الترتيب. skip: محذوف من الصباح m أو المساء e
    const txt = (v) => (typeof v === 'string' && v.trim() ? v.slice(0, 3000) : null), many = (n) => (num(n) > 0 && n <= 1000 ? n : null), off = (o) => ({ ...(o && o.m === true ? { m: true } : {}), ...(o && o.e === true ? { e: true } : {}) }), ids = (L) => (Array.isArray(L) ? L : []).slice(0, 300).map((i) => str(i, 40));
    list('dtext', (x) => (x.kind === 'tasbih' && x.t) || (x.kind === 'dhikr' && txt(x.t)) || (x.kind === 'base' && /^b\d{1,4}$/.test(x.id)) || (x.kind === 'order' && x.id === 'order'), (x) => (x.kind === 'tasbih' ? { kind: x.kind, t: str(x.t, 200) } : x.kind === 'dhikr' ? { kind: x.kind, t: txt(x.t), n: many(x.n) || 1, ref: str(x.ref, 120), skip: off(x.skip) } : x.kind === 'base' ? { kind: x.kind, tm: txt(x.tm), te: txt(x.te), n: many(x.n), skip: off(x.skip) } : { kind: x.kind, m: ids(x.m), e: ids(x.e) }));
    b.set = { hijri: [-1, 0, 1].includes(s.hijri) ? s.hijri : 0, week: [0, 1, 6].includes(s.week) ? s.week : 0, am: /^(0[6-9]|1[0-2]):00$/.test(s.am) ? s.am : '10:00', bef: [15, 30, 60, 120].includes(s.bef) ? s.bef : 60, ...wset(s) };
    return b;
  }

  const S = { data: blank(), broken: false };
  S.load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); if (raw) S.data = clean(JSON.parse(raw)); }
    catch (e) { S.broken = true; try { if (raw) localStorage.setItem(KEY + '.damaged', raw); } catch (x) { /* المساحة ممتلئة */ } }
  };
  S.clean = clean; S.changed = null; // تستعملهما المزامنة
  S.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.data)); } catch (e) { return false; } if (S.changed) S.changed(); return true; };
  S.snapshot = () => JSON.stringify(S.data);
  S.restore = (snap) => { S.data = JSON.parse(snap); S.save(); };
  // مع المزامنة تندمج النسخة مع الموجود، حتى لا تنحذف مهام من الجهاز الثاني
  S.import = (text) => { const d = clean(JSON.parse(text)); S.data = S.join ? S.join(S.data, d) : d; return S.save(); };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  S.addTask = (t) => { const x = Object.assign({ title: '', time: null, part: null, anchor: null, repeat: null, important: false, mind: false, gid: null, gs: '', done: {}, skip: {}, ord: {} }, t, { id: id(), at: Date.now(), del: false }); S.data.tasks.push(x); return x; };
  S.addHabit = (h) => { const n = S.habits().length, x = Object.assign({ color: COL[n % 4], icon: guess(h.title), log: {}, pause: [] }, h, { id: id(), at: Date.now(), del: false }); S.data.habits.push(x); return x; };
  // إضافة عامة
  S.put = (k, x) => { const y = Object.assign({}, x, { id: id(), at: Date.now(), del: false }); if (k === 'goals') y.color = COL[S.all(k).length % 4]; if (k === 'goals') { const g = guess(x.title); y.icon = g === 'star' ? 'goal' : g; } S.data[k].push(y); return y; };
  S.all = (k) => S.data[k].filter((x) => !x.del);
  S.get = (k, i) => S.all(k).find((x) => x.id === i);
  const guess = (t) => (/[أا]?مشي|رياض|ركض|تمر/.test(t) ? 'walk' : /قر[أا]|قراي|كتاب|حفظ|ورد/.test(t) ? 'book' : /[إا]نجليزي|لغة|تعلم/.test(t) ? 'chat' : /كتب|رسم|تصميم|تصاميم/.test(t) ? 'pen' : /شرب|(^|\s)(ال)?مي(\s|$)|ماء/.test(t) ? 'cup' : 'star');
  S.id = id;
  // عدد مرات الخطوة، وكم خلص منها، وتغييره
  S.many = (s) => s.n || 1; S.did = (s) => (s.n > 1 ? s.c || 0 : s.done ? 1 : 0);
  S.setDid = (s, c) => { const n = S.many(s); c = Math.max(0, Math.min(n, c)); if (n > 1) s.c = c; s.done = c >= n; };
  S.touch = (x) => { x.at = Math.max(Date.now(), (x.at || 0) + 1); };
  /* الكورس: الجلسات الجاية تُحسب ولا تُخزّن، فاليوم الفايت ينتقل لحاله لليوم المتاح بعده */
  // off: كورس رجع هدفاً عادياً، وساعاته محفوظة لو رجع كورس
  S.isCourse = (g) => g.cl > 0 && !g.off;
  // مهمة للهدف كله صارت جلسات: تختفي ولا تنحذف، وترجع إذا رجع الهدف عادياً
  const covered = (t) => { if (!t.gid || t.gs || t.repeat || t.important || t.done[t.date]) return false; const g = S.get('goals', t.gid); return !!g && S.isCourse(g); };
  S.studied = (g) => g.cp + Object.values(g.clog).reduce((a, b) => a + b, 0);
  S.courseOn = (g, d) => (g.ex[d] !== undefined ? g.ex[d] : (!g.from || d >= g.from) && g.wk.includes(C.dow(d)));
  const plans = new WeakMap();
  S.course = (g, today) => {
    today = today || C.today(); const k = today + '|' + g.at, old = plans.get(g); if (old && old.k === k) return old;
    const left = Math.max(0, g.cl - S.studied(g)), n = Math.ceil(left / g.cs), days = [], min = {}; let d = today;
    for (let i = 0; i < 1100 && days.length < n; i++, d = C.add(d, 1)) if (!g.clog[d] && S.courseOn(g, d)) { min[d] = days.length < n - 1 ? g.cs : left - g.cs * (n - 1); days.push(d); }
    const p = { k, left, n, days, min, short: n - days.length }; plans.set(g, p); return p;
  };
  S.full = (g) => (S.isCourse(g) ? S.studied(g) >= g.cl : g.steps.length ? g.steps.every((s) => s.done) : !!g.fin);
  // خطوة نزلت لشهر صارت هدفاً مرتبطاً: par الهدف الأصلي، وps اسم الخطوة إذا كان الهدف كله خطوة واحدة
  S.childOf = (g, t) => S.all('goals').find((c) => c.par === g.id && (c.ps ? c.ps === t : c.steps.some((x) => x.t === t)));
  S.mirror = () => S.all('goals').forEach((c) => {
    const p = c.par && S.get('goals', c.par); if (!p) return;
    (c.ps ? [[c.ps, S.full(c)]] : c.steps.map((x) => [x.t, x.done || (S.isCourse(c) && S.full(c)), S.did(x)])).forEach(([t, done, n]) => { const s = p.steps.find((x) => x.t === t); if (!s) return; const v = done ? S.many(s) : n || 0; if (S.did(s) !== v) { S.setDid(s, v); S.touch(p); } });
  });
  S.mins = (n) => { n = Math.round(n); const h = Math.floor(n / 60), m = n % 60, a = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? h + ' ساعات' : h + ' ساعة', b = m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقائق' : ' دقيقة'); return !h ? b : a + (m ? ' و' + b : ''); };
  // جلسة اليوم تظهر مع المهام، وليست مهمة محفوظة
  const sessions = (iso) => S.all('goals').filter(S.isCourse).map((g) => { const m = g.clog[iso], p = m ? 0 : S.course(g).min[iso]; return m || p ? { id: 'c|' + g.id, title: g.title, date: iso, crs: m || p, time: null, part: null, anchor: null, repeat: null, important: false, mind: false, gid: g.id, gs: '', done: m ? { [iso]: true } : {}, skip: {}, ord: {} } : null; }).filter(Boolean);
  S.tasks = () => S.data.tasks.filter((t) => !t.del);
  S.habits = () => S.data.habits.filter((h) => !h.del);
  S.task = (i) => S.tasks().find((t) => t.id === i);
  S.habit = (i) => S.habits().find((h) => h.id === i);

  // دقيقة الترتيب خلال اليوم، والأخير لما ليس له وقت
  S.minute = (t) => {
    if (t.time) return C.mins(t.time);
    if (t.anchor) { const d = { fajr: 300, dhuhr: 720, asr: 930, maghrib: 1050, isha: 1140 }; return d[t.anchor.p] + (t.anchor.w === 'قبل' ? -15 : t.anchor.w === 'بعد' ? 15 : 0); }
    return t.part ? P.PARTS[t.part].min : 9999;
  };
  S.when = (t) => (t.crs ? S.mins(t.crs) : t.time ? C.clock(C.mins(t.time)) : t.anchor ? t.anchor.w + ' ' + C.PRAYERS[t.anchor.p] : t.part ? P.PARTS[t.part].t : '');
  // الترتيب حسب الوقت، إلا ما رُتّب باليد لهذا اليوم. الجديد يدخل في مكانه حسب وقته
  S.on = (iso) => {
    const L = S.tasks().filter((t) => !t.mind && (t.repeat ? iso >= t.date && !t.skip[iso] && P.hits(t.repeat, iso) : t.date === iso)).filter((t) => !covered(t)).concat(sessions(iso))
      .sort((a, b) => S.minute(a) - S.minute(b) || (a.id < b.id ? -1 : 1)), has = (t) => t.ord && t.ord[iso] !== undefined, out = L.filter(has).sort((a, b) => a.ord[iso] - b.ord[iso]);
    if (!out.length) return L;
    L.filter((t) => !has(t)).forEach((t) => { const m = S.minute(t), i = m < 9999 ? out.findIndex((x) => S.minute(x) > m) : -1; if (i < 0) out.push(t); else out.splice(i, 0, t); });
    return out;
  };
  // إيقاف العادة يخفيها من اليوم، وإنجازها يبقى في السجل
  S.paused = (h, iso) => (h.pause || []).some((p) => iso >= p.a && (!p.b || iso < p.b));
  S.stopped = (h) => (h.pause || []).some((p) => !p.b);
  S.stop = (h, iso) => { if (!S.stopped(h)) h.pause = (h.pause || []).concat({ a: iso, b: null }); S.touch(h); };
  S.resume = (h, iso) => { h.pause = (h.pause || []).map((p) => (p.b ? p : { a: p.a, b: iso })).filter((p) => p.b > p.a); S.touch(h); };
  const due = (h, iso) => iso >= h.from && P.hits(h.repeat, iso) && (!S.paused(h, iso) || !!h.log[iso]);
  S.habitsOn = (iso) => S.habits().filter((h) => due(h, iso));
  // pre: سنة YYYY أو شهر YYYY-MM. كل يوم «تم» محفوظ يُحسب، حتى لو تغيّر تكرار العادة بعده
  S.habitDone = (h, pre) => Object.keys(h.log).filter((d) => h.log[d] === 'done' && d.startsWith(pre)).length;
  // نسبة الشهر للشريط فقط: الراحة والأيام الجاية لا تُحسب، واليوم الحالي لا يُحسب ناقصاً
  S.habitRate = (h, ym, today) => {
    const y = +ym.slice(0, 4), m = +ym.slice(5); let all = 0, ok = 0;
    for (let i = 1; i <= C.daysIn(y, m); i++) { const d = C.make(y, m, i), v = h.log[d]; if (v === 'rest' || d > today) continue; if (v === 'done') { all++; ok++; } else if (d !== today && due(h, d)) all++; }
    return all ? Math.round(ok / all * 100) : 0;
  };
  // مهام لمرة واحدة فاتت، والأحدث أولاً. تبقى حتى تقرر صاحبتها
  S.late = (today) => S.tasks().filter((t) => !t.repeat && !t.mind && t.date < today && !t.done[t.date] && !covered(t)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  // «في بالي»: مهام بلا موعد، لا تدخل في يوم ولا في أي نسبة. تاريخها المحفوظ لا يُستعمل
  S.minds = () => S.tasks().filter((t) => t.mind).sort((a, b) => b.at - a.at);
  S.toMind = (t) => { Object.assign(t, { mind: true, time: null, part: null, anchor: null, ord: {} }); S.touch(t); };
  S.toDay = (t, iso) => { t.mind = false; t.date = iso; S.touch(t); };
  // مهام الشهر: كل يوم تتكرر فيه المهمة يُحسب مهمة. العادات لا تدخل
  S.monthTasks = (ym) => {
    const y = +ym.slice(0, 4), m = +ym.slice(5); let all = 0, done = 0;
    for (let i = 1; i <= C.daysIn(y, m); i++) { const iso = C.make(y, m, i); S.on(iso).forEach((t) => { all++; if (t.done[iso]) done++; }); }
    // لا نعرض 100% وما زال في مهمة باقية
    return { all, done, left: all - done, pct: !all ? 0 : done === all ? 100 : Math.min(99, Math.round(done / all * 100)) };
  };
  // نسبة إنجاز اليوم، أو null إذا لم يكن فيه شيء
  S.score = (iso) => {
    let all = 0, ok = 0;
    S.on(iso).forEach((t) => { all++; if (t.done[iso]) ok++; });
    S.habitsOn(iso).forEach((h) => { if (h.log[iso] === 'rest') return; all++; if (h.log[iso]) ok++; });
    return all ? ok / all : null;
  };
  // السلسلة: يوم الراحة لا يكسرها، واليوم الحالي لا يُحسب ناقصاً قبل أن ينتهي
  S.streak = (h, today) => {
    let n = 0, d = today;
    while (d >= h.from) {
      if (P.hits(h.repeat, d) && (!S.paused(h, d) || h.log[d])) { if (h.log[d] === 'done') n++; else if (h.log[d] !== 'rest' && d !== today) break; }
      d = C.add(d, -1);
    }
    return n;
  };
  window.Store = S;
})();
