/* سجل العادات: إنجاز كل عادة في الشهر والسنة. يُحسب من الأيام المحفوظة، فلا يحتاج بيانات جديدة */
(function () {
  const X = window.App, { C, S, U, V, A, I, btn, esc, commit, render, go, dayTitle } = X;
  const cur = () => U.now.slice(0, 7), name = (ym) => C.MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
  const days = (n) => (n === 0 ? 'ولا يوم' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n + (n <= 10 ? ' أيام' : ' يوم'));
  const mon = () => (U.hm && U.hm <= cur() ? U.hm : cur());
  // أول شهر فيه عادة أو إنجاز، حتى لا يرجع السجل لأشهر فاضية
  const first = (L) => L.reduce((m, h) => Object.keys(h.log).concat(h.from).reduce((a, d) => (d.slice(0, 7) < a ? d.slice(0, 7) : a), m), cur());
  const order = () => S.habits().sort((a, b) => S.stopped(a) - S.stopped(b));
  const plain = (t, act) => `<header class="head"><h1>${t}</h1><div class="acts">${btn(act, I('prev', 18, 2), 'g r', 'aria-label="رجوع"')}</div></header>`;
  const months = (L) => { const ym = mon(); return `<div class="row"><b style="font-size:20px;font-weight:600">${name(ym)}</b><div class="arrows">${btn('hmon', I('prev', 18, 2), 'g r', `data-n="-1" aria-label="الشهر السابق" ${ym <= first(L) ? 'disabled style="opacity:.4"' : ''}`)}${btn('hmon', I('next', 18, 2), 'g r', `data-n="1" aria-label="الشهر التالي" ${ym >= cur() ? 'disabled style="opacity:.4"' : ''}`)}</div></div>`; };
  const off = (h) => (S.stopped(h) ? '<span class="s">متوقفة</span>' : '');

  V.hlog = () => {
    const L = order(), ym = mon(), y = ym.slice(0, 4), M = L.filter((h) => h.from.slice(0, 7) <= ym || S.habitDone(h, ym));
    return `${plain('سجل العادات', 'hback')}${L.length ? months(L) : ''}${M.map((h) => btn('hone', `<span class="row"><span class="t ${h.color}">${I(h.icon)}</span><span class="grow" style="text-align:right"><b style="font-weight:600;font-size:16px">${esc(h.title)}</b><br><span class="s">بسنة ${y}: ${days(S.habitDone(h, y))}</span></span><span style="text-align:left"><b style="font-weight:600;font-size:18px">${days(S.habitDone(h, ym))}</b>${S.stopped(h) ? '<br>' + off(h) : ''}</span></span><span class="track" style="display:block;margin-top:10px"><i style="width:${S.habitRate(h, ym, U.now)}%"></i></span>`, 'g pc', `data-id="${esc(h.id)}" style="display:block;width:100%"`)).join('') || '<section class="g box" style="padding-bottom:16px"><p class="s">ما في عادات بهالشهر. أول ما تعلّمي عادة، بيبين إنجازها هون.</p></section>'}`;
  };

  V.habit1 = () => {
    const h = S.habit(U.hid); if (!h) { U.view = 'hlog'; return V.hlog(); }
    const ym = mon(), y = +ym.slice(0, 4), m = +ym.slice(5), W = S.data.set.week, lead = (C.dow(C.make(y, m, 1)) - W + 7) % 7, on = S.habitsOn;
    const cells = Array.from({ length: C.daysIn(y, m) }, (_, i) => {
      const d = C.make(y, m, i + 1), v = h.log[d], can = d <= U.now && (d >= h.from || v), due = can && !v && on(d).includes(h);
      return btn('hday', `<b>${i + 1}</b>`, 'day' + (v === 'done' ? ' ok' : v === 'rest' ? ' rs' : due ? ' due' : '') + (d === U.now ? ' now' : ''), `data-id="${esc(h.id)}" data-d="${d}" ${can ? '' : 'disabled'} aria-label="${dayTitle(d)}، ${v === 'done' ? 'تم' : v === 'rest' ? 'راحة' : 'فارغ'}"`);
    }).join('');
    const bars = C.MONTHS.map((t, i) => { const k = y + '-' + C.pad(i + 1), n = S.habitDone(h, k), x = k > cur() || k < first([h]); return btn('hpick', `${n ? `<span>${n}</span>` : ''}<i style="height:${Math.round(n / 31 * 76)}px"></i><span>${i + 1}</span>`, '', `data-m="${k}" aria-pressed="${k === ym}" aria-label="${t}، ${days(n)}" ${x ? 'disabled' : ''}`); }).join('');
    return `${plain(esc(h.title), 'hlist')}${months([h])}<section class="g month hd"><div class="row" style="padding:0 6px 8px"><b style="font-size:26px;font-weight:700;color:var(--vi)">${days(S.habitDone(h, ym))}</b>${off(h)}</div><div class="wd" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${C.DAYS[(i + W) % 7].slice(2)}</span>`).join('')}</div><div class="days">${lead ? `<span style="grid-column:span ${lead}"></span>` : ''}${cells}</div><div class="hkey s"><span><i class="ok"></i>تم</span><span><i class="rs"></i>راحة</span><span><i></i>فارغ</span></div></section><p class="s" style="padding:0 6px">نسيتِ يوم؟ اضغطي عليه: تم، ثم راحة، ثم فارغ.</p><section class="g box" style="padding-bottom:12px"><div class="row"><h2 class="h">سنة ${y}</h2><b style="font-weight:600">${days(S.habitDone(h, String(y)))}</b></div><div class="hbar">${bars}</div></section>${btn('hedit', S.stopped(h) ? 'تعديل العادة أو إرجاعها' : 'تعديل العادة أو إيقافها', 'link', `data-id="${esc(h.id)}"`)}`;
  };

  // ملخص داخل شاشة السنة
  X.yearHabits = (y) => {
    const L = order().filter((h) => +h.from.slice(0, 4) <= y || S.habitDone(h, String(y)));
    if (!L.length || y > C.parts(U.now).y) return '';
    return `<section class="g box"><div class="row"><h2 class="h">عاداتي بسنة ${y}</h2>${btn('hopen', 'السجل', 'link', `data-y="${y}"`)}</div>${L.map((h) => btn('hone', `<span class="t ${h.color}">${I(h.icon)}</span><span class="grow">${esc(h.title)}${S.stopped(h) ? '<br>' + off(h) : ''}</span><span class="v">${days(S.habitDone(h, String(y)))}</span>`, 'li', `data-id="${esc(h.id)}" data-y="${y}"`)).join('')}</section>`;
  };

  const from = (y) => { if (U.view !== 'hlog' && U.view !== 'habit1') { U.hfrom = U.view; U.hm = y && +y < C.parts(U.now).y ? y + '-12' : cur(); } };
  A.hopen = (d) => { from(d.y); go('hlog'); };
  A.hone = (d) => { U.hup = U.view; from(d.y); U.hid = d.id; go('habit1'); };
  A.hback = () => go(U.hfrom || 'day');
  A.hlist = () => go(U.hup || 'hlog');
  A.hmon = (d) => { U.hm = C.addMonths(mon() + '-01', +d.n).slice(0, 7); render(); };
  A.hpick = (d) => { U.hm = d.m; render(); };
  A.hday = (d) => {
    const h = S.habit(d.id), snap = S.snapshot(), v = h.log[d.d]; if (d.d > U.now) return;
    if (v === 'rest') delete h.log[d.d]; else h.log[d.d] = v ? 'rest' : 'done';
    S.touch(h); commit(dayTitle(d.d) + ': ' + (v === 'rest' ? 'فارغ' : v ? 'راحة' : 'تم'), snap);
  };
})();
