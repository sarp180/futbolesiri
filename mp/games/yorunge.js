// Yörünge: herkesin bir gezegeni var; sapan gibi çekip rakibin gezegenine atış yapılır. Aradaki gezegenler atışı kendine çeker, yol bükülür.
// Tur: nişan (aim; herkes aynı anda) → uçuş (fly) → aynı haritada yeni nişan. Vuran 1 puan alır ve harita değişir.
// Uçuş hesabı burada ve sadece karekökle yapılır: sunucu da ekran da aynı (dx, dy) değerinden aynı yolu bulur, yol ağdan gitmez.
// Harita ortadan simetriktir, yani iki taraf da eşit uzaklıkta ve eşit zorluktadır.
// Uydular (map.ay) haritanın ortası çevresinde döner; her uçuş uydular aynı yerdeyken başlar, yani aynı atış hep aynı yolu çizer.
//   Dönüş de sin/cos'suz hesaplanır (her adımda küçük bir döndürme), böylece her tarayıcıda aynı çıkar.
(function (G) {
  const MP = G.MP;
  const W = 160, H = 90, HR = 8, MAXT = 9, DT = 1 / 120, VMAX = 62, CX = W / 2, CY = H / 2; // HR: oyuncu gezegeninin en büyük yarıçapı (haritadaki: map.hr)
  const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  const mass = b => (b.k === 'delik' ? 15000 : 14 * b.r ** 3);

  // map: { homes: [{ id, x, y }], hr, bodies: [{ x, y, r, k }], ay: [{ x, y, r }], w: uyduların hızı (radyan/sn), gates: [{ x, y }, { x, y }] | null }; dx, dy: −1000…1000 (tam güç 1000)
  // → { xy: [x, y, …] (her 3 adımda bir), t: saniye, hit: vurulan oyuncu, end: 'oyuncu' | 'gezegen' | 'uydu' | 'delik' | 'bos' }
  function fly(map, pid, dx, dy, step = DT) {
    const me = map.homes.find(h => h.id === pid), xy = [], every = Math.max(1, Math.round(1 / 40 / step));
    let x = me.x, y = me.y, vx = dx / 1000 * VMAX, vy = dy / 1000 * VMAX, out = false, warp = 0;
    const nb = map.bodies.length, G2 = map.bodies.concat(map.ay || []).map(b => [b.x, b.y, mass(b), b.r]), hr = map.hr || HR, sn = (map.w || 0) * step, cs = Math.sqrt(1 - sn * sn);
    for (let i = 0, N = Math.round(MAXT / step); i < N; i++) {
      if (i % every === 0) xy.push(x, y);
      for (let b = nb; b < G2.length; b++) { const m = G2[b], ex = m[0] - CX, ey = m[1] - CY; m[0] = CX + ex * cs - ey * sn; m[1] = CY + ex * sn + ey * cs; }
      let ax = 0, ay = 0;
      for (const [bx, by, m] of G2) { const ex = bx - x, ey = by - y, d2 = ex * ex + ey * ey, f = m / (d2 * Math.sqrt(d2)); ax += ex * f; ay += ey * f; }
      vx += ax * step; vy += ay * step; x += vx * step; y += vy * step;
      const end = (e, hit) => { xy.push(x, y); return { xy, t: i * step, hit: hit || null, end: e }; };
      for (let b = 0; b < G2.length; b++) { const ex = G2[b][0] - x, ey = G2[b][1] - y; if (ex * ex + ey * ey < G2[b][3] * G2[b][3]) return end(b >= nb ? 'uydu' : map.bodies[b].k === 'delik' ? 'delik' : 'gezegen'); }
      for (const h of map.homes) {
        const d2 = (h.x - x) ** 2 + (h.y - y) ** 2;
        if (h.id === pid) { if (!out) { if (d2 > (hr + 2) ** 2) out = true; continue; } }
        if (d2 < hr * hr) return end('oyuncu', h.id);
      }
      if (map.gates) {
        if (warp) warp--;
        else for (let g = 0; g < 2; g++) { const a = map.gates[g], b = map.gates[1 - g], ex = x - a.x, ey = y - a.y; if (ex * ex + ey * ey < 16) { x = b.x; y = b.y; warp = Math.round(.35 / step); xy.push(NaN, NaN); break; } } // geçit: aynı hızla öbüründen çıkar
      }
      if (x < -50 || x > W + 50 || y < -45 || y > H + 45) return end('bos');
    }
    return { xy, t: MAXT, hit: null, end: 'bos' };
  }

  // on: nişan alırken yolun ne kadarı görünür (sn); hr: gezegenin yarıçapı [ilk harita, en küçük], her isabette yarım birim küçülür; f: denenen atışların kaçı tutabilir [en az, en çok]
  const LV = {
    kolay: { pair: [1, 2], mid: .6, on: .4, hr: [8, 6.5], f: [.035, .14] },
    orta: { pair: [2, 2], mid: 1, on: 0, hr: [6.5, 5], f: [.016, .06], ay: 1 },
    zor: { pair: [2, 3], mid: 1, on: 0, hr: [5.5, 4.5], f: [.005, .012], ay: 1, hole: true, gate: true },
  };
  function make(ids, level, rnd, no = 1) {
    const lv = LV[level], r = (a, b) => a + rnd() * (b - a), n = ids.length, hr = Math.max(lv.hr[1], lv.hr[0] - (no - 1) * .5), [f0, f1] = lv.f;
    let best = null, bf = -1;
    for (let t = 0, dene = 0; t < 40 && dene < 300; dene++) { // t: uçuşla sınanan harita sayısı
      const y0 = Math.round(r(24, 66)), P = n === 2 ? [[28, y0], [W - 28, H - y0]] : [[28, 18], [W - 28, H - 18], [W - 28, 18], [28, H - 18]];
      const homes = ids.map((id, i) => ({ id, x: P[i][0], y: P[i][1] })), bodies = [], gates = [];
      // bir çift uydu ortanın iki yanında; yollarına hiçbir cisim konmaz
      let ay = [], w = 0, R = 0;
      if (lv.ay) {
        R = r(17, 33); const x = r(-1, 1) * R, y = Math.sqrt(R * R - x * x) * (rnd() < .5 ? -1 : 1), X = Math.round(x * 10) / 10, Y = Math.round(y * 10) / 10;
        ay = [{ x: CX + X, y: CY + Y, r: 3 }, { x: CX - X, y: CY - Y, r: 3 }]; w = (rnd() < .5 ? -1 : 1) * Math.round(r(8, 16)) / 10;
      }
      const yol = (o, rad) => !R || Math.abs(dist(o, { x: CX, y: CY }) - R) > rad + 5;
      const free = (o, rad) => yol(o, rad) && homes.every(h => dist(h, o) > rad + HR + 9) && bodies.every(b => dist(b, o) > rad + b.r + 5) && gates.every(g => dist(g, o) > rad + 9) && o.y > rad * .5 && o.y < H - rad * .5;
      const put = (o, rad, k, list) => { const m = { x: W - o.x, y: H - o.y }; if (!free(o, rad) || dist(o, m) < 2 * rad + 6) return; const a = { ...o, r: rad, k }, b = { ...m, r: rad, k }; list.push(a, b); };
      const at = () => ({ x: Math.round(r(48, 80)), y: Math.round(r(8, 82)) });
      if (rnd() < lv.mid) bodies.push({ x: 80, y: 45, r: lv.hole ? 4 : Math.round(r(6, 10)), k: lv.hole ? 'delik' : 0 });
      const want = lv.pair[0] + Math.floor(rnd() * (lv.pair[1] - lv.pair[0] + 1));
      for (let i = 0, c = 0; i < 60 && c < want; i++) { const k = bodies.length; put(at(), Math.round(r(4, 9)), 1 + c, bodies); if (bodies.length > k) c++; }
      if (lv.gate) for (let i = 0; i < 60 && !gates.length; i++) put(at(), 4, 'gecit', gates);
      if (!bodies.length || (lv.gate && !gates.length)) continue;
      const map = { homes, hr, bodies, ay, w, gates: gates.length ? gates.map(({ x, y }) => ({ x, y })) : null };
      // Vurmak mümkün ama kolay olmasın: denenen atışların belli bir payı (f) tutmalı ve rakibe dümdüz atış tutmamalı
      const a = homes[0], e = homes[1], d = dist(a, e), kill = z => z.hit && z.hit !== a.id;
      if (kill(fly(map, a.id, Math.round((e.x - a.x) / d * 1000), Math.round((e.y - a.y) / d * 1000), 1 / 60))) { t += .25; continue; }
      t++;
      let ok = 0, all = 0;
      for (let i = 0; i < 60; i++) for (const p of [620, 800, 1000]) { const g = i / 60 * 2 * Math.PI; all++; if (kill(fly(map, a.id, Math.round(Math.cos(g) * p), Math.round(Math.sin(g) * p), 1 / 60))) ok++; }
      const f = ok / all;
      if (f >= f0 && f <= f1) return map;
      const q = f < f0 ? f : f1 / f * f0; if (q > bf) { bf = q; best = map; }
    }
    return best || { homes: ids.map((id, i) => ({ id, x: [28, 132, 132, 28][i], y: [30, 60, 18, 72][i] })), hr, bodies: [{ x: 80, y: 45, r: 9, k: 0 }], ay: [], w: 0, gates: null };
  }
  MP.yor = { fly, make, W, H, HR, LV };

  const aim = (st, ctx) => Object.assign(st, { stage: 'aim', shots: {}, deadline: ctx.now + ctx.cfg.time * 1000 });
  function fresh(st, ctx) { st.mapNo++; st.map = make(ctx.players.map(p => p.id), ctx.cfg.level, ctx.rnd, st.mapNo); st.tries = 0; st.last = {}; }
  function launch(st, ctx) {
    let long = 0; st.res = {}; st.turn++; st.tries++;
    for (const [id, s] of Object.entries(st.shots)) {
      const z = fly(st.map, id, s[0], s[1]); const pts = z.hit && z.hit !== id ? 1 : z.hit === id && ctx.room.find(id).score > 0 ? -1 : 0;
      st.res[id] = { hit: z.hit, end: z.end, t: z.t, pts }; long = Math.max(long, z.t);
      const x = st.stats[id]; x.no++; // no: atış, ok: isabet
      if (pts > 0) x.ok++;
      MP.addScore(ctx, id, pts);
    }
    st.last = { ...st.last, ...st.shots };
    st.stage = 'fly'; st.deadline = ctx.now + Math.round(long / 1.25 * 1000) + 1500; // ekranda 1,25 kat hızlı oynar
  }
  MP.def({
    id: 'yorunge', title: 'Yörünge', min: 2, max: 4, yerel: 2, teams: 'off',
    settings: { hedef: { label: 'Kaç isabet alır', opts: [2, 3, 5], def: 3, fmt: v => v + ' isabet' }, level: { def: 'orta' }, time: { def: 30, opts: [20, 30, 45] } },
    rules: cfg => [
      'Kendi gezegeninden <b>sapan gibi geri çek</b>. Ne kadar çekersen atış o kadar hızlı gider.',
      'Aradaki gezegenler atışı <b>kendine çeker</b>, yol bükülür. Düz atarsan ıskalarsın.',
      ...(LV[cfg.level].ay ? ['Ortadaki <b>uydular</b> sen ateşleyince dönmeye başlar. Yolunu kesebilirler, zamanını hesapla.'] : []),
      'Herkes <b>Ateşle</b>\'ye basınca atışlar aynı anda uçar. Önceki atışının izi ekranda kalır, ona göre düzelt.',
      `Rakibi vuran <b>1 puan</b> alır, kendi gezegenini vuran 1 puan kaybeder. Her isabette gezegenler biraz küçülür. ${cfg.hedef} puana ilk ulaşan kazanır.`,
    ],
    init(ctx) {
      const st = { turn: 0, mapNo: 0, stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      fresh(st, ctx); aim(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'at' || !st.stats[pid]) return { err: 'geçersiz' };
      if (st.stage !== 'aim') return { err: 'Atışlar uçuyor' };
      if (st.shots[pid]) return { err: 'Atışın hazır' };
      if (![a.dx, a.dy].every(Number.isInteger) || a.dx * a.dx + a.dy * a.dy > 1010000 || a.dx * a.dx + a.dy * a.dy < 10000) return { err: 'geçersiz' };
      st.shots[pid] = [a.dx, a.dy];
      if (ctx.players.every(p => st.shots[p.id])) launch(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'aim') { if (Object.keys(st.shots).length) return launch(st, ctx); st.bos = (st.bos || 0) + 1; if (st.bos >= 4) { st.over = true; st.deadline = 0; return; } return aim(st, ctx); } // kimse atmazsa beklenir, dördüncüde oyun biter
      st.bos = 0;
      const sc = ctx.players.map(p => ctx.room.find(p.id).score).sort((a, b) => b - a), hit = Object.entries(st.res).some(([id, z]) => z.hit && z.hit !== id);
      // hedefe birlikte ulaşan olursa fark açılana kadar sürer; 30 atışta bitmezse puanı çok olan alır
      if ((sc[0] >= ctx.cfg.hedef && sc[0] > sc[1]) || st.turn >= 30) { st.over = true; st.deadline = 0; return; }
      if (hit || st.tries >= 8) fresh(st, ctx);
      aim(st, ctx);
    },
    view: st => ({ stage: st.stage, deadline: st.deadline, turn: st.turn, mapNo: st.mapNo, tries: st.tries, map: st.map, last: st.last, done: Object.keys(st.shots), shots: st.stage === 'fly' ? st.shots : {}, res: st.stage === 'fly' ? st.res : {} }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.no} atışta ${x.ok} isabet`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const COL = ['255,86,100', '74,152,255', '255,194,61', '111,227,155'], SKIN = [['#d9854a', '#b8662f'], ['#5fb3a1', '#3f8f7e'], ['#b48ae0', '#8f63c0'], ['#e0c27a', '#bf9c4e']];
  const SAY = { gezegen: 'Gezegene çarptı', uydu: 'Uyduya çarptı', delik: 'Kara delik yuttu', bos: 'Boşluğa gitti' }, PULL = 24;
  MP.ui.yorunge = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-yor', center: '<div class="yr-w"><canvas aria-label="Uzay haritası"></canvas></div>' });
      const cv = F.$('canvas'), c = cv.getContext('2d'), stars = Array.from({ length: 90 }, () => [Math.random() * W, Math.random() * H, .15 + Math.random() * .4]);
      let v = null, raf = 0, key = '', paths = {}, trails = {}, sent = '';
      const aims = {}; // oyuncu → [dx, dy]
      F.P.forEach(x => { x.b.innerHTML = '<div class="yr-g"><i></i></div><button type="button" class="big pn-ok">Ateşle</button>'; x.ok = x.b.querySelector('.pn-ok'); x.g = x.b.querySelector('.yr-g i'); x.give = () => { if (free(x) && aims[x.id]) F.send(x, { t: 'at', dx: aims[x.id][0], dy: aims[x.id][1] }); }; x.ok.onclick = x.give; });
      const free = x => v && v.g.stage === 'aim' && x && x.id && !v.g.done.includes(x.id) && v.g.map.homes.some(h => h.id === x.id);
      const idx = id => v.players.filter(p => !p.spec).findIndex(p => p.id === id), col = (id, a = 1) => `rgba(${COL[Math.max(0, idx(id)) % 4]},${a})`;
      // Tahtada harita ortadan ikiye ayrılır: solundan 1. oyuncu, sağından 2. oyuncu çeker (iki parmak aynı anda)
      const live = new Map();
      // Dik ekranda harita çeyrek tur döner ve ekranı doldurur; kendi gezegenin hep altta kalır. yon: 0 düz, 1 sol taraf üstte, -1 sol taraf altta
      let yon = 0;
      const at = e => { const r = cv.getBoundingClientRect(), a = (e.clientX - r.left) / r.width, b = (e.clientY - r.top) / r.height; return yon > 0 ? { x: b * W, y: (1 - a) * H } : yon < 0 ? { x: (1 - b) * W, y: a * H } : { x: a * W, y: b * H }; };
      const pull = (d, m) => { let dx = (d.x - m.x) / PULL * 1000, dy = (d.y - m.y) / PULL * 1000; const n = Math.sqrt(dx * dx + dy * dy); if (n > 1000) { dx *= 1000 / n; dy *= 1000 / n; } if (n < 120) return null; return [Math.round(dx), Math.round(dy)]; };
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', e => { const m = at(e), x = F.local ? F.P[m.x < W / 2 ? 0 : 1] : F.P[0]; if (!free(x) || [...live.values()].some(d => d.p === x)) return; live.set(e.pointerId, { p: x, x: m.x, y: m.y }); try { cv.setPointerCapture(e.pointerId); } catch (z) {} e.preventDefault(); });
      cv.addEventListener('pointermove', e => { const d = live.get(e.pointerId); if (!d || !free(d.p)) return; const a = pull(d, at(e)); if (a) { aims[d.p.id] = a; paint(d.p); } });
      const end = e => live.delete(e.pointerId); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

      function paint(x) {
        const g = v.g, a = x.id && aims[x.id], done = g.done.includes(x.id), z = g.stage === 'fly' && g.res[x.id], fl = z && landed(x.id);
        x.ok.disabled = !free(x) || !a; x.ok.hidden = g.stage !== 'aim';
        x.g.style.height = g.stage === 'aim' && a ? Math.sqrt(a[0] * a[0] + a[1] * a[1]) / 10 + '%' : '0%';
        x.r.classList.toggle('done', done && g.stage === 'aim'); x.r.classList.toggle('on', !!(fl && z.hit && z.hit !== x.id));
        if (g.stage === 'fly') F.st(x, !z ? 'Bu tur atmadın' : !fl ? '' : z.hit === x.id ? (z.pts ? 'Kendini vurdun, −1' : 'Kendini vurdun') : z.hit ? 'Vurdun, +1' : SAY[z.end], z && z.hit && z.hit !== x.id ? 'ok' : 'no');
        else F.st(x, done ? 'Hazır, rakibi bekle' : a ? 'Ayarla ya da ateşle' : 'Gezegeninden geri çek');
      }
      const clockAt = () => { const g = v.g, long = Math.max(...Object.values(g.res).map(z => z.t), 0); return (api.now() - (g.deadline - Math.round(long / 1.25 * 1000) - 1500)) / 1000 * 1.25; }; // uçuşun kaçıncı saniyesi
      const landed = id => clockAt() >= v.g.res[id].t;

      function size() { const ev = v.g.map.homes.find(h => h.id === v.me); yon = !MP.dik() ? 0 : !F.local && ev && ev.x < W / 2 ? -1 : 1; const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } const p = cv.width / (yon ? H : W), q = cv.height / (yon ? W : H); if (yon > 0) c.setTransform(0, q, -p, 0, cv.width, 0); else if (yon < 0) c.setTransform(0, -q, p, 0, 0, cv.height); else c.setTransform(p, 0, 0, q, 0, 0); }
      const disc = (x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); };
      function line(xy, n, s, w, dash) { c.beginPath(); let up = true; for (let i = 0; i < n * 2; i += 2) { if (Number.isNaN(xy[i])) { up = true; continue; } up ? c.moveTo(xy[i], xy[i + 1]) : c.lineTo(xy[i], xy[i + 1]); up = false; } c.strokeStyle = s; c.lineWidth = w; c.setLineDash(dash || []); c.lineCap = c.lineJoin = 'round'; c.stroke(); c.setLineDash([]); }
      const flat = z => { const o = []; for (let i = 0; i < z.length; i += 2) if (!Number.isNaN(z[i])) o.push(z[i], z[i + 1]); return o; };
      function draw(ts) {
        const g = v.g, m = g.map, calm = MP.sakin(), T = calm ? 0 : ts / 1000;
        size(); c.fillStyle = '#0a1024'; c.fillRect(0, 0, W, H);
        stars.forEach(([x, y, r], i) => { c.globalAlpha = .45 + .35 * Math.sin(T * 1.4 + i); disc(x, y, r, '#fff0cc'); }); c.globalAlpha = 1;
        // çekim alanı halkaları
        m.bodies.forEach(b => { [2.1, 1.55].forEach((k, i) => disc(b.x, b.y, b.r * (b.k === 'delik' ? k * 1.8 : k), b.k === 'delik' ? 'rgba(180,138,224,.13)' : 'rgba(255,240,204,.055)')); });
        if (m.gates) m.gates.forEach((q, i) => { for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(q.x, q.y, 4.4 - k * 1.2, 4.4 - k * 1.2, 0, T * (2 + k) + k, T * (2 + k) + k + 4.6); c.strokeStyle = ['#6fe3d2', '#4a98ff', '#fff0cc'][k]; c.lineWidth = .7; c.stroke(); } });
        // uydular: yolları kesik çizgi, dönüş yönü ok; uçuşta yerlerini uçuşun saatinden alırlar
        if (m.ay && m.ay.length) {
          const R = dist(m.ay[0], { x: CX, y: CY }), don = g.stage === 'fly' ? m.w * Math.min(MAXT, Math.max(0, clockAt())) : 0;
          c.beginPath(); c.arc(CX, CY, R, 0, 7); c.strokeStyle = 'rgba(255,240,204,.2)'; c.lineWidth = .45; c.setLineDash([1.4, 2]); c.stroke(); c.setLineDash([]);
          m.ay.forEach(q => {
            const a = Math.atan2(q.y - CY, q.x - CX) + don, x = CX + R * Math.cos(a), y = CY + R * Math.sin(a), s = Math.sign(m.w), b = a + s * 7.4 / R;
            if (g.stage === 'aim') { const ox = CX + R * Math.cos(b), oy = CY + R * Math.sin(b), t = b + s * Math.PI / 2; c.beginPath(); [[1.9, 0], [-1.3, 1.6], [-1.3, -1.6]].forEach(([p, u], i) => c[i ? 'lineTo' : 'moveTo'](ox + p * Math.cos(t) - u * Math.sin(t), oy + p * Math.sin(t) + u * Math.cos(t))); c.closePath(); c.fillStyle = 'rgba(255,240,204,.7)'; c.fill(); }
            disc(x, y, q.r + .7, '#0a1024'); disc(x, y, q.r, '#cfd6e6'); disc(x - 1, y - .7, .75, '#9aa4bd'); disc(x + .9, y + 1, .55, '#9aa4bd');
          });
        }
        // önceki atışların izi
        if (g.stage === 'aim') Object.entries(trails).forEach(([id, z]) => line(z.xy, z.xy.length / 2, col(id, .38), .55, [1.2, 1.8]));
        m.bodies.forEach(b => {
          if (b.k === 'delik') { disc(b.x, b.y, b.r + 1.6, '#b48ae0'); disc(b.x, b.y, b.r + .8, '#ffc23d'); disc(b.x, b.y, b.r, '#05070f'); return; }
          const [a, d] = SKIN[b.k % 4]; disc(b.x, b.y, b.r, a);
          c.save(); c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.clip(); disc(b.x + b.r * .3, b.y - b.r * .35, b.r * .24, d); disc(b.x - b.r * .42, b.y + b.r * .1, b.r * .17, d); disc(b.x + b.r * .1, b.y + b.r * .5, b.r * .2, d);
          const sx = b.x - b.r * .35, sy = b.y - b.r * .3, sr = b.r * 1.08; c.beginPath(); c.arc(b.x, b.y, b.r * 1.5, 0, 2 * Math.PI); c.moveTo(sx + sr, sy); c.arc(sx, sy, sr, 0, 2 * Math.PI); c.fillStyle = 'rgba(8,12,28,.32)'; c.fill('evenodd'); c.restore();
          if (b.k === 2) { c.beginPath(); c.ellipse(b.x, b.y, b.r * 1.7, b.r * .42, -.35, .15, Math.PI - .15); c.strokeStyle = '#fff0cc'; c.lineWidth = .9; c.stroke(); }
        });
        // oyuncu gezegenleri
        const now = g.stage === 'fly' ? clockAt() : 0, dead = new Set();
        if (g.stage === 'fly') Object.entries(g.res).forEach(([id, z]) => { if (z.hit && now >= z.t) dead.add(z.hit); });
        if (g.stage === 'aim') F.P.forEach(x => { // sapanın ipi gezegenin altından geçer
          const a = x.id && aims[x.id], h = m.homes.find(q => q.id === x.id); if (!a || !h) return;
          const kx = h.x - a[0] / 1000 * PULL, ky = h.y - a[1] / 1000 * PULL;
          c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(kx, ky); c.strokeStyle = col(x.id, .6); c.lineWidth = 1.6; c.lineCap = 'round'; c.stroke(); disc(kx, ky, 2.4, '#fff0cc');
        });
        const hr = m.hr || HR;
        m.homes.forEach(h => {
          const i = idx(h.id), sh = dead.has(h.id) && !calm ? Math.sin(ts / 22) * .7 : 0;
          disc(h.x + sh, h.y, hr + 1, '#0a1024'); disc(h.x + sh, h.y, hr, col(h.id));
          c.fillStyle = '#0c1413'; c.font = `900 ${hr * 1.35}px ${getComputedStyle(el).getPropertyValue('--serif') || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(h.x + sh, h.y); c.rotate(-yon * Math.PI / 2); c.fillText(i + 1, 0, .4); c.restore();
          if (!F.local && h.id === v.me) { c.beginPath(); c.arc(h.x, h.y, hr + 2, 0, 7); c.strokeStyle = '#fff0cc'; c.lineWidth = .7; c.stroke(); }
        });
        if (g.stage === 'aim') {
          F.P.forEach(x => {
            const a = x.id && aims[x.id], h = m.homes.find(q => q.id === x.id); if (!h) return;
            if (!a) { if (free(x)) { const s = h.x < W / 2 ? -1 : 1, k = calm ? .6 : (ts / 1300) % 1; c.globalAlpha = 1 - k; disc(h.x + s * k * 17, h.y, 1.7, '#fff0cc'); c.globalAlpha = 1; } return; }
            const pv = x.pv && x.pv.k === a.join() + g.mapNo ? x.pv : (x.pv = { k: a.join() + g.mapNo, z: fly(m, x.id, a[0], a[1]) }), xy = pv.z.xy, n = Math.min(xy.length / 2, Math.round(LV[v.cfg.level].on * 40) + 1), p = flat(xy);
            // atışın ilk anı: noktalı ok
            const L = Math.sqrt(a[0] * a[0] + a[1] * a[1]) / 1000; for (let i = 1; i <= 5; i++) disc(h.x + a[0] / 1000 / L * (hr + i * 2.6 * L), h.y + a[1] / 1000 / L * (hr + i * 2.6 * L), .75, '#fff0cc');
            if (v.cfg.level === 'kolay') for (let i = 6; i < n; i += 2) disc(p[i * 2], p[i * 2 + 1], .5, col(x.id, .8));
          });
        } else Object.keys(g.shots).forEach(id => {
          const z = paths[id]; if (!z) return;
          const n = Math.max(1, Math.min(z.xy.length / 2, Math.round(Math.max(0, now) * 40))), i = (n - 1) * 2; line(z.xy, n, col(id, .75), .8);
          if (now < z.t) { if (!Number.isNaN(z.xy[i])) { disc(z.xy[i], z.xy[i + 1], 1.7, '#fff0cc'); disc(z.xy[i], z.xy[i + 1], 1.1, col(id)); } }
          else if (z.end !== 'bos') { const k = Math.min(1, (now - z.t) / 1.1), e = z.xy.length - 2, big = z.hit ? 16 : 6; if (k < 1) { c.globalAlpha = 1 - k; disc(z.xy[e], z.xy[e + 1], (calm ? .5 : k) * big, z.hit ? '#ffc23d' : '#fff0cc'); disc(z.xy[e], z.xy[e + 1], (calm ? .3 : k) * big * .55, z.hit ? '#ff5664' : '#0a1024'); c.globalAlpha = 1; } }
        });
      }
      let was = '';
      const loop = ts => {
        raf = requestAnimationFrame(loop); if (!v) return;
        draw(ts);
        const g = v.g;
        if (g.stage === 'fly') { const s = Object.keys(g.res).map(id => landed(id)).join(); if (s !== was) { was = s; F.P.forEach(paint); sc(); } }
        // süre bitmeden az önce ayarlanmış atış kendiliğinden gider
        if (g.stage === 'aim' && g.deadline - api.now() < 350 && sent !== g.turn + '|' + g.deadline) { sent = g.turn + '|' + g.deadline; F.P.forEach(x => x.give()); }
      };
      raf = requestAnimationFrame(loop);
      // puan ancak atış yerine varınca görünür
      const sc = () => F.sync(v.g.stage === 'fly' ? { ...v, players: v.players.map(p => ({ ...p, score: p.score - (v.g.res[p.id] && !landed(p.id) ? v.g.res[p.id].pts : 0) })) } : v, true, `Atış ${Math.max(1, v.g.turn + (v.g.stage === 'aim' ? 1 : 0))}`, `${v.cfg.hedef} isabet kazanır`, p => `${v.g.stage === 'aim' && v.g.done.includes(p.id) ? '<i class="sb-ok">Hazır </i>' : ''}<i class="yr-n" style="--c:${COL[Math.max(0, idx(p.id)) % 4]}">${idx(p.id) + 1}</i>`);
      return {
        update(nv) {
          v = nv; const g = v.g, k = g.stage + g.turn + '|' + g.mapNo;
          if (key !== k) {
            const newMap = !key.endsWith('|' + g.mapNo); key = k; was = '';
            if (g.stage === 'aim') { trails = {}; if (!newMap) Object.entries(g.last).forEach(([id, s]) => { trails[id] = fly(g.map, id, s[0], s[1]); }); else Object.keys(aims).forEach(id => delete aims[id]); live.clear(); }
            else { paths = {}; Object.entries(g.shots).forEach(([id, s]) => { paths[id] = fly(g.map, id, s[0], s[1]); }); }
          }
          sc();
          if (!F.local && F.P[0] && F.P[0].id) F.P[0].r.style.setProperty('--pc', COL[Math.max(0, idx(F.P[0].id)) % 4]); // alanın rengi gezegeninle aynı
          F.clock.set(g.stage === 'aim' ? g.deadline : 0, v.cfg.time * 1000);
          F.P.forEach(paint);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
