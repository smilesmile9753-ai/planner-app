/* حفظ البيانات على الجهاز. كل عنصر له معرّف ووقت تعديل، تجهيزاً للمزامنة لاحقاً */
(function () {
  const C = window.Core, P = window.Parse, KEY = 'planner.v1';
  const blank = () => ({ v: 1, tasks: [], habits: [], goals: [], study: [], lessons: [], focus: [], set: { city: '', method: 'egypt', hijri: 0, week: 0, pos: null } });
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const str = (s, n) => String(s == null ? '' : s).slice(0, n);
  const PRAY = Object.keys(C.PRAYERS), COL = ['vi', 'pi', 'am', 'bl'], ICONS = ['walk', 'book', 'chat', 'pen', 'cup', 'star'];

  function cleanRepeat(r) {
    if (!r) return null;
    if (r.type === 'daily') return { type: 'daily' };
    if (r.type === 'weekly' && Array.isArray(r.days)) { const days = r.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7); return days.length ? { type: 'weekly', days } : null; }
    if (r.type === 'monthly' && r.day >= 1 && r.day <= 31) return { type: 'monthly', day: Math.floor(r.day) };
    return null;
  }
  const map = (o, ok) => { const out = {}; for (const k in o || {}) if (isDay(k) && ok(o[k])) out[k] = o[k]; return out; };
  // يقبل البيانات السليمة فقط، سواء من الجهاز أو من ملف نسخة احتياطية
  function clean(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.tasks) || !Array.isArray(d.habits)) throw new Error('bad');
    const s = d.set || {}, b = blank();
    b.tasks = d.tasks.filter((t) => t && t.id && isDay(t.date)).map((t) => ({
      id: str(t.id, 40), title: str(t.title, 300), date: t.date, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(t.time) ? t.time : null,
      part: P.PARTS[t.part] ? t.part : null, anchor: t.anchor && PRAY.includes(t.anchor.p) ? { p: t.anchor.p, w: /^(قبل|وقت)$/.test(t.anchor.w) ? t.anchor.w : 'بعد' } : null,
      repeat: cleanRepeat(t.repeat), important: !!t.important, done: map(t.done, (x) => x === true), skip: map(t.skip, (x) => x === true), at: +t.at || 0, del: !!t.del }));
    b.habits = d.habits.filter((h) => h && h.id && isDay(h.from)).map((h) => ({
      id: str(h.id, 40), title: str(h.title, 80), from: h.from, repeat: cleanRepeat(h.repeat) || { type: 'daily' }, color: COL.includes(h.color) ? h.color : 'vi',
      icon: ICONS.includes(h.icon) ? h.icon : 'star', log: map(h.log, (x) => x === 'done' || x === 'rest'), at: +h.at || 0, del: !!h.del }));
    const list = (k, ok, fn) => { b[k] = (Array.isArray(d[k]) ? d[k] : []).filter((x) => x && x.id && ok(x)).map((x) => Object.assign({ id: str(x.id, 40), at: +x.at || 0, del: !!x.del }, fn(x))); };
    const num = (n) => (Number.isInteger(n) && n >= 0 && n < 1e6 ? n : 0);
    list('goals', (g) => g.title, (g) => ({ title: str(g.title, 120), due: isDay(g.due) ? g.due : null, color: COL.includes(g.color) ? g.color : 'vi', icon: ICONS.includes(g.icon) || g.icon === 'goal' ? g.icon : 'goal', steps: (Array.isArray(g.steps) ? g.steps : []).filter((s) => s && s.t).map((s) => ({ t: str(s.t, 200), done: !!s.done })) }));
    list('study', (s) => s.title, (s) => ({ title: str(s.title, 80), kind: ['subject', 'course', 'book'].includes(s.kind) ? s.kind : 'subject', total: num(s.total), n: num(s.n), color: COL.includes(s.color) ? s.color : 'vi' }));
    list('lessons', (l) => l.title && isDay(l.date), (l) => ({ title: str(l.title, 200), sid: l.sid ? str(l.sid, 40) : null, date: l.date, rev: { 1: !!(l.rev && l.rev[1]), 3: !!(l.rev && l.rev[3]), 7: !!(l.rev && l.rev[7]) } }));
    list('focus', (f) => isDay(f.date) && num(f.min) > 0, (f) => ({ date: f.date, min: num(f.min), label: str(f.label, 80) }));
    b.set = { city: C.CITIES[s.city] || s.city === 'here' ? s.city : '', method: C.METHODS[s.method] ? s.method : 'egypt', hijri: [-1, 0, 1].includes(s.hijri) ? s.hijri : 0, week: [0, 1, 6].includes(s.week) ? s.week : 0,
      pos: Array.isArray(s.pos) && s.pos.length === 2 && s.pos.every((x) => typeof x === 'number' && isFinite(x)) ? s.pos : null };
    if (b.set.city === 'here' && !b.set.pos) b.set.city = '';
    return b;
  }

  const S = { data: blank(), broken: false };
  S.load = () => {
    let raw = null;
    try { raw = localStorage.getItem(KEY); if (raw) S.data = clean(JSON.parse(raw)); }
    catch (e) { S.broken = true; try { if (raw) localStorage.setItem(KEY + '.damaged', raw); } catch (x) { /* المساحة ممتلئة */ } }
  };
  S.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.data)); return true; } catch (e) { return false; } };
  S.snapshot = () => JSON.stringify(S.data);
  S.restore = (snap) => { S.data = JSON.parse(snap); S.save(); };
  S.import = (text) => { S.data = clean(JSON.parse(text)); return S.save(); };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  S.addTask = (t) => { const x = Object.assign({ title: '', time: null, part: null, anchor: null, repeat: null, important: false, done: {}, skip: {} }, t, { id: id(), at: Date.now(), del: false }); S.data.tasks.push(x); return x; };
  S.addHabit = (h) => { const n = S.habits().length, x = Object.assign({ color: COL[n % 4], icon: guess(h.title), log: {} }, h, { id: id(), at: Date.now(), del: false }); S.data.habits.push(x); return x; };
  // إضافة عامة للأهداف والمذاكرة والتركيز
  S.put = (k, x) => { const y = Object.assign({}, x, { id: id(), at: Date.now(), del: false }); if (k === 'goals' || k === 'study') y.color = COL[S.all(k).length % 4]; if (k === 'goals') { const g = guess(x.title); y.icon = g === 'star' ? 'goal' : g; } S.data[k].push(y); return y; };
  S.all = (k) => S.data[k].filter((x) => !x.del);
  S.get = (k, i) => S.all(k).find((x) => x.id === i);
  // المراجعات المستحقة: بعد يوم و3 أيام وأسبوع من الدرس، وتبقى حتى تنجز
  S.reviews = (today) => { const out = []; S.all('lessons').forEach((l) => [1, 3, 7].forEach((n) => { const d = C.add(l.date, n); if (d <= today && !l.rev[n]) out.push({ l, n, d }); })); return out.sort((a, b) => (a.d < b.d ? -1 : 1)); };
  // أقرب امتحان من المهام نفسها، فلا يُكتب مرتين
  S.exam = (today) => S.tasks().filter((t) => !t.repeat && t.date >= today && !t.done[t.date] && /(^|\s)(ال)?(امتحان|اختبار)/.test(t.title)).sort((a, b) => (a.date < b.date ? -1 : 1));
  const guess = (t) => (/[أا]?مشي|رياض|ركض|تمر/.test(t) ? 'walk' : /قر[أا]|قراي|كتاب|حفظ|ورد/.test(t) ? 'book' : /[إا]نجليزي|لغة|تعلم/.test(t) ? 'chat' : /كتب|رسم|تصميم/.test(t) ? 'pen' : /شرب|مي|ماء/.test(t) ? 'cup' : 'star');
  S.touch = (x) => { x.at = Date.now(); };
  S.tasks = () => S.data.tasks.filter((t) => !t.del);
  S.habits = () => S.data.habits.filter((h) => !h.del);
  S.task = (i) => S.tasks().find((t) => t.id === i);
  S.habit = (i) => S.habits().find((h) => h.id === i);

  S.prayers = (iso) => {
    const s = S.data.set, p = s.city === 'here' ? s.pos : C.CITIES[s.city];
    return p ? C.prayers(iso, p[0], p[1], s.method) : null;
  };
  // دقيقة الترتيب خلال اليوم، والأخير لما ليس له وقت
  S.minute = (t, iso) => {
    if (t.time) return C.mins(t.time);
    if (t.anchor) { const p = S.prayers(iso), d = { fajr: 300, dhuhr: 720, asr: 930, maghrib: 1050, isha: 1140 }; const m = (p && p[t.anchor.p]) || d[t.anchor.p]; return m + (t.anchor.w === 'قبل' ? -15 : t.anchor.w === 'بعد' ? 15 : 0); }
    return t.part ? P.PARTS[t.part].min : 9999;
  };
  S.when = (t) => (t.time ? C.clock(C.mins(t.time)) : t.anchor ? t.anchor.w + ' ' + C.PRAYERS[t.anchor.p] : t.part ? P.PARTS[t.part].t : '');
  S.on = (iso) => S.tasks().filter((t) => (t.repeat ? iso >= t.date && !t.skip[iso] && P.hits(t.repeat, iso) : t.date === iso))
    .sort((a, b) => S.minute(a, iso) - S.minute(b, iso) || (a.id < b.id ? -1 : 1));
  S.habitsOn = (iso) => S.habits().filter((h) => iso >= h.from && P.hits(h.repeat, iso));
  // مهام لمرة واحدة فاتت خلال آخر أسبوعين
  S.late = (today) => { const from = C.add(today, -14); return S.tasks().filter((t) => !t.repeat && t.date < today && t.date >= from && !t.done[t.date]); };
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
      if (P.hits(h.repeat, d)) { if (h.log[d] === 'done') n++; else if (h.log[d] !== 'rest' && d !== today) break; }
      d = C.add(d, -1);
    }
    return n;
  };
  window.Store = S;
})();
