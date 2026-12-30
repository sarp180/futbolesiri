// Akış: sitenin sade tasarımı (Tasarım Stüdyosu'ndan seçilir, html[data-sahne="akis"]). İç ekranlar Sahne'yle ortak, renkleri daha açık.
//   Giriş: solda sitenin adı, altında kaleye kaydırılan top; sağda oyunların üç boyutlu modelleri çapraz akar.
//   Top kaydırıldıkça modeller topun içine çekilir (geri kaydırınca geri çıkar), gol olunca top ortada patlar ve oyunlar yerlerine dağılır.
//   Oyunlar: düz bir ızgara. Nesnelerin durağan resmi bir kere çizilir; üstüne gelinen ya da basılan nesne canlanır, kimse dokunmuyorsa hiçbir şey çizilmez.
// Üç boyut uc/ klasöründe (three.js) ve yalnız bu tasarımda iner. WebGL yoksa aynı akış nesne/ klasöründeki hazır resimlerle oynar.
const Akis = (() => {
  const kok = document.documentElement, acik = () => kok.dataset.sahne === 'akis', { sin, cos, PI, min, max, abs, hypot, exp } = Math;
  const sik = (v, a, b) => max(a, min(b, v)), ara = (a, b, t) => a + (b - a) * t, yum = t => t * t * (3 - 2 * t), cik = t => 1 - (1 - t) ** 3;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const kutu = e => { const r = e && e.getBoundingClientRect(); return r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width } : null; };
  // Yay: hedefi değişse de o anki hızından sürer. tepki saniye, sonum 1 = sekmez
  const yay = (x, tepki = .4, sonum = 1) => ({ x, v: 0, h: x, tepki, sonum, adim(dt) { const w = 2 * PI / this.tepki; for (let n = Math.ceil(dt / .008), d = dt / n; n--;) { this.v += (-2 * this.sonum * w * this.v - w * w * (this.x - this.h)) * d; this.x += this.v * d; } return this.x; }, durdu(e = .002) { return abs(this.x - this.h) < e && abs(this.v) < e * 8; } });
  // Akıştaki sıra: ilk görünenler başta
  const SIRA = 'kedi kasa map bomb penguen food four smile pin timer eye gavel kule bolt cards podyum orbit rope sort blok target klon shield bilek yakin react search cal scale cakmak link boya mark ters pen grid ask aci odd'.split(' ');

  /* ---------------- motor ---------------- */
  let G = null, soz = null;
  const agir = () => { try { return sessionStorage.getItem('fe.uc') === '0'; } catch (e) { return false; } }; // bu makine üç boyutluyu kaldırmadı
  function motor() { return soz = soz || (agir() ? Promise.reject() : import('./uc/cizim.js?v=20261230b').then(m => m.ac())).catch(() => resimle()).then(g => { G = g; return g; }); }
  // WebGL yoksa ya da ekran kartı yetmiyorsa: aynı arayüz, hazır resimlerle
  function resimle() {
    const k = document.createElement('div'), h = [], im = {}, al = ad => im[ad] || (im[ad] = Object.assign(new Image(), { src: `nesne/i-${ad}.webp` }));
    return { tuval: k, resim: true, durus: () => [0, 0], boyut() {}, hazirla: al, hazir: ad => !!im[ad] && im[ad].complete && im[ad].naturalWidth > 0, derle: async () => {}, hafiflet: () => false,
      ciz(l) { l.forEach((o, i) => { const e = h[i] || (h[i] = k.appendChild(new Image())); if (e.dataset.a !== o.ad) { e.dataset.a = o.ad; e.src = al(o.ad).src; } const s = o.s * 1.24; e.style.cssText = `width:${s}px;height:${s}px;z-index:${Math.round((o.z || 0) + 500)};transform:translate(${o.x - s / 2}px,${o.y - s / 2}px) rotate(${-(o.rz || 0)}rad)`; }); h.slice(l.length).forEach(e => { e.style.display = 'none'; }); },
      foto(ad, c, { px }) { c.width = c.height = px; c.getContext('2d').drawImage(al(ad), 0, 0, px, px); } };
  }

  /* ---------------- sayfa ---------------- */
  let gecti = false, bol = 'hep', kayma = 0, sayfa = null; // gecti: girişten bir kere geçildi, oyundan dönünce tekrar sorulmaz
  const fotolar = new Map(); // simge → { c: tuval, px }
  const KALE = '<svg viewBox="0 0 96 72" fill="none" stroke="#fff" aria-hidden="true"><path d="M15 6v63M27 6v63M39 6v63M51 6v63M63 6v63M75 6v63M87 6v63M5 17h86M5 29h86M5 41h86M5 53h86" stroke-width="1.6" opacity=".5"/><path d="M4 72V4h88v68" stroke-width="6" stroke-linejoin="round"/></svg>';

  function home(app, c) {
    const donus = kutu(app.querySelector('.sx .s-ob')), AZ = Sahne.durgun(), hep = new Map(c.games.concat(c.explore).map(g => [g.icon, g]));
    const OYUN = Object.keys(Sahne.RENK).filter(i => hep.has(i)).map(i => ({ i, g: hep.get(i), t: hep.get(i).title, k: hep.get(i).kisa || hep.get(i).desc, b: Art.group(i) })), M = new Map(OYUN.map(o => [o.i, o]));
    if (c.bolum) gecti = true; Sahne.renk(null);
    app.innerHTML = `<div class="home lay-akis${gecti ? '' : ' giris'}">
      <section class="ak-o"${gecti ? '' : ' inert'}>
        <header class="s-hd"><button class="s-lg" type="button" aria-label="Futbol Esiri, girişe dön"><i class="ak-lt"><img src="nesne/i-top.webp" alt=""></i><span>Futbol <b>Esiri</b></span></button>
          <button class="s-l" type="button" data-ne>Rastgele oyun</button><button class="s-l" type="button" data-lb>Sıralama</button>
          <div class="nav-r"><button class="theme-btn s-kp" type="button" data-lb aria-label="Sıralama" title="Sıralama">${Sahne.KUPA}</button><button class="theme-btn" id="theme" type="button"></button><div class="acct" id="acct">${window.Studio && Studio.preview ? '<button class="big ghost sm" type="button" tabindex="-1">Giriş yap</button>' : ''}</div></div></header>
        <main class="ak-r"><nav class="ak-b" aria-label="Bölümler">${Object.entries(Sahne.BASLIK).map(([k, t]) => `<button type="button" data-b="${k}">${t}</button>`).join('')}${Sahne.SIRA_TUS}</nav><div class="ak-i">${OYUN.map(o => `<button class="ak-n" type="button" data-i="${o.i}" aria-label="${esc(o.t)}: ${esc(o.k)}"><i></i><b>${esc(o.t)}</b></button>`).join('')}</div></main>
      </section>
      <section class="ak-g"${gecti ? ' hidden' : ''}><div class="ak-y"><h1>Futbol<br>Esiri</h1><p>${OYUN.length} oyun. Aynı ekranda iki kişi ya da çevrimiçi.</p>
        <div class="ak-k" role="slider" tabindex="0" aria-label="Oyunlara geçmek için topu kaleye kaydır" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span>Kaleye kaydır</span><i class="ak-iz"></i><em class="ak-kl">${KALE}</em><i class="ak-tp"><img src="nesne/i-top.webp" alt="" draggable="false"></i></div></div></section>
      <div class="ak-gl" aria-hidden="true"></div></div>`;
    const root = app.firstElementChild, $ = s => root.querySelector(s), canli = () => root.isConnected, S = sayfa = {}, gl = $('.ak-gl'), giris = $('.ak-g'), oyunlar = $('.ak-o'), iz = $('.ak-iz'), tus = $('.ak-k'), rf = $('.ak-r'), ig = $('.ak-i'), bl = $('.ak-b');
    OYUN.forEach(o => { o.el = root.querySelector(`[data-i="${o.i}"]`); o.im = o.el.firstChild; });
    let faz = gecti ? 'oyun' : 'giris', W = 1, H = 1, Y = {}, T = {}, im = 100, son = 0, akan = 0, doldu = 0, t0 = 0, dokunus = performance.now(), dongu = 0;
    const p = yay(0, .42, .86), nabiz = yay(1, .32, .5), yutulan = new Set(), oynak = new Map();

    /* ölçüler */
    function olc() {
      W = root.clientWidth; H = root.clientHeight; const dik = H > W * 1.05, r = tus.getBoundingClientRect(), u = dik ? min(W * .4, H * .2) : min(W * .172, H * .325), a = (dik ? 46 : 57) * PI / 180, en = u * 1.12;
      // yatay ekranda üç şerit sağda; dik ekranda iki şerit, sağ üstten gelip tuşun üstünde soldan çıkar
      Y = { dik, n: dik ? 2 : 3, u, dx: -cos(a), dy: sin(a), ara: u * 1.27, en, cx: W * .795, cy: H * .5, pay: hypot(W, H) * .5 + u }; if (dik) {
        // üst şerit yazının sağ alt köşesine değmeden geçer
        let c = 0; root.querySelectorAll('.ak-y>:is(h1,p)').forEach(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); c = max(c, q.right * sin(a) + q.bottom * cos(a)); });
        Y.alt = r.top; Y.cx = W * .5; Y.cy = (c + u * .66 - sin(a) * W * .5) / cos(a);
      }
      const pay = r.height * .09, b = r.height - pay * 2; T = { x: r.left + pay + b / 2, y: r.top + r.height / 2, b, yol: r.width - b - pay * 2, w: r.width };
      root.style.setProperty('--yol', T.yol + 'px'); if (G) G.boyut(W, H); diz();
    }
    // Izgara: ekrana göre sütun sayısı; seçilen bölümde az oyun varsa nesneler büyür
    const olanlar = () => OYUN.filter(o => Sahne.bolumde(o.b, bol));
    function diz() {
      const l = olanlar(), tel = W <= 760, n = l.length, w = ig.clientWidth || W, yk = rf.clientHeight - parseFloat(getComputedStyle(rf).paddingTop) - bl.offsetHeight - 30, yaz = tel ? 13.5 : sik(W * .0098, 15, 22), ad = yaz * 2.35 + 26; let s = 0, im2 = 0;
      // hepsi ekrana sığıyorsa nesnelerin en büyük olduğu dizilişi seç; sığmıyorsa rahat bir sütun sayısıyla aşağı kaydır
      for (let k = tel ? 2 : 3; k <= (tel ? 3 : 13); k++) { const g = w / k, b = min(g * .74, yk / Math.ceil(n / k) - ad, tel ? 150 : W * (n < 7 ? .165 : .13)); if (b >= im2 && b >= (tel ? 84 : 92) && g >= yaz * 8.4) { im2 = b; s = k; } }
      if (!s) { s = max(tel ? 3 : 4, Math.floor(w / (tel ? 150 : H < 500 ? 122 : 172))); im2 = min(w / s * .72, 190); } im = Math.round(im2); const r = Math.ceil(n / s), sira = max(im + ad, min(yk / r, (im + ad) * 1.22));
      ig.style.cssText = `--sut:${s};--en:${Math.floor(min(w / s, max(im * 1.8, yaz * 9.5)))}px;--boy:${Math.floor(yk)}px;--im:${im}px;--yz:${yaz}px;--sira:${Math.floor(sira)}px`;
      OYUN.forEach(o => { o.el.hidden = !l.includes(o); }); bl.querySelectorAll('[data-b]').forEach(b => { b.classList.toggle('on', b.dataset.b === bol); b.setAttribute('aria-pressed', b.dataset.b === bol); });
      const px = Math.round(im * 1.24 * 2); OYUN.forEach(o => { const f = fotolar.get(o.i); o.foto = !!f && f.px >= px * .8; o.px = px; if (f && f.c.parentNode !== o.im) o.im.replaceChildren(f.c); }); kos();
    }

    /* çizim döngüsü: iş varken döner */
    const kos = () => { if (!dongu && canli()) { son = performance.now(); dongu = requestAnimationFrame(kare); } };
    let sureler = []; // son karelerin süreleri
    function kare(t) {
      dongu = 0; if (!canli() || sayfa !== S) return; const ham = min(1, max(.001, (t - son) / 1000)), dt = min(.05, ham); son = t; if (!G) return;
      // modeller sırayla kurulur: kare başına en çok 10 ms
      const b = performance.now(); let kaldi = false; for (const i of SIRA_) if (!G.hazir(i)) { if (performance.now() - b > 10) { kaldi = true; break; } G.hazirla(i); if (!G.hazir(i)) kaldi = true; }
      // durağan resimler: girişte kareye bir, oyun sayfasında dört
      let n = faz === 'oyun' ? 4 : faz === 'giris' && doldu > 1.6 ? 1 : 0; for (const o of OYUN) { if (o.foto || o.el.hidden && faz !== 'oyun') continue; if (!G.hazir(o.i)) continue; if (n-- <= 0) { kaldi = true; break; } cek(o); }
      const l = []; if (faz === 'giris') girisKare(dt, t, l); else if (faz === 'patla') patlaKare(t, l); canliKare(dt, l); G.ciz(l);
      if (faz === 'giris' && doldu > .6 && !document.hidden && !G.resim) {
        // ortancaya bakılır: tarayıcı arka plandaki sayfayı durdurunca oluşan uzun boşluklar makineyi zayıf göstermez
        if (ham > .7) sureler = []; else sureler.push(ham);
        if (sureler.length >= 40 || sureler.length >= 12 && sureler.reduce((x, y) => x + y) > 2) { const o = sureler.sort((x, y) => x - y)[sureler.length >> 1], bos = !S.tut && !p.h; sureler = []; if (o > .1 && bos || !kaldi && o > .026 && !G.hafiflet() && o > .045 && bos) yedek(); }
      }
      if (faz === 'patla' || faz === 'giris' && !(AZ && !kaldi && p.durdu() && !S.tut) || oynak.size || kaldi) dongu = requestAnimationFrame(kare);
    }
    // ayarlar kısıldığı halde akmıyorsa hazır resimlere geç
    function yedek() { try { sessionStorage.setItem('fe.uc', '0'); } catch (e) {} G.birak(); G = resimle(); soz = Promise.resolve(G); fotolar.clear(); OYUN.forEach(o => { o.foto = false; }); gl.replaceChildren(G.tuval); G.boyut(W, H); const i = new Image(); i.src = 'nesne/i-top.webp'; i.alt = ''; $('.ak-lt').replaceChildren(i); }
    function cek(o) { let f = fotolar.get(o.i); if (!f) fotolar.set(o.i, f = { c: document.createElement('canvas') }); G.foto(o.i, f.c, { px: o.px }); f.px = o.px; f.u = null; o.foto = true; if (f.c.parentNode !== o.im) o.im.replaceChildren(f.c); if (faz === 'oyun') o.el.classList.add('var'); }
    const SIRA_ = ['top', ...SIRA.filter(i => M.has(i)), ...OYUN.map(o => o.i).filter(i => !SIRA.includes(i))], AKAN = SIRA_.slice(1).map((i, n) => ({ i, n, f: n * 2.4 }));

    /* giriş: çapraz akış ve topa çekilme */
    function akisYeri(o, t) {
      const l = o.n % Y.n, boyL = Math.ceil(AKAN.length / Y.n) * Y.ara, hiz = [.92, 1.12, 1][l], kay = [.5, 0, .28][l]; let s = (1.55 - (o.n / Y.n | 0) + kay) * Y.ara + akan * hiz + dolus() * (1 + l * .12); s = ((s - Y.pay) % boyL + boyL) % boyL - boyL + Y.pay;
      const m = (Y.dik ? l : l - 1) * Y.en, d = G.durus(o.i), kk = AZ ? 0 : 1;
      const y = Y.cy + Y.dy * s - Y.dx * m, ku = Y.dik ? sik((Y.alt - y - Y.u * .2) / (Y.u * .42), 0, 1) : 1; // dik ekranda tuşa varınca küçülüp kaybolur, tuşu örtmez
      return { ad: o.i, x: Y.cx + Y.dx * s + Y.dy * m, y, s: Y.u * [.94, 1.06, .9][l] * ku * (2 - ku), rx: d[0] + .1 * sin(t * .55 + o.f * 1.3) * kk, ry: d[1] + .5 * sin(t * .45 + o.f) * kk, rz: .1 * sin(t * .4 + o.f * .7) * kk, z: [0, 90, 30][l], g: .3 };
    }
    // açılışta akış hızlı dolar, sonra yavaşlar
    const dolus = () => AZ ? 0 : -((1 - min(1, doldu / 1.7)) ** 4) * hypot(W, H) * 1.05;
    const gorunur = q => q && q.s > 2 && q.x > -q.s * .8 && q.x < W + q.s * .8 && q.y > -q.s * .8 && q.y < H + q.s * .8;
    function girisKare(dt, t, l) {
      const hz = AKAN.filter(o => G.hazir(o.i)).length; if (hz >= min(12, AKAN.length) || doldu) { if (!doldu) { root.classList.add('geldi'); } doldu += dt; if (AZ) doldu = 9; }
      if (!S.tut) p.adim(dt); if (!S.tut && p.h === 1 && p.x > .985) return gol(t, l);
      if (!AZ && !S.tut && !p.h && t - dokunus > 5200 && p.durdu()) { dokunus = t - 900; p.v = .62; } // unutulduysa top kendini hatırlatır
      const q = sik(p.x, 0, 1); akan += AZ ? 0 : dt * Y.u * .2 * (1 - q); nabiz.adim(dt); ucu(); if (doldu) akisList(t / 1000, q, l);
      l.push({ ad: 'top', x: T.x + p.x * T.yol, y: T.y, s: T.b * nabiz.x, rx: .2, ry: -.4, rz: -p.x * T.yol / (T.b / 2), z: 420 });
    }
    function akisList(t, q, l) {
      const kx = T.x + p.x * T.yol, ky = T.y, uz = hypot(W, H);
      for (const o of AKAN) {
        if (!G.hazir(o.i)) continue; const a = akisYeri(o, t); if (!gorunur(a)) { yutulan.delete(o.i); continue; }
        if (q > .015 && !AZ) {
          const dx = a.x - kx, dy = a.y - ky, r = hypot(dx, dy), e0 = sik((q - .03 - r / uz * .5) / .56, 0, 1), e = e0 ** 2.1;
          if (e0 >= 1) { if (!yutulan.has(o.i)) { yutulan.add(o.i); nabiz.v += 2.6; } continue; } yutulan.delete(o.i);
          const ac = Math.atan2(dy, dx) + e * sik(-dy / (r + 1) * 1.7, -1, 1) * .8, // yukarıdakiler aşağı, aşağıdakiler yukarı kıvrılıp tuşun hizasından girer
            rr = r * (1 - e); Object.assign(a, { x: kx + cos(ac) * rr, y: ky + sin(ac) * rr, s: a.s * ara(1, .1, e ** .85), rz: a.rz + e * 2.6, ry: a.ry + e * 2, k: sin(PI * min(1, e * 1.1)) * .55, ka: -ac, z: a.z + e * 260, g: a.g * (1 - e) });
        }
        l.push(a);
      }
    }
    let ucP = -1; const ucu = () => { if (abs(p.x - ucP) < .0004) return; ucP = p.x; tus.style.setProperty('--p', p.x.toFixed(4)); tus.setAttribute('aria-valuenow', Math.round(sik(p.x, 0, 1) * 100)); };

    /* kaydırma: top parmağın altında kalır, bırakınca hızıyla devam eder */
    tus.onpointerdown = e => { if (faz !== 'giris' || S.tut || e.button) return; dokunus = performance.now(); tus.setPointerCapture(e.pointerId); S.tut = { id: e.pointerId, x0: e.clientX, p0: p.x, iz: [[performance.now(), e.clientX]], o: 0 }; p.v = 0; tus.classList.add('tut'); kos(); };
    tus.onpointermove = e => {
      const k = S.tut; if (!k || k.id !== e.pointerId) return; const u = e.clientX - k.x0; k.o = max(k.o, abs(u)); k.iz.push([performance.now(), e.clientX]); while (k.iz.length > 2 && performance.now() - k.iz[0][0] > 90) k.iz.shift();
      let x = k.p0 * T.yol + u; const bant = o => o * T.yol * .3 / (T.yol + .55 * abs(o)); if (x < 0) x = bant(x); p.x = min(1, x / T.yol); if (p.x >= .985) { birak(true); }
    };
    const birak = (evet, tik) => {
      const k = S.tut; if (!k) return; S.tut = null; tus.classList.remove('tut'); dokunus = performance.now(); const a = k.iz[0], b = k.iz[k.iz.length - 1], v = b[0] - a[0] > 8 && performance.now() - b[0] < 80 ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;
      p.v = v / T.yol; p.h = evet || p.x + v / 1000 * .99 / .01 / T.yol > .62 ? 1 : 0; if (tik && k.o < 8) { p.h = 0; p.v = AZ ? 0 : 2.1; tus.classList.remove('salla'); void tus.offsetWidth; tus.classList.add('salla'); } kos();
    };
    tus.onpointerup = () => birak(false, true); tus.onpointercancel = () => birak(false);
    tus.onkeydown = e => { if (['Enter', ' ', 'ArrowRight', 'End'].includes(e.key) && faz === 'giris') { e.preventDefault(); p.h = 1; p.v = 1.2; kos(); } };

    /* gol: top ortaya sıçrar, patlar, oyunlar yerlerine uçar */
    let uc = [], P = {};
    function gol(t, l) {
      faz = 'patla'; gecti = true; t0 = t; root.classList.add('gol'); navigator.vibrate && navigator.vibrate(18); p.x = 1; ucu(); oyunlar.inert = false; giris.inert = true; if (AZ || document.hidden) return bitir();
      P = { cx: W / 2, cy: H * .5, kx: T.x + T.yol, ky: T.y, B: min(W, H) * .27, tb: .5, lg: kutu($('.ak-lt')) }; const R = hypot(W, H) / 2, g = rf.getBoundingClientRect();
      uc = OYUN.filter(o => { if (o.el.hidden) return false; const k = kutu(o.im); if (!k || k.y - im > H || !G.hazir(o.i) || !o.foto) { if (o.foto) o.el.classList.add('var'); return false; } o.y = { x: k.x, y: k.y }; return true; }).map(o => { const d = hypot(o.y.x - P.cx, o.y.y - P.cy) / R, z = Math.random; return { o, bas: P.tb + d * .13 + z() * .09, sure: .74 + d * .3, tepe: H * (.1 + z() * .14), rz: (z() - .5) * 7, ry: (z() - .5) * 9, bt: 0 }; });
      patlaKare(t, l);
    }
    function patlaKare(t, l) {
      const s = (t - t0) / 1000; if (s < P.tb) {
        const u = s / P.tb, e = yum(min(1, u * 1.08)), w = u > .8 ? (u - .8) / .2 : 0; l.push({ ad: 'top', x: ara(P.kx, P.cx, e), y: ara(P.ky, P.cy, e) - sin(PI * e) * H * .16, s: ara(T.b, P.B, yum(u)) * (1 - w * .2), rx: .2, ry: -.4 + u * 3, rz: -T.yol / (T.b / 2) - u * 5, z: 420, g: .3 * u }); return;
      }
      if (!S.acildi) { S.acildi = true; root.classList.add('acil'); root.style.setProperty('--r', hypot(W, H) / 2 + 40 + 'px'); }
      let kalan = 0; for (const f of uc) {
        const u = (s - f.bas) / f.sure, k = f.o.y, d = G.durus(f.o.i); if (f.bt) continue; kalan++; if (u <= 0) continue;
        if (u >= 1) { const q = (s - f.bas - f.sure); if (!f.yz) { f.yz = 1; f.o.el.classList.add('indi'); } if (q > .42) { f.bt = 1; f.o.el.classList.add('var'); continue; } l.push({ ad: f.o.i, x: k.x, y: k.y, s: im, rx: d[0], ry: d[1], k: -.17 * exp(-9 * q) * cos(20 * q), ka: PI / 2, z: 20 }); continue; }
        const e = cik(u), b = u < .3 ? ara(.15, 1.6, cik(u / .3)) : ara(1.6, 1, yum((u - .3) / .7)); l.push({ ad: f.o.i, x: ara(P.cx, k.x, e), y: ara(P.cy, k.y, e) - 4 * u * (1 - u) * f.tepe, s: im * b, rx: d[0], ry: d[1] + (1 - e) * f.ry, rz: (1 - e) * f.rz, z: 60 + sin(PI * u) * 260, g: .22 * (1 - u) });
      }
      const u = (s - P.tb) / .78; if (u < 1 && P.lg) { const e = yum(u), i = u < .12 ? 1 + sin(u / .12 * PI) * .35 : 1; l.push({ ad: 'top', x: ara(P.cx, P.lg.x, e), y: ara(P.cy, P.lg.y, e) - sin(PI * u) * H * .1, s: ara(P.B * .8, P.lg.s * .86, yum(min(1, u * 1.15))) * i, rx: .2, ry: -.4 + (1 - e) * 4, rz: (1 - e) * 6, z: 420 }); } else root.classList.add('ak-var');
      if (!kalan && u >= 1) bitir();
    }
    function bitir() { faz = 'oyun'; uc = []; giris.hidden = true; root.classList.remove('giris', 'gol', 'acil'); root.classList.add('ak-var'); OYUN.forEach(o => { if (o.foto) o.el.classList.add('var'); }); kos(); }
    root.addEventListener('pointerdown', e => { dokunus = performance.now(); S.rast = 0; if (faz === 'patla') { e.preventDefault(); bitir(); G && G.ciz([]); } }, true);
    function basaDon() { if (faz !== 'oyun') return; S.acildi = false; oynak.clear(); OYUN.forEach(o => o.el.classList.remove('canli', 'var', 'indi')); p.x = p.v = p.h = 0; yutulan.clear(); doldu = 0; gecti = false; giris.hidden = false; giris.inert = false; oyunlar.inert = true; root.classList.remove('ak-var', 'geldi'); root.classList.add('giris'); faz = 'giris'; dokunus = performance.now(); olc(); }

    /* oyun sayfası: üstüne gelinen nesne canlanır, imlece döner */
    function canlan(o, a = {}) {
      if (!G || AZ || faz !== 'oyun' || !o.foto) return; let k = oynak.get(o.i); const d = G.durus(o.i);
      if (!k) { k = { o, d, ry: yay(d[1], .5, .7), rx: yay(d[0], .5, .8), b: yay(1, .34, .62), x: yay(0, .5, .86), y: yay(0, .5, .86) }; oynak.set(o.i, k); o.el.classList.add('canli'); } Object.assign(k, { bitti: false }, a); kos(); return k;
    }
    const sakin = o => { const k = oynak.get(o.i); if (k) { k.bitti = true; k.b.h = 1; k.ry.h = k.d[1]; k.rx.h = k.d[0]; kos(); } };
    function canliKare(dt, l) {
      for (const [i, k] of oynak) { const y = kutu(k.o.im); for (const s of [k.ry, k.rx, k.b, k.x, k.y]) s.adim(dt); if (!y || k.bitti && k.b.durdu(.004) && k.ry.durdu(.01) && k.rx.durdu(.01) && k.x.durdu(.4) && k.y.durdu(.4)) { oynak.delete(i); k.o.el.classList.remove('canli'); continue; } l.push({ ad: i, x: y.x + k.x.x, y: y.y + k.y.x, s: im * k.b.x, rx: k.rx.x, ry: k.ry.x, z: 60 }); }
    }
    OYUN.forEach(o => {
      const e = o.el, don = ev => { const k = canlan(o); if (!k) return; const r = o.im.getBoundingClientRect(); k.ry.h = k.d[1] + sik((ev.clientX - r.left) / r.width - .5, -.7, .7) * 1.5; k.rx.h = k.d[0] + sik((ev.clientY - r.top) / r.height - .5, -.7, .7) * .6; if (!k.bas) k.b.h = 1.16; };
      e.onpointerenter = ev => { if (ev.pointerType === 'mouse') don(ev); }; e.onpointermove = ev => { if (ev.pointerType === 'mouse') don(ev); };
      e.onpointerdown = ev => { const k = canlan(o, { bas: true }); if (k) { k.b.h = .9; if (ev.pointerType !== 'mouse') k.ry.h = k.d[1] + .55; } };
      e.onpointerup = () => { const k = oynak.get(o.i); if (k) { k.bas = false; k.b.h = 1.16; } }; e.onpointerleave = e.onpointercancel = () => { const k = oynak.get(o.i); if (k) k.bas = false; sakin(o); };
      e.onclick = () => ac(o);
    });
    function ac(o) { const k = kutu(o.im); kayma = rf.scrollTop; if (k) Sahne.birak({ x: k.x, y: k.y, s: k.s * 1.24 }); c.open(o.g); }
    // bölüm değişince nesneler yeni yerlerine kayar
    bl.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b || b.dataset.b === bol) return; const eski = new Map(OYUN.filter(o => !o.el.hidden).map(o => [o, kutu(o.im)])); bol = b.dataset.b; rf.scrollTop = 0; diz(); bl.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - bl.clientWidth / 2, behavior: AZ ? 'auto' : 'smooth' }); if (AZ) return;
      OYUN.forEach(o => { if (o.el.hidden) return; o.el.getAnimations().forEach(a => a.cancel()); const y = kutu(o.im), v = eski.get(o); if (!y || y.y - y.s > H) return; if (v) o.el.animate([{ transform: `translate(${v.x - y.x}px,${v.y - y.y}px) scale(${v.s / y.s})` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' }); else o.el.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); });
    };
    // rastgele: nesneler sırayla zıplar, sonuncusu açılır; ekrana dokunmak vazgeçirir
    $('[data-ne]').onclick = async () => {
      const l = olanlar(), o = l[Math.random() * l.length | 0], no = S.rast = Math.random(), bek = ms => new Promise(r => setTimeout(r, ms)); if (!AZ) for (let n = 0; n < 9; n++) { const h = l[Math.random() * l.length | 0], k = canlan(h); if (k) { k.b.v = 5; k.ry.v = 9; } sakin(h); await bek(50 + n * n * 3); if (S.rast !== no || !canli()) return; }
      o.el.scrollIntoView({ block: 'center', behavior: AZ ? 'auto' : 'smooth' }); const k = canlan(o); if (k) { k.b.h = 1.3; k.ry.v = 12; } await bek(AZ ? 0 : 620); if (S.rast === no && canli()) ac(o);
    };
    root.querySelectorAll('[data-lb]').forEach(b => { b.onclick = () => window.Social && Social.leaderboard(); }); $('.s-lg').onclick = basaDon; $('.s-lg').ondragstart = e => e.preventDefault();

    c.mountStudio($('#theme')); if (window.renderAcct) window.renderAcct(); kok.classList.remove('ilk');
    const ro = new ResizeObserver(() => { if (!canli()) return ro.disconnect(); if (faz === 'patla') bitir(); olc(); }); ro.observe(root); ro.observe($('.ak-y')); olc(); if (faz === 'oyun') { rf.scrollTop = kayma; root.classList.add('ak-var'); OYUN.forEach(o => { if (o.foto) o.el.classList.add('var'); }); }
    motor().then(async g => {
      if (!canli() || sayfa !== S) return; gl.replaceChildren(g.tuval); g.boyut(W, H); g.hazirla('top'); await g.derle('top'); if (!canli() || sayfa !== S) return; root.classList.add('hazir');
      { const c2 = document.createElement('canvas'); if (g.hazir('top')) { g.foto('top', c2, { px: 120, pay: 1.06 }); g.ciz([]); $('.ak-lt').replaceChildren(c2); } }
      const d = donus && faz === 'oyun' && app.dataset.sonAkis && M.get(app.dataset.sonAkis); kos();
      if (d && !d.el.hidden) { const y = kutu(d.im), k = y && y.y < H + im && canlan(d, { bitti: true }); if (k) { k.x.x = donus.x - y.x; k.y.x = donus.y - y.y; k.b.x = donus.s / 1.24 / im; } }
    });
    document.fonts && document.fonts.ready.then(() => { if (canli() && faz !== 'patla') olc(); });
  }

  /* ---------------- başlangıç ekranındaki nesne: aynı model, küçük tuvalde ---------------- */
  // sahne.js'teki tabla() ile aynı arayüz; motor yoksa null döner ve hazır resimler kullanılır
  function tabla(cv) { if (!(acik() || Petek.acik()) || !G || G.resim) return null; let i = null, son = null, px = 0; return { sec(a) { i = a; son = null; app.dataset.sonAkis = a; G.hazirla(a); }, ciz(y) { const k = Math.round(sik((cv.clientWidth || 400) * min(2, devicePixelRatio || 1), 200, 900)); if (son !== null && abs(y - son) < .002 && k === px) return; son = y; px = k; const d = G.durus(i); G.foto(i, cv, { px: k, ry: y * 1.15 + (i === 'aci' ? .38 : 0) * 1.15, rx: d[0] }); } }; }
  // oyun içi başlıktaki küçük resim: çizilmiş durağan resim
  const resim = i => { const f = fotolar.get(i); if (!f || !f.px || G && G.resim) return null; try { return f.u = f.u || f.c.toDataURL('image/webp', .9); } catch (e) { return null; } };
  return { acik, home, tabla, motor, resim, yay };
})();
window.Akis = Akis;
