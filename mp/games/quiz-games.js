// Soru turlu beş oyun: kurallar (sunucu + tek ekran) ve görünüm (sadece tarayıcı) aynı dosyada; motor mp/quiz.js, arayüz mp/quiz-ui.js.
//   arena  Futbol Bilgi Arenası — 4 şık, herkes aynı anda; doğru + hızlı = çok puan. Kategori ve zorluk seçilir, soru tekrar etmez.
//   emoji  Emoji Futbolcu       — emojilerden futbolcuyu yaz; ilk doğru bilen alır, yanlış yapan o soruda kilitlenir.
//   xy     Futbolcu X mi Y mi   — iki futbolcu, bir ölçüt; doğru seçimde seri bonusu.
//   bul    Takımını Bul         — kulüpler eskiden yeniye tek tek açılır; az ipucuyla bilen çok puan alır.
//   harita Futbol Haritası      — kulübün stadını haritada işaretle; yakın tahmin çok puan.
// Veri: mp/facts.js (FACTS), mp/career-data.js (CAREER_DATA), mp/pdb.js (PDB).
(function (G) {
  const MP = G.MP, R = MP.R, F = G.FACTS, PDB = G.PDB, esc = MP.esc;
  const ui = (id, o) => { if (MP.quizUI) MP.quizUI(id, o); }; // sunucuda arayüz yok
  const LV = { kolay: 1, orta: 2, zor: 3 };
  // zorluğa göre havuz: önce tam o seviye, biterse kolaydan zora doğru diğerleri (soru asla tekrar etmez)
  const byLevel = (list, lv, used, key) => {
    const free = list.filter(x => !used.includes(key(x)));
    const same = free.filter(x => x.sv === LV[lv]);
    return same.length ? same : free;
  };
  // futbolcu cevabı: PDB'nin bildiği yazımlar (tam ad, soyadı, takma ad, 7+ harfte tek harf hatası)
  const isPlayer = (typed, name) => PDB.resolve(typed).some(p => p.name === name);
  const named = typed => { const c = PDB.resolve(typed); return c.length ? c[0].name : ''; };

  /* ---------------- Futbol Bilgi Arenası ---------------- */
  const KAT = { hepsi: 'Hepsi', dunya: 'Dünya futbolu', turk: 'Türk futbolu', kulup: 'Kulüpler', efsane: 'Efsaneler', turnuva: 'Turnuvalar' };
  const quizPool = cfg => F.QUIZ.map((q, i) => Object.assign({ i }, q)).filter(q => cfg.kat === 'hepsi' || q.kat === cfg.kat);
  MP.quiz({
    id: 'arena', title: 'Futbol Bilgi Arenası', mode: 'all',
    settings: {
      kat: { label: 'Kategori', opts: Object.keys(KAT), fmt: k => KAT[k], def: 'hepsi' },
      rounds: { def: 10, opts: [5, 10, 15] }, time: { def: 20, opts: [10, 15, 20, 30] }, level: { def: 'orta' }, reveal: { def: true },
    },
    rules: cfg => [
      `Her turda bir soru ve dört şık. Herkes aynı anda, kendi cihazından ya da tahtada kendi adını seçerek cevaplar.`,
      `Doğru cevap <b>500</b> puan, hızlı olana <b>500'e kadar</b> ek puan. Yanlışın cezası yok ama puanı da yok. Süre: <b>${cfg.time} sn</b>.`,
      `${cfg.rounds} soru, ${KAT[cfg.kat].toLocaleLowerCase('tr')}. Aynı soru bir oyunda iki kez gelmez.` + (cfg.reveal ? ' Tur sonunda doğru şık gösterilir.' : ''),
    ],
    size: ctx => quizPool(ctx.cfg).length,
    pick(ctx, st) {
      const q = MP.pickOne(byLevel(quizPool(ctx.cfg), ctx.cfg.level, st.used, x => x.i), ctx.rnd);
      st.used.push(q.i);
      const opts = MP.shuffle(q.opts, ctx.rnd);
      return { pub: { q: q.q, opts, kat: q.kat, sv: q.sv }, sol: { i: opts.indexOf(q.opts[0]), text: q.opts[0] } };
    },
    check: (q, v) => ({ r: v === q.sol.i ? R.OK : Number.isInteger(v) && v >= 0 && v < 4 ? R.NO : R.BAD }),
  });
  ui('arena', {
    cls: 'qz-arena', kind: 'choice', mode: 'all',
    tag: g => KAT[g.pub.kat] + ' · ' + ['', 'kolay', 'orta', 'zor'][g.pub.sv],
    q: p => `<p class="qz-big">${esc(p.q)}</p>`,
    choices: p => p.opts.map(esc),
    sol: s => `<b>${esc(s.text)}</b>`,
  });

  /* ---------------- Emoji Futbolcu ---------------- */
  MP.quiz({
    id: 'emoji', title: 'Emoji Futbolcu', mode: 'first',
    settings: { rounds: { def: 10, opts: [5, 10, 15] }, time: { def: 30, opts: [20, 30, 45] }, level: { def: 'kolay' }, reveal: { def: true } },
    rules: cfg => [
      'Emojiler bir futbolcuyu anlatıyor: lakabı, sevinci, ülkesi, unutulmaz anı…',
      `Futbolcunun adını yaz. <b>İlk doğru bilen</b> soruyu alır (hızına göre 500–1000 puan). Yanlış yazan o soruda bir daha deneyemez.`,
      `${cfg.rounds} soru, her biri <b>${cfg.time} sn</b>.` + (cfg.reveal ? ' Kimse bilemezse cevap gösterilir.' : ''),
    ],
    size: () => F.EMOJI.length,
    pick(ctx, st) {
      const e = MP.pickOne(byLevel(F.EMOJI, ctx.cfg.level, st.used, x => x.a), ctx.rnd);
      st.used.push(e.a);
      return { pub: { e: e.e, sv: e.sv }, sol: { text: e.a } };
    },
    check: (q, v) => {
      const t = String(v || '').slice(0, 40);
      if (isPlayer(t, q.sol.text)) return { r: R.OK, shown: q.sol.text };
      const n = named(t);
      return { r: n ? R.NO : R.BAD, shown: n || 'Futbolcu bulunamadı' };
    },
  });
  // Windows bayrak emojisini çizmez, yerine iki harf yazar (FR): bayraklar resim olarak konur
  const emo = s => esc(s).replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, m => { const k = [...m].map(c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 97)).join(''); return `<img class="emo-f" src="https://flagcdn.com/w160/${k}.png" alt="${m}" draggable="false">`; });
  ui('emoji', {
    cls: 'qz-emoji', kind: 'text', mode: 'first',
    tag: g => ['', 'kolay', 'orta', 'zor'][g.pub.sv],
    q: p => `<p class="qz-emo" aria-label="Emoji ipucu">${emo(p.e)}</p>`,
    sol: s => `<b>${esc(s.text)}</b>`,
  });

  /* ---------------- Futbolcu X mi Y mi ---------------- */
  const clubsOf = r => new Set(r[3]).size;
  const XK = {
    // ara: iki futbolcu arasındaki en küçük fark; yakın değerler yazı turaya döner
    yas: { t: 'Hangisi daha önce doğdu?', ara: 3, v: p => p.born, fmt: v => v + ' doğumlu', big: false },
    genc: { t: 'Hangisi daha genç?', ara: 3, v: p => p.born, fmt: v => v + ' doğumlu', big: true },
    bdo: { t: 'Hangisi daha çok Ballon d\'Or kazandı?', v: p => p.bdo, fmt: v => v + ' Ballon d\'Or', big: true },
    boy: { t: 'Hangisi daha uzun?', ara: 5, v: p => p.val, fmt: v => v + ' cm', big: true },
    kulup: { t: 'Kariyerinde hangisi daha çok kulübün formasını giydi?', ara: 3, v: p => p.clubs, fmt: v => v + ' kulüp', big: true },
  };
  const KRIT = { karisik: 'Karışık', yas: 'Yaş', boy: 'Boy', bdo: 'Ballon d\'Or', kulup: 'Kulüp sayısı' };
  MP.quiz({
    id: 'xy', title: 'Futbolcu X mi Y mi?', mode: 'all',
    settings: {
      kriter: { label: 'Ölçüt', opts: Object.keys(KRIT), fmt: k => KRIT[k], def: 'karisik' },
      rounds: { def: 10, opts: [10, 15, 20] }, time: { def: 10, opts: [8, 10, 15] }, reveal: { def: true },
    },
    rules: cfg => [
      'Ekranda iki futbolcu ve bir soru var: kim daha yaşlı, kim daha uzun, kim daha çok Ballon d\'Or aldı, kim daha çok kulüp gezdi?',
      `Doğru seçim <b>100</b> puan; üst üste her doğru <b>+50</b> seri bonusu getirir (en fazla +200). Yanlış ya da süre seriyi bozar. Süre: <b>${cfg.time} sn</b>.`,
      `${cfg.rounds} soru.` + (cfg.reveal ? ' Tur sonunda iki futbolcunun değeri gösterilir.' : '') + ' Veri sabittir: doğum yılı, boy, Ballon d\'Or (2026 dahil), kariyer kulüpleri (kiralıklar dahil).',
    ],
    pick(ctx, st) {
      const people = F.PEOPLE, car = G.CAREER_DATA.map(r => ({ name: r[0], clubs: clubsOf(r), nat: r[1] }));
      for (let t = 0; t < 500; t++) {
        let k = ctx.cfg.kriter === 'karisik' ? MP.pickOne(['yas', 'genc', 'boy', 'bdo', 'kulup'], ctx.rnd) : ctx.cfg.kriter;
        if (k === 'yas' && ctx.rnd() < 0.5) k = 'genc';
        const K = XK[k], pool = k === 'kulup' ? car : k === 'boy' ? F.BOY : people.filter(p => K.v(p) != null);
        const a = MP.pickOne(pool, ctx.rnd), b = MP.pickOne(pool, ctx.rnd);
        if (!a || !b || a === b || Math.abs(K.v(a) - K.v(b)) < (K.ara || 1)) continue;
        if (k === 'bdo' && !K.v(a) && !K.v(b)) continue;
        const key = [a.name, b.name].sort().join('|') + k;
        if (st.used.includes(key)) continue;
        st.used.push(key);
        const hi = K.big ? K.v(a) > K.v(b) : K.v(a) < K.v(b);
        return { pub: { k, q: K.t, a: a.name, b: b.name }, sol: { i: hi ? 0 : 1, a: K.fmt(K.v(a)), b: K.fmt(K.v(b)) } };
      }
    },
    check: (q, v) => ({ r: v === q.sol.i ? R.OK : v === 0 || v === 1 ? R.NO : R.BAD }),
    pts: ({ streak }) => 100 + 50 * Math.min(4, streak - 1),
  });
  const init = n => n.split(' ').map(w => w[0]).join('').slice(0, 2);
  ui('xy', {
    cls: 'qz-xy', kind: 'choice', mode: 'all',
    tag: (g, v) => { const s = v.me !== 'L' && g.streak && g.streak[v.me]; return s > 1 ? `Seri ×${s}` : KRIT[g.pub.k === 'genc' ? 'yas' : g.pub.k]; },
    q: p => `<p class="qz-big">${esc(p.q)}</p>`,
    choices: p => [p.a, p.b].map(n => `<span class="xy-av" aria-hidden="true">${esc(init(n))}</span>${esc(n)}`),
    sol: (s, v) => `<div class="xy-sol"><span>${esc(v.g.pub.a)}: <b>${esc(s.a)}</b></span><span>${esc(v.g.pub.b)}: <b>${esc(s.b)}</b></span></div>`,
  });

  /* ---------------- Takımını Bul ---------------- */
  const careers = lv => G.CAREER_DATA.filter(r => new Set(r[3]).size >= 3 && (lv === 'zor' ? r[2] >= 2 : lv === 'orta' ? r[2] <= 2 : r[2] === 1));
  const accepts = (r, typed) => {
    const N = PDB.norm, t = N(typed), p = r[0].split(' ');
    if (t.length < 2) return false;
    const keys = new Set([N(r[0]), ...(r[4] || []).map(N)]);
    if (p.length > 1) { keys.add(N(p[p.length - 1])); keys.add(N(p.slice(1).join(''))); }
    return [...keys].some(k => k.length >= 2 && (k === t || (k.length >= 7 && t.length >= 6 && PDB.lev(k, t) <= 1))) || isPlayer(typed, r[0]);
  };
  MP.quiz({
    id: 'bul', title: 'Takımını Bul', mode: 'clue',
    settings: { rounds: { def: 5, opts: [3, 5, 7] }, time: { def: 45, opts: [30, 45, 60] }, level: { def: 'kolay' }, reveal: { def: true } },
    rules: cfg => [
      'Bir futbolcunun kulüpleri <b>eskiden yeniye</b> tek tek açılır; son ipucu milli takımıdır.',
      'İstediğin an tahmin et. İlk ipucuyla bilen <b>1000</b>, her yeni ipucu <b>150</b> eksik (en az 250). Yanlış tahmin seni bir sonraki ipucuna kadar kilitler.',
      `${cfg.rounds} futbolcu, her biri <b>${cfg.time} sn</b>.` + (cfg.reveal ? ' Tur sonunda futbolcu gösterilir.' : ''),
    ],
    size: () => G.CAREER_DATA.length,
    pick(ctx, st) {
      const pool = careers(ctx.cfg.level).filter(r => !st.used.includes(r[0]));
      const r = MP.pickOne(pool.length ? pool : G.CAREER_DATA.filter(x => !st.used.includes(x[0])), ctx.rnd);
      st.used.push(r[0]);
      const cl = r[3].filter((c, i) => c !== r[3][i - 1]); // arka arkaya aynı kulüp tek ipucu
      return { pub: { n: cl.length + 1 }, clues: cl.map(c => ({ t: 'club', v: c })).concat({ t: 'nat', v: r[1] }), sol: { text: r[0] }, row: r };
    },
    check: (q, v) => {
      const t = String(v || '').slice(0, 40);
      if (accepts(q.row, t)) return { r: R.OK, shown: q.sol.text };
      const n = named(t);
      return { r: n ? R.NO : R.BAD, shown: n || 'Futbolcu bulunamadı' };
    },
    pts: ({ clue }) => Math.max(250, 1000 - 150 * (clue - 1)),
  });
  // kulüp arması ve bayrak (FDB sayfada const; sunucuda yok)
  const pic = (c, bos) => { const src = typeof FDB !== 'undefined' ? (c.t === 'club' ? FDB.crest(c.v) : FDB.flag(c.v)) : ''; return src ? `<img src="${src}" alt="" loading="lazy" draggable="false">` : bos ? '' : `<i>${esc(c.v.slice(0, 2))}</i>`; };
  ui('bul', {
    cls: 'qz-bul', kind: 'text', mode: 'clue', unit: 'Futbolcu',
    tag: g => `İpucu ${g.clue} / ${g.nclue} · şimdi bilirsen ${Math.max(250, 1000 - 150 * (g.clue - 1))}`,
    q: (p, v) => `<ol class="bul-tr">${v.g.clues.map((c, i) => `<li class="${c.t}${i === v.g.clues.length - 1 && v.g.stage === 'q' ? ' new' : ''}">${pic(c)}<b>${esc(c.v)}</b></li>`).join('')}${Array.from({ length: p.n - v.g.clues.length }, () => '<li class="sk"><i>?</i><b>kapalı</b></li>').join('')}</ol>`,
    sol: s => `<b>${esc(s.text)}</b>`,
  });

  /* ---------------- Futbol Haritası ---------------- */
  const BOLGE = { tr: 'Türkiye', eu: 'Avrupa', karisik: 'Karışık' };
  const places = b => F.PLACES.filter(p => b === 'karisik' || p.b === b);
  const km = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  // tam puan 15 km içinde; Türkiye'de 500 km, Avrupa'da 1500 km uzakta puan biter
  MP.harita = { km, score: (d, b) => (d <= 15 ? 1000 : Math.max(0, Math.round(1000 * (1 - d / (b === 'tr' ? 500 : 1500))))) };
  MP.quiz({
    id: 'harita', title: 'Futbol Haritası', mode: 'all', turns: true, revMs: 7000,
    settings: {
      bolge: { label: 'Harita', opts: Object.keys(BOLGE), fmt: k => BOLGE[k], def: 'karisik' },
      rounds: { def: 5, opts: [5, 8, 10] }, time: { def: 20, opts: [15, 20, 30] }, reveal: { def: true },
    },
    rules: cfg => [
      'Ekranda bir kulüp çıkar. Haritada stadının olduğu yere dokun, <b>Tahmini gönder</b>.',
      '15 km içinde <b>1000</b> puan; uzaklaştıkça azalır (Türkiye kulüplerinde 500 km, Avrupa kulüplerinde 1500 km sonra puan yok).',
      `${cfg.rounds} kulüp, her biri <b>${cfg.time} sn</b>.` + (cfg.reveal ? ' Tur sonunda gerçek yer ve herkesin tahmini haritada görünür.' : ''),
    ],
    size: ctx => places(ctx.cfg.bolge).length,
    pick(ctx, st) {
      const p = MP.pickOne(places(ctx.cfg.bolge).filter(x => !st.used.includes(x.club)), ctx.rnd);
      st.used.push(p.club);
      return { pub: { club: p.club, b: p.b }, sol: { lat: p.lat, lng: p.lng, club: p.club } };
    },
    check: (q, v) => {
      if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isFinite) || Math.abs(v[0]) > 90 || Math.abs(v[1]) > 180) return { r: R.BAD };
      const d = km(q.sol, { lat: v[0], lng: v[1] }), pts = MP.harita.score(d, q.pub.b);
      return { r: pts >= 500 ? R.OK : R.NO, pts, shown: Math.round(d) + ' km', keep: [+v[0].toFixed(4), +v[1].toFixed(4)] };
    },
  });
  ui('harita', {
    cls: 'qz-map', mode: 'all', unit: 'Kulüp',
    tag: g => BOLGE[g.pub.b],
    q: p => `<div class="map-q">${pic({ t: 'club', v: p.club }, true)}<b>${esc(p.club)}</b><span>stadı nerede?</span></div>`,
    sol: (s, v) => `<b>${esc(s.club)}</b>` + (v.me !== 'L' && v.g.ans[v.me] ? ` · senin tahminin ${esc(v.g.ans[v.me].shown)} uzakta` : ''),
    // harita bileşeni: tahtada ve telefonda aynı; tur sonunda gerçek yer + bütün tahminler
    kind(box, send) {
      box.innerHTML = '<div class="map-w"><div class="map-m"></div><p class="map-l">Harita yükleniyor…</p></div><button class="big" type="button" disabled>Tahmini gönder</button>';
      const btn = box.querySelector('button');
      let L = null, map = null, layer = null, pick = null, last = '', can = false;
      // iğne rengi: iki kişilik oyunda oyuncunun kendi rengi (1 kırmızı, 2 mavi)
      const color = id => ['#ff4f5e', '#3f8ff7'][cur.players.findIndex(p => p.id === id)] || '#ff4f5e';
      const BOX = { tr: [[35.8, 25.6], [42.2, 44.9]], eu: [[35, -10.5], [60.5, 31]], karisik: [[35, -10.5], [60.5, 45]] };
      const ready = typeof Geo !== 'undefined' && Geo.leaflet ? Geo.leaflet() : Promise.reject(new Error('Harita yüklenemedi'));
      ready.then(l => {
        if (!box.isConnected) return; // harita yüklenirken oyundan çıkıldı
        L = l;
        map = L.map(box.querySelector('.map-m'), { zoomControl: true, attributionControl: true, worldCopyJump: true });
        // yazısız altlık: şehir adları tahmini kolaylaştırmasın
        Harita.layer(map, { labels: false });
        layer = L.layerGroup().addTo(map);
        box.querySelector('.map-l').remove();
        map.on('click', e => { if (!can) return; pick = [e.latlng.lat, e.latlng.lng]; layer.clearLayers(); L.marker(pick, { icon: Harita.pin(color(cur.g.turn || cur.me)), keyboard: false }).addTo(layer); btn.disabled = false; });
        if (cur) api.update(cur, can);
      }, e => { box.querySelector('.map-l').textContent = e.message; });
      btn.onclick = () => { if (pick && can) { send(pick); pick = null; btn.disabled = true; } };
      let cur = null;
      const api = {
        update(v, ok) {
          cur = v; can = ok;
          if (!map) return;
          const g = v.g, k = g.i + g.stage + (g.turn || '');
          if (k !== last) {
            last = k; layer.clearLayers(); pick = null;
            map.fitBounds(BOX[g.stage === 'rev' && g.sol ? 'karisik' : v.cfg.bolge === 'karisik' ? g.pub.b : v.cfg.bolge], { animate: false });
            if (g.stage === 'rev' && g.sol) {
              const P = new Map(v.players.map(p => [p.id, p]));
              const t = [g.sol.lat, g.sol.lng];
              L.marker(t, { icon: Harita.flag(), keyboard: false, zIndexOffset: 500 }).addTo(layer);
              const pts = [t];
              for (const [id, a] of Object.entries(g.ans)) {
                if (!Array.isArray(a.v)) continue;
                pts.push(a.v);
                L.polyline([a.v, t], { color: v.players.length > 2 ? '#ffc23d' : color(id), weight: 4, interactive: false }).addTo(layer);
                L.marker(a.v, { icon: v.players.length > 2 ? L.divIcon({ className: 'map-me', html: MP.av((P.get(id) || {}).av) || '•', iconSize: [34, 34], iconAnchor: [17, 17] }) : Harita.pin(color(id)), keyboard: false }).addTo(layer);
              }
              map.fitBounds(L.latLngBounds(pts).pad(0.3), { animate: false, maxZoom: 7 });
            }
          }
          btn.disabled = !ok || !pick;
          btn.hidden = g.stage !== 'q' || !ok && !!g.ans[v.me];
          box.classList.toggle('off', !ok);
          setTimeout(() => map && map.invalidateSize(), 0);
        },
        destroy() { if (map) map.remove(); map = null; },
      };
      return api;
    },
  });
})(globalThis);
