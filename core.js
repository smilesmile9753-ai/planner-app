/* التاريخ والوقت. التواريخ نصوص بصيغة YYYY-MM-DD */
(function (root) {
  const pad = (n) => String(n).padStart(2, '0');
  const toDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
  const fromDate = (d) => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const make = (y, m, d) => fromDate(new Date(Date.UTC(y, m - 1, d, 12)));
  const parts = (iso) => { const [y, m, d] = iso.split('-').map(Number); return { y, m, d }; };
  const today = () => { const n = new Date(); return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()); };
  const add = (iso, n) => { const d = toDate(iso); d.setUTCDate(d.getUTCDate() + n); return fromDate(d); };
  const dow = (iso) => toDate(iso).getUTCDay();
  const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const addMonths = (iso, n) => {
    const { y, m, d } = parts(iso), t = y * 12 + (m - 1) + n, ny = Math.floor(t / 12), nm = (t % 12) + 1;
    return make(ny, nm, Math.min(d, daysIn(ny, nm)));
  };
  const diff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
  const weekStart = (iso, first) => add(iso, -((dow(iso) - first + 7) % 7));

  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const HIJRI = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  const hf = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const hijri = (iso, adj) => {
    const o = {};
    hf.formatToParts(toDate(add(iso, adj || 0))).forEach((p) => { o[p.type] = parseInt(p.value, 10); });
    return { d: o.day, m: o.month, y: o.year, name: HIJRI[o.month - 1] };
  };

  const fix = (x, n) => ((x % n) + n) % n;
  // لفهم عبارات الوقت مثل «بعد المغرب» فقط
  const PRAYERS = { fajr: 'الفجر', dhuhr: 'الضهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشا' };
  const mins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const clock = (min, short) => { const t = fix(min, 1440), h = Math.floor(t / 60); return (h % 12 || 12) + ':' + pad(t % 60) + (short ? '' : h < 12 ? ' ص' : ' م'); };

  root.Core = { pad, today, add, addMonths, dow, daysIn, diff, make, parts, weekStart, DAYS, MONTHS, HIJRI, hijri, PRAYERS, mins, clock };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
