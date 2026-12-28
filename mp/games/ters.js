// Ters Köşe: göz bir şey söyler, komut başka bir şey ister ("MAVİ" yazar ama kırmızıdır). Süre bitene kadar art arda sorular, herkese aynı sırayla.
// Doğru cevap seriyi büyütür, seri puanı katlar. Yedili seri yapan, rakibinin ekranını birkaç saniye baş aşağı çevirir.
// Cevap soruda zaten görünür (gizli bilgi yok): doğru şıkkı coz(q) hesaplar. Ekran cevabı beklemeden ilerler, cevaplar toplu gider.
(function (G) {
  const MP = G.MP, SERI = 7, TERS = 4500, ON = 12; // ON: ekrana önden giden soru sayısı
  const RENK = [['KIRMIZI', '#ff4f5e'], ['MAVİ', '#4a98ff'], ['SARI', '#ffd21f'], ['YEŞİL', '#35c46a']], SEKIL = ['DAİRE', 'KARE', 'ÜÇGEN', 'YILDIZ'];
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), baska = (r, n, x) => (x + 1 + Math.floor(r() * (n - 1))) % n;
  // tür → { yap(rnd) → soru (t hariç), coz(q) → doğru şıkkın sırası (−1: basmamalı), sik(q) → şık sayısı }
  const T = {
    renk: { yap: r => { const y = int(r, 0, 3); return { m: r() < .6 ? 0 : 1, y, b: baska(r, 4, y), c: MP.shuffle([0, 1, 2, 3], r) }; }, coz: q => q.c.indexOf(q.m ? q.y : q.b), sik: 4 },
    sekil: { yap: r => { const y = int(r, 0, 3); return { m: r() < .6 ? 0 : 1, y, b: baska(r, 4, y), c: MP.shuffle([0, 1, 2, 3], r) }; }, coz: q => q.c.indexOf(q.m ? q.y : q.b), sik: 4 },
    ok: { yap: r => ({ m: r() < .4 ? 0 : 1, d: int(r, 0, 3) }), coz: q => (q.m ? (q.d + 2) % 4 : q.d), sik: 4 }, // yön: 0 yukarı, 1 sağ, 2 aşağı, 3 sol; m = 1: tersi
    sayi: { yap: r => { const a = int(r, 2, 9), b = baska(r, 8, a - 2) + 2; return { m: int(r, 0, 3), l: [a, b], iri: r() < .75 ? (a > b ? 1 : 0) : (a > b ? 0 : 1) }; }, coz: q => { const buyuk = q.l[0] > q.l[1] ? 0 : 1; return q.m === 0 ? buyuk : q.m === 1 ? 1 - buyuk : q.m === 2 ? q.iri : 1 - q.iri; }, sik: 2 },
    tane: { yap: r => { const n = int(r, 2, 6), d = baska(r, 5, n - 2) + 2, x = MP.shuffle([1, 2, 3, 4, 5, 6, 7].filter(k => k !== n && k !== d), r).slice(0, 2); return { m: r() < .65 ? 0 : 1, n, d, c: MP.shuffle([n, d, ...x], r) }; }, coz: q => q.c.indexOf(q.m ? q.d : q.n), sik: 4 },
    dur: { yap: r => ({ y: int(r, 0, 2) }), coz: () => -1, sik: 1 },
  };
  const AD = Object.keys(T).filter(k => k !== 'dur');
  function sor(st, i, rnd) {
    while (st.soru.length <= i) {
      const son = st.soru[st.soru.length - 1], dur = st.soru.length > 5 && rnd() < .11 && (!son || son.t !== 'dur'), t = dur ? 'dur' : MP.pickOne(AD.filter(k => !son || k !== son.t || rnd() < .3), rnd) || 'renk';
      st.soru.push(Object.assign({ t }, T[t].yap(rnd)));
    }
  }
  const carpan = seri => 1 + Math.min(3, Math.floor(seri / 5));
  // Bir cevabın etkisi (sunucuda ve ekranda aynı) → { ok, al }
  function cevap(p, q, v) { const ok = v === T[q.t].coz(q), al = ok ? 10 * carpan(p.seri) : -5; if (ok) { p.seri++; p.en = Math.max(p.en, p.seri); } else p.seri = 0; p.i++; return { ok, al }; }
  MP.ters = { T, cevap, carpan, SERI };

  MP.def({
    id: 'ters', title: 'Ters Köşe', min: 1, max: 8, yerel: 2, tek: true, rk: c => c.time, teams: 'off',
    settings: { time: { def: 60, opts: [45, 60, 90] } },
    rules: cfg => [
      'Üstteki <b>komutu oku</b>, sonra bas. MAVİ yazıp kırmızı olabilir, küçük görünen sayı daha büyük olabilir.',
      '<b>SAKIN BASMA</b> çıkarsa dokunma, kendiliğinden geçer.',
      'Her beş doğruda puan katlanır (en çok ×4). Yanlış basarsan seri sıfırlanır, 5 puan gider.',
      `Üst üste <b>${SERI} doğru</b> yapan, rakibinin ekranını <b>baş aşağı</b> çevirir. ${cfg.time} saniye.`,
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, soru: [], P: {}, stats: {}, ev: null, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { ters: 0 }); st.P[p.id] = { i: 0, seri: 0, en: 0, ters: 0 }; });
      sor(st, ON, ctx.rnd); return st;
    },
    // l: i. sorudan başlayan cevaplar (toplu)
    act(st, ctx, pid, a) {
      const p = st.P[pid], s = st.stats[pid];
      if (a.t !== 'cvp' || !p) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: st.stage === 'hazir' ? 'Başlamadı' : 'Süre doldu' };
      if (!Array.isArray(a.l) || !a.l.length || a.l.length > ON || !Number.isInteger(a.i) || a.i > p.i) return { err: 'geçersiz' };
      const l = a.l.slice(p.i - a.i); // daha önce işlenenler atlanır
      if (l.some(v => !Number.isInteger(v) || v < -1 || v > 3)) return { err: 'geçersiz' };
      for (const v of l) {
        if (p.i > (ctx.now - st.bas) / 220 + 3) break; // insan hızından hızlı olamaz
        sor(st, p.i, ctx.rnd); const r = cevap(p, st.soru[p.i], v); s[r.ok ? 'ok' : 'no']++;
        const sc = ctx.room.find(pid); if (sc) sc.score = Math.max(0, sc.score + r.al);
        if (r.ok && p.seri % SERI === 0 && !st.tek) {
          const q = ctx.players.filter(z => z.id !== pid).sort((x, y) => ctx.room.find(y.id).score - ctx.room.find(x.id).score)[0];
          if (q) { st.P[q.id].ters = ctx.now + TERS; s.ters++; }
        }
      }
      sor(st, p.i + ON, ctx.rnd); return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bas = ctx.now; st.deadline = ctx.now + ctx.cfg.time * 1000; return; }
      if (st.stage === 'play') { st.stage = 'son'; st.deadline = ctx.now + 1500; return; }
      st.over = true; st.deadline = 0;
    },
    view(st, pid) {
      const v = { stage: st.stage, deadline: st.deadline, tek: st.tek, P: st.P, S: {} };
      if (st.stage !== 'son') for (const id of pid === 'L' ? Object.keys(st.P) : st.P[pid] ? [pid] : []) v.S[id] = st.soru.slice(st.P[id].i, st.P[id].i + ON);
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.ok} doğru, ${x.no} yanlış · en uzun seri ${st.P[x.id].en}`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const KOMUT = {
    renk: ['Yazının <b>RENGİ</b> ne?', 'Ne <b>YAZIYOR</b>?'], sekil: ['<b>ŞEKİL</b> ne?', 'Ne <b>YAZIYOR</b>?'], ok: ['Okun <b>GÖSTERDİĞİ</b> yöne', 'Okun <b>TERSİNE</b>'],
    sayi: ['<b>DEĞERİ</b> büyük olan', '<b>DEĞERİ</b> küçük olan', '<b>YAZISI</b> büyük olan', '<b>YAZISI</b> küçük olan'], tane: ['<b>KAÇ TANE</b> rakam var?', 'Hangi <b>RAKAM</b> yazıyor?'], dur: ['<b>SAKIN BASMA</b>', '<b>DOKUNMA</b>', '<b>BEKLE</b>'],
  };
  const SVG = (ic, more = '') => `<svg viewBox="0 0 100 100" ${more} aria-hidden="true">${ic}</svg>`, OK = d => SVG(`<path transform="rotate(${d * 90} 50 50)" d="M50 10l34 36H64v42H36V46H16z" fill="currentColor"/>`);
  const SK = [`<circle cx="50" cy="50" r="42"/>`, `<rect x="10" y="10" width="80" height="80" rx="6"/>`, `<path d="M50 6l46 84H4z"/>`, `<path d="M50 3l14 31 34 4-25 23 7 34-30-17-30 17 7-34L2 38l34-4z"/>`];
  const soru = q => ({
    renk: () => `<span class="tk-w" style="color:${RENK[q.b][1]}">${RENK[q.y][0]}</span>`,
    sekil: () => `<span class="tk-sk">${SVG(`<g fill="#c4a2ff">${SK[q.b]}</g>`)}<b class="s${q.b}">${SEKIL[q.y]}</b></span>`,
    ok: () => `<span class="tk-ok">${OK(q.d)}</span>`,
    sayi: () => '', tane: () => `<span class="tk-n">${Array(q.n).fill(q.d).join(' ')}</span>`,
    dur: () => '',
  })[q.t]();
  const siklar = q => ({
    renk: () => q.c.map(k => RENK[k][0]), sekil: () => q.c.map(k => SEKIL[k]), ok: () => [0, 1, 2, 3].map(OK), sayi: () => q.l.map((n, i) => `<span class="${i === q.iri ? 'iri' : 'ufak'}">${n}</span>`), tane: () => q.c.map(String), dur: () => ['BAS'],
  })[q.t]().map((h, i) => `<button type="button" class="tk-b" data-i="${i}">${h}</button>`).join('');
  const GEC = 1500, CEZA = 750;

  MP.ui.ters = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-ters', center: '<div class="pn-ask tk-q"><b></b><span></span></div>' });
      const say = MP.sayac(el.firstElementChild, api.now); let v = null, raf = 0;
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="tk-i"><div class="tk-k"></div><div class="tk-s"></div><div class="tk-c"></div></div><div class="tk-seri" aria-hidden="true"></div>';
        const q = s => x.b.querySelector(s); Object.assign(x, { I: q('.tk-i'), K: q('.tk-k'), S: q('.tk-s'), C: q('.tk-c'), Z: q('.tk-seri'), p: null, l: [], q0: [], kuy: [], bas: 0, kilit: 0, gor: -1, pu: 0 });
        x.sik = i => {
          const now = performance.now(); if (!v || v.g.stage !== 'play' || !x.p || now < x.kilit) return; const s = simdi(x); if (!s) return;
          const bi = x.p.i, r = cevap(x.p, s, i); x.kuy.push([bi, i]); x.kilit = r.ok ? 0 : now + CEZA;
          const c = x.C.children[i]; if (c) c.classList.add(r.ok ? 'ok' : 'no');
          x.r.classList.remove('dogru', 'yanlis'); void x.r.offsetWidth; x.r.classList.add(r.ok ? 'dogru' : 'yanlis'); F.st(x, r.ok ? `+${r.al}` : s.t === 'dur' ? 'Basma demiştik! −5' : 'Yanlış! −5', r.ok ? 'ok' : 'no');
          if (r.ok) goster(x); else setTimeout(() => { if (x.b.isConnected) goster(x); }, CEZA); if (x.kuy.length >= 6) yolla(x);
        };
        MP.dokun(x.C, '[data-i]', b => x.sik(+b.dataset.i));
      });
      const simdi = x => x.l[x.p.i - x.l0];
      const yolla = x => { if (!x.kuy.length) return; const i = x.kuy[0][0], l = x.kuy.map(k => k[1]); if (F.send(x, { t: 'cvp', i, l }) !== false) { x.gitti = performance.now(); x.kuy = []; } };
      function goster(x) {
        const q = v.g.stage === 'play' && x.p && simdi(x); x.I.classList.toggle('bos', !q); if (!q) { x.K.innerHTML = x.S.innerHTML = x.C.innerHTML = ''; x.gor = -1; return; }
        if (x.gor !== x.p.i) { x.gor = x.p.i; x.bas = performance.now(); x.I.dataset.t = q.t; x.K.innerHTML = KOMUT[q.t][q.t === 'dur' ? q.y : q.m]; x.S.innerHTML = soru(q); x.C.innerHTML = siklar(q); }
        const c = carpan(x.p.seri), k = x.p.seri % SERI; x.Z.innerHTML = `<b>${c > 1 ? '×' + c : ''}</b>${Array.from({ length: SERI }, (_, i) => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}`;
      }
      // Çevrimiçi ve tek başına: 1–4 ve ok tuşları
      const key = e => { if (F.local || !F.P[0] || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],.dlg')) return; const x = F.P[0], q = x.p && v && simdi(x), y = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key]; if (!q) return; const i = y != null && q.t === 'ok' ? y : /^[1-4]$/.test(e.key) ? e.key - 1 : -1; if (i >= 0 && i < T[q.t].sik) { e.preventDefault(); x.sik(i); } };
      document.addEventListener('keydown', key);
      const loop = () => {
        raf = requestAnimationFrame(loop); if (!v) return; const now = performance.now(), sn = api.now();
        F.P.forEach(x => {
          if (!x.p) return; const t = v.g.stage === 'play' && v.g.P[x.id].ters > sn; if (t !== x.tr) { x.tr = t; x.I.classList.toggle('ters', t); if (t) F.st(x, 'Ekranın ters döndü!', 'no'); }
          if (v.g.stage !== 'play') return; const q = simdi(x);
          if (q && q.t === 'dur' && x.gor === x.p.i && now >= x.kilit) { const u = (now - x.bas) / GEC; x.I.style.setProperty('--u', Math.min(1, u)); if (u >= 1) x.sik(-1); }
          if (x.kuy.length && (now - (x.gitti || 0) > 380 || v.g.deadline - sn < 500)) yolla(x);
        });
      };
      loop();
      return {
        update(nv) {
          const once = v && v.g.stage; v = nv; const g = v.g;
          F.sync(v, true, '', '', p => (g.P[p.id] && g.P[p.id].seri >= 5 ? `<i class="sb-ok">×${carpan(g.P[p.id].seri)}</i>` : '')); say.set(g.stage === 'hazir' ? g.deadline : 0); F.clock.set(g.stage === 'play' ? g.deadline : 0, v.cfg.time * 1000);
          F.$('.tk-q b').textContent = g.stage === 'son' ? 'Süre doldu' : 'Komutu oku, sonra bas'; F.$('.tk-q span').textContent = g.stage === 'son' ? '' : `${SERI} doğru üst üste: rakibin ters döner`; if (g.tek && g.stage !== 'son') F.rekor(v, 'Beynin yanılmasın');
          F.P.forEach(x => {
            const p = x.id && g.P[x.id]; if (!p) return; const l = g.S[x.id] || [];
            // ekrandaki ilerleme sunucudan öndeyse seri ve sıra ekrandan sürer; sorular eklenir
            if (!x.p || p.i >= x.p.i || (performance.now() - (x.gitti || 0) > 1500 && !x.kuy.length)) { x.p = Object.assign({}, p); if (x.gor > p.i) x.gor = -1; }
            x.l = l; x.l0 = p.i; if (once !== g.stage || x.gor !== x.p.i) { if (performance.now() >= x.kilit) goster(x); }
          });
        },
        destroy() { cancelAnimationFrame(raf); document.removeEventListener('keydown', key); say.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
