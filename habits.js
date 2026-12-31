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

  // عادات اليوم: المستحقة فيه، وما أُنجز فيه حتى لو تغيّر تكرارها أو توقفت بعده
  const onDay = (L, d) => { const on = S.habitsOn(d); return L.filter((h) => h.log[d] || on.includes(h)); };
  // الدائرة حول اليوم بنسبة ما أُنجز. يوم الراحة لا يُحسب ناقصاً
  const ring = (P, d) => {
    const T = P.filter((h) => h.log[d] !== 'rest'), n = T.filter((h) => h.log[d]).length, c = 2 * Math.PI * 19;
    if (T.length && n === T.length) return '<circle cx="22" cy="22" r="21" fill="#6A41EE"/>'; if (P.length && !T.length) return '<circle cx="22" cy="22" r="21" fill="#D9CBFB"/>';
    return `<circle cx="22" cy="22" r="19" fill="none" stroke="#6A41EE" stroke-opacity=".17" stroke-width="4"/>${n ? `<circle cx="22" cy="22" r="19" fill="none" stroke="#6A41EE" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * n / T.length} ${c}" transform="rotate(-90 22 22)"/>` : ''}`;
  };
  V.hlog = () => {
    const L = order(), ym = mon(), M = L.filter((h) => h.from.slice(0, 7) <= ym || S.habitDone(h, ym)), y = +ym.slice(0, 4), m = +ym.slice(5), W = S.data.set.week, lead = (C.dow(C.make(y, m, 1)) - W + 7) % 7, N = C.daysIn(y, m);
    if (!M.length) return `${plain('سجل العادات', 'hback')}${L.length ? months(L) : ''}<section class="g box" style="padding-bottom:16px"><p class="s">ما في عادات بهالشهر. أول ما تعلّمي عادة، بيبين إنجازها هون.</p></section>`;
    const sel = U.hd && U.hd.startsWith(ym) && U.hd <= U.now ? U.hd : ym === cur() ? U.now : C.make(y, m, N);
    const cells = Array.from({ length: N }, (_, i) => {
      const d = C.make(y, m, i + 1), P = d <= U.now ? onDay(M, d) : [], T = P.filter((h) => h.log[d] !== 'rest'), n = T.filter((h) => h.log[d]).length;
      return btn('hsel', `${P.length ? `<svg viewBox="0 0 44 44" aria-hidden="true">${ring(P, d)}</svg>` : ''}<b>${i + 1}</b>`, 'hd1' + (T.length && n === T.length ? ' all' : '') + (d === U.now ? ' now' : ''), `data-d="${d}" aria-pressed="${d === sel}" ${P.length ? '' : 'disabled'} aria-label="${dayTitle(d)}، ${T.length ? `${n} من ${T.length}` : P.length ? 'راحة' : 'فارغ'}"`);
    }).join('');
    const P = onDay(M, sel), T = P.filter((h) => h.log[sel] !== 'rest'), rest = M.filter((h) => !P.includes(h));
    const row = (h, tick) => { const v = h.log[sel]; return `<div class="li hr">${btn('hone', `<span class="t ${h.color}">${I(h.icon)}</span><span class="grow">${esc(h.title)}<br><span class="s">${days(S.habitDone(h, ym))} ب${C.MONTHS[m - 1]}${S.stopped(h) ? '، متوقفة' : ''}</span></span>`, 'grow hn', `data-id="${esc(h.id)}"`)}${tick ? `${v === 'rest' ? '<span class="s">راحة</span>' : ''}${btn('htick', `<span>${I('tick', 17, 3)}</span>`, 'hk' + (v === 'done' ? ' ok' : ''), `data-id="${esc(h.id)}" data-d="${sel}" aria-pressed="${v === 'done'}" aria-label="${esc(h.title)}، ${v === 'done' ? 'تم' : v === 'rest' ? 'راحة' : 'فارغ'}"`)}` : ''}</div>`; };
    return `${plain('سجل العادات', 'hback')}${months(L)}<section class="g month hm" aria-label="أيام الشهر"><div class="wd" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${C.DAYS[(i + W) % 7].slice(2)}</span>`).join('')}</div><div class="days">${lead ? `<span style="grid-column:span ${lead}"></span>` : ''}${cells}</div></section><section class="g box" style="padding-bottom:6px"><div class="row"><h2 class="h">${dayTitle(sel)}</h2>${T.length ? `<span class="s">${T.filter((h) => h.log[sel]).length} من ${T.length}</span>` : ''}</div>${P.map((h) => row(h, true)).join('') || '<p class="s" style="padding:0 0 10px">ما في عادات بهاليوم</p>'}</section>${rest.length ? `<section class="g box" style="padding-bottom:6px"><h2 class="h">مش لهاليوم</h2>${rest.map((h) => row(h)).join('')}</section>` : ''}`;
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

  const from = (y) => { if (U.view !== 'hlog' && U.view !== 'habit1') { U.hfrom = U.view; U.hd = null; U.hm = y && +y < C.parts(U.now).y ? y + '-12' : cur(); } };
  A.hopen = (d) => { from(d.y); go('hlog'); };
  A.hone = (d) => { U.hup = U.view; from(d.y); U.hid = d.id; go('habit1'); };
  A.hback = () => go(U.hfrom || 'day');
  A.hlist = () => go(U.hup || 'hlog');
  A.hmon = (d) => { U.hm = C.addMonths(mon() + '-01', +d.n).slice(0, 7); render(); };
  A.hsel = (d) => { U.hd = d.d; render(); };
  A.htick = (d) => { const h = S.habit(d.id), snap = S.snapshot(), v = h.log[d.d]; if (d.d > U.now) return; if (v === 'done') delete h.log[d.d]; else h.log[d.d] = 'done'; S.touch(h); commit('', snap); };
  A.hpick = (d) => { U.hm = d.m; render(); };
  A.hday = (d) => {
    const h = S.habit(d.id), snap = S.snapshot(), v = h.log[d.d]; if (d.d > U.now) return;
    if (v === 'rest') delete h.log[d.d]; else h.log[d.d] = v ? 'rest' : 'done';
    S.touch(h); commit(dayTitle(d.d) + ': ' + (v === 'rest' ? 'فارغ' : v ? 'راحة' : 'تم'), snap);
  };
})();
