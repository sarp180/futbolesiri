// Tasarım Stüdyosu: tasarım düzeni (sayfa mimarisi) ve renk teması birbirinden bağımsız seçilir;
// arka plan, kart, tipografi ve efektler de ayrı ayarlardır. "Tasarıma göre" seçenekleri düzenin kendi varsayılanını kullanır.
// Kayıt (cihaza özel, localStorage): fe.layout = düzen, fe.color = renk teması, fe.studio = diğer ayarlar.
// <head>'de eşzamanlı yüklenir: ayarlar sayfa boyanmadan önce <html>'e yazılır (yanıp sönme olmaz).
// Uygulama: <html> üzerindeki data-* öznitelikleri + renk değişkenleri; görünüm layouts.css'te, ana sayfa yerleşimi layouts.js'te.
// Önizleme: stüdyo, sitenin kendisini (index.html?preview) bir çerçevede taslak ayarlarla açar; Uygula'ya basılana kadar hiçbir şey kaydedilmez.
(() => {
  const PREVIEW = /[?&]preview\b/.test(location.search);
  const LAYOUTS = {
    salon:     { name: 'Sahne', desc: 'Sitenin ana tasarımı. Her oyunun kendi rengi ve üç boyutlu nesnesi var; bütün oyunlar tek ekranda durur.', sahne: true, nh: 255, ns: 26, bg: 'minimal', card: 'solid', font: 'salon' },
    akis:      { name: 'Akış', desc: 'Sade ve ferah. Girişte oyunların üç boyutlu modelleri akar, topu kaleye kaydırınca oyunlar yerlerine dağılır.', sahne: true, tur: 'akis', light: true, nh: 220, ns: 14, bg: 'minimal', card: 'solid', font: 'salon' },
    petek:     { name: 'Petek', desc: 'Gece maçı havasında. Oyunlar bir topun altıgen parçaları: top dönerek gelir, açılır; dokunduğun parça kendi rengiyle yanıp başlangıç ekranına büyür.', sahne: true, tur: 'petek', nh: 240, ns: 8, bg: 'minimal', card: 'solid', font: 'salon' },
    midnight:  { name: 'Midnight Gaming', desc: 'Derin gece mavisi, katmanlı yüzeyler, ortada büyük giriş ve ayrı istatistik şeridi.', bg: 'atmos', card: 'glass', font: 'modern' },
    arctic:    { name: 'Arctic Minimal', desc: 'Açık ve ferah. Sola hizalı giriş, ince çizgiler, liste düzeninde oyunlar.', light: true, nh: 212, ns: 22, bg: 'minimal', card: 'outlined', font: 'minimal' },
    arena:     { name: 'Football Arena', desc: 'Stadyum havası: skor tabelası, maç kartları, öne çıkan günün oyuncusu ve liderlik.', nh: 150, ns: 42, bg: 'pitch', card: 'solid', font: 'sport' },
    dashboard: { name: 'Esports Dashboard', desc: 'Yan menü, kompakt oyun merkezi, sağda profil, arkadaşlar ve haftalık liderlik.', nh: 222, ns: 10, bg: 'grid', card: 'solid', font: 'geo' },
    tahta:     { name: 'Okul Tahtası', desc: 'Akıllı tahta için yeşil tebeşir tahtası. Kendi renkleri ve yazısı var.', tahta: true },
  };
  // ns: koyu zeminin doygunluğu (düzenin kendi zemin rengi yoksa paletinki kullanılır)
  const PALETTES = {
    amber:    { name: 'Salon Kehribarı', hex: '#ffc23d', ns: 26 },
    grass:    { name: 'Çim Yeşili',      hex: '#0b7a43', ns: 30 },
    blue:     { name: 'Midnight Blue',   hex: '#3b82f6', ns: 52 },
    purple:   { name: 'Midnight Purple', hex: '#8b5cf6', ns: 42 },
    emerald:  { name: 'Emerald',         hex: '#10b981', ns: 32 },
    crimson:  { name: 'Crimson',         hex: '#e5394f', ns: 26 },
    arctic:   { name: 'Arctic Light',    hex: '#3d8fd6', ns: 18, light: true },
    graphite: { name: 'Graphite',        hex: '#8b98ad', ns: 7 },
  };
  const BGS = { minimal: 'Minimal', atmos: 'Atmosferik', geo: 'Geometrik', grid: 'Izgara', pitch: 'Futbol sahası', glow: 'Işık' };
  const CARDS = { glass: 'Cam', solid: 'Dolu', minimal: 'Sade', elevated: 'Yükseltilmiş', outlined: 'Çizgili' };
  const FONTS = { salon: 'Salon', modern: 'Modern', geo: 'Geometrik', minimal: 'Minimal', sport: 'Sportif' };
  const BRIGHT = { auto: 'Tasarıma göre', dark: 'Karanlık', light: 'Aydınlık', system: 'Sistem' };
  const DEF = { layout: 'salon', palette: 'amber', accent: '', bright: 'auto', bg: 'auto', bgi: 60, card: 'auto', border: 50, shadow: 50, font: 'auto', anim: true, hover: true, bgmove: true, glow: 50, motion: 50 };
  // Midnight Blue, sitenin özgün mavisi: üretmek yerine eski değerleri birebir koru
  const AMBER = ['255,194,61', '255,221,150', '210,150,30', '255,204,95', '255,232,185', '120,80,10', '255,210,120', '190,130,20'];
  const BLUE = ['59,130,246', '147,197,253', '37,99,235', '96,165,250', '191,219,254', '30,64,175', '125,176,255', '29,78,216'];

  const num = (v, d) => Number.isFinite(+v) ? Math.max(0, Math.min(100, +v)) : d;
  function clean(s) {
    const o = Object.assign({}, DEF, s || {});
    if (!LAYOUTS[o.layout]) o.layout = DEF.layout;
    if (!PALETTES[o.palette]) o.palette = DEF.palette;
    if (!/^#[0-9a-f]{6}$/i.test(o.accent)) o.accent = '';
    if (!BRIGHT[o.bright]) o.bright = 'auto';
    if (o.bg !== 'auto' && !BGS[o.bg]) o.bg = 'auto';
    if (o.card !== 'auto' && !CARDS[o.card]) o.card = 'auto';
    if (o.font !== 'auto' && !FONTS[o.font]) o.font = 'auto';
    for (const k of ['bgi', 'border', 'shadow', 'glow', 'motion']) o[k] = num(o[k], DEF[k]);
    for (const k of ['anim', 'hover', 'bgmove']) o[k] = o[k] !== false;
    return o;
  }
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const json = k => { try { return JSON.parse(read(k)); } catch (e) { return null; } };
  function load() {
    const s = Object.assign({}, json('fe.studio') || {}, json('fe.color') || {});
    const lay = read('fe.layout');
    if (lay) s.layout = lay;
    else if (read('fe.theme') === 'tahta') s.layout = 'tahta';           // eski tek tuşlu tema seçimi
    if (!json('fe.color') && read('fe.theme') === 'light') s.bright = 'light';
    // Eski varsayılan (Midnight Gaming) bir kez yeni ana tasarıma taşınır; sonradan bilerek seçilirse kalır (fe.d2)
    if (s.layout === 'midnight' && !read('fe.d2')) { s.layout = 'salon'; if (!s.accent && s.palette === 'blue') s.palette = 'amber'; }
    return clean(s);
  }
  let S = load();

  /* ---------------- renk hesabı ---------------- */
  const hexHsl = hex => {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l * 100];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s * 100, l * 100];
  };
  const hsl = (h, s, l) => {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
    return f(0) + ',' + f(8) + ',' + f(4);
  };
  // b1..b8: style.css'teki vurgu kanalları (b1 ana renk, b2/b4/b5/b7 açık, b3/b6/b8 koyu tonlar)
  const LADDER = [60, 79, 52, 68, 88, 38, 74, 46];
  // Yeşil/camgöbeği gibi parlak tonlar aynı açıklıkta maviden çok daha açık görünür: beyaz yazı okunsun diye
  // ana tonun parlaklığı Midnight Blue'nunkini (#3b82f6 ≈ 0.23) geçmeyene kadar bütün merdiven koyulaştırılır.
  const lum = rgb => rgb.split(',').map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const ramp = hex => {
    const [h, s] = hexHsl(hex), sat = Math.min(s, 92);
    let d = 0; while (d < 40 && lum(hsl(h, sat, LADDER[0] - d)) > .235) d += 2;
    return LADDER.map(l => hsl(h, sat, Math.max(20, l - d * (l > 70 ? .4 : 1))));
  };
  const toHex = rgb => '#' + rgb.split(',').map(x => (+x).toString(16).padStart(2, '0')).join('');

  const mql = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : null;
  // Ayarların sayfaya yansıyan hali: "auto" seçenekleri düzenin varsayılanına çözülür
  function resolve(s) {
    const L = LAYOUTS[s.layout], P = PALETTES[s.palette];
    if (L.tahta) return { layout: 'tahta', mode: 'tahta' };
    // Tasarıma göre: Sahne ve Petek karanlık, Akış aydınlık başlar; ötekilerde açık renkli palet de aydınlık yapar
    const light = s.bright === 'light' || (s.bright === 'system' && !!(mql && mql.matches)) || (s.bright === 'auto' && !!(L.light || (!L.sahne && P.light)));
    return { layout: L.tur ? 'salon' : s.layout, tur: L.tur || '', mode: light ? 'light' : 'dark', bg: s.bg === 'auto' ? L.bg : s.bg, card: s.card === 'auto' ? L.card : s.card, font: s.font === 'auto' ? L.font : s.font };
  }
  const VARS = ['--b1', '--b2', '--b3', '--b4', '--b5', '--b6', '--b7', '--b8', '--n1', '--n2', '--n3', '--bg', '--bg2'];
  function apply(s = S) {
    const r = document.documentElement, st = r.style, R = resolve(s), L = LAYOUTS[s.layout], P = PALETTES[s.palette];
    r.dataset.layout = R.layout; if (R.tur) r.dataset.sahne = R.tur; else delete r.dataset.sahne; // Akış, Sahne'nin sade türüdür: iç ekranlar ortak
    // Sahne ailesinin karanlık değerleri sahne.css'te [data-theme="dark"] altında; öteki düzenlerde karanlık, özniteliğin yokluğudur
    if (R.mode === 'dark' && !L.sahne) delete r.dataset.theme; else r.dataset.theme = R.mode;
    let bg = '#17331f';
    if (R.mode === 'tahta') {
      // tahtanın kendi renkleri, zemini ve yazısı var
      VARS.forEach(v => st.removeProperty(v));
      for (const k of ['bg', 'card', 'font']) delete r.dataset[k];
    } else {
      const hex = s.accent || P.hex;
      (s.accent ? ramp(s.accent) : L.sahne ? ramp('#5b3fd6') : s.palette === 'blue' ? BLUE : s.palette === 'amber' ? AMBER : ramp(P.hex)).forEach((c, i) => st.setProperty('--b' + (i + 1), c));
      // zemin: düzenin kendi tonu (Arena yeşil, Dashboard grafit…), yoksa paletin tonu
      const h = L.nh != null ? L.nh : hexHsl(hex)[0], ns = L.ns != null ? L.ns : s.accent ? 30 : P.ns;
      st.setProperty('--n1', hsl(h, ns * .8, 8)); st.setProperty('--n2', hsl(h, ns, 9.5)); st.setProperty('--n3', hsl(h, ns * 1.2, 3.5));
      const light = R.mode === 'light';
      bg = hsl(h, light ? ns * .9 : ns, light ? 95.5 : 5);
      st.setProperty('--bg', `rgb(${bg})`); st.setProperty('--bg2', `rgb(${hsl(h, light ? ns * .9 : ns, light ? 98.5 : 8.5)})`);
      bg = toHex(bg);
      r.dataset.bg = R.bg; r.dataset.card = R.card; r.dataset.font = R.font;
    }
    st.setProperty('--bg-k', (s.bgi / 60).toFixed(2));
    st.setProperty('--card-border', (s.border / 50).toFixed(2));
    st.setProperty('--shadow-k', (s.shadow / 50).toFixed(2));
    st.setProperty('--glow-k', (s.glow / 50).toFixed(2));
    st.setProperty('--motion', (s.motion / 50).toFixed(2));
    r.dataset.anim = s.anim ? 'on' : 'off';
    r.dataset.hover = s.hover ? 'on' : 'off';
    r.dataset.bgmove = s.bgmove ? 'on' : 'off';
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = !L.sahne ? bg : R.mode === 'dark' ? '#221d32' : '#ffb35c'; // ana tasarımda rengi sonra sahne.js oyuna göre kurar
    window.dispatchEvent(new Event('fe:tema'));
  }
  function save() {
    try {
      localStorage.setItem('fe.layout', S.layout); localStorage.setItem('fe.d2', '1');
      localStorage.setItem('fe.color', JSON.stringify({ palette: S.palette, accent: S.accent, bright: S.bright }));
      const rest = Object.assign({}, S); delete rest.layout; delete rest.palette; delete rest.accent; delete rest.bright;
      localStorage.setItem('fe.studio', JSON.stringify(rest));
      localStorage.setItem('fe.theme', resolve(S).mode);
    } catch (e) {}
  }
  // Ana sayfanın yerleşimi düzene göre JS ile kurulur: düzen değişince açıksa yeniden çiz
  const rehome = () => { if (window.Home && document.querySelector('#app > .home')) window.Home.show(); };
  const yuz = () => { const R = resolve(S); return R.layout + (R.tur || ''); };
  function commit(next) {
    const before = yuz(), r = document.documentElement;
    S = clean(next);
    r.classList.add('theme-anim'); setTimeout(() => r.classList.remove('theme-anim'), 450);
    apply(); save();
    if (yuz() !== before) rehome();
  }
  // Karanlık ↔ aydınlık: üst çubuktaki güneş/ay tuşu (index.html Theme). Yeni görünüm tuştan başlayan bir daireyle açılır;
  // tarayıcı görünüm geçişini bilmiyorsa renkler yumuşayarak değişir, hareket kapalıysa iki görünüm birbirine karışır.
  function ton(tus) {
    const R = resolve(S), r = document.documentElement; if (R.mode === 'tahta') return;
    const yap = () => { S = clean(Object.assign({}, S, { bright: R.mode === 'dark' ? 'light' : 'dark' })); apply(); save(); };
    if (!document.startViewTransition) { r.classList.add('theme-anim'); setTimeout(() => r.classList.remove('theme-anim'), 450); return yap(); }
    const k = tus.getBoundingClientRect(), x = k.left + k.width / 2, y = k.top + k.height / 2, az = !S.anim || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!az) r.classList.add('ton-gec');
    const g = document.startViewTransition(yap);
    if (!az) g.ready.then(() => r.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.45,0,.15,1)', pseudoElement: '::view-transition-new(root)' }), () => {});
    g.finished.finally(() => r.classList.remove('ton-gec'));
  }
  apply();
  if (mql) mql.addEventListener('change', () => { if (S.bright === 'system') apply(); });

  if (PREVIEW) {
    // Önizleme çerçevesi: taslağı stüdyodan alır, hiçbir şey kaydetmez
    window.addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'fe-studio') return;
      const before = yuz();
      S = clean(e.data.s); apply();
      if (yuz() !== before) rehome();
    });
    window.Studio = { open() {}, close() {}, ton() {}, get: () => Object.assign({}, S), resolve: () => resolve(S), LAYOUTS, PALETTES, preview: true };
    return;
  }
  // başka sekmede uygulanırsa burada da
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('fe.') && ['fe.layout', 'fe.color', 'fe.studio'].includes(e.key)) { const b = yuz(); S = load(); apply(); if (yuz() !== b) rehome(); } });

  /* ------------------------------ panel ------------------------------ */
  const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const ICON = {
    layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    color: '<circle cx="13.5" cy="6.5" r="1.3"/><circle cx="17.5" cy="10.5" r="1.3"/><circle cx="8.5" cy="7.5" r="1.3"/><circle cx="6.5" cy="12.5" r="1.3"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5A4.5 4.5 0 0 0 22 13 10.6 10.6 0 0 0 12 2z"/>',
    bg: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    card: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/>',
    fx: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    font: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    desk: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  };
  const TABS = [['layout', 'Tasarım düzeni'], ['color', 'Renk teması'], ['bg', 'Arka plan'], ['card', 'Kart tasarımı'], ['fx', 'Efektler'], ['font', 'Tipografi']];
  const LOCK = '<p class="st-note st-lock">Okul Tahtası düzeninin kendi renkleri, zemini ve yazısı var; bu ayar orada kullanılmaz.</p>';
  const opt = (k, v, t, extra = '') => `<button type="button" class="st-opt" role="radio" data-k="${k}" data-v="${v}">${extra}<span>${t}</span></button>`;
  const range = (k, t) => `<label class="st-range"><span>${t}<output data-o="${k}"></output></span><input type="range" min="0" max="100" step="1" data-r="${k}"></label>`;
  const toggle = (k, t, d) => `<label class="st-tg"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" data-c="${k}"><i aria-hidden="true"></i></label>`;
  // Düzen kartındaki küçük şema: her düzenin gerçek iskeleti (menü, giriş, kart dizilimi)
  const thumb = k => `<span class="lt lt-${k}" aria-hidden="true"><i class="lt-nav"></i><i class="lt-hero"><b></b><b></b><b></b></i><i class="lt-stats"></i><i class="lt-cards"><b></b><b></b><b></b><b></b></i><i class="lt-side"></i><i class="lt-rail"></i></span>`;
  const autoNote = (k, what) => `<button type="button" class="st-opt st-auto" role="radio" data-k="${k}" data-v="auto"><span>Tasarıma göre</span><small data-auto="${what}"></small></button>`;
  const PANES = {
    layout: `<h3>Tasarım düzeni</h3><p class="st-d">Sayfanın mimarisi: menü, giriş alanı, oyun kartları ve oyun ekranlarının biçimi. Renk temasından bağımsızdır.</p>
      <div class="st-lays">${Object.entries(LAYOUTS).map(([k, L]) => `<div class="st-lay" data-lay="${k}">${thumb(k)}
        <div class="st-lay-t"><b>${L.name}</b><small>${L.desc}</small></div>
        <div class="st-lay-a"><button type="button" class="sbtn" data-k="layout" data-v="${k}">Önizle</button><button type="button" class="big sm" data-use="${k}">Uygula</button><em class="st-cur">Kullanılıyor</em></div></div>`).join('')}</div>`,
    color: `<h3>Renk teması</h3><p class="st-d">Vurgu rengi butonlara, seçili alanlara ve ışıklara uygulanır. Her düzenle birlikte kullanılabilir.</p>${LOCK}
      <div class="st-grid st-g3">${Object.entries(PALETTES).map(([k, p]) => opt('palette', k, p.name, `<i class="st-sw" style="--sw:${p.hex}"></i>`)).join('')}</div>
      <div class="st-row"><label class="st-custom"><input type="color" data-accent><span><b>Özel vurgu rengi</b><small data-accent-t></small></span></label>
      <button type="button" class="sbtn st-clear" data-accent-clear>Paletin rengine dön</button></div>
      <h4>Parlaklık</h4><div class="st-grid st-g4">${Object.entries(BRIGHT).map(([k, t]) => opt('bright', k, t)).join('')}</div>`,
    bg: `<h3>Arka plan</h3><p class="st-d">Bütün sayfaların zemini.</p>${LOCK}
      <div class="st-grid st-g3">${autoNote('bg', 'bg')}${Object.entries(BGS).map(([k, t]) => opt('bg', k, t, `<i class="st-bgp st-bgp-${k}"></i>`)).join('')}</div>
      ${range('bgi', 'Yoğunluk')}`,
    card: `<h3>Kart tasarımı</h3><p class="st-d">Oyun kartları, oyuncu kutuları ve paneller. Düzenin karakteri korunur.</p>${LOCK}
      <div class="st-grid st-g3">${autoNote('card', 'card')}${Object.entries(CARDS).map(([k, t]) => opt('card', k, t, `<i class="st-cp st-cp-${k}"></i>`)).join('')}</div>
      ${range('border', 'Kenarlık')}${range('shadow', 'Gölge')}`,
    fx: `<h3>Efektler</h3><p class="st-d">Cihazında "hareketi azalt" açıksa hareketler zaten sakin oynar.</p>
      ${toggle('anim', 'Animasyonlar', 'Ekran geçişleri, açılan pencereler, açılış')}
      ${toggle('hover', 'Üzerine gelme efektleri', 'Kartların yükselmesi, ışık izi')}
      ${toggle('bgmove', 'Arka plan hareketi', 'Zeminde ve girişte yavaş kayan ışıklar')}
      ${range('glow', 'Parlama (glow) yoğunluğu')}${range('motion', 'Hareket yoğunluğu')}`,
    font: `<h3>Tipografi</h3><p class="st-d">Başlık ve metin yazı tipleri.</p>${LOCK}
      <div class="st-fonts">${autoNote('font', 'font')}${Object.entries(FONTS).map(([k, t]) => `<button type="button" class="st-opt st-font" role="radio" data-k="font" data-v="${k}"><span class="st-fs" data-font-s="${k}">Futbol Esiri 11</span><small>${t}</small></button>`).join('')}</div>`,
  };
  let dlg = null, tab = 'layout', D = null, device = innerWidth < 860 ? 'phone' : 'desk', frame = null, frameReady = false;
  const same = (a, b) => JSON.stringify(clean(a)) === JSON.stringify(clean(b));

  function build() {
    dlg = document.createElement('div');
    dlg.className = 'st'; dlg.hidden = true;
    dlg.innerHTML = `<div class="st-scrim"></div>
      <section class="st-b" role="dialog" aria-modal="true" aria-labelledby="st-t">
        <header class="st-h"><div><h2 id="st-t">Tasarım Stüdyosu</h2><small>Dene, önizlemede gör, beğenince uygula. Ayarlar bu cihazda saklanır.</small></div>
          <button type="button" class="st-x" data-cancel aria-label="Kapat">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button></header>
        <div class="st-main">
          <nav class="st-nav" role="tablist" aria-label="Kategoriler">${TABS.map(([k, t]) => `<button type="button" role="tab" data-tab="${k}">${svg(ICON[k])}<span>${t}</span></button>`).join('')}</nav>
          <div class="st-pane" role="tabpanel"></div>
          <section class="st-prev" aria-label="Canlı önizleme">
            <div class="st-pbar"><small class="st-cap">Canlı önizleme <em data-dirty>· uygulanmadı</em></small>
              <div class="st-dev" role="radiogroup" aria-label="Cihaz"><button type="button" data-dev="desk" aria-label="Masaüstü">${svg(ICON.desk)}</button><button type="button" data-dev="phone" aria-label="Telefon">${svg(ICON.phone)}</button></div></div>
            <div class="st-view"><div class="st-fr"></div></div>
          </section>
        </div>
        <footer class="st-f"><button type="button" class="sbtn" data-reset>Varsayılana dön</button><span class="st-sp"></span>
          <button type="button" class="big ghost" data-cancel>Vazgeç</button><button type="button" class="big" data-apply>Uygula</button></footer>
      </section>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.cancel !== undefined) return close();
      if (t.dataset.apply !== undefined) { commit(D); return close(); }
      if (t.dataset.tab) { tab = t.dataset.tab; return render(); }
      if (t.dataset.dev) { device = t.dataset.dev; return fit(); }
      if (t.dataset.use) { draft({ layout: t.dataset.use }); commit(D); return paint(); }
      if (t.dataset.k) return draft({ [t.dataset.k]: t.dataset.v, ...(t.dataset.k === 'palette' ? { accent: '' } : {}) });
      if (t.dataset.reset !== undefined) { D = clean({}); return render(); }
      if (t.dataset.accentClear !== undefined) draft({ accent: '' });
    });
    dlg.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.r) draft({ [t.dataset.r]: +t.value });
      else if (t.dataset.c) draft({ [t.dataset.c]: t.checked });
      else if (t.dataset.accent !== undefined) draft({ accent: t.value });
    });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      if (e.key === 'Tab') { // odak pencerede kalsın
        const f = [...dlg.querySelectorAll('.st-b button,.st-b input')].filter(x => x.offsetParent && !x.disabled);
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    new ResizeObserver(() => fit()).observe(dlg.querySelector('.st-view'));
  }
  function draft(patch) { D = clean(Object.assign({}, D, patch)); paint(); }
  function send() { if (frame && frameReady) frame.contentWindow.postMessage({ type: 'fe-studio', s: D }, location.origin); }
  // Önizleme: site 1280 px (telefon: 390 px) genişliğinde çizilir, kutuya sığacak kadar küçültülür
  function fit() {
    if (!dlg || dlg.hidden || !frame) return;
    const v = dlg.querySelector('.st-view'), box = dlg.querySelector('.st-fr');
    const cs = getComputedStyle(v), px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const W = device === 'phone' ? 390 : 1280, vw = v.clientWidth - px, vh = v.clientHeight - py;
    if (!vw || !vh) return;
    const H = device === 'phone' ? 844 : Math.max(720, vh / Math.min(1, vw / W));
    const k = Math.min(vw / W, vh / H, 1);
    box.style.width = W * k + 'px'; box.style.height = H * k + 'px';
    frame.style.width = W + 'px'; frame.style.height = H + 'px'; frame.style.transform = `scale(${k})`;
    dlg.querySelectorAll('[data-dev]').forEach(b => b.setAttribute('aria-checked', b.dataset.dev === device));
    dlg.querySelector('.st-prev').classList.toggle('phone', device === 'phone');
  }
  function render() {
    dlg.querySelector('.st-pane').innerHTML = PANES[tab];
    dlg.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
    paint();
  }
  function paint() {
    if (!dlg || dlg.hidden) return;
    const R = resolve(D), L = LAYOUTS[D.layout], tahta = R.mode === 'tahta';
    dlg.querySelectorAll('[data-k]').forEach(b => {
      const k = b.dataset.k, on = k === 'palette' ? !D.accent && D.palette === b.dataset.v : String(D[k]) === b.dataset.v;
      b.classList.toggle('on', on); if (b.getAttribute('role') === 'radio') b.setAttribute('aria-checked', on);
    });
    dlg.querySelectorAll('[data-lay]').forEach(c => { c.classList.toggle('on', c.dataset.lay === D.layout); c.classList.toggle('cur', c.dataset.lay === S.layout); });
    dlg.querySelectorAll('[data-auto]').forEach(x => { const w = x.dataset.auto; x.textContent = tahta ? '' : ({ bg: BGS, card: CARDS, font: FONTS }[w])[L[w]] || ''; });
    dlg.querySelectorAll('[data-r]').forEach(i => { i.value = D[i.dataset.r]; i.style.setProperty('--p', D[i.dataset.r] + '%'); });
    dlg.querySelectorAll('[data-o]').forEach(o => o.textContent = D[o.dataset.o]);
    dlg.querySelectorAll('[data-c]').forEach(i => i.checked = !!D[i.dataset.c]);
    const ac = dlg.querySelector('[data-accent]');
    if (ac) { ac.value = D.accent || PALETTES[D.palette].hex; dlg.querySelector('[data-accent-t]').textContent = D.accent ? D.accent.toUpperCase() : 'Palet rengi kullanılıyor'; dlg.querySelector('[data-accent-clear]').hidden = !D.accent; }
    dlg.querySelector('.st-pane').classList.toggle('locked', tahta && ['color', 'bg', 'card', 'font'].includes(tab));
    const dirty = !same(D, S);
    dlg.querySelector('[data-dirty]').hidden = !dirty;
    dlg.querySelector('[data-apply]').disabled = !dirty;
    send();
  }
  let back = null;
  function open() {
    if (!dlg) build();
    D = clean(S); back = document.activeElement;
    dlg.hidden = false; document.documentElement.classList.add('st-open');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = 'Canlı önizleme'; frame.src = 'index.html?preview'; frame.setAttribute('tabindex', '-1');
      frame.onload = () => { frameReady = true; send(); };
      dlg.querySelector('.st-fr').appendChild(frame);
    }
    render(); fit();
    dlg.querySelector(`[data-tab="${tab}"]`).focus();
  }
  function close() {
    if (!dlg || dlg.hidden) return;
    dlg.hidden = true; document.documentElement.classList.remove('st-open');
    if (back && back.isConnected) back.focus();
  }
  window.Studio = { open, close, ton, get: () => Object.assign({}, S), set: patch => commit(Object.assign({}, S, patch)), resolve: () => resolve(S), LAYOUTS, PALETTES, DEF };
})();
