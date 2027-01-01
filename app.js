/* الشاشات والتفاعل */
(function () {
  const C = window.Core, P = window.Parse, S = window.Store, M = window.Money;
  const app = document.getElementById('app'), sheet = document.getElementById('sheet'), toast = document.getElementById('toast');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PATH = {
    cal: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8', goal: 'M6 21V4M6 5h12l-3 4 3 4H6', wallet: 'M4 7h16v12H4zM4 7l11-3v3M20 11h-5v4h5',
    book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13', plus: 'M12 5v14M5 12h14', next: 'M15 5l-7 7 7 7', prev: 'M9 5l7 7-7 7', tick: 'M5 12.5l4.5 4.5L19 7.5',
    walk: 'M13 4.5a1 1 0 1 0 .01 0M9 21l2.5-6 3 2.5V21M7 12l2-3.5 4-.5 1.5 3 3 1.5M12.5 8l-1.5 7', chat: 'M4 5h16v11H11l-4 4v-4H4zM8 9.5h8M8 12.5h5', pen: 'M5 19l1-4L16 5l3 3L9 18z',
    grid: 'M4.500 4.500h5v5h-5zM14.500 4.500h5v5h-5zM4.500 14.500h5v5h-5zM14.500 14.500h5v5h-5z', cup: 'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10.5h1.500a2.250 2.250 0 0 1 0 4.500H16', moon: 'M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z', beads: 'M20 14A7.500 7.500 0 1 1 10.500 4.500 6 6 0 0 0 20 14zM17 3.500v4M15 5.500h4', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', x: 'M6 6l12 12M18 6L6 18', reset: 'M4.500 12a7.500 7.500 0 1 0 2.200-5.300M4.500 4v4h4', lines: 'M5 7h14M5 12h14M9 17h10', star: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z',
    gear: 'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h9M17 17h3M15 5v4M9 10v4M15 15v4', repeat: 'M5 11V9a3 3 0 0 1 3-3h10M15 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3',
    bank: 'M4 10l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 20h16', phone: 'M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM11 18h2', people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.500 19a5.500 5.500 0 0 1 11 0M16 5.500a3 3 0 0 1 0 5.500M17 14a5.500 5.500 0 0 1 3.500 5',
    into: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', out: 'M12 16V5M7 9.500l5-5 5 5M5 20h14', gold: 'M7 10h10l3 8H4zM9 6h6l2 4H7z', swap: 'M4 9h14M14 5l4 4-4 4M20 16H6M10 12l-4 4 4 4', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', bulb: 'M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.6.5.9 1.100.9 1.800v1.300h5.200v-1.300c0-.7.3-1.300.9-1.800A6 6 0 0 0 12 3.500z', bars: 'M5 20V11M12 20V5M19 20v-6', bin: 'M5 7h14M9 7V4.500h6V7M7 7l1 13h8l1-13'
  };
  const I = (n, s, w) => `<svg width="${s || 22}" height="${s || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATH[n]}"></path></svg>`;
  const SCENE = `<svg class="sc" viewBox="0 0 354 138" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E7BEA"/><stop offset=".5" stop-color="#E9A3D6"/><stop offset="1" stop-color="#FFC9B5"/></linearGradient><linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9A6EE"/><stop offset="1" stop-color="#6C62BE"/></linearGradient><linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C4596"/><stop offset="1" stop-color="#211C52"/></linearGradient><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#1A1545" stop-opacity="0"/><stop offset="1" stop-color="#1A1545" stop-opacity=".85"/></linearGradient></defs><rect width="354" height="138" fill="url(#sky)"/><circle cx="262" cy="42" r="15" fill="#FFF1DC"/><path d="M0 92 38 66 66 78 118 24 150 58 172 46 226 90 270 68 354 100V138H0z" fill="url(#m1)"/><path d="M118 24 136 43 126 50 117 43 106 52 98 45z" fill="#F4EFFF"/><path d="M0 112 52 88 96 104 150 80 204 106 262 88 310 104 354 90V138H0z" fill="url(#m2)"/><rect width="354" height="138" fill="url(#sh)"/></svg>`;

  const U = { view: 'day', sel: C.today(), now: C.today(), draft: '', text: '', pick: {}, chart: null, back: 'day' };
  // المال على الآيفون فقط: يختفي على الآيباد
  const noMoney = navigator.maxTouchPoints > 1 && /Mac|iPad/.test(navigator.userAgent) && Math.min(screen.width, screen.height) >= 700;
  const wide = () => matchMedia('(min-width:1000px)').matches;
  const color = (t) => (t.important ? 'var(--pk)' : t.time || t.anchor ? 'var(--bl)' : 'var(--vi)');
  const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const dayTitle = (iso) => { const p = C.parts(iso); return C.DAYS[C.dow(iso)] + ' ' + p.d + ' ' + C.MONTHS[p.m - 1]; };
  const hij = (iso) => C.hijri(iso, S.data.set.hijri);
  const btn = (act, inner, cls, extra) => `<button type="button" data-a="${act}" class="${cls || ''}" ${extra || ''}>${inner}</button>`;

  /* أجزاء مشتركة */
  const head = (title, sub, u, more) => `<header class="head">${btn('jump', `<h1>${title}</h1><span class="s">${sub}</span>`, 'ttl', 'aria-haspopup="dialog"')}<div class="arrows">${btn('step', I('prev', 18, 2), 'g r', `data-n="-1" aria-label="${u} السابق"`)}${btn('step', I('next', 18, 2), 'g r', `data-n="1" aria-label="${u} التالي"`)}${more || ''}</div></header>`;
  const gear = () => btn('go', I('gear', 22, 1.5), 'r gear', 'data-v="settings" aria-label="الإعدادات"');
  const tabs = () => `<div class="top"><nav class="g tabs" aria-label="عرض التقويم">${[['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر']].filter((x) => !(wide() && x[0] === 'day')).map(([v, t]) => btn('go', t, '', `data-v="${v}" ${cal() === v ? 'aria-current="page"' : ''}`)).join('')}</nav>${gear()}</div>`;
  const cal = () => (wide() && U.view === 'day' ? 'month' : U.view);
  const backToday = () => (U.sel === U.now ? '' : btn('today', 'رجوع لليوم', 'back'));

  const taskRow = (t, iso) => {
    const d = !!t.done[iso];
    return `<div class="task${d ? ' done' : ''}" data-k="${esc(t.id)}" style="--c:${color(t)}">${btn('done', `<span>${I('tick', 15, 3)}</span>`, 'chk', `data-id="${esc(t.id)}" data-d="${iso}" aria-pressed="${d}" aria-label="تم: ${esc(t.title)}"`)}${btn('edit', `<span class="grow"><span class="tx">${esc(t.title)}</span></span>${t.gid ? `<span class="s" style="display:flex" title="من أهدافك">${I('goal', 16)}</span>` : ''}${t.repeat ? `<span class="s" style="display:flex" title="تتكرر">${I('repeat', 16)}</span>` : ''}<span class="s">${S.when(t)}</span>`, 'open', `data-id="${esc(t.id)}" data-d="${iso}"`)}</div>`;
  };
  const taskBox = (iso, title, add) => {
    const L = S.on(iso), n = L.filter((t) => t.done[iso]).length;
    return `<section class="g box"><div class="row"><h2 class="h">${title}</h2>${L.length ? `<span class="s">${n} من ${L.length}</span>` : ''}</div>${L.length ? `<div data-sort="day" data-d="${iso}">${L.map((t) => taskRow(t, iso)).join('')}</div>` : '<p class="s" style="padding:8px 0 10px">ما في مهام بهاليوم</p>'}${add ? quick() : ''}</section>`;
  };
  // بطاقة الترحيب: التحية والتاريخ، وتحتها أقرب موعد
  const welcome = (arrows) => {
    let best = null; const p = C.parts(U.now), h = hij(U.now), hr = new Date().getHours();
    for (let i = 0; i < 14 && !best; i++) {
      const iso = C.add(U.now, i);
      best = S.on(iso).filter((t) => !t.done[iso] && (i ? t.important || t.time : S.minute(t) < 9999 && S.minute(t) >= nowMin())).map((t) => ({ t, iso }))[0];
    }
    const g = best && C.diff(U.now, best.iso), w = best && S.when(best.t);
    return `<header class="hero">${SCENE}<div class="in"><div class="row"><span class="hi">${hr >= 4 && hr < 12 ? 'صباح الخير' : 'مساء الخير'}</span>${arrows ? `<div class="arrows">${btn('step', I('prev', 18, 2), 'r', 'data-n="-1" aria-label="اليوم السابق"')}${btn('step', I('next', 18, 2), 'r', 'data-n="1" aria-label="اليوم التالي"')}</div>` : ''}</div>${btn('jump', `<h1>${dayTitle(U.now)}</h1><span>${p.y}، الموافق ${h.d} ${h.name} ${h.y}</span>`, 'ttl', 'aria-haspopup="dialog"')}${best ? btn('edit', `<span class="grow">الجاي: ${esc(best.t.title)}</span><span>${[g === 0 ? 'اليوم' : g === 1 ? 'بكرا' : dayTitle(best.iso), w].filter(Boolean).join('، ')}</span>`, 'soon', `data-id="${esc(best.t.id)}" data-d="${best.iso}"`) : ''}</div></header>`;
  };
  const habits = (iso) => {
    const L = S.habitsOn(iso).filter((h) => iso < U.now || !S.stopped(h)), future = iso > U.now;
    return `<section class="col" style="gap:8px"><div class="row" style="padding:0 4px"><h2 class="h">عاداتي</h2>${S.habits().length ? `<span>${btn('hopen', 'السجل', 'link', 'style="padding:0 10px"')}${btn('habits', 'تعديل', 'link', 'style="padding:0 10px"')}</span>` : ''}</div><div class="habits">${L.map((h) => {
      const v = h.log[iso], k = S.streak(h, U.now);
      return btn('habit', `<span class="g"><span class="t ${h.color}">${I(h.icon, 24)}</span>${v ? `<span class="ok">${v === 'done' ? I('tick', 13, 3) : 'ز'}</span>`.replace('>ز<', ' style="font-size:16px;line-height:1">–<') : ''}</span><span>${esc(h.title)}</span>${v === 'rest' ? '<small>راحة</small>' : k > 1 ? `<small>${k} متتالية</small>` : ''}`, 'habit' + (v === 'rest' ? ' rest' : ''), `data-id="${esc(h.id)}" data-d="${iso}" aria-pressed="${v === 'done'}" ${future ? 'disabled' : ''}`);
    }).join('')}${btn('newhabit', `<span class="g" style="color:var(--vi)">${I('plus', 24)}</span><span>عادة جديدة</span>`, 'habit')}</div></section>`;
  };
  const quick = () => `<form class="g quick" data-f="quick"><span style="color:var(--vi);display:flex">${I('pen', 20)}</span><input id="q" name="q" type="text" autocomplete="off" enterkeyhint="done" aria-label="إضافة سريعة" placeholder="شو بدك تضيفي؟" value="${esc(U.draft)}"><button class="r" type="submit" aria-label="إضافة المكتوب">${I('next', 18, 2)}</button></form>`;
  const dayBlocks = (iso, title, goals) => `${iso === U.now ? taskBox(iso, 'مهام اليوم', true) + App.waterRow() + App.late() + habits(iso) + App.wird() + App.mindRow() : quick() + taskBox(iso, title) + habits(iso)}${goals ? App.monthGoals(iso.slice(0, 7), true) : ''}${iso === U.now ? App.skyCard(iso.slice(0, 7)) : ''}${App.mood(iso)}${iso === U.now ? App.walk() + App.water() : ''}`;

  /* العروض */
  const V = {};
  V.day = () => { if (U.sel === U.now) return `${welcome(true)}${tabs()}${dayBlocks(U.sel, '', true)}`; const p = C.parts(U.sel), h = hij(U.sel); return `${head(dayTitle(U.sel), `${p.y}، الموافق ${h.d} ${h.name} ${h.y}`, 'اليوم')}${tabs()}${backToday()}${dayBlocks(U.sel, 'المهام', true)}`; };
  V.week = () => {
    const a = C.weekStart(U.sel, S.data.set.week), b = C.add(a, 6), pa = C.parts(a), pb = C.parts(b), ha = hij(a), hb = hij(b);
    const t = pa.m === pb.m ? `${pa.d} – ${pb.d} ${C.MONTHS[pb.m - 1]}` : `${pa.d} ${C.MONTHS[pa.m - 1]} – ${pb.d} ${C.MONTHS[pb.m - 1]}`;
    return `${head(t, `${pa.y === pb.y ? pb.y : pa.y + ' – ' + pb.y}، ${ha.d}${ha.m === hb.m ? '' : ' ' + ha.name} – ${hb.d} ${hb.name} ${hb.y}`, 'الأسبوع')}${tabs()}${backToday()}<section class="col" style="gap:10px" aria-label="أيام الأسبوع">${Array.from({ length: 7 }, (_, i) => {
      const iso = C.add(a, i), L = S.on(iso);
      return btn('open', `<span class="num">${C.DAYS[C.dow(iso)].slice(2)}<b>${C.parts(iso).d}</b></span><span class="grow">${L.map((x) => `<span class="it"><i class="dot" style="--c:${color(x)};${x.done[iso] ? 'opacity:.4' : ''}"></i><span class="grow"${x.done[iso] ? ' style="color:#5D5880"' : ''}><span class="tx${x.done[iso] ? ' cut' : ''}">${esc(x.title)}</span></span><span class="s">${S.when(x)}</span></span>`).join('') || '<span class="s">يوم فاضي</span>'}</span>`, 'g wk' + (iso === U.sel ? ' sel' : ''), `data-d="${iso}"`);
    }).join('')}</section>`;
  };
  V.month = () => {
    const { y, m } = C.parts(U.sel), n = C.daysIn(y, m), first = C.make(y, m, 1), W = S.data.set.week, lead = (C.dow(first) - W + 7) % 7;
    const ha = hij(first), hb = hij(C.make(y, m, n)), hs = ha.m === hb.m ? `${ha.name} ${ha.y}` : ha.y === hb.y ? `${ha.name} – ${hb.name} ${hb.y}` : `${ha.name} ${ha.y} – ${hb.name} ${hb.y}`;
    return `${head(`${C.MONTHS[m - 1]} ${y}`, hs, 'الشهر')}${tabs()}${backToday()}<section class="g month${App.moodIn(U.sel.slice(0, 7)) ? ' md' : ''}" aria-label="أيام الشهر"><div class="wd" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<span>${C.DAYS[(i + W) % 7].slice(2)}</span>`).join('')}</div><div class="days">${lead ? `<span style="grid-column:span ${lead}"></span>` : ''}${Array.from({ length: n }, (_, i) => {
      const iso = C.make(y, m, i + 1), L = S.on(iso);
      return btn('sel', `<b>${i + 1}</b><small>${hij(iso).d}</small><span class="dots">${L.slice(0, 3).map((t) => `<i class="dot" style="--c:${color(t)}"></i>`).join('')}</span>${App.moodDay(iso)}`, 'day' + (iso === U.now ? ' now' : ''), `data-d="${iso}" aria-pressed="${iso === U.sel}" aria-label="${dayTitle(iso)}، ${L.length} مهام${App.moodWord(iso)}"`);
    }).join('')}</div></section>${App.monthGoals(U.sel.slice(0, 7))}${wide() ? '' : `${taskBox(U.sel, dayTitle(U.sel))}${App.mood(U.sel, true)}${btn('open', 'فتح اليوم كامل', 'back', `data-d="${U.sel}"`)}`}`;
  };
  V.year = () => {
    const y = C.parts(U.sel).y, W = S.data.set.week, avg = [], ha = hij(C.make(y, 1, 1)), hb = hij(C.make(y, 12, 31));
    const minis = C.MONTHS.map((name, i) => {
      const m = i + 1, lead = (C.dow(C.make(y, m, 1)) - W + 7) % 7; let sum = 0, k = 0, cells = '<i></i>'.repeat(lead);
      for (let d = 1; d <= C.daysIn(y, m); d++) {
        const iso = C.make(y, m, d), v = iso <= U.now ? S.score(iso) : null;
        if (v !== null) { sum += v; k++; }
        cells += `<i class="${v === null ? 'l' : 'l' + Math.round(v * 4)}${iso === U.now ? ' td' : ''}"></i>`;
      }
      avg.push(k ? Math.round(sum / k * 100) : null);
      return btn('openmonth', `${name}<span class="c" aria-hidden="true">${cells}</span>`, 'mini', `data-m="${m}" aria-label="فتح ${name}${avg[i] === null ? '' : '، الإنجاز ' + avg[i] + '%'}"`);
    }).join('');
    const have = avg.map((v, i) => i).filter((i) => avg[i] !== null), s = have.includes(U.chart) ? U.chart : have[have.length - 1];
    const X = (i) => 320 - (i + 0.5) * 320 / 12, Y = (v) => 112 - v * 0.98;
    let line = '', prev = null;
    have.forEach((i) => { const x = X(i), v = Y(avg[i]); if (prev === null || prev !== i - 1) line += ` M${x} ${v}`; else { const a = X(prev), c = (a + x) / 2; line += ` C${c} ${Y(avg[prev])} ${c} ${v} ${x} ${v}`; } prev = i; });
    const chart = have.length ? `<svg viewBox="0 0 320 124" style="display:block;width:100%" role="img" aria-label="متوسط الإنجاز لكل شهر"><defs><linearGradient id="ln" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="0"><stop offset="0" stop-color="#EE4E93"/><stop offset=".5" stop-color="#7A4DF2"/><stop offset="1" stop-color="#2F80F0"/></linearGradient></defs><path d="M0 112H320" stroke="#8E88B5" stroke-opacity=".4"/><path d="${line}" fill="none" stroke="url(#ln)" stroke-width="3" stroke-linecap="round"/>${have.map((i) => `<circle cx="${X(i)}" cy="${Y(avg[i])}" r="${i === s ? 6 : 3}" fill="#5A34E0" ${i === s ? 'stroke="#fff" stroke-width="3"' : ''}/>`).join('')}</svg><div class="ax">${avg.map((v, i) => btn('chart', `<span>${i + 1}</span>`, '', `data-m="${i}" aria-pressed="${i === s}" ${v === null ? 'disabled style="opacity:.55"' : ''} aria-label="${C.MONTHS[i]}${v === null ? '، لا بيانات' : ' ' + v + '%'}"`)).join('')}</div>` : '<p class="s" style="padding:8px 0 10px">بيبين المنحنى بعد ما تبدئي تنجزي مهامك وعاداتك</p>';
    return `${head(y, `${ha.name} ${ha.y} – ${hb.name} ${hb.y}`, 'السنة', gear())}${backToday()}${App.yearGoals(y)}<section class="g box"><div class="row"><h2 class="h">متوسط الإنجاز</h2>${have.length ? `<span class="s">${C.MONTHS[s]} ${avg[s]}%</span>` : ''}</div>${chart}</section><section class="g box" style="padding-bottom:16px"><div class="row"><h2 class="h">أيام السنة</h2><span class="s leg">أقل<i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i>أكثر</span></div><div class="year">${minis}</div></section>`;
  };

  /* الإضافة */
  const repText = (r) => (r.type === 'daily' ? 'كل يوم' : r.type === 'weekly' ? 'كل ' + r.days.map((d) => C.DAYS[d].slice(2)).join(' و') : 'كل شهر يوم ' + r.day);
  const items = () => P.parse(U.text, { today: U.now, base: U.sel }).map((x, i) => {
    const k = U.pick[i] || {};
    if (x.kind === 'money') {
      x.ils = x.cur === 'ILS'; x.asked = x.mk === 'ask';
      if (x.asked && k.mk) x.mk = k.mk;
      if (x.mk === 'fx') x.to = k.place || x.to || x.place || 'bank';
      x.place = x.mk === 'move' ? x.place : x.ils && x.mk !== 'fx' ? k.place || x.place || 'bank' : 'bank';
      return x;
    }
    if (x.ask && k.pm !== undefined) { x.time = P.resolve(x.ask, k.pm); x.asked = x.ask; x.ask = null; }
    if (x.repeat && k.kind) x.kind = k.kind;
    return x;
  });
  const cents = (n) => Math.round(n * 100);
  const when = (iso) => (iso === U.now ? 'اليوم' : dayTitle(iso) + (C.parts(iso).y === C.parts(U.now).y ? '' : ' ' + C.parts(iso).y));
  const meta = (x) => (x.kind === 'habit' ? repText(x.repeat) : [x.repeat ? repText(x.repeat) + '، من ' + dayTitle(x.date) : when(x.date), S.when(x)].filter(Boolean).join('، '));
  const money = (n, cur) => `<bdi>${M.fmt(cents(n), cur)}</bdi>`;
  const mmeta = (x) => {
    const a = money(x.amount, x.cur), p = M.PLACES;
    if (x.mk === 'ask') return a;
    if (x.mk === 'move') return `نقل ${a} من ${p[x.place]} إلى ${p[x.to]}، ${when(x.date)}`;
    if (x.mk === 'fx') return x.rate ? `صرف ${a} بسعر ${x.rate}، بتاخدي ${money(x.amount * x.rate, 'ILS')}، ${when(x.date)}` : `صرف ${a}. اكتبي السعر بآخر الجملة، مثل: على 3.5`;
    if (x.mk === 'sub') return `${a} كل شهر يوم ${x.day}، أول موعد ${when(x.date)}`;
    return `${x.mk === 'income' ? 'دخل' : 'مصروف'} ${a}، ${p[x.place]}، ${when(x.date)}`;
  };
  const wait = (x) => (x.kind === 'money' ? (x.mk === 'ask' ? 'اختاري نوع العملية' : x.mk === 'fx' && !x.rate ? 'اكتبي سعر الصرف' : '') : x.ask && x.kind === 'task' ? 'اختاري الوقت أولاً' : !x.title ? 'اكتبي اسم المهمة' : '');
  const review = () => {
    const L = items();
    if (!L.length) return `<p class="s" style="padding:0 6px">جرّبي: «بدي أمشي نص ساعة كل يوم» أو «تسليم التصميم بكرا الساعة 5 العصر»${noMoney ? '' : ' أو «قهوة 12 شيكل من جوال باي»'}</p>`;
    const real = L.filter((x) => !(noMoney && x.kind === 'money')), w = real.map(wait).find(Boolean);
    return `<h2 class="h" style="padding:0 4px">هيك فهمت عليكِ</h2>${L.map((x, i) => {
      const mon = x.kind === 'money', a = x.ask || x.asked, k = U.pick[i] || {}, chip = (act, v, txt, on, extra) => btn(act, txt, 'pill', `data-i="${i}" ${extra} aria-pressed="${on}"`);
      const kind = mon ? { sub: 'اشتراك', income: 'دخل', move: 'نقل', fx: 'صرف عملة' }[x.mk] || 'مال' : 'مهمة';
      return `<div class="g pc"><div class="row"><span class="t ${mon ? 'am' : x.kind === 'habit' ? 'vi' : 'bl'}">${I(mon ? 'wallet' : x.kind === 'habit' ? 'star' : 'cal')}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(x.title || (mon ? kind : 'بدون اسم'))}</b><br><span class="s">${mon ? (noMoney ? 'المال على الآيفون بس، فما رح ينحفظ هون' : mmeta(x)) : esc(meta(x))}</span></span>${x.repeat ? '' : `<span class="s">${kind}</span>`}</div>${x.repeat ? `<div class="chips">${chip('kind', '', 'عادة', x.kind === 'habit', 'data-k="habit"')}${chip('kind', '', 'مهمة متكررة', x.kind === 'task', 'data-k="task"')}</div>` : ''}${mon && !noMoney && x.asked ? `<div class="chips">${chip('mkind', '', 'مصروف', x.mk === 'expense', 'data-k="expense"')}${chip('mkind', '', 'صرف عملة', x.mk === 'fx', 'data-k="fx"')}</div>` : ''}${mon && !noMoney && ((x.ils && /^(expense|income|sub)$/.test(x.mk)) || (x.mk === 'fx' && x.rate)) ? `<div class="chips">${Object.keys(M.PLACES).map((p) => chip('mplace', '', M.PLACES[p], (x.mk === 'fx' ? x.to : x.place) === p, `data-k="${p}"`)).join('')}</div>` : ''}${a && x.kind === 'task' ? `<div class="row"><span style="font-size:14px;font-weight:500">الساعة ${a.h}${a.mi ? ':' + C.pad(a.mi) : ''} إيمتى؟</span><span class="chips">${btn('ampm', a.h === 12 ? 'نص الليل' : 'الصبح', 'pill', `data-i="${i}" data-pm="0" aria-pressed="${k.pm === false}"`)}${btn('ampm', a.h === 12 ? 'الضهر' : a.h < 6 ? 'بعد الضهر' : 'المسا', 'pill', `data-i="${i}" data-pm="1" aria-pressed="${k.pm === true}"`)}</span></div>` : ''}</div>`;
    }).join('')}${real.length ? btn('saveall', w || (real.length === 1 ? 'حفظ' : `حفظ الكل (${real.length})`), 'cta', w ? 'disabled' : '') : ''}`;
  };
  const plain = (t, to) => `<header class="head"><h1>${t}</h1>${btn('go', I('prev', 18, 2), 'g r', `data-v="${to || U.back}" aria-label="رجوع"`)}</header>`;
  V.add = () => `${plain('إضافة')}<section class="g" style="padding:14px 16px"><label for="txt" class="s">اكتبي متل ما بتحكي، كل شي بسطر</label><textarea id="txt" rows="3" placeholder="تسليم التصميم بكرا الساعة 5">${esc(U.text)}</textarea></section><div class="col" id="review">${review()}</div>`;
  V.settings = () => {
    const s = S.data.set, opt = (v, t, c) => `<option value="${esc(v)}" ${v === c ? 'selected' : ''}>${esc(t)}</option>`;
    return `${plain('الإعدادات')}<section class="g box"><h2 class="h">التاريخ</h2>
<label class="row set"><span>أول يوم بالأسبوع</span><select data-s="week">${opt('0', 'الأحد', String(s.week))}${opt('1', 'الاثنين', String(s.week))}${opt('6', 'السبت', String(s.week))}</select></label>
<div class="row set"><span>تعديل الهجري</span><span class="row" style="gap:4px">${btn('hijri', '−', 'r pill', 'data-n="-1" aria-label="يوم أقل" style="padding:0;font-size:20px"')}<span style="min-width:78px;text-align:center;font-size:14px">${s.hijri === 0 ? 'بدون تعديل' : s.hijri > 0 ? 'يوم زيادة' : 'يوم ناقص'}</span>${btn('hijri', I('plus', 16, 2.2), 'r pill', 'data-n="1" aria-label="يوم أكثر" style="padding:0"')}</span></div></section>
${App.alerts()}${App.dhikrSet()}${App.waterSet()}<section class="g box"><h2 class="h">نسخة احتياطية</h2><p class="s">احفظي نسخة كل فترة، حتى لو المزامنة شغّالة.${noMoney ? '' : ' المال إله نسخة لحاله من إعدادات المال.'}</p><div class="chips" style="padding:10px 0">${btn('export', 'حفظ نسخة', 'pill')}${btn('import', 'استرجاع نسخة', 'pill')}</div><input id="file" type="file" accept=".json,application/json" hidden></section>
${window.Sync.box()}`;
  };
  const NAV = [['cal', 'التقويم', 'cal'], ['goals', 'الأهداف', 'goal'], ['year', 'السنة', 'grid'], ['money', 'المال', 'wallet'], ['dhikr', 'الأذكار', 'beads']].filter((x) => !(noMoney && x[0] === 'money'));
  const isCal = () => ['day', 'week', 'month', 'year'].includes(U.view);
  const navBtn = (x, cls) => btn('go', I(x[2]) + x[1], cls, `data-v="${x[0] === 'cal' ? 'day' : x[0]}" ${(x[0] === 'cal' ? isCal() && U.view !== 'year' : U.view === x[0] || (x[0] === 'money' && U.view.startsWith('m-')) || (x[0] === 'goals' && U.view === 'goal') || (x[0] === 'dhikr' && U.view.startsWith('d-'))) ? 'aria-current="page"' : ''}`);
  function render() { if (App.drag) return; // لا نغيّر الصفحة تحت الإصبع أثناء السحب
   
    const f = document.activeElement, key = f && app.contains(f) ? { id: f.id, a: f.dataset.a, attrs: ['id', 'd', 'v', 'n', 'm', 'i', 'k', 'pm'].map((k) => f.dataset[k]) } : null;
    const w = wide(), c = isCal(), v = cal();
    app.innerHTML = `<div class="shell${c ? '' : ' solo'}"><nav class="g side" aria-label="الأقسام">${btn('go', I('plus', 20, 2.2) + 'إضافة', 'cta', 'data-v="add"')}${NAV.map((x) => navBtn(x, '')).join('')}<span class="sp"></span>${btn('go', I('gear') + 'الإعدادات', '', `data-v="settings" ${U.view === 'settings' ? 'aria-current="page"' : ''}`)}</nav><main class="col">${V[v]()}</main>${w && c ? `<aside class="col" aria-label="اليوم المختار">${U.sel === U.now ? welcome(false) : ''}${dayBlocks(U.sel, dayTitle(U.sel))}</aside>` : ''}</div><nav class="bar" aria-label="الأقسام"><div>${NAV.map((x) => navBtn(x, 'nav')).join('')}</div></nav>${['add', 'chat', 'd-read', 'day', 'goal'].includes(U.view) ? '' : btn('go', I('plus', 26, 2.2), 't vi plus', 'data-v="add" aria-label="إضافة"')}`;
    App.play();
    if (key) {
      const el = key.id ? document.getElementById(key.id) : [...app.querySelectorAll(`[data-a="${key.a}"]`)].find((e) => ['id', 'd', 'v', 'n', 'm', 'i', 'k', 'pm'].every((k, i) => e.dataset[k] === key.attrs[i]));
      if (el) el.focus({ preventScroll: true });
    }
  }
  // شريط اليوم/الأسبوع/الشهر/السنة يبقى أعلى الشاشة، وخلفيته تظهر فقط لما ينزل المحتوى تحته
  const stuck = () => { const t = document.querySelector('main > .top, main .top'); document.documentElement.classList.toggle('stuck', !!t && !wide() && scrollY > 0 && t.getBoundingClientRect().top <= parseFloat(getComputedStyle(t).top) + 1); };
  addEventListener('scroll', stuck, { passive: true });
  // زر الإضافة يختفي مع النزول حتى لا يغطي المحتوى، ويرجع مع الطلوع. حدّ الأسفل يمنع ارتداد الشاشة من إظهاره
  let lastY = 0;
  const hidePlus = (on) => document.documentElement.classList.toggle('down', on);
  addEventListener('scroll', () => { const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight)); if (Math.abs(y - lastY) < 6 && y > 0) return; hidePlus(y > lastY && y > 20); lastY = y; }, { passive: true });
  function go(v) {
    if (noMoney && (v === 'money' || v.startsWith('m-'))) v = 'day';
    if (['add', 'settings'].includes(v) && !['add', 'settings'].includes(U.view)) U.back = U.view;
    if (v === 'add' && U.view !== 'add') { U.pick = {}; }
    U.view = v; render(); scrollTo(0, 0); hidePlus(false); lastY = 0;
    if (v === 'add') { const t = document.getElementById('txt'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
  }
  let tt;
  // more: زر إضافي بجانب التراجع، مثل «خلّيها في بالي»
  function say(msg, undo, more) {
    clearTimeout(tt);
    toast.innerHTML = `<div><span>${esc(msg)}</span>${more ? `<button type="button" data-more>${more.t}</button>` : ''}${undo ? '<button type="button" data-undo>تراجع</button>' : ''}</div>`;
    if (more) toast.querySelector('[data-more]').onclick = () => { toast.innerHTML = ''; more.fn(); };
    if (undo) toast.querySelector('[data-undo]').onclick = () => { if (typeof undo === 'function') undo(); else S.restore(undo); toast.innerHTML = ''; render(); };
    tt = setTimeout(() => { toast.innerHTML = ''; }, undo ? 7000 : 3500);
  }
  function commit(msg, undo, more) { App.stamp(); if (S.save()) { if (msg) say(msg, undo, more); } else say('ما قدرت أحفظ على الجهاز. المساحة ممتلئة أو التصفح خاص.'); render(); }
  // يرجع دالة التراجع، أو null إذا لم يُحفظ المال
  function store(L) {
    const snap = S.snapshot(), msnap = M.snapshot(), mon = L.filter((x) => x.kind === 'money');
    if (mon.length) {
      const err = M.tx((d) => mon.forEach((x) => {
        const o = { amt: cents(x.amount), cur: x.cur, place: x.place, date: x.date, note: x.title };
        if (x.mk === 'sub') d.subs.push({ id: M.id(), at: Date.now(), del: false, name: x.title || 'اشتراك', amt: o.amt, cur: x.cur, place: x.place, every: 1, next: x.date, day: x.day, off: false });
        else d.ops.push(M.op(Object.assign(o, x.mk === 'fx' ? { type: 'fx', to: x.to, cur2: 'ILS', amt2: cents(x.amount * x.rate) } : x.mk === 'move' ? { type: 'move', to: x.to } : x.mk === 'income' ? { type: 'income', cat: 'work' } : { type: 'expense', cat: M.guess(x.title) })));
      }));
      if (err) { say(err); return null; }
    }
    L.forEach((x) => {
      if (x.kind === 'habit') S.addHabit({ title: x.title, from: x.date > U.now ? U.now : x.date, repeat: x.repeat });
      if (x.kind === 'task') S.addTask({ title: x.title, date: x.date, time: x.time, part: x.part, anchor: x.anchor, repeat: x.repeat, important: x.important });
    });
    return () => { S.restore(snap); if (mon.length) M.restore(msnap); };
  }

  // مهمة انكتبت بلا موعد ودخلت اليوم: نعرض نقلها إلى «في بالي»
  const later = (x) => { if (!x.free || x.date !== U.now) return null; const id = S.data.tasks[S.data.tasks.length - 1].id; return { t: 'خلّيها في بالي', fn: () => A.tomind({ id }) }; };

  /* النوافذ */
  function open(html) { sheet.innerHTML = `<form method="dialog" class="col">${html}</form>`; sheet.on = {}; if (!sheet.open) { sheet.tabIndex = -1; sheet.showModal(); sheet.focus({ preventScroll: true }); } }
  const pick = (list, cur, name) => `<div class="chips" data-g="${name}">${list.map(([v, t]) => `<button type="button" class="pill" data-v="${v}" aria-pressed="${Array.isArray(cur) ? cur.includes(v) : cur === v}">${t}</button>`).join('')}</div>`;
  const top = (t) => `<div class="row"><h2 class="h">${t}</h2><button type="button" class="link" data-x="close">إغلاق</button></div>`;
  const WDS = () => Array.from({ length: 7 }, (_, i) => { const d = (i + S.data.set.week) % 7; return [d, C.DAYS[d].slice(2)]; });
  const daysField = (r) => `<div class="field" data-days ${r && r.type === 'weekly' ? '' : 'hidden'}>أي أيام؟${pick(WDS(), r && r.type === 'weekly' ? r.days : [], 'days')}</div>`;
  const getDays = () => [...sheet.querySelectorAll('[data-g=days] [aria-pressed=true]')].map((b) => +b.dataset.v);

  function editTask(id, iso) {
    const t = S.task(id); if (!t) return;
    const r = t.repeat, keep = t.anchor || t.part;
    open(`${top('تعديل المهمة')}<label class="field">المهمة<input name="title" required maxlength="300" value="${esc(t.title)}"></label>
<label class="field">${r ? 'تبدأ من' : 'التاريخ'}<input name="date" type="date" required value="${t.date}"></label>
<label class="field">الساعة${keep ? ` (الآن: ${S.when(t)})` : ''}<input name="time" type="time" value="${t.time || ''}"></label>
<label class="field">التكرار<select name="rep">${[['', 'ما بتتكرر'], ['daily', 'كل يوم'], ['weekly', 'كل أسبوع'], ['monthly', 'كل شهر بنفس اليوم']].map(([v, x]) => `<option value="${v}" ${(r ? r.type : '') === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${daysField(r)}
${pick([['imp', 'موعد مهم']], t.important ? 'imp' : '', 'imp')}${r || t.done[t.date] ? '' : '<button type="button" class="pill" data-x="mind">خلّيها في بالي، بلا موعد</button>'}
<button class="cta" value="ok">حفظ</button><div class="row">${r ? '<button type="button" class="link danger" data-x="skip">احذفي هاليوم بس</button>' : '<span></span>'}<button type="button" class="link danger" data-x="del">${r ? 'احذفي كل التكرار' : 'حذف المهمة'}</button></div>`);
    sheet.on = {
      ok: (f) => {
        const title = f.title.value.trim(), date = f.date.value, rep = f.rep.value, snap = S.snapshot(); if (!title || !date) return false;
        const days = getDays();
        const nr = rep === 'daily' ? { type: 'daily' } : rep === 'weekly' ? { type: 'weekly', days: days.length ? days : [C.dow(date)] } : rep === 'monthly' ? { type: 'monthly', day: r && r.type === 'monthly' && t.date === date ? r.day : C.parts(date).d } : null;
        if (!nr && !r && t.done[t.date] && date !== t.date) t.done = { [date]: true };
        Object.assign(t, { title, date, repeat: nr, important: !!sheet.querySelector('[data-g=imp] [aria-pressed=true]') });
        if ((t.time || '') !== f.time.value.slice(0, 5)) t.ord = {}; // وقت جديد: ترجع لمكانها حسب الوقت
        if (f.time.value) Object.assign(t, { time: f.time.value.slice(0, 5), anchor: null, part: null }); else t.time = null;
        S.touch(t); commit('انحفظ التعديل', snap);
      },
      mind: () => A.tomind({ id }),
      skip: () => { const snap = S.snapshot(); t.skip[iso] = true; S.touch(t); commit('انحذفت من هاليوم', snap); },
      del: () => { const snap = S.snapshot(); t.del = true; S.touch(t); commit('انحذفت المهمة', snap); }
    };
  }
  function editHabit(id) {
    const h = id ? S.habit(id) : null, off = h && S.stopped(h), kept = h && S.habitDone(h, ''), r = h ? h.repeat : { type: 'daily' }, iso = U.sel > U.now ? U.now : U.sel, on = h && !off && iso >= h.from && P.hits(r, iso);
    open(`${top(h ? 'تعديل العادة' : 'عادة جديدة')}<label class="field">العادة<input name="title" required maxlength="80" placeholder="أمشي نص ساعة" value="${h ? esc(h.title) : ''}"></label>
<label class="field">كل إيمتى<select name="rep"><option value="daily">كل يوم</option><option value="weekly" ${r.type === 'weekly' ? 'selected' : ''}>أيام محددة</option></select></label>${daysField(r)}
<button class="cta" value="ok">حفظ</button>${h ? `<div class="row">${on ? `<button type="button" class="link" data-x="rest">${h.log[iso] === 'rest' ? 'إلغاء الراحة' : (iso === U.now ? 'اليوم' : dayTitle(iso)) + ' راحة'}</button>` : '<span></span>'}${off ? '<button type="button" class="link" data-x="on">رجّعيها لأيامي</button>' : `<button type="button" class="link danger" data-x="off">إيقاف العادة</button>`}</div>${kept ? '<p class="s">الإيقاف بيخفيها من يومك، وإنجازها بيضل بالسجل.</p>' : '<button type="button" class="link danger" data-x="del">حذف، لأنها بدون إنجاز</button>'}` : ''}`);
    sheet.on = {
      ok: (f) => {
        const title = f.title.value.trim(); if (!title) return false;
        const days = getDays(), rep = f.rep.value === 'weekly' && days.length && days.length < 7 ? { type: 'weekly', days } : { type: 'daily' }, snap = S.snapshot();
        if (h) { h.title = title; h.repeat = rep; S.touch(h); } else S.addHabit({ title, from: iso, repeat: rep });
        commit(h ? 'انحفظ التعديل' : 'انضافت العادة', snap);
      },
      rest: () => { const snap = S.snapshot(); if (h.log[iso] === 'rest') delete h.log[iso]; else h.log[iso] = 'rest'; S.touch(h); commit('يوم الراحة ما بيكسر السلسلة', snap); },
      off: () => { const snap = S.snapshot(); S.stop(h, U.now); commit('توقفت العادة، وإنجازها محفوظ بالسجل', snap); },
      on: () => { const snap = S.snapshot(); S.resume(h, U.now); commit('رجعت العادة لأيامك', snap); },
      del: () => { const snap = S.snapshot(); h.del = true; S.touch(h); commit('انحذفت العادة', snap); }
    };
  }
  function listHabits() {
    open(`${top('عاداتي')}${S.habits().sort((a, b) => S.stopped(a) - S.stopped(b)).map((h) => `<button type="button" class="row" data-x="h:${esc(h.id)}" style="min-height:52px;text-align:right"><span class="t ${h.color}">${I(h.icon)}</span><span class="grow">${esc(h.title)}<br><span class="s">${S.stopped(h) ? 'متوقفة' : repText(h.repeat)}</span></span>${I('next', 16, 2)}</button>`).join('')}`);
    sheet.on = {};
  }
  function jump() {
    const v = cal(); let y = C.parts(U.sel).y;
    if (v === 'day' || v === 'week') {
      open(`${top('اختاري التاريخ')}<label class="field">التاريخ<input name="d" type="date" required value="${U.sel}"></label><button class="cta" value="ok">افتحي</button>`);
      sheet.on = { ok: (f) => { if (!f.d.value) return false; U.sel = f.d.value; render(); } };
      return;
    }
    const draw = () => {
      const body = v === 'month' ? `<div class="mpick">${C.MONTHS.map((m, i) => `<button type="button" class="pill" data-x="m:${i + 1}" aria-pressed="${y === C.parts(U.sel).y && i + 1 === C.parts(U.sel).m}">${m}</button>`).join('')}</div>` : `<button type="button" class="cta" data-x="y">افتحي ${y}</button>`;
      const h = `${top(v === 'month' ? 'اختاري الشهر' : 'اختاري السنة')}<div class="row"><button type="button" class="r" data-x="-1" aria-label="السنة السابقة">${I('prev', 18, 2)}</button><b style="font-size:24px">${y}</b><button type="button" class="r" data-x="1" aria-label="السنة التالية">${I('next', 18, 2)}</button></div>${body}`;
      if (sheet.open) sheet.firstElementChild.innerHTML = h; else open(h);
    };
    const set = (m) => { U.sel = C.make(y, m, Math.min(C.parts(U.sel).d, C.daysIn(y, m))); sheet.close(); render(); };
    draw();
    sheet.on = { stay: { '-1': () => { y--; draw(); }, 1: () => { y++; draw(); } }, y: () => set(C.parts(U.sel).m), m: (m) => set(+m) };
  }
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) { const b = sheet.getBoundingClientRect(); if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right) sheet.close(); return; }
    const g = e.target.closest('[data-g] button');
    if (g) { g.setAttribute('aria-pressed', g.getAttribute('aria-pressed') !== 'true'); return; }
    const x = e.target.closest('[data-x]'); if (!x) return;
    const [k, a] = x.dataset.x.split(':');
    if (k === 'close') return sheet.close();
    if (sheet.on.stay && sheet.on.stay[k]) return sheet.on.stay[k]();
    sheet.close();
    if (k === 'h') return editHabit(a);
    if (sheet.on[k]) sheet.on[k](a);
  });
  sheet.addEventListener('change', (e) => { if (e.target.name === 'rep') { const d = sheet.querySelector('[data-days]'); if (d) d.hidden = e.target.value !== 'weekly'; } if (sheet.on.change) sheet.on.change(e.target, e.target.form.elements); });
  sheet.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.elements, on = sheet.on.ok; if (on && on(f) === false) return; sheet.close(); });

  /* الأوامر */
  const step = (n) => { const v = cal(); U.sel = v === 'day' ? C.add(U.sel, n) : v === 'week' ? C.add(U.sel, 7 * n) : C.addMonths(U.sel, v === 'month' ? n : 12 * n); U.chart = null; render(); };
  const move = (L) => { const snap = S.snapshot(); L.forEach((t) => S.toDay(t, U.now)); commit(L.length > 1 ? 'انتقلت المهام لليوم' : 'انتقلت لليوم', snap); };
  const F = {};
  const A = {
    go: (d) => go(d.v), jump, hedit: (d) => editHabit(d.id), step: (d) => step(+d.n), today: () => { U.sel = U.now; render(); },
    sel: (d) => { U.sel = d.d; render(); }, open: (d) => { U.sel = d.d; if (wide()) render(); else go('day'); },
    openmonth: (d) => { U.sel = C.make(C.parts(U.sel).y, +d.m, Math.min(C.parts(U.sel).d, C.daysIn(C.parts(U.sel).y, +d.m))); go('month'); },
    chart: (d) => { U.chart = +d.m; render(); },
    done: (d) => { if (d.id.startsWith('c|')) return App.session(d.id.slice(2), d.d); const t = S.task(d.id); if (t.done[d.d]) delete t.done[d.d]; else { t.done[d.d] = true; U.fx = { k: t.id, s: t.id + '|' + d.d }; } S.touch(t); commit(App.goalDone(t, !!t.done[d.d])); },
    edit: (d) => (d.id.startsWith('c|') ? App.editSession(d.id.slice(2), d.d) : editTask(d.id, d.d)), move: (d) => move([S.task(d.id)]), moveall: () => move(S.late(U.now)),
    // ضغطة: تم، والثانية: راحة، والثالثة: فارغة
    habit: (d) => { const h = S.habit(d.id), snap = S.snapshot(), v = h.log[d.d]; if (v === 'rest') delete h.log[d.d]; else h.log[d.d] = v ? 'rest' : 'done'; S.touch(h); if (v === 'done') commit('راحة. السلسلة ما بتنكسر', snap); else commit(); },
    habits: listHabits, newhabit: () => editHabit(),
    kind: (d) => { U.pick[d.i] = Object.assign({}, U.pick[d.i], { kind: d.k }); render(); },
    mkind: (d) => { U.pick[d.i] = Object.assign({}, U.pick[d.i], { mk: d.k }); render(); }, mplace: (d) => { U.pick[d.i] = Object.assign({}, U.pick[d.i], { place: d.k }); render(); },
    ampm: (d) => { U.pick[d.i] = Object.assign({}, U.pick[d.i], { pm: d.pm === '1' }); render(); },
saveall: () => {
      const L = items(), real = L.filter((x) => !(noMoney && x.kind === 'money')), undo = store(real), more = real.length === 1 ? later(real[0]) : null, one = real.length === 1 && real[0].kind === 'task' ? real[0].date : null;
      if (!undo) return;
      U.text = U.text.split('\n').filter((l) => l.trim()).filter((l, i) => noMoney && L[i].kind === 'money').join('\n'); U.pick = {};
      if (one) U.sel = one;
      if (!U.text) { U.view = one ? 'day' : U.back; scrollTo(0, 0); }
      commit(U.text ? 'انحفظ الباقي. المصاريف بتنحفظ من الآيفون' : real.length > 1 ? 'انحفظوا كلهم' : more ? 'انضافت لليوم' : 'انحفظت', undo, more);
    },
    hijri: (d) => { S.data.set.hijri = Math.max(-1, Math.min(1, S.data.set.hijri + +d.n)); commit(); },
    export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.snapshot()], { type: 'application/json' })); a.download = `planner-backup-${U.now}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    import: () => document.getElementById('file').click()
  };
  app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset, b); });
  app.addEventListener('input', (e) => {
    if (e.target.id === 'q') U.draft = e.target.value;
    if (e.target.id === 'txt') { U.text = e.target.value; U.pick = {}; document.getElementById('review').innerHTML = review(); }
  });
  app.addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target.dataset.f; if (f !== 'quick') { F[f](e.target.elements, e.target); return; }
    const v = e.target.q.value.trim(); if (!v) return;
    const x = P.parseLine(v, { today: U.now, base: U.sel });
    U.draft = '';
    if (x.kind === 'money' || x.ask || !x.title || x.repeat) { U.text = v; go('add'); return; }
    const undo = store([x]); const more = later(x); commit(more ? 'انضافت لليوم' : x.date === U.sel ? 'انضافت' : 'انضافت ليوم ' + dayTitle(x.date), undo, more);
  });
  app.addEventListener('change', (e) => {
    const k = e.target.dataset.s, s = S.data.set;
    if (k) { s[k] = k === 'week' || k === 'bef' ? +e.target.value : e.target.value; return commit(); }
    if (e.target.id === 'file' && e.target.files[0]) {
      const r = new FileReader(), snap = S.snapshot();
      r.onload = () => { try { S.import(r.result); say('رجعت النسخة', snap); } catch (x) { say('هذا الملف مش نسخة صحيحة. بياناتك ما تغيّرت'); } render(); };
      r.readAsText(e.target.files[0]);
    }
  });
  // السحب للتنقل: لليمين التالي ولليسار السابق، مثل قلب صفحة عربية
  let sx = null, sy;
  app.addEventListener('touchstart', (e) => { sx = !isCal() || e.touches.length > 1 || e.target.closest('input,textarea') ? null : e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  app.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2.5 * Math.abs(dy)) step(dx > 0 ? 1 : -1); }, { passive: true });

  function tick() {
    const t = C.today(), n = t !== U.now;
    if (n) { if (U.sel === U.now) U.sel = t; U.now = t; }
    const f = document.activeElement;
    if (!sheet.open && !(f && /INPUT|TEXTAREA|SELECT/.test(f.tagName))) render();
  }
  setInterval(tick, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  matchMedia('(min-width:1000px)').addEventListener('change', render);
  const App = window.App = { arrive: {}, C, S, M, U, V, A, F, I, btn, esc, gear, plain, open, top, sheet, say, commit, render, go, dayTitle, when, noMoney, quiet: () => { clearTimeout(tt); toast.innerHTML = ''; } };
  App.start = () => {
  S.load(); M.load(); window.Sync.start(); render();
  if (S.broken || M.broken) say('في بيانات تالفة على الجهاز. حفظت نسخة منها وبدأت من جديد');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  };
})();
