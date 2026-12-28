// Kasa Soygunu: iki kişilik akıl okuma. Hırsız beş kasadan birine girer, bekçi birinin önünde bekler; aynı kasayı seçerlerse para bekçinin.
// Tur: söz (hırsız "şuna gireceğim" der, doğru ya da yalan) → aynı ekranda 3-2-1 sayılır → seçim (ikisi aynı anda, gizli) → açılış. Her tur roller değişir.
// Kopya önlemi: kasalar iki oyuncuda farklı sırada durur, basılan kasa işaretlenmez; aynı ekranda biri basınca ötekine bir saniye kalır.
// Gizlilik: seçimler açılışa kadar kimseye gitmez. Kasalar değerleriyle bilinir (bir turda hepsi farklı).
(function (G) {
  const MP = G.MP, SAY = 3000, SON = 1000, AC = 6200;
  const PARA = [[10, 20, 30, 40, 50], [10, 15, 25, 40, 60], [20, 25, 30, 35, 50], [5, 10, 20, 45, 70], [15, 20, 30, 50, 55], [30, 35, 40, 45, 50], [10, 20, 25, 30, 80]];
  const SURE = { soz: 15000, sec: 15000, bas: 4000 };

  function tur(st, ctx) {
    const [h, b] = st.round % 2 ? [0, 1] : [1, 0], kat = st.round > st.n - 2 ? 2 : 1, once = st.para;
    let d; do d = Math.floor(ctx.rnd() * PARA.length); while (d === once); st.para = d;
    Object.assign(st, { stage: 'soz', h: ctx.players[h].id, b: ctx.players[b].id, kat, kasa: PARA[d].map(v => v * kat), soz: null, ans: {}, son: null, sira: {}, deadline: ctx.now + SURE.soz });
    const ilk = st.sira[st.h] = MP.shuffle(st.kasa, ctx.rnd); let l, t = 0; do l = MP.shuffle(st.kasa, ctx.rnd); while (l.some((v, i) => v === ilk[i]) && ++t < 80); st.sira[st.b] = l;
  }
  const secim = (st, ctx) => { const y = ctx.room.local; st.stage = 'sec'; st.ac = ctx.now + (y ? SAY : 0); st.deadline = st.ac + (y ? SURE.bas : SURE.sec); }; // ac: seçimin başladığı an
  function ac(st, ctx) {
    const { h, b } = st, v = st.ans[h], w = st.ans[b], H = st.stats[h], B = st.stats[b];
    const yaka = v != null && v === w, al = v == null ? 0 : v;
    if (st.soz != null && v != null) { H.soz++; if (st.soz !== v) H.yalan++; }
    if (yaka) { B.ok++; MP.addScore(ctx, b, al); } else if (al) { H.kac++; MP.addScore(ctx, h, al); }
    st.son = { yaka, al, kim: yaka ? b : al ? h : null }; st.stage = 'ac'; st.deadline = ctx.now + AC;
  }

  MP.def({
    id: 'kasa', title: 'Kasa Soygunu', min: 2, max: 2, teams: 'off',
    settings: { rounds: { def: 8, opts: [6, 8, 12] } },
    rules: cfg => [
      'Biriniz <b>hırsız</b>, biriniz <b>bekçi</b>. Her tur roller değişir.',
      'Hırsız önce hangi kasaya gireceğini <b>söyler</b>. İster doğruyu söyler, ister yalan.',
      'Sonra ikiniz de <b>aynı anda ve gizlice</b> bir kasa seçersiniz. Bastığın kasa görünmez, kasaların yeri ikinizde farklıdır.',
      `Bekçi aynı kasadaysa para <b>bekçinin</b>, değilse <b>hırsızın</b>. ${cfg.rounds} tur, son iki turda para iki katı.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, stats: {}, para: -1, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { soz: 0, yalan: 0, kac: 0 }); });
      tur(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (!st.stats[pid]) return { err: 'geçersiz' };
      if (a.t === 'soz') {
        if (st.stage !== 'soz' || pid !== st.h || !(a.v === 0 || st.kasa.includes(a.v))) return { err: 'geçersiz' };
        st.soz = a.v || null; secim(st, ctx); return { ok: true }; // 0: sessiz kaldı
      }
      if (a.t !== 'sec') return { err: 'geçersiz' };
      if (st.stage !== 'sec') return { err: 'Şimdi seçilmez' };
      if (ctx.now < st.ac - 60) return { err: 'Sayım bitmedi' };
      if (st.ans[pid] != null) return { err: 'Seçimini yaptın' };
      if (!st.kasa.includes(a.v)) return { err: 'geçersiz' };
      st.ans[pid] = a.v;
      if (ctx.players.every(p => st.ans[p.id] != null)) ac(st, ctx); else if (ctx.room.local) st.deadline = Math.min(st.deadline, ctx.now + SON);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'soz') return secim(st, ctx);
      if (st.stage === 'sec') return ac(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; tur(st, ctx);
    },
    view(st) {
      const v = { round: st.round, n: st.n, stage: st.stage, deadline: st.deadline, ac: st.ac || 0, h: st.h, b: st.b, kat: st.kat, kasa: st.kasa, sira: st.sira, soz: st.stage === 'soz' ? null : st.soz, done: Object.keys(st.ans) };
      if (st.stage === 'ac') Object.assign(v, { ans: st.ans, son: st.son });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.soz ? `${x.soz} sözün ${x.yalan} tanesi yalan` : 'Hiç söz vermedi'} · ${x.ok} yakalama`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  // Kasa kapağı; açık: içi altın dolu
  const kapi = (d, acik) => `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="88" rx="12" fill="#8c98a6"/><rect x="12" y="12" width="76" height="72" rx="7" fill="${acik ? '#0c1413' : '#5d6978'}"/>${acik
    ? `<path d="M18 80h64l-9-16H27zM30 62h40l-7-14H37z" fill="#ffc23d"/><path d="M27 64h46M37 48h26" stroke="#fff0cc" stroke-width="3"/>`
    : `<circle cx="50" cy="48" r="25" fill="#75828f" stroke="#3b4550" stroke-width="4"/><g class="ks-kol"><path d="M50 26v44M28 48h44" stroke="#dfe6ec" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="48" r="8" fill="#dfe6ec"/></g><path d="M12 30h7M12 66h7" stroke="#3b4550" stroke-width="7"/>`}<path d="M16 92v5M84 92v5" stroke="#5d6978" stroke-width="8" stroke-linecap="round"/><text x="50" y="${acik ? 40 : 54}" class="ks-d" text-anchor="middle">${acik ? d : ''}</text></svg>`;
  const HIR = '<svg class="ks-y" viewBox="0 0 60 60" aria-hidden="true"><path d="M8 58q0-20 22-20t22 20z" fill="currentColor"/><circle cx="30" cy="24" r="16" fill="#f3c9a0"/><path d="M13 21h34v9q-5 4-10 0l-7-3-7 3q-5 4-10 0z" fill="#10201d"/><circle cx="23" cy="26" r="2.600" fill="#fff"/><circle cx="37" cy="26" r="2.600" fill="#fff"/><path d="M12 18Q14 4 30 4t18 14z" fill="#10201d"/></svg>';
  const BEK = '<svg class="ks-y" viewBox="0 0 60 60" aria-hidden="true"><path d="M8 58q0-20 22-20t22 20z" fill="currentColor"/><path d="M26 40h8l3 9-7 6-7-6z" fill="#10201d"/><circle cx="30" cy="25" r="15" fill="#f3c9a0"/><circle cx="24" cy="26" r="2.400" fill="#10201d"/><circle cx="36" cy="26" r="2.400" fill="#10201d"/><path d="M11 18q3-14 19-14t19 14l-4 3H15z" fill="#27406b"/><path d="M12 19h36v4H12z" fill="#10201d"/><circle cx="30" cy="11" r="4" fill="#ffc23d"/></svg>';
  MP.ui.kasa = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-kasa', center: '<div class="pn-ask ks-q"><b></b><span></span></div><div class="ks-sahne"></div>' });
      const say = MP.sayac(el.firstElementChild, api.now); let v = null, im = '', raf = 0, acik = false;
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="ks-rol"></div><div class="ks-s"></div><button type="button" class="sbtn ks-sus" data-v="0">Söz verme</button>';
        x.R = x.b.children[0]; x.S = x.b.children[1]; x.sus = x.b.children[2]; x.bekle = '';
        MP.dokun(x.b, '[data-v]', b => {
          const g = v && v.g, n = +b.dataset.v; if (!g || !x.id) return;
          if (g.stage === 'soz' && x.id === g.h) { F.send(x, { t: 'soz', v: n }); return; }
          if (g.stage !== 'sec' || !n || api.now() < g.ac || g.done.includes(x.id) || x.bekle === 'r' + g.round) return;
          if (F.send(x, { t: 'sec', v: n }) === false) return; x.bekle = 'r' + g.round; paint(x); // bütün kasalar birlikte kapanır
        });
      });
      const nm = id => MP.esc((v.players.find(p => p.id === id) || {}).name || '?');
      function paint(x) {
        const g = v.g, hir = x.id === g.h, ac = g.stage === 'ac', soz = g.stage === 'soz', kilit = g.stage === 'sec' && (g.done.includes(x.id) || x.bekle === 'r' + g.round), say3 = g.stage === 'sec' && api.now() < g.ac;
        x.r.classList.toggle('done', kilit); x.r.classList.toggle('on', soz ? hir : ac && g.son.kim === x.id);
        const rol = `${hir ? HIR : BEK}<b>${hir ? 'Hırsızsın' : 'Bekçisin'}</b>`; if (x.rol !== rol) { x.rol = rol; x.R.innerHTML = rol; }
        x.sus.hidden = !(soz && hir); x.S.classList.toggle('kapali', kilit || say3 || (soz && !hir));
        const im2 = g.round + '|' + x.id; if (x.im !== im2) { x.im = im2; x.S.innerHTML = g.sira[x.id].map(n => `<button type="button" class="ks-b" data-v="${n}">${n}</button>`).join(''); }
        [...x.S.children].forEach((b, i) => { const n = g.sira[x.id][i]; b.disabled = kilit || say3 || ac || (soz && !hir); b.className = 'ks-b' + (!ac ? '' : g.ans[x.id] === n ? ' benim' : ' sonuk'); });
        if (ac) { const k = g.son.kim === x.id; return F.st(x, k ? `${hir ? 'Kaçtın' : 'Yakaladın'}! +${g.son.al}` : g.ans[x.id] == null ? 'Seçmedin' : hir ? (g.son.yaka ? 'Yakalandın' : '') : 'Kaçırdın', k ? 'ok' : 'no'); }
        F.st(x, soz ? (hir ? 'Hangisine gireceğini söyle: doğru ya da yalan' : 'Hırsız düşünüyor') : kilit ? 'Seçimin kilitlendi' : say3 ? 'Hazır ol, birlikte basın' : hir ? 'Şimdi gerçekten gireceğin kasa' : 'Hangisinde bekleyeceksin?');
      }
      function sahne() {
        const g = v.g, ac = g.stage === 'ac', k = g.round + g.stage; if (k === im) return; im = k;
        F.$('.ks-sahne').innerHTML = g.kasa.map((n, i) => {
          const h = ac && g.ans[g.h] === n, b = ac && g.ans[g.b] === n;
          return `<div class="ks-k${h ? ' acik' : ''}${g.soz === n ? ' soz' : ''}" style="--i:${i}">${g.soz === n ? '<em>söz</em>' : ''}${kapi(n, h)}<b>${n}</b><span class="ks-kim">${h ? `<i data-s="${sira(g.h)}">${HIR}</i>` : ''}${b ? `<i data-s="${sira(g.b)}">${BEK}</i>` : ''}</span></div>`;
        }).join('');
      }
      const sira = id => Math.max(0, v.players.filter(p => !p.spec).findIndex(p => p.id === id)) % 2;
      const baslik = () => {
        const g = v.g, h = nm(g.h), b = nm(g.b), s = g.soz ? `“${g.soz} yazan kasaya gireceğim”` : `${h} söz vermedi`;
        if (g.stage === 'soz') return [`${h} soyuyor`, `${b} kasaları koruyor`];
        if (g.stage === 'sec') return [s, g.soz ? 'Doğru mu, yalan mı?' : 'Ne düşünüyor acaba?'];
        const x = g.ans[g.h], dogru = g.soz && x != null ? (g.soz === x ? 'Doğru söylemişti.' : 'Yalan söylemişti!') : '';
        return x == null ? [`${h} hiçbirine girmedi`, 'Para yerinde kaldı'] : g.son.yaka ? ['Yakalandı!', `${dogru} ${g.son.al} altını ${b} kurtardı`.trim()] : ['Kaçtı!', `${dogru} ${g.son.al} altını ${h} kaptı`.trim()];
      };
      const loop = () => { raf = requestAnimationFrame(loop); if (!v || v.g.stage !== 'sec') return; const a = api.now() >= v.g.ac; if (a !== acik) { acik = a; F.P.forEach(x => x.id && paint(x)); F.clock.set(a ? v.g.deadline : 0, v.g.deadline - v.g.ac); } };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g; acik = api.now() >= g.ac;
          F.sync(v, true, `Tur ${g.round} / ${g.n}`, g.kat > 1 ? 'Para iki katı' : '', p => (p.id === g.h ? '<i class="sb-p">hırsız</i>' : p.id === g.b ? '<i class="sb-p">bekçi</i>' : ''));
          say.set(g.stage === 'sec' && F.local ? g.ac : 0); F.clock.set(g.stage === 'sec' && !acik ? 0 : g.deadline, g.stage === 'ac' ? AC : g.stage === 'soz' ? SURE.soz : F.local ? SURE.bas : SURE.sec);
          const [a, b] = baslik(); F.$('.ks-q b').innerHTML = a; F.$('.ks-q span').innerHTML = b; F.$('.ks-q').dataset.a = g.stage === 'ac' ? (g.son.yaka ? 'yaka' : 'kac') : g.stage;
          sahne(); F.P.forEach(x => { if (x.id) paint(x); });
        },
        destroy() { cancelAnimationFrame(raf); say.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
