/* الأهداف */
(function () {
  const X = window.App, { C, S, U, V, A, F, I, btn, esc, gear, open, top, sheet, say, commit, render, go, when } = X;
  const HEX = { vi: '#6A41EE', pi: '#E23A76', am: '#C4660A', bl: '#2F80F0' };
  const field = (t, inner) => `<label class="field">${t}${inner}</label>`;
  const change = (fn, msg) => { const snap = S.snapshot(); fn(); commit(msg, snap); };

  // الخطوة المكررة تُحسب بعدد مراتها. لا نعرض 100% وما زال في شي باقي
  const units = (g) => ({ n: g.steps.reduce((a, s) => a + S.many(s), 0), c: g.steps.reduce((a, s) => a + S.did(s), 0) });
  const pct = (g) => { if (S.isCourse(g)) return S.full(g) ? 100 : Math.min(99, Math.round(S.studied(g) / g.cl * 100)); if (!g.steps.length) return g.fin ? 100 : 0; const { n, c } = units(g); return c >= n ? 100 : Math.min(99, Math.round(c / n * 100)); };
  const ofAll = (g) => { if (S.isCourse(g)) return S.studied(g) ? `${S.mins(S.studied(g))} من ${S.mins(g.cl)}` : S.mins(g.cl); const { n, c } = units(g); return `${c} من ${n === 1 ? 'خطوة واحدة' : n === 2 ? 'خطوتين' : n <= 10 ? n + ' خطوات' : n + ' خطوة'}`; };
  // هدف بدون خطوات يُعلَّم منجزاً مباشرة
  const full = S.full;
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
    const g = S.get('goals', d.id), left = g.steps.filter((s) => !S.childOf(g, s.t)).flatMap((s) => Array(S.many(s) - S.did(s)).fill(s)), W = S.data.set.week, R = X.span(g), from0 = R ? R.a : '', first = from0 > U.now ? from0 : U.now;
    const end = R && R.b;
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
      const over = end && p.days[p.n - 1] > end, until = g.due ? 'موعد الهدف' : g.month ? 'آخر ' + mname(g.month) : g.year ? 'آخر سنة ' + g.year : 'موعد الهدف', w = timed() ? 'جلسة' : 'خطوة';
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
  X.goalDone = (t, on) => { const g = t.gid && !t.repeat && S.get('goals', t.gid); if (!g) return ''; if (t.gs) { const s = g.steps.find((x) => x.t === t.gs && (on ? !x.done : S.did(x) > 0)); if (!s) return ''; S.setDid(s, S.did(s) + (on ? 1 : -1)); } else g.fin = on; S.touch(g); return on ? (full(g) ? 'خلصتِ هدف: ' + g.title : 'زادت نسبة هدف: ' + g.title) : ''; };
  const back = (g, st, on) => linked(g, st).forEach((t) => { if (!!t.done[t.date] === on) return; if (on && t.mind) S.toDay(t, U.now); if (on) t.done[t.date] = true; else delete t.done[t.date]; S.touch(t); });
  const card = (g) => {
    const v = pct(g), late = g.due && g.due < U.now && !full(g);
    return `<section class="g pc">${btn('goal', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(g.title)}</b><br><span class="s">${g.steps.length || S.isCourse(g) ? ofAll(g) : (g.fin ? 'خلص' : 'بدون خطوات')}${g.due ? `، ${late ? '<span style="color:#B3134F">فات موعده </span>' : 'لحد '}${when(g.due)}` : ''}</span></span><b style="font-weight:600">${v}%</b>${I('next', 16, 2)}`, 'li', `data-id="${esc(g.id)}" style="min-height:48px"`)}<div class="track"><i style="width:${v}%;--c:${HEX[g.color]}"></i></div></section>`;
  };
  // الشهر نص بصيغة YYYY-MM
  const cur = () => U.now.slice(0, 7), mname = (ym) => C.MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4), shift = (ym, n) => C.addMonths(ym + '-01', n).slice(0, 7);
  const cury = () => U.now.slice(0, 4);
  // هدف مدته ممتدة يبقى ظاهراً في الشهر أو السنة التي يكمل فيها
  // الكورس يظهر في كل شهر من أيامه
  const inM = (g, ym) => S.isCourse(g) ? X.courseIn(g, ym) : !!g.month && (g.month === ym || (g.month < ym && !!g.due && g.due.slice(0, 7) >= ym)), inY = (g, y) => !!g.year && (g.year === y || (g.year < y && !!g.due && g.due.slice(0, 4) >= y));
  V.goals = () => {
    const all = S.all('goals'), tb = U.goalTab || 'month', mon = tb === 'month', yr = tb === 'year', ym = U.gm || cur(), gy = U.gy || cury(), long = all.filter((g) => !g.month && !g.year && !S.isCourse(g)), L = mon ? all.filter((g) => inM(g, ym)) : yr ? all.filter((g) => inY(g, gy)) : long;
    const now = L.filter((g) => !full(g)), done = L.filter(full), top4 = L.slice(0, 4), old = mon && ym === cur() ? all.filter((g) => g.month && g.month < ym && !inM(g, ym) && !full(g)) : yr && gy === cury() ? all.filter((g) => g.year && g.year < gy && !inY(g, gy) && !full(g)) : [];
    const rings = top4.map((g, i) => { const r = 58 - i * 14, c = 2 * Math.PI * r, v = pct(g); return `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-opacity=".18" stroke-width="10"/>${v ? `<circle cx="66" cy="66" r="${r}" fill="none" stroke="${HEX[g.color]}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 66 66)"/>` : ''}`; }).join('');
    const tab = (k, t) => btn('gtab', t, '', `data-k="${k}" ${tb === k ? 'aria-current="true"' : ''}`);
    return `<header class="head"><h1>الأهداف</h1><div class="acts">${btn('gedit', I('plus', 18, 2.2) + 'هدف جديد', 'g pill new', mon ? `data-m="${ym}"` : yr ? `data-y="${gy}"` : '')}${gear()}</div></header><div class="g tabs duo tri" role="group" aria-label="نوع الأهداف">${tab('month', 'الشهر')}${tab('year', 'السنة')}${tab('long', 'طويلة' + (long.length ? ` (${long.length})` : ''))}</div>${btn('go', `<span class="t vi">${I('chat')}</span><span class="grow">ناقشي أهدافك<br><span class="s">احكي، وبيرتّبلك وبينصحك</span></span>${I('next', 16, 2)}`, 'g box li', 'data-v="chat" style="padding:10px 16px"')}${mon || yr ? `<div class="row"><b style="font-size:20px;font-weight:600">${mon ? mname(ym) : 'سنة ' + gy}</b><div class="arrows">${btn('gmon', I('prev', 18, 2), 'g r', 'data-n="-1" aria-label="السابق"')}${btn('gmon', I('next', 18, 2), 'g r', 'data-n="1" aria-label="التالي"')}</div></div>` : ''}${top4.length ? `<section class="g rings"><svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">${rings}</svg><div class="grow">${top4.map((g) => `<p><i class="dot" style="--c:${HEX[g.color]};width:10px;height:10px;border-radius:5px;flex:none"></i><span class="grow">${esc(g.title)}</span><b>${pct(g)}%</b></p>`).join('')}</div></section>` : `<section class="g box" style="padding-bottom:16px"><h2 class="h">${mon ? 'ما في أهداف لهالشهر' : yr ? 'ما في أهداف لسنة ' + gy : 'ابدئي بهدف واحد'}</h2><p class="s">${mon ? 'اكتبي هدف أو اثنين بدك تخلصيهم بهالشهر، وقسّميهم لخطوات إذا بدك.' : yr ? 'اكتبي أهم شي بدك توصليله بهالسنة، وقسّميه لخطوات.' : 'الهدف الطويل ما إله وقت محدد. قسّميه لخطوات صغيرة، وكل خطوة بتزيد النسبة.'}</p></section>`}${old.length ? `<section class="g box"><h2 class="h">${mon ? 'باقي من شهور قبل' : 'باقي من سنين قبل'}</h2>${old.map((g) => `<div class="li"><span class="grow">${esc(g.title)}<br><span class="s">${g.year ? 'سنة ' + g.year : mname(g.month)}، ${pct(g)}%</span></span>${btn('gmove', g.year ? 'لهالسنة' : 'لهالشهر', 'pill', `data-id="${esc(g.id)}" aria-label="نقل ${esc(g.title)}"`)}</div>`).join('')}</section>` : ''}${now.map(card).join('')}${done.length ? `<h2 class="h" style="padding:0 4px">أهداف خلصت</h2>${done.map(card).join('')}` : ''}`;
  };
  // أهداف الشهر داخل عرض الشهر بالتقويم
  X.monthGoals = (ym, brief) => { const L = S.all('goals').filter((g) => inM(g, ym)); if (brief && !L.length) return ''; return `<section class="g box"><div class="row"><h2 class="h">أهداف الشهر</h2>${btn('gedit', 'إضافة', 'link', `data-m="${ym}"`)}</div>${L.map((g) => btn('gopen', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow">${esc(g.title)}<span class="track" style="display:block;margin-top:6px"><i style="width:${pct(g)}%;--c:${HEX[g.color]}"></i></span></span><span class="v">${pct(g)}%</span>`, 'li', `data-id="${esc(g.id)}"`)).join('') || '<p class="s" style="padding:0 0 10px">ما في أهداف لهالشهر</p>'}</section>`; };
  // أهداف السنة داخل صفحة السنة
  X.yearGoals = (y) => { const L = S.all('goals').filter((g) => inY(g, String(y))); return `<section class="g box"><div class="row"><h2 class="h">أهداف ${y}</h2>${btn('gedit', 'إضافة', 'link', `data-y="${y}"`)}</div>${L.map((g) => btn('gopen', `<span class="t ${g.color}">${I(g.icon)}</span><span class="grow">${esc(g.title)}<br><span class="s">${g.steps.length ? ofAll(g) : g.fin ? 'خلص' : 'بدون خطوات'}</span><span class="track" style="display:block;margin-top:6px"><i style="width:${pct(g)}%;--c:${HEX[g.color]}"></i></span></span><span class="v">${pct(g)}%</span>`, 'li yg', `data-id="${esc(g.id)}"`)).join('') || `<p class="s" style="padding:0 0 12px">${y < +cury() ? 'ما في أهداف لهالسنة' : 'شو أهم شي بدك توصليله بهالسنة؟'}</p>`}</section>`; };
  A.gopen = (d) => X.openGoal(d.id);
  A.gtab = (d) => { U.goalTab = d.k; U.goal = undefined; render(); };
  A.gmon = (d) => { if (U.goalTab === 'year') U.gy = String(+(U.gy || cury()) + +d.n); else U.gm = shift(U.gm || cur(), +d.n); U.goal = undefined; render(); };
  A.gmove = (d) => change(() => { const g = S.get('goals', d.id); if (g.year) g.year = cury(); else g.month = cur(); g.from = ''; g.due = null; S.touch(g); }, 'انتقل الهدف');
  A.gdone = (d) => { const g = S.get('goals', d.id); change(() => { g.fin = !g.fin; S.touch(g); back(g, '', g.fin); }, g.fin ? 'رجع الهدف' : 'خلصتِ الهدف'); };
  A.goal = (d) => X.openGoal(d.id);
  X.G = { HEX, field, change, pct, full, ofAll, back, linked, toDay, short, mname, cur, cury, shift };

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
})();