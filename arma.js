// Arma Bulmaca — kulüp armasından takımı bul (Logo Quiz). Tek başına, çevrimiçi ya da tahtada iki kişi (two).
// Armalar: Wikipedia/Wikimedia küçük görselleri (her biri tek tek kontrol edildi).
// index.html içindeki $, Store ve Home'u kullanır.
const Crest = (() => {
  // [görünen ad, lig, görsel adresi (https:// olmadan)]
  const CLUBS = [
    // Süper Lig
    ["Galatasaray","Süper Lig","thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Galatasaray_S.K._Logo_2026_5-stars.svg/330px-Galatasaray_S.K._Logo_2026_5-stars.svg.png"],
    ["Fenerbahçe","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/3/39/Fenerbah%C3%A7e.svg/330px-Fenerbah%C3%A7e.svg.png"],
    ["Beşiktaş","Süper Lig","thumb.wikimedia.org/wikipedia/commons/thumb/d/da/BesiktasJK-Logo.svg/330px-BesiktasJK-Logo.svg.png"],
    ["Trabzonspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/d/de/Trabzonspor_Amblem.svg/330px-Trabzonspor_Amblem.svg.png"],
    ["Başakşehir","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/e/e1/%C4%B0stanbul_Ba%C5%9Fak%C5%9Fehir_logo.svg/330px-%C4%B0stanbul_Ba%C5%9Fak%C5%9Fehir_logo.svg.png"],
    ["Samsunspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/8/83/Samsunspor_crest.svg/330px-Samsunspor_crest.svg.png"],
    ["Göztepe","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/0/07/G%C3%B6ztepe_S.K._logo.svg/330px-G%C3%B6ztepe_S.K._logo.svg.png"],
    ["Kasımpaşa","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/1/18/Kasimpasa_logo.svg/330px-Kasimpasa_logo.svg.png"],
    ["Antalyaspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/8/83/Antalyaspor_logo.svg/330px-Antalyaspor_logo.svg.png"],
    ["Konyaspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/d/d1/Konyaspor_logo.svg/330px-Konyaspor_logo.svg.png"],
    ["Kayserispor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/f/f4/Kayserispor_logo.svg/330px-Kayserispor_logo.svg.png"],
    ["Sivasspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/2/20/Sivasspor_logo.svg/330px-Sivasspor_logo.svg.png"],
    ["Alanyaspor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/4/40/Alanyaspor_logo.svg/330px-Alanyaspor_logo.svg.png"],
    ["Gaziantep FK","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/c/c6/Gazi%C5%9Fehir_Gaziantep_logo.svg/330px-Gazi%C5%9Fehir_Gaziantep_logo.svg.png"],
    ["Rizespor","Süper Lig","thumb.wikimedia.org/wikipedia/en/thumb/9/9c/%C3%87aykur_Rizespor_logo.svg/330px-%C3%87aykur_Rizespor_logo.svg.png"],
    ["Eyüpspor","Süper Lig","thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Ey%C3%BCpspor_Logosu.png/330px-Ey%C3%BCpspor_Logosu.png"],

    // Türkiye
    ["Bursaspor","Türkiye","thumb.wikimedia.org/wikipedia/en/thumb/3/3c/Bursaspor_logo.svg/330px-Bursaspor_logo.svg.png"],
    ["Altay","Türkiye","upload.wikimedia.org/wikipedia/en/6/6c/Altay_SK_logo.png"],
    ["Karşıyaka","Türkiye","thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Ksk_logo.png/330px-Ksk_logo.png"],

    // Premier League
    ["Arsenal","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/5/53/Arsenal_FC.svg/330px-Arsenal_FC.svg.png"],
    ["Aston Villa","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/9/9a/Aston_Villa_FC_new_crest.svg/330px-Aston_Villa_FC_new_crest.svg.png"],
    ["Chelsea","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/c/cc/Chelsea_FC.svg/330px-Chelsea_FC.svg.png"],
    ["Everton","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/7/7c/Everton_FC_logo.svg/330px-Everton_FC_logo.svg.png"],
    ["Liverpool","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/0/0c/Liverpool_FC.svg/330px-Liverpool_FC.svg.png"],
    ["Manchester City","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/e/eb/Manchester_City_FC_badge.svg/330px-Manchester_City_FC_badge.svg.png"],
    ["Manchester United","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/7/7a/Manchester_United_FC_crest.svg/330px-Manchester_United_FC_crest.svg.png"],
    ["Newcastle United","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/8/87/Newcastle_United_FC_2026_crest.svg/330px-Newcastle_United_FC_2026_crest.svg.png"],
    ["Tottenham","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/b/b4/Tottenham_Hotspur.svg/330px-Tottenham_Hotspur.svg.png"],
    ["West Ham","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/c/c2/West_Ham_United_FC_logo.svg/330px-West_Ham_United_FC_logo.svg.png"],
    ["Brighton","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/d/d0/Brighton_and_Hove_Albion_FC_crest.svg/330px-Brighton_and_Hove_Albion_FC_crest.svg.png"],
    ["Wolverhampton","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/c/c9/Wolverhampton_Wanderers_FC_crest.svg/330px-Wolverhampton_Wanderers_FC_crest.svg.png"],
    ["Crystal Palace","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/a/a2/Crystal_Palace_FC_logo_%282022%29.svg/330px-Crystal_Palace_FC_logo_%282022%29.svg.png"],
    ["Leicester City","Premier League","thumb.wikimedia.org/wikipedia/en/thumb/2/2d/Leicester_City_crest.svg/330px-Leicester_City_crest.svg.png"],

    // La Liga
    ["Real Madrid","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/5/56/Real_Madrid_CF.svg/330px-Real_Madrid_CF.svg.png"],
    ["Barcelona","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/4/47/FC_Barcelona_%28crest%29.svg/330px-FC_Barcelona_%28crest%29.svg.png"],
    ["Atlético Madrid","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/f/f9/Atletico_Madrid_Logo_2024.svg/330px-Atletico_Madrid_Logo_2024.svg.png"],
    ["Sevilla","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/3/3b/Sevilla_FC_logo.svg/330px-Sevilla_FC_logo.svg.png"],
    ["Valencia","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/c/ce/Valenciacf.svg/330px-Valenciacf.svg.png"],
    ["Real Betis","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/2/2f/Real_Betis_2022_logo.svg/330px-Real_Betis_2022_logo.svg.png"],
    ["Villarreal","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/b/b9/Villarreal_CF_logo-en.svg/330px-Villarreal_CF_logo-en.svg.png"],
    ["Athletic Bilbao","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/9/98/Club_Athletic_Bilbao_logo.svg/330px-Club_Athletic_Bilbao_logo.svg.png"],
    ["Real Sociedad","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/f/f1/Real_Sociedad_logo.svg/330px-Real_Sociedad_logo.svg.png"],
    ["Celta Vigo","La Liga","thumb.wikimedia.org/wikipedia/en/thumb/1/12/RC_Celta_de_Vigo_logo.svg/330px-RC_Celta_de_Vigo_logo.svg.png"],

    // Serie A
    ["Juventus","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Juventus_FC_-_logo_black_%28Italy%2C_2020%29.svg/330px-Juventus_FC_-_logo_black_%28Italy%2C_2020%29.svg.png"],
    ["Inter","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/0/05/FC_Internazionale_Milano_2021.svg/330px-FC_Internazionale_Milano_2021.svg.png"],
    ["Milan","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Logo_of_AC_Milan.svg/330px-Logo_of_AC_Milan.svg.png"],
    ["Napoli","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/SSC_Napoli_2025_%28white_and_azure%29.svg/330px-SSC_Napoli_2025_%28white_and_azure%29.svg.png"],
    ["Roma","Serie A","thumb.wikimedia.org/wikipedia/en/thumb/f/f7/AS_Roma_logo_%282017%29.svg/330px-AS_Roma_logo_%282017%29.svg.png"],
    ["Lazio","Serie A","thumb.wikimedia.org/wikipedia/en/thumb/c/ce/S.S._Lazio_badge.svg/330px-S.S._Lazio_badge.svg.png"],
    ["Atalanta","Serie A","thumb.wikimedia.org/wikipedia/en/thumb/f/f2/Atalanta_BC_new_logo.svg/330px-Atalanta_BC_new_logo.svg.png"],
    ["Fiorentina","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/ACF_Fiorentina_-_logo_%28Italy%2C_2022%29.svg/330px-ACF_Fiorentina_-_logo_%28Italy%2C_2022%29.svg.png"],
    ["Torino","Serie A","thumb.wikimedia.org/wikipedia/en/thumb/2/2e/Torino_FC_Logo.svg/330px-Torino_FC_Logo.svg.png"],
    ["Bologna","Serie A","thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/Bologna_F.C._1909_logo.svg/330px-Bologna_F.C._1909_logo.svg.png"],

    // Bundesliga
    ["Bayern Münih","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/FC_Bayern_M%C3%BCnchen_logo_%282024%29.svg/330px-FC_Bayern_M%C3%BCnchen_logo_%282024%29.svg.png"],
    ["Borussia Dortmund","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Borussia_Dortmund_logo.svg/330px-Borussia_Dortmund_logo.svg.png"],
    ["Bayer Leverkusen","Bundesliga","thumb.wikimedia.org/wikipedia/en/thumb/5/59/Bayer_04_Leverkusen_logo.svg/330px-Bayer_04_Leverkusen_logo.svg.png"],
    ["RB Leipzig","Bundesliga","thumb.wikimedia.org/wikipedia/en/thumb/0/04/RB_Leipzig_2014_logo.svg/330px-RB_Leipzig_2014_logo.svg.png"],
    ["Stuttgart","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/VfB_Stuttgart_1893_Logo.svg/330px-VfB_Stuttgart_1893_Logo.svg.png"],
    ["Eintracht Frankfurt","Bundesliga","thumb.wikimedia.org/wikipedia/en/thumb/7/7e/Eintracht_Frankfurt_crest.svg/330px-Eintracht_Frankfurt_crest.svg.png"],
    ["Mönchengladbach","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Borussia_M%C3%B6nchengladbach_logo.svg/330px-Borussia_M%C3%B6nchengladbach_logo.svg.png"],
    ["Schalke 04","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/6/6d/FC_Schalke_04_Logo.svg/330px-FC_Schalke_04_Logo.svg.png"],
    ["Wolfsburg","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/c/c5/VfL_Wolfsburg_logo_2026.svg/330px-VfL_Wolfsburg_logo_2026.svg.png"],
    ["Werder Bremen","Bundesliga","thumb.wikimedia.org/wikipedia/commons/thumb/b/be/SV-Werder-Bremen-Logo.svg/330px-SV-Werder-Bremen-Logo.svg.png"],

    // Ligue 1
    ["PSG","Ligue 1","thumb.wikimedia.org/wikipedia/en/thumb/a/a7/Paris_Saint-Germain_F.C..svg/330px-Paris_Saint-Germain_F.C..svg.png"],
    ["Marsilya","Ligue 1","thumb.wikimedia.org/wikipedia/commons/thumb/4/4f/Olympique_de_Marseille_2026_logo.svg/330px-Olympique_de_Marseille_2026_logo.svg.png"],
    ["Lyon","Ligue 1","thumb.wikimedia.org/wikipedia/en/thumb/1/1c/Olympique_Lyonnais_logo.svg/330px-Olympique_Lyonnais_logo.svg.png"],
    ["Monaco","Ligue 1","thumb.wikimedia.org/wikipedia/en/thumb/c/cf/LogoASMonacoFC2021.svg/330px-LogoASMonacoFC2021.svg.png"],
    ["Lille","Ligue 1","thumb.wikimedia.org/wikipedia/en/thumb/3/3f/Lille_OSC_2018_logo.svg/330px-Lille_OSC_2018_logo.svg.png"],
    ["Nice","Ligue 1","thumb.wikimedia.org/wikipedia/en/thumb/2/2e/OGC_Nice_logo.svg/330px-OGC_Nice_logo.svg.png"],

    // Eredivisie
    ["Ajax","Eredivisie","thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Logo_AFC_Ajax_%281928-1991%2C_2025-%29.png/330px-Logo_AFC_Ajax_%281928-1991%2C_2025-%29.png"],
    ["PSV","Eredivisie","thumb.wikimedia.org/wikipedia/en/thumb/0/05/PSV_Eindhoven.svg/330px-PSV_Eindhoven.svg.png"],
    ["Feyenoord","Eredivisie","thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Feyenoord_logo_since_2024.svg/330px-Feyenoord_logo_since_2024.svg.png"],

    // Portekiz
    ["Porto","Portekiz","thumb.wikimedia.org/wikipedia/en/thumb/f/f1/FC_Porto.svg/330px-FC_Porto.svg.png"],
    ["Benfica","Portekiz","thumb.wikimedia.org/wikipedia/en/thumb/a/a2/SL_Benfica_logo.svg/330px-SL_Benfica_logo.svg.png"],
    ["Sporting","Portekiz","thumb.wikimedia.org/wikipedia/en/thumb/9/97/Sporting_Clube_de_Portugal_logo_%282026%29.svg/330px-Sporting_Clube_de_Portugal_logo_%282026%29.svg.png"],

    // İskoçya
    ["Celtic","İskoçya","thumb.wikimedia.org/wikipedia/en/thumb/7/71/Celtic_FC_crest.svg/330px-Celtic_FC_crest.svg.png"],
    ["Rangers","İskoçya","thumb.wikimedia.org/wikipedia/en/thumb/4/43/Rangers_FC.svg/330px-Rangers_FC.svg.png"],

    // Belçika
    ["Club Brugge","Belçika","thumb.wikimedia.org/wikipedia/en/thumb/d/d0/Club_Brugge_KV_logo.svg/330px-Club_Brugge_KV_logo.svg.png"],

    // Ukrayna
    ["Şahtar Donetsk","Ukrayna","thumb.wikimedia.org/wikipedia/en/thumb/a/a1/FC_Shakhtar_Donetsk.svg/330px-FC_Shakhtar_Donetsk.svg.png"],

    // Yunanistan
    ["Olympiakos","Yunanistan","thumb.wikimedia.org/wikipedia/en/thumb/a/a2/Olympiacos_FC_crest.svg/330px-Olympiacos_FC_crest.svg.png"],
    ["Panathinaikos","Yunanistan","thumb.wikimedia.org/wikipedia/en/thumb/8/84/Panathinaikos_F.C._logo.svg/330px-Panathinaikos_F.C._logo.svg.png"],

    // Avusturya
    ["Salzburg","Avusturya","thumb.wikimedia.org/wikipedia/en/thumb/7/77/FC_Red_Bull_Salzburg_logo.svg/330px-FC_Red_Bull_Salzburg_logo.svg.png"],

    // Danimarka
    ["Kopenhag","Danimarka","thumb.wikimedia.org/wikipedia/en/thumb/2/26/FC_Copenhagen_logo.svg/330px-FC_Copenhagen_logo.svg.png"],
  ];

  const Q = 10;                       // tur başına soru
  const BASE = [1000, 600, 300];      // çok bulanık / bulanık / net
  const LEVELS = ['çok bulanık', 'bulanık', 'net'];
  const MODES = {
    tumu:   ['tümü', 'bütün ligler', () => true],
    turkiye:['türkiye', 'Süper Lig ve Türk kulüpleri', c => c[1] === 'Süper Lig' || c[1] === 'Türkiye'],
    avrupa: ['avrupa', 'Premier League, La Liga, Serie A, Bundesliga ve diğerleri', c => c[1] !== 'Süper Lig' && c[1] !== 'Türkiye'],
  };
  // Seri çarpanı: üst üste doğru sayısına göre
  const mult = s => s >= 6 ? 3 : s >= 4 ? 2.5 : s >= 3 ? 2 : s >= 2 ? 1.5 : 1;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const url = c => 'https://' + c[2];

  // Kırık görsel koruması: görsel önceden yüklenir; 8 sn içinde gelmezse o kulüp bu oturumda atlanır.
  const broken = new Set();
  const preload = c => new Promise(ok => {
    if (broken.has(c[0])) return ok(false);
    const im = new Image(), to = setTimeout(() => { im.src = ''; broken.add(c[0]); ok(false); }, 8000);
    im.onload = () => { clearTimeout(to); ok(im.naturalWidth > 0); };
    im.onerror = () => { clearTimeout(to); broken.add(c[0]); console.warn('[arma] görsel yüklenemedi:', c[0], url(c)); ok(false); };
    im.src = url(c);
  });

  const stats = () => Object.assign({ best: 0, bestAt: 0, games: 0, bestStreak: 0, history: [] }, Store.get('crest', {}));
  const loggedIn = () => !!Store.push; // firebase.js giriş yapılınca eşitlemeyi bağlar

  return {
    // Çevrimiçi düello (social.js) aynı kulüp listesini ve puanlamayı kullanır
    lib: { CLUBS, Q, BASE, LEVELS, mult, url, preload },
    mount(root) {
      let alive = true, mode = 'tumu';
      let S = null; // tur durumu
      const toList = () => Home.show('bolumler');

      let stopS = null;
      function setup() {
        stopS = Start.mount(root, {
          icon: 'shield', no: '05', title: 'Arma Bulmaca', line: 'Bulanık armadan kulübü tanı. Ne kadar erken bilirsen o kadar puan.',
          modes: ['two', 'solo', 'online'], invite: 'arma',
          rules: m => m === 'two' ? ['Arma <b>çok bulanık</b> başlar, bekledikçe netleşir.', 'Herkes kendi tarafındaki <b>dört şıktan</b> birini seçer. İlk doğru bilen soruyu alır.', 'Çok bulanıkken bilen <b>3</b>, bulanıkken <b>2</b>, netken <b>1 puan</b> alır. Yanlış seçen o soruda bir daha deneyemez.'] : ['Arma önce <b>çok bulanık</b> çıkar. Tanıdıysan 4 şıktan birini seç.', 'Emin değilsen <b>İpucu al</b>: arma netleşir ama puan düşer (<b>1000, 600, 300</b>).', 'Üst üste bildikçe seri çarpanı büyür: en fazla <b>×3</b>. Her tur ' + Q + ' soru.'],
          opts: [{ label: 'Ligler', main: true, only: ['two', 'solo'], vals: [['tumu', 'Hepsi'], ['turkiye', 'Türkiye'], ['avrupa', 'Avrupa']], val: mode, set: v => { mode = v; } }],
          note: m => { const b = stats().best; return b && m === 'solo' ? 'Rekorun: <b>' + b.toLocaleString('tr-TR') + '</b> puan' : ''; },
          go: a => (a.mode === 'two' ? two(a.names) : start()),
        });
      }

      // Tahtada iki kişi: arma ortada kendi kendine netleşir, şıklar iki yanda, ilk doğru bilen alır (sahne: kapis.js)
      let stage = null;
      const LV_MS = 5000; // her bulanıklık basamağının süresi; en son net hali iki katı kalır
      function two(names) {
        if (stage) stage.stop();
        if (stopS) { stopS(); stopS = null; }
        const all = CLUBS.filter(MODES[mode][2]), pool = shuffle(all), pts = [0, 0], ok = [0, 0];
        const s = stage = Kapis.stage(root, { title: 'Arma Bulmaca', names, cls: 'kp-arma', setup: () => { s.stop(); setup(); }, home: () => { s.stop(); toList(); }, again: () => two(names),
          center: '<div class="cr-plate"><img alt="Tahmin edilecek arma" draggable="false"></div><p class="kp-say" aria-live="polite"></p>' });
        const img = s.$('.cr-plate img'), say = s.$('.kp-say');
        let i = 0, c = null, opts = [], lv = 0, open = false, out = [], timers = [];
        const worth = () => 3 - lv;
        const level = n => { lv = n; img.className = 'lv' + n; say.textContent = `Şimdi bilen ${worth()} puan alır`; };
        const ask = async () => {
          if (i >= Q) return s.end({ win: pts[0] === pts[1] ? -1 : pts[0] > pts[1] ? 0 : 1, scores: pts, subs: ok.map(n => n + ' arma bildi') });
          img.className = 'lv0'; img.removeAttribute('src'); say.textContent = 'Arma geliyor…'; c = null;
          while (pool.length && !c) { const x = pool.shift(); if (await preload(x)) c = x; if (!s.alive()) return; }
          if (!c) { say.textContent = 'Armalar yüklenemedi. İnternet bağlantını kontrol et.'; return; }
          i++; out = [false, false]; open = true;
          const same = shuffle(all.filter(x => x !== c && x[1] === c[1])).slice(0, 2), rest = shuffle(all.filter(x => x !== c && !same.includes(x))).slice(0, 3 - same.length);
          opts = shuffle([c, ...same, ...rest]);
          img.src = url(c); level(0); s.hud(`${i} / ${Q}`, ''); s.clock(LV_MS * 4);
          s.P.forEach((p, k) => { s.st(k, ''); p.r.classList.remove('done'); p.b.innerHTML = opts.map((o, j) => `<button type="button" class="qz-c" data-j="${j}">${esc(o[0])}</button>`).join(''); });
          timers = [s.after(LV_MS, () => level(1)), s.after(LV_MS * 2, () => level(2)), s.after(LV_MS * 4, () => close(-1))];
        };
        const close = w => {
          if (!open) return; open = false; timers.forEach(s.cancel); s.clock(0);
          if (w >= 0) { pts[w] += worth(); ok[w]++; s.score(w, pts[w]); s.st(w, `Bildin! +${worth()}`, 'ok'); }
          img.className = 'lv2'; say.innerHTML = `<b>${esc(c[0])}</b>`;
          s.P.forEach(p => p.b.querySelectorAll('.qz-c').forEach((b, j) => { b.disabled = true; if (opts[j] === c) b.classList.add('good'); }));
          s.after(2600, ask);
        };
        s.P.forEach((p, k) => s.on(p.b, 'click', e => {
          const b = e.target.closest('.qz-c'); if (!b || b.disabled || !open || out[k]) return;
          if (opts[+b.dataset.j] === c) return close(k);
          out[k] = true; b.classList.add('bad'); p.b.querySelectorAll('.qz-c').forEach(x => { x.disabled = true; }); s.st(k, 'Yanlış, bu soruda hakkın bitti', 'no');
          if (out[0] && out[1]) close(-1);
        }));
        ask();
      }

      function start() {
        const pool = shuffle(CLUBS.filter(MODES[mode][2]));
        S = { pool, all: CLUBS.filter(MODES[mode][2]), i: 0, score: 0, streak: 0, best: 0, right: 0, log: [], cur: null, lv: 0, done: false };
        root.innerHTML = `
          <section class="cr">
            <div class="top"><button class="back">← Oyunlar</button><span class="crumb">Arma Bulmaca</span>
              <div class="cr-hud"><span>Soru <b id="qn">1/${Q}</b></span><span class="cr-combo" id="cb">Seri <b>0</b></span><span><b id="sc">0</b> puan</span></div></div>
            <div class="cr-main">
              <div class="cr-stage">
                <div class="cr-plate" id="plate"><img id="img" alt="Tahmin edilecek kulüp arması" draggable="false"><span class="cr-wait" id="wait">Yükleniyor…</span></div>
                <div class="cr-pop" id="pop" hidden></div>
              </div>
              <div class="cr-row">
                <span class="cr-worth" id="worth"></span>
                <button class="big ghost" id="hint">İpucu al</button>
              </div>
              <div class="cr-opts" id="opts"></div>
              <p class="cr-msg" id="msg" aria-live="polite"></p>
            </div>
          </section>`;
        $('.back', root).onclick = async () => { if (await Start.ask('Oyundan çıkılsın mı?', 'Puanın silinir.', 'Çık')) toList(); };
        $('#hint', root).onclick = hint;
        next();
      }

      // Sıradaki soruyu hazırla: görseli yüklenebilen bir kulüp bul, 3 yanlış şık seç (ikisi mümkünse aynı ligden).
      async function next() {
        if (S.i >= Q) return finish();
        S.done = false; S.lv = 0;
        const img = $('#img', root), wait = $('#wait', root);
        img.className = 'lv0'; img.removeAttribute('src'); wait.hidden = false;
        $('#opts', root).innerHTML = ''; $('#msg', root).textContent = ''; $('#pop', root).hidden = true;
        let c = null;
        while (S.pool.length) {
          const cand = S.pool.shift();
          if (await preload(cand)) { c = cand; break; }
          if (!alive) return;
        }
        if (!alive) return;
        if (!c) { wait.textContent = 'Armalar yüklenemedi. İnternet bağlantını kontrol et.'; return; }
        S.cur = c;
        const same = shuffle(S.all.filter(x => x !== c && x[1] === c[1])).slice(0, 2);
        // kalan yanlış şıklar da SEÇİLEN kategoriden (Türkiye modunda yabancı takım karışmasın)
        const rest = shuffle(S.all.filter(x => x !== c && !same.includes(x))).slice(0, 3 - same.length);
        S.opts = shuffle([c, ...same, ...rest]);
        img.src = url(c);
        img.onerror = () => { broken.add(c[0]); next(); }; // görsel son anda bozulursa soruyu değiştir
        wait.hidden = true;
        $('#qn', root).textContent = (S.i + 1) + '/' + Q;
        $('#opts', root).innerHTML = S.opts.map((o, k) => `<button class="cr-opt" data-k="${k}"><i>${k + 1}</i>${esc(o[0])}</button>`).join('');
        $('#opts', root).querySelectorAll('button').forEach(b => b.onclick = () => answer(+b.dataset.k));
        paint();
      }

      function paint() {
        const m = mult(S.streak + 1);
        $('#worth', root).innerHTML = S.done ? '' : `Bu soru: <b>${Math.round(BASE[S.lv] * m).toLocaleString('tr-TR')}</b> puan · ${LEVELS[S.lv]}${m > 1 ? ` · ×${String(m).replace('.', ',')}` : ''}`;
        const hb = $('#hint', root);
        hb.disabled = S.done || S.lv >= 2;
        hb.hidden = S.done;
        hb.textContent = S.lv === 0 ? 'İpucu al: bulanık göster' : S.lv === 1 ? 'İpucu al: net göster' : 'İpucu kalmadı';
        $('#img', root).className = 'lv' + (S.done ? 2 : S.lv);
        const cb = $('#cb', root);
        cb.innerHTML = 'Seri <b>' + S.streak + '</b>' + (mult(S.streak) > 1 ? ' · ×' + String(mult(S.streak)).replace('.', ',') : '');
        cb.classList.toggle('hot', S.streak >= 2);
        $('#sc', root).textContent = S.score.toLocaleString('tr-TR');
      }

      function hint() {
        if (S.done || S.lv >= 2) return;
        S.lv++; paint();
      }

      function answer(k) {
        if (S.done || !S.cur) return;
        S.done = true;
        const c = S.cur, ok = S.opts[k] === c;
        let pts = 0;
        if (ok) { S.streak++; S.right++; pts = Math.round(BASE[S.lv] * mult(S.streak)); S.score += pts; S.best = Math.max(S.best, S.streak); }
        else S.streak = 0;
        S.log.push({ name: c[0], league: c[1], ok, pts, lv: S.lv });
        $('#opts', root).querySelectorAll('button').forEach((b, i) => {
          b.disabled = true;
          if (S.opts[i] === c) b.classList.add('ok'); else if (i === k) b.classList.add('no'); else b.classList.add('dim');
        });
        const pop = $('#pop', root);
        pop.className = 'cr-pop ' + (ok ? 'ok' : 'no');
        pop.textContent = ok ? '+' + pts.toLocaleString('tr-TR') : 'olmadı';
        pop.hidden = false;
        $('#msg', root).innerHTML = '<span>' + (ok ? 'Doğru! ' : 'Doğru cevap: ') + '<b>' + esc(c[0]) + '</b> · ' + esc(c[1]) + '</span>';
        S.i++;
        paint();
        const nb = document.createElement('button');
        nb.className = 'big'; nb.id = 'nx'; nb.textContent = S.i >= Q ? 'Sonucu gör' : 'Sonraki arma';
        nb.onclick = next;
        $('#msg', root).append(nb);
        nb.focus({ preventScroll: true });
      }

      function finish() {
        const st = stats();
        const record = S.score > st.best;
        st.games++;
        if (record) { st.best = S.score; st.bestAt = Date.now(); }
        st.bestStreak = Math.max(st.bestStreak, S.best);
        st.history = [{ s: S.score, c: S.right, m: mode, at: Date.now() }].concat(st.history).slice(0, 20);
        Store.set('crest', st); // giriş yapılmışsa Firebase hesabına da yazılır
        if (window.FE) FE.logScore('arma', S.score, { mode: 'solo', pb: record }); // liderlik tablosu
        root.innerHTML = `
          <section class="cr cr-end">
            <div class="geo-card wide">
              <p class="geo-k">Arma Bulmaca${record ? ' · <span class="cr-rec">Yeni rekor</span>' : ''}</p>
              <p class="geo-big">${S.score.toLocaleString('tr-TR')}<small> puan</small></p>
              <p class="geo-sub"><b>${S.right}/${Q}</b> doğru · en uzun seri <b>${S.best}</b> · rekorun <b>${st.best.toLocaleString('tr-TR')}</b></p>
              <ol class="geo-log">${S.log.map((x, i) => `<li><span>${i + 1}. ${esc(x.name)} · ${x.ok ? LEVELS[x.lv] : 'Yanlış'}</span><b>${x.ok ? '✓' : '✗'}</b><i>${x.ok ? '+' + x.pts.toLocaleString('tr-TR') : '0'}</i></li>`).join('')}</ol>
              <p class="geo-sub">${loggedIn() ? 'Skorun hesabına kaydedildi.' : 'Giriş yaparsan rekorların hesabına kaydedilir.'}</p>
              <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="home">Başka oyun seç</button></div>
            </div>
          </section>`;
        $('#again', root).onclick = start;
        $('#home', root).onclick = toList;
      }

      // Klavye: 1–4 şık, H ipucu, Enter sonraki
      const key = e => {
        if (!S || !root.querySelector('.cr-main') || e.target.tagName === 'INPUT') return;
        if (/^[1-4]$/.test(e.key) && !S.done) answer(+e.key - 1);
        else if ((e.key === 'h' || e.key === 'H') && !S.done) hint();
        else if (e.key === 'Enter' && S.done) { e.preventDefault(); $('#nx', root)?.click(); }
      };
      document.addEventListener('keydown', key);
      setup();
      return () => { alive = false; if (stage) stage.stop(); if (stopS) stopS(); document.removeEventListener('keydown', key); };
    }
  };
})();
