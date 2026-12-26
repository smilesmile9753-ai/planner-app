/* الأهداف */
(function () {
  const X = window.App, { C, S, U, V, A, F, I, btn, esc, gear, open, top, sheet, say, commit, render, go, when } = X;
  const HEX = { vi: '#6A41EE', pi: '#E23A76', am: '#C4660A', bl: '#2F80F0' };
  const field = (t, inner) => `<label class="field">${t}${inner}</label>`;
  const change = (fn, msg) => { const snap = S.snapshot(); fn(); commit(msg, snap); };

  const pct = (g) => (g.steps.length ? Math.round(g.steps.filter((s) => s.done).length / g.steps.length * 100) : 0);
  const full = (g) => g.steps.length > 0 && g.steps.every((s) => s.done);
  const card = (g) => {
    const v = pct(g), n = g.steps.filter((s) => s.done).length, on = U.goal === g.id, late = g.due && g.due < U.now && !full(g);
    return `<section class="g pc">${btn('goal', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(g.title)}</b><br><span class="s">${g.steps.length ? `${n} من ${g.steps.length} خطوات` : 'بدون خطوات لسا'}${g.due ? `، ${late ? '<span style="color:#B3134F">فات موعده </span>' : 'لحد '}${when(g.due)}` : ''}</span></span><b style="font-weight:600">${v}%</b>`, 'li', `data-id="${esc(g.id)}" aria-expanded="${on}" style="min-height:48px"`)}<div class="track"><i style="width:${v}%;--c:${HEX[g.color]}"></i></div>${on ? `<div>${g.steps.map((s, i) => `<div class="task${s.done ? ' done' : ''}" style="--c:${HEX[g.color]}">${btn('gstep', `<span class="chk" style="margin-right:-9px"><span style="${s.done ? `background:${HEX[g.color]};border-color:${HEX[g.color]};color:#fff` : ''}">${I('tick', 15, 3)}</span></span><span class="grow">${esc(s.t)}</span>`, 'open', `data-id="${esc(g.id)}" data-i="${i}" aria-pressed="${s.done}"`)}</div>`).join('')}<form class="row" data-f="gadd" data-id="${esc(g.id)}" style="padding-top:6px"><input name="t" id="gadd" maxlength="200" autocomplete="off" aria-label="خطوة جديدة" placeholder="خطوة جديدة" class="inp"><button class="pill">إضافة</button></form><div class="row">${btn('gedit', 'تعديل الهدف', 'link', `data-id="${esc(g.id)}"`)}</div></div>` : ''}</section>`;
  };
  V.goals = () => {
    const L = S.all('goals'), now = L.filter((g) => !full(g)), done = L.filter(full), top4 = now.slice(0, 4);
    if (U.goal === undefined && now[0]) U.goal = now[0].id;
    const rings = top4.map((g, i) => { const r = 58 - i * 14, c = 2 * Math.PI * r, v = pct(g); return `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-opacity=".18" stroke-width="10"/>${v ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 66 66)"/>` : ''}`; }).join('');
    return `<header class="head"><h1>الأهداف</h1><div class="acts">${btn('gedit', I('plus', 18, 2.2) + 'هدف جديد', 'g pill new')}${gear()}</div></header>${top4.length ? `<section class="g rings"><svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">${rings}</svg><div class="grow">${top4.map((g) => `<p><i class="dot" style="--c:${HEX[g.color]};width:10px;height:10px;border-radius:5px;flex:none"></i><span class="grow">${esc(g.title)}</span><b>${pct(g)}%</b></p>`).join('')}</div></section>` : L.length ? '' : '<section class="g box" style="padding-bottom:16px"><h2 class="h">ابدئي بهدف واحد</h2><p class="s">اكتبي الهدف وقسّميه لخطوات صغيرة. كل خطوة بتخلصيها بتزيد النسبة.</p></section>'}${now.map(card).join('')}${done.length ? `<h2 class="h" style="padding:0 4px">أهداف خلصت</h2>${done.map(card).join('')}` : ''}`;
  };
  A.goal = (d) => { U.goal = U.goal === d.id ? null : d.id; render(); };
  A.gstep = (d) => { const g = S.get('goals', d.id), s = g.steps[+d.i]; s.done = !s.done; S.touch(g); commit(full(g) ? 'خلصتِ الهدف كله' : ''); };
  F.gadd = (f, form) => { const t = f.t.value.trim(), g = S.get('goals', form.dataset.id); if (!t) return; change(() => { g.steps.push({ t, done: false }); S.touch(g); }, 'انضافت الخطوة'); const i = document.getElementById('gadd'); if (i) i.focus(); };
  A.gedit = (d) => {
    const g = d.id ? S.get('goals', d.id) : null;
    open(`${top(g ? 'تعديل الهدف' : 'هدف جديد')}${field('الهدف', `<input name="title" required maxlength="120" placeholder="أجهّز معرض أعمالي" value="${g ? esc(g.title) : ''}">`)}${field('لحد إيمتى؟ (اختياري)', `<input name="due" type="date" value="${g && g.due ? g.due : ''}">`)}${field('الخطوات، كل خطوة بسطر', `<textarea name="steps" class="area" rows="5">${g ? esc(g.steps.map((s) => s.t).join('\n')) : ''}</textarea>`)}<button class="cta" value="ok">حفظ</button>${g ? '<button type="button" class="link danger" data-x="del">حذف الهدف</button>' : ''}`);
    sheet.on = {
      ok: (f) => {
        const title = f.title.value.trim(); if (!title) return false;
        const old = g ? g.steps.slice() : [], steps = f.steps.value.split('\n').map((x) => x.trim()).filter(Boolean).map((t) => { const i = old.findIndex((s) => s.t === t); return { t: t.slice(0, 200), done: i >= 0 ? old.splice(i, 1)[0].done : false }; });
        change(() => { if (g) { Object.assign(g, { title, due: f.due.value || null, steps }); S.touch(g); } else U.goal = S.put('goals', { title, due: f.due.value || null, steps }).id; }, g ? 'انحفظ التعديل' : 'انضاف الهدف');
      },
      del: () => change(() => { g.del = true; S.touch(g); }, 'انحذف الهدف')
    };
  };

  /* المذاكرة */
  const KIND = { subject: ['مادة', 'درس'], course: ['كورس', 'درس'], book: ['كتاب', 'صفحة'] };
  const GAP = { 1: 'بعد يوم', 3: 'بعد 3 أيام', 7: 'بعد أسبوع' };
  const daysTxt = (n) => (n === 0 ? 'اليوم' : n === 1 ? 'بكرا' : n === 2 ? 'يومين باقي' : n <= 10 ? 'أيام باقية' : 'يوم باقي');
  const noRev = () => ({ 1: false, 3: false, 7: false });
  const bump = (sid, n) => { const s = sid && S.get('study', sid); if (s) { s.n = Math.max(0, s.n + n); S.touch(s); } };
  // يربط الدرس بالمادة إذا ذُكر اسمها في الجملة
  X.addLesson = (x) => {
    const plain = (v) => v.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/(^|\s)(ب|في |ل)?ال/g, '$1');
    const m = x.sid === undefined ? S.all('study').find((s) => s.kind !== 'book' && plain(x.title).includes(plain(s.title))) : null, sid = x.sid === undefined ? (m ? m.id : null) : x.sid;
    bump(sid, 1); return S.put('lessons', { title: x.title, sid, date: x.date, rev: noRev() });
  };
  X.reviews = (compact) => {
    const L = S.reviews(U.now); if (compact && !L.length) return '';
    return `<section class="g box"><div class="row"><h2 class="h">مراجعات اليوم</h2><span class="s">${L.length ? 'باقي ' + L.length : ''}</span></div>${L.map(({ l, n, d }) => `<div class="task">${btn('review', `<span class="chk" style="margin-right:-9px"><span>${I('tick', 15, 3)}</span></span><span class="grow">${esc(l.title)}</span><span class="s">${GAP[n]}${d < U.now ? '، متأخرة' : ''}</span>`, 'open', `data-id="${esc(l.id)}" data-n="${n}" aria-label="راجعت ${esc(l.title)}"`)}</div>`).join('') || `<p class="s" style="padding:4px 0 10px">${S.all('lessons').length ? 'ما في مراجعات اليوم' : 'لما تسجّلي درس، بتنضاف مراجعاته لحالها: بعد يوم و3 أيام وأسبوع'}</p>`}</section>`;
  };
  A.review = (d) => { const l = S.get('lessons', d.id); change(() => { l.rev[d.n] = true; S.touch(l); }, 'انحفظت المراجعة'); };

  const studyRow = (s) => {
    const v = s.total ? Math.min(100, Math.round(s.n / s.total * 100)) : 0, w = KIND[s.kind][1];
    return `<div class="li"><span class="t ${s.color}">${I('book')}</span>${btn('sedit', `<span class="row"><span>${esc(s.title)}</span><span class="s">${s.total ? `${s.n} من ${s.total} ${w}` : `${s.n} ${w}`}</span></span>${s.total ? `<span class="track" style="display:block;margin-top:6px"><i style="width:${v}%;--c:${HEX[s.color]}"></i></span>` : ''}`, 'grow', `data-id="${esc(s.id)}" style="text-align:right;min-height:48px"`)}${s.kind === 'course' ? btn('splus', I('plus', 18, 2.2), 'r pill', `data-id="${esc(s.id)}" aria-label="خلصت درس من ${esc(s.title)}" style="padding:0"`) : ''}</div>`;
  };
  V.study = () => {
    const ex = S.exam(U.now), e = ex[0], L = S.all('study'), sub = L.filter((s) => s.kind === 'subject'), oth = L.filter((s) => s.kind !== 'subject'), n = e && C.diff(U.now, e.date), les = S.all('lessons').length;
    return `<header class="head"><h1>المذاكرة</h1><div class="acts">${btn('lesson', I('tick', 18, 2.2) + 'خلصت درس', 'g pill new')}${gear()}</div></header>
${e ? btn('edit', `<span class="grow"><span style="font-size:13px">أقرب امتحان</span><b>${esc(e.title.replace(/^(ال)?(امتحان|اختبار)\s+(?=\S)/, ''))}</b><span style="font-size:14px">${when(e.date)}${S.when(e) ? '، ' + S.when(e) : ''}</span></span><span class="n">${n > 1 ? `<b>${n}</b>` : ''}${daysTxt(n)}</span>`, 'exam', `data-id="${esc(e.id)}" data-d="${e.date}"`) : ''}${ex.length > 1 ? `<section class="g box"><h2 class="h">امتحانات بعده</h2>${ex.slice(1, 5).map((t) => btn('edit', `<span class="grow">${esc(t.title)}</span><span class="s">${when(t.date)}</span>`, 'li', `data-id="${esc(t.id)}" data-d="${t.date}"`)).join('')}</section>` : ''}${btn('exam', e ? 'امتحان ثاني' : 'أضيفي امتحان', 'back')}
${focusCard()}${X.reviews()}
<section class="g box"><div class="row"><h2 class="h">المواد</h2>${btn('sedit', 'إضافة', 'link', 'data-k="subject"')}</div>${sub.map(studyRow).join('') || '<p class="s" style="padding:0 0 10px">أضيفي موادك وعدد دروسها. كل درس بتسجّليه بيزيد التقدم.</p>'}</section>
<section class="g box"><div class="row"><h2 class="h">كورسات وكتب</h2>${btn('sedit', 'إضافة', 'link', 'data-k="course"')}</div>${oth.map(studyRow).join('') || '<p class="s" style="padding:0 0 10px">ما في كورسات أو كتب لسا</p>'}</section>${les ? btn('lessons', `الدروس المسجلة (${les})`, 'back') : ''}`;
  };
  A.exam = () => {
    open(`${top('امتحان جديد')}${field('المادة', '<input name="t" required maxlength="100" placeholder="الفيزيا">')}${field('التاريخ', `<input name="date" type="date" required min="${U.now}">`)}${field('الساعة (اختياري)', '<input name="time" type="time">')}<p class="s">بينضاف للتقويم كموعد مهم كمان.</p><button class="cta" value="ok">حفظ</button>`);
    sheet.on = { ok: (f) => { const t = f.t.value.trim(); if (!t || !f.date.value) return false; change(() => S.addTask({ title: /امتحان|اختبار/.test(t) ? t : 'امتحان ' + t, date: f.date.value, time: f.time.value ? f.time.value.slice(0, 5) : null, important: true }), 'انضاف الامتحان'); } };
  };
  const subjSel = (cur) => `<select name="sid"><option value="">بدون مادة</option>${S.all('study').filter((s) => s.kind !== 'book').map((s) => `<option value="${esc(s.id)}" ${s.id === cur ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select>`;
  A.lesson = (d) => {
    const l = d && d.id ? S.get('lessons', d.id) : null;
    open(`${top(l ? 'تعديل الدرس' : 'خلصت درس')}${field('الدرس', `<input name="t" required maxlength="200" placeholder="درس التكامل" value="${l ? esc(l.title) : ''}">`)}${field('المادة أو الكورس', subjSel(l && l.sid))}${field('إيمتى خلصتيه؟', `<input name="date" type="date" required max="${U.now}" value="${l ? l.date : U.now}">`)}<p class="s">المراجعات: بعد يوم و3 أيام وأسبوع.</p><button class="cta" value="ok">حفظ</button>${l ? '<button type="button" class="link danger" data-x="del">حذف الدرس ومراجعاته</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const t = f.t.value.trim(), sid = f.sid.value || null; if (!t || !f.date.value || f.date.value > U.now) return false; change(() => { if (l) { if (l.sid !== sid) { bump(l.sid, -1); bump(sid, 1); } Object.assign(l, { title: t, sid, date: f.date.value }); S.touch(l); } else X.addLesson({ title: t, sid, date: f.date.value }); }, l ? 'انحفظ التعديل' : 'انضاف الدرس ومراجعاته'); },
      del: () => change(() => { bump(l.sid, -1); l.del = true; S.touch(l); }, 'انحذف الدرس')
    };
  };
  A.lessons = () => {
    open(`${top('الدروس المسجلة')}<div>${S.all('lessons').sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 80).map((l) => { const s = l.sid && S.get('study', l.sid), k = [1, 3, 7].filter((n) => l.rev[n]).length; return `<button type="button" class="li" data-x="l:${esc(l.id)}"><span class="grow">${esc(l.title)}<br><span class="s">${s ? esc(s.title) + '، ' : ''}${when(l.date)}</span></span><span class="s">${k} من 3 مراجعات</span></button>`; }).join('')}</div>`);
    sheet.on = { l: (id) => A.lesson({ id }) };
  };
  A.splus = (d) => { const s = S.get('study', d.id); change(() => { s.n++; S.touch(s); }, 'زاد درس'); };
  A.sedit = (d) => {
    const s = d.id ? S.get('study', d.id) : null, k = s ? s.kind : d.k;
    open(`${top(s ? 'تعديل' : k === 'subject' ? 'مادة جديدة' : 'كورس أو كتاب')}${field('الاسم', `<input name="t" required maxlength="80" value="${s ? esc(s.title) : ''}">`)}${k === 'subject' ? '' : field('النوع', `<select name="kind"><option value="course">كورس، بالدروس</option><option value="book" ${k === 'book' ? 'selected' : ''}>كتاب، بالصفحات</option></select>`)}<div class="two">${field('خلصت', `<input name="n" type="number" inputmode="numeric" min="0" max="99999" value="${s ? s.n : 0}">`)}${field('من أصل', `<input name="total" type="number" inputmode="numeric" min="0" max="99999" value="${s && s.total ? s.total : ''}">`)}</div><button class="cta" value="ok">حفظ</button>${s ? '<button type="button" class="link danger" data-x="del">حذف</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const t = f.t.value.trim(); if (!t) return false; const o = { title: t, kind: f.kind ? f.kind.value : 'subject', n: Math.floor(+f.n.value) || 0, total: Math.floor(+f.total.value) || 0 }; change(() => { if (s) { Object.assign(s, o); S.touch(s); } else S.put('study', o); }, s ? 'انحفظ التعديل' : 'انضافت'); },
      del: () => change(() => { s.del = true; S.touch(s); }, 'انحذفت، ودروسها بتضل بالمراجعات')
    };
  };

  /* مؤقت التركيز: يُحسب من وقت الانتهاء، فلا يتأثر بقفل الشاشة أو إغلاق التطبيق */
  const FK = 'planner.focus.v1';
  let T = { len: 25, label: '', end: null, left: null };
  try { const x = JSON.parse(localStorage.getItem(FK)); if (x && x.len > 0 && x.len <= 180) T = { len: Math.floor(x.len), label: String(x.label || '').slice(0, 80), end: +x.end || null, left: +x.left > 0 ? Math.min(+x.left, x.len * 60) : null }; } catch (e) { /* بداية جديدة */ }
  const keep = () => { try { localStorage.setItem(FK, JSON.stringify(T)); } catch (e) { /* المؤقت يعمل بدون حفظ */ } };
  const left = () => (T.end ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left || T.len * 60);
  const clock = () => { const s = left(); return C.pad(Math.floor(s / 60)) + ':' + C.pad(s % 60); };
  const today = () => S.all('focus').filter((f) => f.date === U.now).reduce((a, f) => a + f.min, 0);
  const focusCard = () => `<section class="g pc"><div class="row"><span class="t bl">${I('clock')}</span><div class="grow"><b class="clock" data-clock role="timer" aria-label="الوقت الباقي">${clock()}</b><span class="s">${T.end ? 'مركّزة' + (T.label ? ' على ' + esc(T.label) : '') : T.left ? 'متوقفة مؤقتاً' : 'جلسة تركيز' + (T.label ? '، ' + esc(T.label) : '')}</span></div>${btn('focus', T.end ? 'وقفي' : T.left ? 'كمّلي' : 'ابدئي', 'pill dark')}</div><div class="row"><span class="s">${today() ? `ركّزتِ اليوم ${today()} دقيقة` : 'ما في جلسات اليوم لسا'}</span>${T.end || T.left ? btn('fstop', 'إنهاء الجلسة', 'link') : btn('fset', 'المدة والموضوع', 'link')}</div></section>`;
  X.focusTile = () => btn('go', `<span class="g"><span class="t bl">${I('clock', 24)}</span></span><span>تركيز</span>${T.end || T.left ? `<small data-clock>${clock()}</small>` : today() ? `<small>${today()} دقيقة</small>` : ''}`, 'habit', 'data-v="study"');
  A.focus = () => { if (T.end) { T.left = left(); T.end = null; } else { T.end = Date.now() + left() * 1000; T.left = null; } keep(); render(); };
  const log = (min, date) => { if (min > 0) { S.put('focus', { date, min, label: T.label }); S.save(); } };
  // إنهاء مبكر يحفظ الدقائق التي مرّت فعلاً
  A.fstop = () => { const snap = S.snapshot(), old = Object.assign({}, T, { left: left(), end: null }), min = Math.floor((T.len * 60 - left()) / 60); log(min, U.now); T.end = T.left = null; keep(); render(); say(min ? `انحفظت ${min} دقيقة` : 'انتهت الجلسة', () => { S.restore(snap); T = old; keep(); }); };
  A.fset = () => {
    const L = [15, 25, 45, 60];
    open(`${top('جلسة التركيز')}${field('كم دقيقة؟', `<select name="len">${(L.includes(T.len) ? L : L.concat(T.len)).map((n) => `<option value="${n}" ${n === T.len ? 'selected' : ''}>${n} دقيقة</option>`).join('')}</select>`)}${field('على شو؟ (اختياري)', `<input name="label" maxlength="80" list="fl" value="${esc(T.label)}"><datalist id="fl">${S.all('study').map((s) => `<option value="${esc(s.title)}">`).join('')}</datalist>`)}<button class="cta" value="ok">حفظ</button>`);
    sheet.on = { ok: (f) => { T.len = +f.len.value; T.label = f.label.value.trim(); keep(); render(); } };
  };
  function tick() {
    if (!T.end) return;
    if (T.end > Date.now()) { document.querySelectorAll('[data-clock]').forEach((e) => { e.textContent = clock(); }); return; }
    const d = new Date(T.end), min = T.len; log(min, d.getFullYear() + '-' + C.pad(d.getMonth() + 1) + '-' + C.pad(d.getDate())); T.end = T.left = null; keep();
    if (sheet.open) { say('خلصت جلسة التركيز، خدي استراحة'); return; }
    render();
    open(`<div style="text-align:center;padding:18px 0" class="col"><span class="t vi" style="margin:auto;width:72px;height:72px;border-radius:24px">${I('tick', 38, 2.6)}</span><h2 style="font-size:26px">خلصت الجلسة</h2><p>ركّزتِ ${min} دقيقة${T.label ? ' على ' + esc(T.label) : ''}. خدي استراحة.</p></div><button type="button" class="cta" data-x="close">تمام</button>`);
  }
  setInterval(tick, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }); setTimeout(tick, 0);
})();