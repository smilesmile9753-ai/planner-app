/* الأذكار، منقولة من «وِرد»: قراءة الصباح والمساء، التسبيح، وسبحة الشهر.
   نصوص الأذكار في adhkar.js كما هي بدون تعديل. كل يوم عنصر واحد في البيانات، فيتزامن مع الباقي */
(function () {
  const X = window.App, { C, S, U, V, A, I, btn, esc, plain, open, top, sheet, say, commit, render, go } = X, BASE = window.WIRD_ADHKAR;
  const NAME = { m: 'أذكار الصباح', e: 'أذكار المساء' }, LOC = 'planner.dhikr.v1';
  const PRE = [['سبحان الله', 'سُبْحَانَ اللهِ'], ['الحمد لله', 'الْحَمْدُ لِلَّهِ'], ['الله أكبر', 'اللهُ أَكْبَرُ'], ['أستغفر الله', 'أَسْتَغْفِرُ اللهَ']];
  // تفضيلات هذا الجهاز: عدّاد التسبيح الحالي وطريقة العرض
  let L = { sel: PRE[0][0], target: 33, cur: 0, list: false };
  try { const x = JSON.parse(localStorage.getItem(LOC)); if (x) L = { sel: String(x.sel || PRE[0][0]).slice(0, 200), target: [33, 100, 0].includes(x.target) ? x.target : 33, cur: Number.isInteger(x.cur) && x.cur >= 0 ? x.cur : 0, list: !!x.list }; } catch (e) { /* بداية جديدة */ }
  const keep = () => { try { localStorage.setItem(LOC, JSON.stringify(L)); } catch (e) { /* العدّاد يعمل بدون حفظ */ } };
  const save = () => { if (!S.save()) say('ما قدرت أحفظ على الجهاز. المساحة ممتلئة أو التصفح خاص.'); };

  /* البيانات */
  const day = (iso) => S.get('dhikr', iso);
  const make = (iso) => {
    let d = S.data.dhikr.find((x) => x.id === iso);
    if (!d) {
      d = { id: iso, at: Date.now(), del: false, done: {}, log: {}, t: 0 }; S.data.dhikr.push(d);
      const old = C.add(iso, -2); S.data.dhikr.forEach((x) => { if (x.id < old) x.log = {}; }); // عدد كل ذكر يلزم ليومه فقط
    }
    d.del = false; return d;
  };
  const items = (s) => BASE.filter((b) => b.time === 'both' || b.time === s).map((b) => ({ id: b.id, text: s === 'e' && b.textE ? b.textE : b.textM, n: b.count, ref: b.ref, note: b.note || '' }));
  const got = (d, s, id) => (d && d.log[s + '|' + id]) || 0;
  const read = (d, s, P) => P.filter((x) => got(d, s, x.id) >= x.n).length;
  const first = (d, s, P) => { const i = P.findIndex((x) => got(d, s, x.id) < x.n); return i < 0 ? 0 : i; };
  const active = (d) => !!d && (!!d.done.m || !!d.done.e || d.t > 0);
  // السلسلة: يوم فائت واحد في كل أسبوع (من السبت) سماح ولا يكسرها، كما في «وِرد»
  const history = () => {
    const on = new Set(S.all('dhikr').filter(active).map((d) => d.id)), K = [...on].sort(), r = { on, streak: 0, longest: 0, total: K.length, grace: new Set(), since: K[0] || U.now };
    if (!K.length) return r;
    const weeks = new Set(); let run = 0, alive = false;
    for (let d = K[0]; d <= U.now; d = C.add(d, 1)) {
      if (on.has(d)) { run = alive ? run + 1 : 1; alive = true; r.longest = Math.max(r.longest, run); }
      else if (d < U.now) { const w = C.weekStart(d, 6); if (alive && !weeks.has(w)) { weeks.add(w); r.grace.add(d); } else { alive = false; run = 0; } }
    }
    r.streak = alive ? run : 0; return r;
  };
  const days = (n) => (n === 0 ? 'ولا يوم' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n + (n % 100 >= 3 && n % 100 <= 10 ? ' أيام' : ' يوم'));
  const times = (n) => (n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n + (n <= 10 ? ' مرات' : ' مرة'));
  const count = (H, ym) => [...H.on].filter((d) => d.startsWith(ym)).length;
  const now = () => { const h = new Date().getHours(); return h >= 3 && h < 15 ? 'm' : 'e'; };

  /* السبحة: خرزة لكل يوم في الشهر */
  const beads = (ym, H, r) => {
    const y = +ym.slice(0, 4), m = +ym.slice(5), n = C.daysIn(y, m); let o = '<circle cx="110" cy="104" r="84" fill="none" stroke="#B49AF7" stroke-opacity=".5" stroke-width="1.5"/>';
    for (let i = 1; i <= n; i++) {
      const d = C.make(y, m, i), a = -Math.PI / 2 + (i - .5) * 2 * Math.PI / n, x = (110 + 84 * Math.cos(a)).toFixed(1), z = (104 + 84 * Math.sin(a)).toFixed(1);
      o += H.on.has(d) ? `<circle cx="${x}" cy="${z}" r="${r}" fill="url(#bd)"/>` : H.grace.has(d) ? `<circle cx="${x}" cy="${z}" r="${r}" fill="#D9CBFB" stroke="#A98BFF"/>` : d < U.now && d >= H.since ? `<circle cx="${x}" cy="${z}" r="${r - .8}" fill="#fff" stroke="#A98BFF" stroke-width="1.6"/>` : d === U.now ? `<circle cx="${x}" cy="${z}" r="${r - .8}" fill="#fff" stroke="#E23A76" stroke-width="2"/>` : `<circle cx="${x}" cy="${z}" r="2.6" fill="#B49AF7"/>`;
    }
    return `<svg viewBox="0 0 220 222" aria-hidden="true"><defs><radialGradient id="bd" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#D3C1FF"/><stop offset=".4" stop-color="#8A63F5"/><stop offset="1" stop-color="#4623BD"/></radialGradient></defs>${o}<path d="M110 196v10" stroke="#8A63F5" stroke-width="2"/><circle cx="110" cy="212" r="6" fill="url(#bd)"/></svg>`;
  };

  /* البطاقة: في شاشة اليوم وأعلى صفحة الأذكار */
  const card = (title) => {
    const d = day(U.now), H = history(), n = now();
    const row = (s) => {
      const P = items(s), k = read(d, s, P), ok = d && d.done[s];
      return btn('dopen', `<span class="t vi">${I(s === 'm' ? 'sun' : 'moon')}</span><span class="grow">${NAME[s]}${!ok && k ? `<br><span class="s">${k} من ${P.length}</span>` : ''}</span>${ok ? `<span class="fin vi">${I('tick', 18, 2.6)}</span>` : `<span class="pill${s === n ? ' dark' : ''}">${k ? 'كمّلي' : 'ابدئي'}</span>`}`, 'li', `data-s="${s}" aria-label="${NAME[s]}، ${ok ? 'تمت' : k ? k + ' من ' + P.length : 'لسا ما بدأت'}"`);
    };
    return `<section class="g box wird"><div class="row"><h2 class="h">${title}</h2>${H.streak ? `<span class="s">${H.streak === 1 ? 'يوم واحد' : days(H.streak) + ' ورا بعض'}</span>` : ''}</div>${row('m')}${row('e')}</section>`;
  };
  X.wird = () => card('وِردي');

  V.dhikr = () => {
    const H = history(), ym = U.now.slice(0, 7), n = count(H, ym), li = (act, ic, col, t, sub) => btn(act, `<span class="t ${col}">${I(ic)}</span><span class="grow">${t}<br><span class="s">${sub}</span></span>${I('next', 16, 2)}`, 'li'), t = day(U.now);
    return `<header class="head"><h1>الأذكار</h1><div class="acts">${X.gear()}</div></header>${card('اليوم')}<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">سبحة ${C.MONTHS[+ym.slice(5) - 1]}</h2><span class="s">كل يوم ذكر خرزة</span></div><div class="sebha" role="img" aria-label="${days(n)} فيها ذكر هذا الشهر">${beads(ym, H, 7)}<b style="bottom:14px">${n}</b></div><div class="hkey s" style="justify-content:center;flex-wrap:wrap"><span><i class="ok"></i>ذكرتِ</span><span><i class="rs"></i>سماح</span><span><i></i>فات</span></div></section><section class="g box">${li('dtas', 'beads', 'vi', 'التسبيح', t && t.t ? 'سبّحتِ اليوم ' + times(t.t) : 'عدّاد حر، وبيحسب خرزة اليوم')}${li('dseb', 'cal', 'vi', 'سبحاتي', 'الأشهر السابقة وأطول سلسلة')}</section>`;
  };
  V['d-sebhas'] = () => {
    const H = history(), M = [...new Set([...H.on].map((d) => d.slice(0, 7)))].filter((k) => k < U.now.slice(0, 7)).sort().reverse(), box = (n, t) => `<section class="g"><b>${days(n)}</b><span class="s">${t}</span></section>`;
    return `${plain('سبحاتي', 'dhikr')}<div class="two">${box(H.longest, 'أطول سلسلة')}${box(H.total, 'مجموع أيام الذكر')}</div><section class="g box" style="padding-bottom:16px"><h2 class="h" style="padding-bottom:8px">الأشهر السابقة</h2>${M.length ? `<div class="sebs">${M.map((k) => `<div>${beads(k, H, 7)}<b style="font-weight:600">${C.MONTHS[+k.slice(5) - 1]}${k.slice(0, 4) === U.now.slice(0, 4) ? '' : ' ' + k.slice(0, 4)}</b><br><span class="s">${days(count(H, k))}</span></div>`).join('')}</div>` : '<p class="s">سبحة كل شهر بتبين هون بعد ما يخلص.</p>'}</section>`;
  };

  /* القراءة. U.rd: الجلسة واليوم الذي بدأت فيه، فلا تضيع إذا عبرت منتصف الليل */
  const size = (t) => { const l = t.length; return l > 520 ? 19 : l > 300 ? 21 : l > 160 ? 23 : l > 60 ? 26 : 30; };
  V['d-read'] = () => {
    const R = U.rd; if (!R) { U.view = 'dhikr'; return V.dhikr(); }
    const P = items(R.s), d = day(R.d), k = read(d, R.s, P), all = k === P.length;
    const head = `<div class="row">${btn('dclose', I('x', 20, 2), 'r', 'aria-label="إغلاق"')}<span style="text-align:center;font-weight:600">${NAME[R.s]}<br><span class="sm" style="font-weight:400">${k} من ${P.length}</span></span>${btn('dlist', I(L.list ? 'beads' : 'lines', 20, 1.8), 'r', `aria-label="${L.list ? 'عرض ذكر واحد' : 'عرض كل الأذكار بصفحة'}"`)}</div><div class="pb"><i style="width:${Math.round(k / P.length * 100)}%"></i></div>`;
    if (L.list) {
      const cur = all ? -1 : first(d, R.s, P);
      return `<section class="read">${head}<div>${P.map((x, i) => { const c = got(d, R.s, x.id), ok = c >= x.n; return `<div class="pit${ok ? ' ok' : i === cur ? ' cur' : ''}" data-p="${x.id}"><p class="ar" style="font-size:${Math.min(size(x.text), 23)}px">${esc(x.text)}</p><div class="row" style="padding-top:6px"><span class="sm">${esc(x.ref)}${x.note ? '، ' + esc(x.note) : ''}</span>${btn('dcount', ok ? I('tick', 18, 2.6) : `${c} من ${x.n}`, '', `data-i="${i}" ${ok ? 'disabled' : ''} aria-label="${ok ? 'تم' : `عدّي، ${c} من ${x.n}`}"`)}</div></div>`; }).join('')}</div>${btn('dfin', all ? 'إتمام' : 'إنهاء الأذكار', 'cta')}</section>`;
    }
    if (R.i == null) R.i = first(d, R.s, P);
    const x = P[R.i], c = Math.min(got(d, R.s, x.id), x.n), ok = c >= x.n, len = 2 * Math.PI * 58, last = R.i === P.length - 1;
    return `<section class="read">${head}${btn('dcount', `<span class="ar" style="font-size:${size(x.text)}px">${esc(x.text)}</span><span class="sm">${times(x.n)}${x.note ? '، ' + esc(x.note) : ''}<br>${esc(x.ref)}</span><span class="cnt"><svg viewBox="0 0 132 132" aria-hidden="true"><circle cx="66" cy="66" r="58" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="8"/>${c ? `<circle cx="66" cy="66" r="58" fill="none" stroke="#D9CBFB" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(len * c / x.n).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 66 66)"/>` : ''}</svg><span>${ok ? I('tick', 40, 2.4) : `<b>${c}</b><span class="sm" style="position:static;display:inline">من ${x.n}</span>`}</span></span><span class="sm">${ok ? 'تم هذا الذكر' : 'المسي أي مكان هون للعدّ'}</span>`, 'tap', `data-i="${R.i}" aria-label="عدّي، ${c} من ${x.n}"`)}<div class="two">${btn('dgo', 'السابق', '', `data-n="-1" ${R.i ? '' : 'disabled'}`)}${last ? btn('dfin', 'إتمام', 'hi') : btn('dgo', 'التالي', ok ? 'hi' : '', 'data-n="1"')}</div></section>`;
  };
  let timer = null;
  const start = (s) => { clearTimeout(timer); U.rd = { s, d: U.now, i: null, from: U.view === 'dhikr' ? 'dhikr' : 'day' }; go('d-read'); };
  A.dopen = (x) => start(x.s);
  A.dclose = () => { clearTimeout(timer); go(U.rd ? U.rd.from : 'dhikr'); };
  A.dlist = () => { clearTimeout(timer); L.list = !L.list; keep(); if (U.rd) U.rd.i = null; render(); scrollTo(0, 0); };
  A.dgo = (x) => { clearTimeout(timer); const n = items(U.rd.s).length; U.rd.i = Math.max(0, Math.min(n - 1, U.rd.i + +x.n)); render(); scrollTo(0, 0); };
  A.dcount = (x) => {
    const R = U.rd, P = items(R.s), i = +x.i, it = P[i], d = make(R.d), k = R.s + '|' + it.id, c = got(d, R.s, it.id);
    if (c >= it.n) { if (!L.list && i < P.length - 1) A.dgo({ n: 1 }); return; }
    d.log[k] = c + 1; S.touch(d); save(); render();
    if (c + 1 < it.n) return;
    if (L.list) { const n = P.findIndex((y) => got(d, R.s, y.id) < y.n), e = n > i && document.querySelector(`[data-p="${P[n].id}"]`); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); return; }
    clearTimeout(timer); timer = setTimeout(() => { if (U.view !== 'd-read' || U.rd !== R || R.i !== i || L.list) return; if (i < P.length - 1) A.dgo({ n: 1 }); else A.dfin(); }, 500);
  };
  A.dfin = () => { clearTimeout(timer); const d = make(U.rd.d); d.done[U.rd.s] = true; S.touch(d); save(); go('d-done'); };
  V['d-done'] = () => {
    const R = U.rd; if (!R) { U.view = 'dhikr'; return V.dhikr(); }
    const d = day(R.d), H = history(), full = d && d.done.m && d.done.e, ym = R.d.slice(0, 7);
    const P = [...items('m'), ...items('e').filter((x) => !items('m').some((y) => y.id === x.id))].filter((x) => x.text.length < 160), q = P[Math.abs(C.diff('2026-01-01', R.d)) % P.length], box = (b, t) => `<section class="g"><b>${b}</b><span class="s">${t}</span></section>`;
    return `<section class="g box" style="padding:30px 18px;text-align:center"><span class="t vi" style="margin:auto;width:84px;height:84px;border-radius:42px">${I('tick', 40, 2.4)}</span><h1 style="font-size:24px;padding-top:14px">أتممتِ ${NAME[R.s]}</h1><p class="s" style="font-size:15px;padding-top:4px">${full ? 'خرزة اليوم كاملة، الصباح والمساء.' : R.s === 'm' ? 'خرزة اليوم أضاءت. باقي أذكار المساء.' : 'خرزة اليوم أضاءت.'}</p></section><div class="two">${box(days(H.streak), 'ورا بعض')}${box(days(count(H, ym)), 'سبحة ' + C.MONTHS[+ym.slice(5) - 1])}</div><section class="g box" style="padding-bottom:16px"><h2 class="h">ذكر اليوم</h2><p class="ar" style="font-size:24px;padding:6px 0">${esc(q.text)}</p><p class="s" style="text-align:center">${esc(q.ref)}</p></section>${btn('go', 'تمام', 'cta', `data-v="${R.from}"`)}`;
  };

  /* التسبيح */
  const mine = () => S.all('dtext').filter((x) => x.kind === 'tasbih');
  V['d-tasbih'] = () => {
    const names = PRE.map((p) => p[0]).concat(mine().map((x) => x.t)); if (!names.includes(L.sel)) { L.sel = PRE[0][0]; L.cur = 0; }
    const p = PRE.find((x) => x[0] === L.sel), d = day(U.now), full = L.target && L.cur >= L.target, on = L.target ? Math.round(Math.min(L.cur, L.target) / L.target * 33) : L.cur && L.cur % 33 === 0 ? 33 : L.cur % 33; let o = '';
    for (let i = 0; i < 33; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 33, x = (140 + 118 * Math.cos(a)).toFixed(1), y = (140 + 118 * Math.sin(a)).toFixed(1); o += i < on ? `<circle cx="${x}" cy="${y}" r="9.5" fill="url(#tb)"/>` : `<circle cx="${x}" cy="${y}" r="8.5" fill="#fff" fill-opacity=".8" stroke="#A98BFF" stroke-width="1.6"/>`; }
    const own = mine().find((x) => x.t === L.sel);
    return `${plain('التسبيح', 'dhikr')}<div class="chips">${names.map((n) => btn('tsel', esc(n), 'pill', `data-k="${esc(n)}" aria-pressed="${n === L.sel}"`)).join('')}${btn('tadd', '+ ذكر خاص', 'pill')}</div><section class="g box" style="padding:18px 16px 16px"><p class="ar" style="font-size:30px;line-height:1.7">${esc(p ? p[1] : L.sel)}</p>${btn('ttap', `<svg viewBox="0 0 280 280" aria-hidden="true"><defs><radialGradient id="tb" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#D3C1FF"/><stop offset=".4" stop-color="#8A63F5"/><stop offset="1" stop-color="#4623BD"/></radialGradient></defs><circle cx="140" cy="140" r="118" fill="none" stroke="#B49AF7" stroke-opacity=".5" stroke-width="2"/>${o}</svg><span><b>${L.cur}</b><small class="s">${full ? 'اكتملت' : L.target ? 'من ' + L.target : 'بلا عدد'}</small></span>`, 'ringb', `aria-label="عدّي، ${L.cur}${L.target ? ' من ' + L.target : ''}"`)}<p class="s" style="text-align:center">المسي الدائرة للعدّ. مجموع اليوم: ${d ? d.t : 0}</p></section><div class="row"><div class="chips">${[[33, '33'], [100, '100'], [0, 'بلا عدد']].map(([v, t]) => btn('ttar', t, 'pill', `data-n="${v}" aria-pressed="${v === L.target}"`)).join('')}</div>${btn('tzero', I('reset', 20, 1.9), 'g r', 'aria-label="تصفير العدّاد"')}</div>${own ? btn('tdel', 'حذف هذا الذكر الخاص', 'link danger', `data-id="${esc(own.id)}"`) : ''}`;
  };
  A.dtas = () => go('d-tasbih'); A.dseb = () => go('d-sebhas');
  A.ttap = () => { if (L.target && L.cur >= L.target) L.cur = 0; L.cur++; keep(); const d = make(U.now); d.t++; S.touch(d); save(); render(); };
  A.tsel = (x) => { L.sel = x.k; L.cur = 0; keep(); render(); };
  A.ttar = (x) => { L.target = +x.n; L.cur = 0; keep(); render(); };
  A.tzero = () => { L.cur = 0; keep(); render(); };
  A.tadd = () => {
    open(`${top('ذكر خاص')}<label class="field">اكتبي الذكر<input name="t" required maxlength="200"></label><button class="cta" value="ok">إضافة</button>`);
    sheet.on = { ok: (f) => { const v = f.t.value.trim(); if (!v) return false; const snap = S.snapshot(); if (!PRE.some((p) => p[0] === v) && !mine().some((y) => y.t === v)) S.put('dtext', { kind: 'tasbih', t: v }); L.sel = v; L.cur = 0; keep(); commit('انضاف', snap); } };
  };
  A.tdel = (x) => { const snap = S.snapshot(), t = S.get('dtext', x.id); if (!t) return; t.del = true; S.touch(t); commit('انحذف', snap); };
  X.dhikr = { items, history, day };
})();
