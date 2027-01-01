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
  // الأصل من الملف لا يتغير أبداً، وتعديلاتها تُحفظ فوقه، فيمكن الرجوع إليه دائماً
  const all = (s) => {
    const T = S.all('dtext'), by = new Map(T.map((x) => [x.id, x])), o = by.get('order'), ord = (o && o[s]) || [];
    const P = BASE.filter((b) => b.time === 'both' || b.time === s).map((b) => {
      const x = by.get('b' + b.id), k = s === 'e' && b.textE ? 'te' : 'tm', orig = k === 'te' ? b.textE : b.textM, text = (x && x[k]) || orig, n = (x && x.n) || b.count;
      return { id: b.id, key: k, both: b.time === 'both', text, n, ref: b.ref, note: n === b.count ? b.note || '' : '', off: !!(x && x.skip[s]), edited: text !== orig || n !== b.count };
    }).concat(T.filter((x) => x.kind === 'dhikr').map((x) => ({ id: x.id, own: true, text: x.t, n: x.n, ref: x.ref, note: '', off: !!x.skip[s], gone: !!x.skip.m && !!x.skip.e, when: x.skip.e ? 'm' : x.skip.m ? 'e' : 'both' })));
    return P.map((x, i) => [x, ord.includes(x.id) ? ord.indexOf(x.id) : 1000 + i]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  };
  const items = (s) => all(s).filter((x) => !x.off);
  const got = (d, s, id) => (d && d.log[s + '|' + id]) || 0;
  const read = (d, s, P) => P.filter((x) => got(d, s, x.id) >= x.n).length;
  const cut = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t);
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

  // رسمتا المربعين: شروق للصباح، وليل بقمر للمساء. الأسفل أغمق حتى تبقى الكتابة واضحة
  const star = (x, y, r) => `<path d="M${x} ${y - r}l${r * .28} ${r * .72} ${r * .72} ${r * .28}-${r * .72} ${r * .28}-${r * .28} ${r * .72}-${r * .28}-${r * .72}-${r * .72}-${r * .28} ${r * .72}-${r * .28}z" fill="#FFF1DC"/>`;
  const art = (id, sky, body) => `<svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">${sky.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#1D1750" stop-opacity="0"/><stop offset="1" stop-color="#1D1750" stop-opacity=".82"/></linearGradient></defs><rect width="160" height="160" fill="url(#${id}s)"/>${body}<rect width="160" height="160" fill="url(#${id}f)"/></svg>`;
  const ART = {
    m: art('am', [[0, '#8C72EE'], [.45, '#D7A2EA'], [.75, '#FFC6CF']], `<circle cx="84" cy="80" r="46" fill="#FFF1DC" fill-opacity=".18"/><circle cx="84" cy="80" r="34" fill="#FFF1DC" fill-opacity=".28"/><circle cx="84" cy="80" r="22" fill="#FFF3DF"/><path d="M18 38q9-11 20-4 11-6 17 4z" fill="#fff" fill-opacity=".55"/><path d="M108 28q7-9 16-3 9-4 13 3z" fill="#fff" fill-opacity=".45"/><path d="M0 104 34 78 62 98 96 74 128 96 160 80V160H0z" fill="#9A7BE8"/><path d="M0 124 42 100 84 120 122 98 160 116V160H0z" fill="#6A48CE"/><path d="M0 142 50 124 104 138 160 126V160H0z" fill="#40299A"/>`),
    e: art('pm', [[0, '#17123F'], [.55, '#46339C'], [1, '#8A5FC4']], `<circle cx="52" cy="44" r="30" fill="#FFF1DC" fill-opacity=".1"/><path d="M62 60A21 21 0 1 1 50 23 17 17 0 0 0 62 60z" fill="#FFF1DC"/>${star(108, 30, 7)}${star(136, 58, 5)}${star(92, 62, 4)}${star(128, 16, 3.4)}${star(20, 82, 4)}<circle cx="78" cy="22" r="1.2" fill="#fff"/><circle cx="116" cy="74" r="1.2" fill="#fff"/><circle cx="146" cy="34" r="1.2" fill="#fff"/><path d="M0 110 38 82 70 104 108 78 138 98 160 86V160H0z" fill="#5B49B4"/><path d="M0 130 46 106 90 126 128 104 160 120V160H0z" fill="#372A86"/><path d="M0 146 54 130 108 142 160 132V160H0z" fill="#211A5C"/>`)
  };

  /* البطاقة: في شاشة اليوم وأعلى صفحة الأذكار */
  const card = (title) => {
    const d = day(U.now), H = history(), n = now();
    const row = (s) => {
      const P = items(s), k = read(d, s, P), ok = d && d.done[s];
      return btn('dopen', `${ART[s]}<span class="in">${ok ? `<i class="bd">${I('tick', 17, 3)}</i>` : ''}<b>${NAME[s]}</b><span class="st">${ok ? 'تمت' : k ? `كمّلي، ${k} من ${P.length}` : 'ابدئي'}</span></span>`, 'sq' + (!ok && s === n ? ' on' : ''), `data-s="${s}" aria-label="${NAME[s]}، ${ok ? 'تمت' : k ? k + ' من ' + P.length : 'لسا ما بدأت'}"`);
    };
    return `<section class="g box wird"><div class="row"><h2 class="h">${title}</h2>${H.streak ? `<span class="s">${H.streak === 1 ? 'يوم واحد' : days(H.streak) + ' ورا بعض'}</span>` : ''}</div><div class="sqs">${row('m')}${row('e')}</div></section>`;
  };
  X.wird = () => card('وِردي');

  V.dhikr = () => {
    const H = history(), ym = U.now.slice(0, 7), n = count(H, ym), li = (act, ic, col, t, sub) => btn(act, `<span class="t ${col}">${I(ic)}</span><span class="grow">${t}<br><span class="s">${sub}</span></span>${I('next', 16, 2)}`, 'li'), t = day(U.now);
    return `<header class="head"><h1>الأذكار</h1><div class="acts">${X.gear()}</div></header>${card('اليوم')}<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">سبحة ${C.MONTHS[+ym.slice(5) - 1]}</h2><span class="s">كل يوم ذكر خرزة</span></div><div class="sebha" role="img" aria-label="${days(n)} فيها ذكر هذا الشهر">${beads(ym, H, 7)}<b style="bottom:14px">${n}</b></div><div class="hkey s" style="justify-content:center;flex-wrap:wrap"><span><i class="ok"></i>ذكرتِ</span><span><i class="rs"></i>سماح</span><span><i></i>فات</span></div></section><section class="g box">${li('dman', 'pen', 'vi', 'تعديل الأذكار', 'أضيفي، احذفي، أو غيّري العدد والترتيب')}${li('dtas', 'beads', 'vi', 'التسبيح', t && t.t ? 'سبّحتِ اليوم ' + times(t.t) : 'عدّاد حر، وبيحسب خرزة اليوم')}${li('dseb', 'cal', 'vi', 'سبحاتي', 'الأشهر السابقة وأطول سلسلة')}</section>`;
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
    if (!P.length) return `${plain(NAME[R.s], R.from)}<section class="g box" style="padding-bottom:16px"><p class="s">ما في أذكار هون. رجّعي المحذوف أو أضيفي ذكر من «تعديل الأذكار».</p></section>${btn('dman', 'تعديل الأذكار', 'back', `data-s="${R.s}"`)}`;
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
    const P = [...items('m'), ...items('e').filter((x) => !items('m').some((y) => y.id === x.id))].filter((x) => x.text.length < 160), q = P.length ? P[Math.abs(C.diff('2026-01-01', R.d)) % P.length] : null, box = (b, t) => `<section class="g"><b>${b}</b><span class="s">${t}</span></section>`;
    return `<section class="g box" style="padding:30px 18px;text-align:center"><span class="t vi" style="margin:auto;width:84px;height:84px;border-radius:42px">${I('tick', 40, 2.4)}</span><h1 style="font-size:24px;padding-top:14px">أتممتِ ${NAME[R.s]}</h1><p class="s" style="font-size:15px;padding-top:4px">${full ? 'خرزة اليوم كاملة، الصباح والمساء.' : R.s === 'm' ? 'خرزة اليوم أضاءت. باقي أذكار المساء.' : 'خرزة اليوم أضاءت.'}</p></section><div class="two">${box(days(H.streak), 'ورا بعض')}${box(days(count(H, ym)), 'سبحة ' + C.MONTHS[+ym.slice(5) - 1])}</div>${q ? `<section class="g box" style="padding-bottom:16px"><h2 class="h">ذكر اليوم</h2><p class="ar" style="font-size:24px;padding:6px 0">${esc(q.text)}</p><p class="s" style="text-align:center">${esc(q.ref)}</p></section>` : ''}${btn('go', 'تمام', 'cta', `data-v="${R.from}"`)}`;
  };

  /* تعديل الأذكار */
  V['d-edit'] = () => {
    const s = U.ds || 'm', L2 = all(s), P = L2.filter((x) => !x.off), G = L2.filter((x) => x.off && (!x.own || x.gone));
    return `${plain('تعديل الأذكار', 'dhikr')}<nav class="g tabs duo" aria-label="الوقت">${['m', 'e'].map((k) => btn('dman', NAME[k], '', `data-s="${k}" ${k === s ? 'aria-current="page"' : ''}`)).join('')}</nav>${btn('dadd', I('plus', 18, 2.4) + ' ذكر جديد', 'cta', 'style="display:flex;align-items:center;justify-content:center;gap:8px"')}<section class="g box"><div class="row"><h2 class="h">${NAME[s]}</h2><span class="s">${P.length} ذكر</span></div><p class="s">اضغطي على الذكر لتعديله، والأسهم لترتيبه.</p>${P.map((x, i) => `<div class="li mv" data-row="${esc(x.id)}">${btn('dedit', `<span class="s" style="min-width:20px">${i + 1}</span><span class="grow"><span class="ar one">${esc(cut(x.text, 90))}</span><span class="s">${times(x.n)}${x.own ? '، أضفتِه' : x.edited ? '، معدّل' : ''}</span></span>`, 'grow ed', `data-id="${esc(x.id)}" aria-label="تعديل: ${esc(cut(x.text, 40))}"`)}${btn('dmove', I('next', 18, 2.2), 'r up', `data-id="${esc(x.id)}" data-n="-1" aria-label="لفوق" ${i ? '' : 'disabled'}`)}${btn('dmove', I('next', 18, 2.2), 'r dn', `data-id="${esc(x.id)}" data-n="1" aria-label="لتحت" ${i < P.length - 1 ? '' : 'disabled'}`)}</div>`).join('') || '<p class="s" style="padding:8px 0 12px">ما في أذكار هون.</p>'}</section>${G.length ? `<section class="g box" style="padding-bottom:8px"><h2 class="h">المحذوفة</h2>${G.map((x) => `<div class="li"><span class="grow"><span class="ar one">${esc(cut(x.text, 60))}</span></span>${btn('dback', 'رجّعيه', 'pill', `data-id="${esc(x.id)}"`)}</div>`).join('')}</section>` : ''}`;
  };
  A.dman = (x) => { if (x.s) U.ds = x.s; if (U.view === 'd-edit') { render(); scrollTo(0, 0); } else go('d-edit'); };
  // سجل التعديل فوق الذكر الأصلي
  const over = (id) => { let x = S.data.dtext.find((y) => y.id === 'b' + id); if (!x) { x = { id: 'b' + id, at: 0, del: false, kind: 'base', tm: null, te: null, n: null, skip: {} }; S.data.dtext.push(x); } x.del = false; return x; };
  const rec = (x) => (x.own ? S.get('dtext', x.id) : over(x.id));
  const place = (s, id, to) => {
    const P = items(s).map((x) => x.id).filter((i) => i !== id); P.splice(to, 0, id);
    let o = S.data.dtext.find((y) => y.id === 'order'); if (!o) { o = { id: 'order', at: 0, del: false, kind: 'order', m: [], e: [] }; S.data.dtext.push(o); }
    o.del = false; o[s] = P.concat(all(s).map((x) => x.id).filter((i) => !P.includes(i))); S.touch(o);
  };
  const change = (fn, msg) => { const snap = S.snapshot(); fn(); commit(msg, snap); };
  const WHEN = [['both', 'الصباح والمساء'], ['m', 'الصباح بس'], ['e', 'المساء بس']], skipOf = (w) => (w === 'm' ? { e: true } : w === 'e' ? { m: true } : {});
  const num = (v) => { const n = +String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); return Number.isInteger(n) && n > 0 && n <= 1000 ? n : null; };
  const form = (x) => {
    const s = U.ds || 'm', P = items(s), at = x ? P.findIndex((y) => y.id === x.id) : P.length, len = P.length + (x ? 0 : 1);
    open(`${top(x ? 'تعديل الذكر' : 'ذكر جديد')}<label class="field">نص الذكر<textarea name="t" class="ar" rows="4" required maxlength="3000" style="text-align:right;font-size:20px;line-height:1.9">${x ? esc(x.text) : ''}</textarea></label><div class="two"><label class="field">كم مرة؟<input name="n" inputmode="numeric" required value="${x ? x.n : 1}"></label><label class="field">ترتيبه<select name="o">${Array.from({ length: len }, (_, i) => `<option value="${i}" ${i === at ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>${!x || x.own ? `<label class="field">متى؟<select name="w">${WHEN.map(([v, t]) => `<option value="${v}" ${v === (x ? x.when : s) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="field">المصدر (اختياري)<input name="r" maxlength="120" value="${x ? esc(x.ref) : ''}"></label>` : `<p class="s">${esc(x.ref)}</p>`}<p class="err" data-err role="alert"></p><button class="cta" value="ok">${x ? 'حفظ' : 'إضافة'}</button>${x ? `${x.edited ? '<button type="button" class="link" data-x="orig">رجوع للنص والعدد الأصلي</button>' : ''}<button type="button" class="link danger" data-x="del">${x.own ? 'حذف الذكر' : `حذف من ${NAME[s]}`}</button>${!x.own && x.both ? '<button type="button" class="link danger" data-x="del2">حذف من الصباح والمساء</button>' : ''}` : ''}`);
    const bye = (o) => () => change(() => { const y = rec(x); y.skip = Object.assign({}, y.skip, o); S.touch(y); }, 'انحذف. بتقدري ترجّعيه من «المحذوفة»');
    sheet.on = {
      ok: (f) => {
        const t = f.t.value.trim(), n = num(f.n.value), o = +f.o.value; if (!t || !n) { sheet.querySelector('[data-err]').textContent = t ? 'اكتبي العدد من 1 إلى 1000' : 'اكتبي نص الذكر'; return false; }
        change(() => {
          if (!x || x.own) {
            const y = x ? rec(x) : S.put('dtext', { kind: 'dhikr' }); Object.assign(y, { t, n, ref: f.r.value.trim(), skip: skipOf(f.w.value) }); S.touch(y);
            if (!y.skip[s] && o !== at) place(s, y.id, o);
          } else {
            const b = BASE.find((y) => y.id === x.id), orig = x.key === 'te' ? b.textE : b.textM;
            if (t !== x.text || n !== x.n) { const y = rec(x); if (t !== x.text) y[x.key] = t === orig.trim() ? null : t; y.n = n === b.count ? null : n; S.touch(y); }
            if (o !== at) place(s, x.id, o);
          }
        }, x ? 'انحفظ التعديل' : 'انضاف الذكر');
      },
      orig: () => change(() => { const y = rec(x); y[x.key] = null; y.n = null; S.touch(y); }, 'رجع للأصل'),
      del: bye(x && x.own ? { m: true, e: true } : { [s]: true }), del2: bye({ m: true, e: true })
    };
  };
  A.dadd = () => form(null);
  A.dedit = (d) => { const x = items(U.ds || 'm').find((y) => y.id === d.id); if (x) form(x); };
  // الصفحة تلحق الذكر المنقول، فيبقى السهم تحت الإصبع لضغطات متتالية
  A.dmove = (d) => {
    const s = U.ds || 'm', i = items(s).findIndex((y) => y.id === d.id), to = i + +d.n; if (i < 0 || to < 0 || to >= items(s).length) return;
    const top = () => { const r = [...document.querySelectorAll('[data-row]')].find((e) => e.dataset.row === d.id); return r ? r.getBoundingClientRect().top : 0; }, was = top();
    change(() => place(s, d.id, to), `صار رقم ${to + 1}`); scrollBy(0, top() - was);
  };
  A.dback = (d) => { const s = U.ds || 'm', x = all(s).find((y) => y.id === d.id); if (x) change(() => { const y = rec(x), k = Object.assign({}, y.skip); delete k[s]; y.skip = k; S.touch(y); }, 'رجع الذكر'); };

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

  /* تذكير المساء: إشعار مكتوب كل يوم، ويفتح أذكار المساء مباشرة. لا يصل إذا خلصت أذكار مساء اليوم */
  const rem = () => ({ on: S.data.set.dn !== false, t: S.data.set.dt || '18:00' });
  X.dhikrPlan = (now, at) => {
    const r = rem(), out = []; if (!r.on) return out;
    for (let i = 0; i < 14; i++) { const d = C.add(C.today(), i), x = day(d); if (!(x && x.done.e)) out.push({ k: 'dhikr|' + d, at: at(d, C.mins(r.t)), t: 'أذكار المساء', b: 'صار وقت أذكارك. اضغطي هون لتبدئي' }); }
    return out.filter((x) => x.at > now);
  };
  X.dhikrSet = () => {
    const r = rem(), T = Array.from({ length: 18 }, (_, i) => C.pad(15 + (i >> 1)) + (i % 2 ? ':30' : ':00'));
    return `<section class="g box"><h2 class="h">الأذكار</h2><div class="row set"><span>تذكير المساء</span>${btn('dsw', r.on ? 'شغّال' : 'متوقف', 'pill', `aria-pressed="${r.on}"`)}</div>${r.on ? `<label class="row set"><span>الساعة</span><select data-s="dt">${T.map((t) => `<option value="${t}" ${t === r.t ? 'selected' : ''}>${C.clock(C.mins(t))}</option>`).join('')}</select></label>${X.alertsOn() ? '' : '<p class="s" style="padding-bottom:6px">حتى يوصلك على هذا الجهاز، شغّلي التنبيهات من فوق.</p>'}` : ''}</section>`;
  };
  A.dsw = () => { S.data.set.dn = !rem().on; commit(); };
  X.arrive.dhikr = () => A.dopen({ s: 'e' });
})();
