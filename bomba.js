// Futbolcu Bombası — son harften yeni futbolcu türet, bomba elinde patlamasın
// İsim havuzu (bomba-data.js, ~31 bin futbolcu) yalnızca oyun açıldığında yüklenir.
// index.html içindeki $, Store, Home ve FB'yi; firebase.js'in window.FE (liderlik tablosu) arayüzünü kullanır.
const Bomb = (() => {
  const TYPE_MAX = 4000;          // yazmaya başlayınca süre en fazla bu kadar donar (ms)
  const MIN_START = 5;            // bir harfle başlayan bu kadardan az isim varsa bir önceki harfe geçilir
  const PARTICLES = new Set(['van', 'von', 'de', 'di', 'da', 'del', 'della', 'dos', 'das', 'der', 'den', 'le', 'la', 'el', 'al', 'ben', 'mac', 'mc', 'ter', 'ten', 'du', 'do']);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // Türkçe ve diğer aksanlı harfleri sadeleştir: İ/ı→I, Ş→S, Ç→C, Ğ→G, Ü→U, Ö→O, é→E, ñ→N, ø→O, ß→SS, æ→AE…
  const norm = x => String(x)
    .replace(/[ıİ]/g, 'i').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe').replace(/[øØ]/g, 'o')
    .replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/[þÞ]/g, 'th')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').toUpperCase();
  const lastLetter = key => key.slice(-1);

  /* ---------- isim dizini ---------- */
  let dataP = null, IDX = null;
  function loadData() {
    return dataP || (dataP = new Promise((ok, no) => {
      if (window.BOMB_DATA) return ok();
      const s = document.createElement('script');
      s.src = 'bomba-data.js';
      s.onload = () => ok();
      s.onerror = () => { dataP = null; no(new Error('İsim listesi yüklenemedi')); };
      document.head.append(s);
    })).then(build);
  }
  function build() {
    if (IDX) return IDX;
    const { names, famous } = window.BOMB_DATA;
    const map = new Map();        // anahtar → isim sırası (küçük = daha tanınmış)
    const add = (k, i) => { if (k.length >= 3 && !map.has(k)) map.set(k, i); };
    const all = names.slice();
    // sitenin diğer oyunlarındaki futbolcular da kabul edilsin
    const have = new Set(all);
    if (window.FB) FB.all.forEach(f => { if (!have.has(f.name)) all.push(f.name); });
    // Çok yaygın bir ÖN İSİM (Arda, Cristiano, Emre, David…) tek başına kabul edilmez: listede o adı soyadı olarak
    // taşıyan nadir biri olsa bile (Alp Arda, Domenico Cristiano) yazan kişi ön ismi kastediyor. Tam ad yazılırsa kabul.
    // Ölçüt: ön isim olarak en az 3 kez ve soyadı olarak geçtiğinin 3 katından fazla; tek isimli oyuncular (Ronaldo, Pedro) hariç.
    const first = {}, last = {}, full = new Set();
    all.forEach(n => {
      full.add(norm(n));
      const t = n.split(/\s+/).filter(Boolean);
      if (t.length > 1) { const f = norm(t[0]), l = norm(t[t.length - 1]); first[f] = (first[f] || 0) + 1; last[l] = (last[l] || 0) + 1; }
    });
    const givenName = k => !full.has(k) && (first[k] || 0) >= 3 && first[k] > 3 * (last[k] || 0);
    all.forEach((n, i) => {
      add(norm(n), i);
      const t = n.split(/\s+/).filter(Boolean);
      if (t.length > 1) {
        const sur = norm(t[t.length - 1]);
        if (!givenName(sur)) add(sur, i);                                // soyadı: "Ronaldo"
        if (PARTICLES.has(t[t.length - 2].toLowerCase())) add(norm(t.slice(-2).join('')), i); // "van Dijk", "De Bruyne"
      }
    });
    // (Eskiden Günün Oyuncusu'nun kelime listesi de eklenirdi; o liste ön isimleri de içerdiği için "Arda" geçiyordu.)
    // her harfle başlayan isim sayısı (çok az olan harflerde bir önceki harfe geçilir)
    const starts = {};
    for (const k of map.keys()) starts[k[0]] = (starts[k[0]] || 0) + 1;
    // tanınmış isimler: bot ve açılış için. Harfe göre gruplu.
    const fam = {};
    for (let i = 0; i < famous; i++) { const k = norm(names[i]); (fam[k[0]] = fam[k[0]] || []).push(i); }
    IDX = { map, all, starts, fam, famous, givenName: k => !map.has(k) && (first[k] || 0) >= 3 };
    return IDX;
  }
  // Sıradaki harf: son harf; o harfle neredeyse hiç isim yoksa bir öncekine bakılır.
  function nextLetter(key) {
    for (let i = key.length - 1; i >= 0; i--) if ((IDX.starts[key[i]] || 0) >= MIN_START) return key[i];
    return 'A';
  }
  // Bot/açılış için: harfe uyan, kullanılmamış, bıraktığı harf de "adil" olan tanınmış bir isim
  function famousFor(letter, used) {
    const list = (IDX.fam[letter] || []).filter(i => !used.has(norm(IDX.all[i])));
    if (!list.length) return null;
    const fair = list.filter(i => (IDX.fam[lastLetter(norm(IDX.all[i]))] || []).length >= 15);
    const pool = (fair.length ? fair : list).slice(0, 220); // en tanınmış ilk 220 arasından
    return IDX.all[pick(pool)];
  }
  function seedName(used) {
    const letters = Object.keys(IDX.fam).filter(l => IDX.fam[l].length >= 25);
    for (let t = 0; t < 20; t++) { const n = famousFor(pick(letters), used); if (n) return n; }
    return 'Cristiano Ronaldo';
  }

  /* ---------- ses (Web Audio) ---------- */
  let AC = null;
  let muted = false;
  try { muted = localStorage.getItem('fe.bombMute') === '1'; } catch (e) {}
  const audio = () => { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} return AC; };
  function thump(t, f, g) {
    const o = AC.createOscillator(), v = AC.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.12);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(v).connect(AC.destination); o.start(t); o.stop(t + 0.18);
  }
  function tick(t, heat) {
    const o = AC.createOscillator(), v = AC.createGain();
    o.type = 'square'; o.frequency.value = 1400 + heat * 900;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.05 + heat * 0.05, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    o.connect(v).connect(AC.destination); o.start(t); o.stop(t + 0.05);
  }
  // kalp atışı: tik + "lub-dub"; ısındıkça sesler güçlenir
  function beat(heat) {
    if (muted || !audio()) return;
    const t = AC.currentTime + 0.01;
    tick(t, heat);
    thump(t + 0.02, 70, 0.35 + heat * 0.4);
    thump(t + 0.16, 58, 0.22 + heat * 0.3);
  }
  function boom() {
    if (muted || !audio()) return;
    const t = AC.currentTime + 0.01, len = 1.4;
    const buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.2);
    const src = AC.createBufferSource(); src.buffer = buf;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(140, t + len);
    const v = AC.createGain(); v.gain.setValueAtTime(0.9, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(lp).connect(v).connect(AC.destination); src.start(t);
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    g.gain.setValueAtTime(0.8, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + 1);
  }
  function chime() {
    if (muted || !audio()) return;
    const t = AC.currentTime + 0.01;
    [660, 990].forEach((f, i) => {
      const o = AC.createOscillator(), v = AC.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t + i * 0.07); v.gain.exponentialRampToValueAtTime(0.18, t + i * 0.07 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.25);
      o.connect(v).connect(AC.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.3);
    });
  }
  function buzz() {
    if (muted || !audio()) return;
    const t = AC.currentTime + 0.01, o = AC.createOscillator(), v = AC.createGain();
    o.type = 'sawtooth'; o.frequency.value = 140;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.12, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(v).connect(AC.destination); o.start(t); o.stop(t + 0.25);
  }

  /* ---------- bomba görseli ---------- */
  const BOMB_SVG = `
    <svg class="bm-svg" viewBox="0 0 220 220" aria-hidden="true">
      <defs>
        <radialGradient id="bmBody" cx="36%" cy="32%" r="72%">
          <stop offset="0" id="bmS0" stop-color="#5b6b8c"/><stop offset=".5" id="bmS1" stop-color="#1e2638"/><stop offset="1" id="bmS2" stop-color="#070a12"/>
        </radialGradient>
        <radialGradient id="bmSpark"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fde68a"/><stop offset="1" stop-color="#f97316" stop-opacity="0"/></radialGradient>
      </defs>
      <path class="bm-fuse-bg" d="M134 58 C 146 36, 168 40, 176 24 S 196 8, 204 14" />
      <path class="bm-fuse" id="bmFuse" pathLength="100" d="M134 58 C 146 36, 168 40, 176 24 S 196 8, 204 14" />
      <g class="bm-spark" id="bmSparkG"><circle r="13" fill="url(#bmSpark)"/><circle r="3.5" fill="#fff"/></g>
      <rect class="bm-cap" x="112" y="46" width="36" height="24" rx="5" transform="rotate(38 130 58)"/>
      <circle cx="104" cy="130" r="72" fill="url(#bmBody)" class="bm-body"/>
      <ellipse cx="78" cy="98" rx="20" ry="13" fill="#fff" opacity=".22" transform="rotate(-30 78 98)"/>
      <text x="104" y="146" class="bm-num" id="bmNum">15</text>
    </svg>`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c1, c2, t) => '#' + [0, 2, 4].map(i => Math.round(lerp(parseInt(c1.substr(i, 2), 16), parseInt(c2.substr(i, 2), 16), t)).toString(16).padStart(2, '0')).join('');

  // firebase.js bir modül olarak sayfadan sonra yüklenir: liderlik tablosu için hazır olmasını bekle (en fazla 8 sn)
  const waitFE = () => new Promise(ok => {
    const t0 = Date.now();
    const f = () => { if (window.FE) return window.FE.ready().then(() => ok(window.FE)); if (Date.now() - t0 > 8000) return ok(null); setTimeout(f, 150); };
    f();
  });

  /* ---------- oyun ---------- */
  return {
    // Çevrimiçi düello (social.js) aynı isim havuzunu, bombayı ve sesleri kullanır
    lib: { loadData, norm, idx: () => IDX, nextLetter, seedName, famousFor, BOMB_SVG, mix, lerp, sound: { beat, boom, chime, buzz } },
    mount(root) {
      let alive = true, raf = 0, timers = [];
      const later = (f, ms) => { const t = setTimeout(() => { if (alive) f(); }, ms); timers.push(t); return t; };
      const toList = () => Home.show('bolumler');
      const saved = Object.assign({ mode: 'sinif', count: 2, lives: 3, time: 15, names: [] }, Store.get('bombcfg', {}));
      let cfg = saved;
      let G = null; // oyun durumu

      /* ----- kurulum ekranı ----- */
      function setup() {
        root.innerHTML = `
          <section class="a">
            <div class="top"><button class="back">← bölümler</button><span class="crumb">06 / futbolcu bombası</span><span></span></div>
            <div class="a-setup">
              <div>
                <div class="a-big">FUTBOLCU <br>BOMBASI</div>
                <details class="a-how"><summary>Nasıl oynanır?</summary>
                <p class="a-rules">
                  ekranda bir futbolcu adı çıkar. sıradaki oyuncu, bu ismin <b>son harfiyle başlayan</b> başka bir gerçek futbolcu yazar: Ronaldo → Osimhen → Neymar.<br>
                  bomba sende patlarsa <b>can</b> kaybedersin. <b>yazmaya başlayınca süre durur</b>, ama en fazla <b>4 saniye</b>; sonra yeniden akar.<br>
                  türkçe harfler sorun değil (ş=s, ı=i, ö=o…). ad soyad ya da sadece soyad yeter; aynı isim iki kez söylenemez.
                </p>
                </details>
              </div>
              <div class="a-form" id="frm"></div>
            </div>
          </section>`;
        $('.back', root).onclick = toList;
        drawForm();
      }
      function seg(id, opts, val, on) {
        const el = $('#' + id, root);
        el.innerHTML = opts.map(([v, t]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${t}</button>`).join('');
        el.querySelectorAll('button').forEach(b => b.onclick = () => on(b.dataset.v));
      }
      function drawForm() {
        const f = $('#frm', root);
        const solo = cfg.mode === 'tek';
        f.innerHTML = `
          <label>mod</label>
          <div class="seg" id="sm"></div>
          ${solo ? `
            <label>süre</label><div class="seg" id="st"></div>
            <div class="bm-lb" id="lb"><p class="bm-lb-h">Liderlik tablosu</p><p class="bm-lb-e">yükleniyor…</p></div>
            <p class="cr-note" id="lbn"></p>
          ` : `
            <label>oyuncu / takım sayısı</label><div class="seg" id="sc"></div>
            <div class="bm-names" id="nm"></div>
            <label>can</label><div class="seg" id="sl"></div>
            <label>süre</label><div class="seg" id="st"></div>
          `}
          <button class="big" id="go" disabled>isimler yükleniyor…</button>`;
        const save = () => Store.set('bombcfg', cfg);
        seg('sm', [['sinif', 'sınıf / tahta'], ['tek', 'tek kişilik rekor']], cfg.mode, v => { cfg.mode = v; save(); drawForm(); });
        seg('st', [[10, '10 sn'], [15, '15 sn'], [20, '20 sn']], cfg.time, v => { cfg.time = +v; save(); drawForm(); });
        if (!solo) {
          seg('sc', [2, 3, 4, 5, 6].map(n => [n, n]), cfg.count, v => { cfg.count = +v; save(); drawForm(); });
          seg('sl', [[1, '1'], [3, '3'], [5, '5']], cfg.lives, v => { cfg.lives = +v; save(); drawForm(); });
          const nm = $('#nm', root);
          nm.innerHTML = Array.from({ length: cfg.count }, (_, i) => `<input data-i="${i}" maxlength="16" placeholder="Oyuncu ${i + 1}" autocomplete="off" spellcheck="false" value="${esc(cfg.names[i] || '')}">`).join('');
          nm.querySelectorAll('input').forEach(inp => inp.oninput = () => { cfg.names[+inp.dataset.i] = inp.value; save(); });
        } else drawBoard();
        const go = $('#go', root);
        loadData().then(() => {
          if (!alive || !go.isConnected) return;
          go.disabled = false; go.textContent = 'başlat';
        }).catch(() => { if (go.isConnected) go.textContent = 'isim listesi yüklenemedi'; });
        go.onclick = () => { audio(); start(); };
      }
      async function drawBoard() {
        const lb = $('#lb', root), note = $('#lbn', root);
        const fe = await waitFE();
        if (!lb.isConnected) return;
        const me = fe && fe.user();
        const st = Object.assign({ best: 0 }, Store.get('bomb', {}));
        note.textContent = me ? 'Rekorun liderlik tablosuna kaydedilir. Senin en iyin: ' + st.best : 'Giriş yaparsan rekorun liderlik tablosuna yazılır. Bu cihazdaki en iyin: ' + st.best;
        if (!fe) { lb.querySelector('.bm-lb-e').textContent = 'liderlik tablosu yüklenemedi'; return; }
        try {
          const all = (await fe.scores({ game: 'bomba' })).filter(r => r.mode === 'solo');
          const best = new Map();
          all.forEach(r => { const b = best.get(r.uid); if (!b || r.score > b.score) best.set(r.uid, r); });
          const rows = [...best.values()].sort((a, b) => b.score - a.score).slice(0, 10);
          if (!lb.isConnected) return;
          lb.innerHTML = '<p class="bm-lb-h">Liderlik tablosu <button type="button" class="bm-lb-all">tümü →</button></p>' + (rows.length
            ? '<ol>' + rows.map((r, i) => `<li class="${me && r.uid === me.uid ? 'me' : ''}"><i>${i + 1}</i><span>@${esc(r.username)}</span><b>${r.score}</b></li>`).join('') + '</ol>'
            : '<p class="bm-lb-e">Henüz kimse yok. İlk rekoru sen kır.</p>');
          const allBtn = lb.querySelector('.bm-lb-all'); if (allBtn) allBtn.onclick = () => window.Social && Social.leaderboard();
        } catch (e) { if (lb.isConnected) lb.querySelector('.bm-lb-e').textContent = 'liderlik tablosu açılamadı'; }
      }

      /* ----- oyun ----- */
      function start() {
        const solo = cfg.mode === 'tek';
        const players = solo
          ? [{ name: (window.FE && FE.user() && FE.user().username) || 'Sen', lives: 1, bot: false }, { name: 'Bot', lives: Infinity, bot: true }]
          : Array.from({ length: cfg.count }, (_, i) => ({ name: (cfg.names[i] || '').trim() || 'Oyuncu ' + (i + 1), lives: cfg.lives, bot: false }));
        G = { solo, players, turn: 0, used: new Set(), chain: [], score: 0, cur: null, letter: null, T: cfg.time * 1000 };
        root.innerHTML = `
          <section class="bm">
            <div class="top"><button class="back">← bölümler</button><span class="crumb">06 / futbolcu bombası${solo ? ' · rekor' : ''}</span>
              <div class="bm-hud"><span>Zincir <b id="ch">0</b></span><button class="bm-snd" id="snd" type="button"></button></div></div>
            <div class="bm-players" id="pl"></div>
            <div class="bm-main">
              <div class="bm-last">
                <p class="bm-k" id="lk">ilk isim</p>
                <p class="bm-name" id="ln"></p>
                <p class="bm-next">sıradaki harf <b id="lt"></b></p>
              </div>
              <div class="bm-stage" id="stage">
                <div class="bm-bombwrap" id="bw">${BOMB_SVG}</div>
                <div class="bm-freeze" id="fz" hidden><span>süre durdu · yazıyorsun</span><i><b id="fzb"></b></i></div>
                <div class="bm-boom" id="boom" hidden></div>
              </div>
              <div class="bm-turn" id="tn"></div>
              <form class="bm-form" id="bf" autocomplete="off">
                <input id="bi" placeholder="futbolcu adı…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send">
                <button type="submit" class="big" id="bs">Gönder</button>
              </form>
              <p class="bm-msg" id="bmm" aria-live="polite"></p>
              <div class="bm-chain" id="bc"></div>
            </div>
          </section>`;
        $('.back', root).onclick = toList;
        const snd = $('#snd', root);
        const paintSnd = () => { snd.textContent = muted ? 'ses kapalı' : 'ses açık'; snd.classList.toggle('off', muted); };
        snd.onclick = () => { muted = !muted; try { localStorage.setItem('fe.bombMute', muted ? '1' : '0'); } catch (e) {} paintSnd(); };
        paintSnd();
        const inp = $('#bi', root);
        $('#bf', root).onsubmit = e => { e.preventDefault(); submit(); };
        inp.addEventListener('input', onType);
        // ilk isim
        const first = seedName(G.used);
        accept(first, norm(first), null, true);
        G.turn = 0;
        drawPlayers();
        startTurn();
      }

      function drawPlayers() {
        $('#pl', root).innerHTML = G.players.map((p, i) => {
          const hearts = p.lives === Infinity ? '' : '<em>' + '♥'.repeat(Math.max(0, p.lives)) + '<s>' + '♥'.repeat(Math.max(0, (G.solo ? 1 : cfg.lives) - Math.max(0, p.lives))) + '</s></em>';
          return `<div class="bm-p ${i === G.turn ? 'on' : ''} ${p.lives <= 0 ? 'out' : ''}"><span>${esc(p.name)}</span>${hearts}</div>`;
        }).join('');
        $('#ch', root).textContent = G.solo ? G.score : G.chain.filter(c => !c.seed).length; // açılış isimleri sayılmaz
      }

      // Kabul edilen ismi zincire ekle; sıradaki harfi belirle
      function accept(display, key, who, isSeed) {
        G.used.add(key);
        // ad soyad tam yazıldıysa listedeki doğru yazımı göster (aksanlarıyla); sadece soyadı yazıldıysa onu baş harfleri büyük göster
        const i = IDX.map.get(key);
        if (i >= 0 && norm(IDX.all[i]) === key) display = IDX.all[i];
        else display = display.replace(/(^|[s-])(S)/g, (m, s, c) => s + c.toLocaleUpperCase('tr'));
        G.cur = display;
        G.letter = nextLetter(key);
        G.chain.push({ name: display, who, seed: !!isSeed });
        const ln = $('#ln', root), lk = $('#lk', root);
        // son harfi vurgula
        const L = G.letter; let pos = -1;
        for (let k = display.length - 1; k >= 0; k--) { if (norm(display[k]) === L) { pos = k; break; } }
        ln.innerHTML = pos >= 0 ? esc(display.slice(0, pos)) + '<mark>' + esc(display[pos]) + '</mark>' + esc(display.slice(pos + 1)) : esc(display);
        ln.classList.remove('pop'); void ln.offsetWidth; ln.classList.add('pop');
        lk.textContent = isSeed ? (G.chain.length > 1 ? 'yeni isim' : 'ilk isim') : (who ? who + ' dedi' : 'son isim');
        $('#lt', root).textContent = L;
        $('#bi', root).placeholder = L + ' ile başlayan bir futbolcu…';
        $('#bc', root).innerHTML = G.chain.slice(-9).map(c => `<span class="${c.seed ? 'seed' : ''}">${esc(c.name)}</span>`).join('');
      }

      /* ----- tur, süre ve donma ----- */
      let left = 0, last = 0, frozen = false, typeUsed = 0, lastKey = 0, nextBeat = 0, busy = false;
      function current() { return G.players[G.turn]; }
      function startTurn() {
        const p = current();
        left = G.T; frozen = false; typeUsed = 0; busy = false;
        const inp = $('#bi', root);
        inp.value = ''; inp.className = '';
        $('#bmm', root).textContent = ''; $('#bmm', root).className = 'bm-msg';
        $('#fz', root).hidden = true;
        $('#bw', root).className = 'bm-bombwrap';
        drawPlayers();
        if (p.bot) {
          inp.disabled = true; $('#bs', root).disabled = true;
          $('#tn', root).innerHTML = '<b>Bot</b> düşünüyor…';
          later(botMove, 900 + Math.random() * 1300);
          paintBomb();
          return;
        }
        inp.disabled = false; $('#bs', root).disabled = false;
        $('#tn', root).innerHTML = 'bomba <b>' + esc(p.name) + '</b> elinde';
        inp.focus({ preventScroll: true });
        last = performance.now(); nextBeat = last;
        // Sayaç zaman damgasıyla ilerler (setInterval): sekme arka plana geçse de süre doğru akar.
        clearInterval(raf); raf = setInterval(() => loop(performance.now()), 50);
      }
      function onType() {
        if (!G || busy || current().bot) return;
        const v = $('#bi', root).value;
        lastKey = performance.now();
        $('#bi', root).classList.remove('bad');
        if (!v.trim()) { frozen = false; }             // silindiyse süre yeniden akar
        else if (typeUsed < TYPE_MAX) frozen = true;     // yazmaya başlayınca süre durur
      }
      function loop(now) {
        if (!alive || busy) { clearInterval(raf); return; }
        const dt = Math.min(1000, now - last); last = now;
        if (frozen) {
          typeUsed += dt;
          // 4 sn yazma hakkı bitti ya da 4 sn boyunca yeni harf girilmedi: süre yeniden akar
          if (typeUsed >= TYPE_MAX || now - lastKey >= TYPE_MAX) { frozen = false; typeUsed = TYPE_MAX; msg('Yazma süresi doldu, bomba yeniden yanıyor!', 'warn'); }
        } else {
          left -= dt;
          if (now >= nextBeat) { const f = Math.max(0, left / G.T); beat(1 - f); nextBeat = now + lerp(240, 1000, f); }
        }
        paintBomb();
        if (left <= 0) { clearInterval(raf); explode(); }
      }
      function paintBomb() {
        const f = Math.max(0, Math.min(1, left / G.T)), heat = 1 - f;
        const fuse = $('#bmFuse', root); if (!fuse) return;
        fuse.style.strokeDasharray = (f * 100) + ' 100';
        const pt = fuse.getPointAtLength(fuse.getTotalLength() * f);
        $('#bmSparkG', root).setAttribute('transform', `translate(${pt.x} ${pt.y})`);
        $('#bmS0', root).setAttribute('stop-color', mix('5b6b8c', 'fca5a5', heat));
        $('#bmS1', root).setAttribute('stop-color', mix('1e2638', 'dc2626', Math.pow(heat, 1.4)));
        $('#bmS2', root).setAttribute('stop-color', mix('070a12', '450a0a', heat));
        $('#bmNum', root).textContent = Math.ceil(left / 1000);
        const bw = $('#bw', root);
        bw.style.setProperty('--heat', heat.toFixed(3));
        bw.style.setProperty('--amp', (heat > 0.55 ? (heat - 0.55) * 14 : 0).toFixed(2) + 'px');
        bw.classList.toggle('hot', heat > 0.55 && !frozen);
        bw.classList.toggle('frozen', frozen);
        const fz = $('#fz', root);
        fz.hidden = !frozen;
        if (frozen) $('#fzb', root).style.width = Math.max(0, 100 - typeUsed / TYPE_MAX * 100) + '%';
      }
      function msg(t, kind) { const m = $('#bmm', root); m.textContent = t; m.className = 'bm-msg ' + (kind || ''); }
      function reject(t) {
        const inp = $('#bi', root);
        inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad');
        msg(t, 'no'); buzz();
        inp.value = ''; frozen = false; typeUsed = 0; // yanlış gönderim: süre akmaya devam eder, yeni deneme için 4 sn hakkı yenilenir
        inp.focus({ preventScroll: true });
      }
      function submit() {
        if (!G || busy || current().bot) return;
        const raw = $('#bi', root).value.trim();
        if (!raw) return;
        const key = norm(raw);
        if (key.length < 2) return reject('Biraz daha yaz.');
        if (key[0] !== G.letter) return reject(G.letter + ' ile başlamalı!');
        if (!IDX.map.has(key)) return reject(IDX.givenName(key) ? 'Sadece ön isim olmaz, soyadını da yaz!' : 'Listede yok!');
        if (G.used.has(key)) return reject('Bu isim zaten söylendi!');
        // doğru
        busy = true; clearInterval(raf);
        chime();
        const p = current();
        if (G.solo) G.score++;
        accept(raw.replace(/\s+/g, ' '), key, p.name);
        msg('Doğru! Bomba ' + (G.solo ? 'Bot\'a' : 'sıradaki oyuncuya') + ' geçti.', 'ok');
        later(() => { G.turn = nextAlive(G.turn); startTurn(); }, 650);
      }
      function nextAlive(from) {
        for (let k = 1; k <= G.players.length; k++) { const j = (from + k) % G.players.length; if (G.players[j].lives > 0) return j; }
        return from;
      }
      function botMove() {
        const n = famousFor(G.letter, G.used);
        if (!n) { // bot bulamazsa pes eder; bomba yeni isimle oyuncuya döner
          msg('Bot ' + G.letter + ' ile isim bulamadı, pas! +1 bonus', 'ok'); G.score++;
          const s = seedName(G.used); accept(s, norm(s), null, true);
        } else {
          accept(n, norm(n), 'Bot');
          msg('Bot: ' + n, 'ok');
        }
        later(() => { G.turn = 0; startTurn(); }, 700);
      }
      function explode() {
        busy = true; clearInterval(raf); left = 0; paintBomb();
        boom();
        const p = current();
        p.lives--;
        const bw = $('#bw', root), b = $('#boom', root);
        bw.className = 'bm-bombwrap gone';
        b.hidden = false;
        b.innerHTML = '<span class="bm-flash"></span><strong>BOOM!</strong>' + Array.from({ length: 14 }, (_, k) => `<i style="--a:${k * 360 / 14 + Math.random() * 18}deg;--d:${110 + Math.random() * 120}px"></i>`).join('');
        $('#stage', root).classList.add('shake');
        $('#bi', root).disabled = true; $('#bs', root).disabled = true;
        const out = p.lives <= 0;
        msg(G.solo ? 'Bomba patladı! Zincirin: ' + G.score : (p.name + (out ? ' elendi!' : ' bir can kaybetti!')), 'no');
        drawPlayers();
        later(() => {
          b.hidden = true; $('#stage', root).classList.remove('shake');
          const rest = G.players.filter(x => x.lives > 0 && !x.bot);
          if (G.solo || rest.length <= 1) return finish(rest[0]);
          // bomba yeni bir isimle (yeni harfle) sıradaki oyuncuya geçer
          const s = seedName(G.used); accept(s, norm(s), null, true);
          G.turn = nextAlive(G.turn);
          startTurn();
        }, 2000);
      }

      async function finish(winner) {
        clearInterval(raf);
        const chainLen = G.chain.filter(c => !c.seed).length;
        let extra = '', record = false;
        if (G.solo) {
          const st = Object.assign({ best: 0, games: 0, history: [] }, Store.get('bomb', {}));
          record = G.score > st.best;
          st.games++; if (record) { st.best = G.score; st.bestAt = Date.now(); }
          st.history = [{ s: G.score, t: cfg.time, at: Date.now() }].concat(st.history).slice(0, 20);
          Store.set('bomb', st); // giriş yapılmışsa hesaba da yazılır
          let lbText = 'Giriş yaparsan rekorun liderlik tablosuna yazılır.';
          const fe = await waitFE();
          if (fe && fe.user()) {
            const ok = await fe.logScore('bomba', G.score, { mode: 'solo', pb: record });
            lbText = ok ? (record ? 'Yeni rekorun liderlik tablosuna yazıldı!' : 'Skorun liderlik tablosuna yazıldı.') : 'Liderlik tablosuna yazılamadı (bağlantı ya da Firestore kuralları).';
          }
          extra = `<p class="geo-sub">rekorun <b>${st.best}</b> · ${lbText}</p>`;
        }
        if (!alive) return;
        root.innerHTML = `
          <section class="cr cr-end">
            <div class="geo-card wide">
              <p class="geo-k">Futbolcu Bombası${G.solo ? ' · rekor modu' : ''}${record ? ' · <span class="cr-rec">yeni rekor</span>' : ''}</p>
              <p class="geo-big">${G.solo ? G.score + '<small> isimlik zincir</small>' : esc(winner ? winner.name : 'Berabere') + '<small> kazandı</small>'}</p>
              <p class="geo-sub">zincirde <b>${chainLen}</b> isim söylendi</p>
              ${extra}
              <div class="bm-chain end">${G.chain.map(c => `<span class="${c.seed ? 'seed' : ''}">${esc(c.name)}</span>`).join('')}</div>
              <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="home">← bölümler</button></div>
            </div>
          </section>`;
        $('#again', root).onclick = start;
        $('#home', root).onclick = toList;
      }

      setup();
      return () => { alive = false; clearInterval(raf); timers.forEach(clearTimeout); };
    }
  };
})();
