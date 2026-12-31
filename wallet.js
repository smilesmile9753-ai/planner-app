/* شاشات المال والقفل */
(function () {
  const X = window.App, { C, M, U, V, A, F, I, btn, esc, gear, plain, open, top, sheet, say, render, go, when } = X;
  const m = (c, cur, sign) => `<bdi>${M.fmt(c, cur, sign)}</bdi>`;
  const pair = (o, none) => ['USD', 'ILS'].filter((k) => o[k]).map((k) => m(o[k], k)).join('') || `<span class="s">${none || 'ما في'}</span>`;
  const line = (o) => ['USD', 'ILS'].filter((k) => o[k]).map((k) => m(o[k], k)).join(' و') || 'ما في';
  const li = (icon, col, title, sub, val, act, extra) => btn(act, `<span class="t ${col}">${I(icon)}</span><span class="grow">${title}${sub ? `<br><span class="s">${sub}</span>` : ''}</span><span class="v">${val || ''}</span>`, 'li', extra);
  const LOOK = { expense: ['out', 'pi'], income: ['into', 'vi'], move: ['swap', 'bl'], fx: ['swap', 'am'], deposit: ['people', 'bl'], withdraw: ['people', 'pi'], borrow: ['people', 'am'], giveback: ['people', 'vi'], lend: ['out', 'am'], collect: ['into', 'bl'], settle: ['out', 'pi'], open: ['wallet', 'vi'], debt: ['wallet', 'am'] };
  // تنفيذ تغيير مع زر تراجع. يرجع نص الخطأ إن مُنع
  const run = (fn, msg, whole) => { const snap = M.snapshot(), err = M.tx(fn, whole); if (!err) { say(msg, () => M.restore(snap)); render(); } return err; };
  const act = (fn, msg) => { const e = run(fn, msg); if (e) say(e); };
  const fail = (t) => { const e = sheet.querySelector('[data-err]'); if (e) e.textContent = t; return false; };
  const ERR = '<p class="err" data-err role="alert"></p>';
  const sel = (name, list, cur, extra) => `<select name="${name}" ${extra || ''}>${list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const field = (t, inner, attr) => `<label class="field" ${attr || ''}>${t}${inner}</label>`;
  const plainAmt = (c) => (c ? String(c / 100) : '');
  const amount = (v, name) => `<input name="${name || 'amt'}" inputmode="decimal" autocomplete="off" required value="${plainAmt(v)}">`;

  /* القفل: لا يُحفظ الرمز، بل بصمة منه */
  const LK = 'planner.lock.v1';
  let lock = null, unlocked = false, face = false, hiddenAt = 0, picking = 0;
  try { lock = JSON.parse(localStorage.getItem(LK)); } catch (e) { lock = null; }
  const keep = () => { try { if (lock) localStorage.setItem(LK, JSON.stringify(lock)); else localStorage.removeItem(LK); return true; } catch (e) { return false; } };
  const b64 = (b) => btoa(Array.from(new Uint8Array(b), (x) => String.fromCharCode(x)).join('')), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  const latin = (s) => String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const base = (p) => crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const print = async (pin, salt, n) => b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(salt), iterations: n }, await base(pin), 256));
  const setPin = async (pin) => { const salt = b64(rnd(16)), n = 300000, next = { salt, n, hash: await print(pin, salt, n), fails: 0, until: 0, cred: lock ? lock.cred : null }; const old = lock; lock = next; if (!keep()) { lock = old; return false; } return true; };
  const badPin = (a, b) => (!/^\d{4,6}$/.test(a) ? 'الرمز من 4 إلى 6 أرقام' : a !== b ? 'الرمزين مش متطابقين' : '');
  if (window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then((x) => { face = x; }).catch(() => {});
  const relock = () => { if (!unlocked) return; unlocked = false; if (sheet.open && (U.view === 'money' || U.view.startsWith('m-'))) sheet.close(); render(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else { if (hiddenAt && Date.now() - hiddenAt > (Date.now() - picking < 300000 ? 300000 : 60000)) relock(); picking = 0; } }); // اختيار ملف قد يأخذ أكثر من دقيقة

  const pinField = (name, t, auto) => field(t, `<input name="${name}" type="password" inputmode="numeric" pattern="[0-9٠-٩]*" maxlength="6" autocomplete="off" required ${auto ? 'id="' + name + '"' : ''}>`);
  const lockView = () => {
    if (!window.crypto || !crypto.subtle) return `<header class="head"><h1>المال</h1>${gear()}</header><section class="g box" style="padding-bottom:16px"><p>قسم المال بيحتاج يفتح من رابط آمن (https) حتى يشتغل القفل.</p></section>`;
    return `<header class="head"><h1>المال</h1>${gear()}</header>${lock ? `<form class="g lockbox col" data-f="unlock"><span class="t vi">${I('lock')}</span><h2 class="h">اكتبي الرمز السري</h2>${pinField('pin', 'الرمز', true)}<p class="err" data-lerr role="alert"></p><button class="cta">افتحي</button>${lock.cred ? btn('face', 'افتحي بـ Face ID', 'link') : ''}${btn('forgot', 'نسيت الرمز', 'link')}</form>` : `<form class="g lockbox col" data-f="setpin"><span class="t vi">${I('lock')}</span><h2 class="h">اختاري رمز سري للمال</h2><p class="s">من 4 إلى 6 أرقام. بيانات المال بتضل على هذا الجهاز بس، والرمز بيقفل الشاشة عن غيرك.</p>${pinField('pin', 'الرمز', true)}${pinField('pin2', 'الرمز مرة ثانية')}<p class="err" data-lerr role="alert"></p><button class="cta">حفظ الرمز</button></form>`}`;
  };
  const lerr = (t) => { const e = document.querySelector('[data-lerr]'); if (e) e.textContent = t; };
  F.setpin = async (f) => { const a = latin(f.pin.value), e = badPin(a, latin(f.pin2.value)); if (e) return lerr(e); if (!await setPin(a)) return lerr('ما قدرت أحفظ الرمز على الجهاز'); unlocked = true; document.activeElement.blur(); render(); };
  let busy = false;
  F.unlock = async (f) => {
    if (busy) return;
    const left = Math.ceil((lock.until - Date.now()) / 1000); if (left > 0) return lerr(`استني ${left} ثانية وجرّبي مرة ثانية`);
    busy = true; const ok = await print(latin(f.pin.value), lock.salt, lock.n) === lock.hash; busy = false;
    if (ok) { lock.fails = 0; lock.until = 0; keep(); unlocked = true; document.activeElement.blur(); return render(); }
    lock.fails++; if (lock.fails >= 10) lock.until = Date.now() + 300000; else if (lock.fails === 5) lock.until = Date.now() + 30000; keep();
    f.pin.value = ''; lerr(lock.until > Date.now() ? `محاولات كثيرة. استني ${lock.fails >= 10 ? '5 دقايق' : '30 ثانية'}` : 'الرمز غلط');
  };
  A.face = async () => { try { await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: un64(lock.cred), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } }); lock.fails = 0; lock.until = 0; keep(); unlocked = true; render(); } catch (e) { lerr('ما زبط Face ID. اكتبي الرمز'); } };
  A.faceset = async () => {
    if (lock.cred) { lock.cred = null; keep(); say('توقف Face ID'); return render(); }
    try { const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'مخططي' }, user: { id: rnd(16), name: 'planner', displayName: 'مخططي' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, attestation: 'none', timeout: 60000 } }); lock.cred = b64(c.rawId); keep(); say('اشتغل Face ID، والرمز بيضل متاح'); } catch (e) { say('ما اشتغل Face ID على هذا الجهاز'); }
    render();
  };
  const sure = (title, text, yes, fn) => { open(`${top(title)}<p>${text}</p><button type="button" class="link danger" data-x="yes">${yes}</button><button type="button" class="cta" data-x="close">تراجع</button>`); sheet.on = { yes: fn }; };
  A.forgot = () => sure('نسيتِ الرمز؟', 'ما في طريقة لاسترجاعه. لتبدئي برمز جديد لازم تنمسح كل بيانات المال عن هذا الجهاز نهائياً. إذا عندك نسخة احتياطية بتقدري ترجعيها بعدها. المهام والعادات ما بتتأثر.', 'امسحي بيانات المال وابدئي من جديد', () => { M.wipe(); lock = null; keep(); unlocked = false; render(); });
  A.lock = () => { unlocked = false; go('money'); };

  /* نماذج العمليات */
  const owners = (me, plus) => [...(me ? [['me', 'أموالي']] : []), ...M.people().map((p) => [p.id, p.name]), ...(plus ? [['+', '+ شخص جديد']] : [])];
  const personF = (t, cur) => { const L = owners(false, true); return field(t, sel('owner', L, cur || L[0][0])) + field('اسم الشخص', '<input name="newp" maxlength="60">', 'data-newp'); };
  const names = () => [...new Set(M.data.ops.filter((o) => !o.del && o.who).map((o) => o.who.trim()))];
  const whoF = (v) => field('اسم الشخص', `<input name="who" maxlength="60" list="names" value="${esc(v || '')}"><datalist id="names">${names().map((n) => `<option value="${esc(n)}">`).join('')}</datalist>`, 'data-who');
  const amtCur = (v, t) => `<div class="two2">${field(t || 'المبلغ', amount(v.amt))}${field('العملة', sel('cur', [['ILS', '₪ شيكل'], ['USD', '$ دولار']], v.cur || 'ILS'))}</div>`;
  const placeF = (v, t) => field(t || 'وين؟', sel('place', Object.entries(M.PLACES), v.place || 'bank'));
  const loanList = (type, op) => {
    const s = M.state();
    return s.loans.filter((l) => l.dir === (type === 'collect' ? 'in' : 'out') && (l.left > 0 || (op && op.debt === l.op.id)))
      .sort((a, b) => (a.owner === 'me') - (b.owner === 'me') || (a.op.date < b.op.date ? -1 : 1));
  };
  function opForm(type, op, pre) {
    const v = op || Object.assign({}, pre), T = M.TYPES[type]; let body = '';
    if (type === 'expense' || type === 'income') body = amtCur(v) + placeF(v, type === 'expense' ? 'من وين؟' : 'لوين؟') + field('التصنيف', sel('cat', M.data.cats[type === 'expense' ? 'out' : 'in'].map((c) => [c.id, c.t]), v.cat || (type === 'expense' ? 'food' : 'work')));
    if (type === 'open') body = field('لمين المال؟', sel('owner', owners(true, true), v.owner || 'me')) + field('اسم الشخص', '<input name="newp" maxlength="60">', 'data-newp') + amtCur(v) + placeF(v);
    if (type === 'move') body = field('المبلغ بالشيكل', amount(v.amt)) + field('الاتجاه', sel('place', [['bank', 'من البنك إلى جوال باي'], ['jawwal', 'من جوال باي إلى البنك']], v.place || 'bank')) + field('مال مين؟', sel('owner', owners(true), v.owner || 'me'));
    if (type === 'fx') body = field('شو أعطيتِ؟', sel('cur', [['USD', 'دولار، وأخذت شيكل'], ['ILS', 'شيكل، وأخذت دولار']], v.cur || 'USD')) + `<div class="two">${field('أعطيتُ', amount(v.amt))}${field('أخذتُ', amount(v.amt2, 'amt2'))}</div><p class="s" data-rate></p>` + field('مكان الشيكل', sel('place', Object.entries(M.PLACES), (v.cur === 'ILS' ? v.place : v.to) || 'bank')) + field('مال مين؟', sel('owner', owners(true), v.owner || 'me'));
    if (/^(deposit|withdraw|borrow|giveback)$/.test(type)) body = personF('حساب مين؟', v.owner) + amtCur(v) + placeF(v);
    if (type === 'lend') body = whoF(v.who) + field('من مال مين؟', sel('owner', owners(true), v.owner || 'me')) + amtCur(v) + placeF(v, 'من وين؟');
    if (type === 'debt') body = field('الدين', sel('dir', [['in', 'إلي عند الناس'], ['out', 'عليّ للناس']], v.dir || 'in')) + field(`صاحب المال`, sel('owner', [['', 'شخص ما إله حساب عندي'], ...owners(true)], op ? v.owner || '' : 'me'), 'data-downer') + whoF(v.who) + amtCur(v) + field('وين دخل المبلغ؟', sel('got', [...Object.entries(M.PLACES), ['', 'ما دخل رصيدي (شراء بالدين، أو دين من قبل)']], v.got || ''), 'data-got');
    if (type === 'collect' || type === 'settle') {
      const L = loanList(type, op).filter((l) => !pre || !pre.who || l.who.trim() === pre.who);
      if (!L.length) { open(`${top(T.t)}<p>${type === 'collect' ? 'ما في ديون إلك أو للأمانات عند الناس.' : 'ما في ديون عليكِ لأشخاص بدون حساب.'}</p>`); return; }
      const cur = L.find((l) => l.op.id === v.debt) || L[0];
      body = field('أي دين؟', sel('debt', L.map((l) => [l.op.id, `${l.who}${type === 'collect' ? (l.owner === 'me' ? '، من مالي' : '، من أمانة ' + M.name(l.owner)) : ''}، باقي ${M.fmt(l.left + (op && op.debt === l.op.id ? op.amt : 0), l.op.cur)}`]), cur.op.id)) + field('المبلغ', amount(v.amt || cur.left)) + placeF(v, type === 'collect' ? 'لوين رجع؟' : 'من وين دفعتِ؟');
    }
    open(`${top(op ? 'تعديل: ' + T.t : v.title || T.t)}${body}${field('ملاحظة (اختياري)', `<input name="note" maxlength="200" value="${esc(v.note || '')}">`)}${field('التاريخ', `<input name="date" type="date" required value="${v.date || U.now}">`)}${ERR}<button class="cta" value="ok">حفظ</button>${op ? '<button type="button" class="link danger" data-x="del">حذف العملية</button>' : ''}`);
    const f = sheet.firstElementChild.elements;
    const sync = () => {
      const np = sheet.querySelector('[data-newp]'), who = sheet.querySelector('[data-who]');
      if (np) np.hidden = f.owner.value !== '+';
      let cur = f.cur ? f.cur.value : 'ILS';
      if (f.debt) { const l = M.state().by[f.debt.value]; if (l) cur = l.op.cur; }
      if (f.place && type !== 'fx' && type !== 'move') { if (cur === 'USD') f.place.value = 'bank'; f.place.disabled = cur === 'USD'; }
      if (type === 'debt') { const o = f.dir.value === 'out'; [...f.owner.options].forEach((x) => { x.hidden = x.disabled = o ? x.value === 'me' : x.value === ''; }); if (f.owner.selectedOptions[0].disabled) f.owner.value = o ? '' : 'me'; who.hidden = o && f.owner.value !== ''; const g = sheet.querySelector('[data-got]'), j = [...f.got.options].find((x) => x.value === 'jawwal'); g.style.display = o && f.owner.value === '' ? '' : 'none'; j.hidden = j.disabled = cur === 'USD'; if (cur === 'USD' && f.got.value === 'jawwal') f.got.value = 'bank'; if (v.title) f.dir.closest('.field').style.display = f.owner.closest('.field').style.display = 'none'; }
      if (type === 'fx') { const a = M.num(f.amt.value), b = M.num(f.amt2.value); sheet.querySelector('[data-rate]').textContent = a && b ? 'سعر الدولار: ' + (f.cur.value === 'USD' ? b / a : a / b).toFixed(3) + ' شيكل' : ''; }
    };
    sync();
    sheet.on = {
      input: sync,
      change: (el) => { if (el.name === 'debt') f.amt.value = plainAmt(M.state().by[el.value].left); sync(); },
      ok: () => {
        const a = M.cents(f.amt.value); if (!a) return fail('اكتبي مبلغاً صحيحاً، مثل 120 أو 45.5');
        const o = { type, amt: a, date: f.date.value, note: f.note.value.trim(), cur: f.cur ? f.cur.value : 'ILS', place: f.place ? f.place.value : 'bank' };
        if (f.owner) o.owner = f.owner.value || null;
        if (f.cat) o.cat = f.cat.value; if (f.who) o.who = f.who.value.trim(); if (f.dir) o.dir = f.dir.value;
        if (type === 'debt') { if (o.dir === 'out' && o.owner) o.who = ''; o.got = o.dir === 'out' && !o.owner ? f.got.value || null : null; }
        if (type === 'move') o.to = o.place === 'bank' ? 'jawwal' : 'bank';
        if (type === 'fx') { o.amt2 = M.cents(f.amt2.value); if (!o.amt2) return fail('اكتبي المبلغين'); o.cur2 = o.cur === 'USD' ? 'ILS' : 'USD'; if (o.cur === 'USD') { o.to = o.place; o.place = 'bank'; } else o.to = 'bank'; }
        if (f.debt) { o.debt = f.debt.value; o.cur = M.state().by[o.debt].op.cur; o.owner = null; }
        const np = o.owner === '+' ? f.newp.value.trim() : null; if (np === '') return fail('اكتبي اسم الشخص');
        const e = run((d) => {
          if (np) { let p = d.people.find((x) => !x.del && x.name === np); if (!p) { p = { id: M.id(), name: np, at: Date.now(), del: false }; d.people.push(p); } o.owner = p.id; }
          if (op) { const i = d.ops.findIndex((x) => x.id === op.id); d.ops[i] = M.op(Object.assign({}, op, o)); } else d.ops.push(M.op(o));
        }, op ? 'انحفظ التعديل' : 'انحفظت العملية');
        return e ? fail(e) : undefined;
      },
      del: () => act((d) => { const x = d.ops.find((y) => y.id === op.id); x.del = true; x.at = Date.now(); }, 'انتقلت للمحذوفات')
    };
  }
  sheet.addEventListener('input', () => { if (sheet.on && sheet.on.input) sheet.on.input(); });
  A.mnew = () => { open(`${top('عملية جديدة')}<div>${['expense', 'income', 'move', 'fx', 'deposit', 'withdraw', 'borrow', 'giveback', 'lend', 'collect'].map(typeBtn).join('')}</div><h2 class="h">للبداية بس</h2><div>${['open', 'debt'].map(typeBtn).join('')}</div>`); sheet.on = { t: (k) => opForm(k) }; };
  const typeBtn = (k) => `<button type="button" class="li" data-x="t:${k}"><span class="t ${LOOK[k][1]}">${I(LOOK[k][0])}</span><span class="grow">${M.TYPES[k].t}<br><span class="s">${M.TYPES[k].d}</span></span></button>`;
  A.mop = (d) => opForm(d.k, null, d.o ? { owner: d.o } : d.w ? { who: d.w } : null);
  // دين ثانٍ لنفس الشخص من بطاقته، والاسم جاهز
  A.mdebt = (d) => (d.o ? opForm('borrow', null, { owner: d.o }) : d.k === 'collect' ? opForm('lend', null, { who: d.w }) : opForm('debt', null, { dir: 'out', who: d.w, got: 'bank', title: 'دين جديد عليّ' }));
  A.medit = (d) => {
    const o = M.find('ops', d.id); if (o.type === 'fx' || !o.cur2) return opForm(o.type, o);
    // دفعة دين بعملة ثانية، منقولة من «حساباتي»
    open(`${top('تعديل: ' + M.TYPES[o.type].t)}<p>دفعة ${m(o.amt, o.cur)}، ونقص الدين ${m(o.amt2, o.cur2)}.</p><p class="s">لتغيير المبلغ احذفي الدفعة وسجّليها من جديد.</p>${field('ملاحظة (اختياري)', `<input name="note" maxlength="200" value="${esc(o.note)}">`)}${field('التاريخ', `<input name="date" type="date" required value="${o.date}">`)}<button class="cta" value="ok">حفظ</button><button type="button" class="link danger" data-x="del">حذف العملية</button>`);
    const edit = (fn, msg) => act((q) => { const x = q.ops.find((y) => y.id === o.id); fn(x); x.at = Date.now(); }, msg);
    sheet.on = { ok: (f) => { const n = f.note.value.trim(), t = f.date.value; if (!t) return false; edit((x) => { x.note = n; x.date = t; }, 'انحفظ التعديل'); }, del: () => edit((x) => { x.del = true; }, 'انتقلت للمحذوفات') };
  };

  const opRow = (o, s, mine) => {
    const P = M.PLACES, l = s.by[o.debt], c = o.cur, own = !mine && o.owner && o.owner !== 'me' ? M.name(o.owner) : '';
    const flat = mine && /^(borrow|giveback)$/.test(o.type), minus = !flat && /^(expense|withdraw|lend|settle|giveback)$/.test(o.type), plus = !flat && (/^(income|deposit|open|collect|borrow)$/.test(o.type) || !!o.got);
    const title = o.type === 'expense' || o.type === 'income' ? esc(o.note || M.cat(o.type === 'expense' ? 'out' : 'in', o.cat)) : (o.got ? 'دين جديد' : M.TYPES[o.type].t) + (o.who || (l && l.who) || own ? '، ' + esc(o.who || (l && l.who) || own) : '');
    const sub = [o.type === 'move' ? `من ${P[o.place]} إلى ${P[o.to]}` : o.type === 'debt' ? (o.dir === 'in' ? 'إلي' : o.got ? 'عليّ، دخل ' + P[o.got] : 'عليّ') : P[o.type === 'fx' && c === 'USD' ? o.to : o.place], when(o.date)].join('، ');
    const val = o.type === 'fx' ? m(-o.amt, c) + m(o.amt2, o.cur2, true) : m(minus ? -o.amt : o.amt, c, plus);
    return li(LOOK[o.type][0], LOOK[o.type][1], title, sub, plus ? `<span class="plus-v">${val}</span>` : val, 'medit', `data-id="${esc(o.id)}"`);
  };

  /* الشاشات */
  const FILE = '<input id="mfile" type="file" accept=".json,application/json" hidden>';
  const guard = (fn) => () => (unlocked && lock ? fn() : lockView());
  const subRow = (s) => {
    const n = C.diff(U.now, s.next);
    return `<section class="g pc" aria-label="تذكير اشتراك"><div class="row"><span class="t ${n < 0 ? 'pi' : 'am'}">${I('repeat')}</span><span class="grow">${esc(s.name)}<br><span class="s"${n < 0 ? ' style="color:#B3134F;font-weight:600"' : ''}>${n < 0 ? 'فات موعده، ' + when(s.next) : n === 0 ? 'اليوم' : n === 1 ? 'بكرا' : n === 2 ? 'بعد يومين' : `بعد ${n} أيام`}</span></span><b style="font-weight:600">${m(s.amt, s.cur)}</b></div><div class="chips">${btn('subpay', 'دفعتُ', 'pill dark', `data-id="${esc(s.id)}"`)}${btn('suboff', 'ألغيتُ', 'pill', `data-id="${esc(s.id)}"`)}</div></section>`;
  };
  V.money = guard(() => {
    const s = M.state(), n = M.net(s), pl = M.places(s), ops = M.ops(), my = s.bal.me, mine = { USD: my.bank.USD + my.jawwal.USD, ILS: my.bank.ILS + my.jawwal.ILS }, ap = M.approx(n), others = { USD: 0, ILS: 0 }, inn = { USD: 0, ILS: 0 }, out = { USD: 0, ILS: 0 }, g = M.goldSum();
    M.people().forEach((p) => { const h = M.person(p.id, s).held; others.USD += h.USD; others.ILS += h.ILS; });
    s.loans.forEach((l) => { (l.dir === 'in' ? inn : out)[l.op.cur] += l.dir === 'in' && l.owner !== 'me' ? 0 : l.left; });
    for (const k in s.owe) { out.USD += s.owe[k].USD; out.ILS += s.owe[k].ILS; }
    const gm = Object.values(g).reduce((a, b) => a + b, 0) / 1000;
    return `<header class="head"><div><h1>المال</h1><span class="s">محفوظ على هذا الجهاز بس</span></div><div class="acts">${btn('mnew', I('plus', 18, 2.2) + 'عملية', 'g pill new')}${gear()}</div></header>
<section class="net"><h2 style="font-size:15px;font-weight:600">صافي أموالي</h2><div class="big">${m(n.ILS, 'ILS')}${m(n.USD, 'USD')}</div>${ap === null ? btn('mrate', 'حددي سعر الدولار ليبين المجموع التقريبي', 'link') : `<p>تقريباً ${m(ap * 100, 'ILS')}</p>${btn('mrate', `<span>سعر الدولار: <bdi>${M.data.rate}</bdi> شيكل</span>${I('pen', 16)}`, 'rate', `aria-label="تعديل سعر الدولار، الآن ${M.data.rate} شيكل"`)}`}<p class="why">مع اللي إلي عند الناس، وبدون اللي عليّ</p></section>
<section class="g box mine"><div class="row"><h2 class="h">أموالي</h2><b class="tot">${m(mine.ILS, 'ILS')}${m(mine.USD, 'USD')}</b></div></section>
${ops.length ? '' : `<section class="g box" style="padding-bottom:14px"><h2 class="h">ابدئي برصيدك</h2><p class="s">سجّلي المال الموجود معك اليوم، وبعدها كل عملية بتغيّر الرصيد لحالها.</p><div class="chips" style="padding-top:10px">${btn('mop', 'رصيد افتتاحي', 'pill dark', 'data-k="open"')}${btn('mop', 'دين من قبل', 'pill', 'data-k="debt"')}${btn('mimport', 'نقل من حساباتي', 'pill')}</div></section>`}
${M.due(U.now).map(subRow).join('')}
<div class="row" style="padding:0 4px"><h2 class="h">أماكن المال</h2><span class="s">مالي ومال الآخرين مع بعض</span></div><div class="spots">${[['البنك، دولار', pl.bank.USD, 'USD'], ['البنك، شيكل', pl.bank.ILS, 'ILS'], ['جوال باي، شيكل', pl.jawwal.ILS, 'ILS']].map(([t, v, c]) => `<section class="g"><span class="s">${t}</span><b>${m(v, c)}</b></section>`).join('')}</div>
<section class="g box"><h2 class="h">حسابات منفصلة</h2>${li('people', 'vi', 'مال الآخرين عندي', 'حساباتهم المنفصلة', pair(others), 'go', 'data-v="m-people"')}${li('into', 'bl', 'إلي عند الناس', '', pair(inn), 'go', 'data-v="m-debts"')}${li('out', 'pi', 'عليّ للناس', '', pair(out), 'go', 'data-v="m-debts"')}${li('gold', 'am', 'الذهب', 'ما بيدخل بالمجموع', gm ? gm + ' غرام' : '<span class="s">ما في</span>', 'go', 'data-v="m-gold"')}</section>
<section class="g box"><div class="row"><h2 class="h">آخر العمليات</h2>${ops.length > 6 ? btn('go', 'الكل', 'link', 'data-v="m-ops"') : ''}</div>${ops.slice(0, 6).map((o) => opRow(o, s)).join('') || '<p class="s" style="padding:8px 0 10px">لسا ما في عمليات</p>'}</section>
<section class="g box">${li('repeat', 'am', 'الاشتراكات', '', M.subs().filter((x) => !x.off).length || '', 'go', 'data-v="m-subs"')}${li('bars', 'bl', 'التقرير الشهري', '', '', 'go', 'data-v="m-report"')}${li('lock', 'vi', 'إعدادات المال', 'السعر، القفل، المحذوفات', '', 'go', 'data-v="m-set"')}</section>
<section class="g box"><h2 class="h">النسخ والنقل</h2>${li('into', 'bl', 'نقل من حساباتي', 'من ملف نسختك الاحتياطية', '', 'mimport')}${li('out', 'vi', 'حفظ نسخة من المال', M.data.backupAt ? 'آخر نسخة: ' + when(M.data.backupAt) : 'لسا ما حفظتِ نسخة', '', 'mexport')}</section>${FILE}`;
  });
  V['m-ops'] = guard(() => { const s = M.state(), L = M.ops(), n = U.opsN || 60; return `${plain('العمليات', 'money')}<section class="g box">${L.slice(0, n).map((o) => opRow(o, s)).join('')}</section>${L.length > n ? btn('mmore', 'أقدم', 'back') : ''}`; });
  A.mmore = () => { U.opsN = (U.opsN || 60) + 60; render(); };

  // قائمة أسماء، والضغط على الاسم يفتح صفحته مثل «حساباتي»
  V['m-people'] = guard(() => {
    const s = M.state(), L = M.people().map((p) => ({ p, x: M.person(p.id, s) })), all = { USD: 0, ILS: 0 }, held = { USD: 0, ILS: 0 };
    L.forEach(({ x }) => ['USD', 'ILS'].forEach((c) => { all[c] += x.full[c]; held[c] += x.held[c]; }));
    return `${plain('حسابات الآخرين', 'money')}${L.length ? `<section class="g box" style="padding-bottom:14px"><div class="row"><b style="font-weight:600">حقوقهم الكاملة</b><b style="font-weight:600">${line(all)}</b></div><div class="row s"><span>منها محفوظ عندي</span><span>${line(held)}</span></div></section><section class="g box">${L.map(({ p, x }, i) => btn('mperson', `<span class="t ${['vi', 'bl', 'pi', 'am'][i % 4]} ava" aria-hidden="true">${esc([...p.name.trim()][0] || '؟')}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(p.name)}</b>${x.owe.USD || x.owe.ILS ? `<br><span class="s">دين عليّ: ${line(x.owe)}</span>` : ''}</span><span class="v">${pair(x.full)}</span>${I('next', 16, 2)}`, 'li', `data-id="${esc(p.id)}"`)).join('')}</section>` : '<p class="s" style="padding:0 6px">مال أشخاص ماسكتيه إلهم، وما بينحسب من أموالك. أضيفي أول حساب.</p>'}${btn('person', 'حساب جديد', 'cta')}`;
  });
  A.mperson = (d) => { U.pid = d.id; go('m-person'); };
  V['m-person'] = guard(() => {
    const p = M.people().find((x) => x.id === U.pid); if (!p) { U.view = 'm-people'; return V['m-people'](); }
    const s = M.state(), x = M.person(p.id, s), L = M.ops().filter((o) => o.owner === p.id || (s.by[o.debt] && s.by[o.debt].owner === p.id)), n = U.opsN || 60;
    const row = (k, o) => `<div class="row" style="min-height:38px"><span>${k}</span><b style="font-weight:600">${line(o)}</b></div>`;
    return `${plain(esc(p.name), 'm-people')}<section class="net"><h2 style="font-size:14px;font-weight:500">الحق الكامل</h2><div class="big">${m(x.full.USD, 'USD')}${m(x.full.ILS, 'ILS')}</div></section>
<section class="g box">${row('محفوظ عندي', x.held)}${x.bal.jawwal.ILS ? `<p class="s">منها ${m(x.bal.jawwal.ILS, 'ILS')} في جوال باي</p>` : ''}${row('دين عليّ', x.owe)}${row('مُقرض من هذا الحساب', x.lent)}</section>
<div class="four">${[['deposit', 'إيداع', 'into', 'bl'], ['withdraw', 'سحب', 'out', 'pi'], ['borrow', 'استلاف', 'swap', 'am'], ['giveback', 'إعادة', 'tick', 'vi']].map(([k, w, ic, c]) => btn('mpop', `<span class="t ${c}">${I(ic)}</span>${w}`, 'g', `data-k="${k}"`)).join('')}</div>
<section class="g box"><h2 class="h">عمليات الحساب</h2>${L.slice(0, n).map((o) => opRow(o, s, true)).join('') || '<p class="s" style="padding:8px 0 10px">لسا ما في عمليات لهذا الحساب</p>'}</section>${L.length > n ? btn('mmore', 'أقدم', 'back') : ''}${btn('person', 'تعديل الاسم أو حذف الحساب', 'link', `data-id="${esc(p.id)}"`)}`;
  });
  A.mpop = (d) => { const w = M.person(U.pid, M.state()).owe; if (d.k === 'giveback' && !w.USD && !w.ILS) return say('ما عليكِ دين لهذا الحساب'); opForm(d.k, null, d.k === 'giveback' ? { owner: U.pid, cur: w.ILS ? 'ILS' : 'USD' } : { owner: U.pid }); };
  A.person = (d) => {
    const p = d.id ? M.find('people', d.id) : null;
    open(`${top(p ? 'تعديل الحساب' : 'حساب جديد')}${field('الاسم', `<input name="name" required maxlength="60" value="${p ? esc(p.name) : ''}">`)}${ERR}<button class="cta" value="ok">حفظ</button>${p ? '<button type="button" class="link danger" data-x="del">حذف الحساب</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const n = f.name.value.trim(); if (!n) return false; if (M.people().some((x) => x.name === n && x !== p)) return fail('في حساب بهذا الاسم'); run((q) => { if (p) q.people.find((x) => x.id === p.id).name = n; else q.people.push({ id: M.id(), name: n, at: Date.now(), del: false }); }, 'انحفظ الحساب'); },
      del: () => { if (M.data.ops.some((o) => !o.del && o.owner === p.id)) return say('ما بينحذف الحساب وإله عمليات مسجلة'); act((q) => { q.people.find((x) => x.id === p.id).del = true; }, 'انتقل للمحذوفات'); }
    };
  };

  V['m-debts'] = guard(() => {
    const s = M.state(), groups = (dir) => { const g = {}; s.loans.filter((l) => l.dir === dir && l.left > 0).forEach((l) => { (g[l.who.trim()] || (g[l.who.trim()] = [])).push(l); }); return g; };
    const card = (who, L, kind) => { const t = { USD: 0, ILS: 0 }; L.forEach((l) => { t[l.op.cur] += l.left; }); return `<section class="g box" style="padding-bottom:12px"><div class="row"><h2 class="h">${esc(who)}</h2><b style="font-weight:600">${line(t)}</b></div>${L.map((l) => btn('medit', `<span class="grow">${kind === 'collect' ? (l.owner === 'me' ? 'من مالي' : 'من أمانة ' + esc(M.name(l.owner))) : 'دين عليّ'}<br><span class="s">${when(l.op.date)}${l.paid ? `، مدفوع ${m(l.paid, l.op.cur)} من ${m(l.op.amt, l.op.cur)}` : ''}</span></span><span class="v">${m(l.left, l.op.cur)}</span>`, 'li', `data-id="${esc(l.op.id)}"`)).join('')}<div class="chips" style="padding-top:8px">${btn('mop', 'تسجيل دفعة', 'pill dark', `data-k="${kind}" data-w="${esc(who)}"`)}${btn('mdebt', '+ دين جديد', 'pill', `data-k="${kind}" data-w="${esc(who)}"`)}</div></section>`; };
    const a = groups('in'), b = groups('out'), owe = Object.keys(s.owe).filter((k) => s.owe[k].USD || s.owe[k].ILS), done = s.loans.filter((l) => l.left <= 0);
    return `${plain('الديون', 'money')}<h2 class="h" style="padding:0 4px">إلي عند الناس</h2>${Object.keys(a).map((w) => card(w, a[w], 'collect')).join('') || '<p class="s" style="padding:0 6px">ما حدا عليه دين</p>'}
<h2 class="h" style="padding:0 4px">عليّ للناس</h2>${owe.map((k) => `<section class="g box" style="padding-bottom:12px"><div class="row"><h2 class="h">${esc(M.name(k))}</h2><b style="font-weight:600">${line(s.owe[k])}</b></div><p class="s">استلفتيه من أمانته</p><div class="chips" style="padding-top:8px">${btn('mop', 'رجّعت', 'pill dark', `data-k="giveback" data-o="${esc(k)}"`)}${btn('mdebt', '+ دين جديد', 'pill', `data-o="${esc(k)}"`)}</div></section>`).join('')}${Object.keys(b).map((w) => card(w, b[w], 'settle')).join('')}${owe.length || Object.keys(b).length ? '' : '<p class="s" style="padding:0 6px">ما عليكِ ديون</p>'}
<div class="two">${btn('mop', 'أقرضت حدا', 'back', 'data-k="lend"')}${btn('mop', 'دين من قبل', 'back', 'data-k="debt"')}</div>${done.length ? `<section class="g box"><h2 class="h">ديون منتهية</h2>${done.map((l) => btn('medit', `<span class="grow">${esc(l.who)}<br><span class="s">${when(l.op.date)}</span></span><span class="v">${m(l.op.amt, l.op.cur)}</span>`, 'li', `data-id="${esc(l.op.id)}"`)).join('')}</section>` : ''}`;
  });

  /* الاشتراكات */
  const every = (n) => (n === 1 ? 'شهري' : n === 12 ? 'سنوي' : `كل ${n} أشهر`);
  V['m-subs'] = guard(() => {
    const L = M.subs(), on = L.filter((s) => !s.off), off = L.filter((s) => s.off), t = { USD: 0, ILS: 0 }; on.forEach((s) => { t[s.cur] += Math.round(s.amt / s.every); });
    const row = (s) => li('repeat', s.off ? 'bl' : 'am', esc(s.name), `${every(s.every)}، ${s.off ? 'ملغي' : when(s.next)}`, m(s.amt, s.cur), 'sub', `data-id="${esc(s.id)}"`);
    return `${plain('الاشتراكات', 'money')}${on.length ? `<section class="g box row" style="padding-bottom:14px"><span>تقريباً كل شهر</span><b style="font-weight:600">${line(t)}</b></section>` : ''}${M.due(U.now).map(subRow).join('')}<section class="g box">${on.map(row).join('') || '<p class="s" style="padding:0 0 8px">ما في اشتراكات. بيذكّرك التطبيق هون قبل الموعد بـ 3 أيام.</p>'}</section>${btn('sub', 'اشتراك جديد', 'cta')}${off.length ? `<section class="g box"><h2 class="h">ملغاة</h2>${off.map(row).join('')}</section>` : ''}`;
  });
  A.sub = (d) => {
    const s = d.id ? M.find('subs', d.id) : null, v = s || { cur: 'USD', place: 'bank', every: 1, next: U.now };
    open(`${top(s ? 'تعديل الاشتراك' : 'اشتراك جديد')}${field('الاسم', `<input name="name" required maxlength="80" value="${esc(v.name || '')}">`)}${amtCur(v)}${placeF(v, 'من وين بيندفع؟')}${field('كل كم شهر؟ (1 شهري، 12 سنوي)', `<input name="every" type="number" inputmode="numeric" min="1" max="60" required value="${v.every}">`)}${field('موعد التجديد الجاي', `<input name="next" type="date" required value="${v.next}">`)}${ERR}<button class="cta" value="ok">حفظ</button>${s ? `<div class="row"><button type="button" class="link" data-x="tog">${s.off ? 'تفعيله من جديد' : 'ألغيتُ الاشتراك'}</button><button type="button" class="link danger" data-x="del">حذف</button></div>` : ''}`);
    const f = sheet.firstElementChild.elements, sync = () => { if (f.cur.value === 'USD') f.place.value = 'bank'; f.place.disabled = f.cur.value === 'USD'; }; sync();
    const edit = (fn, msg) => act((q) => { const x = q.subs.find((y) => y.id === s.id); fn(x); x.at = Date.now(); }, msg);
    sheet.on = {
      change: sync,
      ok: () => { const a = M.cents(f.amt.value), n = +f.every.value, name = f.name.value.trim(), next = f.next.value; if (!a || !name || !next || !Number.isInteger(n) || n < 1 || n > 60) return fail('راجعي الاسم والمبلغ والمدة'); const o = { name, amt: a, cur: f.cur.value, place: f.place.value, every: n, next, day: s && s.next === next ? s.day : C.parts(next).d, at: Date.now() }; const e = run((q) => { if (s) Object.assign(q.subs.find((y) => y.id === s.id), o); else q.subs.push(Object.assign({ id: M.id(), del: false, off: false }, o)); }, 'انحفظ الاشتراك'); return e ? fail(e) : undefined; },
      tog: () => edit((x) => { x.off = !x.off; }, s.off ? 'رجع الاشتراك' : 'انلغى الاشتراك'), del: () => edit((x) => { x.del = true; }, 'انتقل للمحذوفات')
    };
  };
  A.suboff = (d) => act((q) => { const x = q.subs.find((y) => y.id === d.id); x.off = true; x.at = Date.now(); }, 'انلغى الاشتراك');
  A.subpay = (d) => {
    const s = M.find('subs', d.id);
    open(`${top('دفعتِ ' + esc(s.name) + '؟')}${field('المبلغ (' + M.CUR[s.cur] + ')', amount(s.amt))}${field('تاريخ الدفع', `<input name="date" type="date" required value="${U.now}">`)}<p class="s">بينحفظ مصروف من ${M.PLACES[s.place]}، والموعد الجاي ${when(M.advance(s))}.</p>${ERR}<button class="cta" value="ok">سجّلي الدفع</button>`);
    sheet.on = { ok: (f) => { const a = M.cents(f.amt.value); if (!a) return fail('اكتبي مبلغاً صحيحاً'); const e = run((q) => M.paySub(q, s.id, a, f.date.value), 'انسجّل الدفع'); return e ? fail(e) : undefined; } };
  };

  /* الذهب */
  const grams = (mg) => mg / 1000 + ' غرام';
  V['m-gold'] = guard(() => {
    const g = M.goldSum(), L = M.data.gold.filter((x) => !x.del).sort((a, b) => (a.date < b.date ? 1 : -1));
    return `${plain('الذهب', 'money')}<p class="s" style="padding:0 6px">بالغرام والعيار، وما بيدخل بأي مجموع مالي.</p>${Object.keys(g).some((k) => g[k]) ? `<section class="g box">${Object.keys(g).filter((k) => g[k]).map((k) => { const [p, c] = [k.slice(0, k.lastIndexOf('|')), k.slice(k.lastIndexOf('|') + 1)]; return `<div class="li"><span class="t am">${I('gold')}</span><span class="grow">${esc(p)}<br><span class="s">عيار ${c}</span></span><span class="v">${grams(g[k])}</span></div>`; }).join('')}</section>` : ''}${btn('goldf', 'حركة ذهب', 'cta')}${L.length ? `<section class="g box"><h2 class="h">الحركات</h2>${L.map((x) => li(x.kind === 'in' ? 'into' : 'out', x.kind === 'in' ? 'vi' : 'pi', `${x.kind === 'in' ? 'إضافة' : 'إخراج'}، ${esc(x.place)}`, `عيار ${x.k}، ${when(x.date)}${x.usd && x.aed ? `<br>الغرام ${m(Math.round(x.usd * 1000 / x.mg), 'USD')} أو <bdi>${(x.aed * 10 / x.mg).toFixed(2)}</bdi> درهم، والدولار <bdi>${(x.aed / x.usd).toFixed(3)}</bdi> درهم` : ''}`, grams(x.mg), 'goldf', `data-id="${esc(x.id)}"`)).join('')}</section>` : ''}`;
  });
  A.goldf = (d) => {
    const g = d.id ? M.find('gold', d.id) : null, v = g || { kind: 'in', k: 21, date: U.now };
    open(`${top(g ? 'تعديل الحركة' : 'حركة ذهب')}${field('النوع', sel('kind', [['in', 'إضافة ذهب'], ['out', 'إخراج ذهب']], v.kind))}<div class="two">${field('الغرامات', `<input name="mg" inputmode="decimal" required value="${v.mg ? v.mg / 1000 : ''}">`)}${field('العيار', sel('k', M.KARATS.map((k) => [k, k]), v.k))}</div>${field('المكان', `<input name="place" required maxlength="60" list="gp" value="${esc(v.place || '')}"><datalist id="gp">${[...new Set(M.data.gold.map((x) => x.place))].map((p) => `<option value="${esc(p)}">`).join('')}</datalist>`)}<div class="two">${field('كم دولار أرسلتِ؟ (اختياري)', `<input name="usd" inputmode="decimal" value="${plainAmt(v.usd)}">`)}${field('كم درهم وصل؟ (اختياري)', `<input name="aed" inputmode="decimal" value="${plainAmt(v.aed)}">`)}</div>${field('التاريخ', `<input name="date" type="date" required value="${v.date}">`)}${ERR}<button class="cta" value="ok">حفظ</button>${g ? '<button type="button" class="link danger" data-x="del">حذف الحركة</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const n = M.num(f.mg.value), mg = n ? Math.round(n * 1000) : 0, place = f.place.value.trim().replace(/\|/g, ' '); if (!mg || !place) return fail('اكتبي الغرامات والمكان'); const o = { kind: f.kind.value, mg, k: +f.k.value, place, date: f.date.value, usd: M.cents(f.usd.value), aed: M.cents(f.aed.value), note: '', at: Date.now() }; const e = run((q) => { if (g) Object.assign(q.gold.find((x) => x.id === g.id), o); else q.gold.push(Object.assign({ id: M.id(), del: false }, o)); }, 'انحفظت الحركة'); return e ? fail(e) : undefined; },
      del: () => act((q) => { q.gold.find((x) => x.id === g.id).del = true; }, 'انتقلت للمحذوفات')
    };
  };

  /* التقرير */
  V['m-report'] = guard(() => {
    const R = U.rep || (U.rep = { iso: U.now, cur: 'ILS' }), p = C.parts(R.iso), r = M.report(p.y, p.m, R.cur), ks = Object.keys(r.cats).sort((a, b) => r.cats[b] - r.cats[a]);
    return `${plain('التقرير الشهري', 'money')}<div class="row"><b style="font-size:20px;font-weight:600">${C.MONTHS[p.m - 1]} ${p.y}</b><div class="arrows">${btn('repm', I('prev', 18, 2), 'g r', 'data-n="-1" aria-label="الشهر السابق"')}${btn('repm', I('next', 18, 2), 'g r', 'data-n="1" aria-label="الشهر التالي"')}</div></div><div class="g tabs">${['ILS', 'USD'].map((c) => btn('repc', c === 'ILS' ? 'شيكل' : 'دولار', '', `data-k="${c}" ${R.cur === c ? 'aria-current="true"' : ''}`)).join('')}</div>
<section class="g box" style="padding-bottom:14px"><div class="row" style="min-height:36px"><span>الدخل</span><b class="plus-v">${m(r.in, R.cur)}</b></div><div class="row" style="min-height:36px"><span>المصروف</span><b>${m(r.out, R.cur)}</b></div><div class="row" style="min-height:36px"><span>الفرق</span><b>${m(r.in - r.out, R.cur)}</b></div></section>
<section class="g box" style="padding-bottom:14px"><h2 class="h">المصروف حسب التصنيف</h2>${ks.map((k) => `<div style="padding:6px 0"><div class="row"><span>${esc(M.cat('out', k))}</span><span>${m(r.cats[k], R.cur)}</span></div><div class="track"><i style="width:${Math.max(2, r.cats[k] / r.out * 100)}%"></i></div></div>`).join('') || '<p class="s">ما في مصاريف بهالشهر</p>'}</section>
${Object.keys(r.subs).length ? `<section class="g box" style="padding-bottom:14px"><h2 class="h">الاشتراكات</h2>${Object.keys(r.subs).map((k) => `<div class="row" style="min-height:34px"><span>${esc(k)}</span>${m(r.subs[k], R.cur)}</div>`).join('')}</section>` : ''}${r.sold || r.bought ? `<section class="g box" style="padding-bottom:14px"><h2 class="h">صرف العملة</h2><div class="row"><span>بعتِ</span>${m(r.sold, 'USD')}</div><div class="row"><span>اشتريتِ</span>${m(r.bought, 'USD')}</div><p class="s">ما بينحسب دخل ولا مصروف.</p></section>` : ''}`;
  });
  A.repm = (d) => { U.rep.iso = C.addMonths(U.rep.iso, +d.n); render(); }; A.repc = (d) => { U.rep.cur = d.k; render(); };

  /* إعدادات المال */
  V['m-set'] = guard(() => {
    const bin = ['ops', 'subs', 'gold', 'people'].reduce((n, k) => n + M.data[k].filter((x) => x.del).length, 0);
    return `${plain('إعدادات المال', 'money')}<section class="g box">${li('swap', 'am', 'سعر الدولار بالشيكل', 'للمجموع التقريبي بس', M.data.rate ? `<bdi>${M.data.rate}</bdi>` : 'حددي', 'mrate')}${li('goal', 'vi', 'التصنيفات', '', '', 'go', 'data-v="m-cats"')}${li('bin', 'pi', 'المحذوفات', '', bin || '', 'go', 'data-v="m-bin"')}</section>
<section class="g box" style="padding-bottom:12px"><h2 class="h">القفل</h2><p class="s">بيقفل المال لحاله إذا تركتِ التطبيق أكثر من دقيقة. القفل بيخفي الشاشة عن غيرك، ومش تشفير للبيانات على الجهاز.</p><div class="chips" style="padding-top:10px">${btn('lock', 'اقفلي الآن', 'pill')}${btn('newpin', 'تغيير الرمز', 'pill')}${face || lock.cred ? btn('faceset', lock.cred ? 'إيقاف Face ID' : 'تشغيل Face ID', 'pill') : ''}</div></section>
<section class="g box" style="padding-bottom:12px"><h2 class="h">نسخة احتياطية للمال</h2><p class="s">ملف مشفّر بكلمة سر تختاريها. حذف أيقونة التطبيق ممكن يمسح البيانات، فاحفظي نسخة قبلها. ${M.data.backupAt ? 'آخر نسخة: ' + when(M.data.backupAt) : 'لسا ما حفظتِ نسخة.'}</p><div class="chips" style="padding-top:10px">${btn('mexport', 'حفظ نسخة', 'pill')}${btn('mimport', 'استرجاع نسخة', 'pill')}</div><p class="s" style="padding-top:8px">بيقبل نسخة مخططي ونسخة «حساباتي».</p></section>${FILE}`;
  });
  A.mrate = () => { open(`${top('سعر الدولار')}${field('الدولار الواحد كم شيكل؟', `<input name="rate" inputmode="decimal" required value="${M.data.rate || ''}">`)}<p class="s">بيغيّر المجموع التقريبي بس. العمليات وصرف العملة المسجلين بيضلوا بسعرهم.</p>${ERR}<button class="cta" value="ok">حفظ</button>`); sheet.on = { ok: (f) => { const n = M.num(f.rate.value); if (!n || n >= 1000) return fail('اكتبي رقماً مثل 3.5'); run((d) => { d.rate = n; }, 'انحفظ السعر'); } }; };
  A.newpin = () => {
    open(`${top('تغيير الرمز')}${pinField('old', 'الرمز الحالي')}${pinField('pin', 'الرمز الجديد')}${pinField('pin2', 'الرمز الجديد مرة ثانية')}${ERR}<button class="cta" value="ok">حفظ</button>`);
    sheet.on = { ok: (f) => { const a = latin(f.pin.value), e = badPin(a, latin(f.pin2.value)); if (e) return fail(e); print(latin(f.old.value), lock.salt, lock.n).then(async (h) => { if (h !== lock.hash) return fail('الرمز الحالي غلط'); await setPin(a); sheet.close(); say('تغيّر الرمز'); }); return false; } };
  };
  V['m-cats'] = guard(() => `${plain('التصنيفات', 'm-set')}${[['out', 'المصروف'], ['in', 'الدخل']].map(([k, t]) => `<section class="g box"><div class="row"><h2 class="h">${t}</h2>${btn('cat', 'إضافة', 'link', `data-k="${k}"`)}</div>${M.data.cats[k].map((c) => (c.id === 'other' || (c.id === 'subs' && k === 'out') ? `<div class="li"><span class="grow">${esc(c.t)}</span><span class="s">ثابت</span></div>` : btn('cat', `<span class="grow">${esc(c.t)}</span><span class="s">تعديل</span>`, 'li', `data-k="${k}" data-id="${esc(c.id)}"`))).join('')}</section>`).join('')}`);
  A.cat = (d) => {
    const c = d.id ? M.data.cats[d.k].find((x) => x.id === d.id) : null;
    open(`${top(c ? 'تعديل التصنيف' : 'تصنيف جديد')}${field('الاسم', `<input name="t" required maxlength="40" value="${c ? esc(c.t) : ''}">`)}<button class="cta" value="ok">حفظ</button>${c ? '<button type="button" class="link danger" data-x="del">حذف، وعملياته بتنتقل لـ «أخرى»</button>' : ''}`);
    sheet.on = {
      ok: (f) => { const n = f.t.value.trim(); if (!n) return false; run((q) => { if (c) q.cats[d.k].find((x) => x.id === c.id).t = n; else q.cats[d.k].splice(-1, 0, { id: M.id(), t: n }); }, 'انحفظ التصنيف'); },
      del: () => act((q) => { q.cats[d.k] = q.cats[d.k].filter((x) => x.id !== c.id); q.ops.forEach((o) => { if (o.cat === c.id && o.type === (d.k === 'out' ? 'expense' : 'income')) o.cat = 'other'; }); }, 'انحذف التصنيف')
    };
  };

  /* المحذوفات */
  const binItems = () => [...M.data.ops.filter((x) => x.del).map((x) => ({ k: 'ops', x, t: M.TYPES[x.type].t + (x.note || x.who ? '، ' + x.note + (x.note && x.who ? '، ' : '') + x.who : ''), v: m(x.amt, x.cur) })), ...M.data.subs.filter((x) => x.del).map((x) => ({ k: 'subs', x, t: 'اشتراك، ' + x.name, v: m(x.amt, x.cur) })), ...M.data.gold.filter((x) => x.del).map((x) => ({ k: 'gold', x, t: 'ذهب، ' + x.place, v: grams(x.mg) })), ...M.data.people.filter((x) => x.del).map((x) => ({ k: 'people', x, t: 'حساب، ' + x.name, v: '' }))];
  V['m-bin'] = guard(() => { const L = binItems(); return `${plain('المحذوفات', 'm-set')}<section class="g box">${L.map((i) => `<div class="li"><span class="grow">${esc(i.t)}<br><span class="s">${i.x.date ? when(i.x.date) + ' ' : ''}${i.v}</span></span>${btn('unbin', 'استرجاع', 'link', `data-k="${i.k}" data-id="${esc(i.x.id)}"`)}${btn('purge', I('bin', 20), 'r danger', `data-k="${i.k}" data-id="${esc(i.x.id)}" aria-label="حذف نهائي"`)}</div>`).join('') || '<p class="s" style="padding-bottom:8px">ما في شي محذوف</p>'}</section>${L.length ? btn('purge', 'إفراغ المحذوفات', 'link danger') : ''}`; });
  A.unbin = (d) => act((q) => { const x = q[d.k].find((y) => y.id === d.id); x.del = false; x.at = Date.now(); }, 'رجعت');
  // حذف حساب محذوف له عمليات محذوفة يمسحها معه، وكذلك الدين ودفعاته المحذوفة
  A.purge = (d) => sure('حذف نهائي', d.id ? 'هذا العنصر رح ينمسح نهائياً. متأكدة؟' : 'كل المحذوفات رح تنمسح نهائياً. متأكدة؟', 'نعم، امسحي نهائياً', () => act((q) => {
    if (!d.id) { ['ops', 'subs', 'gold', 'people'].forEach((k) => { q[k] = q[k].filter((x) => !x.del); }); return; }
    q[d.k] = q[d.k].filter((x) => x.id !== d.id); q.ops = q.ops.filter((o) => !(o.del && (o.debt === d.id || o.owner === d.id)));
  }, 'انمسح نهائياً'));

  /* النسخة المشفّرة */
  const key = async (p, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, await base(p), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const pass = (n, t) => field(t, `<input name="${n}" type="password" autocomplete="off" required>`);
  A.mexport = () => {
    open(`${top('حفظ نسخة المال')}<p class="s">اختاري كلمة سر من 8 حروف أو أكثر للملف. بدونها ما بينفتح أبداً، فاحتفظي فيها بمكان آمن.</p>${pass('p', 'كلمة سر الملف')}${pass('p2', 'مرة ثانية')}${ERR}<button class="cta" value="ok">حفظ الملف</button>`);
    sheet.on = { ok: (f) => {
      const p = f.p.value; if (p.length < 8) return fail('8 حروف على الأقل'); if (p !== f.p2.value) return fail('الكلمتين مش متطابقتين');
      (async () => {
        const salt = rnd(16), iv = rnd(12), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(p, salt), new TextEncoder().encode(M.snapshot()));
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ kind: 'planner-money', v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) })], { type: 'application/json' })); a.download = `money-backup-${U.now}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        M.tx((d) => { d.backupAt = U.now; }); sheet.close(); render(); say('تأكدي إن الملف انحفظ عندك');
      })().catch(() => fail('ما قدرت أجهّز الملف'));
      return false;
    } };
  };
  A.mimport = () => { picking = Date.now(); document.getElementById('mfile').click(); };
  // نسخة «حساباتي»: تُفتح برمزها على هذا الجهاز، وتُعرض الأرصدة للمقارنة قبل أي تغيير
  const hesabati = (j) => {
    open(`${top('نقل من حساباتي')}<p class="s">اكتبي رمز «حساباتي» اللي صدّرتِ فيه الملف. الملف بينفتح على هذا الجهاز بس.</p>${pass('p', 'رمز حساباتي').replace('type="password"', 'type="password" inputmode="numeric"')}${ERR}<button class="cta" value="ok">فتح النسخة</button>`);
    sheet.on = { ok: (f) => {
      const b = sheet.querySelector('.cta'); if (b.disabled) return false; b.disabled = true; fail('');
      const stop = (t) => { b.disabled = false; fail(t); }, pin = latin(f.p.value);
      (async () => {
        let txt, d;
        try {
          const n = j.kdf.iterations; if (!(n > 0 && n <= 5e6)) throw new Error('kdf');
          const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(j.kdf.salt), iterations: n }, await base(pin), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
          txt = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(j.cipher.iv) }, k, un64(j.data)));
        } catch (x) { return stop('الرمز غلط أو الملف تالف'); }
        try { d = M.fromHesabati(JSON.parse(txt)); } catch (x) { return stop('ما قدرت أنقل النسخة كاملة، فما غيّرت شي. صدّري نسخة جديدة من آخر إصدار لحساباتي وجرّبي'); }
        if (b.isConnected) preview(d);
      })();
      return false;
    } };
  };
  const preview = (d) => {
    const old = M.data; let n, pl, own; M.data = d; try { const s = M.state(); n = M.net(s); pl = M.places(s); own = M.people().map((p) => [p.name, M.person(p.id, s).full]); } finally { M.data = old; }
    const row = (t, v) => `<div class="row" style="min-height:34px"><span>${t}</span><b style="font-weight:600">${v}</b></div>`, live = (L) => L.filter((x) => !x.del).length, had = M.ops().length;
    open(`${top('قارني قبل النقل')}<p class="s">افتحي «حساباتي» وتأكدي إن هالأرقام نفسها.</p><div>${row('صافي أموالي', line(n))}${row('البنك', line(pl.bank))}${row('جوال باي', line(pl.jawwal))}${own.map(([t, v]) => row('حق ' + esc(t), line(v))).join('')}${row('العمليات', live(d.ops))}${row('الاشتراكات', live(d.subs))}${row('حركات الذهب', live(d.gold))}</div>${had ? `<p class="err">عندك هون ${had} عمليات مسجلة. النقل بيحل محل كل بيانات المال الموجودة.</p>` : ''}${ERR}<button class="cta" value="ok">${had ? 'استبدلي وانقلي' : 'انقلي البيانات'}</button>`);
    sheet.on = { ok: () => { const e = run(() => { M.data = d; }, 'انتقلت بيانات حساباتي', true); return e ? fail(e) : undefined; } };
  };
  document.getElementById('app').addEventListener('change', async (e) => {
    if (e.target.id !== 'mfile' || !e.target.files[0]) return;
    let j = null; try { j = JSON.parse(await e.target.files[0].text()); } catch (x) { /* ليس JSON */ }
    e.target.value = '';
    if (j && j.format === 'hesabati-backup' && j.kdf && j.cipher) return hesabati(j);
    if (!j || j.kind !== 'planner-money') { say('هذا الملف مش نسخة من مخططي ولا من حساباتي'); return render(); }
    open(`${top('استرجاع نسخة المال')}<p class="s">النسخة بتحل محل بيانات المال الموجودة الآن.</p>${pass('p', 'كلمة سر الملف')}${ERR}<button class="cta" value="ok">استرجاع</button>`);
    sheet.on = { ok: (f) => {
      const p = f.p.value;
      (async () => { let txt; try { txt = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(j.iv) }, await key(p, un64(j.salt)), un64(j.data))); } catch (x) { return fail('كلمة السر غلط أو الملف تالف'); } let d; try { d = M.clean(JSON.parse(txt)); } catch (x) { return fail('الملف مش سليم. بياناتك ما تغيّرت'); } const err = run(() => { M.data = d; }, 'رجعت نسخة المال', true); if (err) return fail(err); sheet.close(); })();
      return false;
    } };
  });
})();
window.App.start();
