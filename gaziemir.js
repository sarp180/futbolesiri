// Semt 360° (eski adı Gaziemir 360°) — GeoGuessr tarzı oyun (Diğer Oyunlar)
// Oyuncu girişte semtini seçer; tek başına ya da çevrimiçi düelloda (herkes kendi semtinde) oynanır.
// Sokak görünümü: Google Street View embed · Harita: Leaflet + harita.js (OpenStreetMap verisi) · Sokak çizgileri: semt-data.js
// index.html içindeki $, Store ve Home'u kullanır (oyun açıldığında hepsi tanımlı olur).
const Geo = (() => {
  const ROUNDS = 5, MAXSEEN = 5000, PASSES = 3; // PASSES: oyun başına elle "başka sokak" hakkı
  const BAD_KEY = 'fe.geoBad';

  // Street View metadata servisi (ücretsiz). Google Cloud'da "Street View Static API" açıksa her nokta
  // gösterilmeden önce doğrulanır; kapalıysa bu adım kendiliğinden atlanır.
  const SV_KEY = 'AIzaSyAWkvrjsDnYY7x2N49tKXz4RfvU__Fn0Vg';

  // Sonuç ekranında "hangi mahalle" bilgisi için mahalle merkezleri (OSM)
  const PLACES = [
    ['Hürriyet', 38.29867, 27.17863], ['Emrez', 38.35783, 27.13083], ['Zafer', 38.3346, 27.10561],
    ['Aktepe', 38.35281, 27.13033], ['Sarnıç', 38.29841, 27.16926], ['Binbaşı Reşatbey', 38.35333, 27.13554],
    ['Fatih', 38.30296, 27.16603], ['Menderes', 38.29741, 27.16804], ['Atatürk', 38.2961, 27.1732],
    ['Irmak', 38.32266, 27.12419], ['Yeşil', 38.32024, 27.12551], ['Gazi', 38.32249, 27.12697],
    ['Atıfbey', 38.32159, 27.1294], ['Beyazevler', 38.34257, 27.14375], ['Dokuz Eylül', 38.32682, 27.13923],
    ['Gazikent', 38.31147, 27.14055], ['Sevgi', 38.31204, 27.13392],
  ];

  /* ---------- semtler ----------
     Her semt aynı büyüklükte: c = dairenin merkezi, yarıçap RAD (4 km²). Alan eşit olduğu için puan da her semtte aynı hesaplanır:
     küçük semtte oynayan kolay puan toplayamaz. Merkezler, sokakların dairede en yoğun ve en dengeli dağıldığı yer (denize kaymaz).
     Mahalle adları sadece Gaziemir ve Sarnıç için var. */
  const RAD = 1130;
  const REGIONS = [
    { id: 'gaziemir', name: 'Gaziemir', c: [38.3223, 27.1336], places: PLACES },
    { id: 'sarnic', name: 'Sarnıç', c: [38.3021, 27.1701], places: PLACES },
    { id: 'buca', name: 'Buca', c: [38.3868, 27.1772] },
    { id: 'esrefpasa', name: 'Eşrefpaşa', c: [38.4088, 27.132] },
    { id: 'ucyol', name: 'Üçyol', c: [38.4012, 27.119] },
    { id: 'goztepe', name: 'Göztepe', c: [38.395, 27.0905] },
    { id: 'balcova', name: 'Balçova', c: [38.3903, 27.0534] },
    { id: 'menderes', name: 'Menderes', c: [38.2551, 27.1344] }, // ilçe merkezi (Cumaovası)
    { id: 'bornova', name: 'Bornova', c: [38.466, 27.2167] },
    { id: 'karsiyaka', name: 'Karşıyaka', c: [38.4661, 27.1046] },
  ];
  // Sokak çizgileri semt-data.js'te gömülü: merkezden fark × 100000. İlk kullanımda [enlem, boylam] çiftlerine açılır,
  // m = o parçanın sonuna kadarki toplam uzunluk (rastgele konum uzunluğa göre seçilsin diye).
  function streets(r) {
    if (r.segs) return r.segs;
    const segs = []; let m = 0;
    for (const l of (typeof SEMT_ROADS !== 'undefined' && SEMT_ROADS[r.id]) || []) {
      const at = i => [r.c[0] + l[i] / 1e5, r.c[1] + l[i + 1] / 1e5];
      for (let i = 2; i < l.length; i += 2) { const a = at(i - 2), b = at(i); m += dist(a, b); segs.push({ a, b, m }); }
    }
    return (r.segs = segs);
  }
  const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));
  let R = REGIONS[0]; // oynanan semt (aynı anda tek oyun açık)

  /* ---------- yardımcılar ---------- */
  const rad = d => d * Math.PI / 180;
  const dist = (a, b) => { // haversine, metre
    const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]);
    const s = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2;
    return 6371000 * 2 * Math.asin(Math.sqrt(s));
  };
  const fmtDist = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',') + ' km';
  // Bütün semtler aynı büyüklükte, puan da aynı: 100 m ≈ 4.090, 300 m ≈ 2.740, 1 km ≈ 680.
  const score = m => m <= 25 ? 5000 : Math.round(5000 * Math.exp(-m / 500));
  const nearestPlace = p => (R.places || []).reduce((b, x) => { const d = dist(p, [x[1], x[2]]); return d < b[1] ? [x[0], d] : b; }, ['', Infinity])[0];
  const inside = p => dist(p, R.c) <= RAD; // semtin dairesi
  const r5 = n => Math.round(n * 1e5) / 1e5;
  // En iyi skorlar semt başına; eski kayıt tek sayıydı (Gaziemir)
  const bests = () => { const b = Store.get('geoBest', {}); return typeof b === 'number' ? { gaziemir: b } : (b || {}); };

  // Eski sürümün nokta listeleri artık kullanılmıyor, tarayıcıda yer kaplamasın
  try { Object.keys(localStorage).filter(k => k.startsWith('fe.geoPool')).forEach(k => localStorage.removeItem(k)); } catch (e) {}

  /* ---------- rastgele konum · daha önce oynananlar · görüntüsü olmayanlar ---------- */
  const seenList = () => Store.get('geoSeen', []);
  function markSeen(p) {
    const s = seenList();
    s.push([r5(p[0]), r5(p[1])]);
    Store.set('geoSeen', s.slice(-MAXSEEN));
  }
  // Görüntüsü olmadığı anlaşılan noktalar bu cihazda bir daha seçilmez.
  const badList = () => { try { return JSON.parse(localStorage.getItem(BAD_KEY)) || []; } catch (e) { return []; } };
  function markBad(p) {
    const b = badList(); b.push([r5(p[0]), r5(p[1])]);
    try { localStorage.setItem(BAD_KEY, JSON.stringify(b.slice(-3000))); } catch (e) {}
  }
  const near = (list, p, r) => list.some(s => Math.abs(s[0] - p[0]) < 0.0014 && Math.abs(s[1] - p[1]) < 0.0018 && dist(s, p) <= r);
  // Hazır liste yok: semtin bütün sokaklarından, uzunluğu kadar şansla, rastgele bir metre.
  function randomSpot() {
    const segs = streets(R), x = Math.random() * segs[segs.length - 1].m;
    let lo = 0, hi = segs.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (segs[mid].m < x) lo = mid + 1; else hi = mid; }
    const { a, b } = segs[lo], t = Math.random();
    return [r5(a[0] + (b[0] - a[0]) * t), r5(a[1] + (b[1] - a[1]) * t)];
  }
  // Oynanmış bir yerin yakınına düşme: önce 150 m uzağı dene, semt iyice gezildiyse mesafeyi kademeli kıs (oyun hiç tıkanmaz).
  // Aynı oyunun turları da birbirinden uzak olsun.
  function pickPoint(used) {
    const seen = seenList(), bad = badList();
    for (const [gap, apart] of [[150, 400], [100, 300], [60, 200], [30, 100], [0, 0]]) for (let i = 0; i < 150; i++) {
      const p = randomSpot();
      if (inside(p) && !near(bad, p, 25) && !(gap && near(seen, p, gap)) && !(apart && used.some(u => dist(u, p) < apart))) return p;
    }
    return randomSpot();
  }

  // Street View metadata ile doğrulama: görüntü varsa panoramanın gerçek konumuna "yapışır".
  let svCheck = 'unknown'; // 'on' | 'off'
  async function checkSV(p) {
    if (svCheck === 'off') return { ok: true, p, checked: false };
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
    try {
      const r = await fetch('https://maps.googleapis.com/maps/api/streetview/metadata?location=' + p[0] + ',' + p[1] + '&radius=60&source=outdoor&key=' + SV_KEY, { signal: ctl.signal });
      const j = await r.json();
      if (j.status === 'OK' && j.location) {
        if (svCheck !== 'on') console.info('[gaziemir] Street View doğrulaması açık.');
        svCheck = 'on';
        const s = [r5(j.location.lat), r5(j.location.lng)];
        return { ok: inside(s), p: s, checked: true };
      }
      if (j.status === 'ZERO_RESULTS' || j.status === 'NOT_FOUND') { svCheck = 'on'; return { ok: false, checked: true }; }
      svCheck = 'off'; // REQUEST_DENIED vb.: servis projede açık değil
      console.info('[gaziemir] Street View doğrulaması kullanılamıyor (' + j.status + '). Google Cloud\x27da "Street View Static API" açılırsa görüntüsüz noktalar otomatik elenir.', j.error_message || '');
      return { ok: true, p, checked: false };
    } catch (e) { return { ok: true, p, checked: false }; }
    finally { clearTimeout(to); }
  }

  /* ---------- Leaflet (sadece bu oyun açılınca yüklenir) ---------- */
  let leafletP = null;
  const loadLeaflet = () => leafletP || (leafletP = new Promise((ok, no) => {
    if (window.L) return ok(window.L);
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.append(css);
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = () => ok(window.L);
    s.onerror = () => { leafletP = null; no(new Error('Leaflet yüklenemedi')); };
    document.head.append(s);
  }));

  const svUrl = p => 'https://maps.google.com/maps?q=&layer=c&cbll=' + p[0] + ',' + p[1] +
    '&cbp=11,' + Math.floor(Math.random() * 360) + ',0,0,0&output=svembed';

  /* ---------- harita görünümü ---------- */
  // Merkezden m metre uzaklıkta 96 köşeli halka
  const circle = (c, m) => Array.from({ length: 96 }, (_, i) => { const a = i * Math.PI / 48; return [c[0] + m * Math.cos(a) / 111195, c[1] + m * Math.sin(a) / (111195 * Math.cos(rad(c[0])))]; });

  /* ---------- oyun ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n.toLocaleString('tr-TR');
  const lastRegion = () => { try { return localStorage.getItem('fe.geoRegion') || 'gaziemir'; } catch (e) { return 'gaziemir'; } };

  // Semt seçimi. Düelloda geri tuşu yok: odanın kendi üst çubuğu var.
  function picker(root, onPick, opts) {
    const b = bests(), last = lastRegion();
    root.innerHTML = `
      <section class="geo-pick">
        ${opts.duel ? '' : '<div class="top"><button class="back">← Oyunlar</button><span class="crumb">Semt 360°</span><span></span></div>'}
        <div class="gp-wrap">
          <div class="gp-head">
            <p class="geo-k">${opts.duel ? 'Herkes kendi semtinde oynar' : 'Semt 360°'}</p>
            <h1>Semtini seç</h1>
            <p>Gerçek bir sokağa düş, haritada yerini bul. Bütün semtler aynı büyüklükte.</p>
          </div>
          <div class="gp-grid">${REGIONS.map(r => `
            <button class="gp-r ${r.id === last ? 'on' : ''}" data-r="${r.id}"><b>${esc(r.name)}</b><small>${b[r.id] ? 'Rekorun ' + fmt(b[r.id]) : 'Henüz oynamadın'}</small></button>`).join('')}
          </div>
        </div>
      </section>`;
    if (!opts.duel) $('.back', root).onclick = () => Home.show('diger');
    root.querySelectorAll('[data-r]').forEach(x => x.onclick = () => {
      try { localStorage.setItem('fe.geoRegion', x.dataset.r); } catch (e) {}
      onPick(x.dataset.r);
    });
  }

  // opts.two = [ad, ad]: tahtada iki kişi. Aynı sokağa bakıp sırayla işaretlerler; ilk işaret, ikincisi konana kadar gizlenir ve her tur öbürü başlar.
  // Biri onaylayınca öbürüne CD saniye kalır: süre dolarsa haritadaki iğnesi sayılır, iğnesi yoksa o tur 0 puan alır.
  // Tek oyun (5 tur; iki kişide 6). opts.duel = { progress(tur, toplam), done(toplam, log) } verilirse sonuç ekranını düello çizer.
  function play(root, region, opts, repick) {
    R = region;
    const duel = opts.duel, two = opts.two || null, N = two ? 6 : ROUNDS, COL = ['#ff5664', '#4a98ff'], CD = 60;
    root.innerHTML = `
      <section class="geo">
        <iframe class="geo-sv" id="sv" title="360° sokak görünümü" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>
        <div class="geo-load" id="load"><span class="geo-spin"></span><p>${esc(R.name)} sokakları yükleniyor…</p></div>
        <div class="top geo-top">
          ${duel ? '<span></span>' : '<button class="back">← Çık</button>'}
          <span class="crumb">${esc(R.name)}</span>
          <div class="geo-hud"><span>Tur <b id="rd">1/${N}</b></span>${two ? two.map((n, i) => `<span class="g2" data-s="${i}">${esc(n)} <b>0</b></span>`).join('') : '<span><b id="tot">0</b> puan</span>'}<span class="geo-cd" role="timer" hidden></span><button class="sbtn" id="skip" title="Bu oyunda ${PASSES} kez başka sokağa geçebilirsin"></button></div>
        </div>
        <button class="geo-fab" id="fab" type="button" aria-label="Haritayı aç"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg><span id="fabt">Harita</span></button>
        <div class="geo-map" id="gm" role="region" aria-label="Tahmin haritası">
          <div class="gm-head">
            <span class="gm-t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg><b>${esc(R.name)}</b></span>
            <span class="gm-sub" id="gsub"></span><span class="geo-cd" aria-hidden="true" hidden></span>
            <button class="gm-x" id="mclose" type="button" aria-label="Haritayı kapat" title="Haritayı kapat (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          </div>
          <div class="geo-mapbox" id="map"></div>
          <button class="gm-cover" id="cover" type="button" aria-label="Haritayı aç"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg>Haritayı aç</span></button>
          <div class="geo-acts">
            <p class="geo-tip" id="tip">Haritada tahmin ettiğin yere dokun</p>
            <button class="big" id="guess" disabled>Tahmin et</button>
          </div>
          <div class="gm-res" id="gres"></div>
        </div>
        <div class="geo-res" id="res" hidden></div>
      </section>`;
    const q = s => $(s, root);
    const sv = q('#sv'), load = q('#load'), gm = q('#gm'), res = q('#res'), guessB = q('#guess'), tip = q('#tip'), gres = q('#gres'), geo = q('.geo');
    const touch = matchMedia('(hover: none)').matches;
    const mobile = matchMedia('(max-aspect-ratio: 1/1)');
    let alive = true, map = null, L = null, layer = null, zone = null, pick = null, done = false;
    let round = 0, total = 0, cur = null, log = [], used = [], who = 0, picks = [null, null], tots = [0, 0], wins = [0, 0], cdT = null, busy = false, watchdog = null, passes = PASSES;
    const drawSkip = () => { const b = q('#skip'); b.textContent = passes ? `Başka sokak (${passes})` : 'Pas hakkın bitti'; b.disabled = !passes; };
    drawSkip();

    // Geri dönüşler ana sayfanın en üstüne değil, Diğer Oyunlar listesine
    const toList = () => Home.show('diger');
    if (!duel) q('.back').onclick = repick;

    /* Harita: her cihazda aynı iki durum.
       Kapalı: bilgisayar/tahtada köşede küçük önizleme (üstünde "Haritayı aç" örtüsü, yanlışlıkla işaret konmaz),
               telefonda tamamen gizli, sağ altta "Harita" tuşu.
       Açık:   büyük panel; kapat tuşu haritanın üstünde değil kendi başlık şeridinde, zoom tuşları sol altta.
       Fareyle üzerine gelince büyüme yok (tahtada takılı kalıyordu); açmak/kapatmak hep bilinçli bir dokunuş. */
    const isOpen = () => gm.classList.contains('open');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    function setOpen(on, anim = true) {
      if (on === isOpen()) return;
      const a = gm.getBoundingClientRect();
      gm.classList.toggle('open', on); geo.classList.toggle('map-open', on);
      if (map) { map.invalidateSize({ animate: false }); if (!pick) map.fitBounds(zone, { animate: false, padding: [14, 14] }); }
      q('#gsub').textContent = on ? (done ? 'Tur sonucu' : pick ? 'İşaretlendi' : two ? two[who] + ' işaretliyor' : 'Sokak parlak dairenin içinde') : '';
      // Bilgisayar/tahtada köşeden büyüyüp küçülme (FLIP: son boyuta geç, eskisinden ölçekleyerek gel). Telefonda CSS kaydırması.
      if (!anim || mobile.matches || calm.matches || !a.width) return;
      const b = gm.getBoundingClientRect();
      if (!b.width) return;
      gm.animate([{ transform: `scale(${a.width / b.width},${a.height / b.height})`, opacity: on ? .6 : 1 }, { transform: 'none', opacity: 1 }],
        { duration: 460, easing: 'cubic-bezier(.22,.8,.24,1)' });
    }
    q('#fab').onclick = () => setOpen(true);
    q('#cover').onclick = () => setOpen(true);
    q('#mclose').onclick = e => { e.stopPropagation(); setOpen(false); };
    const onKey = e => { if (e.key === 'Escape' && isOpen()) setOpen(false); };
    document.addEventListener('keydown', onKey);
    // Harita her boyut değiştirdiğinde (büyüme/küçülme animasyonu dahil) döşemeleri yeniden yerleştir.
    const ro = new ResizeObserver(() => { if (map) map.invalidateSize({ animate: false }); });
    ro.observe(q('#map'));

    function resetMap() {
      layer.clearLayers(); pick = null;
      guessB.disabled = true; tip.textContent = touch ? 'Tahmin ettiğin yere dokun' : 'Tahmin ettiğin yere tıkla';
      if (two) { stopCd(); picks = [null, null]; turn((round - 1) % 2); }
      map.fitBounds(zone, { animate: false, padding: [14, 14] });
    }

    // İki kişide sıra: panel ve iğne sıradakinin renginde
    function turn(i) {
      who = i; geo.dataset.turn = i; pick = null; guessB.disabled = true;
      tip.textContent = two[i] + ', tahmin ettiğin yere dokun'; q('#gsub').textContent = isOpen() ? two[i] + ' işaretliyor' : '';
      geo.querySelectorAll('.g2').forEach((e, k) => e.classList.toggle('on', k === i));
    }
    // Geri sayım: üst şeritte ve haritanın başlığında; son 10 saniyede kırmızı
    const cds = root.querySelectorAll('.geo-cd');
    function stopCd() { clearInterval(cdT); cdT = null; cds.forEach(e => { e.hidden = true; }); }
    function startCd() {
      const end = Date.now() + CD * 1000;
      const tick = () => {
        const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        cds.forEach(e => { e.hidden = false; e.textContent = s + ' sn'; e.classList.toggle('low', s <= 10); });
        if (!s) { picks[who] = pick; reveal2(); }
      };
      stopCd(); cdT = setInterval(tick, 250); tick();
    }
    // Tahminden gerçek yere çizgi, ortasında uzaklık
    function trace(p, m, color) {
      L.polyline([p, cur], { className: 'geo-line', color: '#0d1615', weight: 9, opacity: .55, interactive: false }).addTo(layer);
      L.polyline([p, cur], { className: 'geo-line', color, weight: 4, interactive: false }).addTo(layer);
      if (m > 60) L.marker([(p[0] + cur[0]) / 2, (p[1] + cur[1]) / 2], { icon: L.divIcon({ className: 'geo-m', html: '<b>' + fmtDist(m) + '</b>', iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(layer);
    }

    // Rastgele, oynanmamış bir konum; Street View servisi açıksa görüntüsü de doğrulanmış.
    async function findPoint() {
      for (let tries = 0; tries < 15 && alive; tries++) {
        const p = pickPoint(used), c = await checkSV(p);
        if (!c.ok) { markBad(p); continue; }
        used.push(c.p);
        return c.p;
      }
      const p = pickPoint(used); // servis arka arkaya "görüntü yok" dedi: oyunu bekletme
      used.push(p);
      return p;
    }

    // Noktayı ekrana getir. Iframe 8 sn içinde yüklenmezse oyuncuyu bekletmeden başka sokağa geç (pas hakkından düşmez).
    function show(p) {
      cur = p;
      markSeen(p); // açılan her nokta "oynandı" sayılır
      load.hidden = false;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => { if (alive && !load.hidden) autoSkip('Görüntü gelmedi, başka sokağa geçiliyor…'); }, 8000);
      sv.onload = () => { if (!alive) return; clearTimeout(watchdog); load.hidden = true; };
      sv.onerror = () => { if (alive) autoSkip('Görüntü açılamadı, başka sokağa geçiliyor…'); };
      sv.src = svUrl(p);
      resetMap();
    }

    async function autoSkip(msg) {
      if (busy || !cur || done || !res.hidden) return;
      busy = true;
      markBad(cur);
      load.hidden = false; load.querySelector('p').textContent = msg;
      const p = await findPoint();
      busy = false;
      if (!alive) return;
      show(p);
    }

    async function next() {
      if (busy) return;
      if (round >= N) return finish();
      busy = true;
      res.hidden = true; gm.hidden = false; done = false; gm.classList.remove('done'); geo.classList.remove('over'); setOpen(false, false);
      q('#fabt').textContent = 'Harita';
      load.hidden = false; load.querySelector('p').textContent = 'Sokağa ışınlanılıyor…';
      const p = await findPoint();
      busy = false;
      if (!alive) return;
      round++;
      q('#rd').textContent = round + '/' + N;
      show(p);
    }

    function guess2() {
      picks[who] = pick;
      if (!picks[1 - who]) { layer.clearLayers(); turn(1 - who); return startCd(); }
      reveal2();
    }
    function reveal2() {
      stopCd();
      const ms = picks.map(p => p ? dist(p, cur) : null), ps = ms.map(m => m == null ? 0 : score(m)), place = nearestPlace(cur), w = ps[0] === ps[1] ? -1 : ps[0] > ps[1] ? 0 : 1;
      ps.forEach((x, i) => { tots[i] += x; geo.querySelectorAll('.g2 b')[i].textContent = fmt(tots[i]); }); if (w >= 0) wins[w]++;
      guessB.disabled = true; done = true; pick = null; gm.classList.add('done'); q('#fabt').textContent = 'Sonuç'; delete geo.dataset.turn; geo.querySelectorAll('.g2').forEach(e => e.classList.remove('on'));
      layer.clearLayers();
      picks.forEach((p, i) => { if (!p) return; trace(p, ms[i], COL[i]); L.marker(p, { icon: Harita.pin(COL[i]), keyboard: false, interactive: false }).addTo(layer); });
      L.marker(cur, { icon: Harita.flag(), keyboard: false, interactive: false }).addTo(layer);
      gres.innerHTML = `
        <div class="gm-2">${two.map((n, i) => `<p data-s="${i}" class="${w === i ? 'win' : ''}"><span>${esc(n)}</span><b>${ms[i] == null ? 'Süresi doldu' : fmtDist(ms[i])}</b><i>+${fmt(ps[i])}</i></p>`).join('')}</div>
        ${place ? `<p class="geo-sub">Burası <b>${esc(place)} mahallesi</b></p>` : ''}
        <button class="big" id="nx">${round >= N ? 'Sonucu gör' : 'Sonraki sokak'}</button>`;
      q('#nx').onclick = next;
      setOpen(true); q('#gsub').textContent = 'Tur sonucu';
      setTimeout(() => { if (!alive) return; map.invalidateSize(); map.fitBounds(L.latLngBounds([...picks.filter(Boolean), cur]).pad(0.35), { maxZoom: 17, paddingTopLeft: [0, 40] }); }, 120);
    }

    function guess() {
      if (!pick || !cur) return;
      if (two) return guess2();
      const m = dist(pick, cur), pts = score(m), place = nearestPlace(cur);
      total += pts; log.push({ m, pts, place: place || R.name });
      q('#tot').textContent = fmt(total);
      if (duel) duel.progress(round, total);
      guessB.disabled = true; done = true; gm.classList.add('done');
      q('#fabt').textContent = 'Sonuç';
      trace(pick, m, '#ffc23d'); // gerçek yer bayrakla
      L.marker(cur, { icon: Harita.flag(), keyboard: false, interactive: false }).addTo(layer);
      const last = round >= N;
      // Tur sonucu haritanın alt şeridinde: harita ile sonuç kartı artık üst üste binmez
      gres.innerHTML = `
        <div class="gm-r1"><span class="geo-k">Tur ${round} / ${ROUNDS}</span><b class="gm-d">${fmtDist(m)}</b><span class="gm-p">+${fmt(pts)}</span></div>
        <div class="geo-bar"><i style="width:${(pts / 50).toFixed(1)}%"></i></div>
        ${place ? `<p class="geo-sub">Burası <b>${esc(place)} mahallesi</b></p>` : ''}
        <button class="big" id="nx">${last ? 'Sonucu gör' : 'Sonraki sokak'}</button>`;
      q('#nx').onclick = next;
      setOpen(true);
      q('#gsub').textContent = 'Tur sonucu';
      setTimeout(() => { if (!alive) return; map.invalidateSize(); map.fitBounds(L.latLngBounds([pick, cur]).pad(0.35), { maxZoom: 17, paddingTopLeft: [0, 40] }); }, 120);
    }

    function finish() {
      gm.hidden = true; geo.classList.add('over');
      if (duel) { res.hidden = true; return duel.done(total, log); }
      if (two) {
        const w = tots[0] === tots[1] ? -1 : tots[0] > tots[1] ? 0 : 1;
        res.innerHTML = `
          <div class="geo-card wide geo-2">
            <h2 class="mp-win">${w < 0 ? 'Berabere!' : esc(two[w]) + ' kazandı!'}</h2>
            <div class="du-end">${two.map((n, i) => `<div data-s="${i}" class="${w === i ? 'win' : ''}"><b>${esc(n)}</b><strong>${fmt(tots[i])}</strong><small>${wins[i]} turda daha yakındı</small></div>`).join('')}</div>
            <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="pick">Semt değiştir</button><button class="big ghost" id="home">Diğer oyunlar</button></div>
          </div>`;
        res.hidden = false;
        q('#again').onclick = () => { round = 0; tots = [0, 0]; wins = [0, 0]; passes = PASSES; drawSkip(); geo.querySelectorAll('.g2 b').forEach(b => { b.textContent = '0'; }); next(); };
        q('#pick').onclick = repick; q('#home').onclick = toList;
        return;
      }
      // liderlik tablosu: rekor mu? (cihazdaki semt rekoruna göre)
      const b = bests(), before = b[R.id] || 0;
      if (total > before) { b[R.id] = total; Store.set('geoBest', b); }
      if (window.FE) FE.logScore('geo', total, { mode: 'solo', pb: total > before, region: R.id });
      const best = log.reduce((x, y) => y.m < x.m ? y : x, log[0]);
      res.innerHTML = `
        <div class="geo-card wide">
          <p class="geo-k">Semt 360° · ${esc(R.name)} · oyun bitti</p>
          <p class="geo-big">${fmt(total)}<small> / ${fmt(ROUNDS * 5000)}</small></p>
          <p class="geo-sub">${total >= 20000 ? esc(R.name) + '\'yı avucunun içi gibi biliyorsun.' : total >= 12000 ? 'Sokakları iyi tanıyorsun.' : 'Sokaklar seni şaşırttı. Bir oyun daha?'}${total > before && before ? ' <b>Yeni rekor!</b>' : ''}</p>
          <ol class="geo-log">${log.map((x, i) => `<li><span>${i + 1}. tur · ${esc(x.place)}</span><b>${fmtDist(x.m)}</b><i>+${fmt(x.pts)}</i></li>`).join('')}</ol>
          ${best ? `<p class="geo-sub">En iyi tahmin: <b>${fmtDist(best.m)}</b></p>` : ''}
          <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="pick">Semt değiştir</button><button class="big ghost" id="home">Diğer Oyunlar</button></div>
        </div>`;
      res.hidden = false;
      q('#again').onclick = () => { round = 0; total = 0; log = []; used = []; passes = PASSES; drawSkip(); q('#tot').textContent = '0'; next(); };
      q('#pick').onclick = repick;
      q('#home').onclick = toList;
    }

    // Elle "başka sokak": oyun başına PASSES hak; bitince bu sokakta tahmin edilir. Geçilen yer bir daha seçilmez.
    // Otomatik geçişler (görüntü gelmedi / doğrulamada görüntüsüz çıktı) haktan düşmez.
    q('#skip').onclick = () => {
      if (!passes || busy || !cur || done || !res.hidden || picks.some(Boolean)) return; // iki kişide ilk işaret konduysa sokak değişmez
      passes--; drawSkip();
      autoSkip('Başka bir sokağa geçiliyor…');
    };
    guessB.onclick = guess;

    (async () => {
      try {
        if (!streets(R).length) throw new Error('Sokak çizgileri yok: semt-data.js yüklenemedi');
        const Lx = await loadLeaflet();
        if (!alive) return;
        L = Lx;
        // Zoom tuşları sol altta (kapat tuşu ayrı başlık şeridinde, çakışmaz). Dokunmatikte iki parmak yeterli.
        zone = L.latLng(R.c).toBounds(RAD * 2);
        map = L.map(q('#map'), { zoomControl: false, attributionControl: true, minZoom: 13, zoomSnap: .25, maxBounds: zone.pad(.6), maxBoundsViscosity: .9 });
        if (!touch) L.control.zoom({ position: 'bottomleft' }).addTo(map);
        Harita.layer(map);
        // Semt = parlak daire: dışı salonun rengiyle kararır, sınır tek düz çizgi
        const ring = circle(R.c, RAD), far = [[-85, -179], [-85, 179], [85, 179], [85, -179]];
        L.polygon([far, ring], { stroke: false, fillColor: '#0d1615', fillOpacity: .72, interactive: false }).addTo(map);
        L.polygon(ring, { color: '#0d1615', weight: 9, opacity: .5, fill: false, interactive: false }).addTo(map);
        L.polygon(ring, { color: '#fff0cc', weight: 4, fill: false, interactive: false }).addTo(map);
        layer = L.layerGroup().addTo(map);
        map.on('click', e => {
          if (done || !cur || !isOpen()) return; // kapalıyken "Haritayı aç" örtüsü tıklamayı alır
          const p = [e.latlng.lat, e.latlng.lng];
          if (!inside(p)) { tip.textContent = 'Sokak dairenin dışında olamaz, içine dokun'; return; }
          pick = p;
          layer.clearLayers();
          L.marker(pick, { icon: Harita.pin(two ? COL[who] : undefined), keyboard: false }).addTo(layer);
          guessB.disabled = false; tip.textContent = 'Emin misin? Yerini değiştirmek için tekrar dokun';
          q('#gsub').textContent = 'İşaretlendi';
        });
        next();
      } catch (e) {
        console.error('[semt360] Oyun başlatılamadı:', e);
        load.querySelector('.geo-spin')?.remove();
        load.querySelector('p').textContent = 'Harita ya da sokak listesi yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.';
      }
    })();

    return () => { alive = false; clearTimeout(watchdog); clearInterval(cdT); ro.disconnect(); document.removeEventListener('keydown', onKey); if (map) map.remove(); };
  }

  return {
    leaflet: loadLeaflet, // Futbol Haritası (mp/games/harita.js) da kullanır
    REGIONS: REGIONS.map(r => ({ id: r.id, name: r.name })),
    name: id => (REG[id] || REG.gaziemir).name,
    // opts: { region, duel, onPick } — region verilmezse önce semt seçtirilir
    mount(root, opts = {}) {
      let stop = null;
      const back = () => { if (stop) stop(); stop = null; picker(root, go, opts); };
      const go = id => { if (opts.onPick) opts.onPick(id); stop = play(root, REG[id] || REGIONS[0], opts, back); };
      // Tahtada ortak başlangıç ekranı, düelloda odanın içinde semt seçimi
      const setup = () => {
        if (stop) stop();
        const b = bests(); let id = lastRegion();
        loadLeaflet().then(Harita.warm, () => {});
        stop = Start.mount(root, {
          icon: 'pin', no: '16', title: 'Semt 360°', line: 'Gerçek bir İzmir sokağına düş, haritada yerini bul.', list: 'diger', modes: ['two', 'solo', 'online'], invite: 'geo',
          rules: m => m === 'two' ? ['İkiniz de aynı sokağa bakarsınız. Tabelaları ve binaları inceleyin.', '<b>Sırayla</b> haritada yerini işaretlersiniz. İlk işaret, ikincisi konana kadar gizli kalır; o sırada öbürü bakmasın.', 'Biriniz onaylayınca öbürünün <b>1 dakikası</b> başlar. Süre dolarsa haritadaki iğnesi sayılır, iğne yoksa 0 puan.', 'Yakın olan daha çok puan alır: tur başına en fazla <b>5.000</b>. 6 tur oynanır, her tur öbürünüz başlar.'] : ['Bir sokağın ortasındasın. Etrafına bak, tabelaları ve binaları incele.', 'Haritada olduğun yeri işaretle. Ne kadar yakınsan o kadar puan: tur başına en fazla <b>5.000</b>.', ROUNDS + ' tur oynanır. Her semtin ayrı haftalık birincisi var.'],
          opts: [{ label: 'Semtini seç', main: true, only: ['two', 'solo'], vals: REGIONS.map(r => [r.id, r.name]), val: id, set: v => { id = v; try { localStorage.setItem('fe.geoRegion', v); } catch (e) {} } }],
          note: m => (b[id] && m === 'solo' ? 'Bu semtte rekorun: <b>' + fmt(b[id]) + '</b>' : ''),
          go: a => { stop = play(root, REG[id] || REGIONS[0], a.mode === 'two' ? { ...opts, two: a.names } : opts, setup); },
        });
      };
      if (opts.region) go(opts.region); else if (opts.duel) picker(root, go, opts); else setup();
      return () => { if (stop) stop(); };
    },
  };
})();
