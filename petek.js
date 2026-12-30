// Petek: koyu tasarım (Tasarım Stüdyosu'ndan seçilir, html[data-sahne="petek"]). Ana sayfa bir topun yüzeyi: her oyun altıgen bir parça.
//   Açılış (sekmede bir kez): top karanlıkta dönerek gelir, parçalarına ayrılır, parçalar yerlerine oturur. Dokununca atlanır.
//   Dokunulan parça kendi rengiyle yanar, komşuları kıpırdar; parça büyüyüp başlangıç ekranı olur, geri dönünce aynı yere küçülür.
//   Kimse dokunmuyorsa logodaki top arada bir çıkar, parçadan parçaya paslaşır ve yerine döner. "Ne oynasak?" aynı pasla oyun seçer.
// Bütün hareket yaylarla (Akis.yay) tek döngüde hesaplanır, yalnız transform ve opacity değişir; her şey durunca döngü de durur.
// İç ekranlar Sahne'yle ortak (sahne.js, start.js), bu tasarıma özel görünümleri petek.css'te.
const Petek = (() => {
  const kok = document.documentElement, acik = () => kok.dataset.sahne === 'petek', { sin, cos, PI, min, max, abs, hypot, exp, sqrt, round, acos, atan2 } = Math;
  const K3 = sqrt(3) / 2, sik = (v, a, b) => max(a, min(b, v)), ara = (a, b, t) => a + (b - a) * t, yum = t => t * t * (3 - 2 * t), cik = t => 1 - (1 - t) ** 3;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const kutu = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width } : null; };
  // Köşeleri yuvarlak altıgen (sivri ucu yukarıda), genişliği 100, yüksekliği 115,47
  const KOSE = [[50, 0], [100, 28.87], [100, 86.6], [50, 115.47], [0, 86.6], [0, 28.87]];
  const ALTIGEN = (() => { const d = 11; let y = ''; KOSE.forEach((k, i) => { const o = KOSE[(i + 5) % 6], s = KOSE[(i + 1) % 6], git = (a, b) => { const u = hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * d / u, a[1] + (b[1] - a[1]) * d / u].map(v => v.toFixed(2)).join(' '); }; y += `${i ? 'L' : 'M'}${git(k, o)}Q${k.join(' ')} ${git(k, s)}`; }); return y + 'z'; })();

  /* ---------------- diziliş ---------------- */
  // Satırlar birer farkla dizilir ki parçalar petek gibi otursun: ya ortası geniş (7 8 9 8 7) ya da sırayla (4 5 4 5). En büyük parçayı veren seçilir
  function satirlar(n, W, H) {
    let en = { w: 0 }; const dene = l => { const g = max(...l), w = min(W / g, H / ((l.length - 1) * K3 + 1 / K3)); if (w > en.w + .3) en = { w, l }; };
    for (let r = 1; r <= 13; r += 2) for (let m = 1; m <= n; m++) { const l = Array.from({ length: r }, (_, i) => m - abs(i - (r >> 1))); if (l[0] > 0 && l.reduce((a, b) => a + b) === n) dene(l); }
    for (let g = 2; g <= n; g++) for (const ilk of [0, 1]) { const l = []; let k = n; while (k > 0) { const s = min(k, g - (l.length + ilk) % 2); l.push(s); k -= s; } dene(l); }
    return en;
  }
  // satır sayılarından merkezler (0,0 ortada); son satır eksikse ortaya en yakın petek yerine kayar
  function merkezler(l, w) {
    const o = []; l.forEach((n, j) => { const ta = j ? l[j - 1] : n; let k = -(n - 1) / 2; if (j && (n + ta) % 2 === 0) k += .5; for (let i = 0; i < n; i++) o.push({ x: (k + i) * w, y: (j - (l.length - 1) / 2) * w * K3, j }); }); return o;
  }

  /* ---------------- ekranlar arası geçiş: altıgen pencere ---------------- */
  // kutu: { x, y, w } parçanın ekrandaki yeri. Açılırken yeni ekran altıgenin içinden büyür, dönerken eski ekran altıgene küçülür
  const pencere = (k, b) => `polygon(${KOSE.map(([x, y]) => `${(k.x + (x - 50) / 100 * k.w * b).toFixed(1)}px ${(k.y + (y - 57.735) / 100 * k.w * b).toFixed(1)}px`).join(',')})`;
  function gecis(fn, k, geri) {
    if (!k || !document.startViewTransition || Sahne.durgun() || document.hidden) return fn();
    const ad = geri ? 'pk-kapa' : 'pk-ac', son = hypot(max(k.x, innerWidth - k.x), max(k.y, innerHeight - k.y)) * 2.4 / k.w, l = [{ clipPath: pencere(k, .94) }, { clipPath: pencere(k, son) }]; kok.classList.add(ad);
    const v = document.startViewTransition(fn);
    v.ready.then(() => kok.animate(geri ? l.reverse() : l, { duration: geri ? 420 : 520, easing: geri ? 'cubic-bezier(.3,.7,.2,1)' : 'cubic-bezier(.55,0,.15,1)', fill: 'both', pseudoElement: `::view-transition-${geri ? 'old' : 'new'}(root)` }), () => {});
    v.finished.finally(() => kok.classList.remove(ad));
  }

  /* ---------------- ana sayfa ---------------- */
  let bol = 'hep', kayma = 0, sonuncu = null, sayfa = null;
  function home(app, c) {
    const sx = app.querySelector('.sx .s-ob'); if (!sx || !sonuncu) return kur(app, c);
    gecis(() => kur(app, c, kutu(sx)), sonuncu, true);
  }
  function kur(app, c, donus) {
    const AZ = Sahne.durgun(), hep = new Map(c.games.concat(c.explore).map(g => [g.icon, g])); Sahne.renk(null);
    const OYUN = Object.keys(Sahne.RENK).filter(i => hep.has(i)).map((i, sira) => { const g = hep.get(i); return { i, g, sira, t: g.title, k: g.kisa || g.desc, on: g.online, b: Art.group(i), c: Sahne.RENK[i] }; }), M = new Map(OYUN.map(o => [o.i, o]));
    const say = b => OYUN.filter(o => Sahne.bolumde(o.b, b)).length;
    app.innerHTML = `<div class="home lay-petek">
      <svg class="pk-tanim" aria-hidden="true"><defs><linearGradient id="pk-y" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="pk-y1"/><stop offset="1" class="pk-y2"/></linearGradient></defs></svg>
      <div class="pk-isi" aria-hidden="true"></div>
      <main class="pk-r"><div class="pk-i">${OYUN.map(o => `<button class="pk-n" type="button" data-i="${o.i}" style="--r:${o.c}" aria-label="${esc(o.t)}: ${esc(o.k)}"><svg viewBox="-1 -1 102 117.47" aria-hidden="true"><path class="pk-z" d="${ALTIGEN}"/><path class="pk-h" d="${ALTIGEN}"/><path class="pk-l" d="${ALTIGEN}"/></svg><i><img src="${Sahne.kucuk(o.i)}" alt="" draggable="false"></i><b><span>${esc(o.t)}</span></b></button>`).join('')}</div></main>
      <header class="s-hd"><button class="s-lg" type="button" aria-label="Futbol Esiri"><img src="nesne/i-top.webp" alt=""><span>Futbol <b>Esiri</b></span></button>
        <div class="pk-s"><nav class="pk-b" aria-label="Bölümler"><i aria-hidden="true"></i>${Object.entries(Sahne.BASLIK).map(([k, t]) => `<button type="button" data-b="${k}">${t}<small>${say(k)}</small></button>`).join('')}</nav>${Sahne.SIRA_TUS}</div>
        <div class="nav-r"><button class="theme-btn s-kp pk-kp" type="button" data-lb aria-label="Sıralama" title="Sıralama">${Sahne.KUPA}</button><button class="theme-btn" id="theme" type="button"></button><div class="acct" id="acct">${window.Studio && Studio.preview ? '<button class="big ghost sm" type="button" tabindex="-1">Giriş yap</button>' : ''}</div></div></header>
      <p class="pk-an" aria-hidden="true"></p>
      <button class="pk-ne" type="button" data-ne><img src="nesne/i-top.webp" alt="">Ne oynasak?</button>
      <div class="pk-tp" aria-hidden="true" hidden><img src="nesne/i-top.webp" alt=""></div></div>`;
    const root = app.firstElementChild, $ = s => root.querySelector(s), S = sayfa = {}, canli = () => root.isConnected && sayfa === S;
    const rf = $('.pk-r'), ig = $('.pk-i'), an = $('.pk-an'), isi = $('.pk-isi'), bl = $('.pk-b'), top = $('.pk-tp'), lg = $('.s-lg img'), yay = Akis.yay;
    OYUN.forEach(o => { o.el = ig.querySelector(`[data-i="${o.i}"]`); o.lt = o.el.querySelector('.pk-l'); o.isik = o.el.querySelector('.pk-h'); Object.assign(o, { x: yay(0, .5, .82), y: yay(0, .5, .82), s: yay(0, .38, .62), l: yay(0, .22, 1), ex: yay(0, .3, .8), ey: yay(0, .3, .8), hx: 0, hy: 0, var: false, son: '' }); });
    const kx = yay(0, .55, .8), ky = yay(0, .55, .8), ix = yay(0, .45, .9), iy = yay(0, .45, .9), io = yay(0, .4, 1);
    let W = 1, H = 1, w = 100, OX = 0, OY = 0, R = 1, kay = false, faz = 'oyun', dongu = 0, on = 0, ust = null, dokunus = performance.now(), dalgalar = [], tut = null, atla = false, B = null;

    /* ölçüler */
    function olc(hemen) {
      W = root.clientWidth; H = root.clientHeight; const tel = W <= 760 || H <= 500, l = OYUN.filter(o => Sahne.bolumde(o.b, bol)), n = l.length, u = parseFloat(getComputedStyle(root).fontSize), ustu = $('.s-hd').offsetHeight + (tel ? 0 : u * .3), pay = u * 1.1;
      let d; kay = false; root.classList.remove('kose');
      if (!tel) {
        // altta ayrı satır açmadan sığarsa yazı ve tuş alt köşelerdeki boşluğa girer
        d = satirlar(n, W - pay * 2, H - ustu - pay); const bos = (W - (d.l[d.l.length - 1]) * d.w) / 2;
        if (bos < $('.pk-ne').offsetWidth + u * 1.8 - d.w * .1) { d = satirlar(n, W - pay * 2, H - ustu - u * 5); OY = ustu + (H - ustu - u * 4.6) / 2; } else { root.classList.add('kose'); OY = ustu + (H - ustu - pay * .6) / 2; root.style.setProperty('--ko', bos + 'px'); }
        d.w = min(d.w, u * 15); if (d.w < 104) kay = true;
      } else kay = true;
      if (kay) { const g = max(4, round((W - 12) / 104)), s = []; let k = n; while (k > 0) { const a = min(k, g - (s.length % 2 ? 0 : 1)); s.push(a); k -= a; } d = { l: s, w: (W - 12) / g }; }
      w = d.w; OX = W / 2; const m = merkezler(d.l, w), boy = (d.l.length - 1) * w * K3 + w / K3;
      root.classList.toggle('kayar', kay); if (kay) { const y0 = ustu + 6; ig.style.height = y0 + boy + u * 1.4 + 'px'; OY = y0 + boy / 2; } else { ig.style.height = ''; rf.scrollTop = 0; }
      R = kay ? H / 2 : max(...m.map(k => hypot(k.x, k.y)));
      // tahtada en sevilen oyunlar ortada durur, kaydırılan ekranda yukarıdan başlar
      const yer = kay ? m : [...m].sort((a, b) => hypot(a.x / 1.5, a.y) - hypot(b.x / 1.5, b.y));
      OYUN.forEach(o => { const k = l.indexOf(o); o.hdf = k >= 0 ? yer[k] : null; o.el.classList.toggle('yk', k < 0); o.el.tabIndex = k < 0 ? -1 : 0; });
      ig.style.setProperty('--w', w + 'px'); isi.style.setProperty('--ge', w + 'px'); OYUN.forEach(o => {
        const h = o.hdf; if (h) { if (!o.var) { o.x.x = h.x; o.y.x = h.y; o.s.x = hemen ? 1 : .3; } o.x.h = h.x; o.y.h = h.y; o.s.h = 1; o.var = true; } else { o.s.h = 0; o.var = false; }
        if (hemen) { o.x.x = o.x.h; o.y.x = o.y.h; o.s.x = o.s.h; o.x.v = o.y.v = o.s.v = 0; }
      });
      if (kay) OYUN.sort((a, b) => a.sira - b.sira);
      bl.querySelectorAll('[data-b]').forEach(b => { const k = b.dataset.b === bol; b.classList.toggle('on', k); b.setAttribute('aria-pressed', k); if (k) { bl.style.setProperty('--bx', b.offsetLeft + 'px'); bl.style.setProperty('--bw', b.offsetWidth + 'px'); } });
      kos();
    }

    /* çizim: düzlemdeki yer hafif şişkin bir top yüzeyine oturtulur; kenardaki parçalar küçülüp geriye yatar */
    const kos = () => { if (!dongu && canli()) { on = performance.now(); dongu = requestAnimationFrame(kare); } };
    const yaz = (o, t, l) => { if (t !== o.son) { o.son = t; o.el.style.transform = t; } if (l !== o.sl) { o.sl = l; o.lt.style.opacity = l; const y = l > .5; if (y !== o.yak) { o.yak = y; o.el.classList.toggle('yak', y); } } };
    function kare(t) {
      dongu = 0; if (!canli()) return; const dt = min(.034, max(.001, (t - on) / 1000)); on = t; if (faz === 'top') return topKare(t);
      let hareket = false; const git = (y, e) => { y.adim(dt); if (y.durdu(e)) { y.x = y.h; y.v = 0; } else hareket = true; return y.x; };
      const X0 = git(kx, .05), Y0 = git(ky, .05), sc = kay ? rf.scrollTop : 0; dalgalar = dalgalar.filter(d => t - d.t < 1100);
      for (const o of OYUN) {
        if (!o.var && o.s.x < .01 && o.s.h === 0) { if (o.son !== 'yok') { o.el.style.visibility = 'hidden'; o.son = 'yok'; } continue; } if (o.son === 'yok') { o.el.style.visibility = ''; o.son = ''; }
        const h = o.hdf; if (h) { let ax = h.x, ay = h.y; if (ust && ust !== o && ust.hdf) { const dx = h.x - ust.hdf.x, dy = h.y - ust.hdf.y, r = hypot(dx, dy) / w; if (r < 2.3) { const g = w * (ust.bas ? -.03 : .055) * exp(-((r - 1) ** 2) * 1.6) / r / w; ax += dx * g; ay += dy * g; } } o.x.h = ax; o.y.h = ay; }
        let x = git(o.x, .05), y = git(o.y, .05), s = git(o.s, .002), l = git(o.l, .004); const e1 = git(o.ex, .002), e2 = git(o.ey, .002);
        // dokunuştan yayılan dalga: parçalar sırayla kabarır ve kendi renginde parlar
        for (const d of dalgalar) { const u = hypot(x - d.x, y - d.y) / w - (t - d.t) / 1000 * 11, g = exp(-u * u * 1.4) * d.g * max(0, 1 - (t - d.t) / 1100); if (g > .01) { s += g * .1; l = max(l, g * .85); } hareket = true; }
        if (kay) { const v = (OY + y - sc - H / 2) / R, e = sik((abs(v) - .62) / .5, 0, 1); yaz(o, `translate(${(OX + x * (1 - e * .05)).toFixed(1)}px,${(OY + y).toFixed(1)}px) scale(${(s * (1 - e * e * .2)).toFixed(3)})`, +l.toFixed(2)); continue; }
        x += X0; y += Y0; const r = hypot(x, y) || 1, fi = r / R * .34, f = sin(fi) / fi, k = 1 + .035 - fi * fi * .55; // fi: topun ortasından açı
        const rx = -y / r * fi * .8 + e2, ry = x / r * fi * .8 + e1, dur = abs(rx) + abs(ry) < .02; const a = OX + x * f, b = OY + y * f;
        yaz(o, `translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0)${dur ? '' : ` perspective(900px) rotateX(${(rx).toFixed(3)}rad) rotateY(${(ry).toFixed(3)}rad)`} scale(${(s * k).toFixed(3)})`, +l.toFixed(2));
      }
      const o1 = git(io, .01); git(ix, .3); git(iy, .3); isi.style.opacity = o1.toFixed(3); isi.style.transform = `translate(${ix.x.toFixed(1)}px,${iy.x.toFixed(1)}px)`;
      if (hareket || tut && tut.on) dongu = requestAnimationFrame(kare);
    }
    const dalga = (o, g = 1) => { if (AZ) return; dalgalar.push({ x: o.x.x, y: o.y.x, t: performance.now(), g }); kos(); };

    /* bir parçanın yanması: fare, dokunuş, klavye ve pas aynı yolu kullanır */
    function yan(o, evet, e) {
      if (evet) {
        if (ust && ust !== o) yan(ust, false); ust = o; o.l.h = 1; o.s.h = o.bas ? .93 : 1.1; o.el.style.zIndex = 3; isi.style.setProperty('--r', o.c); if (io.x < .05) { ix.x = OX + o.x.x; iy.x = OY + o.y.x - (kay ? rf.scrollTop : 0); } ix.h = OX + o.x.h; iy.h = OY + o.y.h - (kay ? rf.scrollTop : 0); io.h = 1; anlat(o);
        if (e && e.pointerType === 'mouse' && !AZ) { const k = o.el.getBoundingClientRect(); o.ex.h = sik((e.clientX - k.left) / k.width - .5, -.5, .5) * .44; o.ey.h = -sik((e.clientY - k.top) / k.height - .5, -.5, .5) * .44; }
      } else { if (ust === o) { ust = null; io.h = 0; clearTimeout(S.sus); S.sus = setTimeout(() => canli() && !ust && anlat(null), 1600); } o.bas = false; o.l.h = 0; o.s.h = o.var ? 1 : 0; o.ex.h = o.ey.h = 0; o.el.style.zIndex = ''; }
      if (AZ) { o.l.x = o.l.h; o.s.x = o.s.h; io.x = io.h; ix.x = ix.h; iy.x = iy.h; } kos();
    }
    let anlatilan;
    function anlat(o) { clearTimeout(S.sus); if (anlatilan === o || kay) return; anlatilan = o; const e = document.createElement('span'); e.innerHTML = o ? `<b>${esc(o.t)}</b>${esc(o.k)}` : `${OYUN.length} oyun. Aynı ekranda iki kişi ya da çevrimiçi.`; const es = [...an.children]; an.append(e); es.forEach(k => { if (AZ) return k.remove(); k.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 160, fill: 'both' }).finished.then(() => k.remove(), () => k.remove()); }); if (!AZ) e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: es.length ? 90 : 0, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }); }
    function ac(o) {
      if (S.gidiyor) return; S.gidiyor = true; durdur(); const k = kutu(o.im = o.im || o.el.querySelector('i')); kayma = rf.scrollTop; if (k) Sahne.birak({ x: k.x, y: k.y, s: k.s * 1.16 });
      const z = kutu(o.el); sonuncu = z && { x: z.x, y: z.y, w: w * .94 }; Petek.son = o.i; gecis(() => { if (root.isConnected) c.open(o.g); }, sonuncu);
    }
    OYUN.forEach(o => {
      const e = o.el;
      e.onpointerenter = ev => { if (ev.pointerType === 'mouse' && !(tut && tut.on)) yan(o, true, ev); }; e.onpointermove = ev => { if (ev.pointerType === 'mouse' && ust === o && !(tut && tut.on)) yan(o, true, ev); };
      e.onpointerdown = ev => { if (ev.button) return; o.bas = true; yan(o, true, ev); o.s.v = -2; Sahne.kucuk && (new Image().src = `nesne/d-${o.i}.webp`); };
      e.onpointerup = () => { if (o.bas) { o.bas = false; if (ust === o) { o.s.h = 1.1; o.s.v += 2.5; kos(); } } };
      e.onpointerleave = e.onpointercancel = () => yan(o, false);
      e.onfocus = () => { if (e.matches(':focus-visible')) yan(o, true); }; e.onblur = () => { if (ust === o) yan(o, false); };
      e.onclick = ev => { if (S.surukledi) { S.surukledi = false; ev.preventDefault(); return; } dalga(o, .8); ac(o); };
    });
    // yön tuşları en yakın komşuya geçer
    ig.onkeydown = e => {
      const y = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], o = M.get(document.activeElement && document.activeElement.dataset.i); if (!y || !o || !o.hdf) return; e.preventDefault();
      let en = null, d = 1e9; for (const q of OYUN) { if (q === o || !q.hdf) continue; const dx = q.hdf.x - o.hdf.x, dy = q.hdf.y - o.hdf.y, ileri = dx * y[0] + dy * y[1], yan_ = abs(dx * y[1]) + abs(dy * y[0]); if (ileri < w * .3) continue; const u = ileri + yan_ * 1.8; if (u < d) { d = u; en = q; } } if (en) en.el.focus({ focusVisible: true });
    };

    /* yüzeyi sürükleme: top elin altında döner, kenarda direnç artar, bırakınca hızıyla geri yaylanır */
    rf.onpointerdown = e => { if (kay || e.button || AZ) return; tut = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: kx.x, y0: ky.x, iz: [], on: false }; S.surukledi = false; };
    rf.onpointermove = e => {
      const k = tut; if (!k || k.id !== e.pointerId) return; const dx = e.clientX - k.x, dy = e.clientY - k.y; if (!k.on) { if (hypot(dx, dy) < 18) return; k.on = true; S.surukledi = true; rf.setPointerCapture(e.pointerId); if (ust) yan(ust, false); root.classList.add('tutuyor'); }
      const bant = (v, m) => v * .5 * m / (m + .5 * abs(v)); kx.x = kx.h = k.x0 + bant(dx, W * .32); ky.x = ky.h = k.y0 + bant(dy, H * .32); kx.v = ky.v = 0; k.iz.push([performance.now(), kx.x, ky.x]); while (k.iz.length > 2 && performance.now() - k.iz[0][0] > 90) k.iz.shift(); kos();
    };
    const birak = () => { const k = tut; tut = null; if (!k || !k.on) return; root.classList.remove('tutuyor'); const a = k.iz[0], b = k.iz[k.iz.length - 1], d = b && b[0] - a[0]; if (d > 8 && performance.now() - b[0] < 80) { kx.v = (b[1] - a[1]) / d * 1000; ky.v = (b[2] - a[2]) / d * 1000; } kx.h = ky.h = 0; kos(); setTimeout(() => { S.surukledi = false; }, 60); };
    rf.onpointerup = birak; rf.onpointercancel = birak; let once = 0; rf.addEventListener('scroll', () => { if (!kay) return; if (ust) yan(ust, false); kos(); const y = rf.scrollTop; if (abs(y - once) > 6) { $('.pk-ne').classList.toggle('git', y > once && y > 40); once = y; } }, { passive: true }); // telefonda aşağı kaydırırken alttaki tuş çekilir

    /* pas: top parçadan parçaya zıplar; her konduğu parça yanar. l: oyunlar, sonra: bitince */
    let pas = null; const bek = ms => new Promise(r => setTimeout(r, ms));
    function durdur() { if (!pas) return; pas = null; top.hidden = true; lg.style.opacity = ''; if (ust && !ust.el.matches(':hover,:focus-visible')) yan(ust, false); }
    const yeri = o => ({ x: OX + (kay ? o.x.x : o.x.x * .97), y: OY + (kay ? o.y.x - rf.scrollTop : o.y.x * .97) - w * .34 });
    async function paslas(l, baslangic, donsun) {
      durdur(); const ben = pas = {}, b = w * .3; top.style.setProperty('--b', b + 'px'); let p = baslangic; top.hidden = false; let don = 0;
      const git = async (q, ms, yuk) => { don += 200; const o1 = { x: p.x, y: p.y, d: don - 200 }, kr = []; for (let i = 0; i <= 12; i++) { const u = i / 12; kr.push({ transform: `translate(${ara(o1.x, q.x, u).toFixed(1)}px,${(ara(o1.y, q.y, u) - 4 * u * (1 - u) * yuk).toFixed(1)}px) rotate(${o1.d + 200 * u}deg)` }); } p = q; await top.animate(kr, { duration: ms, fill: 'forwards' }).finished.catch(() => {}); };
      for (const [n, o] of l.entries()) { const q = yeri(o); await git(q, sik(hypot(q.x - p.x, q.y - p.y) * .55, 260, 620), sik(hypot(q.x - p.x, q.y - p.y) * .3, w * .5, H * .22)); if (pas !== ben || !canli()) return false; yan(o, true); o.s.v = -5; dalga(o, n === l.length - 1 ? .8 : .4); await bek(donsun ? 170 : 40); if (pas !== ben || !canli()) return false; }
      if (donsun) { const o = l[l.length - 1], q = kutu(lg); await bek(260); if (pas !== ben || !canli()) return false; yan(o, false); await git({ x: q.x, y: q.y }, 640, H * .12); if (pas !== ben) return false; durdur(); }
      return true;
    }
    const olanlar = () => OYUN.filter(o => o.hdf), komsu = (o, gor) => { const l = olanlar().filter(q => !gor.has(q) && hypot(q.hdf.x - o.hdf.x, q.hdf.y - o.hdf.y) < w * 1.2); return l.length ? l[Math.random() * l.length | 0] : null; };
    const yol = n => { const g = olanlar().filter(o => !kay || abs(yeri(o).y - H / 2) < H * .3); let o = g[Math.random() * g.length | 0]; const s = new Set([o]); while (s.size < n && (o = komsu(o, s))) s.add(o); return [...s]; };
    $('[data-ne]').onclick = async () => {
      if (S.gidiyor) return; const l = olanlar(), o = l[Math.random() * l.length | 0]; dokunus = performance.now() + 4000; if (AZ) { yan(o, true); await bek(500); return canli() && ac(o); }
      if (kay) { rf.scrollTo({ top: OY + o.hdf.y - H / 2, behavior: 'smooth' }); await bek(420); if (!canli()) return; }
      const g = new Set([o]); let q = o; while (g.size < 5 && (q = komsu(q, g))) g.add(q); const bas = kutu($('.pk-ne img')) || { x: W / 2, y: H }; if (await paslas([...g].reverse(), bas, false)) { await bek(420); if (pas && canli()) { top.hidden = true; ac(o); } }
    };
    root.querySelectorAll('[data-lb]').forEach(b => { b.onclick = () => window.Social && Social.leaderboard(); });
    lg.parentNode.onclick = () => { const k = kutu(lg); bol = 'hep'; olc(); if (!AZ && !pas) { lg.style.opacity = 0; paslas(yol(3), k, true); } };
    bl.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b || b.dataset.b === bol) return; durdur(); bol = b.dataset.b; if (kay) rf.scrollTo({ top: 0, behavior: AZ ? 'auto' : 'smooth' }); olc(AZ);
      // parçalar yeni yerlerine ortadan dışa doğru sırayla gider
      if (!AZ) OYUN.forEach(o => { if (!o.hdf) return; const g = hypot(o.hdf.x, o.hdf.y) / R; o.x.tepki = o.y.tepki = .42 + g * .22; }); setTimeout(() => OYUN.forEach(o => { o.x.tepki = o.y.tepki = .5; }), 900);
    };
    root.addEventListener('pointerdown', e => { dokunus = performance.now(); if (faz === 'top') { atla = true; return; } if (pas && !e.target.closest('[data-ne],.s-lg')) durdur(); }, true);
    root.addEventListener('pointermove', () => { dokunus = max(dokunus, performance.now()); }, { passive: true });
    if (!AZ) { const z = setInterval(() => { if (!canli()) return clearInterval(z); if (document.hidden || pas || faz === 'top' || ust || tut || S.gidiyor || performance.now() - dokunus < 7000 || document.querySelector('.dlg,.fx.open,.st:not([hidden]),.auth')) return; dokunus = performance.now(); const k = kutu(lg); if (!k) return; lg.style.opacity = 0; paslas(yol(4 + (Math.random() * 3 | 0)), k, true); }, 1000); }

    /* açılış: 39 parça topun üstüne eşit dağılır, top dönerek gelir, sonra her parça yüzeyden ayrılıp yerine uçar */
    function topKur() {
      const l = olanlar(), n = l.length, p = Array.from({ length: n }, (_, i) => { const z = 1 - (i + .5) / n * 2, r = sqrt(1 - z * z), a = i * PI * (3 - sqrt(5)); return { x: r * cos(a), y: r * sin(a), z }; });
      // öne bakan parçalar ortadaki yerlere gider ki yollar kesişmesin
      const g = kay ? min(H * .4, R) : R, ic = o => ({ o, r: hypot(o.hdf.x, OY + o.hdf.y - H / 2) / g, a: atan2(OY + o.hdf.y - H / 2, o.hdf.x) }), y = l.map(ic).sort((a, b) => a.r - b.r); p.sort((a, b) => b.z - a.z);
      for (let i = 0; i < n; i += 8) { const a = p.slice(i, i + 8).sort((x, z) => atan2(x.y, x.x) - atan2(z.y, z.x)), b = y.slice(i, i + 8).sort((x, z) => x.a - z.a); b.forEach((q, k) => { q.o.k = a[k]; q.o.gec = min(1, q.r); }); }
      B = { r: min(W * .34, H * .3), t0: performance.now(), ac: 1.25 }; faz = 'top'; root.classList.add('topta'); OYUN.forEach(o => { if (!o.hdf) o.el.style.visibility = 'hidden'; }); const kr = document.createElement('div'); kr.className = 'pk-kr'; kr.style.cssText = `width:${B.r * 1.94}px;height:${B.r * 1.94}px`; rf.prepend(kr); B.kr = kr; kos();
    }
    function topKare(t) {
      let s = (t - B.t0) / 1000; if (atla && s < B.ac) { B.t0 -= (B.ac - s) * 1000; s = B.ac; } const g = min(1, s / 1.05), gir = 1 - (1 - g) ** 3, donme = -(1 - gir) * 7.5 - .35 * max(0, s - .9), bx = W / 2 - (1 - gir) * (W / 2 + B.r * 1.4), by = H / 2 - abs(sin(min(1, g * 1.15) * PI * 1.5)) * H * .1 * (1 - g), cb = cos(donme), sb = sin(donme), eg = .32, ce = cos(eg), se = sin(eg), ku = min(1, B.r * .62 / w); let kalan = 0;
      const ka = sik((s - B.ac) / .34, 0, 1); B.kr.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px) translate(-50%,-50%) scale(${(1 - ka * .5).toFixed(3)})`; B.kr.style.opacity = 1 - ka;
      if (ka > 0 && !B.acti) { B.acti = true; root.classList.add('aciliyor'); }
      for (const o of OYUN) {
        if (!o.hdf) continue; let { x, y, z } = o.k; [x, z] = [x * cb + z * sb, -x * sb + z * cb]; [y, z] = [y * ce - z * se, y * se + z * ce]; [x, y] = [x * cos(.3) - y * sin(.3), x * sin(.3) + y * cos(.3)];
        const u = sik((s - B.ac - o.gec * .3 - (1 - o.k.z) * .05) / .82, 0, 1); if (u < 1) kalan++; const e = u < 1 ? 1 - (1 - u) ** 4 : 1, sek = sin(u * PI) * (1 - u) * .22;
        const hx = OX + o.hdf.x * (kay ? 1 : .985), hy = OY + o.hdf.y * (kay ? 1 : .985) - (kay ? rf.scrollTop : 0), px = ara(bx + x * B.r, hx, e), py = ara(by + y * B.r, hy, e) - sin(u * PI) * H * .05, nx = x * (1 - e), ny = y * (1 - e), nz = ara(z, 1, min(1, e * 1.6)), nl = hypot(nx, ny, nz) || 1, ac_ = acos(sik(nz / nl, -1, 1)), q = hypot(nx, ny) || 1;
        const gz = u > .02 || z > .06; o.el.style.visibility = gz ? '' : 'hidden'; o.el.style.zIndex = u > 0 ? 5 : round(z * 4); o.l.x = u > 0 && u < 1 ? max(0, sin(min(1, u * 1.25) * PI)) * .95 : (z > .2 && u === 0 ? max(0, sin(s * 9 + o.sira * 1.7) - .72) * 2.2 : 0); o.el.style.setProperty('--n', sik((u - .28) / .4, 0, 1).toFixed(2));
        o.isik.style.opacity = (max(0, (-.5 * nx - .62 * ny + .6 * nz) / nl) ** 2.2 * .3 * (1 - e)).toFixed(3); // topa sol üstten vuran ışık
        yaz(o, `translate3d(${px.toFixed(1)}px,${(py + (kay ? rf.scrollTop : 0)).toFixed(1)}px,0) perspective(1000px) rotate3d(${(-ny / q).toFixed(3)},${(nx / q).toFixed(3)},0,${ac_.toFixed(3)}rad) scale(${(ara(ku, 1, e) + sek).toFixed(3)})`, +min(1, o.l.x).toFixed(2));
      }
      if (kalan) return void (dongu = requestAnimationFrame(kare)); bitir();
    }
    function bitir() { faz = 'oyun'; B.kr.remove(); root.classList.remove('topta', 'aciliyor'); OYUN.forEach(o => { o.l.x = 0; o.el.style.zIndex = ''; o.el.style.removeProperty('--n'); if (o.hdf) o.el.style.visibility = ''; o.son = ''; }); dokunus = performance.now() - 3000; kos(); }

    // üç boyutlu motor boşta indirilir ki başlangıç ekranı beklemesin; telefonda ancak oyun seçilince
    if (innerWidth > 760 && !(window.Studio && Studio.preview)) setTimeout(() => canli() && (window.requestIdleCallback || setTimeout)(() => Akis.motor()), 3500);
    c.mountStudio($('#theme')); if (window.renderAcct) window.renderAcct();
    let gordu = true; try { gordu = !!sessionStorage.getItem('introShown'); sessionStorage.setItem('introShown', '1'); } catch (e) {}
    olc(true); anlat(null); if (!gordu && !AZ && !(window.Studio && Studio.preview)) { root.classList.add('topta'); const l = [...ig.querySelectorAll('img')].slice(0, 12), b = Promise.all(l.map(i => i.complete || new Promise(r => { i.onload = i.onerror = r; }))); Promise.race([b, bek(900)]).then(() => { if (canli()) { olc(true); topKur(); } kok.classList.remove('ilk'); }); } else kok.classList.remove('ilk');
    if (kay && kayma) rf.scrollTop = kayma;
    // oyundan dönünce parça son bir kez yanar, ışığı komşularına yayılır
    if (donus && M.get(Petek.son)) { const o = M.get(Petek.son); o.l.x = 1; o.s.x = 1.08; if (!AZ) setTimeout(() => canli() && dalga(o, .5), 260); kos(); }
    const ro = new ResizeObserver(() => { if (!canli()) return ro.disconnect(); if (root.clientWidth === W && root.clientHeight === H) return; if (faz === 'top') bitir(); olc(true); }); ro.observe(root);
    document.fonts && document.fonts.ready.then(() => { if (canli() && faz !== 'top') olc(true); });
    addEventListener('fe-auth', function f() { if (!canli()) return removeEventListener('fe-auth', f); setTimeout(() => canli() && faz !== 'top' && olc(true), 60); });
  }

  /* ---------------- başlangıç ekranındaki nesne: önce durağan resim, üç boyutlu motor (uc/) hazır olunca aynı modelin kendisi ---------------- */
  function tabla(cv) {
    let ad = null, uc = null, im = null;
    return {
      sec(a) { ad = a; im = new Image(); im.onload = () => { if (uc) return; cv.width = cv.height = 384; cv.getContext('2d').drawImage(im, 0, 0, 384, 384); }; im.src = Sahne.kucuk(a); Akis.motor().then(g => { if (g.resim || !cv.isConnected || ad !== a) return; g.hazirla(a); return Promise.resolve(g.derle(a)).then(() => { const t = Akis.tabla(cv); if (t) { t.sec(a); uc = t; } }); }).catch(() => {}); },
      ciz(y) { if (uc) uc.ciz(y); },
    };
  }
  return { acik, home, tabla, ALTIGEN, son: null };
})();
window.Petek = Petek;
