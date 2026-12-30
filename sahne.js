// Sahne: sitenin ana tasarımı. Her oyunun bir rengi ve üç boyutlu bir nesnesi var; ana sayfada, başlangıç ekranında ve oyunun içinde aynı renk sürer.
//   Sahne.renk(simge | null)    sayfanın rengini oyuna göre kurar (sahne.css'teki --c, --hall-2, --hall-3, --ust, --nesne)
//   Sahne.oda(oyunKimligi)      çevrimiçi odada oyun değişince rengi günceller (MP.games kimliği → simge)
//   Sahne.home(app, c)          ana sayfa (layouts.js çağırır): dev oyun adı, dönen nesne, altta bütün oyunların rafı, ilk girişte açılış
//   Sahne.vitrin(o)             başlangıç ekranının başlığı ve nesnesi (start.js), Sahne.vitrinKur(root, o) onu canlandırır
// Görseller nesne/ klasöründe: i-<simge>.webp raftaki küçük resim, d-<simge>.webp nesnenin 30 karelik dönüşü (5 sütun, kare 440 px).
// Dönüş kareleri sadece gerekince iner; bellekte yalnız son birkaç oyununki durur.
const Sahne = (() => {
  // Raftaki sıra da bu. Bütün renkler açık, üstlerindeki yazı hep koyu lacivert (en az 6:1 karşıtlık)
  const RENK = { kasa: '#ffb35c', boya: '#ffe27a', grid: '#ffd23f', kedi: '#7fdcc4', bomb: '#ff8a5c', penguen: '#5cc8f7', smile: '#ff9cc8', klon: '#8c9bff', rope: '#b9e85a', bolt: '#a98bff', blok: '#ffc0dc', timer: '#ffd0a1', cakmak: '#ffe08a',
    kule: '#6fb6ff', link: '#96e6b8', ters: '#ffeaa6', react: '#c4b2ff', food: '#74dcec', shield: '#ffd98a', aci: '#a7e0ff', gavel: '#ffc97a', pin: '#a8dcff', eye: '#b8f0c8', four: '#5fd9a4', mark: '#ffb8a0', ask: '#ff9f7d',
    orbit: '#9d8bff', sort: '#ffdf80', scale: '#a4e8c4', map: '#ffcdb0', cal: '#b4d0ff', search: '#ffe98f', target: '#8fd6ff', odd: '#ffd877', cards: '#9ee9da', pen: '#ffb9b0', yakin: '#bfe3ff', podyum: '#ffa3d4', bilek: '#ffd3e6' };
  const GENEL = '#b9a8ff'; // oyunu olmayan ekranlar: profil, sıralama, yönetim, bekleme odası
  const ODA = { xox: 'grid', kor: 'sort', arena: 'bolt', altmis: 'timer', emoji: 'smile', xy: 'scale', bul: 'search', harita: 'map', goz: 'eye', ciz: 'pen', yorunge: 'orbit',
    halat: 'rope', refleks: 'react', renk: 'odd', dort: 'four', hafiza: 'cards', logo: 'mark', bomba: 'bomb', arma: 'shield', geo: 'pin', ortak: 'link', auction: 'gavel', gizli: 'ask', takim5: 'target', yemek: 'food' };
  const BASLIK = { hep: 'Hepsi', dis: 'Futbol dışı' }, bolumde = (grup, bol) => bol === 'hep' || ['dis', 'pembe'].includes(grup); // grup: art.js GROUPS
  const KS = 30, KP = 440, SUT = 5, EA = 'cubic-bezier(.22,1,.36,1)';
  const kok = document.documentElement, bekle = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const acik = () => kok.dataset.layout === 'salon';
  const durgun = () => kok.dataset.anim === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const kucuk = i => `nesne/${kok.dataset.sahne === 'petek' ? 'p' : 'i'}-${i}.webp`; // p-: ayrıntılı modellerin (uc/) durağan resmi
  const petek = () => kok.dataset.sahne === 'petek', sade = () => kok.dataset.sahne === 'akis'; // Akış tasarımı: aynı ekranlar, daha açık renk ve daha sakin başlık (akis.js, akis.css)

  /* ---------------- renk ---------------- */
  const on = h => [1, 3, 5].map(n => parseInt(h.slice(n, n + 2), 16));
  const kar = (a, b, t) => { const x = on(a), y = on(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  let simdi = null, odak = null;
  const karanlik = () => kok.dataset.theme === 'dark';
  function renk(i) {
    if (!acik()) return;
    const ham = RENK[i] || GENEL, s = kok.style, yaz = o => { for (const k in o) s.setProperty('--' + k, o[k]); }; odak = i; simdi = RENK[i] ? i : null; let c;
    if (karanlik()) {
      // Karanlık: ışıklar söner, oyunun rengi yalnız sahneye düşen ışıkta, başlıkta ve ana tuşta kalır
      // [zemin, dip, yüzey, üst yüzey, basılı yüzey, oyunsuz ekranın vurgusu], g: oyunun rengi zemine ne kadar karışır
      const [z, dip, y1, y2, y3, vurgu, g] = sade() ? ['#0f1218', '#0a0c11', '#1a1e27', '#282d39', '#363c4a', '#e6ebf4', .5] : petek() ? ['#0d0d11', '#08080b', '#1a1a21', '#2a2a34', '#3a3a47', '#f2efe9', .4] : ['#0f0b1c', '#0a0716', '#1c1730', '#2b2443', '#3b325a', '#c9bcff', 1];
      c = kar(z, ham, .1 * g);
      yaz({ c, ca: kar(z, ham, .27 * g), ck: kar(dip, ham, .05 * g), 'hall-2': kar(y1, ham, .06 * g), 'hall-3': kar(y2, ham, .1 * g), ust: kar(y3, ham, .14 * g), v0: RENK[i] ? ham : vurgu });
    } else {
      c = sade() ? kar(RENK[i] || '#e3e7ee', '#f3f5f8', .68) : petek() ? kar(RENK[i] || '#e4e3ea', '#efeef3', .74) : ham;
      yaz({ c, ca: kar(c, '#ffffff', .42), ck: kar(c, '#2a0f5e', .08), 'hall-2': kar(c, '#ffffff', .93), 'hall-3': kar(c, '#ffffff', .7), ust: kar(c, '#ffffff', .48), v0: ham });
    }
    s.setProperty('--nesne', simdi ? `url(${sade() && window.Akis && Akis.resim(i) || kucuk(i)})` : 'none'); kok.classList.toggle('s-var', !!simdi);
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c;
  }
  addEventListener('fe:tema', () => renk(odak)); // karanlık/aydınlık değişince aynı oyunun renkleri yeniden kurulur
  const oda = id => renk(ODA[id] || (RENK[id] ? id : null));

  /* ---------------- dönen nesne ---------------- */
  const kareler = new Map();
  function yukle(i) {
    let k = kareler.get(i);
    if (k) return k;
    k = {}; k.p = fetch(`nesne/d-${i}.webp`).then(r => r.blob()).then(b => createImageBitmap(b)).then(b => { k.hazir = b; }, () => { kareler.delete(i); });
    kareler.set(i, k);
    for (const [a, v] of kareler) { if (kareler.size < 6) break; if (a !== i && a !== simdi) { v.hazir && v.hazir.close(); kareler.delete(a); } }
    return k;
  }
  const kucukler = new Map();
  const kucukResim = i => { let k = kucukler.get(i); if (!k) { k = new Image(); k.src = kucuk(i); kucukler.set(i, k); } return k; };
  // Tuvalde nesneyi verilen açıya çevirir (-0,7 … 0,7 radyan); iki kare arasını yumuşatır. Kareler inene kadar küçük resim durur
  function tabla(cv) {
    const uc = petek() ? Petek.tabla(cv) : sade() && window.Akis && Akis.tabla(cv); if (uc) return uc;
    const x = cv.getContext('2d'); cv.width = cv.height = KP; let son = -1, im = null;
    return {
      sec(i) { im = i; son = -1; yukle(i); kucukResim(i); },
      ciz(y) {
        const k = im && (kareler.get(im) || yukle(im));
        if (!k || !k.hazir) { const r = im && kucukResim(im); if (son !== -2 && r && r.complete && r.naturalWidth) { x.clearRect(0, 0, KP, KP); x.drawImage(r, 0, 0, KP, KP); son = -2; } return; }
        const f = Math.max(0, Math.min(KS - 1.001, (y + .7) / 1.4 * (KS - 1)));
        if (son >= 0 && Math.abs(f - son) < .03) return; son = f;
        const a = Math.floor(f), t = f - a, p = (n, o) => { x.globalAlpha = o; x.drawImage(k.hazir, n % SUT * KP, Math.floor(n / SUT) * KP, KP, KP, 0, 0, KP, KP); };
        x.clearRect(0, 0, KP, KP); x.globalCompositeOperation = 'source-over'; p(a, 1 - t); x.globalCompositeOperation = 'lighter'; p(a + 1, t); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      },
    };
  }
  let fx = 0, fy = 0, px = 0, py = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; } }, { passive: true });
  const kay = () => { fx += (px - fx) * .06; fy += (py - fy) * .06; };
  // Nesneyi parmakla çevirme: dokunup bırakmak tik(), sürüklemek döndürmek sayılır
  function cevir(el, boy, tik) {
    const d = { yaw: -.38, tut: null, adim(t, az) { const b = az ? -.38 : Math.sin(t / 1900) * .5 + fx * .5; if (d.tut) d.yaw += (d.tut.y - d.yaw) * .4; else d.yaw += (Math.max(-.7, Math.min(.7, b)) - d.yaw) * .045; } };
    el.onpointerdown = e => { d.tut = { x0: e.clientX, b: d.yaw, y: d.yaw, t: performance.now(), o: 0 }; el.setPointerCapture(e.pointerId); };
    el.onpointermove = e => { const k = d.tut; if (!k) return; const u = e.clientX - k.x0; k.o = Math.max(k.o, Math.abs(u)); k.y = Math.max(-.7, Math.min(.7, k.b + u / boy() * 1.7)); };
    el.onpointerup = () => { const k = d.tut; d.tut = null; if (tik && k && k.o < 9 && performance.now() - k.t < 450) tik(); };
    el.onpointercancel = () => { d.tut = null; };
    return d;
  }

  /* ---------------- dev başlık: harflerin eni, satır verilen yere tam oturacak kadar açılıp kapanır ---------------- */
  let olcer = null;
  const gen = (s, st) => {
    if (!olcer) { olcer = document.createElement('span'); olcer.style.cssText = 'position:fixed;visibility:hidden;white-space:pre;font:860 100px Anybody,sans-serif;font-kerning:none;left:-9999px;top:0;pointer-events:none'; document.body.append(olcer); }
    olcer.style.fontStretch = st + '%'; olcer.textContent = s; return olcer.getBoundingClientRect().width / 100;
  };
  function satirlar(t, bol) {
    const T = t.toLocaleUpperCase('tr').split(' ');
    if (!bol || T.length < 2 || t.length < 9) return [T.join(' ')];
    let en = null;
    for (let k = 1; k < T.length; k++) { const a = T.slice(0, k).join(' '), b = T.slice(k).join(' '), d = Math.max(a.length, b.length); if (!en || d < en.d) en = { d, l: [a, b] }; }
    return en.l;
  }
  function baslik(t, W, yuk, bol) {
    const l = satirlar(t, bol), fm = yuk / (l.length * .94) * 1.12; let n = 0;
    return l.map(s => {
      const a = gen(s, 50), b = gen(s, 150), f = Math.min(fm, W / a * .995); let st = 50;
      if (b * f <= W) st = 150; else { let lo = 50, hi = 150; for (let k = 0; k < 7; k++) { st = (lo + hi) / 2; gen(s, st) * f > W ? hi = st : lo = st; } st = lo; }
      return `<span class="s-s" style="font-size:${f}px;font-stretch:${st}%">${[...s].map(h => h === ' ' ? '<s>&nbsp;</s>' : `<s><u style="--n:${n++}">${esc(h)}</u></s>`).join('')}</span>`;
    }).join('');
  }
  const CEMBER = '<svg viewBox="0 0 390 100" fill="none" stroke="#fff" stroke-width=".9" aria-hidden="true"><ellipse cx="195" cy="50" rx="130" ry="33"/><path d="M-80 50H470"/><ellipse cx="195" cy="50" rx="2.6" ry=".8" fill="#fff"/></svg>';
  const kutu = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width } : null; };
  let gecis = null; // ekran değişirken nesnenin son yeri: yeni ekranda oradan uçar gelir

  /* ---------------- ana sayfa ---------------- */
  let ev = null, sonOyun = null;
  const KUPA = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M6 9H4.500a2.500 2.500 0 0 1 0-5H6M18 9h1.500a2.500 2.500 0 0 0 0-5H18M4 22h16M10 14.700V17c0 .6-.5 1-1 1.200C7.800 18.800 7 20.200 7 22M14 14.700V17c0 .6.5 1 1 1.200 1.200.6 2 2 2 3.800M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>';
  const SIRA_TUS = `<button class="s-tb" type="button" data-lb aria-label="Sıralama" title="Sıralama">${KUPA}</button>`; // yalnız telefonda, bölümlerin yanında
  function home(app, c) {
    const eskiYer = kutu(app.querySelector('.sx .s-ob'));
    app.innerHTML = `<div class="home lay-sahne">
      <div class="s-bg" aria-hidden="true"></div><div class="s-sh" aria-hidden="true"><div class="s-zm">${CEMBER}</div></div>
      <header class="s-hd"><button class="s-lg" type="button" aria-label="Futbol Esiri"><img src="nesne/i-top.webp" alt=""><span>Futbol <b>Esiri</b></span></button>
        <button class="s-l" type="button" data-ne>Ne oynasak?</button><button class="s-l" type="button" data-lb>Sıralama</button>
        <div class="nav-r"><button class="theme-btn s-kp" type="button" data-lb aria-label="Sıralama" title="Sıralama">${KUPA}</button><button class="theme-btn" id="theme" type="button"></button><div class="acct" id="acct">${window.Studio && Studio.preview ? '<button class="big ghost sm" type="button" tabindex="-1">Giriş yap</button>' : ''}</div></div></header>
      <div class="s-adk"></div><div class="s-gl" aria-hidden="true"></div>
      <div class="s-ob" role="button" tabindex="0"><div class="s-ox"><div class="s-oy"><canvas></canvas></div></div></div>
      <p class="s-an" aria-live="polite"></p><div class="s-go"><button type="button" data-tam>Oyna</button></div>
      <nav class="s-bl" aria-label="Bölümler"><button class="s-tl" type="button" data-ne>Ne oynasak?</button>${Object.entries(BASLIK).map(([k, t]) => `<button type="button" data-b="${k}">${t}</button>`).join('')}${SIRA_TUS}</nav>
      <main class="s-rf"><div class="s-ri"></div></main></div>`;
    const root = app.firstElementChild, $ = s => root.querySelector(s), AZ = durgun(), canli = () => root.isConnected;
    const ob = $('.s-ob'), ox = $('.s-ox'), oy = $('.s-oy'), gl = $('.s-gl'), rf = $('.s-rf'), ri = $('.s-ri'), bl = $('.s-bl'), T = tabla($('canvas'));
    const hep = new Map(c.games.concat(c.explore).map(g => [g.icon, g]));
    const OYUN = Object.keys(RENK).filter(i => hep.has(i)).map(i => { const g = hep.get(i); return { i, g, t: g.title, d: g.desc, k: g.kisa || g.desc, on: g.online, b: Art.group(i), c: RENK[i] }; });
    const M = new Map(OYUN.map(o => [o.i, o]));
    let sec = null, bol = 'hep', L = {}, mesgul = false, cark = 0, son = performance.now();
    const cv = cevir(ob, () => L.os, () => oyna());

    /* raf */
    OYUN.forEach(o => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 's-o'; b.dataset.i = o.i; b.setAttribute('aria-label', o.t + ': ' + o.k);
      b.innerHTML = `<i><img src="${kucuk(o.i)}" alt="" draggable="false"></i><b>${esc(o.t)}</b>`; ri.append(b); o.el = b; o.im = b.firstChild;
      b.onpointerdown = b.onpointerenter = () => yukle(o.i);
      b.onclick = () => { son = performance.now(); sec === o ? oyna() : git(o); };
    });
    const olanlar = () => OYUN.filter(o => bolumde(o.b, bol));
    bl.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      son = performance.now(); bol = b.dataset.b; bl.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - bl.clientWidth / 2, behavior: AZ ? 'auto' : 'smooth' }); rf.scrollTop = 0; diz();
    };
    function olc() {
      const W = root.clientWidth, H = root.clientHeight, u = Math.max(15, Math.min(W * .01, H * .0185, 30)), yatik = H <= 500 && W > H, tel = W <= 760, dik = H > W && !tel; let v;
      if (yatik) { const w = W * .46; v = { hh: 46, ay: 52, ah: H * .2, os: H * .56, ox: w / 2, oy: H * .57, zy: H * .83, by: H * .87, ny: 0, nh: 52, ry: 52, w, sut: 4 }; }
      else if (tel) { const sah = Math.min(H * .52, 440); v = { hh: 58, ay: 62, ah: sah * .25, os: Math.min(W * .74, sah * .66), ox: W / 2, oy: 62 + sah * .475, zy: 62 + sah * .76, by: 62 + sah * .91, ny: 62 + sah * 1.02, nh: 52, ry: 62 + sah * 1.02 + 52, w: W, sut: 4 }; }
      else { const hh = u * 4.4, sah = H * (dik ? .44 : .545); v = { hh, ay: hh - u * .4, ah: sah * (dik ? .25 : .36), os: sah * (dik ? .64 : .8), ox: W / 2, oy: hh + (sah - hh) * (dik ? .59 : .56), zy: hh + (sah - hh) * (dik ? .96 : .965), by: hh + (sah - hh) * (dik ? .86 : .76), ny: sah + u * .5, nh: u * 3.4, ry: sah + u * 4, w: W, sut: 0 }; }
      L = { ...v, W, H, u, tel, yatik, dik };
      for (const k of ['hh', 'ay', 'os', 'ox', 'oy', 'zy', 'by', 'ny', 'nh', 'ry']) root.style.setProperty('--' + k, v[k] + 'px');
    }
    function diz(ilk) {
      const l = olanlar(), W = rf.clientWidth, H = rf.clientHeight, pay = L.sut ? 6 : L.u * 1.2; let s = L.sut, w, h;
      if (s) { if (L.yatik) s = Math.max(4, Math.round((W - 12) / 104)); else if (l.length < 10) s = l.length < 5 ? 2 : 3; w = (W - pay * 2) / s; h = w * (s < 4 ? 1.1 : 1.24); }
      else { let en = 0; for (let k = 1; k <= l.length; k++) { const r = Math.ceil(l.length / k), tw = Math.min((W - pay * 2) / k, L.u * 15), th = (H - L.u * .6) / r, b = Math.min(tw, th * .98); if (b > en + .5) { en = b; s = k; w = tw; h = Math.min(th, tw * 1.28); } } }
      const r = Math.ceil(l.length / s), fs = L.sut ? Math.max(12.5, w * .138) : Math.max(13, Math.min(w * .118, h * .128, 24)), im = Math.min(w * .88, h - fs * 2.35), ust = L.sut ? 4 : Math.max(0, (H - L.u * .6 - h * r) / 2);
      ri.style.cssText = `height:${L.sut ? h * r + 16 : H}px;--im:${im}px;--fs:${fs}px`;
      OYUN.forEach(o => {
        const k = l.indexOf(o), e = o.el;
        if (k < 0) { e.classList.add('yk'); e.tabIndex = -1; return; }
        e.tabIndex = 0; const y = Math.floor(k / s), n = y === r - 1 ? l.length - s * (r - 1) : s, x = (W - n * w) / 2 + (k - y * s) * w;
        e.style.cssText = `width:${w}px;height:${h}px;--dl:${ilk ? 0 : k * 7}ms;transform:translate(${x}px,${ust + y * h}px)`; e.classList.remove('yk'); Object.assign(o, { x, y: ust + y * h, im_: im, w });
      });
      bl.querySelectorAll('[data-b]').forEach(b => { b.classList.toggle('on', b.dataset.b === bol); b.setAttribute('aria-pressed', b.dataset.b === bol); });
    }

    /* seçim: nesne raftan sahneye yay çizerek uçar, eskisi yerine döner, zemin dokunulan yerden boyanır */
    const yeri = o => { const r = o.im.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width * 1.16 }; };
    function boya(o, x, y, hemen) {
      const k = $('.s-bg'), d = document.createElement('div'); renk(o.i); k.append(d);
      const bit = () => { while (k.firstChild && k.firstChild !== d) k.firstChild.remove(); };
      if (hemen || AZ) return bit();
      const r = Math.hypot(Math.max(x, L.W - x), Math.max(y, L.H - y));
      d.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 720, easing: 'cubic-bezier(.5,0,.15,1)' }).finished.then(bit, bit);
    }
    function ad(o, hemen) {
      const k = $('.s-adk'), e = document.createElement('h1'), eski = k.querySelector('h1:not(.ck)'); e.className = 's-ad' + (hemen ? ' hm' : '');
      e.innerHTML = baslik(o.t, L.w - L.u * 3.2, L.ah, L.tel || L.yatik || L.dik);
      if (eski) { if (hemen || AZ) eski.remove(); else { eski.classList.add('ck'); setTimeout(() => eski.remove(), 420); } }
      k.append(e);
    }
    function git(o, a = {}) {
      if (sec === o) return;
      const eski = sec, y = yeri(o), S = { x: L.ox, y: L.oy, s: L.os }; sec = o; sonOyun = o.i;
      boya(o, a.x ?? y.x, a.y ?? y.y, a.hemen); T.sec(o.i);
      const an = $('.s-an'); an.innerHTML = `${esc(o.d)}<small>${o.on ? 'Aynı ekranda ya da çevrimiçi' : 'Tek kişilik'}</small>`; ob.setAttribute('aria-label', o.t + ' oyununu aç');
      if (!AZ && !a.hemen) an.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 220, easing: EA, fill: 'backwards' });
      ad(o, a.hemen); o.el.classList.add('on'); cv.yaw = -.38;
      if (AZ || a.hemen) { eski && eski.el.classList.remove('on'); return; }
      ox.getAnimations().concat(oy.getAnimations()).forEach(k => k.cancel());
      if (a.sade) { eski && eski.el.classList.remove('on'); return; }
      const ms = 640;
      ox.animate([{ transform: `translateX(${y.x - S.x}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.4,.1,.3,1)' });
      oy.animate([{ transform: `translateY(${y.y - S.y}px) scale(${y.s / S.s})`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { offset: .62, transform: `translateY(${-S.s * .16}px) scale(1.1) rotate(${y.x < S.x ? 14 : -14}deg)`, easing: 'cubic-bezier(.5,0,.8,.6)' }, { offset: .8, transform: 'translateY(3%) scale(1.09,.9)', easing: 'ease-out' }, { offset: .91, transform: 'translateY(-2%) scale(.97,1.04)' }, { transform: 'none' }], { duration: ms * 1.35 });
      gl.animate([{ opacity: 0, scale: .3 }, { offset: .55, opacity: .2, scale: .5 }, { offset: .62, opacity: 1, scale: 1.15 }, { opacity: 1, scale: 1 }], { duration: ms * 1.35 });
      if (eski) geri(eski, S, !eski.el.classList.contains('yk'));
    }
    function geri(o, S, yer) {
      const b = yeri(o), u = document.createElement('div'); u.className = 's-uc'; u.style.cssText = `width:${b.s}px;height:${b.s}px`; u.innerHTML = `<div><img src="${kucuk(o.i)}" alt=""></div>`; root.append(u);
      const x = b.x - b.s / 2, y = b.y - b.s / 2, k = S.s / b.s;
      u.animate([{ transform: `translateX(${S.x - b.s / 2}px)` }, { transform: `translateX(${x}px)` }], { duration: 560, easing: 'cubic-bezier(.3,0,.5,1)', fill: 'both' });
      u.firstChild.animate([{ transform: `translateY(${S.y - b.s / 2}px) scale(${k})`, easing: 'cubic-bezier(.3,0,.8,.7)' }, { offset: .82, transform: `translateY(${y}px) scale(1) rotate(${S.x < b.x ? 20 : -20}deg)` }, { offset: .9, transform: `translateY(${y - b.s * .1}px) scale(1.04,.96)` }, { transform: `translateY(${y}px)`, opacity: yer ? 1 : 0 }], { duration: 560, fill: 'both' }).finished.then(() => { if (sec !== o) o.el.classList.remove('on'); u.remove(); }, () => {});
    }
    const zipla = o => { const i = o.im; i.classList.remove('hop'); void i.offsetWidth; i.style.setProperty('--r', (Math.random() * 24 - 12) + 'deg'); i.classList.add('hop'); };
    // Ne oynasak: ışık rafta gezer, gittikçe yavaşlar, birinde durur
    async function neOynasak() {
      if (mesgul) return; mesgul = true; son = performance.now(); const ben = ++cark;
      const l = olanlar().filter(o => o !== sec), o = l[Math.random() * l.length | 0];
      if (!AZ) {
        ri.classList.add('secim'); let once = null;
        for (let k = 0; k < 17 && canli(); k++) { const h = k === 16 ? o : l[Math.random() * l.length | 0]; once && once.el.classList.remove('is'); h.el.classList.add('is'); zipla(h); once = h; await bekle(45 + k * k * .95); if (ben !== cark) return; }
        await bekle(260); if (ben !== cark) return; ri.classList.remove('secim'); once && once.el.classList.remove('is');
      }
      mesgul = false; if (!canli()) return;
      if (L.sut) rf.scrollTop = Math.max(0, o.y - rf.clientHeight / 2 + o.im_ / 2);
      git(o);
    }
    // Oyunu aç: raf aşağı iner, nesne başlangıç ekranındaki yerine uçar
    async function oyna() {
      if (mesgul || !sec) return; mesgul = true; const o = sec;
      if (!AZ) { root.classList.add('cik'); oy.animate([{ transform: 'none' }, { offset: .5, transform: 'scale(1.1,.86) translateY(5%)' }, { transform: 'none' }], { duration: 240 }); await bekle(230); }
      if (!canli()) return;
      gecis = kutu(ob); c.open(o.g);
    }
    root.querySelectorAll('[data-ne]').forEach(b => b.onclick = neOynasak);
    root.querySelectorAll('[data-lb]').forEach(b => b.onclick = () => window.Social && Social.leaderboard());
    $('.s-go button').onclick = oyna;
    $('.s-lg').onclick = () => { bol = 'hep'; rf.scrollTop = 0; diz(); if (!AZ) $('.s-lg img').animate([{ transform: 'none' }, { offset: .4, transform: 'translateY(-60%) rotate(200deg)' }, { offset: .8, transform: 'translateY(8%) scale(1.15,.85) rotate(360deg)' }, { transform: 'rotate(360deg)' }], { duration: 620, easing: 'ease-in-out' }); };
    ob.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oyna(); } };
    root.addEventListener('pointerdown', () => {
      son = performance.now() + 46000; // biri seçim yaptıysa sahne bir dakika kendi kendine değişmez
      if (ri.classList.contains('secim')) { cark++; mesgul = false; ri.classList.remove('secim'); ri.querySelectorAll('.is').forEach(e => e.classList.remove('is')); } // ışık gezerken dokunan beklemez
    }, true);

    const don = t => {
      if (!canli()) return; requestAnimationFrame(don);
      if (!sec || document.hidden) return;
      kay(); cv.adim(t, AZ); T.ciz(cv.yaw);
      if (AZ) return;
      const b = Math.sin(t / 900), h = $('.s-ad:not(.ck)');
      ob.style.transform = `translate(${fx * -26}px,${b * L.os * .014 + fy * -14}px)`; gl.style.transform = `translate(${fx * -14}px,0) scale(${1 - b * .05})`; if (h) h.style.transform = `translate(${fx * 22}px,${fy * 8}px)`;
    };
    // Boştayken raftakiler zıplar; kimse dokunmuyorsa sahne kendi kendine sıradaki oyuna geçer
    if (!AZ) { const s = setInterval(() => {
      if (!canli()) return clearInterval(s);
      if (document.hidden || mesgul || !sec || document.querySelector('.dlg,.fx.open')) return;
      const l = olanlar().filter(o => o !== sec); if (!l.length) return; zipla(l[Math.random() * l.length | 0]);
      if (performance.now() - son > 14000 && !cv.tut) { son = performance.now() - 7500; git(l[Math.random() * l.length | 0]); }
    }, 850); }

    /* açılış: top düşer, seker, patlar; oyunlar içinden saçılıp raftaki yerine oturur. Sekmede bir kez; dokununca atlanır */
    async function acilis(ilk) {
      const W = L.W, H = L.H, B = Math.min(W, H) * .42, g = document.createElement('div'); g.className = 's-gr'; g.innerHTML = `<div style="left:${W / 2 - B / 2}px;top:${H * .5 - B / 2}px;width:${B}px;height:${B}px"><canvas></canvas></div>`; root.append(g); root.classList.add('acilis');
      const st = ['.s-hd', '.s-gl', '.s-ob', '.s-an', '.s-go', '.s-bl', '.s-sh'].map($); st.forEach(e => { e.style.opacity = 0; }); OYUN.forEach(o => { o.el.style.visibility = 'hidden'; });
      let atla = false; g.onpointerdown = () => { atla = true; };
      const tp = g.firstChild, K = tabla(tp.firstChild); K.sec('top'); yukle(ilk.i);
      // büyük kareler inene kadar tuval küçük resmi çizer: açılış ağı beklemez
      const kt = kucukResim('top'); if (!kt.complete) await Promise.race([new Promise(r => { kt.onload = kt.onerror = r; }), bekle(900)]);
      if (!canli()) return; root.classList.add('basla');
      const t0 = performance.now(); (function f(t) { if (!g.isConnected) return; const k = (t - t0) / 18 / (KS - 1) % 2; K.ciz(-.7 + 1.4 * (k < 1 ? k : 2 - k)); requestAnimationFrame(f); })(t0);
      const yer = H * .22, a = tp.animate([{ transform: `translateY(${-H}px) rotate(-200deg)`, easing: 'cubic-bezier(.5,0,1,.7)' }, { offset: .34, transform: `translateY(${yer}px) rotate(0deg)` }, { offset: .39, transform: `translateY(${yer + B * .1}px) scale(1.24,.74)`, easing: 'cubic-bezier(.1,.6,.4,1)' }, { offset: .62, transform: 'translateY(-14%) scale(.96,1.05) rotate(120deg)', easing: 'cubic-bezier(.6,0,.9,.6)' }, { offset: .8, transform: `translateY(${yer}px) rotate(200deg)` }, { offset: .85, transform: `translateY(${yer + B * .12}px) scale(1.34,.64)` }, { offset: .93, transform: `translateY(${yer * .7}px) scale(.8,1.24)` }, { transform: `translateY(${yer * .5}px) scale(1.25)` }], { duration: 1500, fill: 'both' });
      await Promise.race([a.finished.catch(() => {}), (async () => { while (!atla && canli() && a.playState !== 'finished') await bekle(30); })()]);
      if (!canli()) return;
      const X = W / 2, Y = H * .5 + yer * .5; root.classList.remove('acilis', 'basla'); git(ilk, { x: X, y: Y, sade: 1 });
      const rr = rf.getBoundingClientRect();
      OYUN.forEach(o => {
        const e = o.el; e.style.visibility = ''; if (o === ilk || e.classList.contains('yk')) return;
        const x = rr.left + o.x + o.w / 2, y = rr.top + o.y + o.im_ / 2; if (y > H + 80) return;
        const u = document.createElement('div'), h = o.im_ * .58, d = Math.random() * 240, sure = 820 + Math.random() * 260, tepe = Y - H * (.25 + Math.random() * .42);
        e.style.opacity = 0; u.className = 's-uc'; u.style.cssText = `width:${h * 2}px;height:${h * 2}px;z-index:21`; u.innerHTML = `<div><img src="${kucuk(o.i)}" alt=""></div>`; root.append(u);
        u.animate([{ transform: `translateX(${X - h}px)` }, { transform: `translateX(${x - h}px)` }], { duration: sure, delay: d, easing: 'cubic-bezier(.2,.5,.5,1)', fill: 'both' });
        u.firstChild.animate([{ transform: `translateY(${Y - h}px) scale(0)`, easing: 'cubic-bezier(.15,.6,.5,1)' }, { offset: .42, transform: `translateY(${tepe - h}px) scale(1.7) rotate(${Math.random() * 300 - 150}deg)`, easing: 'cubic-bezier(.5,0,.85,.6)' }, { offset: .84, transform: `translateY(${y - h}px) scale(1.1,.86)`, easing: 'ease-out' }, { offset: .93, transform: `translateY(${y - h * 1.24}px) scale(.96,1.05)` }, { transform: `translateY(${y - h}px)` }], { duration: sure, delay: d, fill: 'both' }).finished.then(() => { e.style.opacity = ''; u.remove(); }, () => {});
      });
      // top üst köşedeki yerine gider
      const lr = kutu($('.s-lg img')), tr = kutu(tp); a.cancel(); g.style.pointerEvents = 'none';
      tp.animate([{ transform: `translate(${tr.x - X}px,${tr.y - H / 2}px) scale(1.25)` }, { transform: `translate(${lr.x - X}px,${lr.y - H / 2}px) scale(${lr.s / B}) rotate(-360deg)` }], { duration: 760, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' }).finished.then(() => { st[0].style.opacity = ''; g.remove(); }, () => {});
      [6, 2, 1].forEach(k => { st[k].style.opacity = ''; });
      oy.animate([{ transform: `translateY(${Y - L.oy}px) scale(0) rotate(-140deg)`, easing: 'cubic-bezier(.2,.7,.4,1)' }, { offset: .6, transform: 'translateY(-16%) scale(1.12) rotate(8deg)', easing: 'cubic-bezier(.5,0,.8,.6)' }, { offset: .78, transform: 'translateY(3%) scale(1.1,.89)' }, { offset: .9, transform: 'translateY(-2%) scale(.97,1.04)' }, { transform: 'none' }], { duration: 1000, delay: 120, fill: 'backwards' });
      await bekle(620); [3, 4, 5].forEach((k, n) => { st[k].style.opacity = ''; st[k].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: n * 90, fill: 'backwards' }); }); son = performance.now();
    }

    ev = { boyut() { if (canli()) { olc(); diz(); sec && ad(sec, 1); } } };
    c.mountStudio($('#theme')); if (window.renderAcct) window.renderAcct();
    const ilkOyun = M.get(sonOyun) || OYUN[0];
    let gordu = true; try { gordu = !!sessionStorage.getItem('introShown'); sessionStorage.setItem('introShown', '1'); } catch (e) {}
    const acil = !gordu && !AZ && !(window.Studio && Studio.preview); if (acil) root.classList.add('acilis'); setTimeout(() => document.documentElement.classList.remove('ilk'), acil ? 700 : 0);
    olc(); if (!acil) { diz(1); git(ilkOyun, { hemen: 1 }); }
    (async () => {
      // yazı tipi gelince ölç: başlığın eni ona göre
      await Promise.race([Promise.all([document.fonts.load('860 100px Anybody', 'İŞĞ'), document.fonts.load('650 16px Onest', 'İŞĞ')]), bekle(2500)]).catch(() => {});
      if (!canli()) return;
      diz(1); requestAnimationFrame(don);
      if (acil) return acilis(ilkOyun);
      ad(sec, 1);
    })();
    // oyundan dönünce nesne bıraktığı yerden gelir, raf aşağıdan yükselir
    if (!acil && !AZ && gordu && eskiYer) {
      oy.animate([{ transform: `translate(${eskiYer.x - L.ox}px,${eskiYer.y - L.oy}px) scale(${eskiYer.s / L.os})` }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.4,.1,.2,1)' });
      rf.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: EA });
    }
  }
  let zt; const yenile = ms => { clearTimeout(zt); zt = setTimeout(() => { ev && ev.boyut(); vit && vit(); }, ms); };
  addEventListener('resize', () => yenile(90));
  // başlık yazı tipi geç gelirse (yavaş bağlantı) ilk ölçü yedek tipe göredir; gelince yeniden ölçülür
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', e => { if ([...(e.fontfaces || [])].some(f => /Anybody/.test(f.family))) yenile(0); });

  /* ---------------- başlangıç ekranı: aynı sahne, nesne solda, seçimler sağda ---------------- */
  let vit = null;
  const vitrin = o => `<h1 class="s-ad hm s-va" aria-label="${esc(o.title)}"></h1>
    <div class="s-vt"><div class="s-zm">${CEMBER}</div><div class="s-gl"></div><div class="s-ob"><div class="s-ox"><div class="s-oy"><canvas></canvas></div></div></div></div>`;
  function vitrinKur(root, o) {
    const i = RENK[o.icon] ? o.icon : 'kasa', $ = s => root.querySelector(s), ob = $('.s-ob'), h = $('.s-va'), AZ = durgun(), T = tabla($('.s-ob canvas')), once = gecis; gecis = null; sonOyun = i;
    renk(i); T.sec(i);
    const cv = cevir(ob, () => ob.clientWidth || 300, () => { if (!AZ) $('.s-oy').animate([{ transform: 'none' }, { offset: .25, transform: 'scale(1.12,.84) translateY(6%)' }, { offset: .55, transform: 'translateY(-14%) scale(.96,1.05) rotate(6deg)' }, { offset: .82, transform: 'translateY(2%) scale(1.06,.94)' }, { transform: 'none' }], { duration: 620 }); });
    const olc = () => { if (!h.isConnected) { vit = null; return; } if (sade() || petek()) { h.textContent = o.title; return; } const s = getComputedStyle(h), W = h.clientWidth; h.innerHTML = baslik(o.title, W, h.clientHeight || 120, W < 700); };
    vit = olc; olc(); document.fonts.load('860 100px Anybody', 'İŞĞ').then(olc, () => {});
    (function don(t) { if (!ob.isConnected) return; requestAnimationFrame(don); if (document.hidden) return; kay(); cv.adim(t, AZ); T.ciz(cv.yaw); if (!AZ) ob.style.transform = `translateY(${Math.sin(t / 900) * 5}px)`; })(performance.now());
    if (AZ) return;
    const b = kutu(ob);
    if (once && b) $('.s-oy').animate([{ transform: `translate(${once.x - b.x}px,${once.y - b.y}px) scale(${once.s / b.s})` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.4,.1,.2,1)' });
    else $('.s-oy').animate([{ transform: 'translateY(30%) scale(.4) rotate(-20deg)', opacity: 0 }, { offset: .6, transform: 'translateY(-8%) scale(1.08) rotate(4deg)', opacity: 1 }, { transform: 'none' }], { duration: 640, easing: 'ease-out' });
  }
  return { acik, renk, oda, home, vitrin, vitrinKur, RENK, BASLIK, bolumde, KUPA, SIRA_TUS, kucuk, durgun, birak: k => { gecis = k; } };
})();
window.Sahne = Sahne;
