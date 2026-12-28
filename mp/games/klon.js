// Kendinden Kaç: topu parmağınla gezdir, yıldızları topla. Her yıldızda geçmişteki halin (klon) senin geçtiğin yoldan arkandan gelmeye başlar.
// Klona çarpan üç yıldız kaybeder, klonları silinir. Her dördüncü yıldız rakibe fazladan bir klon yollar. Tek başına: ilk çarpışmada biter.
// Hareket ve çarpışma her oyuncunun kendi ekranında hesaplanır; sunucu yıldızları, klon sayısını ve puanı tutar.
(function (G) {
  const MP = G.MP, A = 1000, r = 27, RK = 24, RY = 36, CEZA = 3, YOLLA = 4; // A: alanın kenarı, r: top, RK: klon, RY: yıldız
  const gec = j => 750 + j * 480; // j. klon kaç ms geriden gelir
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  // i. yıldızın yeri: bir öncekinden en az 300 uzakta; herkese aynı sıra
  function yer(t, i) { let o = i ? yer1(t, i - 1) : [500, 500]; for (let q = 0; q < 12; q++) { const n = [90 + hash(t, i * 13 + q) * 820, 90 + hash(t + 7, i * 13 + q) * 820]; if (Math.hypot(n[0] - o[0], n[1] - o[1]) >= 300 || q === 11) return n; } }
  const yer1 = (t, i) => [90 + hash(t, i * 13) * 820, 90 + hash(t + 7, i * 13) * 820];
  MP.klon = { gec, yer, CEZA, YOLLA };

  MP.def({
    id: 'klon', title: 'Kendinden Kaç', min: 1, max: 8, yerel: 2, tek: true, teams: 'off',
    settings: { time: { label: 'Süre (tek başına süresiz)', def: 60, opts: [45, 60, 90], fmt: v => v + ' sn' } },
    rules: cfg => [
      'Parmağını alanda gezdir, topun peşinden gelir. <b>Yıldızları topla</b>.',
      'Her yıldızda <b>eski halin</b> geçtiğin yoldan arkandan gelir. Durursan yakalanırsın.',
      `Eski haline çarparsan <b>${CEZA} yıldız</b> kaybedersin, peşindekiler silinir.`,
      `Her <b>${YOLLA} yıldızda</b> rakibinin peşine bir tane daha takılır. ${cfg.time} saniye sonunda çok yıldızı olan kazanır.`,
      'Tek başına süre yok: ilk çarpmada biter.',
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, tohum: 1 + Math.floor(ctx.rnd() * 900), P: {}, stats: {}, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.P[p.id] = { y: 0, k: 0, c: 0 }; st.stats[p.id] = Object.assign(MP.stat0(), { en: 0 }); }); return st; // y: toplanan yıldız, k: peşindeki klon, c: çarpma
    },
    act(st, ctx, pid, a) {
      const p = st.P[pid]; if (!p || !['al', 'carp'].includes(a.t)) return { err: 'geçersiz' }; if (st.stage !== 'play') return st.stage === 'son' ? { ok: true } : { err: 'Başlamadı' };
      if (a.t === 'al') {
        if (a.i !== p.y) return { ok: true }; if (p.y * 110 > ctx.now - st.bas + 400) return { err: 'geçersiz' };
        p.y++; p.k++; st.stats[pid].en = Math.max(st.stats[pid].en, p.k); MP.addScore(ctx, pid, 1);
        if (!st.tek && p.y % YOLLA === 0) ctx.players.forEach(q => { if (q.id !== pid) st.P[q.id].k++; });
        return { ok: true };
      }
      if (a.c !== p.c) return { ok: true }; p.c++; p.k = 0; const s = ctx.room.find(pid);
      if (st.tek) { st.stage = 'son'; st.deadline = ctx.now + 1700; } else s.score = Math.max(0, s.score - CEZA); return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bas = ctx.now; st.deadline = st.tek ? 0 : ctx.now + ctx.cfg.time * 1000; return; }
      if (st.stage === 'play') { st.stage = 'son'; st.deadline = ctx.now + 1700; return; }
      st.over = true; st.deadline = 0;
    },
    view: st => ({ stage: st.stage, deadline: st.deadline, tek: st.tek, tohum: st.tohum, P: st.P }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = st.tek ? `Peşinde ${st.stats[x.id].en} eski halin vardı` : `${st.P[x.id].c} kez kendine çarptı`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const RENK = [[255, 79, 94], [74, 152, 255]], rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  MP.ui.klon = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-klon', center: '<div class="pn-ask kn-q"><b></b><span></span></div>' }), say3 = MP.sayac(el.firstElementChild, api.now); let v = null, raf = 0, ip = false, son = performance.now();
      const sifirla = x => { x.yol = [[performance.now(), x.X, x.Y]]; x.kl = []; };
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="kn-a"><canvas role="img" aria-label="Oyun alanı"></canvas><div class="bk-yaz" aria-live="polite"></div></div>'; const cv = x.b.querySelector('canvas');
        Object.assign(x, { cv, c: cv.getContext('2d'), yz: x.b.querySelector('.bk-yaz'), X: 500, Y: 500, hx: 500, hy: 500, pid: null, y: 0, c_: 0, dok: 0, ef: [], gon: 0, k: 1 }); sifirla(x);
        cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { if (x.pid !== null || (e.button && e.pointerType === 'mouse')) return; e.preventDefault(); x.pid = e.pointerId; x.px = e.clientX; x.py = e.clientY; x.hx = x.X; x.hy = x.Y; try { cv.setPointerCapture(e.pointerId); } catch (q) {} });
        cv.addEventListener('pointermove', e => { if (e.pointerId !== x.pid) return; const k = 1.35 / x.k; x.hx = Math.max(r, Math.min(A - r, x.hx + (e.clientX - x.px) * k)); x.hy = Math.max(r, Math.min(A - r, x.hy + (e.clientY - x.py) * k)); x.px = e.clientX; x.py = e.clientY; });
        const kalk = e => { if (e.pointerId === x.pid) x.pid = null; }; cv.addEventListener('pointerup', kalk); cv.addEventListener('pointercancel', kalk);
      });
      const tus = {}, TUS = F.local ? { a: [0, -1, 0], d: [0, 1, 0], w: [0, 0, -1], s: [0, 0, 1], arrowleft: [1, -1, 0], arrowright: [1, 1, 0], arrowup: [1, 0, -1], arrowdown: [1, 0, 1] } : { arrowleft: [0, -1, 0], arrowright: [0, 1, 0], arrowup: [0, 0, -1], arrowdown: [0, 0, 1] };
      const kd = e => { const k = e.key.toLowerCase(); if (!TUS[k] || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],.dlg')) return; e.preventDefault(); tus[k] = true; }, ku = e => { delete tus[e.key.toLowerCase()]; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      const yaz = (x, m, kotu) => { x.yz.innerHTML = `<b class="${kotu ? 'kotu' : ''}">${m}</b>`; };
      // yolun t anındaki yeri (iki örnek arası düz geçiş); yol o kadar eski değilse null
      function nerede(yol, t) { if (t < yol[0][0]) return null; let a = 0, b = yol.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (yol[m][0] <= t) a = m; else b = m - 1; } const p = yol[a], n = yol[a + 1]; if (!n) return [p[1], p[2]]; const u = (t - p[0]) / (n[0] - p[0]); return [p[1] + (n[1] - p[1]) * u, p[2] + (n[2] - p[2]) * u]; }
      function yuru(x, t, dt) {
        for (const k in tus) { const [i, dx, dy] = TUS[k]; if (F.P[i] === x) { x.hx = Math.max(r, Math.min(A - r, x.hx + dx * 950 * dt)); x.hy = Math.max(r, Math.min(A - r, x.hy + dy * 950 * dt)); } }
        const dx = x.hx - x.X, dy = x.hy - x.Y, m = Math.hypot(dx, dy), en = Math.min(m, 1900 * dt, m * Math.min(1, dt * 26)); if (m > .5) { x.X += dx / m * en; x.Y += dy / m * en; x.yon = Math.atan2(dy, dx); }
        x.yol.push([t, x.X, x.Y]); const enc = t - gec(x.kl.length + 2) - 400; let s = 0; while (s < x.yol.length - 2 && x.yol[s + 1][0] < enc) s++; if (s > 60) x.yol.splice(0, s);
        const [sx, sy] = yer(v.g.tohum, x.y);
        if (Math.hypot(sx - x.X, sy - x.Y) < r + RY) { x.ef.push({ x: sx, y: sy, t, c: [255, 194, 61] }); x.y++; x.kl.push({ t }); x.gon = t; F.send(x, { t: 'al', i: x.y - 1 }); if (!v.g.tek && x.y % YOLLA === 0) yaz(x, 'Rakibine gitti!'); }
        if (t > x.dok) for (let j = 0; j < x.kl.length; j++) { if (t - x.kl[j].t < 900) continue; const p = nerede(x.yol, t - gec(j + 1)); if (p && Math.hypot(p[0] - x.X, p[1] - x.Y) < r + RK - 9) { x.ef.push({ x: x.X, y: x.Y, t, c: [255, 255, 255], b: 1 }); x.c_++; x.gon = t; yaz(x, v.g.tek ? 'Kendine çarptın' : `−${CEZA} yıldız`, true); x.dok = t + 1300; x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); if (v.g.tek) x.bitti = true; else sifirla(x); F.send(x, { t: 'carp', c: x.c_ - 1 }); break; } }
      }
      const top = (c, x, y, q, renk, al, yon) => { c.fillStyle = rgb(renk, al * .25); c.beginPath(); c.arc(x, y, q * 1.5, 0, 7); c.fill(); c.fillStyle = rgb(renk, al); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); const a = Math.cos(yon || 0) * q * .26, b = Math.sin(yon || 0) * q * .26; [-1, 1].forEach(s => { c.fillStyle = `rgba(255,255,255,${al})`; c.beginPath(); c.arc(x + s * q * .36 + a, y - q * .1 + b, q * .27, 0, 7); c.fill(); c.fillStyle = `rgba(16,32,29,${al})`; c.beginPath(); c.arc(x + s * q * .36 + a * 1.4, y - q * .1 + b * 1.4, q * .13, 0, 7); c.fill(); }); };
      function ciz(x, t) {
        const { c, cv } = x, { w, h, k } = MP.tuval(cv); if (!w || !h) return; const s = Math.min(w, h) / A, ox = (w - A * s) / 2, oy = (h - A * s) / 2, g = v.g, i = +x.r.dataset.s || 0, ben = RENK[i], el2 = RENK[1 - i]; x.k = s / k;
        c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect(ox, oy, A * s, A * s, 18 * k); c.fillStyle = '#0c1330'; c.fill(); c.clip(); c.translate(ox, oy); c.scale(s, s);
        c.strokeStyle = 'rgba(120,150,255,.13)'; c.lineWidth = 2; c.beginPath(); for (let q = 100; q < A; q += 100) { c.moveTo(q, 0); c.lineTo(q, A); c.moveTo(0, q); c.lineTo(A, q); } c.stroke();
        if (x.kl.length) { c.strokeStyle = rgb(ben, .2); c.lineWidth = 12; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const t0 = t - gec(x.kl.length); let bas = true; x.yol.forEach((p, q) => { if (p[0] < t0 || q % 2) return; c[bas ? 'moveTo' : 'lineTo'](p[1], p[2]); bas = false; }); c.stroke(); }
        if (g.stage !== 'son') { const [sx, sy] = yer(g.tohum, x.y), q = RY * (1 + Math.sin(t / 170) * .1); c.fillStyle = 'rgba(255,194,61,.2)'; c.beginPath(); c.arc(sx, sy, q * 1.7, 0, 7); c.fill(); c.fillStyle = '#ffc23d'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, e = j % 2 ? q * .48 : q * 1.05; c[j ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * e, sy + Math.sin(a) * e); } c.closePath(); c.fill(); }
        for (let j = x.kl.length - 1; j >= 0; j--) { const z = t - gec(j + 1), p = nerede(x.yol, z), n = p && nerede(x.yol, z + 40); if (!p) continue; const u = Math.min(1, (t - x.kl[j].t) / 900); top(c, p[0], p[1], RK, x.kl[j].r ? el2 : ben, (u < 1 ? .12 + u * .3 : .62), n ? Math.atan2(n[1] - p[1], n[0] - p[0]) : 0); }
        if (!(x.bitti && x.c_)) { const y = t < x.dok ? (Math.floor(t / 110) % 2 ? .35 : 1) : 1; top(c, x.X, x.Y, r, ben, y, x.yon); c.strokeStyle = `rgba(255,255,255,${y})`; c.lineWidth = 5; c.beginPath(); c.arc(x.X, x.Y, r + 2, 0, 7); c.stroke(); }
        for (let q = x.ef.length - 1; q >= 0; q--) { const e = x.ef[q], u = (t - e.t) / (e.b ? 800 : 420); if (u >= 1) { x.ef.splice(q, 1); continue; } const n = e.b ? 16 : 9, m = (e.b ? 210 : 100) * (1 - (1 - u) ** 2); c.fillStyle = rgb(e.c, 1 - u); for (let j = 0; j < n; j++) { const a = j * 6.283 / n + e.t; c.beginPath(); c.arc(e.x + Math.cos(a) * m, e.y + Math.sin(a) * m, (e.b ? 13 : 8) * (1 - u * .6), 0, 7); c.fill(); } }
        c.restore();
      }
      const loop = () => { raf = requestAnimationFrame(loop); const t = performance.now(), dt = Math.min(.05, (t - son) / 1000); son = t; if (!v) return; F.P.forEach(x => { if (!x.id) return; if (v.g.stage === 'play' && !x.bitti) yuru(x, t, dt); ciz(x, t); }); };
      raf = requestAnimationFrame(loop);
      return {
        update(nv) {
          const once = v && v.g.stage; v = nv; const g = v.g; F.sync(v, true, '', '', p => (g.P[p.id] ? `<i class="sb-ok">${g.P[p.id].k} klon</i>` : '')); say3.set(g.stage === 'hazir' ? g.deadline : 0); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.time * 1000); el.firstElementChild.classList.toggle('sursuz', g.tek);
          F.$('.kn-q b').textContent = g.stage === 'son' ? (g.tek ? 'Kendine çarptın' : 'Süre doldu') : 'Yıldızları topla'; F.$('.kn-q span').textContent = g.stage === 'son' ? '' : 'Eski haline çarpma'; if (g.tek && g.stage !== 'son') F.rekor(v, 'Eski haline çarpma');
          F.P.forEach(x => {
            const p = x.id && g.P[x.id]; if (!p) return; if (once !== 'play' && g.stage === 'play') { sifirla(x); x.y = p.y; x.c_ = p.c; }
            if (p.y > x.y || p.c > x.c_ || ((p.y < x.y || p.c < x.c_) && performance.now() - x.gon > 2500)) { x.y = p.y; x.c_ = p.c; x.kl.length = Math.min(x.kl.length, p.k); if (!g.tek) x.bitti = false; } // sayfa yenilendi ya da gönderim yolda kayboldu
            if (p.c === x.c_) { const n = p.k + (x.y - p.y); while (x.kl.length < n) { x.kl.push({ t: performance.now(), r: 1 }); if (g.stage === 'play' && !g.tek && once === 'play') yaz(x, 'Rakibinden geldi!', true); } }
          });
          if (g.stage === 'play' && !ip) { ip = true; F.P.forEach(x => { if (x.id) MP.elIp(x.b, 'kay', 'Parmağını gezdir'); }); }
        },
        destroy() { cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); say3.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
