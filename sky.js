/* سماء الشهر: نجمة لكل مهمة منجزة، ونجمة كبيرة لكل هدف مكتمل، والقمر عند 30 مهمة.
   كل شيء يُحسب من البيانات المحفوظة، ومكان النجمة يُشتق من معرّفها حتى يبقى ثابتاً */
(function () {
  const X = window.App, { C, S, U, V, A, I, btn, render, go } = X, FULL = 30, MOON = [252, 34];
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const cur = () => U.now.slice(0, 7), name = (ym) => C.MONTHS[+ym.slice(5) - 1];
  const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n + ' ' + (n % 100 >= 3 && n % 100 <= 10 ? few : many));
  const stars = (n) => (n ? count(n, 'نجمة واحدة', 'نجمتين', 'نجوم', 'نجمة') : 'لسا بدون نجوم');
  const full = S.full;
  const local = (ms) => { const d = new Date(ms || Date.now()); return C.make(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  // يوم اكتمال الهدف الطويل، حتى تبقى نجمته في شهرها
  X.stamp = () => { S.mirror(); S.all('goals').forEach((g) => { const f = full(g); if (f && !g.fd) g.fd = local(g.at); else if (!f && g.fd) g.fd = null; }); };
  const goalsOf = (ym) => S.all('goals').filter((g) => full(g) && (g.month || (g.fd || local(g.at)).slice(0, 7)) === ym).map((g) => g.id).sort();
  const tasksOf = (ym) => { const L = []; S.tasks().forEach((t) => { if (t.mind) return; for (const d in t.done) if (d.startsWith(ym) && !t.skip[d] && (t.repeat || d === t.date)) L.push(d + '|' + t.id); }); S.all('goals').filter(S.isCourse).forEach((g) => { for (const d in g.clog) if (d.startsWith(ym)) L.push(d + '|c|' + g.id); }); return L.sort().map((k) => k.slice(11) + '|' + k.slice(0, 10)); };

  const shape = (x, y, r) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .36 : r; d += (i ? 'L' : 'M') + (x + q * Math.sin(a)).toFixed(1) + ' ' + (y - q * Math.cos(a)).toFixed(1); } return d + 'z'; };
  const far = (p, q, n) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= n;
  const draw = (ym, T, G) => {
    // 60 مكاناً لكل شهر، بتوزيع مختلف. مكان القمر محجوز دائماً، فلا تتحرك نجمة لما يطلع
    const slot = Array.from({ length: 60 }, (_, i) => { const h = hash(ym + '#' + i); return [14 + (i % 10) * 28 + (Math.floor(i / 10) % 2 ? 14 : 2) + (h % 9) - 4, 16 + Math.floor(i / 10) * 16.5 + ((h >>> 8) % 6) - 2]; }), used = new Set(), big = [];
    slot.forEach((p, i) => { if (!far(p, MOON, 29)) used.add(i); });
    const take = (key, ok) => { let i = hash(key) % 60; for (let n = 0; n < 60; n++, i = (i + 7) % 60) if (!used.has(i) && ok(slot[i])) { used.add(i); return slot[i]; } return null; };
    let s = '';
    G.forEach((id) => { const p = take(id, (q) => q[0] > 18 && q[0] < 282 && q[1] > 18 && q[1] < 84 && big.every((b) => far(b, q, 34))); if (!p) return; big.push(p); slot.forEach((q, i) => { if (!far(q, p, 21)) used.add(i); }); s += `<path data-s="${X.esc(id)}" d="${shape(p[0], p[1], 14)}" fill="#F7BBD2"/>`; });
    const k = T.length > 45 ? .72 : T.length > FULL ? .85 : 1;
    T.forEach((id) => { const h = hash(id), p = take(id, () => true); s += p ? `<path data-s="${X.esc(id)}" d="${shape(p[0], p[1], (h % 3 ? 6.4 : 8.2) * k)}" fill="#FFD27A"/>` : `<circle data-s="${X.esc(id)}" cx="${6 + h % 288}" cy="${6 + (h >>> 9) % 96}" r="1.7" fill="#FFE3AE"/>`; });
    const dust = Array.from({ length: 12 }, (_, i) => { const h = hash(ym + '*' + i); return `<circle cx="${6 + h % 288}" cy="${5 + (h >>> 9) % 90}" r=".8" fill="#fff" fill-opacity=".45"/>`; }).join('');
    return `<svg viewBox="0 0 300 170" aria-hidden="true"><defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17123F"/><stop offset=".62" stop-color="#3D2F8F"/><stop offset="1" stop-color="#8A5FC4"/></linearGradient><linearGradient id="nm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E5FC9"/><stop offset="1" stop-color="#42368F"/></linearGradient><linearGradient id="nm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#372C80"/><stop offset="1" stop-color="#1B1650"/></linearGradient></defs><rect width="300" height="170" fill="url(#nsky)"/>${dust}${T.length >= FULL ? `<circle cx="${MOON[0]}" cy="${MOON[1]}" r="24" fill="#FFF1DC" fill-opacity=".14"/><circle data-moon cx="${MOON[0]}" cy="${MOON[1]}" r="16" fill="#FFF1DC"/>` : ''}${s}<path d="M0 144 54 114 98 134 158 104 204 130 250 112 300 138V170H0z" fill="url(#nm1)"/><path d="M0 154 74 132 142 148 218 128 300 150V170H0z" fill="url(#nm2)"/></svg>`;
  };
  const sky = (ym) => { const T = tasksOf(ym), G = goalsOf(ym); return { T, G, n: T.length + G.length, svg: draw(ym, T, G) }; };

  X.skyCard = (ym) => { const x = sky(ym); return btn('skies', `${x.svg}<span class="cap"><b>سماء ${name(ym)}</b><span>${x.n ? stars(x.n) : 'أول مهمة بتضوّي أول نجمة'}</span></span>`, 'sky', `data-m="${ym}" aria-label="سماء ${name(ym)}، ${stars(x.n)}. افتحي سماوات السنة"`); };
  V.sky = () => {
    const ym = U.sky || cur(), y = +ym.slice(0, 4), x = sky(ym), all = C.MONTHS.map((_, i) => { const k = y + '-' + C.pad(i + 1); return { k, x: k > cur() ? null : k === ym ? x : sky(k) }; }), sum = all.reduce((a, m) => a + (m.x ? m.x.n : 0), 0);
    const T = x.T.length, G = x.G.length, what = [T ? count(T, 'مهمة واحدة', 'مهمتين', 'مهام', 'مهمة') : '', G ? count(G, 'هدف واحد', 'هدفين', 'أهداف', 'هدف') : ''].filter(Boolean).join(' و');
    return `<header class="head"><h1>سماواتي</h1><div class="acts">${btn('go', I('prev', 18, 2), 'g r', 'data-v="day" aria-label="رجوع"')}</div></header><div class="sky">${x.svg}<span class="cap"><b>${name(ym)} ${y}</b><span>${stars(x.n)}</span></span></div><p class="s" style="padding:0 6px">${what ? what + '. ' : ''}${T >= FULL ? 'القمر طلع، لأنك أنجزتِ 30 مهمة أو أكثر.' : 'النجمة الذهبية مهمة، والوردية الكبيرة هدف اكتمل. وعند 30 مهمة بيطلع القمر.'}</p><section class="g box" style="padding-bottom:16px"><div class="row" style="padding-bottom:10px"><h2 class="h">سنة ${y}${sum ? `<br><span class="s" style="font-weight:400">${stars(sum)}</span>` : ''}</h2><div class="arrows">${btn('skyy', I('prev', 18, 2), 'g r', 'data-n="-1" aria-label="السنة السابقة"')}${btn('skyy', I('next', 18, 2), 'g r', `data-n="1" aria-label="السنة التالية" ${y >= +cur().slice(0, 4) ? 'disabled style="opacity:.4"' : ''}`)}</div></div><div class="skies">${all.map((m) => btn('skym', `${m.x ? m.x.svg : draw(m.k, [], [])}<span>${name(m.k)}</span><small>${m.x && m.x.n ? stars(m.x.n) : '–'}</small>`, '', `data-m="${m.k}" aria-pressed="${m.k === ym}" ${m.x ? '' : 'disabled'}`)).join('')}</div></section>`;
  };
  A.skies = (d) => { U.sky = d.m; go('sky'); };
  A.skym = (d) => { U.sky = d.m; render(); scrollTo(0, 0); };
  A.skyy = (d) => { const y = +(U.sky || cur()).slice(0, 4) + +d.n; U.sky = y === +cur().slice(0, 4) ? cur() : y + '-12'; render(); };

  // حركة ما أُنجز الآن فقط: الخط يمر على الكلمات، ثم تضيء النجمة
  X.play = () => {
    const f = U.fx; U.fx = null; if (!f || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const app = document.getElementById('app'), by = (a, v) => [...app.querySelectorAll('[data-' + a + ']')].filter((e) => e.dataset[a] === v);
    by('k', f.k).forEach((r) => { const e = r.classList.contains('done') && r.querySelector('.tx'); if (e && e.animate) e.animate([{ backgroundSize: '0 2px' }, { backgroundSize: '100% 2px' }], { duration: 380, easing: 'ease-out' }); });
    if (f.s) by('s', f.s).forEach((e) => { if (e.animate) e.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.9)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 700, delay: 260, easing: 'ease-out', fill: 'backwards' }); });
  };
})();
