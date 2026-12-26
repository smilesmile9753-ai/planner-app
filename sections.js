/* الأهداف والتركيز */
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

  /* مؤقت التركيز: يُحسب من وقت الانتهاء، فلا يتأثر بقفل الشاشة أو إغلاق التطبيق */
  const FK = 'planner.focus.v1';
  let T = { len: 25, label: '', end: null, left: null };
  try { const x = JSON.parse(localStorage.getItem(FK)); if (x && x.len > 0 && x.len <= 180) T = { len: Math.floor(x.len), label: String(x.label || '').slice(0, 80), end: +x.end || null, left: +x.left > 0 ? Math.min(+x.left, x.len * 60) : null }; } catch (e) { /* بداية جديدة */ }
  const keep = () => { try { localStorage.setItem(FK, JSON.stringify(T)); } catch (e) { /* المؤقت يعمل بدون حفظ */ } };
  const left = () => (T.end ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left || T.len * 60);
  const clock = () => { const s = left(); return C.pad(Math.floor(s / 60)) + ':' + C.pad(s % 60); };
  const today = () => S.all('focus').filter((f) => f.date === U.now).reduce((a, f) => a + f.min, 0);
  const focusCard = () => `<section class="g pc"><div class="row"><span class="t bl">${I('clock')}</span><div class="grow"><b class="clock" data-clock role="timer" aria-label="الوقت الباقي">${clock()}</b><span class="s">${T.end ? 'مركّزة' + (T.label ? ' على ' + esc(T.label) : '') : T.left ? 'متوقفة مؤقتاً' : 'جلسة تركيز' + (T.label ? '، ' + esc(T.label) : '')}</span></div>${btn('focus', T.end ? 'وقفي' : T.left ? 'كمّلي' : 'ابدئي', 'pill dark')}</div><div class="row"><span class="s">${today() ? `ركّزتِ اليوم ${today()} دقيقة` : 'ما في جلسات اليوم لسا'}</span>${T.end || T.left ? btn('fstop', 'إنهاء الجلسة', 'link') : btn('fset', 'المدة والموضوع', 'link')}</div></section>`;
  V.focus = () => {
    const L = S.all('focus').filter((f) => f.date === U.now).reverse();
    return `<header class="head"><h1>التركيز</h1><div class="acts">${gear()}</div></header>${focusCard()}${L.length ? `<section class="g box"><h2 class="h">جلسات اليوم</h2>${L.map((f) => `<div class="li"><span class="grow">${esc(f.label || 'بدون موضوع')}</span><span class="s">${f.min} دقيقة</span></div>`).join('')}</section>` : ''}`;
  };
  X.focusTile = () => btn('go', `<span class="g"><span class="t bl">${I('clock', 24)}</span></span><span>تركيز</span>${T.end || T.left ? `<small data-clock>${clock()}</small>` : today() ? `<small>${today()} دقيقة</small>` : ''}`, 'habit', 'data-v="focus"');
  A.focus = () => { if (T.end) { T.left = left(); T.end = null; } else { T.end = Date.now() + left() * 1000; T.left = null; } keep(); render(); };
  const log = (min, date) => { if (min > 0) { S.put('focus', { date, min, label: T.label }); S.save(); } };
  // إنهاء مبكر يحفظ الدقائق التي مرّت فعلاً
  A.fstop = () => { const snap = S.snapshot(), old = Object.assign({}, T, { left: left(), end: null }), min = Math.floor((T.len * 60 - left()) / 60); log(min, U.now); T.end = T.left = null; keep(); render(); say(min ? `انحفظت ${min} دقيقة` : 'انتهت الجلسة', () => { S.restore(snap); T = old; keep(); }); };
  A.fset = () => {
    const L = [15, 25, 45, 60];
    open(`${top('جلسة التركيز')}${field('كم دقيقة؟', `<select name="len">${(L.includes(T.len) ? L : L.concat(T.len)).map((n) => `<option value="${n}" ${n === T.len ? 'selected' : ''}>${n} دقيقة</option>`).join('')}</select>`)}${field('على شو؟ (اختياري)', `<input name="label" maxlength="80" value="${esc(T.label)}">`)}<button class="cta" value="ok">حفظ</button>`);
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