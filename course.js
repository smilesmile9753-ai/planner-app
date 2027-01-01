/* هدف الكورس: ساعات تنقسم على جلسات، وتقويم تختار فيه أيامها يوم بيوم. باقي الأهداف لا تتأثر */
(function () {
  const X = window.App, { C, S, U, A, I, btn, esc, open, top, sheet, say, commit, render, dayTitle } = X, { field, change, mname, HEX, pct, newGoal } = X.G;
  const get = () => S.get('goals', U.goal), nice = (iso) => dayTitle(iso) + (iso.slice(0, 4) === U.now.slice(0, 4) ? '' : ' ' + iso.slice(0, 4));
  const many = (n, one, two, few, lot) => (n === 1 ? one : n === 2 ? two : n <= 10 ? n + ' ' + few : n + ' ' + lot);
  const sess = (n) => many(n, 'جلسة واحدة', 'جلستين', 'جلسات', 'جلسة'), days = (n) => many(n, 'يوم', 'يومين', 'أيام', 'يوم');
  // رقم مكتوب باليد، بالأرقام العربية أو الإنجليزية
  const num = (v) => { v = String(v).trim().replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[,٫]/g, '.'); return v === '' ? 0 : /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };

  // كورس بلا أيام بعد: يبقى داخل هدفه الأصلي، ولا يزحم أهداف الشهر
  const idle = (g) => { const p = S.course(g); return p.n > 0 && !p.days.length; };
  X.courseIn = (g, ym) => {
    if (idle(g) && !Object.keys(g.clog).length && g.par && S.get('goals', g.par)) return false;
    const L = S.course(g).days, all = Object.keys(g.clog).concat(L, g.from || [], S.full(g) ? [] : U.now).sort(), a = all[0], b = all[all.length - 1];
    return !!a && a.slice(0, 7) <= ym && b.slice(0, 7) >= ym;
  };
  const forecast = (g) => { const p = S.course(g); return !p.n ? 'خلصتِ الكورس' : !p.days.length ? `باقي ${sess(p.n)}، وبدون أيام لسا. لما تجهزي تبدئي، اختاري أيامك` : p.short ? `باقي ${sess(p.n)}، وناقصك ${days(p.short)}. اختاريهم من التقويم` : `باقي ${sess(p.n)}، وبتخلصي ${nice(p.days[p.n - 1])}`; };

  /* الإضافة والتعديل */
  X.kinds = (crs) => `<div class="two kinds" role="group" aria-label="نوع الهدف"><button type="button" class="pill" data-x="normal" aria-pressed="${!crs}">هدف عادي</button><button type="button" class="pill" data-x="course" aria-pressed="${crs}">كورس</button></div>`;
  const unit = (name, v, u, max) => `<label class="unit"><input name="${name}" inputmode="${name === 'x' ? 'decimal' : 'numeric'}" maxlength="${max}" autocomplete="off" value="${v}"><span>${u}</span></label>`;
  // يوم اختارته للهدف من قبل يبقى يوم جلسة، حتى لو كان عطلة
  const keepDays = (x) => S.tasks().forEach((t) => { if (t.gid === x.id && !t.gs && !t.repeat && !t.mind && !t.important && !t.done[t.date] && t.date >= U.now) x.ex[t.date] = true; });
  X.editCourse = (g, d, t, src) => {
    // c: كورس له ساعات محفوظة. والهدف العادي يتحوّل وهو في مكانه
    const conv = !!g && !S.isCourse(g), c = g && g.cl > 0 ? g : null, bare = !!(src && src.bare), pre = c ? String(Math.round(g.cp / 60 * 100) / 100) : '0';
    open(`${top(bare ? 'حوّليها لكورس' : conv ? 'تحويل إلى كورس' : g ? 'تعديل الكورس' : 'هدف جديد')}${conv ? '<p class="s">ما بينحذف شي. الخطوات والمكافأة والسجل بيضلوا محفوظين.</p>' : ''}${g || src ? '' : X.kinds(true)}${bare ? `<p>${esc(t)}</p><input type="hidden" name="title" value="${esc(t)}"><input type="hidden" name="x" value="0"><input type="hidden" name="from" value="">` : field('اسم الكورس', `<input name="title" required maxlength="120" autocomplete="off" placeholder="كورس موشن جرافيك" value="${esc(g ? g.title : t || '')}">`)}<div class="field">مدة الكورس<div class="two">${unit('h', c ? Math.floor(g.cl / 60) : '', 'ساعة', 3)}${unit('m', c ? g.cl % 60 : '', 'دقيقة', 2)}</div></div><div class="two">${bare ? '' : `<div class="field">خلصتِ منه قبل${unit('x', pre, 'ساعة', 5)}</div>`}<div class="field">كل جلسة${unit('p', c ? g.cs : 45, 'دقيقة', 3)}</div></div>${bare ? '' : field('من يوم', `<input name="from" type="date" required value="${(c && g.from) || (conv && g.month && g.month + '-01' > U.now && g.month + '-01') || (src && src.from) || U.now}">`)}<p class="plan" data-plan role="status"></p><button class="cta" value="ok">${conv ? 'حوّليه لكورس' : 'حفظ'}</button>${g && !conv ? '<button type="button" class="link" data-x="back">رجّعيه هدف عادي</button><button type="button" class="link danger" data-x="del">حذف الكورس</button>' : `<p class="s">${bare ? 'بدون تاريخ. لما تجهزي تبدئي، افتحي الكورس واختاري أيامك.' : 'الأيام بتختاريها من التقويم بعد الحفظ.'}</p>`}`);
    const f = sheet.firstElementChild.elements;
    const read = () => {
      const h = num(f.h.value), m = num(f.m.value), x = num(f.x.value), p = num(f.p.value), cl = h * 60 + m, cp = c && f.x.value === pre ? g.cp : Math.round(x * 60), log = c ? S.studied(g) - g.cp : 0;
      const err = [h, m, x, p].some(isNaN) || !Number.isInteger(cl) || !Number.isInteger(p) ? 'اكتبي أرقام صحيحة بس' : !cl ? 'اكتبي مدة الكورس' : m > 59 ? 'الدقائق لحد 59' : p < 5 || p > 600 ? 'الجلسة من 5 لحد 600 دقيقة' : cp > cl ? 'اللي خلصتيه أكثر من مدة الكورس' : '';
      return { err, v: { cl, cp, cs: p, from: f.from.value || (bare ? '' : U.now) }, left: cl - cp - log };
    };
    const base = () => (bare ? { wk: [], ex: {}, clog: {} } : c ? { wk: g.wk, ex: g.ex, clog: g.clog } : { wk: [0, 1, 2, 3, 4, 6], ex: {}, clog: {} });
    const show = () => { const r = read(), e = sheet.querySelector('[data-plan]'); e.classList.toggle('bad', !!r.err && !!(f.h.value || f.m.value)); e.textContent = r.err || (bare ? `${sess(Math.ceil(r.left / r.v.cs))}، كل وحدة ${S.mins(r.v.cs)}` : '') || forecast({ ...r.v, ...base(), at: 0 }) + (c ? '' : '. الجمعة عطلة، وبتغيّريها من التقويم'); };
    sheet.firstElementChild.addEventListener('input', show); sheet.firstElementChild.addEventListener('focusin', (e) => { if (e.target.closest('.unit')) e.target.select(); });
    sheet.on = {
      stay: { course: () => {} }, normal: () => A.gedit({ ...(d || {}), t: f.title.value }),
      ok: () => {
        const title = f.title.value.trim(), r = read(); if (!title) return false; if (r.err) { show(); sheet.querySelector('[data-plan]').classList.add('bad'); return false; }
        change(() => { if (conv) { Object.assign(g, { title }, r.v, base(), { off: false, month: null, year: null, due: null }); g.ex = { ...g.ex }; keepDays(g); S.touch(g); newGoal(g); } else if (g) { Object.assign(g, { title }, r.v); S.touch(g); } else { const x = S.put('goals', { title, month: null, year: null, due: null, fin: false, steps: [], ...r.v, ...base(), ...(src ? { par: src.par, ps: src.ps } : {}) }); if (src) { src.done(x); keepDays(x); S.touch(x); } if (!bare) newGoal(x); } }, conv ? 'صار كورس' : g ? 'انحفظ التعديل' : bare ? 'صارت كورس، ' + S.mins(r.v.cl) : 'انضاف الكورس'); if (!bare) U.goalTab = 'month';
      },
      back: () => { change(() => { Object.assign(g, { off: true, month: U.now.slice(0, 7), year: null, from: '', due: null }); S.touch(g); }, 'رجع هدف عادي، وساعاته محفوظة'); U.goalTab = 'month'; U.gm = U.now.slice(0, 7); },
      del: () => change(() => { g.del = true; S.touch(g); }, 'انحذف الكورس')
    };
    show();
  };

  /* صفحة الكورس */
  const W0 = [6, 0, 1, 2, 3, 4, 5];
  // ابدئي من اليوم: السبت للخميس، وتتعدل من التقويم
  A.cstart = () => edit((g) => { g.wk = [0, 1, 2, 3, 4, 6]; g.from = U.now; g.ex[U.now] = true; U.cym = U.now.slice(0, 7); });
  A.gcrs = (d) => { const g = S.get('goals', d.id), s = g.steps[+d.i]; X.editCourse(null, {}, s.t, { bare: true, par: g.id, ps: s.t, done: (x) => X.G.relink(g, s.t, x.id, '') }); };
  X.course = (g) => {
    const p = S.course(g), v = pct(g), ym = U.cym && U.cgoal === g.id ? U.cym : (p.days[0] || U.now).slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5), W = S.data.set.week === 0 ? W0 : Array.from({ length: 7 }, (_, i) => (i + S.data.set.week) % 7), used = new Set(p.days), full = !p.n;
    const first = C.make(y, m, 1), lead = W.indexOf(C.dow(first));
    const cells = Array.from({ length: C.daysIn(y, m) }, (_, i) => {
      const d = C.make(y, m, i + 1), done = g.clog[d], on = S.courseOn(g, d), past = d < U.now, k = done ? 'ok' : past ? '' : used.has(d) ? 'on' : on && !full ? 'sp' : '';
      return btn(done ? 'cday' : 'cpick', i + 1, k + (d === U.now ? ' now' : ''), `data-d="${d}" ${done ? '' : `aria-pressed="${!past && on}"`} ${(past || full) && !done ? 'disabled' : ''} aria-label="${dayTitle(d)}${done ? '، درستِ ' + S.mins(done) : past ? '' : used.has(d) ? '، جلسة' : on ? '، احتياط' : '، بدون'}"`);
    }).join('');
    return `<section class="g box" style="padding-bottom:14px"><div class="row"><h2 class="h">تقدّمك</h2><span class="s">${S.studied(g) ? S.mins(S.studied(g)) + ' من ' + S.mins(g.cl) : 'المدة ' + S.mins(g.cl)}</span></div><div class="track" style="margin:10px 0 12px"><i style="width:${v}%;--c:${HEX[g.color]}"></i></div><p class="plan${p.short && p.days.length ? ' low' : ''}">${forecast(g)}</p>${idle(g) ? btn('cstart', 'ابدئي من اليوم', 'pill vio go1') : ''}${full ? '' : `<div class="row" style="padding-top:10px"><span class="s">كل جلسة ${S.mins(g.cs)}</span>${btn('cday', 'سجّلي دراسة', 'pill dark', `data-d="${U.now}"`)}</div>`}</section><section class="g box ccal"><div class="row"><h2 class="h">أيام الكورس</h2>${full ? '' : btn('cclr', 'امسحي الكل', 'link')}</div>${full ? '' : `<span class="s">تعبئة سريعة</span><div class="c7 fast" role="group" aria-label="تعبئة سريعة حسب أيام الأسبوع">${W.map((x) => btn('cweek', C.DAYS[x].slice(2), '', `data-n="${x}" aria-pressed="${g.wk.includes(x)}"`)).join('')}</div>`}<div class="row" style="padding-top:8px"><b style="font-weight:600">${mname(ym)}</b><div class="arrows">${btn('cmon', I('prev', 18, 2), 'r', `data-n="-1" aria-label="الشهر السابق"`)}${btn('cmon', I('next', 18, 2), 'r', `data-n="1" aria-label="الشهر التالي"`)}</div></div><div class="c7 wd" aria-hidden="true">${W.map((x) => `<span>${C.DAYS[x].slice(2)}</span>`).join('')}</div><div class="c7 cd">${lead ? `<span style="grid-column:span ${lead}"></span>` : ''}${cells}</div><div class="ckey s"><span><i class="ok"></i>درستِ</span><span><i class="on"></i>جلسة</span><span><i class="sp"></i>احتياط</span></div></section>`;
  };
  const keepMonth = (g, ym) => { U.cgoal = g.id; U.cym = ym; };
  const shown = (g) => (U.cym && U.cgoal === g.id ? U.cym : (S.course(g).days[0] || U.now).slice(0, 7));
  const edit = (fn) => { const g = get(); keepMonth(g, shown(g)); fn(g); S.touch(g); commit(); };
  A.cmon = (d) => { const g = get(); keepMonth(g, C.addMonths(shown(g) + '-01', +d.n).slice(0, 7)); render(); };
  A.cpick = (d) => edit((g) => { g.ex[d.d] = !S.courseOn(g, d.d); });
  // التعبئة السريعة تلغي الاستثناءات الجاية لنفس اليوم من الأسبوع
  A.cweek = (d) => edit((g) => { const n = +d.n; g.wk = g.wk.includes(n) ? g.wk.filter((x) => x !== n) : g.wk.concat(n).sort(); Object.keys(g.ex).forEach((k) => { if (k >= U.now && C.dow(k) === n) delete g.ex[k]; }); });
  A.cclr = () => { const g = get(), snap = S.snapshot(); keepMonth(g, shown(g)); g.wk = []; g.ex = {}; S.touch(g); commit('انمسحت الأيام الجاية. اختاري أيامك', snap); };

  /* الجلسة */
  const log = (g, d, m) => { if (m) g.clog[d] = m; else delete g.clog[d]; S.touch(g); };
  const told = (g) => (S.full(g) ? 'خلصتِ الكورس: ' + g.title : `${S.mins(S.studied(g))} من ${S.mins(g.cl)}`);
  X.session = (id, d) => {
    const g = S.get('goals', id), snap = S.snapshot(); if (!g) return;
    if (g.clog[d]) { log(g, d, 0); return commit('رجعت الجلسة', snap); }
    if (d > U.now) return say('هالجلسة لسا ما إجا يومها. إذا درستيها اليوم، سجّليها من صفحة الكورس');
    U.fx = { k: 'c|' + id, s: 'c|' + id + '|' + d }; log(g, d, S.course(g).min[d] || g.cs); commit(told(g), snap);
  };
  X.editSession = (id, d) => {
    const g = S.get('goals', id); if (!g) return; const had = g.clog[d], plan = S.course(g).min[d], future = d > U.now, can = !had && !future ? plan || Math.min(g.cs, S.course(g).left) || g.cs : had;
    open(`${top(had ? 'جلسة درستيها' : 'جلسة الكورس')}<p>${esc(g.title)}</p>${future ? `<p class="s">${dayTitle(d)}، ${S.mins(plan || g.cs)}</p>` : `${U.view === 'goal' ? field('اليوم', `<input name="d" type="date" required max="${U.now}" value="${d}">`) : ''}<div class="field">كم دقيقة درستِ؟${unit('n', can, 'دقيقة', 4)}</div><p class="err" role="alert"></p><button class="cta" value="ok">${had ? 'حفظ' : 'خلصتها'}</button>`}${had ? '<button type="button" class="link danger" data-x="off">إلغاء هالجلسة</button>' : plan ? '<button type="button" class="pill" data-x="skip">مش بهاليوم، انقليها لليوم الجاي</button>' : ''}${U.view === 'goal' ? '' : '<button type="button" class="link" data-x="page">افتحي صفحة الكورس</button>'}`);
    sheet.on = {
      ok: (f) => {
        if (future) return; const n = num(f.n.value), to = f.d ? f.d.value : d, err = (m) => { sheet.querySelector('.err').textContent = m; return false; };
        if (!Number.isInteger(n) || n < 1 || n > 1440) return err('اكتبي عدد الدقائق، من 1 لحد 1440'); if (!to || to > U.now) return err('اختاري اليوم أو يوم قبله');
        if (to !== d && g.clog[to]) return err('في جلسة مسجلة بهاليوم. افتحيها من التقويم وعدّليها');
        const snap = S.snapshot(); if (had && to !== d) log(g, d, 0); log(g, to, n); commit(told(g), snap);
      },
      off: () => change(() => log(g, d, 0), 'انلغت الجلسة'),
      skip: () => { const snap = S.snapshot(); g.ex[d] = false; S.touch(g); const p = S.course(g); commit(p.short ? 'ما ضل أيام كفاية. اختاري يوم من التقويم' : 'انتقلت الجلسة لليوم الجاي من أيامك', snap); },
      page: () => X.openGoal(id)
    };
  };
  A.gconv = (d) => X.editCourse(S.get('goals', d.id));
  A.cday = (d) => X.editSession(U.goal, d.d);
})();
