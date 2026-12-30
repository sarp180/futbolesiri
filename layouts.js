// Ana sayfa yerleşimleri: her tasarım düzeninin kendi mimarisi (menü, giriş alanı, istatistik, oyun kartları).
// Oyun verisi ve oyunu açma mantığı index.html'de (GAMES, EXPLORE, open); burası sadece görünümü kurar.
// Düzen seçimi studio.js'te: <html data-layout="salon|midnight|arctic|arena|dashboard|tahta">.
// Her düzende ortak kalan çapalar: #top, #bolumler, #diger, #pembe (oyunlardan dönüş; #pembe sadece salonda var, yoksa #diger), .nav-r (#theme, #acct; firebase.js sohbet/arkadaş tuşlarını buraya koyar),
// .hero-t ve .brand .logo (açılış animasyonu bunların yerine oturur).
const Layouts = (() => {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const svg = (p, cls = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${cls ? ` class="${cls}"` : ''}>${p}</svg>`;
  const I = {
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 22"/><path d="M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 3.8"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    compass: '<circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2.1 6.3-6.3 2.1 2.1-6.3z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1.3"/><circle cx="17.5" cy="10.5" r="1.3"/><circle cx="8.5" cy="7.5" r="1.3"/><circle cx="6.5" cy="12.5" r="1.3"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5A4.5 4.5 0 0 0 22 13 10.6 10.6 0 0 0 12 2z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
    shirt: '<path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.5 1.2l1.3 3.6a1 1 0 0 0 1.3.6L8 11v9a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-9l2.3 1a1 1 0 0 0 1.3-.6l1.3-3.6a1 1 0 0 0-.5-1.2z"/>',
  };
  const PITCH = '<svg class="pitch" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="40" y="40" width="1120" height="520"/><path d="M600 40v520"/><circle cx="600" cy="300" r="92"/><circle cx="600" cy="300" r="4"/><rect x="40" y="170" width="150" height="260"/><rect x="40" y="240" width="56" height="120"/><path d="M190 240a92 92 0 0 1 0 120"/><rect x="1010" y="170" width="150" height="260"/><rect x="1104" y="240" width="56" height="120"/><path d="M1010 240a92 92 0 0 0 0 120"/></svg>';

  /* ---------------- ortak parçalar ---------------- */
  const preview = () => !!(window.Studio && Studio.preview);
  // önizlemede hesap yok: gerçek sitedeki "Giriş yap" tuşunun aynısı (işlevsiz) durur
  const acct = () => `<div class="acct" id="acct">${preview() ? '<button class="big ghost sm" type="button" tabindex="-1">Giriş yap</button>' : ''}</div>`;
  const navR = (cta = true) => `<div class="nav-r"><button class="theme-btn lb-ico" data-lb type="button" aria-label="Liderlik tablosu" title="Liderlik tablosu">${svg(I.trophy, 'ln')}</button><button class="theme-btn" id="theme" type="button"></button>${acct()}${cta ? '<button class="big sm nav-cta" data-go="bolumler">Oyna</button>' : ''}<button class="theme-btn menu-btn" type="button" aria-label="Menü" aria-expanded="false" aria-controls="links">${svg(I.menu, 'ln')}</button></div>`;
  const links = () => `<nav class="links" id="links" aria-label="Ana menü"><button data-go="bolumler">Bölümler</button><button data-go="diger">Diğer Oyunlar</button><button data-chat>Sohbet</button><button data-lb>Liderlik</button></nav>`;
  const brand = () => '<button class="brand" data-go="top"><span class="logo" aria-hidden="true"></span>Futbol Esiri</button>';
  const nav = (cls = '') => `<header class="nav ${cls}">${brand()}${links()}${navR()}</header>`;
  const title = () => '<h1 class="hero-t">Futbol <em>Esiri</em></h1>';
  const how = () => `<section class="how" id="nasil"><div class="sec-h"><h2>Nasıl oynanır</h2></div><ol>
    <li><b>Bölümü aç</b><span>Ekranı tahtaya yansıt ya da arkadaşına çevrimiçi davet gönder.</span></li>
    <li><b>Takımlara ayrılın</b><span>Oyuncu isimlerini yaz, puanlar otomatik tutulur.</span></li>
    <li><b>Bilen kazanır</b><span>En çok puanı toplayan ya da en güçlü kadroyu kuran kazanır.</span></li></ol></section>`;
  // Telefonda alt sekme çubuğu (başparmak erişimi): bütün düzenlerde aynı; geniş ekranda gizli (layouts.css / mobile.css)
  const tabItem = (attr, ic, t) => `<button ${attr}>${svg(I[ic], 'ln')}<span>${t}</span></button>`;
  const tabs = () => `<nav class="m-tabs" aria-label="Alt menü">${tabItem('data-go="top"', 'home', 'Ana sayfa')}${tabItem('data-go="bolumler"', 'grid', 'Oyunlar')}${tabItem('data-go="diger"', 'compass', 'Diğer')}${tabItem('data-lb', 'trophy', 'Liderlik')}${tabItem('data-studio', 'palette', 'Tasarım')}</nav>`;
  const foot = () => '<footer class="foot">futbolesiri · futbol bilgi oyunları</footer>';
  const counts = c => ({ total: c.games.length + c.explore.length, online: [...c.games, ...c.explore].filter(g => g.online).length });
  const gi = (c, g) => `<span class="gi" aria-hidden="true">${svg(c.icons[g.icon] || '')}</span>`;
  const onl = g => g.online ? '<small class="g-on">Çevrimiçi</small>' : '';
  const tag = g => g.tag ? `<em class="tag">${esc(g.tag)}</em>` : '';
  const DESC = { bolumler: 'Birini seç, tahtaya yansıt ya da arkadaşını davet et.', diger: 'Haritalar, sokaklar, kelimeler. Tüm sınıf birlikte oynar.' };
  // Kart düzeni her düzende farklı; tıklama hepsinde aynı (data-g = "liste:sıra")
  const cards = (c, list, key, fn) => list.map((g, i) => fn(g, i, `data-g="${key}:${i}" style="--gh:${g.hue || 'var(--b1)'}"`)).join('');

  /* ---------------- 0) OYUN SALONU (ana tasarım): karanlık salonda her oyun bir atari makinesi ---------------- */
  // Satır başına 5 makine: 5 / 5 / 5, futbol dışı üç satır; son iki satırın sağında haftanın liderleri (2×2 makinelik yer). Gruplar, çizimler ve makine art.js'te.
  const HEADS = { hizli: 'Hızlı kapışma', bilgi: 'Futbolcu bilgisi', plan: 'Tahmin ve strateji', dis: 'Futbol dışı', pembe: 'Kızlara özel' };
  function salon(c) {
    const all = c.games.map((g, i) => [g, 'g:' + i]).concat(c.explore.map((g, i) => [g, 'e:' + i]));
    let n = 0;
    const card = ([g, at]) => `<button class="cab" data-g="${at}" data-c="${Art.group(g.icon)}" style="--i:${n++}">${Art.cab(g.icon, esc(g.title), esc(g.kisa || g.desc))}</button>`;
    const row = (k, more = '') => {
      const gs = Art.GROUPS[k].map(ic => all.find(([g]) => g.icon === ic)).filter(Boolean);
      return `<h2 id="gr-${k}">${HEADS[k]}</h2><div class="cabs" role="group" aria-labelledby="gr-${k}">${gs.map(card).join('')}${more}</div>`;
    };
    return `<div class="home lay-salon">${nav('nav-salon').replace('Bölümler', 'Oyunlar').replace('Diğer Oyunlar', 'Futbol dışı').replace('<button data-chat>', '<button data-go="pembe">Kızlara özel</button><button data-chat>')}
      <section class="sa-hero" id="top">${title()}<button class="big" data-rnd>${svg(I.dice, 'ln')}Rastgele oyun</button></section>
      <main class="sa-main" id="bolumler"><section>${row('hizli')}</section><section>${row('bilgi')}</section><section>${row('plan')}</section>
        <section id="diger">${row('dis', `<section class="sa-lb" aria-labelledby="sa-lb"><h2 id="sa-lb">Haftanın liderleri</h2><ol class="lb-mini" data-wk-top><li class="sk">Yükleniyor…</li></ol><button class="sbtn" data-lb>Bütün tablo</button></section>`)}</section>
        <section id="pembe" class="sa-pembe"><i class="pb-tente" aria-hidden="true"></i><p>Giydir, süsle, kankanı tanı.</p>${row('pembe')}</section></main>
      ${foot()}${tabs()}</div>`;
  }
  const still = () => document.documentElement.dataset.anim === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const inView = el => { const r = el.getBoundingClientRect(); return r.top > -r.height * .3 && r.bottom < innerHeight + r.height * .3; };
  // Ekrandaki makinelerden biri sırayla kendi gösterimini oynatır (aynı anda tek makine: göz yormaz, tahtayı yavaşlatmaz)
  function demo(root) {
    if (still()) return;
    let last = null;
    const t = setInterval(() => {
      if (!root.isConnected) return clearInterval(t);
      if (document.hidden || root.classList.contains('rolling')) return;
      const l = [...root.querySelectorAll('.cab')].filter(x => x !== last && inView(x));
      if (last) last.classList.remove('play');
      last = l[Math.floor(Math.random() * l.length)] || null;
      if (last) last.classList.add('play');
    }, 3200);
  }
  // Rastgele oyun: ışık makineler arasında gezer, gittikçe yavaşlar, birinde durur ve o oyun açılır
  function roll(root) {
    if (root.classList.contains('rolling')) return;
    const cabs = [...root.querySelectorAll('.cab')], win = cabs[Math.floor(Math.random() * cabs.length)];
    if (still() || !cabs.length) return win && win.click();
    win.closest('.cabs').scrollIntoView({ behavior: 'smooth', block: 'center' });
    root.classList.add('rolling');
    let i = 0, cur = null; const N = 15;
    const hop = () => {
      if (!root.isConnected) return;
      if (cur) cur.classList.remove('lit');
      const l = cabs.filter(x => x !== cur && x !== win && inView(x));
      cur = i >= N || !l.length ? win : l[Math.floor(Math.random() * l.length)];
      cur.classList.add('lit');
      if (cur === win) { win.classList.add('won', 'play'); return setTimeout(() => root.isConnected && win.click(), 900); }
      setTimeout(hop, 70 + 11 * i++ ** 1.35);
    };
    setTimeout(hop, 260);
  }

  /* ---------------- 1) MIDNIGHT GAMING: ortada büyük giriş, ayrı istatistik şeridi, derin kartlar ---------------- */
  function midnight(c) {
    const n = counts(c);
    const card = (g, i, at) => `<button class="gcard gc-mid" ${at}><span class="g-top">${gi(c, g)}<span class="no">${g.no}</span>${tag(g)}</span>
      <span class="ttl">${esc(g.title)}</span><span class="dsc">${esc(g.desc)}</span><span class="go">Oyna <i>→</i>${onl(g)}</span><span class="g-mark" aria-hidden="true">${svg(c.icons[g.icon] || '')}</span></button>`;
    const sec = (id, h, list) => `<section class="games" id="${id}"><div class="sec-h"><h2>${h}</h2><p>${DESC[id]}</p></div><div class="grid">${cards(c, list, id === 'bolumler' ? 'g' : 'e', card)}</div></section>`;
    return `<div class="home lay-mid">${nav()}
      <section class="hero" id="top">${PITCH}<p class="pill"><i></i>${n.total} oyun · tahtada ya da çevrimiçi</p>${title()}
        <p class="hero-s">Arkadaşlarınla futbol bilgini yarıştır. Ortak oyuncuyu bul, kadronu kur, günün oyuncusunu tahmin et.</p>
        <div class="hero-a"><button class="big" data-go="bolumler">Oynamaya başla</button><button class="big ghost" data-play="2">Günün oyuncusu</button></div></section>
      <section class="band" aria-label="İstatistikler"><ul>
        <li><b>${n.total}</b><span>oyun</span></li><li><b>${n.online}</b><span>çevrimiçi oyun</span></li>
        <li><b>1–6</b><span>oyuncu</span></li><li><b data-wk-games>–</b><span>bu hafta oynanan</span></li></ul></section>
      ${sec('bolumler', 'Bölümler', c.games)}${sec('diger', 'Diğer Oyunlar', c.explore)}${how()}${foot()}${tabs()}</div>`;
  }

  /* ---------------- 2) ARCTIC MINIMAL: sola hizalı giriş, yanında ince istatistik listesi, liste düzeninde oyunlar ---------------- */
  function arctic(c) {
    const n = counts(c);
    const card = (g, i, at) => `<button class="gcard gc-arc${i === 0 ? ' feat' : ''}" ${at}><span class="no">${g.no}</span>${gi(c, g)}
      <span class="gc-body"><span class="ttl">${esc(g.title)}</span><span class="dsc">${esc(g.desc)}</span></span>
      <span class="gc-meta">${tag(g)}${onl(g)}</span><span class="go" aria-hidden="true">${svg(I.arrow)}</span></button>`;
    const sec = (id, h, list) => `<section class="games" id="${id}"><div class="sec-h"><h2>${h}</h2><p>${list.length} oyun · ${DESC[id]}</p></div><div class="arc-list">${cards(c, list, id === 'bolumler' ? 'g' : 'e', card)}</div></section>`;
    return `<div class="home lay-arc">${nav('nav-flat')}
      <section class="arc-hero" id="top"><div class="arc-l"><p class="kicker">Futbol bilgi oyunları</p>${title()}
        <p class="hero-s">Arkadaşlarınla tahtada ya da çevrimiçi yarış. Ortak oyuncuyu bul, kadronu kur, günün oyuncusunu tahmin et.</p>
        <div class="hero-a"><button class="big" data-go="bolumler">Oynamaya başla</button><button class="big ghost" data-play="2">Günün oyuncusu</button></div></div>
        <dl class="arc-stats"><div><dt>Oyun</dt><dd>${n.total}</dd></div><div><dt>Çevrimiçi oynanan</dt><dd>${n.online}</dd></div><div><dt>Oyuncu</dt><dd>1–6</dd></div><div><dt>Bu hafta oynanan</dt><dd data-wk-games>–</dd></div></dl></section>
      ${sec('bolumler', 'Bölümler', c.games)}${sec('diger', 'Diğer Oyunlar', c.explore)}${how()}${foot()}${tabs()}</div>`;
  }

  /* ---------------- 3) FOOTBALL ARENA: maç günü girişi + günün oyuncusu, skor tabelası, liderler, maç kartları ---------------- */
  function arena(c) {
    const n = counts(c), d = new Date();
    const day = d.toLocaleDateString('tr-TR', { day: 'numeric' }), mon = d.toLocaleDateString('tr-TR', { month: 'long' }), wd = d.toLocaleDateString('tr-TR', { weekday: 'long' });
    const card = (g, i, at) => `<button class="gcard gc-arena" ${at}><span class="mc-h"><span class="no">Maç ${g.no}</span><span class="mc-k">${g.online ? 'Çevrimiçi' : 'Tahta'}</span></span>
      <span class="mc-b">${gi(c, g)}<span><span class="ttl">${esc(g.title)}</span><span class="dsc">${esc(g.desc)}</span></span></span>
      <span class="mc-f">${g.tag ? `<em class="tag">${esc(g.tag)}</em>` : '<span></span>'}<span class="go">Oyna ${svg(I.arrow)}</span></span></button>`;
    const sec = (id, h, list) => `<section class="games ar-sec" id="${id}"><div class="sec-h"><h2>${h}</h2><p>${DESC[id]}</p></div><div class="ar-grid">${cards(c, list, id === 'bolumler' ? 'g' : 'e', card)}</div></section>`;
    return `<div class="home lay-arena">${nav('nav-arena')}
      <section class="ar-hero" id="top">${PITCH}<div class="ar-main"><p class="ar-kick"><i></i>Futbol bilgi ligi</p>${title()}
          <p class="hero-s">Arkadaşlarınla sahaya çık: ortak oyuncuyu bul, kadronu kur, haftanın liderliğine oyna.</p>
          <div class="hero-a"><button class="big" data-go="bolumler">Oynamaya başla</button><button class="big ghost" data-lb>Liderlik tablosu</button></div></div>
        <aside class="ar-potd" aria-label="Günün oyuncusu"><p class="ar-tag">Günün Oyuncusu</p>
          <div class="ar-date"><b>${day}</b><span>${esc(mon)}<br>${esc(wd)}</span></div>
          <div class="ar-shirt" aria-hidden="true">${svg(I.shirt)}<b>?</b></div>
          <p>Bugün 3 gizli futbolcu var. 6 hakta soyadlarını bul.</p>
          <button class="big" data-play="2">Bugünün maçına çık</button></aside></section>
      <section class="ar-row"><div class="ar-board" aria-label="Skor tabelası">
          <div><span>Oyun</span><b>${n.total}</b></div><div><span>Çevrimiçi</span><b>${n.online}</b></div>
          <div><span>Oyuncu</span><b>1–6</b></div><div><span>Bu hafta</span><b data-wk-games>–</b></div></div>
        <div class="ar-lb"><div class="ar-lb-h"><h2>Haftanın liderleri</h2><button class="sbtn" data-lb>Tüm tablo</button></div><ol class="lb-mini" data-wk-top><li class="sk">Yükleniyor…</li></ol></div></section>
      ${sec('bolumler', 'Bölümler', c.games)}${sec('diger', 'Diğer Oyunlar', c.explore)}${foot()}${tabs()}</div>`;
  }

  /* ---------------- 4) ESPORTS DASHBOARD: yan menü, kompakt oyun merkezi, sağda canlı bilgi ---------------- */
  function dashboard(c) {
    const n = counts(c);
    const card = (g, i, at) => `<button class="gcard gc-dash" ${at}>${gi(c, g)}<span class="gc-t"><span class="ttl">${esc(g.title)}</span><span class="dsc">${esc(g.desc)}</span></span>
      <span class="gc-c"><span class="no">#${g.no}</span>${onl(g)}</span></button>`;
    const sec = (id, h, list) => `<section class="dash-sec" id="${id}"><div class="sec-h"><h2>${h}</h2><p>${list.length} oyun</p></div><div class="dash-grid">${cards(c, list, id === 'bolumler' ? 'g' : 'e', card)}</div></section>`;
    const item = (attr, ic, t) => `<button ${attr}>${svg(I[ic], 'ln')}<span>${t}</span></button>`;
    return `<div class="home lay-dash">
      <aside class="dash-side">${brand()}<nav class="dash-nav" aria-label="Ana menü">
        ${item('data-go="top"', 'home', 'Oyun merkezi')}${item('data-go="bolumler"', 'grid', 'Bölümler')}${item('data-go="diger"', 'compass', 'Diğer oyunlar')}
        ${item('data-chat', 'chat', 'Sohbet')}${item('data-friends', 'users', 'Arkadaşlar')}${item('data-lb', 'trophy', 'Liderlik')}${item('data-studio', 'palette', 'Tasarım')}</nav>
        <p class="dash-ver">${n.total} oyun · ${n.online} çevrimiçi</p></aside>
      <div class="dash-main">
        <header class="nav dash-top"><div class="dash-hi"><small>Oyun merkezi</small><b data-hi>Hoş geldin</b></div>${navR(false)}</header>
        <section class="dash-hero" id="top"><div>${title()}<p class="hero-s">Bir oyun seç, tahtaya yansıt ya da arkadaşını çevrimiçi davet et.</p></div>
          <div class="hero-a"><button class="big" data-go="bolumler">Oynamaya başla</button><button class="big ghost" data-play="2">Günün oyuncusu</button></div></section>
        ${sec('bolumler', 'Bölümler', c.games)}${sec('diger', 'Diğer oyunlar', c.explore)}${foot()}</div>
      <aside class="dash-rail">
        <div class="dw dw-me" data-me></div>
        <div class="dw"><h3>Bu hafta</h3><dl class="dw-stats"><div><dt>Oynanan oyun</dt><dd data-wk-games>–</dd></div><div><dt>Oyuncu</dt><dd data-wk-players>–</dd></div><div><dt>Oyun sayısı</dt><dd>${n.total}</dd></div><div><dt>Çevrimiçi oyun</dt><dd>${n.online}</dd></div></dl></div>
        <div class="dw"><h3>Çevrimiçi arkadaşlar</h3><ul class="dw-fr" data-friends-list><li class="sk">Giriş yapınca arkadaşların burada görünür.</li></ul></div>
        <div class="dw"><div class="dw-h"><h3>Haftalık liderlik</h3><button class="sbtn" data-lb>Tümü</button></div><ol class="lb-mini" data-wk-top><li class="sk">Yükleniyor…</li></ol></div>
      </aside>
      ${tabs()}
    </div>`;
  }

  /* ---------------- 5) OKUL TAHTASI: eski tek sayfa (tahta teması kendi görünümünü verir) ---------------- */
  const tahta = midnight;

  /* ---------------- canlı veriler (gerçek skorlar ve arkadaşlar; sahte sayı yok) ---------------- */
  // shortcut: haftalık özet en fazla 1000 skor kaydından hesaplanır ve 5 dk saklanır; kayıt çoğalırsa özet sunucuda tutulmalı.
  const WK_MAX = 1000;
  let wkP = null;
  function weekly() {
    try { const c = JSON.parse(sessionStorage.getItem('fe.wk')); if (c && Date.now() - c.at < 300000) return Promise.resolve(c); } catch (e) {}
    if (wkP) return wkP;
    wkP = FE.scores({ period: 'week', max: WK_MAX }).then(rows => {
      const m = new Map();
      for (const r of rows) { const a = m.get(r.uid) || { uid: r.uid, name: r.username || '?', pts: 0 }; a.pts += r.pts || 0; m.set(r.uid, a); }
      const c = { at: Date.now(), games: rows.length, capped: rows.length >= WK_MAX, players: m.size, top: [...m.values()].filter(a => a.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 5) };
      try { sessionStorage.setItem('fe.wk', JSON.stringify(c)); } catch (e) {}
      return c;
    }).finally(() => { wkP = null; });
    return wkP;
  }
  // firebase.js modül olarak sonradan yüklenir: hazır olunca çalıştır (önizlemede hiç yüklenmez)
  function withFE(root, fn) {
    let n = 0;
    const tick = () => { if (!root.isConnected) return; if (window.FE) return fn(window.FE); if (++n < 50 && !preview()) setTimeout(tick, 200); else fn(null); };
    tick();
  }
  const fmt = v => Number(v).toLocaleString('tr-TR');
  function hydrate(root) {
    const $$ = s => root.querySelectorAll(s);
    withFE(root, fe => {
      if (!fe) { $$('[data-wk-top]').forEach(o => o.innerHTML = '<li class="sk">Liderlik çevrimiçi yüklenir.</li>'); return; }
      if ($$('[data-wk-games],[data-wk-top],[data-wk-players]').length) weekly().then(c => {
        if (!root.isConnected) return;
        $$('[data-wk-games]').forEach(b => b.textContent = fmt(c.games) + (c.capped ? '+' : ''));
        $$('[data-wk-players]').forEach(b => b.textContent = fmt(c.players) + (c.capped ? '+' : ''));
        $$('[data-wk-top]').forEach(o => o.innerHTML = c.top.length
          ? c.top.map((a, i) => `<li><span class="lm-r">${i + 1}</span>${fe.avHTML ? fe.avHTML(a.uid, a.name) : ''}<button class="lm-n" data-uid="${esc(a.uid)}">${esc(a.name)}</button><b>${fmt(a.pts)}</b></li>`).join('')
          : '<li class="sk">Bu hafta henüz skor yok. İlk sen ol.</li>');
        $$('[data-uid]').forEach(b => b.onclick = () => window.Social && Social.user(b.dataset.uid));
        if (fe.paint) $$('[data-wk-top]').forEach(o => fe.paint(o));
      }, () => { $$('[data-wk-top]').forEach(o => o.innerHTML = '<li class="sk">Liderlik şu an yüklenemedi.</li>'); });
      const me = root.querySelector('[data-me]'), fr = root.querySelector('[data-friends-list]'), hi = root.querySelector('[data-hi]');
      if (!me && !fr && !hi) return;
      const paint = () => {
        if (!root.isConnected) return off && off();
        const u = fe.user(), m = fe.me && fe.me();
        if (hi) hi.textContent = u ? 'Hoş geldin, ' + u.username : 'Hoş geldin';
        if (me) {
          if (!u) me.innerHTML = '<h3>Profil</h3><p class="dw-p">Skorların liderliğe yazılsın, arkadaşlarınla çevrimiçi oyna.</p><button class="big sm" data-auth>Giriş yap</button>';
          else {
            const st = fe.stats && fe.stats();
            me.innerHTML = `<button class="dw-prof" data-profile><span class="dw-av"></span><span><b>${esc(u.username)}</b><small>Profilini aç</small></span></button>` +
              (st ? `<dl class="dw-stats"><div><dt>Oyun</dt><dd>${fmt(st.games)}</dd></div><div><dt>Galibiyet</dt><dd>${fmt(st.wins)}</dd></div><div><dt>Giriş serisi</dt><dd>${fmt(st.streak)}</dd></div><div><dt>İlk 10</dt><dd>${fmt(st.top10)}</dd></div></dl>` : '');
            if (fe.avEl) me.querySelector('.dw-av').replaceWith(fe.avEl(u.uid, u.username));
            me.querySelector('[data-profile]').onclick = () => window.Social && Social.profile();
          }
          const a = me.querySelector('[data-auth]'); if (a) a.onclick = () => fe.openAuth();
        }
        if (fr && u) {
          const on = fe.friends().filter(f => f.online);
          fr.innerHTML = on.length ? on.map(f => `<li><span class="dw-dot"></span><button data-dm="${esc(f.uid)}">${esc(f.username)}</button></li>`).join('')
            : `<li class="sk">${fe.friends().length ? 'Şu an çevrimiçi arkadaşın yok.' : 'Henüz arkadaşın yok.'}</li>`;
          fr.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => fe.dm(b.dataset.dm));
        }
      };
      const off = fe.onFriends ? fe.onFriends(paint) : null;
      const onAuth = () => { if (root.isConnected) paint(); else window.removeEventListener('fe-auth', onAuth); };
      window.addEventListener('fe-auth', onAuth);
      paint();
    });
  }

  /* ---------------- kurulum ve olaylar (bütün düzenlerde aynı) ---------------- */
  const RENDER = { salon, midnight, arctic, arena, dashboard, tahta };
  function home(app, c) {
    const lay = document.documentElement.dataset.layout;
    if (lay === 'salon') return (Akis.acik() ? Akis : Petek.acik() ? Petek : Sahne).home(app, c); // ana tasarım kendi ana sayfasını kurar: sahne.js
    app.innerHTML = (RENDER[lay] || salon)(c);
    const root = app.firstElementChild, nav = root.querySelector('.nav'), menu = root.querySelector('.menu-btn');
    const lists = { g: c.games, e: c.explore };
    const setMenu = on => { if (!menu) return; nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); };
    if (menu) menu.onclick = () => setMenu(!nav.classList.contains('open'));
    const smooth = () => document.documentElement.dataset.anim === 'off' ? 'auto' : 'smooth';
    const go = id => { const t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: smooth(), block: 'start' }); };
    const on = (sel, fn) => root.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { setMenu(false); fn(b, e); }));
    on('[data-go]', b => go(b.dataset.go));
    on('[data-g]', b => { const [k, i] = b.dataset.g.split(':'); c.open(lists[k][+i]); });
    on('[data-rnd]', () => roll(root));
    if (root.classList.contains('lay-salon')) demo(root);
    on('[data-play]', b => c.open(c.games[+b.dataset.play]));
    on('[data-lb]', () => window.Social && Social.leaderboard());
    on('[data-studio]', () => window.Studio && Studio.open());
    // Sohbet ve arkadaşlar sağdan açılan çekmecede (firebase.js); girişsizse giriş penceresi
    const panel = t => { if (window.FE && FE.user()) FE.openPanel(t); else if (window.FE) FE.openAuth(); };
    on('[data-chat]', () => panel('chat'));
    on('[data-friends]', () => panel('friends'));
    c.mountStudio(root.querySelector('#theme'));
    if (window.renderAcct) window.renderAcct();
    // kaydırınca üst menü sıkılaşır; görünen bölümün bağlantısı işaretlenir
    root.addEventListener('scroll', () => nav && nav.classList.toggle('scrolled', root.scrollTop > 12), { passive: true });
    const marks = [...root.querySelectorAll('.links [data-go],.dash-nav [data-go],.m-tabs [data-go]')];
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) marks.forEach(l => l.toggleAttribute('aria-current', l.dataset.go === e.target.id));
    }), { root, rootMargin: '-40% 0px -55% 0px' });
    ['top', 'bolumler', 'diger', 'pembe', 'nasil'].forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
    hydrate(root);
    if (c.bolum) { const s = document.getElementById(c.bolum) || document.getElementById('diger'); if (s) s.scrollIntoView({ block: 'start' }); }
  }
  return { home };
})();
window.Layouts = Layouts;
