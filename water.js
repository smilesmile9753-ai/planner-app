/* الماء: كاس يتعبى بالمل، وإشعارات بأوقات تختارها. سجل اليوم معرّفه التاريخ، فينجمع بين الأجهزة */
(function () {
  const X = window.App, { C, S, U, A, I, btn, open, top, sheet, say, commit } = X;
  const TIMES = ['10:00', '13:00', '16:00', '19:00'], DAYS = 7, MAX = 8;
  const cfg = () => { const s = S.data.set; return { goal: s.wg || 900, step: s.ws || 150, times: s.wt || TIMES, on: s.wn !== false }; };
  // الهدف مقسوم على عدد المرات، والأخيرة تأخذ الباقي
  const parts = (goal, n) => { const b = Math.round(goal / n / 5) * 5; return Array.from({ length: n }, (_, i) => (i < n - 1 ? b : goal - b * (n - 1))); };
  const marks = (w) => { let t = 0; return parts(w.goal, w.times.length).map((p) => (t += p)); };
  const day = (iso) => S.all('water').find((x) => x.id === iso);
  const sum = (iso) => { const x = day(iso); return x ? Object.values(x.log).reduce((a, b) => a + b, 0) : 0; };
  const ml = (n) => `${n} مل`, CUP = 'M102 22H218L209 184Q207 206 185 206H135Q113 206 111 184Z';

  let was = null; // مستوى الماء قبل آخر ضغطة، للحركة فقط
  X.water = () => {
    const w = cfg(), s = sum(U.now), y = (v) => Math.round(160 * (1 - Math.min(1, v / w.goal))), x = day(U.now), full = s >= w.goal, from = was; was = null;
    return `<section class="g box water"><div class="row"><h2 class="h">الماء</h2><span class="s">هدفك ${ml(w.goal)}</span></div><svg viewBox="76 12 220 206" role="img" aria-label="كاس فيه ${s} من ${ml(w.goal)}"><defs><clipPath id="cup"><path d="${CUP}"/></clipPath></defs><path d="${CUP}" fill="#fff" fill-opacity=".6"/><g clip-path="url(#cup)"><g class="lv${from === null ? '' : ' go'}" style="--a:${y(from === null ? s : from)}px;--b:${y(s)}px"><path d="M60 46Q85 40 110 46T160 46T210 46T260 46V230H60Z" fill="#8CC8F8"/><path d="M60 54Q85 48 110 54T160 54T210 54T260 54V230H60Z" fill="#5AA6EA"/><circle cx="142" cy="92" r="4" fill="#CFE8FF"/><circle cx="178" cy="74" r="3" fill="#CFE8FF"/><circle cx="170" cy="116" r="5" fill="#CFE8FF"/></g></g><path d="M116 40 123 168" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><path d="${CUP}" fill="none" stroke="#6A41EE" stroke-width="5" stroke-linejoin="round"/>${marks(w).map((v) => { const k = 206 - 160 * v / w.goal, on = s >= v; return `<path d="M230 ${k}H244" stroke="${on ? '#5A34E0' : '#8E88B5'}" stroke-width="3" stroke-linecap="round"/><text x="251" y="${k + 5}" direction="ltr" text-anchor="start" font-size="13" font-weight="${on ? 600 : 400}" fill="${on ? '#5A34E0' : '#504B75'}">${v}</text>`; }).join('')}</svg><p class="tot"><b>${ml(s)}</b><span class="s">${full ? 'وصلتِ هدفك اليوم' : 'باقي ' + ml(w.goal - s)}</span></p><div class="row wpm">${btn('wsub', '−', 'pill', `aria-label="نقصي ${ml(w.step)}"${s ? '' : ' disabled'}`)}<span class="s">${ml(w.step)}</span>${btn('wadd', '+', 'pill vio', `aria-label="ضيفي ${ml(w.step)}"`)}</div></section>`;
  };
  // سطر سريع تحت مهام اليوم. الضغط عليه ينزل للكاس الكبير. يُرسم قبل الكاس، فلا يمسح was
  X.waterRow = () => {
    const w = cfg(), s = sum(U.now), y = (v) => Math.round(160 * (1 - Math.min(1, v / w.goal))), full = s >= w.goal, from = was === null ? s : was, pc = (v) => Math.min(100, v / w.goal * 100).toFixed(1) + '%';
    return `<section class="g wrow">${btn('wgo', `<svg width="38" height="44" viewBox="96 14 128 200" aria-hidden="true"><defs><clipPath id="cup1"><path d="${CUP}"/></clipPath></defs><path d="${CUP}" fill="#fff"/><g clip-path="url(#cup1)"><path class="lv${was === null ? '' : ' go'}" style="--a:${y(from)}px;--b:${y(s)}px" d="M96 46H224V230H96Z" fill="#5AA6EA"/></g><path d="${CUP}" fill="none" stroke="#6A41EE" stroke-width="10" stroke-linejoin="round"/></svg><span class="grow"><span class="row"><b>الماء</b><span class="s">${full ? 'وصلتِ هدفك، ' + ml(s) : `${s} من ${ml(w.goal)}`}</span></span><span class="track"><i class="${was === null ? '' : 'go'}" style="--a:${pc(from)};width:${pc(s)};--c:#5AA6EA"></i></span></span>`, 'open', `aria-label="الماء، ${s} من ${ml(w.goal)}. افتحي الكاس"`)}${btn('wadd', I('plus', 22, 2.4), 'r vio', `data-k="row" aria-label="ضيفي ${ml(w.step)}"`)}</section>`;
  };
  const show = (q) => { const e = document.querySelector(q); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' }); };
  A.wgo = () => show('.water');
  // من إشعار الماء: شاشة اليوم عند السطر
  X.arrive.water = () => { U.sel = U.now; X.go('day'); show('.wrow'); };
  const edit = (fn) => { let x = S.data.water.find((y) => y.id === U.now); if (!x) { x = { id: U.now, at: 0, del: false, log: {} }; S.data.water.push(x); } if (x.del) { x.del = false; x.log = {}; } was = sum(U.now); fn(x.log); S.touch(x); };
  A.wadd = () => { const { goal: g, step } = cfg(), a = sum(U.now); edit((L) => { L[S.id()] = step; }); commit(a < g && sum(U.now) >= g ? 'وصلتِ هدف الماء اليوم' : ''); };
  // النقص يبدأ من آخر شربة. المعرّف يبدأ بالوقت، فآخرها هو الأكبر
  A.wsub = () => { if (!sum(U.now)) return; edit((L) => { let n = cfg().step; for (const k of Object.keys(L).sort().reverse()) { if (!n) break; const v = Math.min(n, L[k]); n -= v; if (L[k] > v) L[k] -= v; else delete L[k]; } }); commit(); };

  /* الإعدادات */
  const times = (n) => (n === 1 ? 'مرة باليوم' : n === 2 ? 'مرتين باليوم' : n + ' مرات باليوم');
  X.waterSet = () => {
    const w = cfg(), p = parts(w.goal, w.times.length);
    return `<section class="g box"><h2 class="h">الماء</h2><div class="row set"><span>الهدف اليومي</span><span class="row" style="gap:4px">${btn('wgoal', '−', 'r pill', 'data-n="-100" aria-label="تقليل الهدف" style="padding:0;font-size:20px"')}<span style="min-width:78px;text-align:center;font-weight:500">${ml(w.goal)}</span>${btn('wgoal', I('plus', 16, 2.2), 'r pill', 'data-n="100" aria-label="زيادة الهدف" style="padding:0"')}</span></div><div class="row set"><span>كل ضغطة</span><span class="row" style="gap:4px">${btn('wstep', '−', 'r pill', 'data-n="-50" aria-label="كمية أقل" style="padding:0;font-size:20px"')}<span style="min-width:78px;text-align:center;font-weight:500">${ml(w.step)}</span>${btn('wstep', I('plus', 16, 2.2), 'r pill', 'data-n="50" aria-label="كمية أكثر" style="padding:0"')}</span></div><div class="row set"><span>إشعارات الماء<br><span class="s">${w.on ? times(w.times.length) : 'متوقفة'}</span></span>${btn('wsw', w.on ? 'شغّالة' : 'متوقفة', 'pill', `aria-pressed="${w.on}"`)}</div>${w.on ? `${X.alertsOn() ? '' : '<p class="s" style="padding-bottom:6px">حتى توصلك على هذا الجهاز، شغّلي التنبيهات من فوق.</p>'}${w.times.map((t, i) => btn('wtime', `<span class="grow">${C.clock(C.mins(t))}</span><span class="s">${ml(p[i])}</span>${I('pen', 18)}`, 'li', `data-i="${i}" aria-label="تعديل وقت ${C.clock(C.mins(t))}"`)).join('')}${w.times.length < MAX ? btn('wtime', '+ وقت جديد', 'link') : ''}` : ''}</section>`;
  };
  A.wgoal = (d) => { S.data.set.wg = Math.max(300, Math.min(3000, cfg().goal + +d.n)); commit(); };
  A.wstep = (d) => { S.data.set.ws = Math.max(50, Math.min(1000, cfg().step + +d.n)); commit(); };
  A.wsw = () => { S.data.set.wn = !cfg().on; commit(); };
  A.wtime = (d) => {
    const L = cfg().times.slice(), i = d.i === undefined ? -1 : +d.i;
    const put = (M, msg) => { const snap = S.snapshot(); S.data.set.wt = M.sort(); commit(msg, snap); };
    open(`${top(i < 0 ? 'وقت جديد' : 'وقت الإشعار')}<label class="field">الساعة<input name="t" type="time" required value="${i < 0 ? '' : L[i]}"></label><button class="cta" value="ok">حفظ</button>${i >= 0 && L.length > 1 ? '<button type="button" class="link danger" data-x="del">حذف هالوقت</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const t = f.t.value.slice(0, 5), rest = L.filter((_, k) => k !== i); if (!t) return false; if (rest.includes(t)) { say('هالوقت موجود'); return; } put(rest.concat(t), 'انحفظ الوقت'); },
      del: () => put(L.filter((_, k) => k !== i), 'انحذف الوقت')
    };
  };

  /* الإشعارات: لا يصل إشعار كمية شربتها، ولا بعد الوصول للهدف */
  X.waterPlan = (now, at) => {
    const w = cfg(), out = []; if (!w.on) return out; const p = parts(w.goal, w.times.length), m = marks(w);
    for (let i = 0; i < DAYS; i++) {
      const d = C.add(C.today(), i), s = i ? 0 : sum(d);
      w.times.forEach((t, k) => { if (s < m[k]) out.push({ k: 'water|' + d + '|' + t, at: at(d, C.mins(t)), t: 'وقت الماء', b: `اشربي ${ml(Math.min(p[k], m[k] - s))}. ${i ? 'هدف اليوم ' + ml(w.goal) : 'باقي لهدفك ' + ml(w.goal - s)}` }); });
    }
    return out.filter((x) => x.at > now).sort((a, b) => a.at - b.at);
  };
})();
