/* التاريخ ومواقيت الصلاة. التواريخ نصوص بصيغة YYYY-MM-DD */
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

  /* حساب فلكي معروف لمواقيت الصلاة، النتيجة بالدقائق من منتصف الليل */
  const METHODS = { egypt: { t: 'الهيئة المصرية', f: 19.5, i: 17.5 }, mwl: { t: 'رابطة العالم الإسلامي', f: 18, i: 17 }, makkah: { t: 'أم القرى', f: 18.5, iMin: 90 } };
  const R = Math.PI / 180, sin = (x) => Math.sin(x * R), cos = (x) => Math.cos(x * R), tan = (x) => Math.tan(x * R);
  const fix = (x, n) => ((x % n) + n) % n;
  function prayers(iso, lat, lng, method, tzMin) {
    const M = METHODS[method] || METHODS.egypt;
    const { y, m, d } = parts(iso);
    const tz = tzMin === undefined ? -new Date(y, m - 1, d, 12).getTimezoneOffset() : tzMin;
    const D0 = Date.UTC(y, m - 1, d) / 864e5 + 2440587.5 - 2451545 - lng / 360;
    const sun = (h) => {
      const D = D0 + h / 24, g = 357.529 + 0.98560028 * D, q = 280.459 + 0.98564736 * D;
      const L = q + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * D;
      const ra = fix(Math.atan2(cos(e) * sin(L), cos(L)) / R / 15, 24);
      let eq = fix(q / 15, 24) - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24;
      return { eq, dec: Math.asin(sin(e) * sin(L)) / R };
    };
    const noon = (h) => 12 - sun(h).eq;
    const at = (angle, h, before) => {
      const dec = sun(h).dec, c = (-sin(angle) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat));
      if (Math.abs(c) > 1) return NaN;
      const T = Math.acos(c) / R / 15;
      return noon(h) + (before ? -T : T);
    };
    const asrDec = sun(15).dec, asrAngle = -Math.atan(1 / (1 + tan(Math.abs(lat - asrDec)))) / R;
    const sunset = at(0.833, 18);
    const raw = { fajr: at(M.f, 5, true), dhuhr: noon(12), asr: at(asrAngle, 15), maghrib: sunset, isha: M.iMin ? sunset + M.iMin / 60 : at(M.i, 18) };
    const out = {};
    for (const k in raw) out[k] = isNaN(raw[k]) ? null : Math.round(fix(raw[k] - lng / 15 + tz / 60, 24) * 60);
    return out;
  }
  const PRAYERS = { fajr: 'الفجر', dhuhr: 'الضهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشا' };
  const CITIES = { 'القدس': [31.778, 35.235], 'رام الله': [31.903, 35.204], 'نابلس': [32.221, 35.254], 'الخليل': [31.532, 35.095], 'بيت لحم': [31.705, 35.202], 'جنين': [32.461, 35.3], 'طولكرم': [32.31, 35.028], 'قلقيلية': [32.19, 34.97], 'أريحا': [31.857, 35.46], 'غزة': [31.5, 34.466], 'دير البلح': [31.417, 34.35], 'خان يونس': [31.346, 34.303], 'رفح': [31.297, 34.243], 'حيفا': [32.794, 34.99], 'الناصرة': [32.7, 35.297], 'يافا': [32.05, 34.75] };

  const mins = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const clock = (min, short) => { const t = fix(min, 1440), h = Math.floor(t / 60); return (h % 12 || 12) + ':' + pad(t % 60) + (short ? '' : h < 12 ? ' ص' : ' م'); };

  root.Core = { pad, today, add, addMonths, dow, daysIn, diff, make, parts, weekStart, DAYS, MONTHS, HIJRI, hijri, prayers, METHODS, PRAYERS, CITIES, mins, clock };
  if (typeof module !== 'undefined') module.exports = root.Core;
})(typeof window !== 'undefined' ? window : globalThis);
