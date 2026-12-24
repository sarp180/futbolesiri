// Futbol dışı kapışma oyunlarının çevrimiçi hali: Dört Taş, Hafıza Kartları, Refleks, Renk Avı, Halat Çekme, Gerçek Logo.
// Aynı ekrandaki halleri kapis.js ve logo.js'te; soru üretimi oradan gelir, burada sıra, süre, puan (sunucu) ve herkesin kendi ekranı var.
// Ayar anahtarları oradakilerle aynıdır: başlangıç ekranında seçilen ayar odaya olduğu gibi geçer.
// Bağlantı hızı oyunu etkilemesin diye:
//   Refleks'te süreyi herkesin kendi cihazı ölçer (yeşili gördüğü an ile bastığı an), sunucu en küçüğü seçer
//   dokunulan taş, kare, şık cevap beklenmeden ekranda işaretlenir; sunucu kabul etmezse geri alınır
(function (G) {
  const MP = G.MP, { sum, c4, tahta, TRAP } = G.Kapis._t, between = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  // ayar(başlık, [[değer, yazı]], varsayılan)
  const ayar = MP.ayar = (label, vals, def) => ({ label, opts: vals.map(v => v[0]), def, fmt: v => (vals.find(x => x[0] === v) || vals[0])[1] });
  const LEVEL = ayar('Zorluk', [[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']], 2);
  const over = st => { st.over = true; st.deadline = 0; };
  const stats = ctx => Object.fromEntries(ctx.players.map(p => [p.id, MP.stat0()]));
  const top = (st, ctx) => Math.max(...ctx.players.map(p => ctx.room.find(p.id).score));
  const rank = alt => (st, ctx) => { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = alt(x); }); return r; };
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  /* ---------------- Dört Taş ---------------- */
  {
    const fresh = (st, ctx) => { st.n++; st.b = Array(42).fill(-1); st.turn = st.start; st.start = 1 - st.start; st.stage = 'play'; st.line = null; st.last = -1; st.deadline = ctx.now + ctx.cfg.time * 1000; };
    const put = (st, ctx, i) => {
      st.b[i] = st.turn; st.last = i; st.line = c4.line(st.b);
      if (st.line) { const w = st.P[st.turn]; MP.addScore(ctx, w, 1); st.stats[w].ok++; }
      if (st.line || st.b.every(x => x >= 0)) { st.stage = 'rev'; st.deadline = ctx.now + 2600; } else { st.turn = 1 - st.turn; st.deadline = ctx.now + ctx.cfg.time * 1000; }
    };
    MP.def({
      id: 'dort', title: 'Dört Taş', min: 2, max: 2, teams: 'off',
      settings: { win: ayar('Kaç kazanan alır', [[1, 'Tek oyun'], [2, '2 galibiyet'], [3, '3 galibiyet']], 2), time: ayar('Hamle süresi', [[15, '15 sn'], [30, '30 sn'], [60, '60 sn']], 30) },
      rules: c => ['Sırası gelen bir sütuna dokunur, taşı en alta düşer.', 'Dört taşını <b>yatay, dikey ya da çapraz</b> yan yana getiren oyunu alır.', `Her hamle için <b>${c.time} saniye</b> var. Süre dolarsa taş rastgele bir sütuna düşer.`],
      init(ctx) { const st = { P: ctx.players.map(p => p.id), n: 0, start: ctx.rnd() < .5 ? 0 : 1, stats: stats(ctx) }; fresh(st, ctx); return st; },
      act(st, ctx, pid, a) {
        if (a.t !== 'at' || !int(a.c, 0, 6)) return { err: 'geçersiz' };
        if (st.stage !== 'play') return { err: 'Oyun bitti, yenisi açılıyor' };
        if (st.P[st.turn] !== pid) return { err: 'Sıra rakibinde' };
        const i = c4.drop(st.b, a.c); if (i < 0) return { err: 'Bu sütun dolu' };
        put(st, ctx, i); return { ok: true };
      },
      tick(st, ctx) {
        if (st.stage === 'rev') return top(st, ctx) >= ctx.cfg.win || (ctx.cfg.win === 1 && !st.line) || st.n >= 9 ? over(st) : fresh(st, ctx);
        const bos = [0, 1, 2, 3, 4, 5, 6].filter(c => st.b[c] < 0); put(st, ctx, c4.drop(st.b, bos[between(ctx.rnd, 0, bos.length - 1)]));
      },
      view: st => ({ stage: st.stage, deadline: st.deadline, P: st.P, b: st.b, turn: st.turn, line: st.line, last: st.last, n: st.n }),
      done: st => !!st.over, result: rank(x => `${x.ok} oyun kazandı`),
    });
  }

  /* ---------------- Hafıza Kartları: kapalı kartın yüzü kimseye gitmez ---------------- */
  {
    const pick = (st, ctx) => { st.stage = 'pick'; st.open = []; st.deadline = ctx.now + ctx.cfg.time * 1000; };
    const next = (st, ctx) => { st.turn = (st.turn + 1) % st.P.length; pick(st, ctx); };
    MP.def({
      id: 'hafiza', title: 'Hafıza Kartları', min: 2, max: 4, teams: 'off',
      settings: { n: ayar('Kaç kart', [[12, '12 kart'], [20, '20 kart'], [30, '30 kart']], 20), time: ayar('Hamle süresi', [[10, '10 sn'], [15, '15 sn'], [30, '30 sn']], 15) },
      rules: c => ['Kartlar kapalı durur. Sırası gelen <b>iki kart</b> açar.', 'Eşini bulan <b>1 puan</b> alır ve bir daha oynar. Bulamazsa sıra geçer.', `Her hamle için ${c.time} saniye var. En çok çifti bulan kazanır.`],
      init(ctx) {
        const l = [...G.Logo.SIRA].map((h, i) => [h, i]).filter(([h]) => h !== h.toLowerCase()).map(x => x[1]), set = MP.shuffle(l, ctx.rnd).slice(0, ctx.cfg.n / 2);
        const st = { P: ctx.players.map(p => p.id), deck: MP.shuffle([...set, ...set], ctx.rnd), found: {}, turn: between(ctx.rnd, 0, ctx.players.length - 1), idle: 0, stats: stats(ctx) }; pick(st, ctx); return st;
      },
      act(st, ctx, pid, a) {
        if (a.t !== 'ac' || !int(a.i, 0, st.deck.length - 1)) return { err: 'geçersiz' };
        if (st.P[st.turn] !== pid) return { err: 'Sıra rakibinde' };
        if (st.stage !== 'pick' || st.open.includes(a.i) || a.i in st.found) return { err: 'Bu kart açılamaz' };
        st.idle = 0; st.open.push(a.i); if (st.open.length < 2) return { ok: true };
        const [x, y] = st.open;
        if (st.deck[x] === st.deck[y]) {
          st.found[x] = st.found[y] = st.turn; MP.addScore(ctx, pid, 1); st.stats[pid].ok++;
          if (Object.keys(st.found).length === st.deck.length) { st.stage = 'son'; st.deadline = ctx.now + 1600; } else pick(st, ctx);
        } else { st.stats[pid].no++; st.stage = 'show'; st.deadline = ctx.now + 1200; }
        return { ok: true };
      },
      tick(st, ctx) {
        if (st.stage === 'son') return over(st);
        if (st.stage === 'pick' && ++st.idle >= st.P.length * 3) return over(st); // herkes üç tur üst üste oynamadıysa beklenmez
        next(st, ctx);
      },
      view(st) { const up = {}; [...st.open, ...Object.keys(st.found)].forEach(i => { up[i] = st.deck[i]; }); return { stage: st.stage, deadline: st.deadline, P: st.P, n: st.deck.length, turn: st.turn, up, open: st.open, found: st.found, left: (st.deck.length - Object.keys(st.found).length) / 2 }; },
      done: st => !!st.over, result: rank(x => `${x.ok + x.no} denemede ${x.ok} çift`),
    });
  }

  /* ---------------- Refleks: ışığın planı önden gider, herkes kendi ekranında ölçer ---------------- */
  {
    const fresh = (st, ctx) => {
      st.round++; st.stage = 'wait'; st.res = {}; st.win = null; st.trap = [];
      let at = ctx.now + 900 + between(ctx.rnd, 1200, 3800);
      if (ctx.cfg.trap) for (let n = [0, 1, 1, 2][between(ctx.rnd, 0, 3)]; n--;) { st.trap.push([at, between(ctx.rnd, 0, TRAP.length - 1)]); at += 620 + between(ctx.rnd, 500, 1700); }
      st.go = at; st.deadline = at + 2600;
    };
    const settle = (st, ctx, win) => {
      const ok = Object.entries(st.res).filter(e => e[1] > 0).sort((a, b) => a[1] - b[1]);
      st.win = win || (ok[0] ? ok[0][0] : null); st.idle = Object.keys(st.res).length ? 0 : (st.idle || 0) + 1;
      if (st.win) { MP.addScore(ctx, st.win, 1); st.stats[st.win].ok++; }
      st.stage = 'rev'; st.deadline = ctx.now + 1900;
    };
    MP.def({
      id: 'refleks', title: 'Refleks', min: 2, max: 8, teams: 'off',
      settings: { win: ayar('Kaç puanda biter', [[3, '3 puan'], [5, '5 puan'], [10, '10 puan']], 5), trap: ayar('Tuzak renkler', [[true, 'Var'], [false, 'Yok']], true) },
      rules: c => ['Işık kırmızı yanar. Ne zaman yeşile döneceği belli değildir.', 'Yeşil yanınca <b>en hızlı basan</b> puanı alır. Süreni kendi cihazın ölçer, internet hızı fark etmez.', (c.trap ? 'Arada <b>tuzak renkler</b> yanar, onlara basma. ' : '') + 'Erken basan o turu kaybeder.', `${c.win} puana ilk ulaşan kazanır.`],
      init(ctx) { const st = { round: 0, stats: stats(ctx) }; fresh(st, ctx); return st; },
      act(st, ctx, pid, a) {
        if (a.t !== 'bas' || !st.stats[pid] || !(a.ms === -1 || int(a.ms, 1, 3000))) return { err: 'geçersiz' };
        if (st.stage !== 'wait' || st.res[pid]) return { ok: true };
        st.res[pid] = a.ms > 0 && (a.ms < 70 || ctx.now < st.go - 400) ? -1 : a.ms; // insan 70 ms'den hızlı basamaz: erken sayılır
        const x = st.stats[pid]; if (st.res[pid] < 0) x.no++; else { x.sum = (x.sum || 0) + st.res[pid]; x.n = (x.n || 0) + 1; }
        const kalan = ctx.players.filter(p => !st.res[p.id]), temiz = ctx.players.filter(p => !(st.res[p.id] < 0));
        if (temiz.length === 1 && kalan.length === 1) settle(st, ctx, temiz[0].id); // öbürleri erken bastı
        else if (!kalan.length) settle(st, ctx);
        else if (st.res[pid] > 0) st.deadline = Math.min(st.deadline, ctx.now + 700); // yavaş bağlantının cevabı da gelsin
        return { ok: true };
      },
      tick(st, ctx) { if (st.stage === 'wait') return settle(st, ctx); if (top(st, ctx) >= ctx.cfg.win || st.idle >= 4) over(st); else fresh(st, ctx); },
      view(st, pid) { const rev = st.stage === 'rev'; return { stage: st.stage, deadline: st.deadline, round: st.round, go: st.go, trap: st.trap, win: st.win, done: Object.keys(st.res), res: rev ? st.res : pid in st.res ? { [pid]: st.res[pid] } : {} }; },
      done: st => !!st.over, result: rank(x => (x.n ? `ortalama ${Math.round(x.sum / x.n)} ms` : 'hiç basmadı') + (x.no ? `, ${x.no} erken` : '')),
    });
  }

  /* ---------------- Renk Avı: herkeste aynı tahta, ilk bulan alır ---------------- */
  {
    const fresh = (st, ctx) => { st.round++; st.stage = 'play'; st.t = tahta(st.round, ctx.cfg.level); st.lock = {}; st.win = null; st.deadline = ctx.now + 25000; };
    MP.def({
      id: 'renk', title: 'Renk Avı', min: 2, max: 8, teams: 'off',
      settings: { win: ayar('Kaç puanda biter', [[5, '5 puan'], [10, '10 puan'], [15, '15 puan']], 10), level: LEVEL },
      rules: () => ['Karelerin hepsi aynı renk, <b>biri biraz farklı</b>. Herkeste aynı tahta var.', 'Farklı kareye <b>önce dokunan</b> puanı alır, yanlışa dokunan 1,5 saniye bekler.', 'Turlar ilerledikçe kareler çoğalır, fark azalır.'],
      init(ctx) { const st = { round: 0, idle: 0, stats: stats(ctx) }; fresh(st, ctx); return st; },
      act(st, ctx, pid, a) {
        if (a.t !== 'bul' || !st.stats[pid] || !int(a.k, 0, 48)) return { err: 'geçersiz' };
        if (st.stage !== 'play' || a.r !== st.round || ctx.now < (st.lock[pid] || 0) - 150) return { ok: true };
        if (a.k !== st.t.odd) { st.lock[pid] = ctx.now + 1500; st.stats[pid].no++; return { ok: true }; }
        st.win = pid; st.idle = 0; st.stats[pid].ok++; MP.addScore(ctx, pid, 1); st.stage = 'rev'; st.deadline = ctx.now + 1000; return { ok: true };
      },
      tick(st, ctx) { if (st.stage === 'play') { st.idle++; st.stage = 'rev'; st.deadline = ctx.now + 1400; } else if (top(st, ctx) >= ctx.cfg.win || st.idle >= 3) over(st); else fresh(st, ctx); },
      view: st => ({ stage: st.stage, deadline: st.stage === 'play' ? st.deadline : 0, round: st.round, t: st.t, win: st.win, lock: st.lock }),
      done: st => !!st.over, result: rank(x => `${x.ok} doğru, ${x.no} yanlış`),
    });
  }

  /* ---------------- Halat Çekme: herkesin kendi işlemi, tek halat ---------------- */
  {
    const WIN = 7;
    MP.def({
      id: 'halat', title: 'Halat Çekme', min: 2, max: 2, teams: 'off',
      settings: { op: ayar('İşlemler', [['karisik', 'Karışık'], ['topla', 'Toplama, çıkarma'], ['carp', 'Çarpma, bölme']], 'karisik'), level: Object.assign({}, LEVEL, { def: 1 }), time: ayar('Süre', [[60, '60 sn'], [90, '90 sn'], [120, '120 sn']], 90) },
      rules: c => ['Herkesin <b>kendi işlemi</b> var, ikiniz aynı anda çözersiniz.', 'Doğru cevap halatı <b>bir adım</b> sana çeker. Yanlış cevap rakibine çektirir.', `Halatı çizgiyi geçirecek kadar çeken kazanır. ${c.time} saniye dolarsa halat kimin tarafındaysa o kazanır.`],
      init(ctx) { const st = { P: ctx.players.map(p => p.id), pos: 0, q: {}, no: {}, last: {}, wait: {}, stage: 'play', stats: stats(ctx) }; st.P.forEach(p => { st.q[p] = sum(ctx.cfg); st.no[p] = 0; }); st.deadline = ctx.now + ctx.cfg.time * 1000; return st; },
      act(st, ctx, pid, a) {
        const q = st.q[pid]; if (a.t !== 'cvp' || !q || !int(a.k, 0, 3)) return { err: 'geçersiz' };
        if (st.stage !== 'play' || a.no !== st.no[pid] || ctx.now < (st.wait[pid] || 0) - 250) return { ok: true };
        const ok = q.c[a.k] === q.a, i = st.P.indexOf(pid);
        st.last[pid] = { no: st.no[pid], k: a.k, dogru: q.c.indexOf(q.a), ok }; st.stats[pid][ok ? 'ok' : 'no']++; if (ok) MP.addScore(ctx, pid, 1);
        st.pos += (i ? 1 : -1) * (ok ? 1 : -1); st.no[pid]++; st.q[pid] = sum(ctx.cfg, q.q); st.wait[pid] = ctx.now + (ok ? 0 : 1100);
        if (Math.abs(st.pos) >= WIN) { st.stage = 'rev'; st.deadline = ctx.now + 1300; }
        return { ok: true };
      },
      tick(st, ctx) { if (st.stage === 'rev') return over(st); st.stage = 'rev'; st.deadline = ctx.now + 1300; },
      view: (st, pid) => ({ stage: st.stage, deadline: st.stage === 'play' ? st.deadline : 0, P: st.P, pos: st.pos, no: st.no[pid] || 0, q: st.q[pid] ? { q: st.q[pid].q, c: st.q[pid].c } : null, last: st.last[pid] || null }),
      done: st => !!st.over,
      result(st, ctx) { const r = rank(x => `doğru, ${x.no} yanlış`)(st, ctx); r.winner = st.pos < 0 ? st.P[0] : st.pos > 0 ? st.P[1] : 'tie'; return r; }, // kazananı doğru sayısı değil halat belirler
    });
  }

  /* ---------------- Gerçek Logo: soru turu motoru (mp/quiz.js) ---------------- */
  const KONU = G.Logo.KONU, HARF = { araba: 'a', giyim: 'g', yemek: 'y', teknoloji: 't', uygulama: 'u', oyun: 'o' };
  MP.quiz({
    id: 'logo', title: 'Gerçek Logo', mode: 'all', revMs: 2800, max: 8,
    settings: { konu: ayar('Hangi logolar?', KONU, 'hepsi'), rounds: ayar('Kaç logo', [[5, '5 logo'], [10, '10 logo'], [20, '20 logo']], 10), time: ayar('Süre', [[10, '10 sn'], [15, '15 sn'], [25, '25 sn']], 15) },
    rules: () => ['Markanın adı yazar, altında <b>dört logo</b> çıkar.', 'Biri gerçek. Diğerlerinin <b>rengi ya da şekli</b> biraz değiştirilmiştir.', 'Herkes aynı anda seçer. <b>Doğru ve hızlı</b> olan çok puan alır.'],
    pick(ctx, st) {
      const l = [...G.Logo.SIRA].map((h, i) => [h.toLowerCase(), i]).filter(([h]) => ctx.cfg.konu === 'hepsi' || h === HARF[ctx.cfg.konu]).map(x => x[1]), yeni = l.filter(i => !st.used.includes(i));
      const i = MP.pickOne(yeni.length ? yeni : l, ctx.rnd), o = MP.shuffle([0, 1, 2, 3], ctx.rnd); st.used.push(i);
      return { pub: { l: i, s: between(ctx.rnd, 0, 9999), o }, sol: { i: o.indexOf(0) } }; // o: şıkların sırası, 0 gerçek olan
    },
    check: (q, v) => (int(v, 0, 3) ? { r: v === q.sol.i ? MP.R.OK : MP.R.NO, keep: v } : {}),
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* =========================================================
     Ekranlar: solda (telefonda üstte ya da altta) kendi alanın, ortada oyun, yanda puan durumu
     ========================================================= */
  const { kareler, ROPE, C4 } = G.Kapis._t, esc = MP.esc, res = v => MP.resultHTML(v);
  const nm = (v, id) => (v.players.find(p => p.id === id) || {}).name || '?';
  // Parmak değer değmez çalışır; klavyeyle de seçilir
  const dokun = (el, sel, fn) => {
    const hit = e => { const b = e.target.closest(sel); return b && el.contains(b) && !b.disabled ? b : null; };
    el.addEventListener('pointerdown', e => { const b = !e.button && hit(e); if (b) { e.preventDefault(); fn(b); } });
    el.addEventListener('click', e => { const b = !e.detail && hit(e); if (b) fn(b); });
  };
  MP.dokun = dokun;
  const mark = (v, on) => p => (on(p) ? '<i class="sb-ok">sırada</i>' : '');

  MP.ui.dort = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od od-tahta od-dort', center: `<div class="od-b">${C4}</div>` }), box = F.$('.c4'), cell = i => box.children[i % 7].children[Math.floor(i / 7)]; let v = null, seen = Array(42).fill(-1), n = 0, wait = false;
      const mine = () => v && v.g.stage === 'play' && v.g.P[v.g.turn] === v.me && !wait;
      const show = (i, p) => { const e = cell(i); seen[i] = p; e.style.setProperty('--r', Math.floor(i / 7) + 1); e.className = 'p' + p + ' fall'; };
      dokun(box, '[data-c]', b => { if (!mine()) return; const i = c4.drop(seen, +b.dataset.c); if (i < 0 || F.send(F.P[0], { t: 'at', c: +b.dataset.c }) === false) return; wait = true; show(i, v.g.turn); paint(); });
      function paint() { const g = v.g, me = g.P.indexOf(v.me), play = g.stage === 'play', my = mine(), x = F.P[0]; x.r.classList.toggle('on', my); box.dataset.t = my ? me : ''; F.st(x, !play ? (g.line ? (g.turn === me ? 'Dört taş!' : 'Bu oyun gitti') : 'Berabere') : my ? 'Sıra sende' : 'Rakibin düşünüyor', !play && g.line ? (g.turn === me ? 'ok' : 'no') : ''); }
      return {
        update(nv) {
          v = nv; wait = false; const g = v.g; if (n !== g.n) { n = g.n; seen.fill(-1); box.querySelectorAll('i').forEach(x => { x.className = ''; }); }
          g.b.forEach((p, i) => { if (p === seen[i]) return; if (p < 0) { seen[i] = -1; cell(i).className = ''; } else show(i, p); });
          if (g.line) g.line.forEach(i => cell(i).classList.add('w'));
          F.sync(v, true, v.cfg.win > 1 ? `${g.n}. oyun` : '', v.cfg.win > 1 ? `${v.cfg.win} galibiyet alan kazanır` : '', mark(v, p => g.stage === 'play' && g.P[g.turn] === p.id)); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.time * 1000); paint();
        },
        destroy() { F.clock.stop(); },
      };
    }, result: res,
  };

  MP.ui.hafiza = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od od-tahta od-haf', center: '<div class="od-b"><div class="hf"></div></div>' }), box = F.$('.hf'); let v = null, ready = !!G.LOGOS, wait = [];
      if (!ready) G.Logo.load().then(() => { ready = true; if (v) paint(); }, () => api.toast('Logolar yüklenemedi, bağlantını kontrol et', 'bad'));
      const mine = () => v && v.g.stage === 'pick' && v.g.P[v.g.turn] === v.me && v.g.open.length + wait.length < 2;
      dokun(box, '.hf-c', c => { const i = +c.dataset.i; if (!mine() || i in v.g.up || wait.includes(i) || F.send(F.P[0], { t: 'ac', i }) === false) return; wait.push(i); c.classList.add('bekle'); });
      function paint() {
        const g = v.g; if (box.children.length !== g.n) { box.style.setProperty('--k', g.n); box.innerHTML = Array.from({ length: g.n }, (_, i) => `<button type="button" class="hf-c" data-i="${i}" aria-label="${i + 1}. kart"><span class="hf-f"></span><span class="hf-b"></span></button>`).join(''); }
        [...box.children].forEach((c, i) => {
          const up = i in g.up, f = c.lastElementChild; if (up && ready && f.dataset.l !== String(g.up[i])) { f.dataset.l = g.up[i]; f.innerHTML = G.Logo.svg(G.LOGOS[g.up[i]]); }
          c.classList.toggle('up', up && ready); if (up) c.classList.remove('bekle'); c.classList.toggle('ok', i in g.found); if (i in g.found) c.dataset.p = g.found[i];
        });
      }
      return {
        update(nv) {
          v = nv; const g = v.g; wait = wait.filter(i => g.stage === 'pick' && g.P[g.turn] === v.me && !(i in g.up)); [...box.children].forEach((c, i) => { if (!wait.includes(i)) c.classList.remove('bekle'); });
          const my = g.P[g.turn] === v.me; F.sync(v, true, `${g.left} çift kaldı`, '', mark(v, p => g.P[g.turn] === p.id && g.stage !== 'son')); F.clock.set(g.stage === 'pick' ? g.deadline : 0, v.cfg.time * 1000);
          F.P[0].r.classList.toggle('on', my && g.stage === 'pick'); F.st(F.P[0], g.stage === 'son' ? 'Kartlar bitti' : my ? (g.stage === 'show' ? 'Eşi değil' : 'Sıra sende') : `Sıra: ${nm(v, g.P[g.turn])}`); paint();
        },
        destroy() { F.clock.stop(); },
      };
    }, result: res,
  };

  MP.ui.refleks = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od od-ref', center: '<div class="od-b"><div class="rf-lamp" data-c="off"><b></b><small></small></div></div>' }), lamp = F.$('.rf-lamp'), x = F.P[0]; let v = null, raf = 0, cur = '', t0 = 0, sent = 0;
      x.b.innerHTML = '<button type="button" class="du-buzz">BAS</button>'; const btn = x.b.firstChild;
      const show = (k, c, b, s) => { if (cur === k) return false; cur = k; lamp.dataset.c = c; lamp.style.setProperty('--l', c[0] === '#' ? c : ''); lamp.querySelector('b').textContent = b; lamp.querySelector('small').textContent = s || ''; return true; };
      function loop() {
        raf = requestAnimationFrame(loop); if (!v || v.g.stage !== 'wait') return;
        const g = v.g, now = api.now(), k = 'r' + g.round;
        if (sent === g.round) return;
        if (now >= g.go) { if (show(k + 'go', 'go', 'BAS!')) t0 = performance.now(); return; }
        const tr = g.trap.find(t => now >= t[0] && now < t[0] + 620);
        if (tr) show(k + 't' + tr[0], TRAP[tr[1]][0], TRAP[tr[1]][1].toLocaleUpperCase('tr'), 'Bu yeşil değil!'); else show(k + 'w', 'red', 'BEKLE', 'Yeşili bekle');
      }
      dokun(x.b, '.du-buzz', () => {
        if (!v || !x.id || v.g.stage !== 'wait' || sent === v.g.round) return;
        const ms = cur.endsWith('go') ? Math.max(1, Math.round(performance.now() - t0)) : -1; if (F.send(x, { t: 'bas', ms }) === false) return; sent = v.g.round; btn.disabled = true;
        if (ms < 0) show('e' + sent, 'bad', 'ERKEN!', 'Yeşili beklemedin'); else show('m' + sent, 'done', ms + ' ms', 'Rakibin bekleniyor'); F.st(x, ms < 0 ? 'Erken bastın' : ms + ' ms', ms < 0 ? 'no' : '');
      });
      raf = requestAnimationFrame(loop);
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev', my = g.res[v.me]; btn.disabled = rev || sent === g.round || v.me in g.res; if (!rev && sent !== g.round) F.st(x, '');
          if (rev) { const ms = g.win && g.res[g.win]; show('s' + g.round, g.win ? 'done' : 'bad', g.win ? (ms > 0 ? ms + ' ms' : 'Kazandı') : 'Kimse', g.win ? nm(v, g.win) : 'Kimse zamanında basmadı'); F.st(x, g.win === v.me ? 'Puan senin' : my > 0 ? `Sen ${my} ms` : my < 0 ? 'Erken bastın' : 'Basmadın', g.win === v.me ? 'ok' : 'no'); }
          F.sync(v, true, `Tur ${g.round}`, `${v.cfg.win} puanda biter`, p => (!rev ? (g.done.includes(p.id) ? '<i class="sb-ok">✓</i>' : '') : p.id in g.res ? `<i class="${g.win === p.id ? 'sb-p' : 'sb-no'}">${g.res[p.id] > 0 ? g.res[p.id] + ' ms' : 'erken'}</i>` : '')); F.clock.set(0);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    }, result: res,
  };

  MP.ui.renk = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od od-renk' }), x = F.P[0]; let v = null, r = 0, lock = 0, done = false, tm = 0;
      const ac = () => { lock = 0; const b = x.b.firstChild; if (b) b.classList.remove('lock'); if (v.g.stage === 'play') F.st(x, 'Farklı kareyi bul'); };
      dokun(x.b, '[data-k]', c => {
        if (!x.id || v.g.stage !== 'play' || done || Date.now() < lock) return; const k = +c.dataset.k; if (F.send(x, { t: 'bul', k, r: v.g.round }) === false) return;
        if (k === v.g.t.odd) { done = true; c.classList.add('hit'); F.st(x, 'Buldun!', 'ok'); } else { c.classList.add('x'); lock = Date.now() + 1500; x.b.firstChild.classList.add('lock'); F.st(x, 'Yanlış, bekle', 'no'); clearTimeout(tm); tm = setTimeout(ac, 1500); }
      });
      return {
        update(nv) {
          v = nv; const g = v.g; if (r !== g.round) { r = g.round; lock = 0; done = false; clearTimeout(tm); x.b.innerHTML = kareler(g.t); F.st(x, 'Farklı kareyi bul'); }
          if (g.stage === 'rev') { x.b.firstChild.classList.remove('lock'); x.b.querySelector('.o').classList.add('hit'); F.st(x, g.win === v.me ? 'Buldun, +1' : g.win ? `${nm(v, g.win)} önce buldu` : 'Kimse bulamadı', g.win === v.me ? 'ok' : 'no'); }
          F.sync(v, true, `Tur ${g.round}`, `${v.cfg.win} puanda biter`, p => (g.stage === 'rev' && g.win === p.id ? '<i class="sb-p">+1</i>' : '')); F.clock.set(g.deadline, 25000);
        },
        destroy() { clearTimeout(tm); F.clock.stop(); },
      };
    }, result: res,
  };

  MP.ui.halat = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od od-halat', center: `<div class="od-b">${ROPE}</div>` }), x = F.P[0], move = F.$('.kp-move'); let v = null, no = -1, sent = -1, tm = 0, hold = false;
      const draw = () => { hold = false; no = v.g.no; if (!v.g.q) return; x.b.innerHTML = `<div class="kp-q">${v.g.q.q}</div>${G.Kapis.four(v.g.q.c)}`; F.st(x, ''); };
      dokun(x.b, '.qz-c', b => { if (hold || sent === no || v.g.stage !== 'play' || F.send(x, { t: 'cvp', k: +b.dataset.i, no }) === false) return; sent = no; x.b.querySelectorAll('.qz-c').forEach(q => { q.disabled = true; }); b.classList.add('pick'); });
      return {
        update(nv) {
          v = nv; const g = v.g; if (no < 0) draw();
          else if (g.no !== no && !hold && g.last) { hold = true; const q = x.b.querySelectorAll('.qz-c'); q.forEach(b => { b.disabled = true; }); q[g.last.dogru].classList.add('good'); if (!g.last.ok) q[g.last.k].classList.add('bad'); F.st(x, g.last.ok ? 'Çektin!' : 'Kaydı!', g.last.ok ? 'ok' : 'no'); if (g.stage === 'play') { clearTimeout(tm); tm = setTimeout(draw, g.last.ok ? 200 : 1100); } }
          move.style.transform = `translateX(${g.pos * 18}px)`; F.$('.kp-rope').dataset.lead = g.pos < 0 ? 0 : g.pos > 0 ? 1 : '';
          F.sync(v, true, '', ''); F.clock.set(g.deadline, v.cfg.time * 1000);
        },
        destroy() { clearTimeout(tm); F.clock.stop(); },
      };
    }, result: res,
  };

  MP.quizUI('logo', {
    cls: 'od-logo', mode: 'all', unit: 'Logo',
    q: p => `<div class="lg-q"><h2>${esc(G.LOGOS ? G.LOGOS[p.l].n : 'Logolar yükleniyor…')}</h2><p>Hangisi gerçek?</p></div>`,
    kind(box, send, api) {
      let key = '', last = null; box.innerHTML = '<div class="lg-4"></div>'; const w = box.firstChild, ans = {
        update(v, ok, mine) {
          last = [v, ok, mine]; const p = v.g.pub; if (!G.LOGOS) return; const k = v.g.i + '|' + p.l;
          if (k !== key) { key = k; const s = G.Logo.secenek(G.LOGOS[p.l], p.s); w.innerHTML = p.o.map((o, i) => `<button type="button" class="lg-c" data-k="${i}" aria-label="${i + 1}. logo">${G.Logo.svg(G.LOGOS[p.l], s[o])}</button>`).join(''); }
          const sol = v.g.sol; w.querySelectorAll('.lg-c').forEach((b, i) => { const sec = mine && mine.v === i; b.disabled = !ok; b.classList.toggle('sel', !!sec); b.classList.toggle('good', !!sol && sol.i === i); b.classList.toggle('bad', !!sol && !!sec && sol.i !== i); b.classList.toggle('dim', !!sol && sol.i !== i && !sec); });
        },
      };
      dokun(w, '.lg-c', b => { send(+b.dataset.k); w.querySelectorAll('.lg-c').forEach(q => { q.disabled = true; }); b.classList.add('sel'); });
      if (!G.LOGOS) G.Logo.load().then(() => { if (!last) return; ans.update(...last); const h = box.closest('.qz').querySelector('.lg-q h2'); if (h) h.textContent = G.LOGOS[last[0].g.pub.l].n; }, () => api.toast('Logolar yüklenemedi, bağlantını kontrol et', 'bad'));
      return ans;
    },
    sol: s => 'Yeşil çerçeveli olan',
  });
})(globalThis);
