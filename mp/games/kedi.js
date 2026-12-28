// Kedi Uyurken: basılı tuttukça balık çalarsın, bıraktıkça balıklar senin olur. Kedi uyanırken eli tezgâhta olan sepetini kaybeder.
// Balık gittikçe hızlı birikir (say): çok bekleyen çok alır ama riski büyüktür. Uyanmadan hemen önce kulağı oynar; bazen oynar ve uyanmaz.
// Gizlilik: kedinin ne zaman uyanacağı ve kulak oynamasının gerçek olup olmadığı görünüme konmaz.
(function (G) {
  const MP = G.MP, TOLERANS = 380, SOLO = 60; // TOLERANS: gözünü açtıktan sonra eli çekmek için kalan süre (internet gecikmesi dahil)
  const say = ms => { const t = Math.max(0, ms) / 1000; return Math.min(60, Math.floor(2.4 * t + 0.95 * t * t)); };
  const ara = (r, a, b) => a + Math.floor(r() * (b - a));
  MP.kedi = { say, TOLERANS };
  const kur = (st, ctx, kedi, ms) => { st.kedi = kedi; st.sonra = ctx.now + ms; st.deadline = Math.min(st.bit, st.sonra); };
  const uyu = (st, ctx) => kur(st, ctx, 'uyku', ara(ctx.rnd, 1300, 5200));
  function al(st, ctx, id, n) { const p = st.P[id]; p.bas = 0; p.son = { id: ++st.n, n, t: 'al' }; if (n) { MP.addScore(ctx, id, n); const s = st.stats[id]; s.en = Math.max(s.en, n); } if (!st.tek && ctx.room.find(id).score >= ctx.cfg.hedef) { st.kim = id; bitir(st, ctx); } }
  function bitir(st, ctx) { st.stage = 'son'; st.deadline = ctx.now + 2600; Object.values(st.P).forEach(p => { p.bas = 0; }); }

  MP.def({
    id: 'kedi', title: 'Kedi Uyurken', min: 1, max: 8, yerel: 2, tek: true, teams: 'off',
    settings: { hedef: { label: 'Kaç balık kazandırır', def: 100, opts: [60, 100, 150], fmt: v => v + ' balık' } },
    rules: cfg => [
      'Kedi uyurken <b>basılı tut</b>. Ne kadar uzun tutarsan balıklar o kadar hızlı birikir.',
      'Parmağını <b>bırakınca</b> sepetteki balıklar senin olur.',
      'Kulağı oynarsa <b>uyanabilir</b>. Uyandığında basılı tutan, sepetindeki bütün balıkları kaybeder.',
      `${cfg.hedef} balığa ilk ulaşan kazanır.`, `Tek başına: ${SOLO} saniyede en çok balığı topla.`,
    ],
    init(ctx) {
      const st = { stage: 'hazir', tek: ctx.players.length === 1, kedi: 'uyku', P: {}, stats: {}, n: 0, kim: null, deadline: ctx.now + 3000 };
      ctx.players.forEach(p => { st.P[p.id] = { bas: 0, son: null }; st.stats[p.id] = Object.assign(MP.stat0(), { en: 0, yak: 0 }); }); return st;
    },
    act(st, ctx, pid, a) {
      const p = st.P[pid]; if (!p || !['bas', 'birak'].includes(a.t)) return { err: 'geçersiz' };
      if (st.stage !== 'play') return st.stage === 'son' ? { ok: true } : { err: 'Başlamadı' };
      if (a.t === 'bas') { if (st.kedi === 'uyan') return { err: 'Kedi uyanık, bekle' }; if (!p.bas) p.bas = ctx.now; return { ok: true }; }
      if (p.bas) al(st, ctx, pid, say(ctx.now - p.bas)); return { ok: true }; // yakalandıktan sonra gelen bırakma sayılmaz
    },
    tick(st, ctx) {
      if (st.stage === 'hazir') { st.stage = 'play'; st.bit = ctx.now + (st.tek ? SOLO : 180) * 1000; st.yak = false; return uyu(st, ctx); }
      if (st.stage === 'son') { st.over = true; st.deadline = 0; return; }
      if (ctx.now >= st.bit) { Object.keys(st.P).forEach(id => { if (st.stage === 'play' && st.P[id].bas) al(st, ctx, id, say(ctx.now - st.P[id].bas)); }); if (st.stage === 'play') bitir(st, ctx); return; }
      if (st.kedi === 'uyku') { st.gercek = ctx.rnd() < .62; return kur(st, ctx, 'kipir', ara(ctx.rnd, 320, 1000)); }
      if (st.kedi === 'kipir') { if (!st.gercek) return uyu(st, ctx); st.yak = false; return kur(st, ctx, 'uyan', TOLERANS); }
      if (!st.yak) { // göz açık ve süre doldu: eli tezgâhta olan yakalanır
        st.yak = true; Object.keys(st.P).forEach(id => { const p = st.P[id]; if (p.bas) { p.son = { id: ++st.n, n: say(ctx.now - TOLERANS - p.bas), t: 'yak' }; p.bas = 0; st.stats[id].yak++; } }); return kur(st, ctx, 'uyan', ara(ctx.rnd, 1300, 2300));
      }
      uyu(st, ctx);
    },
    view: st => ({ stage: st.stage, tek: st.tek, kedi: st.kedi, bit: st.stage === 'play' ? st.bit : st.stage === 'hazir' ? st.deadline : 0, P: st.P, kim: st.kim }),
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { const s = st.stats[x.id]; x.alt = `Tek seferde en çok ${s.en} · ${s.yak} kez yakalandı`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- ekran ---------------- */
  const KEDI = `<svg class="kd-k" viewBox="0 0 420 300" aria-hidden="true">
    <path d="M10 262h400v28q0 8-8 8H18q-8 0-8-8z" fill="#8a5a2c"/><path d="M10 252h400v18H10z" fill="#c98a4b"/>
    <g class="kd-kuy"><path d="M330 236q66 8 62-46-2-30-28-28" fill="none" stroke="#e8842f" stroke-width="30" stroke-linecap="round"/><path d="M366 163q-6-2-10 0" stroke="#fff0cc" stroke-width="30" stroke-linecap="round"/></g>
    <path d="M118 254q-16-96 92-118 118-18 142 62 8 34-8 56z" fill="#ff9d4d"/><path d="M226 134l10 44M264 134l4 46M300 146l-4 42" stroke="#c9631c" stroke-width="13" stroke-linecap="round"/>
    <g class="kd-b"><g class="kd-kl"><path d="M66 122L56 44l58 40z" fill="#ff9d4d"/><path d="M74 106l-5-38 28 20z" fill="#ffc9b0"/></g><g class="kd-kr"><path d="M200 122l12-78-58 40z" fill="#ff9d4d"/><path d="M192 106l6-38-28 20z" fill="#ffc9b0"/></g>
      <path d="M134 72q84 2 88 82 0 78-88 80-88-2-88-80 4-80 88-82z" fill="#ff9d4d"/><path d="M134 74v34M110 80l6 28M158 80l-6 28" stroke="#c9631c" stroke-width="11" stroke-linecap="round"/>
      <ellipse cx="134" cy="196" rx="44" ry="31" fill="#fff0cc"/><path d="M122 176h24l-12 13z" fill="#e0567a"/><path d="M134 189v10m0 0q-12 14-22 4m22-4q12 14 22 4" fill="none" stroke="#7a3a12" stroke-width="5" stroke-linecap="round"/><path d="M84 188l-44-8M84 200l-44 6M184 188l44-8M184 200l44 6" stroke="#fff0cc" stroke-width="4" stroke-linecap="round"/>
      <g class="kd-kap"><path d="M78 150q18 17 36 0M154 150q18 17 36 0" fill="none" stroke="#7a3a12" stroke-width="8" stroke-linecap="round"/></g>
      <g class="kd-ac"><circle cx="96" cy="148" r="25" fill="#f4ff9c"/><circle cx="172" cy="148" r="25" fill="#f4ff9c"/><ellipse cx="96" cy="148" rx="8" ry="20" fill="#10201d"/><ellipse cx="172" cy="148" rx="8" ry="20" fill="#10201d"/><path d="M66 118l42 12M202 118l-42 12" stroke="#7a3a12" stroke-width="10" stroke-linecap="round"/></g></g>
    <path d="M96 254q-6-34 22-34t24 34zM166 254q-6-34 22-34t24 34z" fill="#ffb676"/>
    <g class="kd-z" font-family="Georgia,serif" font-weight="900" fill="#fff0cc"><text x="238" y="104" font-size="36">z</text><text x="266" y="80" font-size="46">z</text><text x="302" y="58" font-size="58">Z</text></g></svg>`;
  const BALIK = (i, n) => { const r = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 9173.3; return s - Math.floor(s); }, k = Math.floor(i / 6), x = 44 + (i % 6) * 25 + (k % 2) * 12 + r(i, 1) * 6, y = 158 - k * 15 - r(i, 2) * 6, c = ['#8fd3ff', '#6fb8f2', '#b7e6ff', '#ffb38a'][Math.floor(r(i, 3) * 4)]; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(r(i, 4) * 50 - 25)})" class="${i === n - 1 ? 'yeni' : ''}"><path d="M-17 0q15-15 28 0l10-8v16l-10-8q-13 15-28 0z" fill="${c}" stroke="#10201d" stroke-width="2"/><circle cx="-9" cy="-2" r="2.200" fill="#10201d"/></g>`; };
  MP.ui.kedi = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'yn pn-kedi', center: `<div class="kd-s" data-k="uyku">${KEDI}</div><div class="pn-ask kd-q"><b></b><span></span></div>` }), say3 = MP.sayac(el.firstElementChild, api.now); let v = null, raf = 0, ip = false;
      F.P.forEach(x => {
        x.b.innerHTML = '<button type="button" class="kd-a" aria-label="Basılı tut"><b class="kd-n">0</b><svg class="kd-sp" viewBox="0 0 220 220" aria-hidden="true"><g class="kd-bl"></g><path d="M20 160h180l-18 50q-3 8-12 8H50q-9 0-12-8z" fill="#c98a4b"/><path d="M14 154h192v14H14z" fill="#8a5a2c"/><path d="M36 184h148M44 200h132" stroke="#8a5a2c" stroke-width="5"/></svg><span class="kd-t">BASILI TUT</span></button><div class="bk-yaz" aria-live="polite"></div><div class="kd-pati" hidden><svg viewBox="0 0 120 200" aria-hidden="true"><path d="M26 0h68v120q14 12 14 34 0 42-48 42T12 154q0-22 14-34z" fill="#ff9d4d" stroke="#7a3a12" stroke-width="5"/><ellipse cx="60" cy="164" rx="19" ry="15" fill="#ffc9b0"/><circle cx="32" cy="142" r="9" fill="#ffc9b0"/><circle cx="52" cy="132" r="9" fill="#ffc9b0"/><circle cx="72" cy="132" r="9" fill="#ffc9b0"/><circle cx="91" cy="142" r="9" fill="#ffc9b0"/></svg></div>';
        const a = x.b.querySelector('.kd-a'); Object.assign(x, { a, no: a.querySelector('.kd-n'), bl: a.querySelector('.kd-bl'), yz: x.b.querySelector('.bk-yaz'), pa: x.b.querySelector('.kd-pati'), bas: 0, pid: null, evs: 0, gos: -1 });
        x.dok = () => { if (!v || v.g.stage !== 'play' || x.bas) return; if (v.g.kedi === 'uyan') { F.st(x, 'Kedi uyanık, bekle', 'no'); return; } if (F.send(x, { t: 'bas' }) === false) return; x.bas = performance.now(); x.gon = 0; };
        x.kal = () => { if (!x.bas) return; x.bas = 0; x.pid = null; x.gon = performance.now(); F.send(x, { t: 'birak' }); };
        a.addEventListener('pointerdown', e => { if ((e.button && e.pointerType === 'mouse') || x.pid !== null) return; e.preventDefault(); x.pid = e.pointerId; try { a.setPointerCapture(e.pointerId); } catch (q) {} x.dok(); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => a.addEventListener(t, e => { if (e.pointerId !== x.pid) return; x.pid = null; x.kal(); })); a.addEventListener('contextmenu', e => e.preventDefault());
      });
      // Klavye: tek oyuncuda boşluk; aynı ekranda A ve L
      const kim = e => (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],.dlg') ? null : F.local ? { a: F.P[0], l: F.P[1] }[e.key.toLowerCase()] : e.key === ' ' ? F.P[0] : null);
      const ke = e => { const x = kim(e); if (x) { e.preventDefault(); if (!e.repeat) x.dok(); } }, ku = e => { const x = kim(e); if (x) x.kal(); }, gizli = () => { if (document.hidden) F.P.forEach(x => x.kal()); };
      document.addEventListener('keydown', ke); document.addEventListener('keyup', ku); document.addEventListener('visibilitychange', gizli); addEventListener('blur', gizli);
      const loop = () => {
        raf = requestAnimationFrame(loop); if (!v) return;
        F.P.forEach(x => { if (!x.id) return; const n = x.bas ? say(performance.now() - x.bas) : 0; if (n !== x.gos) { x.gos = n; x.no.textContent = n; const k = Math.min(30, n); x.bl.innerHTML = Array.from({ length: k }, (_, i) => BALIK(i, k)).join(''); } x.a.classList.toggle('tut', !!x.bas); });
      };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, ps = v.players.filter(p => !p.spec); F.sync(v, true, '', '', p => (g.P[p.id] && g.P[p.id].bas ? '<i class="sb-ok">çalıyor</i>' : '')); say3.set(g.stage === 'hazir' ? g.bit : 0); F.clock.set(g.stage === 'play' ? g.bit : 0, (g.tek ? SOLO : 180) * 1000);
          el.firstElementChild.classList.toggle('sursuz', !g.tek); const s = F.$('.kd-s'); if (s.dataset.k !== g.kedi) s.dataset.k = g.kedi; el.firstElementChild.dataset.kedi = g.stage === 'play' ? g.kedi : 'uyku';
          const b = F.$('.kd-q b'), t = F.$('.kd-q span'), kz = g.kim && ps.find(p => p.id === g.kim);
          b.textContent = g.stage === 'son' ? (kz ? `${kz.name} doydu!` : 'Süre doldu') : g.kedi === 'uyan' ? 'UYANDI!' : g.kedi === 'kipir' ? 'Kulağı oynadı!' : 'Kedi uyuyor';
          t.textContent = g.stage === 'son' ? '' : g.kedi === 'uyan' ? 'Tekrar uyumasını bekle' : g.kedi === 'kipir' ? 'Uyanabilir, dikkat' : g.tek ? 'Basılı tut, balık topla' : `${v.cfg.hedef} balığa ilk ulaşan kazanır`;
          F.P.forEach(x => {
            const p = x.id && g.P[x.id]; if (!p) return; x.a.querySelector('.kd-t').textContent = g.stage !== 'play' ? 'HAZIR OL' : g.kedi === 'uyan' ? 'BEKLE' : p.bas ? 'BIRAKINCA SENİN' : 'BASILI TUT';
            if (p.son && p.son.id !== x.evs) { const ilk = !x.evs && performance.now() < 0; x.evs = p.son.id; if (!ilk && (p.son.n || p.son.t === 'yak')) { const y = p.son.t === 'yak'; x.yz.innerHTML = `<b class="${y ? 'kotu' : ''}">${y ? (p.son.n ? `−${p.son.n} balık` : 'Yakalandın!') : `+${p.son.n}`}</b>`; if (y) { x.bas = 0; x.pid = null; x.pa.hidden = true; void x.pa.offsetWidth; x.pa.hidden = false; setTimeout(() => { x.pa.hidden = true; }, 1000); x.r.classList.remove('sars'); void x.r.offsetWidth; x.r.classList.add('sars'); } } }
            if (g.stage !== 'play') x.bas = 0;
            F.st(x, g.stage !== 'play' ? '' : g.kedi === 'uyan' ? '' : g.kedi === 'kipir' && p.bas ? 'Bırakacak mısın?' : '', '');
          });
          if (g.stage === 'play' && !ip) { ip = true; F.P.forEach(x => { if (x.id) MP.elIp(x.b, 'bas', 'Basılı tut'); }); }
        },
        destroy() { cancelAnimationFrame(raf); document.removeEventListener('keydown', ke); document.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', gizli); removeEventListener('blur', gizli); say3.stop(); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
