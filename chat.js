/* محادثة الأهداف. تُرسل كلام المحادثة والأهداف فقط، والمال لا يدخل هنا أبداً. المحادثة محفوظة على هذا الجهاز */
(function (root) {
  // يفصل كلام المساعد عن الأهداف المقترحة. الاقتراح كتلة ```goal فيها JSON
  const month = (v) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null), day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? v : null);
  const read = (text) => {
    const goals = []; let bad = false;
    const add = (g) => { const t = g && typeof g.title === 'string' ? g.title.trim().slice(0, 120) : ''; if (!t) { bad = true; return; } goals.push({ title: t, month: month(g.month), due: month(g.month) ? null : day(g.due), steps: (Array.isArray(g.steps) ? g.steps : []).filter((s) => typeof s === 'string' && s.trim()).map((s) => s.trim().slice(0, 200)).slice(0, 12) }); };
    const say = String(text).replace(/```(?:goal|json)?\s*([\[{][\s\S]*?)(?:```|$)/g, (_, j) => { try { const x = JSON.parse(j.trim().replace(/,\s*([}\]])/g, '$1')); (Array.isArray(x) ? x : x.goals || [x]).forEach(add); } catch (e) { bad = true; } return ''; })
      .replace(/```\w*|\*\*|__|^#+\s*/gm, '').replace(/^\s*[*-]\s+/gm, '• ').replace(/\n{3,}/g, '\n\n').trim();
    return { say, goals: goals.slice(0, 4), bad };
  };
  if (typeof module !== 'undefined') { module.exports = { read }; return; }

  const App = root.App, { C, S, U, V, A, F, I, btn, esc, plain, open, top, sheet, say, commit, render, go } = App, KEY = 'planner.chat.v1';
  let L = [], busy = false, err = '';
  try { const x = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(x)) L = x.filter((m) => m && (m.r === 'me' || m.r === 'ai') && typeof m.t === 'string').map((m) => ({ r: m.r, t: m.t.slice(0, 6000), ok: Array.isArray(m.ok) ? m.ok : [] })); } catch (e) { /* بداية جديدة */ }
  const keep = () => { L.splice(0, L.length - 60); try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { /* تبقى المحادثة حتى الإغلاق */ } };
  const mname = (ym) => C.MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
  const ERR = { off: 'المحادثة بتحتاج المزامنة. شغّليها أول من الإعدادات.', net: 'ما في اتصال بالإنترنت. جرّبي مرة ثانية.', none: 'مساحة المزامنة مش موجودة. افتحي الإعدادات واضغطي «زامني هلأ».', old: 'خدمة Cloudflare لسا على الكود القديم. حدّثي الكود فيها.', 'no-ai': 'الذكاء الاصطناعي مش مربوط بالخدمة. أضيفي الربط AI في Cloudflare.', limit: 'خلص الحد المجاني لليوم. بيرجع بكرا.', busy: 'الخدمة مشغولة هلأ. استني شوي وجرّبي.', empty: 'ما وصل جواب. جرّبي مرة ثانية.', server: 'صار خطأ بالخدمة. جرّبي بعد شوي.' };

  // ملخص الأهداف للمساعد: العنوان والشهر والخطوات فقط
  const mine = () => S.all('goals').slice(-20).map((g) => { const n = g.steps.filter((s) => s.done).length; return `- ${g.title} (${S.isCourse(g) ? 'كورس ' + S.mins(g.cl) + '، خلص منه ' + S.mins(S.studied(g)) : g.month ? 'هدف شهر ' + g.month : g.year ? 'هدف سنة ' + g.year : 'هدف طويل' + (g.due ? ' لحد ' + g.due : '')}${g.steps.length ? `، خلص ${n} من ${g.steps.length}` : g.fin ? '، خلص' : ''})${g.steps.length ? ': ' + g.steps.map((s) => (s.done ? '[تم] ' : '') + s.t).join('؛ ') : ''}`; }).join('\n').slice(0, 5000);
  const card = (g, i, j, ok) => `<div class="g pc"><div class="row"><span class="t vi">${I('goal')}</span><span class="grow"><b style="font-weight:600;font-size:16px">${esc(g.title)}</b><br><span class="s">${g.month ? mname(g.month) : 'هدف طويل' + (g.due ? '، لحد ' + App.when(g.due) : '')}</span></span></div>${g.steps.length ? `<ol class="steps">${g.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${ok ? '<span class="s">انضاف لأهدافك</span>' : btn('cadd', 'أضيفيه لأهدافي', 'pill dark', `data-i="${i}" data-j="${j}"`)}</div>`;
  const bubble = (m, i) => { if (m.r === 'me') return `<p class="msg me">${esc(m.t)}</p>`; const x = read(m.t); return `${x.say ? `<p class="msg g">${esc(x.say)}</p>` : ''}${x.goals.map((g, j) => card(g, i, j, m.ok.includes(j))).join('')}${x.bad ? '<p class="s" style="padding:0 6px">في اقتراح ما قدرت أقرأه. اطلبي منه يعيده.</p>' : ''}`; };
  V.chat = () => `${plain('ناقشي أهدافك', 'goals')}${L.length ? '' : `<section class="g box" style="padding-bottom:16px"><h2 class="h">احكيلي شو بدك توصلي</h2><p class="s">اكتبي متل ما بتحكي، حتى لو مش مرتب. بيسألك، وبيناقشك، وبيقترح أهداف بخطواتها، وإنتِ بتختاري شو ينضاف.</p><div class="chips" style="padding-top:10px">${['بدي أطوّر شغلي وأجيب عملاء جدد', 'رتّبلي أهداف هالشهر', 'أهدافي كثيرة، شو أبدأ؟'].map((t) => btn('cask', t, 'pill', `data-t="${t}"`)).join('')}</div></section>`}
<div class="col" id="log" aria-live="polite">${L.map(bubble).join('')}${busy ? '<p class="msg g s">بيفكّر…</p>' : ''}${err ? `<p class="err" role="alert">${ERR[err] || ERR.server}</p>${L.length && L[L.length - 1].r === 'me' ? btn('cagain', 'إعادة المحاولة', 'back') : ''}` : ''}</div>
<form class="g ask" data-f="chat"><textarea id="chati" name="t" rows="2" maxlength="1500" aria-label="رسالتك" placeholder="اكتبي هون">${esc(U.chat || '')}</textarea><button class="r" type="submit" aria-label="إرسال" ${busy ? 'disabled' : ''}>${I('next', 18, 2)}</button></form>
<p class="s" style="padding:0 6px">كلامك هون وأهدافك بينرسلوا لخدمة ذكاء اصطناعي على Cloudflare. المال والمهام ما بينرسلوا. النصايح ممكن تغلط، والقرار إلك.</p>${L.length ? btn('cclear', 'محادثة جديدة', 'link') : ''}`;
  const down = () => { const f = document.querySelector('.ask'); if (U.view === 'chat' && f) f.scrollIntoView({ block: 'end' }); };
  async function ask() {
    if (busy) return; busy = true; err = ''; render(); down();
    const mark = L;
    try {
      const r = await root.Sync.post('/chat', { today: U.now, goals: mine(), messages: L.slice(-16).map((m) => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t.slice(0, 4000) })) });
      if (L === mark) { L.push({ r: 'ai', t: String(r.text).slice(0, 6000), ok: [] }); keep(); }
    } catch (e) { if (L === mark) err = e.code || 'server'; }
    busy = false; if (U.view === 'chat' && !sheet.open) { render(); down(); }
  }
  const send = (t) => { if (busy) return; L.push({ r: 'me', t, ok: [] }); U.chat = ''; keep(); ask(); };
  F.chat = (f) => { const t = f.t.value.trim(); if (t && !busy) send(t); };
  A.cask = (d) => send(d.t); A.cagain = () => ask();
  A.cadd = (d) => {
    const m = L[+d.i], g = m && read(m.t).goals[+d.j]; if (!g || m.ok.includes(+d.j)) return;
    const snap = S.snapshot(), now = U.now.slice(0, 7), ym = g.month && g.month < now ? now : g.month;
    S.put('goals', { title: g.title, due: g.due, month: ym, fin: false, steps: g.steps.map((t) => ({ t, done: false })) }); m.ok.push(+d.j); keep();
    commit(ym ? 'انضاف لأهداف ' + mname(ym) : 'انضاف للأهداف الطويلة', () => { S.restore(snap); m.ok = m.ok.filter((x) => x !== +d.j); keep(); });
  };
  A.cclear = () => { open(`${top('محادثة جديدة')}<p>هالمحادثة رح تنمسح من هذا الجهاز. الأهداف اللي أضفتيها بتضل.</p><button type="button" class="cta" data-x="yes">ابدئي من جديد</button>`); sheet.on = { yes: () => { L = []; err = ''; keep(); render(); } }; };
  document.getElementById('app').addEventListener('input', (e) => { if (e.target.id === 'chati') U.chat = e.target.value; });
})(typeof window !== 'undefined' ? window : globalThis);
