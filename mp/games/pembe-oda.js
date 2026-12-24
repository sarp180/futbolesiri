// Kızlara özel oyunların çevrimiçi hali: Podyum ve Kanka Bilekliği. Dolap, jüri, puan, soru ve boncuk podyum.js ile bilek.js'ten gelir;
// burada sıra, süre, puan (sunucu) ve herkesin kendi ekranı var. Görünüm: pembe.css (.od-podyum, .od-bilek).
(function (G) {
  const MP = G.MP, P = G.Podyum, B = G.Bilek, ayar = MP.ayar, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

  /* ---------------- Podyum ----------------
     st: { w: dolap, j: istekler, giy: [{ yer: dolaptaki numara }, …], kilit, kap, m: modeller, stage: 'giy' | 'show', sk: jüri puanları } */
  const GOSTERI = 11500; // defile ekranı: yürüyüş, üç jüri, sonuç; iki oyuncu da "devam" derse beklenmez
  const liste = (st, i) => Object.values(st.giy[i]).map(k => st.w[k]);
  function kur(st, ctx) {
    st.r++; const { w, j } = P.defile(st.son); st.son = j.map(q => q.k).join(); st.j = j; st.w = Object.keys(P.YER).flatMap(t => MP.shuffle(w.filter(p => p.t === t), ctx.rnd));
    Object.assign(st, { giy: [{}, {}], kilit: [false, false], kap: [1, 1], m: [P.model(), P.model()], stage: 'giy', sk: null, ev: null, gec: {}, deadline: ctx.now + ctx.cfg.sure * 1000 });
  }
  function goster(st, ctx) {
    st.stage = 'show'; st.sk = [0, 1].map(i => { const l = liste(st, i); return st.j.map(q => P.puan(l, q, P.eksik(l))); }); st.deadline = ctx.now + GOSTERI;
    const t = st.sk.map(x => x.reduce((a, b) => a + b, 0));
    st.P.forEach((p, i) => { MP.addScore(ctx, p, t[i]); if (t[i] > t[1 - i]) st.stats[p].ok++; if (t[i] > (st.eniyi ? st.eniyi.t : 0)) st.eniyi = { t: t[i], p, m: st.m[i], g: Object.fromEntries(Object.entries(st.giy[i]).map(([y, k]) => [y, st.w[k]])) }; });
  }
  MP.def({
    id: 'podyum', title: 'Podyum', min: 2, max: 2, teams: 'off', pembe: true,
    settings: { tur: ayar('Kaç defile', [[3, '3 defile'], [5, '5 defile'], [7, '7 defile']], 3), sure: ayar('Giyinme süresi', [[40, '40 sn'], [60, '60 sn'], [90, '90 sn']], 60) },
    rules: () => ['<b>Üç jüri</b> ne görmek istediğini söyler. Üçünü birden memnun etmeye çalış.', 'Dolap <b>ortaktır</b>: aldığın parçayı rakibin giyemez. Elbise üst ve alt yerine geçer.', 'Her defilede <b>bir kez</b> rakibinin üstündeki parçayı kapabilirsin. <b>Hazırım</b> diyenin kombini kilitlenir.', 'Biri hazır olunca ötekine <b>15 saniye</b> kalır. Eksik parça her jüriden 2 puan götürür.'],
    init(ctx) { const st = { P: ctx.players.map(p => p.id), r: 0, son: '', stats: Object.fromEntries(ctx.players.map(p => [p.id, MP.stat0()])), eniyi: null }; kur(st, ctx); return st; },
    act(st, ctx, pid, a) {
      const i = st.P.indexOf(pid), g = st.giy[i]; if (i < 0) return { err: 'geçersiz' };
      if (a.t === 'gec') { if (st.stage === 'show' && st.deadline - ctx.now < GOSTERI - 7000) { st.gec[pid] = true; if (st.P.every(p => st.gec[p])) st.deadline = ctx.now; } return { ok: true }; }
      if (st.stage !== 'giy' || st.kilit[i]) return { ok: true };
      if (a.t === 'hazir') {
        if (P.eksik(liste(st, i))) return { err: 'Kombinin eksik' };
        st.kilit[i] = true; if (st.kilit[1 - i]) goster(st, ctx); else st.deadline = Math.min(st.deadline, ctx.now + 15000); return { ok: true };
      }
      if (a.t !== 'sec' || !int(a.k, 0, st.w.length - 1)) return { err: 'geçersiz' };
      const p = st.w[a.k], o = st.giy.findIndex(x => Object.values(x).includes(a.k));
      if (a.al === (o === i)) return { ok: true }; // istek ekrandakiyle aynı değil (parça arada el değiştirdi)
      if (o === i) { delete g[p.t]; return { ok: true }; }
      if (o >= 0) { if (!st.kap[i] || st.kilit[o]) return { err: st.kilit[o] ? 'Rakibin hazır, artık kapılamaz' : 'Kapma hakkın bitti' }; st.kap[i]--; delete st.giy[o][p.t]; MP.evt(st, { by: pid, k: a.k }); }
      if (P.elbise(p)) delete g.alt; if (p.t === 'alt' && 'ust' in g && P.elbise(st.w[g.ust])) delete g.ust;
      g[p.t] = a.k; return { ok: true };
    },
    tick(st, ctx) { if (st.stage === 'giy') goster(st, ctx); else if (st.r >= ctx.cfg.tur) { st.over = true; st.deadline = 0; } else kur(st, ctx); },
    view: st => ({ stage: st.stage, deadline: st.deadline, P: st.P, r: st.r, w: st.w, j: st.j, giy: st.giy, kilit: st.kilit, kap: st.kap, m: st.m, sk: st.sk, ev: st.ev, gec: Object.keys(st.gec) }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = x.ok ? `${x.ok} defile kazandı` : 'puan'; }); r.eniyi = st.eniyi; return r; },
  });

  /* ---------------- Kanka Bilekliği ----------------
     stage: 'dusun' (tuşlar kapalı) → 'bas' → 'cevap' → aynıysa 'sec' (boncuk) → 'ara' → yeni soru */
  const gec = (st, ctx, stage, ms) => { st.stage = stage; st.deadline = ctx.now + ms; };
  function soru(st, ctx) { st.r++; st.kim = (st.ilk + st.r) % 2; st.bas = {}; st.uc = null; st.sordu[1 - st.kim]++; gec(st, ctx, 'dusun', ctx.cfg.dusun * 1000); }
  function cevap(st, ctx) {
    const [a, b] = st.P.map(p => st.bas[p]); st.ayni = a !== undefined && a === b;
    if (st.ayni) { const g = st.P[1 - st.kim]; st.bildi[1 - st.kim]++; st.seri++; MP.addScore(ctx, g, 1); gec(st, ctx, 'cevap', 1300); } else { st.seri = 0; st.l.push({ dugum: true }); gec(st, ctx, 'cevap', 2900); }
  }
  const diz = (st, ctx, i) => { st.l.push(st.uc[i]); st.uc = null; gec(st, ctx, 'ara', 1100); };
  MP.def({
    id: 'bilek', title: 'Kanka Bilekliği', min: 2, max: 2, teams: 'off', pembe: true,
    settings: { n: ayar('Kaç boncuk', [[8, '8 boncuk'], [12, '12 boncuk'], [16, '16 boncuk']], 12), dusun: ayar('Düşünme süresi', [[4, '4 sn'], [6, '6 sn'], [9, '9 sn']], 6) },
    rules: () => ['Bu oyunda <b>rakip yok, takımsınız</b>. Her soru sırayla birinizi anlatır.', 'Soru kiminse o <b>kendi cevabını</b> seçer, arkadaşı <b>onun ne diyeceğini</b> tahmin eder.', '<b>3, 2, 1, BAS!</b> İkiniz aynı anda basın. Biri basınca ötekinin iki saniyesi kalır.', 'Cevaplar aynıysa tahmin eden bir <b>boncuk</b> seçer. Farklıysa ipe düğüm atılır. Üst üste üç doğru altın boncuk getirir.'],
    init(ctx) {
      const st = { P: ctx.players.map(p => p.id), r: -1, ilk: ctx.rnd() < .5 ? 0 : 1, l: [], seri: 0, bildi: [0, 0], sordu: [0, 0], stats: {} };
      st.s = MP.shuffle([...B.SORU.keys()], ctx.rnd).slice(0, ctx.cfg.n).map(i => ({ q: B.SORU[i].q, c: MP.shuffle(B.SORU[i].c, ctx.rnd).slice(0, 4) })); soru(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      const i = st.P.indexOf(pid); if (i < 0) return { err: 'geçersiz' };
      if (a.t === 'boncuk') { if (st.stage === 'sec' && i === 1 - st.kim && int(a.i, 0, 2)) diz(st, ctx, a.i); return { ok: true }; }
      if (a.t !== 'bas' || !int(a.k, 0, 3)) return { err: 'geçersiz' };
      if (a.r !== st.r || pid in st.bas || !(st.stage === 'bas' || (st.stage === 'dusun' && st.deadline - ctx.now < 400))) return { ok: true };
      st.bas[pid] = a.k; if (Object.keys(st.bas).length === 2) cevap(st, ctx); else gec(st, ctx, 'bas', 2000); return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'dusun') gec(st, ctx, 'bas', 6000);
      else if (st.stage === 'bas') cevap(st, ctx);
      else if (st.stage === 'cevap' && st.ayni) { st.uc = B.uclu(st.seri % 3 === 0); gec(st, ctx, 'sec', 7000); }
      else if (st.stage === 'sec') diz(st, ctx, Math.floor(ctx.rnd() * 3));
      else if (st.r + 1 >= st.s.length) { st.over = true; st.deadline = 0; } else soru(st, ctx);
    },
    view: (st, pid) => ({ stage: st.stage, deadline: st.deadline, P: st.P, r: st.r, n: st.s.length, kim: st.kim, q: st.s[st.r].q, c: st.s[st.r].c, l: st.l, seri: st.seri, ayni: st.ayni, uc: st.uc, done: Object.keys(st.bas), bas: /dusun|bas/.test(st.stage) ? (pid in st.bas ? { [pid]: st.bas[pid] } : {}) : st.bas }),
    done: st => !!st.over,
    result: (st, ctx) => ({ winner: 'tie', rows: MP.ranking(ctx, {}).rows, P: st.P, l: st.l, bildi: st.bildi, sordu: st.sordu }),
  });

  if (!MP.pano) return; // sunucu: arayüz yok
  const esc = MP.esc, nm = (v, id) => (v.players.find(p => p.id === id) || {}).name || '?';

  MP.ui.podyum = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od kp-podyum od-podyum', center: `${P.DEFS}<div class="pd-j">${P.JURI.map((x, i) => `<div class="pd-jr" data-j="${i}">${x.y}<p><small>${x.n}</small><span></span></p></div>`).join('')}</div>` });
      const x = F.P[0], ts = new Set(); let v = null, r = 0, show = null, ev = 0, giy = null, wait = 0, tm = 0; const eski = ['', ''];
      const ben = () => v.g.P.indexOf(v.me), sahip = k => giy.findIndex(g => Object.values(g).includes(k)), par = i => Object.fromEntries(Object.entries(giy[i]).map(([y, k]) => [y, v.g.w[k]]));
      const after = (ms, f) => { const t = setTimeout(() => { ts.delete(t); f(); }, ms); ts.add(t); };
      function kur() {
        const g = v.g, i = ben(), sol = i < 0 ? 0 : i; r = g.r; eski[0] = eski[1] = ''; if (show) { show.remove(); show = null; }
        F.$('.pd-j').querySelectorAll('span').forEach((e, k) => { e.innerHTML = P.KURAL[g.j[k].k].t(g.j[k]); });
        x.b.innerHTML = `<div class="pd-w"><div class="pd-d">${Object.entries(P.YER).map(([t, n]) => `<div class="pd-k"><small>${n}</small>${g.w.map((p, k) => (p.t === t ? `<button type="button" class="pd-c" data-i="${k}" aria-label="${esc(P.ad(p))}">${P.ikon(p)}</button>` : '')).join('')}</div>`).join('')}</div><figure class="od-m"><div class="pd-m" data-m="${sol}"></div><figcaption>${i < 0 ? esc(nm(v, g.P[0])) : 'Sen'}</figcaption></figure><figure class="od-m od-r"><div class="pd-m" data-m="${1 - sol}"></div><figcaption>${esc(nm(v, g.P[1 - sol]))} <b>${(v.players.find(p => p.id === g.P[1 - sol]) || {}).score || 0}</b></figcaption></figure></div><button type="button" class="big pd-ok" disabled></button>`;
      }
      function ciz(yer) {
        const g = v.g, i = ben(); [0, 1].forEach(k => { const h = JSON.stringify(giy[k]); if (eski[k] === h) return; eski[k] = h; const e = x.b.querySelector(`[data-m="${k}"]`); e.innerHTML = P.manken(g.m[k], par(k)); if (yer && k === i) e.querySelectorAll(`[data-y="${yer}"]`).forEach(q => q.classList.add('yeni')); });
        const bitti = g.stage !== 'giy', kilit = i < 0 || g.kilit[i] || bitti;
        x.b.querySelectorAll('.pd-c').forEach(b => { const o = sahip(+b.dataset.i), rk = o >= 0 && o !== i; b.classList.toggle('ben', o >= 0 && o === i); b.classList.toggle('o', rk); b.classList.toggle('al', rk && i >= 0 && g.kap[i] > 0 && !g.kilit[1 - i] && !kilit); b.disabled = kilit || (rk && (!g.kap[i] || g.kilit[1 - i])); b.setAttribute('aria-pressed', o === i); });
        const ok = x.b.querySelector('.pd-ok'), e = i < 0 ? 0 : P.eksik(Object.values(par(i))); ok.hidden = i < 0; ok.disabled = kilit || e > 0; ok.textContent = i >= 0 && g.kilit[i] ? 'Rakibin bekleniyor' : e ? `${e} parça kaldı` : 'Hazırım'; x.r.classList.toggle('kilit', i >= 0 && g.kilit[i]);
      }
      MP.dokun(x.b, '.pd-c,.pd-ok', b => {
        const g = v.g, i = ben(); if (i < 0 || g.stage !== 'giy' || g.kilit[i]) return;
        if (b.classList.contains('pd-ok')) { b.disabled = true; return F.send(x, { t: 'hazir' }); }
        const k = +b.dataset.i, p = g.w[k], o = sahip(k), me = giy[i];
        // hemen giydir, sunucunun cevabı gelince onunkine uy
        if (o === i) delete me[p.t]; else { if (o >= 0) delete giy[o][p.t]; if (P.elbise(p)) delete me.alt; if (p.t === 'alt' && 'ust' in me && P.elbise(g.w[me.ust])) delete me.ust; me[p.t] = k; }
        F.st(x, o >= 0 && o !== i ? 'Kaptın!' : '', 'ok'); wait++; clearTimeout(tm); tm = setTimeout(() => { wait = 0; if (v && v.g.stage === 'giy') { giy = JSON.parse(JSON.stringify(v.g.giy)); ciz(); } }, 900); ciz(p.t); F.send(x, { t: 'sec', k, al: o !== i });
      });
      function defile() {
        const g = v.g, ad = g.P.map(p => nm(v, p)), t = g.sk.map(q => q.reduce((a, b) => a + b, 0)), left = Math.max(0, g.deadline - api.now()), gecen = GOSTERI - left; // yarıda katılan kaldığı yerden görür
        show = P.sahne(ad, g.m, [0, 1].map(par)); el.append(show); const q = s => show.querySelector(s), k = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1, son = v.players.map(p => p.score);
        [0, 1, 2].forEach(j => after(Math.max(0, 2500 + j * 1500 - gecen), () => P.puanAc(show, j, g.sk, ad)));
        after(Math.max(0, 7100 - gecen), () => { if (k >= 0) q(`.pd-y[data-s="${k}"]`).classList.add('w'); q('.pd-son').textContent = k < 0 ? 'Bu defile berabere!' : `Alkışlar ${ad[k]} için!`; F.sync(v, true, `${g.r}. defile / ${v.cfg.tur}`, ''); const b = q('.pd-dv'); if (ben() < 0) return; b.hidden = false; b.textContent = g.r < v.cfg.tur ? 'Sıradaki defile' : 'Sonuçları gör'; b.onclick = () => { b.disabled = true; b.textContent = 'Rakibin bekleniyor'; api.send({ t: 'gec' }); }; });
      }
      return {
        update(nv) {
          v = nv; const g = v.g, i = ben(); if (r !== g.r) { ts.forEach(clearTimeout); ts.clear(); wait = 0; kur(); }
          if (wait) wait--; if (!wait) { clearTimeout(tm); giy = JSON.parse(JSON.stringify(g.giy)); }
          ciz();
          if (g.ev && g.ev.id !== ev) { ev = g.ev.id; if (i >= 0 && g.ev.by !== v.me) { F.st(x, `${P.ad(g.w[g.ev.k])} kapıldı!`, 'no'); x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); } }
          if (g.stage === 'giy' && i >= 0 && g.kilit[1 - i] && !g.kilit[i]) F.st(x, 'Rakibin hazır, son saniyeler!', 'no');
          if (g.stage === 'giy') F.sync(v, true, `${g.r}. defile / ${v.cfg.tur}`, ''); F.clock.set(g.stage === 'giy' ? g.deadline : 0, v.cfg.sure * 1000);
          if (g.stage === 'show' && !show) { wait = 0; giy = JSON.parse(JSON.stringify(g.giy)); ciz(); defile(); }
        },
        destroy() { ts.forEach(clearTimeout); clearTimeout(tm); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v) + (v.result.eniyi ? P.gece(P.manken(v.result.eniyi.m, v.result.eniyi.g), nm(v, v.result.eniyi.p), v.result.eniyi.t) : ''),
  };

  MP.ui.bilek = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'od kp-bilek od-bilek', center: '<div class="bl-s od-b"><h2></h2><div class="bl-go" aria-live="assertive"></div><div class="bl-tel"></div></div>' }), x = F.P[0], goEl = F.$('.bl-go'); let v = null, key = '', raf = 0, boy = -1, sent = -1;
      const go = (t, c = '') => { if (goEl.textContent === String(t) && goEl.className === 'bl-go ' + c) return; goEl.className = 'bl-go ' + c; goEl.textContent = t; };
      const acik = () => v && x.id && sent !== v.g.r && !v.g.done.includes(v.me) && (v.g.stage === 'bas' || (v.g.stage === 'dusun' && api.now() >= v.g.deadline));
      const loop = () => { raf = requestAnimationFrame(loop); if (!v) return; const g = v.g; if (g.stage === 'dusun') { const s = Math.ceil((g.deadline - api.now()) / 1000); if (s <= 0) { go('BAS!', 'bas'); ac(); } else go(s <= 3 ? s : 'Düşünün', s <= 3 ? 'say' : ''); } };
      const ac = () => { if (acik()) x.b.querySelectorAll('.qz-c').forEach(b => { b.disabled = false; }); };
      raf = requestAnimationFrame(loop);
      MP.dokun(x.b, 'button', b => {
        if (b.dataset.b) { x.b.querySelectorAll('button').forEach(q => { q.disabled = true; }); return F.send(x, { t: 'boncuk', i: +b.dataset.b }); }
        if (!acik() || F.send(x, { t: 'bas', k: +b.dataset.k, r: v.g.r }) === false) return; sent = v.g.r; x.b.querySelectorAll('.qz-c').forEach(q => { q.disabled = true; }); b.classList.add('pick'); x.r.classList.add('done'); F.st(x, 'Bastın!');
      });
      function paint() {
        const g = v.g, i = g.P.indexOf(v.me), kim = g.P[g.kim], ben = i === g.kim;
        if (g.stage === 'dusun') { F.$('.bl-s h2').textContent = g.q.replace('{ad}', nm(v, kim)); x.r.classList.remove('done'); F.st(x, ''); x.b.innerHTML = i < 0 ? '' : `<p class="bl-rol">${ben ? 'Kendi cevabını seç' : `<b>${esc(nm(v, kim))}</b> ne der?`}</p>` + g.c.map((c, k) => `<button type="button" class="qz-c" data-k="${k}" disabled>${esc(c)}</button>`).join(''); }
        if (!x.b.innerHTML && i >= 0 && /bas|cevap/.test(g.stage)) x.b.innerHTML = g.c.map((c, k) => `<button type="button" class="qz-c" data-k="${k}" disabled>${esc(c)}</button>`).join(''); // yarıda dönen
        if (g.stage === 'bas') { F.$('.bl-s h2').textContent = g.q.replace('{ad}', nm(v, kim)); go('BAS!', 'bas'); ac(); }
        if (g.stage === 'cevap') {
          x.r.classList.remove('done'); F.st(x, ''); const bos = g.P.filter(p => !(p in g.bas)), b = g.bas[v.me], d = g.bas[kim];
          x.b.querySelectorAll('.qz-c').forEach((q, k) => { q.disabled = true; q.classList.remove('pick'); q.classList.add(g.ayni && k === b ? 'good' : k === d ? 'dogru' : k === b ? 'bad' : 'sol'); });
          go(g.ayni ? 'Aynı kafa!' : bos.length === 2 ? 'Kimse basmadı' : bos.length ? `${nm(v, bos[0])} geç kaldı` : 'Tutmadı', g.ayni ? 'ok' : 'no');
        }
        if (g.stage === 'sec') { const altin = g.seri % 3 === 0; go(altin ? 'Altın boncuk!' : ben ? 'Aynı kafa!' : 'Boncuğunu seç', 'ok'); x.b.innerHTML = i < 0 ? '' : ben ? `<p class="bl-rol"><b>${esc(nm(v, g.P[1 - g.kim]))}</b> boncuk seçiyor</p>` : `<p class="bl-rol">Bir boncuk seç</p><div class="bl-uc">${g.uc.map((q, k) => `<button type="button" data-b="${k}" aria-label="${B.AD[q.s]} boncuk"><svg viewBox="-27 -27 54 54" aria-hidden="true">${B.boncuk(q)}</svg></button>`).join('')}</div>`; }
        if (g.stage === 'ara') { go(''); x.b.innerHTML = ''; }
      }
      return {
        update(nv) {
          v = nv; const g = v.g, k = g.stage + g.r; if (boy !== g.l.length) { boy = g.l.length; F.$('.bl-tel').innerHTML = B.ip(g.n, g.l); }
          if (k !== key) { key = k; paint(); }
          F.sync(v, true, `${g.r + 1} / ${g.n}`, g.seri > 1 ? `${g.seri} kez üst üste` : '', p => (g.stage === 'bas' && g.done.includes(p.id) ? '<i class="sb-ok">bastı</i>' : '')); F.clock.set(/dusun|bas/.test(g.stage) ? g.deadline : 0, g.stage === 'dusun' ? v.cfg.dusun * 1000 : g.done.length ? 2000 : 6000); x.r.classList.toggle('on', v.me === g.P[g.kim]);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => (v.result.l.length ? B.bitis(v.result.P.map(p => nm(v, p)), v.result.l, v.result.bildi, v.result.sordu) : MP.resultHTML(v)),
    after(v, el) { const b = el.querySelector('[data-png]'); if (b) B.kaydetTusu(b, v.result.P.map(p => nm(v, p)), v.result.l); },
  };
})(globalThis);
