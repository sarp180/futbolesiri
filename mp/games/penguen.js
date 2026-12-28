// Penguen Kapışması: herkes kendi penguenlerine gizlice ok çeker, sonra hepsi aynı anda kayar ve çarpışır. Buzdan düşen gider, buz her tur küçülür.
// Buzda pengueni kalan eli alır. Kayma hesabı (adim) sunucuda ve ekranda aynıdır: sadece + − × ÷ ve karekök kullanır, her cihazda aynı sonucu verir.
// Gizlilik: çekilen oklar kayma başlayana kadar rakibe gitmez; aynı ekranda da parmak kalkınca ok silinir, yerinde sadece işaret kalır.
(function (G) {
  const MP = G.MP, R0 = 100, q = 9, EN = 62, HIZ = 3.1, SUR = 1.15, DT = 1 / 60, KUC = 9, RMIN = 46, SAY = 4, TUR = 8; // q: penguen yarıçapı, EN: en uzun ok, TUR: bir elin en çok turu
  const dizi = () => { const d = []; [0, 1].forEach(s => { [-45, -15, 15, 45].slice(0, SAY).forEach((y, i) => d.push({ i: s * SAY + i, s, x: (s ? 1 : -1) * (i % 3 ? 66 : 58), y })); }); return d; };
  const basla = (d, ok) => d.map(p => { const o = ok[p.i] || [0, 0]; return { i: p.i, s: p.s, x: p.x, y: p.y, vx: o[0] * HIZ, vy: o[1] * HIZ, d: 0 }; }); // d: düştüğü adım
  // Bir adım ilerletir → çarpışmalar [[x, y, şiddet]…]; duran bitti
  function adim(l, R, n) {
    const c = []; let hareket = false;
    for (const p of l) { if (p.d) continue; p.x += p.vx * DT; p.y += p.vy * DT; const k = 1 - SUR * DT; p.vx *= k; p.vy *= k; const v = p.vx * p.vx + p.vy * p.vy; if (v < 9) { p.vx = 0; p.vy = 0; } else hareket = true; if (p.x * p.x + p.y * p.y > (R + 1.5) * (R + 1.5)) p.d = n; }
    for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {
      const A = l[a], B = l[b]; if (A.d || B.d) continue; const x = B.x - A.x, y = B.y - A.y, m = x * x + y * y; if (m >= 4 * q * q || m === 0) continue;
      const u = Math.sqrt(m), nx = x / u, ny = y / u, ic = (2 * q - u) / 2, g = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny; A.x -= nx * ic; A.y -= ny * ic; B.x += nx * ic; B.y += ny * ic;
      if (g > 0) { const e = g * .96; A.vx -= e * nx; A.vy -= e * ny; B.vx += e * nx; B.vy += e * ny; c.push([A.x + nx * q, A.y + ny * q, g]); hareket = true; }
    }
    return { c, hareket };
  }
  function kaydir(d, ok, R) { const l = basla(d, ok); let n = 1; while (n < 420 && adim(l, R, n).hareket) n++; return { l, n }; }
  const icine = (d, R) => d.map(p => { const m = Math.sqrt(p.x * p.x + p.y * p.y), e = R - 5; return m > e ? Object.assign({}, p, { x: p.x * e / m, y: p.y * e / m }) : p; }); // küçülen buzun kenarında kalan içeri adım atar
  MP.penguen = { R0, q, EN, DT, SAY, dizi, basla, adim, kaydir, icine };

  const nisan = (st, ctx, sure) => Object.assign(st, { stage: 'nisan', ok: {}, hazir: {}, son: null, deadline: ctx.now + sure });
  function el(st, ctx) { st.el++; st.tur = 1; st.R = R0; st.d = dizi(); nisan(st, ctx, 24000); }
  function kay(st, ctx) { const r = kaydir(st.d, st.ok, st.R); st.son = r.l.map(p => ({ i: p.i, s: p.s, x: p.x, y: p.y, d: p.d })); st.stage = 'kay'; st.bas = ctx.now + 500; st.deadline = st.bas + Math.round(r.n * DT * 1000) + 900; }

  MP.def({
    id: 'penguen', title: 'Penguen Kapışması', min: 2, max: 2, teams: 'off',
    settings: { win: { label: 'Kaç el alan kazanır', def: 2, opts: [1, 2, 3], fmt: v => v + ' el' } },
    rules: cfg => [
      `Herkesin <b>${SAY} pengueni</b> var. Pengueninden parmağınla <b>ok çek</b>: yön ve hız senin.`,
      'Parmağını kaldırınca ok gizlenir, rakibin göremez. Beğenmediysen <b>yeniden çek</b>.',
      '<b>Hazırım</b>’a basınca hepsi <b>aynı anda</b> kayar, çarpışır. Denize düşen gider.',
      `Buz her tur küçülür. Buzda pengueni <b>son kalan</b> eli alır (en çok ${TUR} tur), ${cfg.win} el alan kazanır.`,
    ],
    init(ctx) { const st = { id: ctx.players.map(p => p.id), el: 0, stats: {} }; ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { dus: 0 }); }); el(st, ctx); return st; },
    act(st, ctx, pid, a) {
      const s = st.id.indexOf(pid); if (s < 0) return { err: 'geçersiz' }; if (st.stage !== 'nisan') return { err: 'Şimdi nişan alınmaz' };
      if (a.t === 'ok') {
        if (st.hazir[pid]) return { err: 'Hazırım dedin' }; const p = st.d.find(x => x.i === a.i && x.s === s); if (!p || ![a.x, a.y].every(Number.isFinite)) return { err: 'geçersiz' };
        const m = Math.hypot(a.x, a.y), k = m > EN ? EN / m : 1; if (m < 4) delete st.ok[a.i]; else st.ok[a.i] = [Math.round(a.x * k * 10) / 10, Math.round(a.y * k * 10) / 10]; return { ok: true };
      }
      if (a.t !== 'hazir') return { err: 'geçersiz' };
      if (st.hazir[pid]) return { ok: true }; st.hazir[pid] = 1; if (st.id.every(id => st.hazir[id])) kay(st, ctx); else st.deadline = Math.min(st.deadline, ctx.now + 10000); return { ok: true }; // öbürüne en çok 10 saniye kalır
    },
    tick(st, ctx) {
      if (st.stage === 'nisan') return kay(st, ctx);
      if (st.stage === 'kay') {
        st.son.forEach(p => { if (p.d) st.stats[st.id[1 - p.s]].dus++; });
        const d = st.son.filter(p => !p.d), var0 = [0, 1].map(s => d.some(p => p.s === s));
        // kimse denize düşmeden uzayan el: son turda buzda pengueni çok olan alır, eşitse kimse
        const say = [0, 1].map(s => d.filter(p => p.s === s).length); if (var0[0] && var0[1] && st.tur >= TUR) { var0[0] = say[0] > say[1]; var0[1] = say[1] > say[0]; }
        else if (var0[0] && var0[1]) { st.R = Math.max(RMIN, st.R - KUC); st.tur++; st.d = icine(d.map(({ i, s, x, y }) => ({ i, s, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })), st.R); return nisan(st, ctx, 18000); }
        st.d = d.map(({ i, s, x, y }) => ({ i, s, x, y })); st.kim = var0[0] ? st.id[0] : var0[1] ? st.id[1] : null; if (st.kim) MP.addScore(ctx, st.kim, 1); st.stage = 'el'; st.deadline = ctx.now + 2600; return;
      }
      if (st.id.some(id => ctx.room.find(id).score >= ctx.cfg.win) || st.el >= 9) { st.over = true; st.deadline = 0; return; }
      st.kim = null; el(st, ctx);
    },
    view(st, pid) {
      const ac = st.stage === 'kay', g = { stage: st.stage, deadline: st.stage === 'nisan' ? st.deadline : 0, el: st.el, tur: st.tur, R: st.R, d: st.d, hazir: st.hazir, kim: st.kim || null, bas: st.bas || 0, var: {} };
      g.ok = {}; Object.keys(st.ok).forEach(i => { const s = i < SAY ? 0 : 1; g.var[i] = 1; if (ac || st.id[s] === pid) g.ok[i] = st.ok[i]; }); return g; // rakibin oku gizli, sadece çekildiği görünür
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.pts} el · ${x.dus} penguen düşürdü`; }); return r; },
  });

  if (!MP.saha) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const RENK = ['#ff4f5e', '#4a98ff'], KOYU = ['#b3243a', '#1f5fc4'], rs = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  MP.ui.penguen = {
    mount(el, api) {
      const F = MP.saha(el, api, { cls: 'sh-peng' }), { cv, c } = F, cek = new Map(), benimOk = {}, damla = [], carp = [];
      F.ust.innerHTML = api.role === 'display' ? '' : [0, 1].map(i => `<button type="button" class="big sh-hz" data-s="${i}" ${F.local ? '' : i ? 'hidden' : ''}>Hazırım</button>`).join('');
      let v = null, raf = 0, ip = null, D = { k: 1, cx: 0, cy: 0, a: 0 }, sim = null, simK = '', Rg = R0, anahtar = '';
      const hz = [...F.ust.querySelectorAll('.sh-hz')]; hz.forEach((b, i) => { b.onclick = () => { const s = F.local ? i : F.ben(v); if (s >= 0) F.send(F.P[s].id, { t: 'hazir' }); }; });
      // saha → ekran: herkes kendi tarafını solda, dik ekranda altta görür. a: çeyrek dönüş sayısı
      const don = (x, y, a) => (a === 1 ? [y, -x] : a === 2 ? [-x, -y] : a === 3 ? [-y, x] : [x, y]), nok = (x, y) => { const [X, Y] = don(x, y, D.a); return [D.cx + X * D.k, D.cy + Y * D.k]; };
      const geri = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width; return don(((e.clientX - r.left) * k - D.cx) / D.k, ((e.clientY - r.top) * k - D.cy) / D.k, (4 - D.a) % 4); };
      cv.addEventListener('pointerdown', e => {
        if (!v || v.g.stage !== 'nisan' || (e.button && e.pointerType === 'mouse')) return; e.preventDefault(); const [x, y] = geri(e), b = F.ben(v); if (api.role === 'display') return;
        const p = v.g.d.filter(p => (F.local || p.s === b) && !v.g.hazir[F.P[p.s].id] && ![...cek.values()].some(o => o.i === p.i)).map(p => [Math.hypot(p.x - x, p.y - y), p]).sort((m, n) => m[0] - n[0])[0];
        if (!p || p[0] > 20) return; cek.set(e.pointerId, { i: p[1].i, s: p[1].s, px: p[1].x, py: p[1].y, x: 0, y: 0 }); try { cv.setPointerCapture(e.pointerId); } catch (x2) {}
      });
      cv.addEventListener('pointermove', e => { const o = cek.get(e.pointerId); if (!o) return; const [x, y] = geri(e), dx = x - o.px, dy = y - o.py, m = Math.hypot(dx, dy), k = m > EN ? EN / m : 1; o.x = dx * k; o.y = dy * k; });
      const kalk = e => { const o = cek.get(e.pointerId); if (!o) return; cek.delete(e.pointerId); if (v.g.stage !== 'nisan') return; const bos = Math.hypot(o.x, o.y) < 8; benimOk[o.i] = bos ? null : [o.x, o.y]; F.send(F.P[o.s].id, { t: 'ok', i: o.i, x: bos ? 0 : o.x, y: bos ? 0 : o.y }); };
      cv.addEventListener('pointerup', kalk); cv.addEventListener('pointercancel', e => cek.delete(e.pointerId));

      function penguen(X, Y, s, no, yon, olc = 1, isaret = false) { // yon: baktığı taraf (ekran açısı) ya da null
        const r = q * D.k * olc, bx = yon == null ? 0 : Math.cos(yon) * r * .16, by = yon == null ? 0 : Math.sin(yon) * r * .16;
        c.fillStyle = 'rgba(20,60,90,.22)'; c.beginPath(); c.ellipse(X, Y + r * .8, r * .85, r * .32, 0, 0, 7); c.fill();
        c.fillStyle = '#ffb13d'; [-1, 1].forEach(k => { c.beginPath(); c.ellipse(X + k * r * .4, Y + r * .86, r * .28, r * .15, 0, 0, 7); c.fill(); });
        c.fillStyle = '#1d2b45'; c.beginPath(); c.ellipse(X, Y, r * .86, r, 0, 0, 7); c.fill(); [-1, 1].forEach(k => { c.beginPath(); c.ellipse(X + k * r * .84, Y + r * .12, r * .2, r * .5, k * -.35, 0, 7); c.fill(); });
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(X + bx, Y + r * .24 + by, r * .58, r * .68, 0, 0, 7); c.fill();
        c.fillStyle = '#fff'; [-1, 1].forEach(k => { c.beginPath(); c.arc(X + k * r * .27 + bx, Y - r * .36 + by, r * .2, 0, 7); c.fill(); }); c.fillStyle = '#10201d'; [-1, 1].forEach(k => { c.beginPath(); c.arc(X + k * r * .27 + bx * 1.8, Y - r * .36 + by * 1.8, r * .1, 0, 7); c.fill(); });
        c.fillStyle = '#ffb13d'; c.beginPath(); c.moveTo(X - r * .17 + bx * 1.5, Y - r * .2 + by * 1.5); c.lineTo(X + r * .17 + bx * 1.5, Y - r * .2 + by * 1.5); c.lineTo(X + bx * 2, Y + r * .06 + by * 1.5); c.fill();
        c.fillStyle = RENK[s]; c.beginPath(); c.ellipse(X, Y - r * .82, r * .66, r * .36, 0, Math.PI, 0); c.fill(); c.fillRect(X - r * .7, Y - r * .86, r * 1.4, r * .2); c.beginPath(); c.arc(X, Y - r * 1.2, r * .17, 0, 7); c.fill(); // bere
        if (isaret) { c.fillStyle = '#1c9a55'; c.beginPath(); c.arc(X + r * .8, Y - r * .7, r * .42, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r * .14; c.lineCap = 'round'; c.beginPath(); c.moveTo(X + r * .62, Y - r * .7); c.lineTo(X + r * .76, Y - r * .55); c.lineTo(X + r * .99, Y - r * .86); c.stroke(); }
      }
      function ok(p, o) { const [X, Y] = nok(p.x, p.y), [x, y] = nok(p.x + o[0], p.y + o[1]), a = Math.atan2(y - Y, x - X), m = Math.hypot(x - X, y - Y), u = q * D.k; if (m < u * .6) return; c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = RENK[p.s]; c.strokeStyle = '#fff'; c.lineWidth = u * .2; c.lineJoin = 'round'; const g = u * .34, b = u * .95, s = Math.max(0, u * .5); c.beginPath(); c.moveTo(s, -g); c.lineTo(m - b, -g); c.lineTo(m - b, -b * .85); c.lineTo(m + u * .2, 0); c.lineTo(m - b, b * .85); c.lineTo(m - b, g); c.lineTo(s, g); c.closePath(); c.stroke(); c.fill(); c.restore(); }
      function ciz() {
        raf = requestAnimationFrame(ciz); if (!v) return; const { w, h, k } = MP.tuval(cv), g = v.g, t = performance.now(); if (!w || !h) return;
        const dik = h > w * 1.05, b = F.ben(v); D = { k: Math.min(w, h) / 2 / 113, cx: w / 2, cy: h / 2, a: b === 1 ? (dik ? 3 : 2) : dik && b === 0 ? 1 : 0 }; Rg += (g.R - Rg) * (MP.sakin() ? 1 : .07);
        c.fillStyle = '#1b6ea3'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 3 * k; c.lineCap = 'round';
        for (let i = 0; i < 46; i++) { const x = (rs(i, 1) * 1.1 - .05) * w + Math.sin(t / 1700 + i) * 12 * k, y = rs(i, 2) * h, m = (10 + rs(i, 3) * 16) * k; c.beginPath(); c.moveTo(x - m, y); c.quadraticCurveTo(x - m / 2, y - m * .4, x, y); c.quadraticCurveTo(x + m / 2, y + m * .4, x + m, y); c.stroke(); }
        const kenar = (r, dy) => { c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i * Math.PI / 36, j = r * D.k * (1 + (rs(i % 72, 5) - .5) * .018); c[i ? 'lineTo' : 'moveTo'](D.cx + Math.cos(a) * j, D.cy + Math.sin(a) * j + dy); } c.closePath(); };
        c.fillStyle = 'rgba(8,40,66,.45)'; kenar(Rg + 3, 9 * D.k); c.fill(); c.fillStyle = '#8fc9e6'; kenar(Rg + 1.5, 5 * D.k); c.fill(); c.fillStyle = '#e9f7ff'; kenar(Rg + 1.5, 0); c.fill();
        c.strokeStyle = 'rgba(120,180,210,.55)'; c.lineWidth = 1.2 * D.k; const sonraki = Math.max(RMIN, g.R - KUC); if (g.R > RMIN) { c.setLineDash([5 * D.k, 5 * D.k]); kenar(sonraki, 0); c.stroke(); c.setLineDash([]); } // sonraki tur buz buraya kadar
        c.strokeStyle = 'rgba(150,200,225,.45)'; for (let i = 0; i < 9; i++) { const a = rs(i, 8) * 6.28, r = rs(i, 9) * Rg * .8 * D.k, x = D.cx + Math.cos(a) * r, y = D.cy + Math.sin(a) * r; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rs(i, 10) - .5) * 26 * D.k, y + (rs(i, 11) - .5) * 26 * D.k); c.stroke(); }

        if (g.stage === 'kay' && sim) {
          const hedef = Math.floor((api.now() - g.bas) / 1000 / DT); while (sim.n < hedef && !sim.bitti) { sim.n++; const r = adim(sim.l, g.R, sim.n); r.c.forEach(([x, y, s]) => { if (s > 22) carp.push({ x, y, s, t }); }); sim.l.forEach(p => { if (p.d === sim.n) damla.push({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, s: p.s, t }); }); if (!r.hareket) sim.bitti = true; }
          if (sim.n < 1) sim.l.forEach(p => { if (g.ok[p.i]) ok(p, g.ok[p.i]); });
          sim.l.filter(p => !p.d).sort((m, n) => nok(m.x, m.y)[1] - nok(n.x, n.y)[1]).forEach(p => { const [X, Y] = nok(p.x, p.y), z = Math.hypot(p.vx, p.vy), [ax, ay] = nok(p.x + p.vx, p.y + p.vy); penguen(X, Y, p.s, p.i, z > 4 ? Math.atan2(ay - Y, ax - X) : null); });
        } else {
          const l = g.d.slice().sort((m, n) => nok(m.x, m.y)[1] - nok(n.x, n.y)[1]), ce = [...cek.values()];
          if (!F.local && g.stage === 'nisan') l.forEach(p => { const o = p.s === b && !ce.some(x => x.i === p.i) && (benimOk[p.i] !== undefined ? benimOk[p.i] : g.ok[p.i]); if (o) ok(p, o); });
          ce.forEach(o => { const p = g.d.find(x => x.i === o.i); if (p) ok(p, [o.x, o.y]); });
          l.forEach(p => { const [X, Y] = nok(p.x, p.y), o = ce.find(x => x.i === p.i); if (g.stage === 'nisan' && (F.local || p.s === b) && !g.var[p.i] && !o && !g.hazir[F.P[p.s].id]) { c.strokeStyle = RENK[p.s]; c.globalAlpha = .45 + Math.sin(t / 220) * .3; c.lineWidth = 1.4 * D.k; c.beginPath(); c.arc(X, Y, q * D.k * 1.38, 0, 7); c.stroke(); c.globalAlpha = 1; } penguen(X, Y, p.s, p.i, null, 1, g.stage === 'nisan' && !!g.var[p.i] && !o); });
        }
        for (let i = carp.length - 1; i >= 0; i--) { const p = carp[i], u = (t - p.t) / 300; if (u >= 1) { carp.splice(i, 1); continue; } const [X, Y] = nok(p.x, p.y); c.strokeStyle = '#ffc23d'; c.lineWidth = 2.4 * D.k * (1 - u); for (let j = 0; j < 7; j++) { const a = j * .9 + p.t, r = (3 + u * Math.min(16, p.s / 9)) * D.k; c.beginPath(); c.moveTo(X + Math.cos(a) * r * .55, Y + Math.sin(a) * r * .55); c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); c.stroke(); } }
        for (let i = damla.length - 1; i >= 0; i--) { const p = damla[i], u = (t - p.t) / 1100; if (u >= 1) { damla.splice(i, 1); continue; } const [X, Y] = nok(p.x + p.vx * .16 * Math.min(1, u * 3), p.y + p.vy * .16 * Math.min(1, u * 3)); if (u < .3) { c.save(); c.translate(X, Y); c.rotate(u * 5); c.translate(-X, -Y); penguen(X, Y, p.s, 0, null, 1 - u * 2.6); c.restore(); } c.strokeStyle = '#fff'; c.globalAlpha = 1 - u; c.lineWidth = 2 * D.k; [0, .18].forEach(z => { if (u > z) { c.beginPath(); c.ellipse(X, Y, (u - z) * 26 * D.k, (u - z) * 15 * D.k, 0, 0, 7); c.stroke(); } }); for (let j = 0; j < 8; j++) { const a = j * .785, r = u * 24 * D.k; c.fillStyle = '#dff3ff'; c.beginPath(); c.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r * .7 - Math.sin(Math.min(1, u * 1.4) * Math.PI) * 13 * D.k, 2.1 * D.k * (1 - u), 0, 7); c.fill(); } c.globalAlpha = 1; }
      }
      raf = requestAnimationFrame(ciz);
      return {
        update(nv) {
          v = nv; const g = v.g, b = F.ben(v), ps = v.players.filter(p => !p.spec), a = g.el + '.' + g.tur; F.sync(v);
          if (a !== anahtar || g.stage !== 'nisan') { anahtar = a; Object.keys(benimOk).forEach(i => delete benimOk[i]); cek.clear(); }
          if (g.stage === 'kay' && simK !== a) { simK = a; sim = { l: basla(g.d, g.ok), n: 0, bitti: false }; }
          F.clock.set(g.deadline, g.tur === 1 ? 24000 : 18000);
          F.P.forEach((x, s) => { x.d.hidden = true; x.r.dataset.kal = g.d.filter(p => p.s === s).length; });
          hz.forEach((btn, i) => { const s = F.local ? i : b, id = s >= 0 && F.P[s].id, h = id && g.hazir[id]; btn.hidden = g.stage !== 'nisan' || s < 0 || (!F.local && i > 0); btn.dataset.s = s; btn.disabled = !!h; btn.textContent = h ? 'Bekleniyor…' : 'Hazırım'; });
          const kz = g.kim && ps.find(p => p.id === g.kim);
          if (g.stage === 'nisan') F.yaz('Penguenlerine ok çek', b >= 0 && g.hazir[v.me] ? 'Rakibin bekleniyor' : g.R <= RMIN ? 'Buz artık küçülmüyor' : 'Rakibini denize it');
          else if (g.stage === 'kay') F.yaz('Kayıyorlar!', ''); else F.yaz(kz ? `Eli ${kz.name} aldı` : 'Hepsi düştü!', kz ? '' : 'Bu el sayılmaz');
          if (g.stage === 'nisan' && !ip && api.role !== 'display') { ip = true; requestAnimationFrame(() => requestAnimationFrame(() => MP.elIp(F.kok.querySelector('.sh-f'), 'git', 'Pengueninden ok çek', g.d.filter(p => p.i % SAY === 1 && (F.local || p.s === b)).map(p => nok(p.x, p.y).map(q => q * cv.clientWidth / (cv.width || 1)))))); } // yerler ilk çizimden sonra belli olur
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
