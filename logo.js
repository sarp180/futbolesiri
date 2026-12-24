// Gerçek Logo: dört logodan biri gerçek, üçü küçük oynanmış sahte. Tahtada iki kişi aynı anda ya da tek başına.
// Logolar logo-data.js'te (sadece oyun açılınca yüklenir): { n: ad, k: konu, w, h, p: [[renk, svg yolu], …], f: [[işlem, fark], …] }
// Sahteler hazır resim değildir: Logo.svg(logo, işlem) gerçeğin yolunu ve renklerini anında değiştirir. İşlemler:
//   { c: { 0: '#hex' } }        parçanın rengi          { m: 'x' | 'y' }   bütünü aynala      { r: 12 }   bütünü döndür (derece)
//   { s: [1.2, 1] }             bütünü yassılt / uzat   { k: -12 }         yana yatır         { b: 3 }    kalınlaştır
//   { q: [[yol, [alt yollar], 'x' | 'y' | 'd' | 'r90' | 's0.7' | 't8,0'], …] }  tek şekli aynala / sil / döndür / küçült / kaydır
//   { q: [[yol, [alt yollar], [alt yollar]]] }  iki şeklin (harfin) yerini değiştir     { a: { w, h, p } }  baştan çizilmiş sahte
const Logo = (() => {
  /* ---------- SVG yolu: mutlak komutlara çevir, alt yollara böl ---------- */
  const N = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7 };
  function numbers(s, arc) {
    const r = [], num = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/y, flag = /[\s,]*([01])/y; let i = 0;
    while (i < s.length) { const re = arc && (r.length % 7 === 3 || r.length % 7 === 4) ? flag : num; re.lastIndex = i; const m = re.exec(s); if (!m) break; r.push(+m[1]); i = re.lastIndex; }
    return r;
  }
  // → [[ [komut, sayılar…], … ], …]: her alt yol M ile başlar; H/V → L, S → C, T → Q (dönüştürmesi kolay olsun)
  function parse(d) {
    const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = '';
    const re = /([a-df-zA-DF-Z])([^a-df-zA-DF-Z]*)/g; let m;
    while ((m = re.exec(d))) {
      const c = m[1].toLowerCase(), rel = m[1] === c;
      if (c === 'z') { if (cur) cur.push(['Z']); x = sx; y = sy; last = 'z'; continue; }
      const v = numbers(m[2], c === 'a'), n = N[c];
      for (let i = 0; i + n <= v.length; i += n) {
        const a = v.slice(i, i + n), X = rel ? x : 0, Y = rel ? y : 0;
        if (c === 'm' && i === 0) { x = X + a[0]; y = Y + a[1]; sx = x; sy = y; cur = [['M', x, y]]; out.push(cur); last = 'm'; continue; }
        if (last === 'z') { cur = [['M', x, y]]; out.push(cur); }
        if (c === 'h') { x = X + a[0]; cur.push(['L', x, y]); } else if (c === 'v') { y = Y + a[0]; cur.push(['L', x, y]); }
        else if (c === 'l' || c === 'm') { x = X + a[0]; y = Y + a[1]; cur.push(['L', x, y]); }
        else if (c === 'c') { cur.push(['C', X + a[0], Y + a[1], X + a[2], Y + a[3], X + a[4], Y + a[5]]); px = X + a[2]; py = Y + a[3]; x = X + a[4]; y = Y + a[5]; }
        else if (c === 's') { const q = last === 'c' || last === 's' ? [2 * x - px, 2 * y - py] : [x, y]; cur.push(['C', ...q, X + a[0], Y + a[1], X + a[2], Y + a[3]]); px = X + a[0]; py = Y + a[1]; x = X + a[2]; y = Y + a[3]; }
        else if (c === 'q') { cur.push(['Q', X + a[0], Y + a[1], X + a[2], Y + a[3]]); px = X + a[0]; py = Y + a[1]; x = X + a[2]; y = Y + a[3]; }
        else if (c === 't') { const q = last === 'q' || last === 't' ? [2 * x - px, 2 * y - py] : [x, y]; cur.push(['Q', ...q, X + a[0], Y + a[1]]); px = q[0]; py = q[1]; x = X + a[0]; y = Y + a[1]; }
        else if (c === 'a') { cur.push(['A', a[0], a[1], a[2], a[3], a[4], X + a[5], Y + a[6]]); x = X + a[5]; y = Y + a[6]; }
        last = c;
      }
    }
    return out;
  }
  // m = [a, b, c, d, e, f] (SVG matrisi). Yayda sadece benzerlik dönüşümü (aynala, döndür, eşit ölçekle) geçerli.
  function apply(sub, m) {
    const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], flip = m[0] * m[3] - m[1] * m[2] < 0, k = Math.hypot(m[0], m[1]), rot = Math.atan2(m[1], m[0]) * 180 / Math.PI;
    return sub.map(s => {
      if (s[0] === 'Z') return s;
      if (s[0] === 'A') return ['A', s[1] * k, s[2] * k, flip ? rot - s[3] : rot + s[3], s[4], flip ? 1 - s[5] : s[5], ...pt(s[6], s[7])];
      const r = [s[0]]; for (let i = 1; i < s.length; i += 2) r.push(...pt(s[i], s[i + 1])); return r;
    });
  }
  const f1 = n => String(Math.round(n * 10) / 10);
  const str = subs => subs.map(sub => sub.map(s => s[0] + s.slice(1).map(f1).join(' ')).join('')).join('');
  function box(subs) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const sub of subs) for (const s of sub) { if (s[0] === 'Z') continue; for (let i = s[0] === 'A' ? 6 : 1; i < s.length; i += 2) { a = Math.min(a, s[i]); c = Math.max(c, s[i]); b = Math.min(b, s[i + 1]); d = Math.max(d, s[i + 1]); } }
    return [a, b, c, d];
  }
  const about = (cx, cy, a, b, c, d, tx = 0, ty = 0) => [a, b, c, d, cx - a * cx - c * cy + tx, cy - b * cx - d * cy + ty];

  // Tek şekle (alt yol kümesi) işlem. Silme, numaralar kaymasın diye en sonda yapılır.
  const edit = (subs, qs) => {
    qs.forEach(q => { if (Array.isArray(q[2])) subs = swap(subs, q[1], q[2]); else if (q[2] !== 'd') subs = piece(subs, q[1], q[2]); });
    const gone = new Set(qs.filter(q => q[2] === 'd').flatMap(q => q[1])); return subs.filter((_, i) => !gone.has(i));
  };
  function piece(subs, ids, op) {
    const [x0, y0, x1, y1] = box(ids.map(i => subs[i])), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, v = op.slice(1);
    const rad = +v * Math.PI / 180, t = op[0] === 't' ? v.split(',').map(Number) : [0, 0];
    const m = op === 'x' ? about(cx, cy, -1, 0, 0, 1) : op === 'y' ? about(cx, cy, 1, 0, 0, -1) : op[0] === 's' ? about(cx, cy, +v, 0, 0, +v) : op[0] === 'r' ? about(cx, cy, Math.cos(rad), Math.sin(rad), -Math.sin(rad), Math.cos(rad)) : [1, 0, 0, 1, t[0], t[1]];
    return subs.map((s, i) => ids.includes(i) ? apply(s, m) : s);
  }
  function swap(subs, A, B) {
    const a = box(A.map(i => subs[i])), b = box(B.map(i => subs[i])), left = Math.min(a[0], b[0]), right = Math.max(a[2], b[2]);
    // soldaki sağa, sağdaki sola yaslanır; harf aralığı korunur
    const mv = (o, isA) => { const l = o[0] === left; return l ? right - o[2] : left - o[0]; };
    return subs.map((s, i) => A.includes(i) ? apply(s, [1, 0, 0, 1, mv(a), 0]) : B.includes(i) ? apply(s, [1, 0, 0, 1, mv(b), 0]) : s);
  }

  // Parça ve renk işlemlerinden sonraki katmanlar
  const layers = (l, op) => op.a || { w: l.w, h: l.h, p: l.p.map(([fill, d, st], i) => {
    const qs = (op.q || []).filter(q => q[0] === i);
    return [op.c && op.c[i] || fill, qs.length ? str(edit(parse(d), qs)) : d, st];
  }) };

  // Logoyu (op verilirse sahtesini) SVG yazısı olarak üretir. Geçişli renk: '~x1 y1 x2 y2|#a,#b,…'; üçüncü öğe çizgi: [renk, kalınlık]
  let uid = 0;
  function svg(l, op) {
    op = op || {}; let defs = '';
    const paint = c => {
      if (c[0] !== '~') return c;
      const [v, s] = c.slice(1).split('|'), [x1, y1, x2, y2] = v.split(' '), cs = s.split(','), id = 'lg' + (++uid);
      defs += `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${cs.map((k, i) => `<stop offset="${i / (cs.length - 1)}" stop-color="${k}"/>`).join('')}</linearGradient>`;
      return `url(#${id})`;
    };
    const L = layers(l, op), P = L.p.map(([fill, d, st]) => {
      const c = paint(fill);
      return `<path fill="${c}"${op.b ? ` stroke="${c}" stroke-width="${op.b}" stroke-linejoin="round"` : st ? ` stroke="${st[0]}" stroke-width="${st[1]}" stroke-linejoin="round"` : ''} d="${d}"/>`;
    }).join('');
    const t = [op.m === 'x' ? 'scaleX(-1)' : op.m === 'y' ? 'scaleY(-1)' : '', op.r ? `rotate(${op.r}deg)` : '', op.s ? `scale(${op.s[0]},${op.s[1]})` : '', op.k ? `skewX(${op.k}deg)` : '', op.r || op.k ? 'scale(.88)' : ''].filter(Boolean).join(' ');
    const pad = Math.max(L.w, L.h) * .03;
    return `<svg class="lg" viewBox="${-pad} ${-pad} ${L.w + 2 * pad} ${L.h + 2 * pad}" fill-rule="evenodd" aria-hidden="true"${t ? ` style="transform:${t}"` : ''}>${defs}${P}</svg>`;
  }

  // İki işlem birlikte yapılabilir mi, yapılırsa tek işlem olarak nasıl yazılır
  const cut = (a, b) => a.some(x => b.includes(x));
  function compat(a, b) {
    if (a.a && (b.a || b.q || b.c) || b.a && (a.q || a.c)) return false;
    if (['m', 'r', 's', 'k', 'b'].some(k => a[k] && b[k])) return false;
    if (a.c && b.c && cut(Object.keys(a.c), Object.keys(b.c))) return false;
    return !(a.q && b.q && a.q.some(x => b.q.some(y => x[0] === y[0] && cut(x[1], y[1]))));
  }
  const merge = (a, b) => { const r = { ...a, ...b }; if (a.c || b.c) r.c = { ...a.c, ...b.c }; if (a.q || b.q) r.q = [...(a.q || []), ...(b.q || [])]; return r; };

  /* ---------- veri ---------- */
  const KONU = [['hepsi', 'Karışık'], ['araba', 'Araba'], ['giyim', 'Giyim'], ['yemek', 'Yemek, market'], ['teknoloji', 'Teknoloji'], ['uygulama', 'Uygulama'], ['oyun', 'Oyun, eğlence']];
  const VER = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src.split('?')[1] : '';
  let wait = null;
  const load = () => window.LOGOS ? Promise.resolve() : wait || (wait = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'logo-data.js' + (VER ? '?' + VER : ''); s.onload = ok; s.onerror = () => { wait = null; s.remove(); no(new Error('Logolar yüklenemedi')); }; document.head.append(s);
  }));
  // Konudan n marka: bu cihazda uzun süredir çıkmayanlar önce gelir, konu bitmeden aynı marka tekrar sorulmaz
  function draw(konu, n) {
    const all = window.LOGOS.filter(l => konu === 'hepsi' || l.k === konu); let seen = [];
    try { seen = JSON.parse(localStorage.getItem('fe.logo.seen')) || []; } catch (e) {}
    let fresh = all.filter(l => !seen.includes(l.n));
    if (fresh.length < n) { const old = seen.filter(x => all.some(l => l.n === x)); const free = new Set(old.slice(0, n - fresh.length)); seen = seen.filter(x => !free.has(x)); fresh = all.filter(l => !seen.includes(l.n)); }
    const out = Kapis.shuffle(fresh).slice(0, n);
    try { localStorage.setItem('fe.logo.seen', JSON.stringify(seen.concat(out.map(l => l.n)))); } catch (e) {}
    return out;
  }
  // İki değişiklik seçilir; şıklar: gerçek, A, B, A+B. Her özellik iki şıkta doğru iki şıkta yanlış olduğu için
  // "çoğunluğa benzeyen gerçektir" diye tahmin edilemez, markayı bilmek gerekir.
  function pairs(l) {
    const out = [];
    for (let i = 0; i < l.f.length; i++) for (let j = i + 1; j < l.f.length; j++) if (compat(l.f[i], l.f[j]) && !(l.x || []).some(x => x[0] === i && x[1] === j)) out.push([l.f[i], l.f[j]]);
    const real = out.filter(p => p.some(o => o.c || o.q || o.m || o.a)); // ikisi birden sadece eğme / yassıltma olmasın
    return real.length ? real : out;
  }
  const options = l => { const [a, b] = Kapis.pick(pairs(l)); return [{}, a, b, merge(a, b)]; };
  // Çevrimiçi oda: sunucu logo-data.js'i yüklemez, logoları sırasıyla (numarasıyla) seçer. Her logoya bir harf: konusunun baş harfi (d: diğer),
  // büyükse şekli kareye yakındır (Hafıza Kartları'na uygun). logo-data.js değişince güncellenir, test/oda.test.js denetler.
  const SIRA = 'aAaaaAaAAaAAAaaaAaAAAAAAAAAAAAAAAAAAAAAAAAaaaGgGGGGggGGGGgGgggGggggGggggggYyYYyYyYyYYyyyYyYyyyyTtTTTtttTTtTTTttTtttTTTtttttttTTTTTUUUUUUUUUUUUUUUUUUUUUUUuUUUUUuUUUUUUUOOOoOOOOOOoOOOOOOoOoooOoODDDDDddddDdDDDDDdDDD';
  // Sunucudan gelen sayıdan (tohum) iki cihazda da aynı dört şık çıkar; 0. şık gerçektir
  const secenek = (l, tohum) => { const p = pairs(l), [a, b] = p[tohum % p.length]; return [{}, a, b, merge(a, b)]; };
  const sample = n => Kapis.shuffle(window.LOGOS.filter(l => l.w / l.h < 2.4 && l.h / l.w < 2)).slice(0, n);

  /* ---------- oyun ---------- */
  const oyun = () => Kapis.game({
    id: 'logo', oda: { id: 'logo', cfg: c => ({ konu: c.konu, rounds: c.tur, time: c.sure }) }, no: '18', icon: 'mark', title: 'Gerçek Logo', line: 'Dört logodan sadece biri gerçek. Hangisi?', modes: ['two', 'solo'], cls: 'kp-logo', main: 'konu', ready: load,
    cfg: { konu: 'hepsi', tur: 10, sure: 15 },
    opts: () => [['konu', 'Hangi logolar?', KONU], ['tur', 'Kaç logo', [[5, '5 logo'], [10, '10 logo'], [20, '20 logo']]], ['sure', 'Süre', [[10, '10 sn'], [15, '15 sn'], [25, '25 sn']]]],
    rules: (c, m) => ['Markanın adı yazar, altında <b>dört logo</b> çıkar.', 'Biri gerçek. Diğerlerinin <b>rengi ya da şekli</b> biraz değiştirilmiştir.', m === 'solo' ? 'Süre dolmadan gerçeğine dokun.' : 'İkiniz aynı anda seçersiniz. Doğru bilen <b>1 puan</b>, doğruyu ilk bilen <b>2 puan</b> alır.'],
    note: (m, c) => { const b = m === 'solo' && Kapis.best.get('logo' + c.tur); return b ? `${c.tur} logoda rekorun: <b>${b} doğru</b>` : ''; },
    center: solo => `<div class="lg-q"><h2></h2><p>Hangisi gerçek?</p></div>${solo ? '<div class="lg-solo"></div>' : '<div class="lg-real" hidden></div>'}`,
    run(S, cfg, mode) {
      const solo = mode === 'solo', list = draw(cfg.konu, cfg.tur), N = list.length, boxes = solo ? [S.$('.lg-solo')] : S.P.map(p => p.b), pts = [0, 0], ok = [0, 0];
      let r = -1, order = [], sel = [], first = -1, open = false, timer = null;
      const next = () => {
        if (++r >= N) return finish();
        const l = list[r], v = options(l);
        order = boxes.map(() => Kapis.shuffle([0, 1, 2, 3])); sel = boxes.map(() => -1); first = -1; open = true;
        S.$('.lg-q h2').textContent = l.n; S.$('.lg-q p').textContent = 'Hangisi gerçek?'; const real = S.$('.lg-real'); if (real) real.hidden = true;
        boxes.forEach((b, i) => { b.innerHTML = `<div class="lg-4">${order[i].map((o, k) => `<button type="button" class="lg-c" data-k="${k}" aria-label="${k + 1}. logo">${svg(l, v[o])}</button>`).join('')}</div>`; S.st(i, ''); });
        S.hud(`${r + 1} / ${N}`, solo ? `${ok[0]} doğru` : ''); S.clock(cfg.sure * 1000); timer = S.after(cfg.sure * 1000, reveal);
      };
      const choose = (i, k) => {
        if (!open || sel[i] >= 0) return;
        sel[i] = k; boxes[i].querySelectorAll('.lg-c').forEach((b, j) => { b.disabled = true; b.classList.toggle('sel', j === k); });
        if (order[i][k] === 0 && first < 0) first = i;
        if (sel.every(x => x >= 0)) { S.cancel(timer); S.after(solo ? 120 : 350, reveal); } else S.st(i, 'Seçtin, rakibin bekleniyor');
      };
      const reveal = () => {
        if (!open) return; open = false; S.clock(0);
        const l = list[r];
        boxes.forEach((b, i) => {
          const hit = sel[i] >= 0 && order[i][sel[i]] === 0;
          b.querySelectorAll('.lg-c').forEach((c, k) => { c.disabled = true; c.classList.add(order[i][k] === 0 ? 'good' : k === sel[i] ? 'bad' : 'dim'); });
          if (hit) { ok[i]++; pts[i] += i === first ? 2 : 1; }
          if (!solo) S.score(i, pts[i]);
          S.st(i, hit ? (i === first ? 'Doğru, ilk sen bildin! +2' : 'Doğru! +1') : sel[i] < 0 ? 'Süre doldu' : 'Bu sahteydi', hit ? 'ok' : 'no');
        });
        S.$('.lg-q p').textContent = solo ? (sel[0] >= 0 && order[0][sel[0]] === 0 ? 'Doğru bildin!' : 'Gerçeği yeşil çerçeveli olan') : 'Gerçeği bu:';
        const real = S.$('.lg-real'); if (real) { real.innerHTML = svg(l); real.hidden = false; }
        if (solo) S.hud(null, `${ok[0]} doğru`);
        S.after(solo ? 1900 : 2800, next);
      };
      const finish = () => {
        if (!solo) return S.end({ win: pts[0] === pts[1] ? -1 : pts[0] > pts[1] ? 0 : 1, scores: pts, subs: ok.map(x => `${x} doğru, ${N - x} yanlış`) });
        const rec = ok[0] > 0 && Kapis.best.hit('logo' + cfg.tur, ok[0]), k = ok[0] / N;
        S.end({ title: rec ? 'Yeni rekor!' : k === 1 ? 'Kusursuz göz!' : k >= .7 ? 'Keskin göz' : k >= .4 ? 'Fena değil' : 'Sahteler seni kandırdı', big: `${ok[0]}/${N}`, unit: 'doğru' });
      };
      boxes.forEach((b, i) => S.on(b, 'click', e => { const c = e.target.closest('.lg-c'); if (c && !c.disabled) choose(i, +c.dataset.k); }));
      next();
    },
  });

  return { svg, compat, merge, pairs, options, secenek, SIRA, load, sample, oyun, KONU, parse, apply, str, box, _layers: layers, _piece: piece };
})();
globalThis.Logo = Logo;
