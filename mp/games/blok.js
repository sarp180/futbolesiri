// Blok Savaşı: 8×8 tahta, üç parçalık tepsi. Parçayı sürükle bırak, dolan satır ya da sütun silinir.
// Herkese aynı parçalar aynı sırayla gelir. Birden çok sıra silen ya da art arda silen, rakibine moloz (gri kare) yollar.
// Yeri kalmayanın tahtası patlar: puan kaybeder, boş tahtayla sürdürür. Süre bitince puanı çok olan kazanır. Tek başına: süre yok, yer bitince biter.
// Kurallar burada (sunucuda ve ekranda aynı): ekran parçayı bırakır bırakmaz kendi hesaplar, sunucunun cevabı gelince onu esas alır.
(function (G) {
  const MP = G.MP, N = 8, CEZA = 40;
  // şekil, renk, gelme ağırlığı
  const SEK = [
    ['x', 1, 2], ['xx', 2, 3], ['x/x', 2, 3], ['xxx', 3, 4], ['x/x/x', 3, 4], ['xxxx', 4, 3], ['x/x/x/x', 4, 3], ['xxxxx', 5, 2], ['x/x/x/x/x', 5, 2],
    ['xx/xx', 6, 6], ['xxx/xxx/xxx', 7, 3], ['xxx/xxx', 6, 3], ['xx/xx/xx', 6, 3],
    ['xx/x.', 3, 2], ['xx/.x', 3, 2], ['x./xx', 3, 2], ['.x/xx', 3, 2],
    ['xxx/x..', 1, 1.4], ['xxx/..x', 1, 1.4], ['x../xxx', 1, 1.4], ['..x/xxx', 1, 1.4], ['xx/x./x.', 1, 1.4], ['xx/.x/.x', 1, 1.4], ['x./x./xx', 1, 1.4], ['.x/.x/xx', 1, 1.4],
    ['xxx/.x.', 5, 1.4], ['.x./xxx', 5, 1.4], ['x./xx/x.', 5, 1.4], ['.x/xx/.x', 5, 1.4],
    ['xx./.xx', 2, 1.2], ['.xx/xx.', 2, 1.2], ['x./xx/.x', 2, 1.2], ['.x/xx/x.', 2, 1.2],
    ['xxx/x../x..', 7, 1], ['xxx/..x/..x', 7, 1], ['x../x../xxx', 7, 1], ['..x/..x/xxx', 7, 1],
  ].map(([s, renk, w]) => { const r = s.split('/'); return { w: r[0].length, h: r.length, renk, ag: w, k: r.flatMap((l, y) => [...l].flatMap((c, x) => (c === 'x' ? [[x, y]] : []))) }; });
  const TOP = SEK.reduce((a, s) => a + s.ag, 0), cek = rnd => { let r = rnd() * TOP; for (let i = 0; i < SEK.length; i++) if ((r -= SEK[i].ag) < 0) return i; return 0; };

  const sigar = (b, s, x, y) => x >= 0 && y >= 0 && x + SEK[s].w <= N && y + SEK[s].h <= N && SEK[s].k.every(([i, j]) => !b[(y + j) * N + x + i]);
  const yer = (b, s) => { for (let y = 0; y <= N - SEK[s].h; y++) for (let x = 0; x <= N - SEK[s].w; x++) if (sigar(b, s, x, y)) return true; return false; };
  // → { b: yeni tahta, sira: silinen satır + sütun sayısı, sil: silinen kareler }
  function koy(b, s, x, y) {
    b = b.slice(); SEK[s].k.forEach(([i, j]) => { b[(y + j) * N + x + i] = SEK[s].renk; });
    const sil = new Set(); let sira = 0;
    for (let i = 0; i < N; i++) for (const l of [Array.from({ length: N }, (_, j) => i * N + j), Array.from({ length: N }, (_, j) => j * N + i)]) if (l.every(c => b[c])) { sira++; l.forEach(c => sil.add(c)); }
    sil.forEach(c => { b[c] = 0; });
    return { b, sira, sil: [...sil] };
  }
  const puan = (hucre, sira, kom, bos) => hucre + (sira ? 5 * sira * (sira + 1) * Math.min(kom, 5) : 0) + (bos ? 50 : 0);
  // Bir hamlenin bütün etkisi (tahta, tepsi, kombo, puan); moloz ve yeni tepsi ayrı
  function oyna(p, i, x, y) {
    const s = p.t[i], r = koy(p.b, s, x, y); p.b = r.b; p.t = p.t.map((v, j) => (j === i ? -1 : v)); p.n++;
    if (r.sira) { p.kom++; p.bos = 0; } else if (++p.bos >= 3) p.kom = 0; // üç hamle silemeyen komboyu kaybeder
    const al = puan(SEK[s].k.length, r.sira, p.kom, r.sira && r.b.every(c => !c));
    p.ev = { id: (p.ev ? p.ev.id : 0) + 1, sira: r.sira, sil: r.sil, al, kom: r.sira ? p.kom : 0 };
    return al;
  }
  MP.blok = { SEK, N, sigar, yer, koy, oyna, cek };

  function tepsi(st, ctx, p) {
    // Aynı sıra herkese aynı gelir. Tek başına oynarken en az biri sığacak bir tepsi aranır
    let l = st.seri[p.k];
    if (!l) { for (let t = 0; t < 30; t++) { l = [cek(ctx.rnd), cek(ctx.rnd), cek(ctx.rnd)]; if (!st.tek || l.some(s => yer(p.b, s))) break; } st.seri[p.k] = l; }
    p.t = l.slice(); p.k++;
  }
  const tikali = p => !p.t.some(s => s >= 0 && yer(p.b, s));
  function patla(st, ctx, id) {
    const p = st.P[id];
    if (st.tek) { st.stage = 'son'; st.deadline = ctx.now + 2200; return; }
    const kayip = Math.min(CEZA, Math.max(0, ctx.room.find(id).score)); MP.addScore(ctx, id, -kayip);
    p.b = Array(N * N).fill(0); p.kom = 0; p.bos = 0; p.pat = { id: (p.pat ? p.pat.id : 0) + 1, kayip };
  }
  // Moloz boş karelere düşer; bir sırayı tamamlayacak kareye konmaz
  function moloz(st, ctx, id, n, kim) {
    const p = st.P[id]; let kondu = 0;
    for (const c of MP.shuffle(p.b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0), ctx.rnd)) {
      if (kondu >= n) break;
      const y = Math.floor(c / N), x = c % N, dolu = i => i === c || p.b[i];
      if (Array.from({ length: N }, (_, j) => dolu(y * N + j)).every(Boolean) || Array.from({ length: N }, (_, j) => dolu(j * N + x)).every(Boolean)) continue;
      p.b[c] = 9; kondu++;
    }
    if (kondu) p.gel = { id: (p.gel ? p.gel.id : 0) + 1, n: kondu, kim };
    return kondu;
  }

  MP.def({
    id: 'blok', title: 'Blok Savaşı', min: 1, max: 8, yerel: 2, tek: true, teams: 'off',
    settings: { time: { label: 'Süre (tek başına süresiz)', def: 120, opts: [90, 120, 180], fmt: v => v + ' sn' } },
    rules: cfg => [
      'Alttaki üç parçadan birini <b>sürükle</b>, tahtaya bırak. Dolan satır ya da sütun silinir.',
      'Üst üste silersen <b>kombo</b> büyür. Aynı anda birden çok sıra silmek çok daha fazla puan verir.',
      'İki sıra birden ya da kombo yapan, <b>rakibine gri moloz</b> yollar.',
      `Yeri kalmayanın tahtası <b>patlar</b>: ${CEZA} puan gider, boş tahtayla devam eder. ${cfg.time} saniye sonunda puanı çok olan kazanır.`,
      'Tek başına oynarken süre yok: yer bitene kadar rekor dene.',
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, seri: [], P: {}, stats: {}, ev: null, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { sil: 0, mol: 0, kom: 0 }); st.P[p.id] = { b: Array(N * N).fill(0), k: 0, n: 0, kom: 0, bos: 0, ev: null, gel: null, pat: null }; tepsi(st, ctx, st.P[p.id]); });
      return st;
    },
    act(st, ctx, pid, a) {
      const p = st.P[pid];
      if (a.t !== 'koy' || !p) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: st.stage === 'hazir' ? 'Başlamadı' : 'Süre doldu' };
      if (![a.i, a.x, a.y].every(Number.isInteger) || !(p.t[a.i] >= 0)) return { err: 'geçersiz' };
      if (!sigar(p.b, p.t[a.i], a.x, a.y)) return { err: 'Oraya sığmaz' };
      const al = oyna(p, a.i, a.x, a.y), { sira, kom } = p.ev, s = st.stats[pid];
      MP.addScore(ctx, pid, al); s.sil += sira; s.kom = Math.max(s.kom, kom);
      if (!st.tek && sira) {
        const n = Math.min(8, (sira - 1) * 2 + Math.max(0, kom - 1)), r = ctx.players.filter(q => q.id !== pid).sort((x, y) => ctx.room.find(y.id).score - ctx.room.find(x.id).score)[0]; // çok kişide en önde olana gider
        if (n && r) { const k = moloz(st, ctx, r.id, n, pid); s.mol += k; p.ev.mol = k; if (tikali(st.P[r.id])) patla(st, ctx, r.id); }
      }
      if (p.t.every(v => v < 0)) tepsi(st, ctx, p);
      if (tikali(p)) patla(st, ctx, pid);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.deadline = st.tek ? 0 : ctx.now + ctx.cfg.time * 1000; return; }
      if (st.stage === 'play') { st.stage = 'son'; st.deadline = ctx.now + 1800; return; }
      st.over = true; st.deadline = 0;
    },
    view: st => ({ stage: st.stage, deadline: st.deadline, tek: st.tek, P: st.P }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.sil} sıra sildi` + (st.tek ? ` · en uzun kombo ${x.kom}` : ` · ${x.mol} moloz yolladı`); }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran: 80×112 alan; üstte tahta (kare 10), altta tepsi ---------------- */
  const RENK = ['', '#ffc23d', '#ff7a5c', '#6fe39b', '#5cb8ff', '#c4a2ff', '#ff8fc4', '#4fd6c4', '', '#7b8794'];
  const kare = (x, y, c, k = 10, more = '') => `<g ${more}><rect x="${(x + k * .04).toFixed(2)}" y="${(y + k * .04).toFixed(2)}" width="${k * .92}" height="${k * .92}" rx="${k * .16}" fill="${RENK[c]}"/><path d="M${(x + k * .2).toFixed(2)} ${(y + k * .2).toFixed(2)}h${k * .6}" stroke="#fff" stroke-opacity="${c === 9 ? .12 : .5}" stroke-width="${k * .1}" stroke-linecap="round"/>${c === 9 ? `<path d="M${x + k * .32} ${y + k * .4}l${k * .36} ${k * .36}m0-${k * .36}l-${k * .36} ${k * .36}" stroke="#4a545e" stroke-width="${k * .1}" stroke-linecap="round"/>` : ''}</g>`;
  const ZEMIN = Array.from({ length: N * N }, (_, i) => `<rect x="${i % N * 10 + .4}" y="${Math.floor(i / N) * 10 + .4}" width="9.200" height="9.200" rx="1.600" fill="var(--huc,rgba(253,246,230,.07))"/>`).join('');
  const parca = (s, x, y, k, more) => SEK[s].k.map(([i, j]) => kare(x + i * k, y + j * k, SEK[s].renk, k, more)).join('');
  const tahta = b => b.map((c, i) => (c ? kare(i % N * 10, Math.floor(i / N) * 10, c) : '')).join('');
  const SLOT = 80 / 3, TK = 4.6;

  MP.ui.blok = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-blok', center: `<div class="pn-ask bk-q"><b></b><span></span></div>${api.role === 'local' ? '' : '<div class="bk-m"></div>'}` });
      const say = MP.sayac(el.firstElementChild, api.now); let v = null;
      F.P.forEach(x => {
        x.b.innerHTML = `<div class="bk-a"><svg role="img" aria-label="Blok tahtası">${ZEMIN}<g class="t"></g><g class="e"></g><rect class="tp" rx="4" fill="var(--tep,rgba(0,0,0,.28))"/><g class="p"></g><g class="d"></g></svg><div class="bk-yaz" aria-live="polite"></div></div>`;
        const q = s => x.b.querySelector(s); Object.assign(x, { svg: q('svg'), T: q('.t'), E: q('.e'), B: q('.p'), D: q('.d'), Y: q('.bk-yaz'), p: null, el: null, evs: 0, gels: 0, pats: 0 });
        const free = () => v && v.g.stage === 'play' && x.id && x.p;
        const hedef = m => { const s = SEK[x.p.t[x.el.i]], px = m.x - 1 - s.w * 5, py = m.y - 1 - s.h * 10 - 9; return { px, py, gx: Math.round(px / 10), gy: Math.round(py / 10) }; };
        const ciz = m => {
          const s = x.p.t[x.el.i], h = hedef(m), ok = sigar(x.p.b, s, h.gx, h.gy); x.el.h = ok ? h : null; let g = '';
          if (ok) { const r = koy(x.p.b, s, h.gx, h.gy); g = r.sil.map(c => `<rect x="${c % N * 10}" y="${Math.floor(c / N) * 10}" width="10" height="10" fill="var(--isik,#fff0cc)" opacity=".55"/>`).join('') + parca(s, h.gx * 10, h.gy * 10, 10, 'opacity=".45"'); }
          x.D.innerHTML = g + parca(s, h.px, h.py, 10);
        };
        MP.surukle(x.svg, () => (yan ? [114, 82] : [82, 114]), {
          down(m) { const i = Math.floor(((yan ? m.y : m.x) - 1) / SLOT); if (!free() || (yan ? m.x : m.y) < 82 || i < 0 || i > 2 || !(x.p.t[i] >= 0)) return false; x.el = { i }; alt(x); ciz(m); },
          move(m) { if (x.el && free()) ciz(m); },
          up() {
            const e = x.el; x.el = null; x.D.innerHTML = ''; if (!e) return; const h = e.h;
            if (h && free() && sigar(x.p.b, x.p.t[e.i], h.gx, h.gy)) {
              if (F.send(x, { t: 'koy', i: e.i, x: h.gx, y: h.gy }) !== false && x.p.n === e.n0) { oyna(x.p, e.i, h.gx, h.gy); x.kendi = performance.now(); } // cevabı beklemeden göster
            }
            boya(x);
          },
        });
      });
      // Parça tepsisi tahtanın altında; yatık telefonda ve aynı telefonda iki kişi oynarken sağında durur, tahta bütün yüksekliği alır
      let yan = null;
      function yon() { const y = MP.yatik() || (F.local && MP.telDik()); if (y === yan) return; yan = y; F.P.forEach(x => { x.svg.setAttribute('viewBox', yan ? '-1 -1 114 82' : '-1 -1 82 114'); const t = x.svg.querySelector('.tp'); Object.entries(yan ? { x: 83, y: 0, width: 28, height: 80 } : { x: 0, y: 83, width: 80, height: 28 }).forEach(([k, d]) => t.setAttribute(k, d)); if (x.p) tepsiCiz(x); }); }
      yon(); window.addEventListener('resize', yon);
      const alt = x => { x.el.n0 = x.p.n; tepsiCiz(x); };
      function tepsiCiz(x) { x.B.innerHTML = x.p.t.map((s, i) => (s < 0 || (x.el && x.el.i === i) ? '' : (S => `<g opacity="${yer(x.p.b, s) ? 1 : .3}">${parca(s, (yan ? 97 : SLOT * (i + .5)) - S.w * TK / 2, (yan ? SLOT * (i + .5) : 97) - S.h * TK / 2, TK)}</g>`)(SEK[s]))).join(''); }
      const yaz = (x, t, c) => { x.Y.innerHTML = `<b class="${c || ''}">${t}</b>`; };
      function boya(x) {
        const p = x.p; x.T.innerHTML = tahta(p.b); tepsiCiz(x);
        if (p.ev && p.ev.id !== x.evs) { x.evs = p.ev.id; if (p.ev.sira) { x.E.innerHTML = p.ev.sil.map(c => `<rect class="bk-sil" style="--d:${((c % N + Math.floor(c / N)) * 18)}ms" x="${c % N * 10}" y="${Math.floor(c / N) * 10}" width="10" height="10" rx="2" fill="var(--isik,#fff0cc)"/>`).join(''); yaz(x, `+${p.ev.al}${p.ev.kom > 1 ? ` <i>Kombo ×${Math.min(5, p.ev.kom)}</i>` : ''}`); } }
        if (p.pat && p.pat.id !== x.pats) { x.pats = p.pat.id; x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); yaz(x, `Yer kalmadı! −${p.pat.kayip}`, 'kotu'); }
        else if (p.gel && p.gel.id !== x.gels) { x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); yaz(x, `${p.gel.n} moloz geldi`, 'kotu'); }
        x.gels = p.gel ? p.gel.id : 0;
      }
      const mini = p => `<figure><svg viewBox="-1 -1 82 82">${ZEMIN}${tahta(v.g.P[p.id].b)}</svg><figcaption>${MP.esc(p.name)} <b>${p.score}</b></figcaption></figure>`;
      return {
        update(nv) {
          v = nv; const g = v.g, ps = v.players.filter(p => !p.spec);
          F.sync(v, true, '', '', p => (g.P[p.id] && g.P[p.id].kom > 1 ? `<i class="sb-ok">×${Math.min(5, g.P[p.id].kom)}</i>` : ''));
          say.set(g.stage === 'hazir' ? g.deadline : 0); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.time * 1000);
          el.firstElementChild.classList.toggle('sursuz', g.tek);
          F.$('.bk-q b').textContent = g.stage === 'son' ? (g.tek ? 'Yer kalmadı' : 'Süre doldu') : 'Sırayı doldur, sil';
          F.$('.bk-q span').textContent = g.tek ? '' : 'Kombo yap, rakibine moloz yolla'; if (g.tek && g.stage !== 'son') F.rekor(v, 'Yer bitene kadar sürer');
          F.P.forEach(x => {
            const p = x.id && g.P[x.id]; if (!p) return;
            // Kendi hamlem ekranda önde olabilir: sunucu yetişene kadar (en çok 1,5 sn) eski hali gösterme
            if (x.p && p.n < x.p.n && performance.now() - (x.kendi || 0) < 1500) return;
            const ilk = !x.p, ayni = x.p && x.p.n === p.n && x.p.b.join() === p.b.join() && x.p.t.join() === p.t.join();
            x.p = JSON.parse(JSON.stringify(p)); if (ilk) { x.evs = p.ev ? p.ev.id : 0; x.gels = p.gel ? p.gel.id : 0; x.pats = p.pat ? p.pat.id : 0; }
            if (x.el && !(x.p.t[x.el.i] >= 0)) { x.el = null; x.D.innerHTML = ''; }
            if (x.el) x.el.n0 = p.n;
            if (ilk || !ayni || x.evs !== (p.ev ? p.ev.id : 0) || x.pats !== (p.pat ? p.pat.id : 0)) boya(x);
            x.r.classList.toggle('bitti', g.stage === 'son');
          });
          const M = F.$('.bk-m'); if (M) { const l = ps.filter(p => F.display || p.id !== v.me).sort((a, b) => b.score - a.score).slice(0, F.display ? 8 : 3); M.hidden = !l.length; M.style.setProperty('--n', l.length); M.innerHTML = l.map(mini).join(''); }
        },
        destroy() { say.stop(); F.clock.stop(); window.removeEventListener('resize', yon); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
