// 60 Saniye: bir kategori (kulüp ya da milli takım) ve süre. Herkes aynı anda uyan futbolcuları yazar; her geçerli cevap 100 puan.
// Cevap havuzu ortak: biri söylediyse başkası (ve kendisi) bir daha kullanamaz. Kategoriler futbolcu veritabanından (PDB) üretilir,
// zorluk kategorideki bilinen futbolcu sayısıdır (kolay: çok cevap var). Doğrulama sunucuda.
(function (G) {
  const MP = G.MP, R = MP.R, PDB = G.PDB, esc = MP.esc;
  const MIN = { kolay: 25, orta: 12, zor: 6 };
  const fits = (p, c) => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v);
  function cats(level) {
    const nat = new Map(); PDB.all.forEach(p => p.nat && nat.set(p.nat, (nat.get(p.nat) || 0) + 1));
    const m = MIN[level] || MIN.orta, hi = level === 'kolay' ? 1e9 : level === 'orta' ? 40 : 18;
    return [...PDB.pop].filter(([, n]) => n >= m && n < hi).map(([v]) => ({ t: 'club', v })).concat([...nat].filter(([, n]) => n >= m && n < hi).map(([v]) => ({ t: 'nat', v })));
  }
  function deal(st, ctx) {
    const pool = cats(ctx.cfg.level).filter(c => !st.used.includes(c.t + c.v));
    const c = MP.pickOne(pool.length ? pool : cats('orta'), ctx.rnd);
    st.used.push(c.t + c.v);
    Object.assign(st, { cat: c, found: [], got: {}, stage: 'play', deadline: ctx.now + ctx.cfg.time * 1000, turn: null, clock: null });
    // Aynı ekranda tek klavye var: satranç saati. Herkesin kendi süresi olur, her turda başka biri başlar.
    if (ctx.room && ctx.room.local && ctx.players.length > 1) {
      st.clock = {}; ctx.players.forEach(p => { st.clock[p.id] = ctx.cfg.time * 1000; });
      st.turn = ctx.players[(st.round - 1) % ctx.players.length].id; st.since = ctx.now;
    }
  }
  // Sıradaki, süresi bitmemiş oyuncu; kimse kalmadıysa tur biter
  function turn(st, ctx, from) {
    const ids = ctx.players.map(p => p.id), at = ids.indexOf(from);
    for (let k = 1; k <= ids.length; k++) { const p = ids[(at + k) % ids.length]; if (st.clock[p] > 0) { st.turn = p; st.since = ctx.now; st.deadline = ctx.now + st.clock[p]; return; } }
    st.turn = null; st.stage = 'rev'; st.deadline = ctx.now + 7000;
  }
  MP.def({
    id: 'altmis', title: '60 Saniye', min: 1, max: MP.MAXP, teams: 'off',
    settings: { rounds: { def: 3, opts: [1, 3, 5] }, time: { def: 60, opts: [30, 45, 60, 90] }, level: { def: 'kolay' }, reveal: { def: true } },
    rules: cfg => [
      'Ekrana bir kulüp ya da milli takım gelir. O formayı giymiş <b>olabildiğince çok futbolcu</b> yaz.',
      `Her geçerli cevap <b>100</b> puan. Bir futbolcu bir kez sayılır: önce yazan alır. Yanlışın cezası yok. Süre: <b>${cfg.time} sn</b>.`,
      `${cfg.rounds} tur.` + (cfg.reveal ? ' Tur sonunda kimsenin bulamadığı futbolculardan örnekler gösterilir.' : ''),
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      deal(st, ctx);
      return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'say') return { err: 'geçersiz' };
      if (!st.stats[pid] || !ctx.players.some(p => p.id === pid)) return { err: 'Bu oyunda oyuncu değilsin' };
      if (st.stage !== 'play') return { err: 'Süre bitti' };
      if (st.turn && st.turn !== pid) return { err: 'Sıra rakibinde' };
      const name = String(a.name || '').slice(0, 40).trim();
      if (!name) return { err: 'Futbolcu yaz' };
      const cands = PDB.resolve(name), taken = new Set(st.found.map(f => f.name));
      const fit = cands.find(p => fits(p, st.cat) && !taken.has(p.name));
      let r, shown;
      if (fit) { r = R.OK; shown = fit.name; st.found.push({ name: fit.name, pid }); st.got[pid] = (st.got[pid] || 0) + 1; MP.addScore(ctx, pid, 100); }
      else if (cands.some(p => fits(p, st.cat))) { r = R.BAD; shown = cands.find(p => fits(p, st.cat)).name + ' zaten söylendi'; }
      else { r = cands.length ? R.NO : R.BAD; shown = cands.length ? cands[0].name + ' uymuyor' : 'Futbolcu bulunamadı'; }
      MP.tally(st, pid, r);
      MP.evt(st, { pid, r, shown });
      if (st.turn) { // doğru: sıra geçer. yanlış: 2 sn ceza, süre kaldıysa devam
        st.clock[pid] = Math.max(0, st.clock[pid] - (ctx.now - st.since) - (r === R.OK ? 0 : 2000));
        if (r === R.OK || !st.clock[pid]) turn(st, ctx, pid); else { st.since = ctx.now; st.deadline = ctx.now + st.clock[pid]; }
      }
      return { ok: true, r };
    },
    tick(st, ctx) {
      if (st.stage === 'play' && st.turn) { st.clock[st.turn] = 0; turn(st, ctx, st.turn); return; }
      if (st.stage === 'play') { st.stage = 'rev'; st.deadline = ctx.now + 7000; return; }
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; deal(st, ctx);
    },
    view(st, pid, ctx) {
      const v = { round: st.round, n: st.n, cat: st.cat, found: st.found, got: st.got, stage: st.stage, deadline: st.deadline, ev: st.ev, turn: st.turn || null, clock: st.clock || null, since: st.since || 0 };
      if (st.stage === 'rev' && ctx.cfg.reveal) { const t = new Set(st.found.map(f => f.name)); v.missed = PDB.all.filter(p => fits(p, st.cat) && !t.has(p.name)).slice(0, 12).map(p => p.name); }
      return v;
    },
    done: st => !!st.over,
    result: (st, ctx) => MP.ranking(ctx, st.stats),
  });

  if (!MP.whoPick) return;
  const pic = c => { const src = typeof FDB !== 'undefined' ? (c.t === 'club' ? FDB.crest(c.v) : FDB.flag(c.v)) : ''; return src ? `<img src="${src}" alt="" draggable="false">` : ''; };
  MP.pic = pic;
  MP.ui.altmis = {
    mount(el, api) {
      const local = api.role === 'local', display = api.role === 'display';
      el.innerHTML = `<div class="qz qz-60" data-role="${api.role}">
        <div class="qz-hud"><span class="qz-no"></span><div class="mp-clock lg" id="s60-clock"><b>–</b></div><span class="qz-tag"></span></div>
        <div class="qz-main"><div class="qz-stage"><div class="s60-cat"></div>
            ${display ? '' : `<form class="qz-tx" autocomplete="off"><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Futbolcu" placeholder="Futbolcu yaz, Enter"></div><button class="big" type="submit">Ekle</button></form>`}
            <ul class="s60-found" aria-live="polite"></ul><div class="qz-rev" hidden></div></div>
          <div class="qz-side">${local ? '<div class="qz-who"></div>' : ''}<ol class="qz-sb"></ol></div></div></div>`;
      const $ = s => el.querySelector(s), clock = MP.clock($('#s60-clock'), api.now);
      let v = null, key = '', lastEv = 0;
      // tek ekranda seçili oyuncu kalıcı: aynı kişi art arda yazmaya devam eder
      const who = local ? MP.whoPick($('.qz-who'), () => paint()) : null;
      const f = $('.qz-tx'), input = f && f.querySelector('input');
      const say = n => { if (!n) return; const pid = local ? who.cur : v.me; if (!pid) return api.toast('Önce kim yazıyor seç', 'bad'); api.send(Object.assign({ t: 'say', name: n }, local ? { as: pid } : {})); ac.clear(); input.focus(); };
      const ac = f ? MP.ac(input, { submit: say, exclude: () => new Set(v ? v.g.found.map(x => x.name) : []) }) : null;
      if (f) f.onsubmit = e => { e.preventDefault(); say(input.value.trim()); };
      function paint() {
        const g = v.g, P = new Map(v.players.map(p => [p.id, p])), play = g.stage === 'play';
        $('.qz-no').textContent = `Tur ${g.round} / ${g.n}`;
        $('.qz-tag').textContent = `${g.found.length} futbolcu bulundu`;
        clock.set(g.deadline, play ? v.cfg.time * 1000 : 7000);
        const k = g.round + g.cat.v;
        if (k !== key) { key = k; $('.s60-cat').innerHTML = `${pic(g.cat)}<div><span class="mp-k">${g.cat.t === 'club' ? 'Kulüp' : 'Milli takım'}</span><b>${esc(g.cat.v)}</b><small>formasını giymiş futbolcular</small></div>`; }
        if (who) who.set(v, id => play && (!g.turn || g.turn === id));
        if (f) {
          const ok = play && (!local || !!who.cur);
          const was = !input.disabled;
          input.disabled = !ok; f.querySelector('button').disabled = !ok;
          input.placeholder = !play ? 'Süre bitti' : ok ? 'Futbolcu yaz, Enter' : 'Önce kim yazıyor seç';
          if (ok && !was) setTimeout(() => input.focus(), 0);
        }
        $('.s60-found').innerHTML = g.found.slice().reverse().map(x => `<li><span class="mp-av">${esc((P.get(x.pid) || {}).av || '')}</span>${esc(x.name)}</li>`).join('');
        const rv = $('.qz-rev'); rv.hidden = play;
        if (!play) rv.innerHTML = `<div class="qz-sol"><span class="mp-k">Süre bitti</span><b>${g.found.length} futbolcu bulundu</b>${g.missed && g.missed.length ? `<p class="s60-miss">Kimsenin yazmadığı: ${g.missed.map(esc).join(', ')}</p>` : ''}</div>`;
        $('.qz-sb').innerHTML = MP.scoreboard(v, p => `<i class="sb-p">${g.got[p.id] || 0}</i>`);
        if (g.ev && g.ev.id !== lastEv) {
          lastEv = g.ev.id; const e = g.ev;
          if (local || e.pid === v.me) api.toast(`${local ? (P.get(e.pid) || {}).name + ': ' : ''}${e.r === R.OK ? '✓ ' + e.shown + ' +100' : '✗ ' + e.shown}`, e.r === R.OK ? 'good' : 'bad');
        }
      }
      return { update(nv) { v = nv; paint(); }, destroy() { clock.stop(); } };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
