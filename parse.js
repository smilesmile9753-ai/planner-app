/* فهم الجمل المكتوبة باللهجة الفلسطينية */
(function (root) {
  const C = root.Core || require('./core.js');
  const norm = (s) => s
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/^[،,.؟?!؛"'()\-]+|[،,.؟?!؛"'()\-]+$/g, '')
    .replace(/ء$/, '');

  const WD = { 'احد': 0, 'اثنين': 1, 'اتنين': 1, 'تنين': 1, 'ثلاثا': 2, 'تلاتا': 2, 'اربعا': 3, 'خميس': 4, 'جمعه': 5, 'سبت': 6 };
  const weekday = (n, needAl) => {
    if (!n || n === 'واحد') return undefined;
    const m = n.match(/^(و|ب)?(ال)?(.+)$/);
    if (!m || (needAl && !m[2])) return undefined;
    return Object.prototype.hasOwnProperty.call(WD, m[3]) ? WD[m[3]] : undefined;
  };
  const MON = { 'يناير': 1, 'فبراير': 2, 'شباط': 2, 'مارس': 3, 'اذار': 3, 'ابريل': 4, 'نيسان': 4, 'مايو': 5, 'ايار': 5, 'يونيو': 6, 'حزيران': 6, 'يوليو': 7, 'تموز': 7, 'اغسطس': 8, 'اب': 8, 'سبتمبر': 9, 'ايلول': 9, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
  const FIRST = /^(ال)?اول$/, SECOND = /^(ال)?(ثاني|تاني)$/;
  const HOURS = { 'وحده': 1, 'واحده': 1, 'تنتين': 2, 'ثنتين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'ثمانيه': 8, 'تسعه': 9, 'عشره': 10, 'حداشر': 11, 'اطناش': 12, 'تناش': 12 };
  const PART = { 'الصبح': 'morning', 'صباحا': 'morning', 'الضهر': 'noon', 'الظهر': 'noon', 'ظهرا': 'noon', 'العصر': 'asr', 'عصرا': 'asr', 'المسا': 'evening', 'مسا': 'evening', 'مساء': 'evening', 'بالليل': 'night', 'الليل': 'night', 'ليلا': 'night' };
  const PARTS = { morning: { t: 'الصبح', min: 480 }, noon: { t: 'الضهر', min: 750 }, asr: { t: 'العصر', min: 930 }, evening: { t: 'المسا', min: 1080 }, night: { t: 'بالليل', min: 1260 } };
  const PRAY = { 'الفجر': 'fajr', 'الضهر': 'dhuhr', 'الظهر': 'dhuhr', 'العصر': 'asr', 'المغرب': 'maghrib', 'العشا': 'isha' };
  const CUR = { 'شيكل': 'ILS', 'شيقل': 'ILS', 'شواكل': 'ILS', 'شواقل': 'ILS', '₪': 'ILS', 'دولار': 'USD', 'دولارات': 'USD', '$': 'USD' };
  const HABIT = /^(ال)?(امشي|مشي|اقرا|قراءه|قرايه|اتمرن|تمرين|رياضه|اشرب|انام|اصحي|اتعلم|ادرس|احفظ|اكتب|اتامل|اركض|العب|اصلي|اذكار|ورد|ارسم|اتدرب)$/;
  const IMPORTANT = /^(ال)?(امتحان|اختبار|موعد|تسليم|مقابله)$/;
  const FILL = /^(بدي|لازم|ذكرني|ذكريني|حابه|ناويه)$/, TAIL = /^(في|ب|على|علي|يوم|عند|من)$/;

  const applyPart = (h, p) => {
    if (p === 'morning') return h === 12 ? 0 : h;
    if (p === 'noon') return h >= 10 ? h : h + 12;
    if (p === 'night') return h === 12 ? 0 : h <= 4 ? h : h + 12;
    return h === 12 ? 12 : h + 12;
  };

  function parseLine(raw, opt) {
    const today = opt.today, base = opt.base || today;
    const T = raw.trim().split(/\s+/).filter(Boolean).map((o) => ({ o, n: norm(o), used: false }));
    const n = (i) => (T[i] && !T[i].used ? T[i].n : '');
    const use = (...ix) => ix.forEach((i) => { if (T[i]) T[i].used = true; });
    const title = () => {
      const left = T.filter((t) => !t.used && t.n);
      while (left.length > 1 && FILL.test(left[0].n)) left.shift();
      while (left.length > 1 && TAIL.test(left[left.length - 1].n)) left.pop();
      return left.map((t) => t.o).join(' ').replace(/[،,.]+$/, '');
    };

    // المال: المبلغ أولاً، ثم التاريخ والتكرار مع باقي الجملة
    let money = null;
    const verb = T.length ? T[0].n : '', fxVerb = /^(حولت|بعت)$/.test(verb), spent = /^(صرفت|دفعت)$/.test(verb);
    for (let i = 0; i < T.length && !money; i++) {
      const m = n(i).match(/^(?:ب)?([₪$])?(\d+(?:\.\d+)?)([₪$])?$/);
      if (!m) continue;
      const near = CUR[m[1] || m[3]] || CUR[n(i + 1)], cur = near || (spent && !T.some((t) => CUR[t.n]) ? 'ILS' : null);
      if (!cur || !+m[2]) continue;
      use(i); if (near && !(m[1] || m[3])) use(i + 1);
      if (n(i - 1) === 'ب') use(i - 1);
      money = { kind: 'money', mk: 'expense', title: '', amount: +m[2], cur, place: null, to: null, rate: null, date: null, day: null, income: T.some((t) => /^(ال)?راتب$|^وصل(ني|تني)$|^قبضت$|^دخل$|^اجاني$/.test(t.n)) };
      if (money.income) money.mk = 'income';
    }
    if (money) {
      for (let i = 0; i < T.length; i++) {
        const rt = n(i + 1).match(/^\d+(?:\.\d+)?$/);
        if (/^(على|علي|بسعر)$/.test(n(i)) && rt && +rt[0] > 0 && (fxVerb || spent)) { money.rate = +rt[0]; use(i, i + 1); }
        const jw = n(i).match(/^(ل|ب)?(ال)?جوال$/) && n(i + 1) === 'باي', bk = /^(ل|ب|لل|بال)?(ال)?بنك$/.test(n(i));
        if (!jw && !bk) continue;
        const p = jw ? 'jawwal' : 'bank', to = /^ل/.test(n(i)) || /^(ل|على|علي)$/.test(n(i - 1));
        if (/^(من|على|علي|ل|في|ب)$/.test(n(i - 1))) use(i - 1);
        use(i); if (jw) use(i + 1);
        if (to && !money.income) money.to = p; else money.place = p;
      }
      if (verb === 'حولت' && money.cur === 'ILS' && (money.to || money.place)) {
        money.mk = 'move'; const other = { bank: 'jawwal', jawwal: 'bank' };
        money.to = money.to || other[money.place]; money.place = other[money.to];
      } else {
        if (money.cur === 'USD' && (fxVerb || (spent && money.rate))) money.mk = 'fx';
        else if (verb === 'صرفت' && money.cur === 'USD' && !T.some((t, i) => i && !t.used && t.n)) money.mk = 'ask';
        if (money.mk !== 'fx' && money.mk !== 'ask' && money.to) { money.place = money.to; money.to = null; }
      }
      if (spent || fxVerb || /^(بدفع|ادفع)$/.test(verb)) use(0);
      if (spent) { const i = T.findIndex((t) => !t.used); if (/^(على|علي)$/.test(n(i))) use(i); }
    }

    // درس منجز: «خلصت درس التكامل»
    const lesson = !money && ((/^(خلصت|انهيت)$/.test(verb) && T.some((t) => /^(ال)?درس$/.test(t.n))) || (verb === 'درست' && T.length > 1));
    if (lesson) use(0);
    const r = { kind: 'task', title: '', date: null, time: null, part: null, anchor: null, repeat: null, ask: null, important: false };

    // التكرار
    for (let i = 0; i < T.length && !r.repeat; i++) {
      if (n(i) === 'يوميا') { r.repeat = { type: 'daily' }; use(i); break; }
      if (n(i) !== 'كل') continue;
      let k = i + 1;
      if (n(k) === 'يوم' && weekday(n(k + 1)) === undefined) { r.repeat = { type: 'daily' }; use(i, k); break; }
      if (n(k) === 'اسبوع') { r.repeat = { type: 'weekly', days: [C.dow(base)] }; use(i, k); break; }
      if (n(k) === 'شهر') {
        r.repeat = { type: 'monthly', day: C.parts(base).d }; use(i, k);
        if (n(k + 1) === 'يوم' && /^\d{1,2}$/.test(n(k + 2)) && +n(k + 2) >= 1 && +n(k + 2) <= 31) { r.repeat.day = +n(k + 2); use(k + 1, k + 2); }
        break;
      }
      if (n(k) === 'يوم') k++;
      const days = [];
      let j = k;
      while (weekday(n(j)) !== undefined && (j === k || /^و/.test(n(j)))) { days.push(weekday(n(j))); j++; }
      if (days.length) { r.repeat = { type: 'weekly', days }; for (let q = i; q < j; q++) use(q); }
    }

    // التاريخ
    const setDate = (iso, ...ix) => {
      r.date = iso; use(...ix);
      const p = Math.min(...ix) - 1;
      if (/^(يوم|في|ب)$/.test(n(p))) use(p);
    };
    const future = (m, d, y) => {
      if (m < 1 || m > 12 || d < 1 || d > 31) return null;
      let yy = y || C.parts(today).y;
      if (d > C.daysIn(yy, m)) return null;
      if (!y && C.make(yy, m, d) < today) yy++;
      return C.make(yy, m, d);
    };
    for (let i = 0; i < T.length && !r.date; i++) {
      const w = n(i);
      if (!w) continue;
      let m;
      if (w === 'بعد' && /^بكر[اه]$/.test(n(i + 1))) setDate(C.add(today, 2), i, i + 1);
      else if (/^بكر[اه]$/.test(w)) setDate(C.add(today, 1), i);
      else if (w === 'اليوم' || w === 'هلا' || w === 'الليله') setDate(today, i);
      else if (w === 'بعد' && n(i + 1) === 'يومين') setDate(C.add(today, 2), i, i + 1);
      else if (w === 'بعد' && n(i + 1) === 'اسبوع') setDate(C.add(today, 7), i, i + 1);
      else if (w === 'بعد' && n(i + 1) === 'اسبوعين') setDate(C.add(today, 14), i, i + 1);
      else if (w === 'بعد' && /^\d{1,3}$/.test(n(i + 1)) && /^(ايام|يوم)$/.test(n(i + 2))) setDate(C.add(today, +n(i + 1)), i, i + 1, i + 2);
      else if ((m = w.match(/^(\d{1,2})[/\-](\d{1,2})(?:[/\-](\d{4}))?$/))) { const d = future(+m[2], +m[1], +m[3] || 0); if (d) setDate(d, i); }
      else if (/^\d{1,2}$/.test(w)) {
        const a = n(i + 1), b = n(i + 2);
        let mo = MON[a], ix = [i, i + 1];
        if (a === 'كانون' || a === 'تشرين') {
          if (FIRST.test(b)) mo = a === 'كانون' ? 12 : 10; else if (SECOND.test(b)) mo = a === 'كانون' ? 1 : 11;
          ix.push(i + 2);
        }
        if (mo) {
          const e = ix[ix.length - 1] + 1, y = /^20\d\d$/.test(n(e)) ? +n(e) : 0;
          const d = future(mo, +w, y);
          if (d) { if (y) ix.push(e); setDate(d, ...ix); }
        } else if (n(i - 1) === 'يوم') {
          const p = C.parts(today), d = +w;
          let y = p.y, mm = p.m;
          if (d >= 1 && d <= 31) {
            while (d > C.daysIn(y, mm) || C.make(y, mm, d) < today) { mm++; if (mm > 12) { mm = 1; y++; } }
            setDate(C.make(y, mm, d), i);
          }
        }
      } else if (!r.repeat && weekday(w, true) !== undefined) {
        const next = /^(الجاي|الجايه|القادم|القادمه)$/.test(n(i + 1));
        let gap = (weekday(w, true) - C.dow(today) + 7) % 7;
        if (gap === 0 && next) gap = 7;
        if (next) setDate(C.add(today, gap), i, i + 1); else setDate(C.add(today, gap), i);
      }
    }

    if (money) {
      money.date = r.date || base; money.title = title();
      if (money.mk === 'expense' && r.repeat && r.repeat.type === 'monthly') {
        money.mk = 'sub'; money.day = r.repeat.day; let d = money.date;
        while (!hits(r.repeat, d)) d = C.add(d, 1);
        money.date = d;
      }
      return money;
    }
    if (lesson) return { kind: 'lesson', title: title(), date: r.date && r.date < today ? r.date : base < today ? base : today };

    // قبل وبعد الصلاة
    for (let i = 0; i < T.length; i++) {
      if (/^(بعد|قبل|وقت)$/.test(n(i)) && PRAY[n(i + 1)]) {
        r.anchor = { p: PRAY[n(i + 1)], w: T[i].n }; use(i, i + 1); break;
      }
    }

    // الساعة
    if (!r.anchor) for (let i = 0; i < T.length; i++) {
      const word = /^(ب|عال|ع)?ال?ساعه$/.test(n(i)) || n(i) === 'الساعه';
      const k = word ? i + 1 : i;
      const m = n(k).match(/^(\d{1,2})(?::(\d{2}))?(ص|م)?$/);
      let h = m ? +m[1] : word ? HOURS[n(k)] : undefined;
      if (h === undefined || h > 23) continue;
      let mi = m && m[2] ? +m[2] : 0, e = k + 1, half = [];
      if (mi > 59) continue;
      if (n(e) === 'ونص') { mi = 30; half.push(e++); }
      else if (n(e) === 'وربع') { mi = 15; half.push(e++); }
      else if (n(e) === 'وتلت') { mi = 20; half.push(e++); }
      else if (n(e) === 'الا' && n(e + 1) === 'ربع') { mi = 45; h -= 1; half.push(e, e + 1); e += 2; }
      const part = PART[n(e)], suf = (m && m[3]) || (/^[صم]$/.test(n(e)) ? n(e) : '');
      if (!word && !part && !suf && !(m && m[2])) continue;
      if (word) use(i);
      use(k, ...half);
      if (part || (suf && !(m && m[3]))) use(e);
      if (/^(على|علي|ع)$/.test(n((word ? i : k) - 1))) use((word ? i : k) - 1);
      if (h < 0) h = 12;
      if (h === 0 && half.length > 1) h = 12;
      if (h > 12 || (h === 0 && !half.length)) r.time = C.pad(h) + ':' + C.pad(mi);
      else if (part) r.time = C.pad(applyPart(h, part)) + ':' + C.pad(mi);
      else if (suf) r.time = C.pad(suf === 'ص' ? h % 12 : (h % 12) + 12) + ':' + C.pad(mi);
      else r.ask = { h, mi };
      break;
    }
    // جزء من اليوم دون ساعة
    if (!r.anchor && !r.time) for (let i = 0; i < T.length; i++) {
      const p = PART[n(i)];
      if (!p) continue;
      use(i);
      if (r.ask) { r.time = C.pad(applyPart(r.ask.h, p)) + ':' + C.pad(r.ask.mi); r.ask = null; } else r.part = p;
      break;
    }

    r.title = title();
    const words = T.filter((t) => !t.used).map((t) => t.n);
    if (r.repeat && r.repeat.type !== 'monthly' && words.some((w) => HABIT.test(w))) r.kind = 'habit';
    r.important = r.kind === 'task' && words.some((w) => IMPORTANT.test(w));
    if (!r.date) r.date = base;
    if (r.repeat) while (!hits(r.repeat, r.date)) r.date = C.add(r.date, 1);
    return r;
  }

  // هل التكرار يقع في هذا اليوم؟ يوم 31 يصير آخر يوم في الأشهر الأقصر
  function hits(rep, iso) {
    if (rep.type === 'daily') return true;
    if (rep.type === 'weekly') return rep.days.includes(C.dow(iso));
    const p = C.parts(iso);
    return p.d === Math.min(rep.day, C.daysIn(p.y, p.m));
  }
  const resolve = (ask, pm) => C.pad(pm ? (ask.h % 12) + 12 : ask.h % 12) + ':' + C.pad(ask.mi);
  const parse = (text, opt) => text.split('\n').filter((l) => l.trim()).map((l) => parseLine(l, opt));

  root.Parse = { parse, parseLine, hits, resolve, PARTS };
  if (typeof module !== 'undefined') module.exports = root.Parse;
})(typeof window !== 'undefined' ? window : globalThis);
