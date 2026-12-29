/* الأهداف والتركيز */
(function () {
  const X = window.App, { C, S, U, V, A, F, I, btn, esc, gear, open, top, sheet, say, commit, render, go, when } = X;
  const HEX = { vi: '#6A41EE', pi: '#E23A76', am: '#C4660A', bl: '#2F80F0' };
  const field = (t, inner) => `<label class="field">${t}${inner}</label>`;
  const change = (fn, msg) => { const snap = S.snapshot(); fn(); commit(msg, snap); };

  const pct = (g) => (g.steps.length ? Math.round(g.steps.filter((s) => s.done).length / g.steps.length * 100) : g.fin ? 100 : 0);
  // هدف بدون خطوات يُعلَّم منجزاً مباشرة
  const full = (g) => (g.steps.length ? g.steps.every((s) => s.done) : !!g.fin);
  // خطوة الهدف كمهمة: الخطوة تُعرف بنصها، والنص الفارغ يعني الهدف كله
  const linked = (g, st) => S.tasks().filter((t) => t.gid === g.id && t.gs === st && !t.repeat);
  const open1 = (g, st) => linked(g, st).find((x) => !x.done[x.date]);
  const short = (iso) => (iso === U.now ? 'اليوم' : iso === C.add(U.now, 1) ? 'بكرا' : C.parts(iso).d + ' ' + C.MONTHS[C.parts(iso).m - 1]);
  const toDay = (g, st, i) => { const x = open1(g, st); return btn('gday', x ? (x.mind ? 'في بالي' : short(x.date)) : 'حددي يوم', 'pill' + (x ? ' dark' : ''), `data-id="${esc(g.id)}" data-i="${i}" aria-label="${x ? 'تغيير يوم' : 'تحديد يوم'} ${esc(st || g.title)}"`); };
  A.gday = (d) => {
    const g = S.get('goals', d.id), st = +d.i < 0 ? '' : g.steps[+d.i].t, x = open1(g, st);
    const put = (iso) => change(() => { if (x) S.toDay(x, iso); else S.addTask({ title: st || g.title, date: iso, gid: g.id, gs: st }); }, 'انضافت لمهام ' + when(iso));
    open(`${top('لأي يوم؟')}<p>${esc(st || g.title)}</p><div class="chips">${[[0, 'اليوم'], [1, 'بكرا'], [2, 'بعد بكرا']].map(([n, w]) => { const iso = C.add(U.now, n); return `<button type="button" class="pill" data-x="d:${iso}" aria-pressed="${!!x && !x.mind && x.date === iso}">${w}</button>`; }).join('')}</div>${field('أو يوم ثاني', `<input name="date" type="date" required min="${U.now}" value="${x && !x.mind && x.date >= U.now ? x.date : ''}">`)}<button class="cta" value="ok">حفظ</button>${x ? '<button type="button" class="link danger" data-x="off">شيليها من المهام</button>' : ''}`);
    sheet.on = { d: put, ok: (f) => { if (!f.date.value) return false; put(f.date.value); }, off: () => change(() => { x.del = true; S.touch(x); }, 'انشالت من المهام') };
  };
  /* خطة بالأيام: مدة كاملة تُقسم على جلسات، أو الخطوات الباقية خطوة لكل يوم */
  const mins = (n) => n + (n >= 3 && n <= 10 ? ' دقائق' : ' دقيقة'), num = (v) => { const n = String(v).trim() ? App.M.num(v) : 0; return n === null ? NaN : Math.floor(n); };
  A.gplan = (d) => {
    const g = S.get('goals', d.id), left = g.steps.filter((s) => !s.done), W = S.data.set.week, first = g.month && g.month + '-01' > U.now ? g.month + '-01' : U.now;
    const end = g.month ? g.month + '-' + C.pad(C.daysIn(+g.month.slice(0, 4), +g.month.slice(5))) : g.due;
    open(`${top('وزّعيه على الأيام')}${left.length ? field('شو بدك توزعي؟', `<select name="mode"><option value="rest">الخطوات الباقية (${left.length})، خطوة لكل يوم</option><option value="time">مدة كاملة، مثل كورس</option></select>`) : ''}<div class="col" data-time ${left.length ? 'hidden' : ''}>${field('اسم الجلسة', `<input name="name" maxlength="100" autocomplete="off" value="${esc(g.title.slice(0, 100))}">`)}<div class="three">${field('ساعات', '<input name="h" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="11">')}${field('دقائق', '<input name="m" type="text" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="15">')}${field('كل يوم، دقيقة', '<input name="per" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="30">')}</div></div><div class="field">أي أيام؟<div class="chips" data-g="days">${Array.from({ length: 7 }, (_, i) => (i + W) % 7).map((x) => `<button type="button" class="pill" data-v="${x}" aria-pressed="${x !== 5}">${C.DAYS[x].slice(2)}</button>`).join('')}</div></div>${field('من يوم', `<input name="from" type="date" required min="${U.now}" value="${first}">`)}<p class="plan" data-plan role="status"></p><button class="cta" value="ok">وزّعي</button>`);
    const f = sheet.firstElementChild.elements, timed = () => !f.mode || f.mode.value === 'time';
    const calc = () => {
      const on = [...sheet.querySelectorAll('[data-g=days] [aria-pressed=true]')].map((b) => +b.dataset.v), from = f.from.value, total = num(f.h.value) * 60 + num(f.m.value), per = num(f.per.value);
      if (!on.length) return { err: 'اختاري يوم واحد على الأقل' }; if (!from || from < U.now) return { err: 'اختاري يوم البداية، من اليوم وطالع' };
      if (timed() && !(total > 0 && per > 0)) return { err: 'اكتبي المدة الكاملة، وكم دقيقة كل يوم' }; if (timed() && !f.name.value.trim()) return { err: 'اكتبي اسم الجلسة' };
      const n = timed() ? Math.ceil(total / per) : left.length; if (n > 150) return { err: 'هيك بتطلع ' + n + ' جلسة. زيدي دقائق اليوم أو قسّمي الهدف' };
      const days = []; let room = 0; for (let x = from; days.length < n || (end && x <= end); x = C.add(x, 1)) if (on.includes(C.dow(x))) { if (days.length < n) days.push(x); if (end && x <= end) room++; }
      return { n, days, room, total, per, last: timed() ? total - per * (n - 1) : 0 };
    };
    const show = () => {
      const p = calc(), e = sheet.querySelector('[data-plan]'), cta = sheet.querySelector('.cta'); cta.disabled = !!p.err; if (p.err) { e.textContent = p.err; return; }
      const over = end && p.days[p.n - 1] > end, until = g.month ? 'آخر ' + mname(g.month) : 'موعد الهدف', w = timed() ? 'جلسة' : 'خطوة';
      e.innerHTML = `<b>${p.n} ${w}</b>، من ${when(p.days[0])} لحد ${when(p.days[p.n - 1])}.${timed() && p.last < p.per ? ` آخر جلسة ${mins(p.last)}.` : ''}${over ? `<br><span class="warn">بتخلص بعد ${until}.${p.room ? (timed() ? ` حتى تلحقي بدك ${mins(Math.ceil(p.total / p.room / 5) * 5)} كل يوم.` : ` في ${p.n - p.room} خطوات بعده. زيدي الأيام.`) : ' غيّري يوم البداية.'}</span>` : end && p.room > p.n ? `<br>بيضل ${p.room - p.n} من أيامك احتياط قبل ${until}.` : ''}`;
    };
    sheet.on = {
      input: show, picked: show, change: (el) => { if (el.name === 'mode') sheet.querySelector('[data-time]').hidden = !timed(); show(); },
      ok: () => {
        const p = calc(); if (p.err) return false;
        change(() => {
          let L = left.map((s) => s.t);
          if (timed()) { const nm = f.name.value.trim(), k = g.steps.reduce((a, s) => { const x = s.t.startsWith(nm + ' ') && /^\d+/.exec(s.t.slice(nm.length + 1)); return x ? Math.max(a, +x[0]) : a; }, 0); L = p.days.map((_, i) => `${nm} ${k + i + 1}، ${mins(i === p.n - 1 ? p.last : p.per)}`); L.forEach((x) => g.steps.push({ t: x, done: false })); }
          const used = new Set(); L.forEach((x, i) => { const o = linked(g, x).find((y) => !y.done[y.date] && !used.has(y.id)); if (o) { used.add(o.id); S.toDay(o, p.days[i]); } else used.add(S.addTask({ title: x, date: p.days[i], gid: g.id, gs: x }).id); });
          S.touch(g);
        }, `توزّعت ${p.n} ${timed() ? 'جلسة' : 'خطوة'} على أيامك`);
      }
    };
    show();
  };
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-g] button')) setTimeout(() => { if (sheet.on && sheet.on.picked) sheet.on.picked(); }, 0); });
  // إنجاز المهمة يعلّم خطوتها، وإنجاز الخطوة يعلّم مهمتها
  X.goalDone = (t, on) => { const g = t.gid && !t.repeat && S.get('goals', t.gid); if (!g) return ''; if (t.gs) { const s = g.steps.find((x) => x.t === t.gs && x.done !== on); if (!s) return ''; s.done = on; } else g.fin = on; S.touch(g); return on ? (full(g) ? 'خلصتِ هدف: ' + g.title : 'زادت نسبة هدف: ' + g.title) : ''; };
  const back = (g, st, on) => linked(g, st).forEach((t) => { if (!!t.done[t.date] === on) return; if (on && t.mind) S.toDay(t, U.now); if (on) t.done[t.date] = true; else delete t.done[t.date]; S.touch(t); });
  const card = (g) => {
    const v = pct(g), n = g.steps.filter((s) => s.done).length, on = U.goal === g.id, late = g.due && g.due < U.now && !full(g);
    return `<section class="g pc">${btn('goal', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(g.title)}</b><br><span class="s">${g.steps.length ? `${n} من ${g.steps.length} خطوات` : (g.fin ? 'خلص' : 'بدون خطوات')}${g.due ? `، ${late ? '<span style="color:#B3134F">فات موعده </span>' : 'لحد '}${when(g.due)}` : ''}</span></span><b style="font-weight:600">${v}%</b>`, 'li', `data-id="${esc(g.id)}" aria-expanded="${on}" style="min-height:48px"`)}<div class="track"><i style="width:${v}%;--c:${HEX[g.color]}"></i></div>${on ? `<div><div data-sort="step" data-id="${esc(g.id)}">${g.steps.map((s, i) => `<div class="task${s.done ? ' done' : ''}" data-k="${i}" style="--c:${HEX[g.color]}">${btn('gstep', `<span class="chk" style="margin-right:-9px"><span style="${s.done ? `background:${HEX[g.color]};border-color:${HEX[g.color]};color:#fff` : ''}">${I('tick', 15, 3)}</span></span><span class="grow"><span class="tx">${esc(s.t)}</span></span>`, 'open', `data-id="${esc(g.id)}" data-i="${i}" aria-pressed="${s.done}"`)}${s.done ? '' : toDay(g, s.t, i)}</div>`).join('')}</div><form class="row" data-f="gadd" data-id="${esc(g.id)}" style="padding-top:6px"><input name="t" id="gadd" maxlength="200" autocomplete="off" aria-label="خطوة جديدة" placeholder="خطوة جديدة" class="inp"><input name="n" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="كم مرة تتكرر" placeholder="× 1" class="inp times"><button class="pill">إضافة</button></form><div class="row">${btn('gedit', 'تعديل الهدف', 'link', `data-id="${esc(g.id)}"`)}${full(g) ? '' : btn('gplan', 'وزّعيه على الأيام', 'link', `data-id="${esc(g.id)}"`)}${g.steps.length ? '' : (g.fin ? '' : toDay(g, '', -1)) + btn('gdone', g.fin ? 'لسا ما خلص' : 'خلصته', 'pill dark', `data-id="${esc(g.id)}"`)}</div></div>` : ''}</section>`;
  };
  // الشهر نص بصيغة YYYY-MM
  const cur = () => U.now.slice(0, 7), mname = (ym) => C.MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), shift = (ym, n) => C.addMonths(ym + '-01', n).slice(0, 7);
  V.goals = () => {
    const all = S.all('goals'), mon = (U.goalTab || 'month') === 'month', ym = U.gm || cur(), long = all.filter((g) => !g.month), L = mon ? all.filter((g) => g.month === ym) : long;
    const now = L.filter((g) => !full(g)), done = L.filter(full), top4 = L.slice(0, 4), old = mon && ym === cur() ? all.filter((g) => g.month && g.month < ym && !full(g)) : [];
    if (U.goal === undefined && now[0]) U.goal = now[0].id;
    const rings = top4.map((g, i) => { const r = 58 - i * 14, c = 2 * Math.PI * r, v = pct(g); return `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-opacity=".18" stroke-width="10"/>${v ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 66 66)"/>` : ''}`; }).join('');
    const tab = (k, t) => btn('gtab', t, '', `data-k="${k}" ${mon === (k === 'month') ? 'aria-current="true"' : ''}`);
    return `<header class="head"><h1>الأهداف</h1><div class="acts">${btn('gedit', I('plus', 18, 2.2) + 'هدف جديد', 'g pill new', mon ? `data-m="${ym}"` : '')}${gear()}</div></header><div class="g tabs duo">${tab('month', 'أهداف الشهر')}${tab('long', 'أهداف طويلة' + (long.length ? ` (${long.length})` : ''))}</div>${btn('go', `<span class="t vi">${I('chat')}</span><span class="grow">ناقشي أهدافك<br><span class="s">احكي، وبيرتّبلك وبينصحك</span></span>${I('next', 16, 2)}`, 'g box li', 'data-v="chat" style="padding:10px 16px"')}${mon ? `<div class="row"><b style="font-size:20px;font-weight:600">${mname(ym)}</b><div class="arrows">${btn('gmon', I('prev', 18, 2), 'g r', 'data-n="-1" aria-label="الشهر السابق"')}${btn('gmon', I('next', 18, 2), 'g r', 'data-n="1" aria-label="الشهر التالي"')}</div></div>` : ''}${top4.length ? `<section class="g rings"><svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">${rings}</svg><div class="grow">${top4.map((g) => `<p><i class="dot" style="--c:${HEX[g.color]};width:10px;height:10px;border-radius:5px;flex:none"></i><span class="grow">${esc(g.title)}</span><b>${pct(g)}%</b></p>`).join('')}</div></section>` : `<section class="g box" style="padding-bottom:16px"><h2 class="h">${mon ? 'ما في أهداف لهالشهر' : 'ابدئي بهدف واحد'}</h2><p class="s">${mon ? 'اكتبي هدف أو اثنين بدك تخلصيهم بهالشهر، وقسّميهم لخطوات إذا بدك.' : 'الهدف الطويل ما إله شهر محدد. قسّميه لخطوات صغيرة، وكل خطوة بتزيد النسبة.'}</p></section>`}${old.length ? `<section class="g box"><h2 class="h">باقي من شهور قبل</h2>${old.map((g) => `<div class="li"><span class="grow">${esc(g.title)}<br><span class="s">${mname(g.month)}، ${pct(g)}%</span></span>${btn('gmove', 'لهالشهر', 'pill', `data-id="${esc(g.id)}" aria-label="انقلي ${esc(g.title)} لهذا الشهر"`)}</div>`).join('')}</section>` : ''}${now.map(card).join('')}${done.length ? `<h2 class="h" style="padding:0 4px">أهداف خلصت</h2>${done.map(card).join('')}` : ''}`;
  };
  // أهداف الشهر داخل عرض الشهر بالتقويم
  X.monthGoals = (ym, brief) => { const L = S.all('goals').filter((g) => g.month === ym); if (brief && !L.length) return ''; return `<section class="g box"><div class="row"><h2 class="h">أهداف الشهر</h2>${btn('gedit', 'إضافة', 'link', `data-m="${ym}"`)}</div>${L.map((g) => btn('gopen', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow">${esc(g.title)}<span class="track" style="display:block;margin-top:6px"><i style="width:${pct(g)}%;--c:${HEX[g.color]}"></i></span></span><span class="v">${pct(g)}%</span>`, 'li', `data-id="${esc(g.id)}"`)).join('') || '<p class="s" style="padding:0 0 10px">ما في أهداف لهالشهر</p>'}</section>`; };
  A.gopen = (d) => { const g = S.get('goals', d.id); U.goalTab = 'month'; U.gm = g.month; U.goal = g.id; go('goals'); };
  A.gtab = (d) => { U.goalTab = d.k; U.goal = undefined; render(); };
  A.gmon = (d) => { U.gm = shift(U.gm || cur(), +d.n); U.goal = undefined; render(); };
  A.gmove = (d) => change(() => { const g = S.get('goals', d.id); g.month = cur(); S.touch(g); }, 'انتقل لهالشهر');
  A.gdone = (d) => { const g = S.get('goals', d.id); change(() => { g.fin = !g.fin; S.touch(g); back(g, '', g.fin); }, g.fin ? 'رجع الهدف' : 'خلصتِ الهدف'); };
  A.goal = (d) => { U.goal = U.goal === d.id ? null : d.id; render(); };
  A.gstep = (d) => { const g = S.get('goals', d.id), s = g.steps[+d.i]; s.done = !s.done; if (s.done) U.fx = { k: d.i, s: '' }; S.touch(g); back(g, s.t, s.done); commit(full(g) ? 'خلصتِ الهدف كله' : ''); };
  // تكرار خطوة: «تصميم» 8 مرات = تصميم 1 إلى تصميم 8. الترقيم يكمل من آخر رقم، فتبقى كل خطوة مميزة وتُربط بيومها
  const many = (t, n, have) => {
    n = Math.min(31, Math.floor(App.M.num(n) || 1)); if (n < 2) return [t]; t = t.slice(0, 190);
    const last = have.reduce((m, x) => (x.startsWith(t + ' ') && /^\d+$/.test(x.slice(t.length + 1)) ? Math.max(m, +x.slice(t.length + 1)) : m), 0);
    return Array.from({ length: n }, (_, i) => `${t} ${last + i + 1}`);
  };
  F.gadd = (f, form) => { const t = f.t.value.trim(), g = S.get('goals', form.dataset.id); if (!t) return; const L = many(t, f.n.value, g.steps.map((s) => s.t)); change(() => { L.forEach((x) => g.steps.push({ t: x, done: false })); S.touch(g); }, L.length > 1 ? `انضافت ${L.length} خطوات` : 'انضافت الخطوة'); const i = document.getElementById('gadd'); if (i) i.focus(); };
  A.gedit = (d) => {
    const g = d.id ? S.get('goals', d.id) : null, sm = g ? g.month : d.m || null, ms = [...new Set([...Array.from({ length: 13 }, (_, i) => shift(cur(), i)), ...(sm ? [sm] : [])])].sort();
    open(`${top(g ? 'تعديل الهدف' : 'هدف جديد')}${field('الهدف', `<input name="title" required maxlength="120" placeholder="أجهّز معرض أعمالي" value="${g ? esc(g.title) : ''}">`)}${field('لأي شهر؟', `<select name="month"><option value="">هدف طويل، بدون شهر</option>${ms.map((x) => `<option value="${x}" ${x === sm ? 'selected' : ''}>${mname(x)}</option>`).join('')}</select>`)}<label class="field" data-due ${sm ? 'hidden' : ''}>لحد إيمتى؟ (اختياري)<input name="due" type="date" value="${g && g.due ? g.due : ''}"></label>${field('الخطوات، كل خطوة بسطر (اختياري)', `<textarea name="steps" class="area" rows="5">${g ? esc(g.steps.map((s) => s.t).join('\n')) : ''}</textarea>`)}<div class="two2">${field('خطوة بتتكرر؟', '<input name="rt" maxlength="190" autocomplete="off" placeholder="تصميم">')}${field('كم مرة؟', '<input name="rn" type="text" inputmode="numeric" maxlength="2" autocomplete="off" placeholder="8">')}</div><button type="button" class="pill" data-x="rep">أضيفيها للخطوات</button><button class="cta" value="ok">حفظ</button>${g ? '<button type="button" class="link danger" data-x="del">حذف الهدف</button>' : ''}`);
    const f0 = sheet.firstElementChild.elements, lines = () => f0.steps.value.split('\n').map((x) => x.trim()).filter(Boolean);
    const rep = () => { const t = f0.rt.value.trim(); if (!t) { f0.rt.focus(); return; } f0.steps.value = lines().concat(many(t, f0.rn.value, lines())).join('\n'); f0.rt.value = f0.rn.value = ''; f0.steps.scrollTop = f0.steps.scrollHeight; };
    sheet.on = {
      stay: { rep },
      change: (el) => { if (el.name === 'month') sheet.querySelector('[data-due]').hidden = !!el.value; },
      ok: (f) => {
        const title = f.title.value.trim(), month = f.month.value || null, due = month ? null : f.due.value || null; if (!title) return false;
        if (f.rt.value.trim()) rep(); // نسيت الزر قبل الحفظ
        const old = g ? g.steps.slice() : [], steps = f.steps.value.split('\n').map((x) => x.trim()).filter(Boolean).map((t) => { const i = old.findIndex((s) => s.t === t); return { t: t.slice(0, 200), done: i >= 0 ? old.splice(i, 1)[0].done : false }; });
        if (U.view === 'goals') { U.goalTab = month ? 'month' : 'long'; if (month) U.gm = month; }
        change(() => { if (g) { Object.assign(g, { title, due, month, steps }); S.touch(g); } else U.goal = S.put('goals', { title, due, month, fin: false, steps }).id; }, g ? 'انحفظ التعديل' : 'انضاف الهدف');
      },
      del: () => change(() => { g.del = true; S.touch(g); }, 'انحذف الهدف')
    };
  };

  /* ترتيب المهام والخطوات: ضغط مطوّل ثم سحب */
  let P = null, wait = null, eat = false;
  const place = () => {
    const { row, list } = P, at = (e) => e.offsetTop + e.offsetHeight / 2;
    for (let n = 0; n < 60; n++) {
      const dy = P.y + scrollY - P.y0, mid = at(row) + dy, a = row.previousElementSibling, b = row.nextElementSibling, was = row.offsetTop;
      row.style.transform = `translateY(${dy}px) scale(1.02)`;
      // نحرّك الجار لا الصف نفسه، حتى لا ينقطع اللمس
      if (a && mid < at(a)) list.insertBefore(a, b); else if (b && mid > at(b)) list.insertBefore(b, row); else return;
      P.y0 += row.offsetTop - was;
    }
  };
  const roll = () => { if (!P) return; const v = P.y < 90 ? -9 : P.y > innerHeight - 130 ? 9 : 0; if (v) { scrollBy(0, v); place(); } requestAnimationFrame(roll); };
  const press = (e, x, y) => {
    if (wait) { clearTimeout(wait.t); wait = null; } const row = e.target.closest && e.target.closest('[data-sort] > .task'); if (!row || P || row.parentNode.children.length < 2) return;
    wait = { x, y }; wait.t = setTimeout(() => { wait = null; P = { row, list: row.parentNode, y, y0: y + scrollY, was: [...row.parentNode.children].map((r) => r.dataset.k).join() }; X.drag = true; row.classList.add('lift'); if (navigator.vibrate) navigator.vibrate(15); requestAnimationFrame(roll); }, 420);
  };
  const shiftTo = (x, y) => { if (P) { P.y = y; place(); return true; } if (wait && Math.hypot(x - wait.x, y - wait.y) > 9) { clearTimeout(wait.t); wait = null; } return false; };
  const letGo = (keep) => {
    if (wait) { clearTimeout(wait.t); wait = null; } if (!P) return false;
    const { list, was } = P, ks = [...list.children].map((r) => r.dataset.k); P = null; X.drag = false;
    if (keep && ks.join() !== was) {
      if (list.dataset.sort === 'day') change(() => ks.forEach((k, i) => { const t = S.task(k); if (t) { t.ord = Object.assign({}, t.ord, { [list.dataset.d]: i }); S.touch(t); } }), 'تغيّر الترتيب');
      else { const g = S.get('goals', list.dataset.id); if (g && g.steps.length === ks.length) change(() => { g.steps = ks.map((k) => g.steps[+k]); S.touch(g); }, 'تغيّر الترتيب'); else render(); }
    } else render();
    return true;
  };
  const page = document.getElementById('app');
  page.addEventListener('touchstart', (e) => { if (e.touches.length > 1) letGo(false); else press(e, e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  document.addEventListener('touchmove', (e) => { if (shiftTo(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', (e) => { if (letGo(true) && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchcancel', () => letGo(false));
  page.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) press(e, e.clientX, e.clientY); });
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') shiftTo(e.clientX, e.clientY); });
  document.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse' && letGo(true)) { eat = true; setTimeout(() => { eat = false; }, 0); } });
  document.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (P || wait) e.preventDefault(); });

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