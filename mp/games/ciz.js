// Hafızadan Çiz: bir çizim birkaç saniye görünür, kaybolur; herkes aynı anda kendi kâğıdına aklında kaldığı kadar çizer.
// Benzerliği yüzde olarak burası ölçer: iki çizimden eşit aralıklı noktalar alınır, her noktanın öbür çizime uzaklığına bakılır.
//   "kapsama" (çizimin ne kadarı çizilmiş) ve "isabet" (çizilenin ne kadarı yerinde) birlikte sayılır: karalamak ya da yarım bırakmak kazandırmaz.
//   Kâğıtta biraz kaymış ya da biraz büyük/küçük çizmek puan götürmez (fits).
// Çizgiler sunucuya kısa yazıyla gider (pack): nokta başına 4 karakter, mesaj 2000 karakteri geçmez.
(function (G) {
  const MP = G.MP;
  // 100×100 alanda yol komutları: M L H V Q C Z ve O x y r (daire). Zorluk: 1 kolay, 2 orta, 3 zor
  const S = [
    [1, 'Ev', 'M18 88V45L50 15L82 45V88ZM42 88V62H58V88'],
    [1, 'Yıldız', 'M50 10L61 38L91 40L68 59L76 89L50 72L24 89L32 59L9 40L39 38Z'],
    [1, 'Kalp', 'M50 88C10 58 8 36 18 24C30 11 46 18 50 32C54 18 70 11 82 24C92 36 90 58 50 88Z'],
    [1, 'Ay', 'M64 10C30 8 12 34 18 60C24 86 54 96 78 80C50 80 36 62 38 42C40 26 50 14 64 10Z'],
    [1, 'Balık', 'M10 50Q38 14 70 50Q38 86 10 50ZM70 50L92 28V72ZO28 44 3'],
    [1, 'Şemsiye', 'M10 52C12 -2 88 -2 90 52ZM50 52V82C50 96 32 96 32 82'],
    [1, 'Zarf', 'M10 24H90V78H10ZM10 24L50 56L90 24'],
    [1, 'Mantar', 'M12 50C12 2 88 2 88 50ZM38 50V78C38 92 62 92 62 78V50'],
    [1, 'Yelkenli', 'M10 72H90L76 90H24ZM50 72V10L84 60H50'],
    [1, 'Şimşek', 'M56 6L22 56H46L38 94L78 40H52Z'],
    [1, 'Balon', 'M50 66C16 62 16 8 50 8C84 8 84 62 50 66ZM50 66C40 76 60 82 50 94'],
    [1, 'Dondurma', 'M28 46L50 94L72 46ZM28 46C18 2 82 2 72 46'],
    [2, 'Çiçek', 'O50 34 8O50 17 9O67 34 9O50 51 9O33 34 9M50 60V94M50 80Q70 78 74 64M50 86Q30 84 26 70'],
    [2, 'Araba', 'M8 70V52L26 48L38 28H66L80 48L92 54V70ZO28 72 10O72 72 10M38 48H70'],
    [2, 'Kupa', 'M28 12H72V36C72 66 28 66 28 36ZM28 20H12C12 40 20 46 30 46M72 20H88C88 40 80 46 70 46M50 58V78M30 90V80H70V90Z'],
    [2, 'Anahtar', 'O26 50 17O26 50 6M43 50H92V66M78 50V62'],
    [2, 'Taç', 'M12 78L8 30L32 52L50 16L68 52L92 30L88 78ZM12 66H88'],
    [2, 'Kedi', 'M22 44L20 12L40 26H60L80 12L78 44C84 70 68 88 50 88C32 88 16 70 22 44ZO38 50 4O62 50 4M44 66Q50 72 56 66M8 58L28 62M92 58L72 62'],
    [2, 'Çay bardağı', 'M32 12H68C70 30 58 34 58 48C58 60 70 62 66 82H34C30 62 42 60 42 48C42 34 30 30 32 12ZM16 88H84M37 30H63'],
    [2, 'Uçurtma', 'M50 6L78 38L50 74L22 38ZM50 6V74M22 38H78M50 74C62 82 38 86 52 96'],
    [2, 'Roket', 'M50 6C70 24 68 50 64 70H36C32 50 30 24 50 6ZO50 36 8M36 54L20 74V84L38 70M64 54L80 74V84L62 70M42 70L50 92L58 70'],
    [2, 'Hayalet', 'M20 88V44C20 -2 80 -2 80 44V88L68 78L58 88L50 78L42 88L32 78ZO40 42 5O60 42 5M42 60Q50 68 58 60'],
    [2, 'Elma', 'M50 30C30 16 10 30 14 56C18 84 38 94 50 86C62 94 82 84 86 56C90 30 70 16 50 30ZM50 30C50 20 54 12 60 8M56 20Q72 20 74 8Q60 6 56 20'],
    [2, 'Gözlük', 'O28 54 17O72 54 17M45 52Q50 46 55 52M11 50L4 38M89 50L96 38'],
    [2, 'Kilit', 'M20 44H80V90H20ZM32 44V28C32 4 68 4 68 28V44O50 62 6M50 68V78'],
    [2, 'Ağaç', 'M50 6L72 34H60L80 60H64L86 80H14L36 60H20L40 34H28ZM44 80V94H56V80'],
    [2, 'Kelebek', 'M50 26V78M50 44C30 4 4 18 14 42C18 52 34 54 50 50M50 44C70 4 96 18 86 42C82 52 66 54 50 50M50 54C28 54 16 72 28 84C40 92 48 76 50 64M50 54C72 54 84 72 72 84C60 92 52 76 50 64M50 26L40 12M50 26L60 12'],
    [3, 'Kardan adam', 'O50 70 22O50 34 15O45 31 2O55 31 2M50 36L60 39L50 40M36 22H64M40 22V6H60V22M29 62L8 48M71 62L92 48O50 62 2O50 74 2'],
    [3, 'Bisiklet', 'O22 66 17O78 66 17M22 66L38 36H66L50 66ZM38 36L50 66M66 36L78 66M32 30H44M66 36L62 24H74'],
    [3, 'Saat kulesi', 'M34 92V48H66V92ZM30 48H70M38 48V26H62V48O50 37 7M50 37V32M50 37H54M36 26H64L50 6ZM44 92V74C44 64 56 64 56 74V92M24 92H76'],
    [3, 'Uçak', 'M8 56L20 52L74 48C94 46 96 58 78 60L20 62ZM44 51L30 22H40L62 49M46 61L34 86H44L64 60M14 53L6 34H14L26 52O78 53 2'],
    [3, 'Penguen', 'M50 8C76 8 80 40 78 62C76 88 24 88 22 62C20 40 24 8 50 8ZM50 30C70 34 68 78 50 80C32 78 30 34 50 30O42 24 3O58 24 3M44 34L50 42L56 34ZM22 48L10 68L24 66M78 48L90 68L76 66M36 86L28 92H44M64 86L72 92H56'],
    [3, 'Tren', 'M10 74V30H40V74ZM16 38H34V52H16ZM40 74V46H84V74ZM68 46V26H78V46O24 80 8O50 80 8O72 80 8M84 74L94 82H82'],
    [3, 'Fil', 'M30 34C14 20 6 42 18 56C26 62 32 54 32 46M30 34C40 14 86 18 88 50V86H74V68H54V86H40V62C30 64 24 70 24 84H16C14 62 18 58 20 57O34 38 2M88 46L95 60'],
    [3, 'Gitar', 'M50 52C36 46 28 56 34 64C22 70 26 94 50 94C74 94 78 70 66 64C72 56 64 46 50 52ZO50 70 7M47 50V16H53V50M44 16V5H56V16ZM42 84H58'],
    [3, 'Dönme dolap', 'O50 44 32O50 44 5M50 12V76M18 44H82M27 21L73 67M73 21L27 67M50 44L30 94H70Z'],
  ];

  /* ---------------- geometri ---------------- */
  const hyp = (a, b) => Math.sqrt(a * a + b * b);
  // yol metni → çizgiler: [[[x, y], …], …]
  function strokes(d) {
    const out = []; let cur = null, x = 0, y = 0, x0 = 0, y0 = 0;
    const go = (nx, ny) => { cur.push([nx, ny]); x = nx; y = ny; };
    for (const [, c, a] of d.matchAll(/([MLHVQCZO])([^MLHVQCZO]*)/g)) {
      const n = (a.match(/-?\d+(\.\d+)?/g) || []).map(Number);
      if (c === 'M') { cur = [[n[0], n[1]]]; out.push(cur); x = x0 = n[0]; y = y0 = n[1]; }
      else if (c === 'L') go(n[0], n[1]);
      else if (c === 'H') go(n[0], y);
      else if (c === 'V') go(x, n[0]);
      else if (c === 'Z') go(x0, y0);
      else if (c === 'O') { const r = n[2], k = Math.max(12, Math.round(r * 2)); out.push(Array.from({ length: k + 1 }, (_, i) => [n[0] + r * Math.cos(i / k * 2 * Math.PI), n[1] + r * Math.sin(i / k * 2 * Math.PI)])); }
      else { const p = c === 'Q' ? [[x, y], [n[0], n[1]], [n[2], n[3]]] : [[x, y], [n[0], n[1]], [n[2], n[3]], [n[4], n[5]]], N = 24;
        for (let i = 1; i <= N; i++) { let q = p.map(z => z.slice()); const t = i / N; while (q.length > 1) q = q.slice(1).map((z, k) => [q[k][0] + (z[0] - q[k][0]) * t, q[k][1] + (z[1] - q[k][1]) * t]); cur.push(q[0]); }
        [x, y] = p[p.length - 1]; }
    }
    return out;
  }
  const len = l => l.slice(1).reduce((s, p, i) => s + hyp(p[0] - l[i][0], p[1] - l[i][1]), 0), total = st => st.reduce((s, l) => s + len(l), 0);
  // çizgilerden toplam n nokta, uzunluk boyunca eşit aralıkla: [x, y, yön x, yön y]
  function sample(st, n) {
    const all = total(st);
    if (all < 1) return st.flat().slice(0, n).map(p => [p[0], p[1], 0, 0]);
    const step = all / n, out = [];
    for (const l of st) {
      let left = step / 2;
      if (len(l) < step / 2) { out.push([l[0][0], l[0][1], 0, 0]); continue; }
      for (let i = 1; i < l.length; i++) {
        const [a, b] = [l[i - 1], l[i]], d = hyp(b[0] - a[0], b[1] - a[1]); let at = left;
        while (at <= d) { out.push([a[0] + (b[0] - a[0]) * at / d, a[1] + (b[1] - a[1]) * at / d, (b[0] - a[0]) / d, (b[1] - a[1]) / d]); at += step; }
        left = at - d;
      }
    }
    return out;
  }
  const box = p => { const X = p.map(q => q[0]), Y = p.map(q => q[1]), x = Math.min(...X), y = Math.min(...Y); return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y }; };
  // çizimi örneğin üstüne oturtmanın üç yolu: ortala ve boyunu eşitle (en çok 0,6–1,7 kat), sadece ortala, olduğu yerde bırak (yarım çizim için)
  function fits(draw, target) {
    const a = box(draw), b = box(target), at = k => ({ k, dx: b.x + b.w / 2 - (a.x + a.w / 2) * k, dy: b.y + b.h / 2 - (a.y + a.h / 2) * k });
    return [at(Math.max(.6, Math.min(1.7, hyp(b.w, b.h) / Math.max(1, hyp(a.w, a.h))))), at(1), { k: 1, dx: 0, dy: 0 }];
  }
  // TOL: bu kadar uzaktaki nokta hiç sayılmaz (100'lük alanda). YON: çizginin yönü başkaysa nokta bu kadar daha uzak sayılır; karalama böyle ayıklanır.
  const TOL = 9.5, YON = 8;
  const cover = (A, B) => A.reduce((s, p) => { let m = 1e9; for (const q of B) { const dx = p[0] - q[0], dy = p[1] - q[1], c = p[2] * q[3] - p[3] * q[2], d = dx * dx + dy * dy + c * c * YON * YON; if (d < m) m = d; } const d = Math.sqrt(m) / TOL; return s + (d >= 1 ? 0 : 1 - Math.pow(d, 1.6)); }, 0) / A.length;
  // en iyi oturan hal: { pct: 0–100, k, dx, dy }
  function match(draw, target) {
    const pts = draw.flat();
    if (pts.length < 2 || hyp(box(pts).w, box(pts).h) < 6) return { pct: 0, k: 1, dx: 0, dy: 0 };
    const T = sample(target, 170);
    return fits(pts, target.flat()).map(al => {
      const mine = draw.map(l => l.map(([x, y]) => [x * al.k + al.dx, y * al.k + al.dy])), D = sample(mine, 170);
      const c = cover(T, D), p = cover(D, T), f = c + p ? 2 * c * p / (c + p) : 0, fazla = Math.min(1, 1.4 * total(target) / Math.max(1, total(mine))); // aslından çok uzun çizgi: karalama
      return { pct: Math.round(100 * Math.max(0, Math.min(1, (f * fazla - .32) / .66))), ...al };
    }).reduce((a, b) => (b.pct > a.pct ? b : a));
  }
  const compare = (draw, target) => match(draw, target).pct;
  /* ---------------- kısa yazı: koordinat 0–100 → iki basamak (36'lık) ---------------- */
  const MAXC = 1880, two = v => Math.max(0, Math.min(1295, Math.round(v * 12.95))).toString(36).padStart(2, '0');
  function pack(st) {
    let l = st.filter(s => s.length).slice(-60), s;
    const enc = a => a.map(q => q.map(p => two(p[0]) + two(p[1])).join('')).join('.');
    // uzun çizimde noktalar seyreltilir
    for (let gap = .8; (s = enc(l)).length > MAXC && gap < 12; gap *= 1.35) l = l.map(q => q.filter((p, i) => { if (!i || i === q.length - 1) { q.last = p; return true; } if (hyp(p[0] - q.last[0], p[1] - q.last[1]) < gap) return false; q.last = p; return true; }));
    return s.slice(0, MAXC);
  }
  const unpack = s => String(s).split('.').map(q => (q.match(/.{4}/g) || []).map(c => [parseInt(c.slice(0, 2), 36) / 12.95, parseInt(c.slice(2), 36) / 12.95])).filter(q => q.length);
  MP.ciz = { S, strokes, compare, pack, unpack, sample };

  /* ---------------- kurallar ---------------- */
  const LV = { kolay: { d: [1, 2], ms: 5000 }, orta: { d: [1, 2, 3], ms: 4000 }, zor: { d: [2, 3], ms: 2500 } };
  function deal(st, ctx) {
    const lv = LV[ctx.cfg.level], ok = S.map((s, i) => i).filter(i => lv.d.includes(S[i][0]) && !st.used.includes(i));
    st.k = MP.pickOne(ok, ctx.rnd); st.used.push(st.k);
    Object.assign(st, { ans: {}, got: {}, best: null, stage: 'show', deadline: ctx.now + lv.ms });
  }
  function reveal(st, ctx) {
    const T = strokes(S[st.k][2]); let top = 0, best = [];
    ctx.players.forEach(p => {
      const s = st.stats[p.id], a = st.ans[p.id], pct = a ? compare(unpack(a), T) : 0;
      st.got[p.id] = pct; MP.addScore(ctx, p.id, pct);
      if (!a) s.time++;
      if (pct > s.no) { s.no = pct; s.best = S[st.k][1]; } // no: en iyi yüzde
      if (pct > top) { top = pct; best = [p.id]; } else if (pct === top) best.push(p.id);
    });
    if (best.length === 1 && top) st.best = best[0];
    st.stage = 'rev'; st.deadline = ctx.now + 7500;
  }
  MP.def({
    id: 'ciz', title: 'Hafızadan Çiz', min: 1, max: MP.MAXP, yerel: 2, teams: 'off',
    settings: { rounds: { def: 5, opts: [3, 5, 8] }, level: { def: 'orta' }, time: { def: 30, opts: [20, 30, 45] } },
    rules: cfg => [
      `Bir çizim <b>${String(LV[cfg.level].ms / 1000).replace('.', ',')} saniye</b> görünür, sonra kaybolur.`,
      `Herkes aynı anda, aklında kaldığı kadar çizer. Süre <b>${cfg.time} saniye</b>.`,
      'Çizimin aslına ne kadar benziyorsa o kadar puan: %80 benzeyen <b>80 puan</b>. Karalamak puan düşürür.',
      `${cfg.rounds} çizimin sonunda puanı çok olan kazanır.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      deal(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'ciz' || !st.stats[pid]) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: 'Tur bitti' };
      if (st.ans[pid] != null) return { err: 'Çizimini gönderdin' };
      if (typeof a.d !== 'string' || a.d.length > MAXC || !/^[0-9a-z.]*$/.test(a.d)) return { err: 'geçersiz' };
      st.ans[pid] = a.d;
      if (ctx.players.every(p => st.ans[p.id] != null)) reveal(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'show') { st.stage = 'play'; st.deadline = ctx.now + ctx.cfg.time * 1000; return; }
      if (st.stage === 'play') return reveal(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; deal(st, ctx);
    },
    view(st) {
      const rev = st.stage === 'rev', v = { round: st.round, n: st.n, stage: st.stage, deadline: st.deadline, ad: S[st.k][1], done: Object.keys(st.ans) };
      if (st.stage !== 'play') v.k = st.k; // çizerken örnek gitmez
      if (rev) Object.assign(v, { ans: st.ans, got: st.got, best: st.best });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = x.best ? `En iyisi: ${x.best}, %${x.no}` : 'Hiç çizmedi'; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok
  const path = (st, al) => st.map(l => 'M' + l.map(([x, y]) => (al ? [x * al.k + al.dx, y * al.k + al.dy] : [x, y]).map(n => n.toFixed(1)).join(' ')).join('L')).join('');
  const ref = k => S[k][2].replace(/O([\d.]+) ([\d.]+) ([\d.]+)/g, (_, x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`);
  const LEN = { show: v => LV[v.cfg.level].ms, play: v => v.cfg.time * 1000, rev: () => 7500 };
  // sonuç kâğıdı: altta aslı, üstte oyuncunun çizgisi
  const paper = (k, d) => { const st = d ? unpack(d) : []; return `<path class="cz-ref" d="${ref(k)}"/>${st.length ? `<path class="cz-me" d="${path(st, match(st, strokes(S[k][2])))}"/>` : ''}`; };
  MP.ui.ciz = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-ciz', center: '<div class="pn-ask"><b></b><span></span></div><div class="cz-all" hidden></div>' });
      let v = null, key = '', sent = '', raf = 0;
      const free = x => v && v.g.stage === 'play' && x.id && !v.g.done.includes(x.id);
      F.P.forEach(x => {
        x.b.innerHTML = `<div class="pn-a"><svg class="cz-p" viewBox="-6 -6 112 112" role="img" aria-label="Çizim kâğıdı"></svg><div class="cz-t"><button type="button" class="sbtn" data-u>Geri al</button><button type="button" class="big pn-ok">Bitti</button></div></div>`;
        x.svg = x.b.querySelector('svg'); x.ink = []; x.ok = x.b.querySelector('.pn-ok'); x.undo = x.b.querySelector('[data-u]');
        x.give = () => { if (free(x) && x.ink.length) F.send(x, { t: 'ciz', d: pack(x.ink) }); };
        x.ok.onclick = x.give;
        x.undo.onclick = () => { if (free(x)) { x.ink.pop(); paint(x); } };
        const live = () => { const p = x.svg.querySelector('.cz-me'); if (p) p.setAttribute('d', path(x.ink)); };
        MP.surukle(x.svg, 112, 112, {
          down(m) { if (!free(x)) return false; x.ink.push([[m.x - 6, m.y - 6], [m.x - 5.9, m.y - 6]]); if (x.ink.length === 1) paint(x); live(); },
          move(m) { if (!free(x)) return; const l = x.ink[x.ink.length - 1], q = l[l.length - 1], p = [Math.max(-6, Math.min(106, m.x - 6)), Math.max(-6, Math.min(106, m.y - 6))]; if (hyp(p[0] - q[0], p[1] - q[1]) > .7) { l.push(p); live(); } },
          up() { paint(x); },
        });
      });
      function paint(x) {
        const g = v.g, rev = g.stage === 'rev', done = g.done.includes(x.id);
        x.svg.innerHTML = g.stage === 'show' ? `<path class="cz-me" d="${ref(g.k)}"/>` : rev ? paper(g.k, g.ans[x.id]) : `<path class="cz-me" d="${path(x.ink)}"/>${x.ink.length ? '' : '<text x="50" y="52" text-anchor="middle">Buraya çiz</text>'}`;
        x.b.querySelector('.cz-t').hidden = g.stage !== 'play'; x.ok.disabled = done || !x.ink.length; x.undo.disabled = done || !x.ink.length;
        x.r.classList.toggle('done', done && !rev); x.r.classList.toggle('on', rev && g.best === x.id);
        if (rev) F.st(x, x.id ? `%${g.got[x.id] || 0} benziyor` : '', (g.got[x.id] || 0) >= 50 ? 'ok' : 'no'); else F.st(x, done ? 'Çizimin alındı' : '');
      }
      // süre bitmeden az önce yarım kalan çizim kendiliğinden gönderilir
      const loop = () => { raf = requestAnimationFrame(loop); if (v && v.g.stage === 'play' && v.g.deadline - api.now() < 400 && sent !== v.g.round + '') { sent = v.g.round + ''; F.P.forEach(x => x.give()); } };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev';
          if (key !== g.round + '') { key = g.round + ''; F.P.forEach(x => { x.ink = []; }); }
          F.sync(v, true, `Çizim ${g.round} / ${g.n}`, '', p => (rev ? `<i class="sb-p">%${g.got[p.id] || 0}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, LEN[g.stage](v));
          const w = rev && g.best && v.players.find(p => p.id === g.best);
          F.$('.pn-ask b').textContent = g.ad;
          F.$('.pn-ask span').textContent = g.stage === 'show' ? 'Ezberle, birazdan kaybolacak' : rev ? (w ? `En çok benzeten: ${w.name}` : '') : 'Aklında kaldığı kadar çiz';
          const all = F.$('.cz-all'), others = rev ? v.players.filter(p => !p.spec && !F.P.some(x => x.id === p.id)) : [];
          all.hidden = !others.length && !F.display;
          all.innerHTML = F.display && !rev ? `<figure><svg class="cz-p" viewBox="-6 -6 112 112">${g.stage === 'show' ? `<path class="cz-me" d="${ref(g.k)}"/>` : '<text x="50" y="52" text-anchor="middle">Telefonunda çiz</text>'}</svg></figure>` : others.map(p => `<figure><svg class="cz-p" viewBox="-6 -6 112 112">${paper(g.k, g.ans[p.id])}</svg><figcaption>${MP.esc(p.name)} <b>%${g.got[p.id] || 0}</b></figcaption></figure>`).join('');
          F.P.forEach(paint);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
