/* منطق المال على طريقة «حساباتي»: لمن المبلغ؟ وين؟ وبأي عملة؟
   الأرصدة لا تُحفظ، بل تُحسب من العمليات كل مرة. المبالغ بالسنت والأغورة، والذهب بالملغرام.
   البيانات على هذا الجهاز فقط، ومنفصلة عن بيانات المخطط ولا تدخل في المزامنة. */
(function (root) {
  const C = root.Core || require('./core.js'), KEY = 'planner.money.v1';
  const CUR = { USD: '$', ILS: '₪' }, PLACES = { bank: 'البنك', jawwal: 'جوال باي' }, KARATS = [18, 21, 22, 24];
  const TYPES = {
    expense: { t: 'مصروف', d: 'دفعتِ ثمن شي' }, income: { t: 'دخل', d: 'وصلك مال' }, move: { t: 'نقل', d: 'بين البنك وجوال باي' }, fx: { t: 'صرف عملة', d: 'دولار بشيكل أو العكس' },
    deposit: { t: 'إيداع في حساب', d: 'حدا أعطاكِ مال تمسكيه إله' }, withdraw: { t: 'سحب من حساب', d: 'أعطيتِ صاحب الأمانة من ماله' }, borrow: { t: 'استلاف من حساب', d: 'أخذتِ لنفسك من أمانة عندك' }, giveback: { t: 'إعادة إلى حساب', d: 'رجّعتِ اللي استلفتيه' },
    lend: { t: 'إقراض', d: 'أعطيتِ حدا دين' }, collect: { t: 'دفعة من مدين', d: 'حدا رجّع من دينه' },
    settle: { t: 'سداد دين عليّ', d: 'دفعتِ من دين عليكِ' }, open: { t: 'رصيد افتتاحي', d: 'المال الموجود يوم البداية' }, debt: { t: 'دين قائم', d: 'دين من قبل، ما بيغيّر الرصيد' }
  };
  const cats = () => ({
    out: [['food', 'طعام وبقالة'], ['move', 'مواصلات'], ['bills', 'فواتير'], ['home', 'بيت'], ['health', 'صحة'], ['wear', 'ملابس'], ['subs', 'اشتراكات وبرامج عمل'], ['gift', 'هدايا ومناسبات'], ['other', 'أخرى']].map(([id, t]) => ({ id, t })),
    in: [['work', 'عمل التصميم (عملاء)'], ['gift', 'هدية'], ['other', 'أخرى']].map(([id, t]) => ({ id, t }))
  });
  const blank = () => ({ v: 1, people: [], ops: [], subs: [], gold: [], cats: cats(), rate: null, backupAt: null });

  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s), str = (s, n) => String(s == null ? '' : s).slice(0, n);
  const pos = (n) => Number.isSafeInteger(n) && n > 0 && n < 1e13, amt = (n) => (pos(n) ? n : null);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // يقبل السليم فقط، سواء من الجهاز أو من ملف نسخة
  function clean(d) {
    if (!d || d.v !== 1 || !Array.isArray(d.ops) || !Array.isArray(d.people)) throw new Error('bad');
    const b = blank(), base = (x) => ({ id: str(x.id, 40), at: +x.at || 0, del: !!x.del });
    b.people = d.people.filter((p) => p && p.id && p.id !== 'me' && p.name).map((p) => Object.assign(base(p), { name: str(p.name, 60) }));
    b.ops = d.ops.filter((o) => o && o.id && has(TYPES, o.type) && isDay(o.date) && amt(o.amt) && has(CUR, o.cur)).map((o) => Object.assign(base(o), {
      type: o.type, date: o.date, amt: o.amt, cur: o.cur, place: has(PLACES, o.place) ? o.place : 'bank', to: has(PLACES, o.to) ? o.to : null, amt2: amt(o.amt2), cur2: has(CUR, o.cur2) ? o.cur2 : null,
      owner: o.owner ? str(o.owner, 40) : null, who: str(o.who, 60), dir: o.dir === 'out' ? 'out' : 'in', debt: o.debt ? str(o.debt, 40) : null, cat: str(o.cat, 40), sub: o.sub ? str(o.sub, 40) : null, got: o.type === 'debt' && o.dir === 'out' && !o.owner && has(PLACES, o.got) ? o.got : null, note: str(o.note, 200) }));
    b.subs = (d.subs || []).filter((s) => s && s.id && s.name && isDay(s.next) && amt(s.amt) && has(CUR, s.cur)).map((s) => Object.assign(base(s), {
      name: str(s.name, 80), amt: s.amt, cur: s.cur, place: s.cur === 'ILS' && s.place === 'jawwal' ? 'jawwal' : 'bank', every: Number.isInteger(s.every) && s.every > 0 && s.every <= 60 ? s.every : 1, next: s.next, day: s.day >= 1 && s.day <= 31 ? Math.floor(s.day) : C.parts(s.next).d, off: !!s.off }));
    b.gold = (d.gold || []).filter((g) => g && g.id && isDay(g.date) && amt(g.mg) && KARATS.includes(g.k)).map((g) => Object.assign(base(g), { kind: g.kind === 'out' ? 'out' : 'in', mg: g.mg, k: g.k, place: str(g.place, 60), date: g.date, usd: amt(g.usd), aed: amt(g.aed), note: str(g.note, 200) }));
    ['out', 'in'].forEach((k) => {
      const L = d.cats && Array.isArray(d.cats[k]) ? d.cats[k].filter((c) => c && c.id && c.t).map((c) => ({ id: str(c.id, 40), t: str(c.t, 40) })) : b.cats[k];
      b.cats[k] = L.concat(b.cats[k].filter((c) => (c.id === 'other' || c.id === 'subs') && !L.some((x) => x.id === c.id)));
    });
    b.rate = typeof d.rate === 'number' && d.rate > 0 && d.rate < 1000 ? d.rate : null; b.backupAt = isDay(d.backupAt) ? d.backupAt : null;
    return b;
  }

  const M = { data: blank(), broken: false, CUR, PLACES, KARATS, TYPES, clean };
  M.load = () => {
    let raw = null;
    try { raw = root.localStorage.getItem(KEY); if (raw) M.data = clean(JSON.parse(raw)); }
    catch (e) { M.broken = true; try { if (raw) root.localStorage.setItem(KEY + '.damaged', raw); } catch (x) { /* المساحة ممتلئة */ } }
  };
  M.save = () => { try { if (root.localStorage) root.localStorage.setItem(KEY, JSON.stringify(M.data)); return true; } catch (e) { return false; } };
  M.snapshot = () => JSON.stringify(M.data);
  M.restore = (s) => { M.data = JSON.parse(s); M.save(); };
  M.wipe = () => { M.data = blank(); try { root.localStorage.removeItem(KEY); root.localStorage.removeItem(KEY + '.damaged'); } catch (e) { /* لا شيء */ } };
  M.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // كل تغيير يمر من هنا: يُحفظ كاملاً أو لا يُحفظ أبداً. يرجع نص الخطأ أو null
  // whole: بيانات كاملة من نسخة، فتُقبل بأرصدتها كما هي
  M.tx = (fn, whole) => {
    const snap = M.snapshot(), was = M.state().bal;
    let err; try { fn(M.data); err = M.problem(was, whole); } catch (e) { M.data = JSON.parse(snap); throw e; }
    if (!err && !M.save()) err = 'ما قدرت أحفظ على الجهاز. المساحة ممتلئة أو التصفح خاص.';
    if (err) M.data = JSON.parse(snap);
    return err;
  };
  M.op = (o) => Object.assign({ place: 'bank', to: null, amt2: null, cur2: null, owner: 'me', who: '', dir: 'in', debt: null, cat: '', sub: null, got: null, note: '' }, o, { id: o.id || M.id(), at: Date.now(), del: false });

  const live = (L) => L.filter((x) => !x.del);
  M.ops = () => live(M.data.ops).sort((a, b) => (a.date === b.date ? b.at - a.at : a.date < b.date ? 1 : -1));
  M.people = () => live(M.data.people);
  M.name = (id) => { if (id === 'me') return 'أموالي'; const p = M.data.people.find((x) => x.id === id); return p ? p.name : '؟'; };
  M.find = (k, id) => M.data[k].find((x) => x.id === id);

  const effects = (o, loan) => {
    const a = o.amt, p = o.place, c = o.cur, w = o.owner;
    switch (o.type) {
      case 'open': case 'deposit': case 'income': return [[w, p, c, a]];
      case 'expense': case 'withdraw': case 'lend': return [[w, p, c, -a]];
      case 'settle': return [['me', p, c, -a]];
      case 'move': return [[w, p, c, -a], [w, o.to, c, a]];
      case 'fx': return [[w, p, c, -a], [w, o.to, o.cur2, o.amt2]];
      case 'borrow': return [[w, p, c, -a], ['me', p, c, a]];
      case 'giveback': return [['me', p, c, -a], [w, p, c, a]];
      case 'collect': return loan ? [[loan.owner, p, c, a]] : [];
      // دين جديد عليّ دخل مبلغه رصيدي. الدين القائم من قبل بلا got فلا يغيّر شيئاً
      case 'debt': return o.got && o.dir === 'out' && !o.owner ? [['me', o.got, c, a]] : [];
      default: return [];
    }
  };
  const two = () => ({ USD: 0, ILS: 0 });
  // كم نقص الدين بالدفعة: يختلف عن المبلغ إذا كانت الدفعة بعملة ثانية
  const cut = (o) => (o.type !== 'fx' && o.amt2 && o.cur2 ? o.amt2 : o.amt);
  M.state = () => {
    const bal = {}, owe = {}, loans = [], ops = live(M.data.ops), by = {};
    const acc = (w) => bal[w] || (bal[w] = { bank: two(), jawwal: two() });
    acc('me');
    ops.forEach((o) => {
      if (o.type === 'lend' || (o.type === 'debt' && (o.dir === 'in' || !o.owner))) { by[o.id] = { op: o, dir: o.type === 'lend' ? 'in' : o.dir, owner: o.owner, who: o.who, paid: 0, left: o.amt }; loans.push(by[o.id]); }
    });
    ops.forEach((o) => {
      const L = by[o.debt];
      effects(o, L).forEach(([w, p, c, n]) => { acc(w)[p][c] += n; });
      if ((o.type === 'collect' || o.type === 'settle') && L) { L.paid += cut(o); L.left -= cut(o); }
      // ما عليّ لصاحب أمانة: استلاف أو دين قائم له، ناقص ما رجّعته
      if (o.type === 'borrow' || o.type === 'giveback' || (o.type === 'debt' && o.dir === 'out' && o.owner)) (owe[o.owner] || (owe[o.owner] = two()))[o.type === 'giveback' ? o.cur2 || o.cur : o.cur] += o.type === 'giveback' ? -cut(o) : o.amt;
    });
    return { bal, owe, loans, by };
  };
  const sum = (b) => ({ USD: b.bank.USD + b.jawwal.USD, ILS: b.bank.ILS + b.jawwal.ILS });
  // صافي أموالي = أموالي + ما لي عند الناس من مالي − ما عليّ للناس
  M.net = (s) => {
    s = s || M.state(); const n = sum(s.bal.me);
    s.loans.forEach((l) => { if (l.dir === 'in' && l.owner === 'me') n[l.op.cur] += l.left; if (l.dir === 'out') n[l.op.cur] -= l.left; });
    for (const k in s.owe) { n.USD -= s.owe[k].USD; n.ILS -= s.owe[k].ILS; }
    return n;
  };
  M.approx = (n) => (M.data.rate ? Math.round((n.USD * M.data.rate + n.ILS) / 100) : null);
  M.places = (s) => { const r = { bank: two(), jawwal: two() }; for (const w in s.bal) for (const p in r) for (const c in CUR) r[p][c] += s.bal[w][p][c]; return r; };
  // حساب شخص: ما عندي له + ما عليّ له + ما أقرضتُه من ماله
  M.person = (id, s) => {
    const b = s.bal[id] || { bank: two(), jawwal: two() }, held = sum(b), owe = s.owe[id] || two(), lent = two();
    s.loans.forEach((l) => { if (l.dir === 'in' && l.owner === id) lent[l.op.cur] += l.left; });
    return { bal: b, held, owe, lent, full: { USD: held.USD + owe.USD + lent.USD, ILS: held.ILS + owe.ILS + lent.ILS } };
  };
  M.goldSum = () => { const r = {}; live(M.data.gold).forEach((g) => { const k = g.place + '|' + g.k; r[k] = (r[k] || 0) + (g.kind === 'in' ? g.mg : -g.mg); }); return r; };

  M.problem = (was, whole) => {
    const d = M.data, ids = new Set(live(d.people).map((p) => p.id)); ids.add('me');
    for (const o of live(d.ops)) {
      if (!pos(o.amt) || !isDay(o.date)) return 'اكتبي مبلغاً صحيحاً وتاريخاً';
      if ((o.cur === 'USD' && (o.place !== 'bank' || o.got === 'jawwal')) || (o.type === 'move' && (o.cur !== 'ILS' || !o.to || o.to === o.place))) return 'جوال باي بيقبل الشيكل بس';
      if (o.type === 'fx' && (!pos(o.amt2) || !o.cur2 || o.cur2 === o.cur || !o.to || (o.cur2 === 'USD' && o.to !== 'bank'))) return 'اكتبي المبلغين: اللي أعطيتيه واللي أخذتيه';
      const loose = o.type === 'collect' || o.type === 'settle' || (o.type === 'debt' && o.dir === 'out');
      if (!loose && !ids.has(o.owner)) return 'صاحب هذا المبلغ محذوف. رجّعي حسابه أولاً';
      if (o.type === 'debt' && o.dir === 'out' && o.owner && (o.owner === 'me' || !ids.has(o.owner))) return 'صاحب هذا المبلغ محذوف. رجّعي حسابه أولاً';
      if (/^(deposit|withdraw|borrow|giveback)$/.test(o.type) && o.owner === 'me') return 'اختاري صاحب الحساب';
      if ((o.type === 'lend' || (o.type === 'debt' && (o.dir === 'in' || !o.owner))) && !o.who.trim()) return 'اكتبي اسم الشخص';
    }
    const s = M.state();
    for (const o of live(d.ops)) if (o.type === 'collect' || o.type === 'settle') {
      const l = s.by[o.debt];
      if (!l || l.dir !== (o.type === 'collect' ? 'in' : 'out')) return 'هذا الدين إله دفعات. الدين ودفعاته لازم يكونوا مع بعض: احذفي الدفعات أولاً، أو رجّعي الدين';
      if (l.op.cur !== (o.cur2 || o.cur)) return 'الدفعة لازم تكون بعملة الدين';
      if (l.left < 0) return 'مجموع الدفعات أكبر من الدين';
    }
    for (const k in s.owe) for (const c in CUR) if (s.owe[k][c] < 0) return 'المبلغ أكبر من اللي استلفتيه من ' + M.name(k);
    for (const k in s.bal) if (k !== 'me') for (const p in PLACES) for (const c in CUR) if (s.bal[k][p][c] < 0 && !whole && !(was && was[k] && s.bal[k][p][c] >= was[k][p][c])) return `مال ${M.name(k)} في ${PLACES[p]} ما بيكفي (${CUR[c]})`;
    const g = M.goldSum(); for (const k in g) if (g[k] < 0) return 'ما في هالقد ذهب بهذا المكان والعيار';
    return null;
  };

  /* الاشتراكات */
  M.subs = () => live(M.data.subs).sort((a, b) => (a.next < b.next ? -1 : 1));
  M.due = (today) => M.subs().filter((s) => !s.off && C.diff(today, s.next) <= 3);
  M.advance = (s) => { const p = C.parts(C.addMonths(C.make(C.parts(s.next).y, C.parts(s.next).m, 1), s.every)); return C.make(p.y, p.m, Math.min(s.day, C.daysIn(p.y, p.m))); };
  M.paySub = (d, id, cents, date) => { const s = d.subs.find((x) => x.id === id); d.ops.push(M.op({ type: 'expense', amt: cents, cur: s.cur, place: s.place, cat: 'subs', sub: id, note: s.name, date })); s.amt = cents; s.next = M.advance(s); s.at = Date.now(); };

  M.report = (y, m, cur) => {
    const pre = y + '-' + C.pad(m), r = { in: 0, out: 0, cats: {}, subs: {}, sold: 0, bought: 0 };
    live(M.data.ops).filter((o) => o.date.startsWith(pre) && o.owner === 'me').forEach((o) => {
      if (o.type === 'fx') { if (o.cur === 'USD') r.sold += o.amt; else r.bought += o.amt2; }
      if (o.cur !== cur) return;
      if (o.type === 'income') r.in += o.amt;
      if (o.type === 'expense') { r.out += o.amt; r.cats[o.cat] = (r.cats[o.cat] || 0) + o.amt; if (o.sub) r.subs[o.note] = (r.subs[o.note] || 0) + o.amt; }
    });
    return r;
  };
  M.cat = (k, id) => (M.data.cats[k].find((c) => c.id === id) || { t: 'أخرى' }).t;
  M.guess = (t) => {
    const g = /قهو|[اأ]كل|غدا|عشا|فطور|مطعم|سوبر|بقال|خضر|خبز|حلو|شاي|لحم|فواك/.test(t) ? 'food' : /تكسي|تاكسي|مواصل|بنزين|باص|سيار|طريق/.test(t) ? 'move' : /النت|نت$|[اإ]نترنت|كهرب|فاتور|رصيد|غاز/.test(t) ? 'bills' : /دوا|دكتور|علاج|صيدل|طبيب|سنان/.test(t) ? 'health' : /ملابس|بلوز|فستان|حذاء|جزم|بنطل|جاكيت/.test(t) ? 'wear' : /هدي|عيد|عرس/.test(t) ? 'gift' : /اشتراك|adobe|canva|figma|برنامج/i.test(t) ? 'subs' : /بيت|[اأ]ثاث|جار/.test(t) ? 'home' : 'other';
    return M.data.cats.out.some((c) => c.id === g) ? g : 'other';
  };

  /* الأرقام */
  M.fmt = (c, cur, sign) => { const a = Math.abs(c) / 100; return (c < 0 ? '−' : sign ? '+' : '') + (CUR[cur] || '') + a.toLocaleString('en-US', { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  M.num = (s) => {
    let t = String(s == null ? '' : s).trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[٬\s]/g, '');
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, ''); else t = t.replace(',', '.');
    return /^\d+(\.\d+)?$/.test(t) ? +t : null;
  };
  M.cents = (s) => { const n = M.num(s); return n === null ? null : amt(Math.round(n * 100)); };

  /* تحويل نسخة «حساباتي» (الإصدار 2) إلى بيانات المال هنا. يرمي خطأ إذا لم تنتقل كاملة */
  const CAT = { c_food: 'food', c_transport: 'move', c_bills: 'bills', c_home: 'home', c_health: 'health', c_clothes: 'wear', c_subs: 'subs', c_gifts: 'gift', c_other_exp: 'other', c_design: 'work', c_gift_in: 'gift', c_other_inc: 'other' };
  const KIND = { expense: 'expense', income: 'income', transfer: 'move', exchange: 'fx', deposit: 'deposit', withdraw: 'withdraw', borrow: 'borrow', repay: 'giveback', lend: 'lend', collect: 'collect', opening: 'open', debt_open: 'debt' };
  M.fromHesabati = (h) => {
    if (!h || h.app !== 'hesabati' || !['transactions', 'accounts', 'categories'].every((k) => Array.isArray(h[k]))) throw new Error('bad');
    const T = h.transactions, gold = h.gold || [], subs = h.subscriptions || [], b = blank(), meta = (x) => ({ id: x.id, at: x.createdAt || 0, del: !!x.deleted });
    const cat = (id) => (has(CAT, id) ? CAT[id] : id || 'other'), src = {}, left = {};
    T.forEach((t) => { src[t.id] = t; left[t.id] = t.amount; });
    b.people = h.accounts.map((a) => Object.assign(meta(a), { name: a.name }));
    b.ops = T.slice().sort((x, y) => (x.date === y.date ? (x.createdAt || 0) - (y.createdAt || 0) : x.date < y.date ? -1 : 1)).map((t) => {
      const o = Object.assign(M.op({}), meta(t), { type: has(KIND, t.type) ? KIND[t.type] : '', date: t.date, amt: t.amount, cur: t.currency, place: t.place || 'bank', note: t.note || '', owner: t.owner || 'me' });
      if (t.type === 'expense' || t.type === 'income') { o.cat = cat(t.categoryId); if (t.subscriptionId) { o.sub = t.subscriptionId; o.note = [t.subName, t.note].filter(Boolean).join('، '); } }
      if (t.type === 'transfer' || t.type === 'exchange') o.to = t.placeTo;
      if (t.type === 'exchange') { o.cur2 = t.currencyTo; o.amt2 = t.amountTo; }
      if (/^(deposit|withdraw|borrow|repay)$/.test(t.type)) o.owner = t.accountId;
      if (t.type === 'lend' || t.type === 'debt_open') o.who = String(t.person || '').trim().replace(/\s+/g, ' ');
      if (t.type === 'debt_open') { o.dir = t.debtKind === 'payable' ? 'out' : 'in'; if (o.dir === 'out') o.owner = t.accountId; }
      if (t.type === 'repay' || t.type === 'collect') {
        const d = src[t.debtId]; if (!d) throw new Error('debt');
        let n = t.currency === d.currency ? t.amount : Math.round(t.currency === 'USD' ? t.amount * t.rate : t.amount / t.rate);
        if (!t.deleted) { if (n === left[d.id] + 1) n--; left[d.id] -= n; } // «حساباتي» يسمح بفرق تقريب أغورة واحدة
        if (n !== t.amount || t.currency !== d.currency) { o.amt2 = n; o.cur2 = d.currency; }
        if (t.type === 'collect') { o.debt = d.id; o.owner = null; }
      }
      return o;
    });
    b.subs = subs.map((s) => Object.assign(meta(s), { name: s.name, amt: s.amount, cur: s.currency, place: s.place, every: s.months, next: s.nextDate, off: s.status === 'cancelled' }));
    b.gold = gold.map((g) => Object.assign(meta(g), { kind: g.kind, mg: g.mg, k: g.karat, place: ((h.goldPlaces || []).find((p) => p.id === g.placeId) || { name: 'غير محدد' }).name.replace(/\|/g, ' '), date: g.date, usd: g.costUSD, aed: g.costAED, note: g.note || '' }));
    const list = (k) => h.categories.filter((c) => c.kind === k).sort((x, y) => (x.order || 0) - (y.order || 0)).map((c) => ({ id: cat(c.id), t: c.name })).sort((x, y) => (x.id === 'other') - (y.id === 'other'));
    b.cats = { out: list('expense'), in: list('income') }; b.rate = h.settings && h.settings.rate;
    const r = clean(b);
    if (r.ops.length !== T.length || r.people.length !== h.accounts.length || r.gold.length !== gold.length || r.subs.length !== subs.length) throw new Error('lost');
    return r;
  };

  root.Money = M;
  if (typeof module !== 'undefined') module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
