// Doğru Açı: havada karmakarışık duran küpler tek bir açıdan bakınca tanıdık bir logoya dönüşür. Parmakla çevir, logoyu bul, sıradakine geç.
// Logo düz bir resimdir; her noktasına rastgele bir derinlik verilir, bu yüzden yandan bakınca dağınık görünür. Çizim ve açı hesabı ekranda, sayım sunucuda.
// Herkese aynı logolar aynı sırayla gelir, başlangıç açıları farklıdır (rakibin hareketini kopyalamak işe yaramaz).
(function (G) {
  const MP = G.MP, TUT = 7, EN_AZ = 450; // TUT: şeklin oturduğu açı farkı (derece); EN_AZ: bir şekle düşen en kısa ortalama süre (ms)
  // logo-data.js'teki adlar: küplerle çizilince tek renk bile tanınanlar (çizim ve renk oradan gelir, sunucu sadece sırayı bilir)
  const LOGO = ['Audi', 'BMW', 'Chevrolet', 'Citroën', 'Honda', 'Hyundai', 'Maserati', 'Mazda', 'Mercedes-Benz', 'Mitsubishi', 'Renault', 'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Škoda', 'Yamaha',
    'Adidas', 'Nike', 'Puma', 'Jordan', 'Under Armour', 'McDonald\'s', 'Starbucks', 'Target', 'Carrefour',
    'Apple', 'Huawei', 'Xiaomi', 'Motorola', 'HP', 'NVIDIA', 'Beats', 'Bluetooth', 'Android',
    'Google', 'Google Drive', 'Gmail', 'YouTube', 'Instagram', 'TikTok', 'Snapchat', 'Facebook', 'Messenger', 'WhatsApp', 'Telegram', 'X (Twitter)', 'Twitter (eski)', 'Threads', 'Reddit', 'Pinterest', 'LinkedIn', 'Discord', 'Skype', 'Spotify', 'Shazam', 'Netflix', 'Airbnb', 'Slack', 'ChatGPT', 'WeChat', 'Wikipedia',
    'PlayStation', 'Xbox', 'Steam', 'Roblox', 'Valorant', 'Counter-Strike', 'Atari', 'Twitch', 'Warner Bros.', 'WWE',
    'Türk Hava Yolları', 'Lufthansa', 'Bitcoin', 'Vodafone'];
  const hash = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
  // i. şeklin başlangıç açısı (derece): sağa/sola en az 62, yukarı/aşağı 14–46. k: oyuncunun sırası
  const ilk = (t, i, k) => ({ a: (hash(t, i, k) < .5 ? -1 : 1) * (62 + hash(t, i, k + 20) * 50), b: (hash(t, i, k + 40) < .5 ? -1 : 1) * (14 + hash(t, i, k + 60) * 32) });
  // doğru açıya uzaklık (derece); tam arkadan bakmak da (ayna görüntüsü) sayılır
  const uzak = (a, b) => { const d = Math.acos(Math.max(-1, Math.min(1, Math.cos(a * Math.PI / 180) * Math.cos(b * Math.PI / 180)))) * 180 / Math.PI; return Math.min(d, 180 - d); };
  MP.aci = { LOGO, ilk, uzak, TUT };

  MP.def({
    id: 'aci', title: 'Doğru Açı', min: 1, max: 8, yerel: 2, tek: true, rk: c => c.time, teams: 'off',
    settings: { time: { def: 60, opts: [45, 60, 90] } },
    rules: cfg => [
      'Dağınık küpler aslında tanıdık bir <b>logodur</b>. <b>Parmağınla çevir</b>, doğru açıyı ara.',
      'Küpler maviden kırmızıya döndükçe <b>yaklaşıyorsun</b>. Alttaki çubuk da bunu gösterir.',
      'Doğru açıda logo kendiliğinden oturur, hemen yenisi gelir.',
      `${cfg.time} saniyede <b>en çok logoyu</b> bulan kazanır. Takılırsan bir ok yön gösterir.`,
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, tohum: 1 + Math.floor(ctx.rnd() * 900), sira: MP.shuffle(LOGO.map((_, i) => i), ctx.rnd), P: {}, stats: {}, deadline: ctx.now + 3000 };
      ctx.players.forEach((p, k) => { st.P[p.id] = { i: 0, k, son: 0 }; st.stats[p.id] = Object.assign(MP.stat0(), { hiz: 0 }); }); return st;
    },
    act(st, ctx, pid, a) {
      const p = st.P[pid]; if (a.t !== 'bul' || !p) return { err: 'geçersiz' }; if (st.stage !== 'play') return st.stage === 'son' ? { ok: true } : { err: 'Başlamadı' };
      if (a.i !== p.i) return { ok: true }; const ms = ctx.now - (p.son || st.bas); if (p.i * EN_AZ > ctx.now - st.bas) return { err: 'geçersiz' }; // insan hızından hızlı olamaz (ağda biriken cevaplar reddedilmez)
      const s = st.stats[pid]; s.hiz = s.hiz ? Math.min(s.hiz, ms) : ms; p.i++; p.son = ctx.now; MP.addScore(ctx, pid, 1); return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bas = ctx.now; st.deadline = ctx.now + ctx.cfg.time * 1000; return; }
      if (st.stage === 'play') { st.stage = 'son'; st.deadline = ctx.now + 1800; return; }
      st.over = true; st.deadline = 0;
    },
    view: st => ({ stage: st.stage, deadline: st.deadline, tek: st.tek, tohum: st.tohum, sira: st.sira, P: st.P }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { const h = st.stats[x.id].hiz; x.alt = `${x.pts} logo` + (h ? ` · en hızlısı ${(h / 1000).toFixed(1).replace('.', ',')} sn` : ''); }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const M = 29, nokta = {}, BOS = []; // M: logonun küp sayısı (bir kenarda); nokta: logo → [[x, y, z, renk]…] (−1…1)
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), beyaz = c => c[0] === '#' && rgb(c).every(v => v > 225);
  // koyu zeminde görünmeyen logo rengi açılır, siyah krem olur
  const acik = c => { const m = Math.max(...c); return m < 75 ? [255, 240, 204] : m < 190 ? c.map(v => Math.min(255, Math.round(v * 190 / m) + 18)) : c; };
  function noktalar(n) {
    if (nokta[n]) return nokta[n]; const L = G.LOGOS && G.LOGOS.find(l => l.n === LOGO[n]); if (!L) return BOS;
    const Q = 4, S = M * Q, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d', { willReadFrequently: true }), k = S / Math.max(L.w, L.h); c.setTransform(k, 0, 0, k, (S - L.w * k) / 2, (S - L.h * k) / 2);
    const hep = L.p.every(p => beyaz(p[0])), boya = r => { // geçişli renk: '~x1 y1 x2 y2|#a,#b,…' (logo.js); beyaz parça boşluktur
      c.globalCompositeOperation = !hep && beyaz(r) ? 'destination-out' : 'source-over'; if (r[0] !== '~') return r;
      const [v, s] = r.slice(1).split('|'), [a, b, d, e] = v.split(' ').map(Number), g = c.createLinearGradient(a * L.w, b * L.h, d * L.w, e * L.h); s.split(',').forEach((q, i, t) => g.addColorStop(i / (t.length - 1), q)); return g;
    };
    L.p.forEach(([r, d, st]) => { const y = new Path2D(d); c.fillStyle = boya(r); c.fill(y, 'evenodd'); if (st) { c.strokeStyle = boya(st[0]); c.lineWidth = st[1]; c.lineJoin = 'round'; c.stroke(y); } });
    const d = c.getImageData(0, 0, S, S).data, l = [];
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      let t = 0; const r = [0, 0, 0]; for (let q = 0; q < Q * Q; q++) { const i = ((y * Q + (q >> 2)) * S + x * Q + (q & 3)) * 4, a = d[i + 3]; t += a; r[0] += d[i] * a; r[1] += d[i + 1] * a; r[2] += d[i + 2] * a; }
      if (t > 255 * 7) { const u = (x + .5) / M * 2 - 1, w = (y + .5) / M * 2 - 1, z = Math.sqrt(Math.max(.12, 1.25 - u * u - w * w)); l.push([u, w, (hash(x, y, n) * 2 - 1) * z, acik(r.map(v => v / t))]); }
    }
    return (nokta[n] = l);
  }
  const RNK = [[74, 152, 255], [255, 194, 61], [255, 79, 94]], renk = u => { const q = Math.min(1.999, Math.max(0, u * 2)), i = Math.floor(q), f = q - i; return RNK[i].map((a, j) => a + (RNK[i + 1][j] - a) * f); };
  MP.ui.aci = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-aci', center: '<div class="pn-ask ac-q"><b></b><span></span></div>' }), say3 = MP.sayac(el.firstElementChild, api.now); let v = null, raf = 0, ip = false, son = false;
      const yukle = () => { if (!G.LOGOS) G.Logo.load().catch(() => { if (son) return; api.toast('Logolar yüklenemedi, bağlantını kontrol et', 'bad'); setTimeout(yukle, 3000); }); }; yukle();
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="ac-a"><canvas role="img" aria-label="Küp yığını"></canvas><div class="bk-yaz" aria-live="polite"></div></div><div class="ac-s" aria-hidden="true"><i></i></div>'; const cv = x.b.querySelector('canvas'); Object.assign(x, { cv, c: cv.getContext('2d'), yz: x.b.querySelector('.bk-yaz'), cu: x.b.querySelector('.ac-s'), no: -1, a: 0, b_: 0, pid: null, otur: 0, t0: 0, va: 0, vb: 0 });
        cv.style.touchAction = 'none'; cv.addEventListener('pointerdown', e => { if (x.pid !== null || (e.button && e.pointerType === 'mouse')) return; e.preventDefault(); x.pid = e.pointerId; x.px = e.clientX; x.py = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (q) {} });
        cv.addEventListener('pointermove', e => { if (e.pointerId !== x.pid) return; const k = 190 / Math.max(160, Math.min(cv.clientWidth, cv.clientHeight)); if (!x.otur && v && v.g.stage === 'play') cevir(x, (e.clientX - x.px) * k, (e.clientY - x.py) * k); x.px = e.clientX; x.py = e.clientY; });
        const kalk = e => { if (e.pointerId === x.pid) x.pid = null; }; cv.addEventListener('pointerup', kalk); cv.addEventListener('pointercancel', kalk);
      });
      const tus = {}, TUS = F.local ? { a: [0, -1, 0], d: [0, 1, 0], w: [0, 0, -1], s: [0, 0, 1], arrowleft: [1, -1, 0], arrowright: [1, 1, 0], arrowup: [1, 0, -1], arrowdown: [1, 0, 1] } : { arrowleft: [0, -1, 0], arrowright: [0, 1, 0], arrowup: [0, 0, -1], arrowdown: [0, 0, 1] };
      const kd = e => { const k = e.key.toLowerCase(); if (!TUS[k] || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],.dlg')) return; e.preventDefault(); tus[k] = true; }, ku = e => { delete tus[e.key.toLowerCase()]; };
      document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
      function cevir(x, da, db) { x.a += da; x.b_ = Math.max(-85, Math.min(85, x.b_ + db)); if (x.a > 180) x.a -= 360; if (x.a < -180) x.a += 360; if (x.n.length && uzak(x.a, x.b_) < TUT) bul(x); }
      function bul(x) { if (x.otur) return; x.otur = performance.now(); x.a0 = x.a; x.b0 = x.b_; F.send(x, { t: 'bul', i: x.no }); x.yz.innerHTML = `<b>${MP.esc(LOGO[x.s].replace(/ \(.*/, ''))}!</b>`; } // arkadan bulunan logo ters kalmaz, öne döner
      function yeni(x, i) { const g = v.g, k = g.P[x.id].k; x.no = i; x.s = g.sira[i % g.sira.length]; x.n = noktalar(x.s); const o = ilk(g.tohum, i, k); x.a = o.a; x.b_ = o.b; x.otur = 0; x.t0 = performance.now(); }
      function ciz(x, t) {
        const { c, cv } = x, { w, h, k } = MP.tuval(cv); if (!w || !h) return; c.clearRect(0, 0, w, h); if (x.no < 0) return; const g = v.g, R = Math.min(w, h) * .4, cx = w / 2, cy = h / 2;
        if (!x.n.length) { x.n = noktalar(x.s); x.t0 = t; if (!x.n.length) return; } // logolar henüz iniyor
        if (x.otur) { const u = Math.min(1, (t - x.otur) / (Math.abs(x.a0) > 90 ? 480 : 220)), q = (1 - u) * (1 - u); x.a = x.a0 * q; x.b_ = x.b0 * q; if (t - x.otur > 950 && g.stage === 'play') yeni(x, x.no + 1); }
        const a = x.a * Math.PI / 180, b = x.b_ * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), y = uzak(x.a, x.b_), don = x.otur ? Math.min(1, (t - x.otur) / 260) : 0, sic = x.otur ? 1 : Math.pow(Math.max(0, 1 - y / 80), 1.25), sc = renk(sic), gir = Math.min(1, (t - x.t0) / 260), s0 = R * 2 / M;
        c.fillStyle = 'rgba(255,240,204,.05)'; c.beginPath(); c.arc(cx, cy, R * 1.2, 0, 7); c.fill();
        const l = x.n.map(p => { const X = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca; return [X, p[1] * cb - z * sb, p[1] * sb + z * cb, p[3]]; }).sort((m, n) => m[2] - n[2]);
        l.forEach(p => { const u = x.otur ? 1 : .62 + (p[2] + 1.2) * .17, s = s0 * (x.otur ? 1.04 : .8 + (p[2] + 1.2) * .12) * gir, X = cx + p[0] * R - s / 2, Y = cy + p[1] * R - s / 2; const e = don ? sc.map((q, i) => q + (p[3][i] - q) * don) : sc; c.fillStyle = `rgb(${e[0] * u | 0},${e[1] * u | 0},${e[2] * u | 0})`; c.fillRect(X, Y, s, s); if (!x.otur) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(X, Y, s, s * .22); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(X, Y + s * .8, s, s * .2); } });
        if (!x.otur && g.stage === 'play' && t - x.t0 > 11000) { // takıldı: gidilecek yönü gösteren ok
          const da = Math.abs(x.a) > 90 ? 180 * Math.sign(x.a) - x.a : -x.a, db = -x.b_, m = Math.hypot(da, db) || 1, q = R * (1.12 + Math.sin(t / 180) * .04); c.save(); c.translate(cx + da / m * q, cy + db / m * q); c.rotate(Math.atan2(db, da)); c.fillStyle = '#fff0cc'; c.strokeStyle = '#10201d'; c.lineWidth = 3 * k; c.lineJoin = 'round'; const u = R * .13; c.beginPath(); c.moveTo(u, 0); c.lineTo(-u * .6, -u); c.lineTo(-u * .6, u); c.closePath(); c.stroke(); c.fill(); c.restore();
        }
        x.cu.style.setProperty('--u', (x.otur ? 1 : sic).toFixed(3));
      }
      const loop = t => { raf = requestAnimationFrame(loop); if (!v) return; if (v.g.stage === 'play') for (const k in tus) { const [i, da, db] = TUS[k], x = F.P[i]; if (x && x.id && !x.otur) cevir(x, da * 1.8, db * 1.8); } F.P.forEach(x => { if (x.id) ciz(x, performance.now()); }); };
      raf = requestAnimationFrame(loop);
      return {
        update(nv) {
          v = nv; const g = v.g; F.sync(v, true); say3.set(g.stage === 'hazir' ? g.deadline : 0); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.time * 1000);
          F.$('.ac-q b').textContent = g.stage === 'son' ? 'Süre doldu' : 'Küpleri çevir, logoyu bul'; F.$('.ac-q span').textContent = g.stage === 'son' ? '' : 'Isındıkça yaklaşıyorsun'; if (g.tek && g.stage === 'play') F.rekor(v, 'Isındıkça yaklaşıyorsun');
          F.P.forEach(x => { const p = x.id && g.P[x.id]; if (p && !x.otur && (p.i > x.no || (p.i < x.no && performance.now() - x.t0 > 2500))) yeni(x, p.i); }); // sayfa yenilendi ya da gönderim yolda kayboldu
          if (g.stage === 'play' && !ip) { ip = true; F.P.forEach(x => { if (x.id) MP.elIp(x.b, 'kay', 'Sürükle, çevir'); }); }
        },
        destroy() { son = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); say3.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
