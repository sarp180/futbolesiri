// Boya Savaşı: iki kişi aynı tuvali aynı anda parmakla boyar. Boya sadece kendi renginin dokunduğu kareye yayılır, rakibin rengi de boyanır.
// Boya deposu sınırlı, kendiliğinden dolar. Ara sıra boya bombası düşer: üstünden ilk geçen çevresini kendi rengine çevirir. Süre bitince çok alan kazanır.
// Tuval bir kare ızgaradır (z: her kare '.', 'a' ya da 'b'); kuralı MP.boya.cek uygular: hem sunucuda hem (cevabı beklemeden) ekranda.
(function (G) {
  const MP = G.MP, W = 36, H = 20, N = W * H, DEPO = 80, DOL = 20, FIRCA = 1.45, PAT = 4.3; // DOL: saniyede dolan boya
  const TABAN = [[3, 9.5], [W - 4, 9.5]], HARF = 'ab', mesafe = (i, x, y) => Math.hypot(i % W - x, Math.floor(i / W) - y);
  const taban = Array.from({ length: N }, (_, i) => (mesafe(i, ...TABAN[0]) < 2.3 ? 'a' : mesafe(i, ...TABAN[1]) < 2.3 ? 'b' : '')); // kovanın çevresi rakibe geçmez
  const komsu = (z, i, h) => { const x = i % W, y = Math.floor(i / W); for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) if (z[b * W + a] === h) return true; return false; };
  // z: dizi; l: boyanmak istenen kareler sırayla; depo: eldeki boya → boyanan kareler
  function cek(z, s, l, depo) {
    const h = HARF[s], y = [];
    for (const i of l) { if (y.length >= depo) break; if (!(i >= 0 && i < N) || z[i] === h || (taban[i] && taban[i] !== h) || !komsu(z, i, h)) continue; z[i] = h; y.push(i); }
    return y;
  }
  const patlat = (z, s, x, y) => { for (let i = 0; i < N; i++) if (mesafe(i, x, y) <= PAT && !(taban[i] && taban[i] !== HARF[s])) z[i] = HARF[s]; };
  const firca = (x, y) => { const l = []; for (let b = Math.floor(y - FIRCA); b <= y + FIRCA; b++) for (let a = Math.floor(x - FIRCA); a <= x + FIRCA; a++) if (a >= 0 && b >= 0 && a < W && b < H && Math.hypot(a - x, b - y) <= FIRCA) l.push([Math.hypot(a - x, b - y), b * W + a]); return l.sort((p, q) => p[0] - q[0]).map(p => p[1]); };
  const dolu = (d, now) => Math.min(DEPO, d.v + Math.max(0, now - d.t) / 1000 * DOL), say = (z, s) => { let n = 0; for (const c of z) if (c === HARF[s]) n++; return n; };
  MP.boya = { W, H, N, DEPO, DOL, TABAN, cek, firca, dolu, say, patlat, bos: () => taban.map(t => t || '.') };

  MP.def({
    id: 'boya', title: 'Boya Savaşı', min: 2, max: 2, teams: 'off', sik: true, // sik: çok sık hamle gelir, sunucu depoya seyrek yazar
    settings: { time: { def: 45, opts: [30, 45, 60] } },
    rules: cfg => [
      'Tuval ortaktır. Parmağını <b>kendi renginden</b> başlat, sürükle, boyan yayılsın.',
      'Rakibinin rengini de <b>boyayabilirsin</b>. Kovaların çevresi kimseye geçmez.',
      'Boyan biterse <b>biraz bekle</b>, depo kendiliğinden dolar.',
      'Tuvale <b>boya bombası</b> düşer. Üstünden ilk geçen, çevresini kendi rengine çevirir.',
      `${cfg.time} saniye sonunda <b>çok alan boyayan</b> kazanır.`,
    ],
    init(ctx) {
      const st = { stage: 'hazir', id: ctx.players.map(p => p.id), z: MP.boya.bos().join(''), depo: {}, bom: null, stats: {}, ev: null, n: 0, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { bom: 0 }); st.depo[p.id] = { v: DEPO, t: ctx.now }; }); return st;
    },
    act(st, ctx, pid, a) {
      const s = st.id.indexOf(pid); if (a.t !== 'cek' || s < 0 || !Array.isArray(a.l) || a.l.length > 160 || a.l.some(i => !Number.isInteger(i))) return { err: 'geçersiz' };
      if (st.stage !== 'play') return st.stage === 'son' ? { ok: true } : { err: 'Başlamadı' };
      const z = st.z.split(''), d = st.depo[pid], elde = dolu(d, ctx.now), y = cek(z, s, a.l, Math.floor(elde)); if (!y.length) return { ok: true };
      st.depo[pid] = { v: elde - y.length, t: ctx.now };
      const b = st.bom; if (b && y.some(i => mesafe(i, b.x, b.y) <= 1.5)) { patlat(z, s, b.x, b.y); st.ev = { id: ++st.n, x: b.x, y: b.y, s }; st.stats[pid].bom++; st.bom = null; st.sonra = ctx.now + 3500 + Math.floor(ctx.rnd() * 3500); st.deadline = Math.min(st.bit, st.sonra); }
      st.z = z.join(''); return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bit = ctx.now + ctx.cfg.time * 1000; st.sonra = ctx.now + 4000; st.id.forEach(id => { st.depo[id] = { v: DEPO, t: ctx.now }; }); }
      else if (st.stage === 'play') {
        if (ctx.now >= st.bit) {
          const n = st.id.map((_, s) => say(st.z, s)), y = n.map(x => Math.round(x * 100 / N)); if (y[0] === y[1] && n[0] !== n[1]) y[n[0] > n[1] ? 0 : 1]++;
          st.stage = 'son'; st.id.forEach((id, s) => MP.addScore(ctx, id, y[s])); st.deadline = ctx.now + 3200; return;
        }
        if (!st.bom) { let x, y, t = 0; do { x = 7 + Math.floor(ctx.rnd() * (W - 14)); y = 2 + Math.floor(ctx.rnd() * (H - 4)); } while (++t < 30 && Math.abs(x - (W - 1) / 2) > 7); st.bom = { x, y }; } // ikisine de benzer uzaklıkta
        st.sonra = Infinity;
      } else { st.over = true; st.deadline = 0; return; }
      st.deadline = Math.min(st.bit, st.sonra || Infinity);
    },
    view: st => ({ stage: st.stage, bit: st.stage === 'play' ? st.bit : st.stage === 'hazir' ? st.deadline : 0, z: st.z, depo: st.depo, bom: st.bom, ev: st.ev }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `Tuvalin %${x.pts}’i · ${st.stats[x.id].bom} bomba`; }); return r; },
  });

  if (!MP.saha) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const RENK = ['#ff4f5e', '#3f8cff'], KOYU = ['#c22a3c', '#1f5fc4'];
  MP.ui.boya = {
    mount(el, api) {
      const F = MP.saha(el, api, { cls: 'sh-boya' }), { cv, c } = F, say3 = MP.sayac(F.kok, api.now), parmak = new Map(), benim = new Map(), dog = new Map(), sicra = [];
      let v = null, z = null, raf = 0, evs = 0, ip = null, kuy = [[], []], gon = [0, 0], yer = [0, 1], D = { cs: 1, ox: 0, oy: 0, dik: false };
      const kare = e => { const r = cv.getBoundingClientRect(), k = cv.width / r.width, X = ((e.clientX - r.left) * k - D.ox) / D.cs - .5, Y = ((e.clientY - r.top) * k - D.oy) / D.cs - .5; return D.dik ? [Y, X] : [X, Y]; };
      const depo = s => { const d = v.g.depo[F.P[s].id]; return d ? Math.max(0, dolu(d, api.now()) - kuy[s].length) : 0; };
      // parmak kimin? Aynı ekranda başladığı renge (yoksa en yakın renge) bakılır
      function sahip(x, y) {
        const b = F.ben(v); if (!F.local) return b;
        let en = 4, s = -1; for (let i = 0; i < N; i++) if (z[i] !== '.') { const m = mesafe(i, x, y); if (m < en) { en = m; s = HARF.indexOf(z[i]); } } return s;
      }
      function boya(p, x, y) {
        const m = Math.hypot(x - p.x, y - p.y), n = Math.max(1, Math.ceil(m / .7)); p.az = false;
        for (let q = 1; q <= n; q++) { const l = cek(z, p.s, firca(p.x + (x - p.x) * q / n, p.y + (y - p.y) * q / n), Math.floor(depo(p.s))), t = performance.now(); l.forEach(i => { kuy[p.s].push(i); benim.set(i, { s: p.s, t }); dog.set(i, t); }); if (depo(p.s) < 1) { p.az = true; break; } }
        p.x = x; p.y = y; yolla(p.s);
      }
      function yolla(s, zorla) { const t = performance.now(); if (!kuy[s].length || (!zorla && t - gon[s] < (F.local ? 30 : 90))) return; gon[s] = t; const l = kuy[s].splice(0, 150); if (F.send(F.P[s].id, { t: 'cek', l }) === false) kuy[s] = []; }
      cv.addEventListener('pointerdown', e => {
        if (!v || v.g.stage !== 'play' || (e.button && e.pointerType === 'mouse')) return; e.preventDefault(); const [x, y] = kare(e), s = sahip(x, y);
        if (s < 0) { if (F.local) F.yaz('Kendi renginden başla', 'Parmağını rengine koy, sonra sürükle'); return; }
        const p = { s, x, y }; parmak.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x2) {} boya(p, x, y);
      });
      cv.addEventListener('pointermove', e => { const p = parmak.get(e.pointerId); if (p && v.g.stage === 'play') boya(p, ...kare(e)); });
      const kalk = e => { const p = parmak.get(e.pointerId); if (p) { parmak.delete(e.pointerId); yolla(p.s, true); } }; cv.addEventListener('pointerup', kalk); cv.addEventListener('pointercancel', kalk);

      function leke(s, now) { // bir oyuncunun bütün boyası tek parça gibi görünür
        c.beginPath(); const cs = D.cs, R = cs * .64;
        for (let i = 0; i < N; i++) if (z[i] === HARF[s]) {
          const X = D.ox + ((D.dik ? Math.floor(i / W) : i % W) + .5) * cs, Y = D.oy + ((D.dik ? i % W : Math.floor(i / W)) + .5) * cs, t = dog.get(i), u = t ? Math.min(1, (now - t) / 170) : 1; if (u === 1 && t) dog.delete(i);
          if (u === 1) c.rect(X - cs / 2 - .5, Y - cs / 2 - .5, cs + 1, cs + 1); c.moveTo(X + R * u, Y); c.arc(X, Y, R * (u < 1 ? .4 + u * .75 : 1), 0, 7);
        }
      }
      const nok = (x, y) => [D.ox + ((D.dik ? y : x) + .5) * D.cs, D.oy + ((D.dik ? x : y) + .5) * D.cs];
      function kova(s) { const [X, Y] = nok(...TABAN[s]), q = D.cs * 1.5; c.fillStyle = KOYU[s]; c.beginPath(); c.arc(X, Y, q * 1.12, 0, 7); c.fill(); c.fillStyle = '#fff0cc'; c.beginPath(); c.arc(X, Y, q * .86, 0, 7); c.fill(); c.fillStyle = RENK[s]; c.beginPath(); c.arc(X, Y, q * .66, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(X - q * .22, Y - q * .26, q * .2, q * .11, -.6, 0, 7); c.fill(); }
      function ciz() {
        raf = requestAnimationFrame(ciz); if (!v || !z) return; const { w, h, k } = MP.tuval(cv), now = performance.now(), g = v.g; if (!w || !h) return;
        const dik = h > w, a = dik ? H : W, b = dik ? W : H, cs = Math.min(w / a, h / b); D = { cs, dik, ox: (w - cs * a) / 2, oy: (h - cs * b) / 2 };
        c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.roundRect(D.ox, D.oy, cs * a, cs * b, 16 * k); c.fillStyle = window.Sahne && Sahne.acik() ? '#fff' : '#f6edd6'; c.fill(); c.clip();
        c.fillStyle = 'rgba(16,32,29,.09)'; for (let y = 1; y < b; y++) for (let x = 1; x < a; x++) c.fillRect(D.ox + x * cs - k, D.oy + y * cs - k, 2 * k, 2 * k);
        yer.forEach(s => { c.save(); c.translate(0, cs * .16); c.fillStyle = KOYU[s]; leke(s, now); c.fill(); c.restore(); c.fillStyle = RENK[s]; leke(s, now); c.fill(); });
        kova(0); kova(1);
        if (g.bom) { const [X, Y] = nok(g.bom.x, g.bom.y), q = cs * (1.25 + Math.sin(now / 160) * .12); c.save(); c.translate(X, Y); c.rotate(now / 900); c.fillStyle = '#ffc23d'; c.strokeStyle = '#10201d'; c.lineWidth = cs * .16; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 18; i++) { const r = q * (i % 2 ? .82 : 1.25), t = i * Math.PI / 9; c[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); c.fillStyle = '#10201d'; c.beginPath(); c.arc(X, Y, q * .58, 0, 7); c.fill(); c.fillStyle = '#fff0cc'; c.font = `900 ${q}px Georgia,serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', X, Y + q * .06); }
        for (let i = sicra.length - 1; i >= 0; i--) { const s = sicra[i], u = (now - s.t) / 620; if (u >= 1) { sicra.splice(i, 1); continue; } const [X, Y] = nok(s.x, s.y); c.strokeStyle = '#fff'; c.globalAlpha = 1 - u; c.lineWidth = cs * (1 - u) * .8; c.beginPath(); c.arc(X, Y, cs * (1 + PAT * 1.15 * (1 - (1 - u) ** 3)), 0, 7); c.stroke(); c.globalAlpha = 1; }
        parmak.forEach(p => { const [X, Y] = nok(p.x, p.y); c.strokeStyle = p.az ? '#10201d' : '#fff'; c.lineWidth = 3 * k; c.beginPath(); c.arc(X, Y, cs * 1.5, 0, 7); c.stroke(); });
        c.restore();
        // depo ve alan çubukları
        F.P.forEach((x, s) => { if (!x.id) return; const d = depo(s) / DEPO; x.d.hidden = false; x.d.style.setProperty('--u', d.toFixed(3)); x.d.classList.toggle('az', d < .12); });
        kuy.forEach((l, s) => { if (l.length) yolla(s); });
      }
      raf = requestAnimationFrame(ciz);
      return {
        update(nv) {
          v = nv; const g = v.g, once = z; z = g.z.split(''); const t = performance.now();
          benim.forEach((b, i) => { if (z[i] === HARF[b.s] || t - b.t > (F.local ? 60 : 600)) benim.delete(i); else z[i] = HARF[b.s]; }); // sunucuya henüz varmamış kendi boyam
          if (once) z.forEach((h, i) => { if (h !== once[i] && !dog.has(i)) dog.set(i, t); });
          if (g.ev && g.ev.id !== evs) { evs = g.ev.id; sicra.push(Object.assign({ t }, g.ev)); yer = g.ev.s ? [0, 1] : [1, 0]; }
          F.sync(v, () => ''); F.P.forEach((x, s) => { if (x.id) x.p.textContent = '%' + Math.round(say(z, s) * 100 / N); });
          say3.set(g.stage === 'hazir' ? g.bit : 0); F.clock.set(g.stage === 'play' ? g.bit : 0, v.cfg.time * 1000);
          if (g.stage === 'son') { const n = [say(z, 0), say(z, 1)], b = n[0] === n[1] ? null : v.players.filter(p => !p.spec)[n[0] > n[1] ? 0 : 1]; F.yaz(b ? `${b.name} kazandı!` : 'Berabere!', 'Süre doldu'); parmak.clear(); }
          else F.yaz(g.bom ? 'Bombayı kap!' : 'Tuvali boya', g.bom ? 'Üstünden ilk geçen patlatır' : 'Kendi renginden başla, sürükle');
          if (g.stage === 'play' && !ip && api.role !== 'display') { ip = true; requestAnimationFrame(() => requestAnimationFrame(() => MP.elIp(F.kok.querySelector('.sh-f'), 'git', 'Kendi renginden başla, sürükle', (F.local ? [0, 1] : [Math.max(0, F.ben(v))]).map(s => nok(...TABAN[s]).map(q => q * cv.clientWidth / (cv.width || 1)))))); } // yerler ilk çizimden sonra belli olur
        },
        destroy() { cancelAnimationFrame(raf); say3.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
