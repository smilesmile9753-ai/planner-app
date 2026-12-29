/* «في بالي»: ما ليس له موعد. والمهام الفائتة، لأن قرارها واحد: يوم أو بال */
(function () {
  const X = window.App, { C, S, U, V, A, F, I, btn, esc, plain, open, top, sheet, commit, render, go, dayTitle, when } = X;
  const change = (fn, msg) => { const snap = S.snapshot(); fn(); commit(msg, snap); };
  const chip = (act, t, id, dark, extra) => btn(act, t, 'pill' + (dark ? ' dark' : ''), `data-id="${esc(id)}" ${extra || ''}`);

  X.mindRow = () => { const n = S.minds().length; return btn('mopen', `<span class="t am">${I('bulb')}</span><span class="grow">في بالي</span>${n ? `<span class="s">${n}</span>` : ''}${I('next', 16, 2)}`, 'g mrow', `aria-label="في بالي، ${n}"`); };
  X.late = () => {
    const L = S.late(U.now), few = U.lateAll ? L : L.slice(0, 5); if (!L.length) return '';
    return `<section class="g box"><div class="row"><h2 class="h">باقي من قبل</h2>${L.length > 1 ? btn('moveall', `انقلي الكل لليوم (${L.length})`, 'link') : ''}</div>${few.map((t) => `<div class="mi">${btn('edit', `<span class="grow">${esc(t.title)}<br><span class="s">من ${when(t.date)}</span></span>`, 'open', `data-id="${esc(t.id)}" data-d="${t.date}"`)}<div class="chips">${chip('move', 'لليوم', t.id, true)}${chip('tdate', 'أحدد تاريخ', t.id)}${chip('tomind', 'في بالي', t.id)}</div></div>`).join('')}${L.length > few.length ? btn('lateall', `عرض الباقي (${L.length - few.length})`, 'link') : ''}</section>`;
  };
  V.mind = () => {
    const L = S.minds();
    return `${plain('في بالي', 'day')}<p class="s" style="padding:0 6px">أفكار ومهام بلا موعد. ما بتنحسب عليكِ لحد ما تختاري لها يوم.</p><form class="g quick" data-f="mind"><span style="color:var(--vi);display:flex">${I('pen', 20)}</span><input id="mq" name="q" type="text" maxlength="300" autocomplete="off" enterkeyhint="done" aria-label="إضافة إلى في بالي" placeholder="شو في بالك؟" value="${esc(U.mdraft || '')}"><button class="r" type="submit" aria-label="إضافة">${I('next', 18, 2)}</button></form>${L.length ? `<section class="g box">${L.map((t) => { const on = U.mid === t.id; return `<div class="mi">${btn('mpick', `<span class="grow">${esc(t.title)}</span>${t.gid ? `<span class="s" style="display:flex" title="من أهدافك">${I('goal', 16)}</span>` : ''}<span class="turn">${I('next', 16, 2)}</span>`, 'open', `data-id="${esc(t.id)}" aria-expanded="${on}"`)}${on ? `<div class="chips">${chip('mday', 'لليوم', t.id, true, 'data-n="0"')}${chip('mday', 'بكرا', t.id, false, 'data-n="1"')}${chip('tdate', 'يوم ثاني', t.id)}${chip('medit1', 'تعديل', t.id)}</div>` : ''}</div>`; }).join('')}</section>` : '<section class="g box" style="padding-bottom:16px"><p class="s">ما في شي في بالك هلأ. اكتبي أي فكرة فوق.</p></section>'}`;
  };

  A.mopen = () => { U.mid = null; go('mind'); };
  A.mpick = (d) => { U.mid = U.mid === d.id ? null : d.id; render(); };
  A.lateall = () => { U.lateAll = true; render(); };
  A.tomind = (d) => { const t = S.task(d.id); if (t && !t.repeat) change(() => S.toMind(t), 'صارت في بالي'); };
  const put = (id, iso) => { const t = S.task(id); if (t) change(() => S.toDay(t, iso), 'انتقلت ' + (iso === U.now ? 'لليوم' : iso === C.add(U.now, 1) ? 'لبكرا' : 'ليوم ' + dayTitle(iso))); };
  A.mday = (d) => put(d.id, C.add(U.now, +d.n));
  A.tdate = (d) => {
    const t = S.task(d.id); if (!t) return;
    open(`${top('لأي يوم؟')}<p>${esc(t.title)}</p><label class="field">التاريخ<input name="date" type="date" required min="${U.now}" value="${C.add(U.now, 1)}"></label><button class="cta" value="ok">حفظ</button>`);
    sheet.on = { ok: (f) => { if (!f.date.value || f.date.value < U.now) return false; put(t.id, f.date.value); } };
  };
  A.medit1 = (d) => {
    const t = S.task(d.id); if (!t) return;
    open(`${top('تعديل')}<label class="field">شو في بالك؟<input name="title" required maxlength="300" value="${esc(t.title)}"></label><button class="cta" value="ok">حفظ</button><button type="button" class="link danger" data-x="del">حذف</button>`);
    sheet.on = { ok: (f) => { const v = f.title.value.trim(); if (!v) return false; change(() => { t.title = v; S.touch(t); }, 'انحفظ التعديل'); }, del: () => change(() => { t.del = true; S.touch(t); }, 'انحذفت') };
  };
  F.mind = (f) => { const v = f.q.value.trim(); if (!v) return; U.mdraft = ''; change(() => S.addTask({ title: v, date: U.now, mind: true }), 'صارت في بالي'); const i = document.getElementById('mq'); if (i) i.focus(); };
  document.getElementById('app').addEventListener('input', (e) => { if (e.target.id === 'mq') U.mdraft = e.target.value; });
})();
