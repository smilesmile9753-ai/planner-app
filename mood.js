/* «كيفك اليوم؟»: وجه واحد لكل يوم وسطر اختياري. السجل اليومي معرّفه التاريخ، فيندمج بين الأجهزة */
(function () {
  const X = window.App, { S, U, A, I, btn, esc, top, sheet, commit, open, dayTitle } = X;
  // الرقم المحفوظ ثابت: 1 رائعة … 5 زعلانة
  const M = [['رائعة', '#FFC46B', 'M20 36q8 11 16 0z'], ['منيحة', '#F7A8C4', 'M20 36q8 8 16 0'], ['عادي', '#B9A2F7', 'M21 38h14'], ['تعبانة', '#8FA8F2', 'M21 40q7-6 14 0'], ['زعلانة', '#6F7BD8', 'M20 42q8-10 16 0']];
  const face = (v, s) => { const m = M[v - 1]; return `<svg class="fc" width="${s}" height="${s}" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="${m[1]}"/>${s > 24 ? '<circle cx="28" cy="22" r="20" fill="#fff" fill-opacity=".16"/><circle cx="14.500" cy="32" r="3.400" fill="#fff" fill-opacity=".35"/><circle cx="41.500" cy="32" r="3.400" fill="#fff" fill-opacity=".35"/>' : ''}<circle cx="20" cy="25" r="${s > 24 ? 2.7 : 3.6}" fill="#251C54"/><circle cx="36" cy="25" r="${s > 24 ? 2.7 : 3.6}" fill="#251C54"/><path d="${m[2]}" fill="${v === 1 ? '#251C54' : 'none'}" stroke="#251C54" stroke-width="${s > 24 ? 2.6 : 4}" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
  const get = (iso) => S.all('mood').find((x) => x.id === iso);
  const say = (v, iso) => (iso === U.now ? 'اليوم ' : 'كنتِ ') + (v === 3 ? 'عادي' : (iso === U.now ? 'أنا ' : '') + M[v - 1][0]);
  const put = (iso, v, t, msg) => {
    const snap = S.snapshot(); let x = S.data.mood.find((y) => y.id === iso);
    if (!x) { x = { id: iso, at: 0, del: false, v, t: '' }; S.data.mood.push(x); }
    x.del = !v; if (v) x.v = v; x.t = v ? t : ''; S.touch(x); commit(msg, snap);
  };

  // آخر بطاقة في اليوم. لا تظهر للأيام الجاية. brief لصفحة الشهر: المكتوب فقط، بلا سؤال ولا سطر فارغ
  X.mood = (iso, brief) => {
    if (iso > U.now) return ''; const x = get(iso);
    if (!x && brief) return '';
    if (!x) return `<section class="g box moods"><h2 class="h">${iso === U.now ? 'كيفك اليوم؟' : 'كيف كان يومك؟'}</h2><div class="fcs">${M.map((m, i) => btn('mood', face(i + 1, 48) + m[0], '', `data-d="${iso}" data-v="${i + 1}"`)).join('')}</div></section>`;
    return btn('moodedit', `${face(x.v, 48)}<span class="grow"><b>${say(x.v, iso)}</b>${x.t || !brief ? `<span class="s">${x.t ? esc(x.t) : 'اكتبي سطر عن يومك، إذا حابة'}</span>` : ''}</span>${I('pen', 18)}`, 'g box moodrow', `data-d="${iso}"`);
  };
  X.moodDay = (iso) => { const x = get(iso); return x ? face(x.v, 18) : ''; };
  X.moodIn = (ym) => S.all('mood').some((x) => x.id.startsWith(ym));
  X.moodWord = (iso) => { const x = get(iso); return x ? '، ' + M[x.v - 1][0] : ''; };

  A.mood = (d) => put(d.d, +d.v, '', 'انحفظ');
  A.moodedit = (d) => {
    const x = get(d.d); if (!x) return;
    open(`${top(d.d === U.now ? 'كيفك اليوم؟' : dayTitle(d.d))}<div class="fcs" role="radiogroup" aria-label="المزاج">${M.map((m, i) => `<label><input type="radio" name="v" value="${i + 1}" ${x.v === i + 1 ? 'checked' : ''}>${face(i + 1, 48)}${m[0]}</label>`).join('')}</div><label class="field">سطر عن يومك (اختياري)<input name="t" maxlength="300" value="${esc(x.t)}"></label><button class="cta" value="ok">حفظ</button><button type="button" class="link danger" data-x="del">حذف</button>`);
    sheet.on = { ok: (f) => put(d.d, +f.v.value, f.t.value.trim(), 'انحفظ'), del: () => put(d.d, 0, '', 'انحذف') };
  };
})();
