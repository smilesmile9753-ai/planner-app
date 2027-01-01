/* المشي: هدف خطوات للشهر كله، والباقي ينقسم كل يوم على الأيام الباقية. الرقم يُكتب باليد */
(function () {
  const X = window.App, { C, S, U, A, F, btn, open, top, sheet, commit } = X;
  const START = 4000, GOOD = 7000, MUCH = 10000;
  const fmt = (n) => n.toLocaleString('en-US'), km = (n) => (n * .00068).toFixed(1), up = (n, k) => Math.max(0, Math.ceil(n / k) * k);
  const num = (v) => { v = String(v).trim().replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[,٬\s]/g, ''); return /^\d+$/.test(v) ? +v : NaN; };
  const many = (n, a, b, c, d) => (n === 1 ? a : n === 2 ? b : n <= 10 ? n + ' ' + c : n + ' ' + d), mins = (n) => many(n, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'), days = (n) => many(n, 'يوم واحد', 'يومين', 'أيام', 'يوم');
  const get = (id) => { const x = S.all('walk').find((y) => y.id === id); return x ? x.n : null; };
  const sum = (ym, to) => S.all('walk').reduce((a, x) => a + (x.id.length > 7 && x.id.startsWith(ym) && (!to || x.id < to) ? x.n : 0), 0);
  const put = (id, n) => { let x = S.data.walk.find((y) => y.id === id); if (!x) { x = { id, at: 0, del: false, n }; S.data.walk.push(x); } x.n = n; x.del = false; S.touch(x); };
  const month = () => { const ym = U.now.slice(0, 7), d = +U.now.slice(8); return { ym, d, name: C.MONTHS[+ym.slice(5) - 1], left: C.daysIn(+ym.slice(0, 4), +ym.slice(5)) - d + 1, before: sum(ym, U.now), goal: get(ym) }; };
  // نفس معدّل الشهر الماضي، أو بداية مناسبة
  const suggest = (m) => { const p = C.addMonths(m.ym + '-01', -1).slice(0, 7), t = sum(p), rate = t ? Math.max(START, t / C.daysIn(+p.slice(0, 4), +p.slice(5))) : START; return up(m.before + Math.min(MUCH, rate) * m.left, 1000); };
  const target = (m, goal) => up((goal - m.before) / m.left, 50);

  const feet = (k) => `<svg viewBox="0 0 320 84" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<g transform="translate(${300 - i * 31} ${i % 2 ? 27 : 55}) rotate(${i % 2 ? -82 : -98})" fill="${i < k ? '#6A41EE' : 'rgba(142,136,181,.34)'}"><ellipse cy="-4" rx="6.500" ry="9"/><ellipse cy="11" rx="4.800" ry="5.500"/></g>`).join('')}</svg>`;
  X.walk = () => {
    const m = month(), head = `<div class="row"><h2 class="h">المشي</h2>${btn('wkgoal', m.goal ? 'هدف الشهر' : 'حطي هدف الشهر', 'link')}</div>`;
    if (!m.goal) return `<section class="g box walk">${head}<p class="s">مجموع خطوات ${m.name}، والتطبيق بيوزعه على الأيام.</p></section>`;
    const s = get(U.now) || 0, raw = target(m, m.goal), T = Math.min(MUCH, raw), all = m.before + s, rest = Math.max(0, m.goal - all), need = T - s, next = m.left > 1 ? Math.min(MUCH, up(rest / (m.left - 1), 50)) : 0; // سقف اليوم 10 آلاف مهما كان الباقي
    const say = !rest ? 'خلصتِ هدف الشهر' : need <= 0 ? 'وصلتِ خطوات اليوم' : `باقي ${fmt(need)}، يعني حوالي ${mins(Math.max(1, Math.round(need / 100)))} مشي`;
    return `<section class="g box walk">${head}${feet(T ? Math.min(10, Math.floor(s / T * 10)) : 10)}<p class="tot"><b>${T ? `${fmt(s)} من ${fmt(T)} خطوة` : `${fmt(s)} خطوة`}</b><span class="s">${say}</span>${s ? `<span class="s">مشيتِ حوالي ${km(s)} كم</span>` : ''}</p><form data-f="walk"><label class="unit"><input name="n" id="walkn" inputmode="numeric" maxlength="7" autocomplete="off" aria-label="مجموع خطواتك اليوم" placeholder="كم مشيتِ اليوم؟"><span>خطوة</span></label><button class="pill vio">سجّلي</button></form><div class="mon"><div class="row"><b style="font-weight:600">${m.name}</b><span class="s">${fmt(all)} من ${fmt(m.goal)}</span></div><div class="track" style="margin:8px 0"><i style="width:${Math.min(100, Math.floor(all / m.goal * 100))}%;--c:#6A41EE"></i></div><div class="row"><span class="s">${!rest ? 'مبروك، كمّلتِ الشهر' : m.left === 1 ? 'اليوم آخر يوم بالشهر' : `من بكرا: ${fmt(next)} باليوم، لـ${days(m.left - 1)}`}</span>${m.d > 1 ? btn('wkday', 'يوم فايت', 'link') : ''}</div>${raw > MUCH ? `<p class="plan low">الباقي كثير على هالأيام. خففي هدف الشهر لـ${fmt(up(m.before + GOOD * m.left, 1000))}، أو امشي على راحتك.</p>` : ''}</div></section>`;
  };
  // الرقم الجديد مجموع اليوم كله، فيحل محل القديم
  F.walk = (f) => {
    const n = num(f.n.value); if (!f.n.value.trim()) return; if (isNaN(n) || n > 100000) return X.say('اكتبي عدد الخطوات، مثل 3200');
    const snap = S.snapshot(), m = month(), T = Math.min(MUCH, target(m, m.goal)), was = get(U.now) || 0; put(U.now, n); commit(n >= T && was < T ? 'وصلتِ خطوات اليوم' : 'انحفظت خطوات اليوم', snap); const i = document.getElementById('walkn'); if (i) i.blur();
  };
  const field = (label, name, v, ph) => `<div class="field">${label}<label class="unit"><input name="${name}" inputmode="numeric" maxlength="9" autocomplete="off" required value="${v}" placeholder="${ph}"><span>خطوة</span></label></div>`;
  A.wkgoal = () => {
    const m = month(), sug = suggest(m);
    open(`${top('هدف خطوات ' + m.name)}${field('مجموع الشهر كله', 'g', m.goal || sug, '124000')}<p class="plan" role="status"></p><button class="cta" value="ok">حفظ</button><p class="s">بينقسم على الأيام الباقية، واليوم الفايت بيتوزع عليها كلها.</p>${m.goal ? '<button type="button" class="link danger" data-x="off">بدون هدف هالشهر</button>' : ''}`);
    const i = sheet.querySelector('[name=g]'), p = sheet.querySelector('.plan');
    const check = () => { const g = num(i.value), bad = !(g >= 1000 && g <= 3100000), t = bad ? 0 : target(m, g); p.className = 'plan' + (bad ? ' bad' : t > MUCH ? ' low' : ''); p.textContent = bad ? 'اكتبي مجموع الشهر، مثل 124000' : !t ? 'مشيتِ هالرقم من قبل' : `بيطلع ${fmt(t)} خطوة باليوم، حوالي ${km(t)} كم${t > MUCH ? `. هاد كثير، جرّبي ${fmt(up(m.before + GOOD * m.left, 1000))}` : ''}`; return bad ? 0 : g; };
    i.oninput = check; i.onfocus = () => i.select(); check();
    const save = (n, msg) => { const snap = S.snapshot(); put(m.ym, n); commit(msg, snap); };
    sheet.on = { ok: () => { const g = check(); if (!g) return false; save(g, 'انحفظ هدف الشهر'); }, off: () => save(0, 'انشال هدف الشهر، وخطواتك محفوظة') };
  };
  A.wkday = () => {
    const m = month(), y = C.add(U.now, -1);
    open(`${top('خطوات يوم فايت')}<label class="field">اليوم<input name="d" type="date" required min="${m.ym}-01" max="${y}" value="${y}"></label>${field('كم مشيتِ؟', 'n', get(y) === null ? '' : get(y), '3200')}<p class="err" role="alert"></p><button class="cta" value="ok">حفظ</button>`);
    sheet.on = {
      change: (el) => { if (el.name === 'd') { const v = get(el.value); sheet.querySelector('[name=n]').value = v === null ? '' : v; } },
      ok: (f) => { const n = num(f.n.value), d = f.d.value, err = isNaN(n) || n > 100000 ? 'اكتبي عدد الخطوات، مثل 3200' : !d || d > y || d < m.ym + '-01' ? 'اختاري يوم فايت من هالشهر' : ''; if (err) { sheet.querySelector('.err').textContent = err; return false; } const snap = S.snapshot(); put(d, n); commit('انحفظت الخطوات', snap); }
    };
  };
})();
