/* صفحة الهدف من الداخل: المدة، الخطوات، العادة، المكافأة، والسجل. ومعها كتابة الخطوات */
(function () {
  const X = window.App, { C, S, U, V, A, F, I, btn, esc, plain, open, top, sheet, say, commit, render, go } = X;
  const { HEX, field, change, pct, full, ofAll, back, linked, toDay, short, mname, cur, cury, shift } = X.G;
  X.G.newGoal = (x) => { U.goal = x.id; U.allnotes = false; if (U.view !== 'goal') U.gback = U.view; U.view = 'goal'; scrollTo(0, 0); };
  const get = () => S.get('goals', U.goal), id = (g) => `data-id="${esc(g.id)}"`;
  const times = (n) => (n === 1 ? 'مرة' : n === 2 ? 'مرتين' : n <= 10 ? n + ' مرات' : n + ' مرة');
  const monthEnd = (ym) => ym + '-' + C.pad(C.daysIn(+ym.slice(0, 4), +ym.slice(5)));

  X.openGoal = (gid) => { if (U.view !== 'goal') U.gback = U.view; U.goal = gid; U.allnotes = false; go('goal'); };

  /* المدة: هدف الشهر أو السنة مدته شهره أو سنته، إلا إذا تغيّرت باليد */
  const born = (g) => { const t = parseInt(g.id.slice(0, 8), 36), d = new Date(t); return t > 17e11 && t <= Date.now() ? C.make(d.getFullYear(), d.getMonth() + 1, d.getDate()) : ''; };
  X.span = (g) => {
    const b = g.due || (g.month ? monthEnd(g.month) : g.year ? g.year + '-12-31' : ''); if (!b) return null;
    const a = g.from || (g.month ? g.month + '-01' : g.year ? g.year + '-01-01' : born(g));
    return { a: a && a < b ? a : '', b };
  };
  const endOf = (a, m) => (m ? C.add(C.addMonths(a, m), -1) : a.slice(0, 4) + '-12-31');
  // المدة تحدد مكان الهدف: لحد 31 يوم مع الشهر، ولحد سنة مع السنة، والأطول مع الطويلة
  const setSpan = (g, a, b) => {
    const n = C.diff(a, b) + 1, month = n <= 31 ? a.slice(0, 7) : null, year = !month && n <= 366 ? a.slice(0, 4) : null, d = X.span({ id: g.id, month, year }), same = d && d.a === a && d.b === b;
    const moved = (month ? 'm' : year ? 'y' : 'l') !== (g.month ? 'm' : g.year ? 'y' : 'l');
    change(() => { Object.assign(g, { month, year, from: same ? '' : a, due: same ? null : b }); S.touch(g); }, moved ? `انحفظت المدة، وصار ${month ? 'من أهداف ' + mname(month) : year ? 'من أهداف سنة ' + year : 'هدف طويل'}` : 'انحفظت المدة');
    U.goalTab = month ? 'month' : year ? 'year' : 'long'; if (month) U.gm = month; if (year) U.gy = year;
  };
  const left = (n) => { if (n < 0) return 'خلصت'; if (!n) return 'اليوم'; if (n < 60) return n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوم'; const k = Math.round(n / 30.4); return k === 2 ? 'شهرين' : k <= 10 ? k + ' أشهر' : k + ' شهر'; };
  const pace = (g) => {
    const r = X.span(g), v = pct(g); if (!r) return null; const all = r.a ? C.diff(r.a, r.b) + 1 : 0, on = r.a ? C.diff(r.a, U.now) : 0;
    const e = !r.a ? null : Math.round(Math.max(0, Math.min(1, on / all)) * 100), n = C.diff(U.now, r.b);
    const st = full(g) ? ['وصلتِ', 'good'] : n < 0 ? ['خلصت المدة', 'bad'] : r.a && on < 0 ? ['لسا ما بدأ وقته', ''] : e === null ? ['', ''] : v >= e + 10 ? ['سابقة الوقت', 'good'] : v >= e - 5 ? ['ماشية على الوقت', 'good'] : ['بدها شوية دفعة', 'warn'];
    return { ...r, e, n, st };
  };
  const nice = (iso) => { const p = C.parts(iso); return `${p.d} ${C.MONTHS[p.m - 1]} ${p.y}`; };
  const duration = (g) => {
    const p = pace(g), v = pct(g), a = (p && p.a) || U.now;
    return `<section class="g box dur"><div class="row"><h2 class="h">المدة</h2>${p ? `<b class="${p.st[1]}">${p.st[0]}</b>` : '<span class="s">بدون موعد</span>'}</div><div class="durs">${[[1, 'شهر'], [3, '3 أشهر'], [6, '6 أشهر'], [0, 'السنة كلها']].map(([m, t]) => btn('gdur', t, 'pill', `data-m="${m}" aria-pressed="${!!(p && p.a && endOf(a, m) === p.b)}"`)).join('')}</div>${p ? `<div class="pace"><i style="width:${v}%;background:${HEX[g.color]}"></i>${p.e === null ? '' : `<u style="right:calc(${p.e}% - ${p.e > 50 ? 4 : 0}px)"></u>`}</div><div class="row">${btn('gdates', p.a ? nice(p.a) : 'تاريخ البداية', 'when', 'aria-label="تعديل تاريخ البداية والنهاية"')}${btn('gdates', nice(p.b), 'when', 'aria-label="تعديل تاريخ البداية والنهاية"')}</div><div class="stats">${p.e === null ? '' : `<div><span>وين لازم تكوني</span><b>${p.e}%</b></div>`}<div><span>وين إنتِ</span><b style="color:var(--vi)">${v}%</b></div><div><span>الباقي</span><b>${left(p.n)}</b></div></div>${p.n < 0 && !full(g) ? '<p class="s" style="padding-top:8px">خلصت المدة وخطواتك محفوظة. اختاري مدة جديدة من فوق، أو غيّري التاريخ.</p>' : ''}` : btn('gdates', 'أو اختاري تاريخ', 'link')}</section>`;
  };
  // مدة منتهية: الزر يبدأ من اليوم، حتى لا تطلع منتهية من جديد
  A.gdur = (d) => { const g = get(), r = X.span(g); let a = (r && r.a) || U.now; if (endOf(a, +d.m) < U.now) a = U.now; setSpan(g, a, endOf(a, +d.m) > a ? endOf(a, +d.m) : C.add(a, 1)); };
  A.gdates = () => {
    const g = get(), r = X.span(g);
    open(`${top('مدة الهدف')}<div class="two">${field('من', `<input name="a" type="date" required value="${(r && r.a) || U.now}">`)}${field('لحد', `<input name="b" type="date" required value="${r ? r.b : ''}">`)}</div><p class="err" role="alert"></p><button class="cta" value="ok">حفظ</button>${r ? '<button type="button" class="link" data-x="none">خلّيه بدون موعد</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const a = f.a.value, b = f.b.value; if (!a || !b || b <= a) { sheet.querySelector('.err').textContent = 'النهاية لازم تكون بعد البداية'; return false; } setSpan(g, a, b); },
      none: () => { change(() => { Object.assign(g, { month: null, year: null, from: '', due: null }); S.touch(g); }, 'صار هدف طويل بدون موعد'); U.goalTab = 'long'; }
    };
  };

  /* الخطوات في الصفحة */
  const ahead = (g, t) => linked(g, t).filter((x) => !x.mind && !x.repeat && !x.done[x.date] && x.date >= U.now);
  const dated = (g, s, i) => { const k = ahead(g, s.t).length; return btn('ghand', k ? (k === 1 ? 'يوم واحد' : k === 2 ? 'يومين' : k <= 10 ? k + ' أيام' : k + ' يوم') : 'حددي أيام', 'pill' + (k ? ' dark' : ''), `${id(g)} data-i="${i}" aria-label="أيام ${esc(s.t)}"`); };
  const stepRow = (g, s, i) => {
    const kid = S.childOf(g, s.t), n = S.many(s), c = HEX[g.color], box = `<span class="chk" style="margin-right:-9px"><span style="${s.done ? `background:${c};border-color:${c};color:#fff` : ''}">${I('tick', 15, 3)}</span></span>`;
    if (kid) return `<div class="task${s.done ? ' done' : ''}" data-k="${i}" style="--c:${c}">${btn('goal', `${box}<span class="grow"><span class="tx">${esc(s.t)}</span>${n > 1 ? `<br><span class="s">${S.did(s)} من ${n}</span>` : S.isCourse(kid) ? `<br><span class="s">${ofAll(kid)}${S.course(kid).n && !S.course(kid).days.length ? '، بدون أيام لسا' : ''}</span>` : ''}</span><span class="tag">${S.isCourse(kid) ? 'كورس' : kid.month ? 'ب' + C.MONTHS[+kid.month.slice(5) - 1] : 'هدف لحاله'}</span>${I('next', 16, 2)}`, 'open', id(kid))}</div>`;
    const wide = !g.month && n === 1 && !s.done;
    return `<div class="task${s.done ? ' done' : ''}${wide ? ' wide2' : ''}" data-k="${i}" style="--c:${c}">${btn(n > 1 ? 'gcount' : 'gstep', `${box}<span class="grow"><span class="tx">${esc(s.t)}</span>${n > 1 ? `<br><span class="s">${S.did(s)} من ${n}</span>` : ''}</span>`, 'open', `${id(g)} data-i="${i}" ${n > 1 ? `aria-label="${esc(s.t)}، ${S.did(s)} من ${n}. تعديل العدد"` : `aria-pressed="${s.done}"`}`)}${wide ? btn('gcrs', 'حوّليها لكورس', 'pill', `${id(g)} data-i="${i}" aria-label="حوّلي لكورس: ${esc(s.t)}"`) : ''}${s.done ? '' : (n > 1 ? dated(g, s, i) : toDay(g, s.t, i)) + (n > 1 ? btn('gplus', '<bdi>+1</bdi>', 'pill vio one', `${id(g)} data-i="${i}" aria-label="خلصت مرة من ${esc(s.t)}"`) : '')}</div>`;
  };
  const steps = (g) => `<section class="g box"><div class="row"><h2 class="h">الخطوات</h2>${g.steps.length ? btn('gsteps', 'تعديل', 'link') : ''}</div>${g.steps.length ? `<span class="s">${ofAll(g)}</span><div data-sort="step" ${id(g)}>${g.steps.map((s, i) => stepRow(g, s, i)).join('')}</div>` : `<p class="s">قسّميه لخطوات صغيرة، أو علّميه خالص لما تخلصي.</p>`}<form class="row" data-f="gadd" ${id(g)} style="padding:6px 0 8px;gap:8px"><input name="t" id="gadd" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="خطوة جديدة" placeholder="اكتبي خطوة وحدة" class="inp"><button class="r vio" aria-label="إضافة الخطوة">${I('plus', 20, 2.2)}</button></form>${g.steps.length ? '' : `<div class="row" style="padding-bottom:8px">${g.fin ? '' : toDay(g, '', -1)}${btn('gdone', g.fin ? 'لسا ما خلص' : 'خلصته', 'pill dark', id(g))}</div>`}</section>`;
  F.gadd = (f, form) => { const t = f.t.value.trim(), g = S.get('goals', form.dataset.id); if (!t) return; change(() => { g.steps.push({ t, done: false }); S.touch(g); }, 'انضافت الخطوة'); const i = document.getElementById('gadd'); if (i) i.focus({ preventScroll: true }); };
  A.gstep = (d) => { const g = S.get('goals', d.id), s = g.steps[+d.i]; S.setDid(s, s.done ? 0 : 1); if (s.done) U.fx = { k: d.i, s: '' }; S.touch(g); back(g, s.t, s.done); commit(full(g) ? 'خلصتِ الهدف كله' : ''); };
  // مرة خلصت: إذا كان لها مهمة اليوم أو فاتت، تتعلّم معها. والنقص يرجّع مهمة اليوم
  const count = (g, s, c) => {
    const d = c - S.did(s), L = linked(g, s.t).sort((a, b) => (a.date < b.date ? -1 : 1)); S.setDid(s, c);
    if (d > 0) L.filter((t) => !t.mind && !t.done[t.date] && t.date <= U.now).slice(0, d).forEach((t) => { t.done[t.date] = true; S.touch(t); });
    if (d < 0) L.filter((t) => t.date === U.now && t.done[t.date]).slice(0, -d).forEach((t) => { delete t.done[t.date]; S.touch(t); });
    S.touch(g);
  };
  A.gplus = (d) => { const g = S.get('goals', d.id), s = g.steps[+d.i]; change(() => count(g, s, S.did(s) + 1), full(g) ? '' : `${s.t}: ${S.did(s) + 1} من ${S.many(s)}`); if (full(g)) say('خلصتِ الهدف كله'); };
  const stepper = (v, label) => `<div class="row cnt1"><span>${label}</span><span class="row" style="gap:4px"><button type="button" class="r pill" data-e="less" aria-label="أقل">−</button><b aria-live="polite">${v}</b><button type="button" class="r pill" data-e="more" aria-label="أكثر">+</button></span></div>`;
  A.gcount = (d) => {
    const g = S.get('goals', d.id), s = g.steps[+d.i], n = S.many(s); let c = S.did(s);
    open(`${top('كم خلصتِ؟')}<p>${esc(s.t)}</p>${stepper(c, `من ${times(n)}`)}<button class="cta" value="ok">حفظ</button>`);
    sheet.firstElementChild.onclick = (e) => { const b = e.target.closest('[data-e]'); if (!b) return; c = Math.max(0, Math.min(n, c + (b.dataset.e === 'more' ? 1 : -1))); sheet.querySelector('.cnt1 b').textContent = c; };
    sheet.on = { ok: () => { if (c !== S.did(s)) change(() => count(g, s, c), `${s.t}: ${c} من ${n}`); } };
  };

  /* توزيع باليد: كل خطوة لها أيامها على التقويم. الحفظ ينقل المهام الموجودة قبل ما يضيف جديدة */
  const TINT = ['#6A41EE', '#D93A78', '#C96A0A', '#1F7FC4', '#0F7A52', '#8C4A2F', '#5B6475'];
  A.ghand = (d) => {
    const g = S.get('goals', d.id), end = (X.span(g) || {}).b, W = Array.from({ length: 7 }, (_, i) => (i + (S.data.set.week || 6)) % 7);
    const L = g.steps.map((s, i) => ({ s, i })).filter(({ s }) => !s.done && !S.childOf(g, s.t)).map(({ s, i }, k) => ({ i, t: s.t, n: S.many(s) - S.did(s), c: TINT[k % TINT.length], on: new Set(ahead(g, s.t).map((x) => x.date)), ok: new Set(linked(g, s.t).filter((x) => x.done[x.date]).map((x) => x.date)) }));
    if (!L.length) return; let a = Math.max(0, L.findIndex((x) => x.i === +d.i)), note = '', ym = ([...L[a].on].sort()[0] || (X.span(g) && X.span(g).a > U.now ? X.span(g).a : U.now)).slice(0, 7);
    open(`${top('وزّعي بإيدك')}<div class="col" data-box></div><button class="cta" value="ok">حفظ</button>`); const box = sheet.querySelector('[data-box]'), dots = (q) => `<u style="background:${q.c}"></u>`;
    const draw = () => {
      const y = +ym.slice(0, 4), m = +ym.slice(5), s = L[a], r = s.n - s.on.size, lead = W.indexOf(C.dow(ym + '-01')), late = end && L.some((q) => [...q.on].some((x) => x > end)), old = box.querySelector('.hsl'), y0 = old ? old.scrollTop : 0;
      box.innerHTML = `<div><span class="s">1. اختاري الخطوة</span><div class="hsl" role="group" aria-label="الخطوات">${L.map((q, i) => `<button type="button" class="hst" data-e="s" data-v="${i}" aria-pressed="${i === a}">${dots(q)}<span class="grow">${esc(q.t)}</span><span class="s">${q.on.size} من ${q.n}</span></button>`).join('')}</div></div><div><span class="s">2. اضغطي على أيامها</span><div class="row"><b style="font-weight:600">${mname(ym)}</b><div class="arrows"><button type="button" class="r" data-e="mon" data-v="-1" aria-label="الشهر السابق" ${ym <= cur() ? 'disabled' : ''}>${I('prev', 18, 2)}</button><button type="button" class="r" data-e="mon" data-v="1" aria-label="الشهر التالي">${I('next', 18, 2)}</button></div></div><div class="c7 wd" aria-hidden="true">${W.map((x) => `<span>${C.DAYS[x].slice(2)}</span>`).join('')}</div><div class="c7 hd">${lead ? `<span style="grid-column:span ${lead}"></span>` : ''}${Array.from({ length: C.daysIn(y, m) }, (_, i) => { const x = C.make(y, m, i + 1), Q = L.filter((q) => q.on.has(x)), on = s.on.has(x), did = s.ok.has(x); return `<button type="button" data-e="d" data-v="${x}" class="${on ? 'on' : ''}${x === U.now ? ' now' : ''}" aria-pressed="${on}" ${x < U.now || did ? 'disabled' : ''} aria-label="${X.dayTitle(x)}، ${did ? 'خلصت' : Q.map((q) => esc(q.t)).join('، ') || 'فاضي'}">${i + 1}<span class="dz">${did ? I('tick', 11, 3) : Q.slice(0, 4).map(dots).join('')}</span></button>`; }).join('')}</div></div><p class="plan${note || late ? ' low' : ''}" role="status">${note || (r > 0 ? `${esc(s.t)}: باقي ${r === 1 ? 'يوم واحد' : r === 2 ? 'يومين' : r <= 10 ? r + ' أيام' : r + ' يوم'}` : `${esc(s.t)}: كل أيامها جاهزة`) + (late ? '. في أيام بعد موعد الهدف' : '')}</p>`;
      const n = box.querySelector('.hsl'); n.scrollTop = y0; if (!old) { const p = n.querySelector('[aria-pressed=true]'); n.scrollTop = Math.max(0, p.offsetTop - n.offsetTop - 60); }
    };
    box.onclick = (e) => {
      const b = e.target.closest('[data-e]'); if (!b || b.disabled) return; const k = b.dataset.e, v = b.dataset.v, s = L[a]; note = '';
      if (k === 's') a = +v; if (k === 'mon') ym = C.addMonths(ym + '-01', +v).slice(0, 7);
      if (k === 'd') { if (s.on.has(v)) s.on.delete(v); else if (s.n === 1) s.on = new Set([v]); else if (s.on.size >= s.n) note = `اخترتي كل أيام «${esc(s.t)}». شيلي يوم لتضيفي غيره`; else s.on.add(v); }
      draw(); const f = box.querySelector(`[data-e="${k}"][data-v="${v}"]`); if (f) f.focus({ preventScroll: true });
    };
    sheet.on = { ok: () => {
      let n = 0; L.forEach((q) => { n += q.on.size; });
      change(() => L.forEach((q) => {
        const now = ahead(g, q.t), gone = now.filter((x) => !q.on.has(x.date)), had = new Set(now.map((x) => x.date)), add = [...q.on].filter((x) => !had.has(x)).sort();
        // الفايتة و«في بالي» تنتقل لليوم الجديد بدل ما تتكرر
        const pool = gone.concat(linked(g, q.t).filter((x) => !x.repeat && !x.done[x.date] && (x.mind || x.date < U.now)));
        add.forEach((x) => { const t = pool.shift(); if (t) { const i = gone.indexOf(t); if (i >= 0) gone.splice(i, 1); S.toDay(t, x); } else S.addTask({ title: q.t, date: x, gid: g.id, gs: q.t }); });
        gone.forEach((t) => { t.del = true; S.touch(t); });
      }), n ? 'توزّعت الخطوات على أيامك' : 'انحفظ');
    } };
    draw();
  };

  /* كتابة الخطوات: خانة إضافة واحدة، وكل خطوة سطر يفتح لتعديله */
  const editor = (host, from) => {
    const L = from.map((s, i) => ({ o: i, t: s.t, n: S.many(s) })); let on = null;
    host.innerHTML = `<div class="row" style="gap:8px"><input name="step" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="خطوة جديدة" placeholder="اكتبي خطوة وحدة" class="inp"><button type="button" class="r vio" data-e="add" aria-label="إضافة الخطوة">${I('plus', 20, 2.2)}</button></div><div class="eds"></div>`;
    const inp = host.querySelector('[name=step]'), box = host.querySelector('.eds');
    const draw = () => { box.innerHTML = L.map((s, i) => `<div class="ed1" data-i="${i}"><button type="button" class="li" data-e="open" aria-expanded="${on === s}"><span class="s">${i + 1}</span><span class="grow">${esc(s.t)}</span>${s.n > 1 ? `<span class="tag">${times(s.n)}</span>` : ''}<span class="turn">${I('next', 16, 2)}</span></button>${on === s ? `<div class="col" style="gap:8px;padding-bottom:12px"><input data-name maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="اسم الخطوة" class="inp" value="${esc(s.t)}">${stepper(s.n, 'كم مرة؟')}<div class="row"><span class="row" style="gap:6px"><button type="button" class="r pill up" data-e="up" aria-label="لفوق" ${i ? '' : 'disabled'}>${I('next', 18, 2)}</button><button type="button" class="r pill dn" data-e="down" aria-label="لتحت" ${i < L.length - 1 ? '' : 'disabled'}>${I('next', 18, 2)}</button></span><button type="button" class="link danger" data-e="del">حذف الخطوة</button></div></div>` : ''}</div>`).join(''); };
    const add = () => { const t = inp.value.trim(); if (t) { L.push({ o: -1, t, n: 1 }); inp.value = ''; on = null; draw(); } };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('[data-e]'); if (!b) return; const k = b.dataset.e; if (k === 'add') { add(); inp.focus(); return; }
      const i = +b.closest('[data-i]').dataset.i, s = L[i];
      if (k === 'open') on = on === s ? null : s;
      if (k === 'less') s.n = Math.max(1, s.n - 1); if (k === 'more') s.n = Math.min(99, s.n + 1);
      if (k === 'up' && i) [L[i - 1], L[i]] = [s, L[i - 1]]; if (k === 'down' && i < L.length - 1) [L[i + 1], L[i]] = [s, L[i + 1]];
      if (k === 'del') { L.splice(i, 1); on = null; }
      draw(); const f = box.querySelector(`[data-i="${L.indexOf(s)}"] [data-e="${k}"]`); if (f) f.focus({ preventScroll: true });
    });
    host.addEventListener('input', (e) => { if (e.target.dataset.name !== undefined) { const r = e.target.closest('[data-i]'), v = e.target.value.trim(); if (v) { L[+r.dataset.i].t = v; r.querySelector('.grow').textContent = v; } } });
    // زر الإدخال في لوحة المفاتيح يضيف الخطوة، ولا يسكّر النافذة
    host.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return; e.preventDefault(); if (e.target === inp) add(); else e.target.blur(); });
    draw();
    return () => { add(); return L; };
  };
  // الخطوة المرتبطة بين هدفين: تغيير اسمها في واحد يغيّره في الثاني
  const rename = (g, a, b) => {
    const kid = S.childOf(g, a), up = g.par && !g.ps && S.get('goals', g.par), fix = (x) => { const s = x.steps.find((y) => y.t === a); if (s) { s.t = b; S.touch(x); } };
    if (kid) { if (kid.ps) { kid.ps = b; S.touch(kid); } else fix(kid); } if (up) fix(up);
  };
  // الاسم الجديد ينتقل لمهام الخطوة، والإنجاز يبقى
  const write = (g, L) => {
    const old = g.steps, out = L.map((x) => {
      const o = old[x.o], s = o ? Object.assign({}, o) : { t: x.t, done: false }, c = o ? S.did(o) : 0;
      if (o && o.t !== x.t && old.filter((y) => y.t === o.t).length === 1) linked(g, o.t).forEach((t) => { if (t.title === o.t) t.title = x.t; t.gs = x.t; S.touch(t); });
      if (o && o.t !== x.t) rename(g, o.t, x.t);
      s.t = x.t; if (x.n > 1 || s.n) { s.n = x.n; delete s.c; } S.setDid(s, c); return s;
    });
    g.steps = out;
  };
  A.gsteps = () => { const g = get(); open(`${top('الخطوات')}<div data-steps></div><button class="cta" value="ok">حفظ</button>`); const read = editor(sheet.querySelector('[data-steps]'), g.steps); sheet.on = { ok: () => { const L = read(); change(() => { write(g, L); S.touch(g); }, 'انحفظت الخطوات'); } }; };

  /* إضافة هدف وتعديله */
  A.gedit = (d) => {
    const g = d.id ? S.get('goals', d.id) : null; if (g && S.isCourse(g)) return X.editCourse(g); const sm = g ? g.month : d.m || null, sy = g ? g.year : d.y || null, ys = [...new Set([cury(), String(+cury() + 1), ...(sy ? [sy] : [])])].sort(), ms = [...new Set([...Array.from({ length: 13 }, (_, i) => shift(cur(), i)), ...(sm ? [sm] : [])])].sort();
    open(`${top(g ? 'تعديل الهدف' : 'هدف جديد')}${g ? '' : X.kinds(false)}${field('الهدف', `<input name="title" required maxlength="120" autocomplete="off" placeholder="أجهّز معرض أعمالي" value="${g ? esc(g.title) : ''}">`)}${field('لأي وقت؟', `<select name="month"><option value="">هدف طويل، بدون وقت</option>${ys.map((x) => `<option value="y${x}" ${x === sy ? 'selected' : ''}>سنة ${x}</option>`).join('')}${ms.map((x) => `<option value="${x}" ${x === sm ? 'selected' : ''}>${mname(x)}</option>`).join('')}</select>`)}<label class="field" data-due style="${sm || sy ? 'display:none' : ''}">لحد إيمتى؟ (اختياري)<input name="due" type="date" value="${g && g.due ? g.due : ''}"></label><div class="field">الخطوات (اختياري)<div data-steps></div></div><button class="cta" value="ok">حفظ</button>${g ? '<button type="button" class="link danger" data-x="del">حذف الهدف</button>' : ''}`);
    const read = editor(sheet.querySelector('[data-steps]'), g ? g.steps : []), was = sm || (sy ? 'y' + sy : ''), title = () => sheet.querySelector('[name=title]').value; if (d.t) sheet.querySelector('[name=title]').value = d.t;
    sheet.on = {
      stay: { normal: () => {} }, course: () => X.editCourse(null, d, title()),
      change: (el) => { if (el.name === 'month') sheet.querySelector('[data-due]').style.display = el.value ? 'none' : ''; },
      ok: (f) => {
        const title = f.title.value.trim(), pick = f.month.value, year = pick[0] === 'y' ? pick.slice(1) : null, month = pick && !year ? pick : null, L = read(); if (!title) return false;
        // وقت جديد يلغي المدة المعدّلة باليد، ونفس الوقت يبقيها
        const time = g && pick && pick === was ? {} : { month, year, from: g && !pick && !was ? g.from || '' : '', due: pick ? null : f.due.value || null };
        if (U.view === 'goals') { U.goalTab = month ? 'month' : year ? 'year' : 'long'; if (month) U.gm = month; if (year) U.gy = year; }
        change(() => { if (g) { Object.assign(g, { title }, time); write(g, L); S.touch(g); } else { const x = S.put('goals', { title, ...time, fin: false, steps: [] }); write(x, L); if (U.view === 'goals') { U.goal = x.id; U.gback = 'goals'; U.view = 'goal'; scrollTo(0, 0); } } }, g ? 'انحفظ التعديل' : 'انضاف الهدف');
      },
      del: () => change(() => { g.del = true; S.touch(g); }, 'انحذف الهدف')
    };
  };

  /* العادة والمكافأة والسجل: كلها اختيارية */
  const extras = (g) => {
    const crs = S.isCourse(g), h = !crs && g.hab && S.habit(g.hab), done = full(g), week = Array.from({ length: 7 }, (_, i) => C.add(U.now, i - 6));
    const n = h ? week.filter((d) => h.log[d] === 'done').length : 0, chips = `${h || crs ? '' : btn('ghab', '+ عادة بتقرّبك', 'pill')}${g.gift ? '' : btn('ggift', '+ مكافأة', 'pill')}`;
    return `${h ? btn('ghab', `<span class="row" style="justify-content:flex-start"><span class="t ${h.color}">${I(h.icon)}</span><span class="grow"><span class="s">العادة اللي بتقرّبك</span><br>${esc(h.title)}</span>${I('pen', 18)}</span><span class="wkd" aria-hidden="true">${week.map((d) => `<i class="${h.log[d] === 'done' ? 'ok' : ''}"></i>`).join('')}</span><span class="s">${n} من آخر 7 أيام</span>`, 'g box hab') : ''}${g.gift ? btn('ggift', `<span class="t am">${I(done ? 'star' : 'lock')}</span><span class="grow"><span class="s">${done ? 'مكافأتك صارت إلك' : 'مكافأتك لما توصلي'}</span><br>${esc(g.gift)}</span>${I('pen', 18)}`, 'g box gift') : ''}${chips ? `<div class="chips">${chips}</div>` : ''}`;
  };
  A.ghab = () => {
    const g = get(), L = S.habits().filter((h) => !S.stopped(h) || h.id === g.hab), put = (v, m) => change(() => { g.hab = v; S.touch(g); }, m);
    open(`${top('أي عادة بتقرّبك؟')}${L.length ? L.map((h) => `<button type="button" class="li" data-x="hab:${esc(h.id)}"><span class="t ${h.color}">${I(h.icon)}</span><span class="grow">${esc(h.title)}</span>${h.id === g.hab ? I('tick', 18, 2.4) : ''}</button>`).join('') : '<p class="s">ما عندك عادات لسا. ضيفي عادة من شاشة اليوم، وارجعي اختاريها.</p>'}${g.hab ? '<button type="button" class="link danger" data-x="off">شيلي العادة من الهدف</button>' : ''}`);
    sheet.on = { hab: (v) => put(v, 'ارتبطت العادة بالهدف'), off: () => put('', 'انشالت من الهدف، والعادة بتضل عندك') };
  };
  A.ggift = () => {
    const g = get(), put = (v, m) => change(() => { g.gift = v; S.touch(g); }, m);
    open(`${top('مكافأتك')}${field('شو بتكافئي حالك لما توصلي؟', `<input name="t" required maxlength="120" autocomplete="off" placeholder="يوم كامل بدون شغل" value="${esc(g.gift || '')}">`)}<button class="cta" value="ok">حفظ</button>${g.gift ? '<button type="button" class="link danger" data-x="off">حذف المكافأة</button>' : ''}`);
    sheet.on = { ok: (f) => { const v = f.t.value.trim(); if (!v) return false; put(v, 'انحفظت المكافأة'); }, off: () => put('', 'انحذفت المكافأة') };
  };
  const notes = (g) => {
    const L = Object.entries(g.notes || {}).sort(([a, x], [b, y]) => (x.d !== y.d ? (x.d < y.d ? 1 : -1) : a < b ? 1 : -1)), few = U.allnotes ? L : L.slice(0, 5);
    return `<section class="g box"><h2 class="h">شو صار؟</h2><form class="row" data-f="gnote" ${id(g)} style="padding:8px 0;gap:8px"><input name="t" id="gnote" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="شو صار بالهدف" placeholder="سطر عن آخر تقدّم" class="inp"><button class="pill dark">سجّلي</button></form>${few.map(([k, x]) => btn('gnedit', `<span class="s nd">${short(x.d)}</span><span class="grow">${esc(x.t)}</span>`, 'li', `data-k="${k}"`)).join('')}${L.length > few.length ? btn('gnall', `كل السجل (${L.length})`, 'link') : ''}</section>`;
  };
  F.gnote = (f, form) => { const t = f.t.value.trim(), g = S.get('goals', form.dataset.id); if (!t) return; change(() => { g.notes = Object.assign({}, g.notes, { [S.id()]: { d: U.now, t } }); S.touch(g); }, 'انحفظ'); const i = document.getElementById('gnote'); if (i) i.blur(); };
  A.gnall = () => { U.allnotes = true; render(); };
  A.gnedit = (d) => {
    const g = get(), x = g.notes[d.k]; if (!x) return;
    open(`${top('شو صار؟')}${field('التاريخ', `<input name="d" type="date" required max="${U.now}" value="${x.d}">`)}${field('شو صار؟', `<input name="t" required maxlength="200" autocomplete="off" value="${esc(x.t)}">`)}<button class="cta" value="ok">حفظ</button><button type="button" class="link danger" data-x="del">حذف</button>`);
    sheet.on = { ok: (f) => { const t = f.t.value.trim(); if (!t || !f.d.value) return false; change(() => { g.notes[d.k] = { d: f.d.value, t }; S.touch(g); }, 'انحفظ التعديل'); }, del: () => change(() => { delete g.notes[d.k]; S.touch(g); }, 'انحذف') };
  };

  /* نقل إلى شهر: الهدف كله، أو خطوات منه تصير هدفاً للشهر وتبقى مرتبطة بأصلها */
  const relink = (g, t, to, gs) => linked(g, t).forEach((x) => { x.gid = to; x.gs = gs; S.touch(x); });
  X.G.relink = relink;
  A.gmonth = () => {
    const g = get(), L = g.steps.filter((s) => !s.done && !S.childOf(g, s.t)), ms = Array.from({ length: 6 }, (_, i) => shift(cur(), i)); let ym = ms[0], whole = !L.length, on = L.slice(0, 1), crs = false;
    const name = (m) => C.MONTHS[+m.slice(5) - 1] + (m.slice(0, 4) === cury() ? '' : ' ' + m.slice(0, 4));
    open(`${top('نقل إلى شهر')}<div data-box class="col"></div><button class="cta" value="ok">نقل</button>`); const box = sheet.querySelector('[data-box]');
    const draw = () => {
      const n = on.length, one = !whole && n === 1;
      box.innerHTML = `<div class="mpick" role="group" aria-label="أي شهر؟">${ms.map((m) => `<button type="button" class="pill" data-e="m" data-v="${m}" aria-pressed="${m === ym}">${name(m)}</button>`).join('')}</div>${L.length ? `<div><div class="row"><span class="s">شو بدك تنقلي؟</span><button type="button" class="link" data-e="all" aria-pressed="${whole}">${whole ? 'إلغاء الكل' : 'كل الهدف'}</button></div>${L.map((s, i) => { const y = whole || on.includes(s); return `<button type="button" class="li pk" data-e="s" data-v="${i}" aria-pressed="${y}"><span class="ckb">${I('tick', 15, 3)}</span><span class="grow">${esc(s.t)}</span>${s.n > 1 ? `<span class="tag">${times(s.n)}</span>` : ''}</button>`; }).join('')}</div>` : ''}${one ? `<button type="button" class="li pk sw" data-e="c" aria-pressed="${crs}"><span class="ckb">${I('tick', 15, 3)}</span><span class="grow">حوّليها لكورس بالساعات<br><span class="s">بتنزل جلساتها بمهامك حسب أيامك</span></span></button>` : ''}<p class="plan" role="status">${whole ? `الهدف كله بينتقل لأهداف ${name(ym)}، ومعه خطواته وإنجازه.` : !n ? 'اختاري خطوة واحدة على الأقل.' : `${n === 1 ? 'الخطوة بتنزل' : n === 2 ? 'الخطوتين بينزلوا' : n + ' خطوات بينزلوا'} ${one && crs ? 'ككورس من ' + name(ym) : 'بأهداف ' + name(ym)}، والهدف الأصلي بيضل. لما تخلص بتتعلّم فيه لحالها.`}</p>`;
      const b = sheet.querySelector('.cta'); b.disabled = !whole && !n; b.textContent = one && crs ? 'التالي: ساعات الكورس' : 'نقل';
    };
    box.onclick = (e) => {
      const b = e.target.closest('[data-e]'); if (!b) return; const k = b.dataset.e, v = b.dataset.v;
      if (k === 'm') ym = v; if (k === 'all') { whole = !whole; on = []; } if (k === 'c') crs = !crs;
      if (k === 's') { const s = L[+v]; if (whole) { whole = false; on = L.filter((x) => x !== s); } else on = on.includes(s) ? on.filter((x) => x !== s) : L.filter((x) => x === s || on.includes(x)); }
      draw(); const f = [...box.querySelectorAll(`[data-e="${k}"]`)].find((x) => x.dataset.v === v); if (f) f.focus({ preventScroll: true });
    };
    sheet.on = { ok: () => {
      if (!whole && !on.length) return false;
      if (whole) { change(() => { Object.assign(g, { month: ym, year: null, from: '', due: null }); S.touch(g); }, 'صار من أهداف ' + name(ym)); U.goalTab = 'month'; U.gm = ym; return; }
      const s = on[0];
      if (on.length === 1 && crs) { setTimeout(() => X.editCourse(null, {}, s.t, { from: ym + '-01' > U.now ? ym + '-01' : U.now, par: g.id, ps: s.t, done: (x) => relink(g, s.t, x.id, '') }), 0); return; }
      const solo = on.length === 1 && S.many(s) === 1;
      change(() => { const x = S.put('goals', { title: solo ? s.t : g.title, month: ym, year: null, due: null, fin: false, steps: solo ? [] : on.map((y) => Object.assign({}, y)), par: g.id, ps: solo ? s.t : '' }); on.forEach((y) => relink(g, y.t, x.id, solo ? '' : y.t)); }, 'نزلت بأهداف ' + name(ym));
    } };
    draw();
  };

  V.goal = () => {
    // هدف خطواته نزلت لأشهر لا يتحوّل كله لكورس
    const canConv = (g) => !full(g) && !S.isCourse(g) && !g.steps.some((s) => S.childOf(g, s.t));
    const g = get(); if (!g) { U.view = 'goals'; return V.goals(); }
    const up = g.par && S.get('goals', g.par);
    return `${plain('الهدف', U.gback && U.gback !== 'goal' ? U.gback : 'goals')}<section class="g gtop"><span class="t ${g.color}">${I(g.icon)}</span><span class="grow"><span class="s">${S.isCourse(g) ? 'كورس' : g.month ? 'هدف ' + mname(g.month) : g.year ? 'هدف سنة ' + g.year : 'هدف طويل'}</span><h2>${esc(g.title)}</h2></span><b>${pct(g)}%</b></section>${S.isCourse(g) ? X.course(g) : duration(g) + steps(g)}${up ? btn('goal', `<span class="grow"><span class="s">جزء من هدف</span><br>${esc(up.title)}</span>${I('next', 16, 2)}`, 'g box li', `${id(up)} style="padding-bottom:14px"`) : ''}${extras(g)}${notes(g)}<div class="row" style="padding:0 4px;flex-wrap:wrap;gap:0 12px">${btn('gedit', S.isCourse(g) ? 'تعديل الكورس' : 'تعديل الهدف', 'link', id(g))}${full(g) || S.isCourse(g) || (g.month && g.steps.length < 2) ? '' : btn('gmonth', 'نقل إلى شهر', 'link', id(g))}${full(g) || S.isCourse(g) ? '' : btn('gplan', 'وزّعيه على الأيام', 'link', id(g))}${!S.isCourse(g) && g.steps.some((s) => !s.done && !S.childOf(g, s.t)) ? btn('ghand', 'وزّعي بإيدك', 'link', `${id(g)} data-i="-1"`) : ''}</div>${canConv(g) ? btn('gconv', `<span class="t vi">${I('clock')}</span><span class="grow"><b style="font-weight:600">حوّليه لكورس</b><br><span class="s">بالساعات، وجلساته بتنزل بمهامك</span></span>${I('next', 16, 2)}`, 'g box gift', id(g)) : ''}`;
  };
})();
