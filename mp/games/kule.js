// Gökdelen: kat sağa sola kayar, dokununca iner. Alttaki kattan taşan kısım kesilir, kat gittikçe daralır.
// Tam oturtan daralmaz; üst üste üç kez tam oturtunca kat yeniden genişler. Boşa düşen kat kuleyi sarsar: en üstteki katlar yıkılır.
// Hedef kata ilk ulaşan kazanır (süre biterse yüksek olan). Tek başına: hedef yok, ilk boşa düşen katta biter.
// Kayan katın yeri ekranda hesaplanır (yer(t, kat)); sunucuya sadece indiği yer gelir, kesme ve yıkılma burada yapılır.
(function (G) {
  const MP = G.MP, A = 1000, W0 = 900, TAM = 38, YIK = 4; // birim: ortadan −1000…1000; TAM: tam oturmuş sayılan kayma; YIK: boşa düşünce yıkılan kat
  const hiz = n => Math.min(2700, 1050 + n * 38); // birim/sn
  // n. katın, belirdikten t saniye sonraki yeri: bir soldan bir sağdan gelir
  function kay(t, n) { const u = hiz(n) * t % (4 * A), x = u < 2 * A ? u - A : 3 * A - u; return n % 2 ? -x : x; }
  // p = { n: kat sayısı, x, w: en üst kat, kat: son katlar [[x, w]…], per: üst üste tam, tam } → olay
  function birak(p, v, tek) {
    const d = v - p.x, ev = { id: (p.ev ? p.ev.id : 0) + 1, v, w: p.w };
    if (Math.abs(d) <= TAM) { p.per++; p.tam++; if (p.per >= 3) p.w = Math.min(W0, p.w + 70); ev.t = 'tam'; ev.per = p.per; }
    else if (Math.abs(d) < p.w) { p.per = 0; p.w -= Math.abs(d); p.x = Math.round(p.x + d / 2); ev.t = 'kes'; ev.d = d; }
    else {
      p.per = 0; ev.t = 'bos'; ev.y = tek ? 0 : Math.min(YIK, p.n);
      if (!tek) { p.n -= ev.y; p.kat.splice(p.kat.length - ev.y, ev.y); if (!p.kat.length) p.kat.push([0, W0]); const u = p.kat[p.kat.length - 1]; p.x = u[0]; p.w = u[1] = Math.max(u[1], 520); }
      p.ev = ev; return ev;
    }
    p.n++; p.kat.push([p.x, p.w]); if (p.kat.length > 18) p.kat.shift(); p.ev = ev; return ev;
  }
  const yeni = () => ({ n: 0, x: 0, w: W0, kat: [[0, W0]], per: 0, tam: 0, s: 0, ev: null });
  MP.kule = { kay, hiz, birak, yeni, A, W0, TAM };

  MP.def({
    id: 'kule', title: 'Gökdelen', min: 1, max: MP.MAXP, yerel: 2, tek: true, teams: 'off',
    settings: { hedef: { label: 'Kaç kata çıkan alır', def: 30, opts: [20, 30, 50], fmt: v => v + ' kat' } },
    rules: cfg => [
      'Kat sağa sola kayar. Kendi alanına <b>dokun</b>, kat kulenin üstüne insin.',
      'Taşan kısım <b>kesilir</b>, sonraki kat o kadar dar gelir. Kule yükseldikçe kat hızlanır.',
      'Tam oturtursan daralmaz. Üst üste <b>üç kez tam</b> oturtursan kat yeniden genişler.',
      `Boşa düşürürsen <b>${YIK} kat yıkılır</b>. ${cfg.hedef}. kata ilk çıkan kazanır.`,
      'Tek başına oynarken hedef yok: ilk boşa düşen katta biter.',
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, P: {}, stats: {}, ev: null, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { tam: 0, en: 0 }); st.P[p.id] = yeni(); });
      return st;
    },
    act(st, ctx, pid, a) {
      const p = st.P[pid];
      if (a.t !== 'birak' || !p) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: st.stage === 'hazir' ? 'Başlamadı' : 'Oyun bitti' };
      if (!Number.isInteger(a.v) || Math.abs(a.v) > A || a.s !== p.s) return { err: 'geçersiz' }; // s: kaçıncı bırakış (aynı kat iki kez inmesin)
      const once = p.n, ev = birak(p, a.v, st.tek), s = st.stats[pid]; p.s++;
      if (ev.t === 'tam') s.tam++; s.en = Math.max(s.en, p.n);
      MP.addScore(ctx, pid, p.n - once);
      if (st.tek ? ev.t === 'bos' : p.n >= ctx.cfg.hedef) { st.stage = 'son'; st.kim = pid; st.deadline = ctx.now + 2200; }
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bas = ctx.now; st.deadline = st.tek ? 0 : ctx.now + ctx.cfg.hedef * 6000; return; }
      if (st.stage === 'play') { st.stage = 'son'; st.deadline = ctx.now + 1800; return; }
      st.over = true; st.deadline = 0;
    },
    view: st => ({ stage: st.stage, deadline: st.deadline, tek: st.tek, P: st.P, kim: st.kim || null }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = st.tek ? `${x.tam} katı tam oturttun` : `${x.pts}. kat · ${x.tam} tam oturan`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const KAT = 165, EN = 2300; // bir katın boyu ve görünen en (birim)
  const rs = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; // sabit rastgele: pencere, yıldız
  const karis = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), GOK = [[0, [26, 44, 82], [214, 116, 92]], [12, [16, 28, 66], [92, 74, 140]], [26, [9, 14, 42], [34, 44, 104]], [45, [4, 6, 20], [12, 16, 48]]];
  MP.ui.kule = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-kule', center: '<div class="pn-ask kl-q"><b></b><span></span></div><div class="kl-y" aria-hidden="true"></div>' });
      const say = MP.sayac(el.firstElementChild, api.now); let v = null, raf = 0;
      F.P.forEach((x, i) => {
        x.b.innerHTML = '<div class="kl-a"><canvas role="img" aria-label="Kule"></canvas><div class="bk-yaz" aria-live="polite"></div></div>';
        const cv = x.b.querySelector('canvas'); Object.assign(x, { cv, c: cv.getContext('2d'), Y: x.b.querySelector('.bk-yaz'), p: null, t0: 0, cam: 0, dus: [], par: 0, evs: 0 });
        x.vur = () => {
          if (!v || v.g.stage !== 'play' || !x.p || performance.now() - x.t0 < 120) return;
          const s = x.p.s, pos = Math.round(Math.max(-A, Math.min(A, kay((performance.now() - x.t0) / 1000, x.p.n))));
          if (F.send(x, { t: 'birak', v: pos, s }) !== false && x.p.s === s) { birak(x.p, pos, v.g.tek); x.p.s++; x.kendi = performance.now(); olay(x); } // cevabı beklemeden indir
        };
        cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { if (e.button && e.pointerType === 'mouse') return; e.preventDefault(); x.vur(); });
      });
      // Klavye: tek oyuncuda boşluk; aynı ekranda A ve L
      const key = e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,button,[contenteditable],.dlg')) return; const k = e.key.toLowerCase(), x = F.local ? { a: F.P[0], l: F.P[1] }[k] : k === ' ' ? F.P[0] : null; if (x) { e.preventDefault(); x.vur(); } };
      document.addEventListener('keydown', key);
      function olay(x) {
        const e = x.p.ev; if (!e || e.id === x.evs) return; x.evs = e.id; x.t0 = performance.now();
        const n = x.p.n, yz = (t, c) => { x.Y.innerHTML = `<b class="${c || ''}">${t}</b>`; };
        if (e.t === 'tam') { x.par = performance.now(); yz(e.per > 1 ? `Tam! <i>×${e.per}</i>` : 'Tam!'); }
        else if (e.t === 'kes') { const w = Math.abs(e.d), ust = x.p.kat[x.p.kat.length - 1], s = Math.sign(e.d); x.dus.push({ x: ust[0] + s * (ust[1] / 2 + w / 2), w, n, t: performance.now(), s }); }
        else { x.dus.push({ x: e.v, w: e.w, n: n + (e.y || 0) + 1, t: performance.now(), s: Math.sign(e.v) }); if (e.y) for (let i = 0; i < e.y; i++) x.dus.push({ x: x.p.x + (rs(i, n) - .5) * 200, w: x.p.w * .9, n: n + 1 + i, t: performance.now(), s: i % 2 ? 1 : -1 }); yz(v.g.tek ? 'Boşa düştü' : `${e.y} kat yıkıldı`, 'kotu'); x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); }
        x.dus = x.dus.slice(-10);
      }
      const renk = (i, n, l = 0) => `hsl(${((i ? 214 : 352) + n * 7) % 360} 62% ${56 + l}%)`;
      function blok(c, i, n, x, y, w, s) { // x: orta, y: alt kenar (piksel); s: birim → piksel
        const W = w * s, H = KAT * s, X = x - W / 2, Y = y - H; c.fillStyle = renk(i, n); c.fillRect(X, Y, W, H); c.fillStyle = renk(i, n, 13); c.fillRect(X, Y, W, H * .16); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X, y - H * .1, W, H * .1);
        const a = 118 * s, k = Math.floor((W - a * .4) / a), b0 = x - (k - 1) * a / 2; for (let j = 0; j < k; j++) { c.fillStyle = rs(n, j) > .42 ? '#ffe9ae' : 'rgba(10,18,34,.5)'; c.fillRect(b0 + j * a - a * .25, Y + H * .34, a * .5, H * .38); }
      }
      function ciz(x) {
        const { c, cv, p } = x, r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k), now = performance.now();
        if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        const s = Math.min(w / EN, h / (KAT * 8)), n = p ? p.n : 0, hf = h / (KAT * s); x.cam += (n - x.cam) * (MP.sakin() ? 1 : .12); const cam = Math.max(0, x.cam - Math.max(1.5, hf * .42)), Y = f => h - (f - cam) * KAT * s - KAT * s * .7, i = +x.r.dataset.s || 0, g = v && v.g, cx = w / 2;
        // gökyüzü: yükseldikçe gece, sonra uzay
        let j = 0; while (j < GOK.length - 2 && x.cam > GOK[j + 1][0]) j++; const t = Math.min(1, Math.max(0, (x.cam - GOK[j][0]) / (GOK[j + 1][0] - GOK[j][0]))), gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgb(${karis(GOK[j][1], GOK[j + 1][1], t)})`); gr.addColorStop(1, `rgb(${karis(GOK[j][2], GOK[j + 1][2], t)})`); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.fillStyle = '#fff0cc'; c.globalAlpha = Math.min(1, Math.max(.12, x.cam / 26)); for (let q = 0; q < 46; q++) { const yy = (rs(q, 2) * h * 1.6 + cam * KAT * s * .12) % (h * 1.1); c.fillRect(rs(q, 1) * w, yy, 1 + rs(q, 3) * 2 * k, 1 + rs(q, 3) * 2 * k); } c.globalAlpha = 1;
        const ay = Y(38) * .5 + h * .1; if (ay > -h * .2 && ay < h * 1.2) { c.fillStyle = '#f3e6c0'; c.beginPath(); c.arc(w * .8, ay, w * .085, 0, 7); c.fill(); c.fillStyle = '#d9c998'; [[-.03, -.02, .018], [.03, .015, .024], [-.012, .04, .012]].forEach(([a, b, q]) => { c.beginPath(); c.arc(w * (.8 + a), ay + w * b, w * q, 0, 7); c.fill(); }); }
        c.fillStyle = 'rgba(255,240,220,.16)'; for (let q = 0; q < 9; q++) { const yy = h - (3 + q * 2.6 - cam * .75) * KAT * s, xx = ((rs(q, 7) + now * .000008 * (1 + rs(q, 8))) % 1.3 - .15) * w; if (yy > -40 && yy < h + 40) { c.beginPath(); c.ellipse(xx, yy, w * .13, w * .026, 0, 0, 7); c.ellipse(xx + w * .05, yy - w * .02, w * .07, w * .03, 0, 0, 7); c.fill(); } }
        const zy = Y(0); if (zy < h + KAT * s) { c.fillStyle = 'rgba(8,14,28,.62)'; for (let q = 0; q < 16; q++) { const bw = w / 15, bh = (1.4 + rs(q, 11) * 3.4) * KAT * s; c.fillRect(q * bw - bw * .3, zy - bh, bw * .92, bh + h); } c.fillStyle = '#0b1512'; c.fillRect(0, zy, w, h); }
        if (!p) return;
        const L = p.kat, b0 = p.n - L.length + 1; if (b0 <= 0) blok(c, i, 0, cx, zy + KAT * s * .02, W0 * 1.16, s);
        L.forEach(([bx, bw], q) => { const f = b0 + q; if (f <= 0) return; const y = Y(f - 1); if (y > -KAT * s && y < h + KAT * s * 2) blok(c, i, f, cx + bx * s, y, bw, s); });
        // hedef çizgisi
        if (g && !g.tek) { const y = Y(v.cfg.hedef); if (y > 0) { c.strokeStyle = '#ffc23d'; c.lineWidth = 3 * k; c.setLineDash([10 * k, 9 * k]); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.setLineDash([]); } }
        if (now - x.par < 420) { const u = (now - x.par) / 420; c.strokeStyle = `rgba(255,240,204,${1 - u})`; c.lineWidth = (6 - 4 * u) * k; const bw = p.w * s * (1 + u * .28); c.strokeRect(cx + p.x * s - bw / 2, Y(p.n - 1) - KAT * s * (1 + u * .5), bw, KAT * s * (1 + u)); }
        x.dus = x.dus.filter(d => now - d.t < 1300); x.dus.forEach(d => { const u = (now - d.t) / 1000; c.save(); c.translate(cx + (d.x + d.s * u * 420) * s, Y(d.n - 1) - KAT * s / 2 + 2600 * u * u * s); c.rotate(d.s * u * 2.2); blok(c, i, d.n, 0, KAT * s / 2, d.w, s); c.restore(); });
        if (g && g.stage === 'play') { const m = kay((now - x.t0) / 1000, p.n); blok(c, i, p.n + 1, cx + m * s, Y(p.n) - KAT * s * .22, p.w, s); }
      }
      const loop = () => { raf = requestAnimationFrame(loop); if (v) F.P.forEach(x => { if (x.id) ciz(x); }); };
      loop();
      return {
        update(nv) {
          const bas = v && v.g.stage === 'hazir' && nv.g.stage === 'play'; v = nv; const g = v.g, ps = v.players.filter(p => !p.spec);
          F.sync(v, true, '', '', () => ''); say.set(g.stage === 'hazir' ? g.deadline : 0); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.hedef * 6000);
          el.firstElementChild.classList.toggle('sursuz', g.tek);
          const kim = g.kim && ps.find(p => p.id === g.kim);
          F.$('.kl-q b').textContent = g.stage === 'son' ? (g.tek ? 'Boşa düştü' : kim ? 'Zirve!' : 'Süre doldu') : 'Zirveye ilk çıkan alır';
          F.$('.kl-q span').textContent = g.stage === 'son' && kim ? kim.name : `Hedef ${v.cfg.hedef}. kat`; if (g.tek && g.stage !== 'son') F.rekor(v, 'Dokun, kat insin');
          F.$('.kl-y').hidden = g.tek; F.$('.kl-y').innerHTML = g.tek ? '' : ps.map((p, i) => `<i data-s="${i % 2}" style="--y:${Math.min(1, g.P[p.id].n / v.cfg.hedef).toFixed(3)}"><b>${F.local ? i + 1 : MP.av(p.av)}</b></i>`).join('');
          F.P.forEach(x => {
            const p = x.id && g.P[x.id]; if (!p) return;
            if (x.p && p.s < x.p.s && performance.now() - (x.kendi || 0) < 1500) return; // kendi hamlem ekranda önde
            const ilk = !x.p; x.p = JSON.parse(JSON.stringify(p)); if (ilk) { x.evs = p.ev ? p.ev.id : 0; x.cam = p.n; } if (ilk || bas) x.t0 = performance.now(); olay(x);
          });
        },
        destroy() { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); say.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
