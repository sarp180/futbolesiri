// En İyi 11: bir kategori (kulüp ya da milli takım) gelir; herkes dizilişini seçip o formayı giymiş 11 futbolcuyla kadrosunu kurar.
// Kadrolar bitince yan yana açılır. Puanlama (ayar):
//   nadir — kimsenin seçmediği futbolcu 100, iki kişinin seçtiği 50, üç kişinin 33… (herkesin aklına geleni değil, iyi bileni ödüllendirir)
//   oy    — herkes kendisi dışındaki en iyi kadroya oy verir, her oy 300 (en az 3 oyuncu; daha azsa nadirlik puanı).
// Mevkiler veritabanında olmadığından diziliş görünümdür; kabul edilen her futbolcu kategoriye uymalı (sunucu denetler).
(function (G) {
  const MP = G.MP, R = MP.R, PDB = G.PDB, esc = MP.esc;
  const FORM = { '4-3-3': [1, 4, 3, 3], '4-4-2': [1, 4, 4, 2], '3-5-2': [1, 3, 5, 2], '4-2-3-1': [1, 4, 2, 3, 1] };
  const MIN = { kolay: 40, orta: 25, zor: 14 };
  const VOTE = 45000, REV = 9000;
  const fits = (p, c) => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v);
  function cats(level) {
    const nat = new Map(); PDB.all.forEach(p => p.nat && nat.set(p.nat, (nat.get(p.nat) || 0) + 1));
    const m = MIN[level] || MIN.orta;
    return [...PDB.pop].filter(([, n]) => n >= m).map(([v]) => ({ t: 'club', v })).concat([...nat].filter(([, n]) => n >= m).map(([v]) => ({ t: 'nat', v })));
  }
  function deal(st, ctx) {
    const pool = cats(ctx.cfg.level).filter(c => !st.used.includes(c.v));
    const c = MP.pickOne(pool.length ? pool : cats('zor'), ctx.rnd);
    st.used.push(c.v);
    Object.assign(st, { cat: c, stage: 'build', squads: {}, votes: {}, got: {}, pp: {}, deadline: ctx.now + ctx.cfg.time * 1000 });
    ctx.players.forEach(p => { st.squads[p.id] = { f: '4-3-3', p: Array(11).fill(null), ready: false }; });
  }
  const voting = (st, ctx) => ctx.cfg.puan === 'oy' && ctx.players.length >= 3;
  function endBuild(st, ctx) {
    if (voting(st, ctx)) { st.stage = 'vote'; st.deadline = ctx.now + VOTE; } else score(st, ctx);
  }
  function score(st, ctx) {
    const ids = ctx.players.map(p => p.id);
    if (voting(st, ctx)) {
      ids.forEach(id => { st.got[id] = 0; });
      Object.values(st.votes).forEach(to => { st.got[to] = (st.got[to] || 0) + 300; });
    } else {
      const cnt = new Map();
      ids.forEach(id => new Set(st.squads[id].p.filter(Boolean)).forEach(n => cnt.set(n, (cnt.get(n) || 0) + 1)));
      ids.forEach(id => { st.pp[id] = st.squads[id].p.map(n => (n ? Math.round(100 / cnt.get(n)) : 0)); st.got[id] = st.pp[id].reduce((a, b) => a + b, 0); });
    }
    ids.forEach(id => MP.addScore(ctx, id, st.got[id] || 0));
    st.stage = 'rev'; st.deadline = ctx.now + REV;
  }

  MP.def({
    id: 'on1', title: 'En İyi 11', min: 1, max: 8, teams: 'off',
    settings: {
      puan: { label: 'Puanlama', opts: ['nadir', 'oy'], fmt: v => (v === 'nadir' ? 'Az seçilen kazanır' : 'Oylama'), def: 'nadir' },
      time: { label: 'Kadro süresi', opts: [120, 180, 300], fmt: v => v / 60 + ' dk', def: 180 },
      rounds: { def: 1, opts: [1, 2, 3] }, level: { def: 'kolay' },
    },
    rules: cfg => [
      'Bir kulüp ya da milli takım gelir. Dizilişini seç, o formayı giymiş <b>11 futbolcuyla</b> kadronu kur. Bir futbolcu kadronda bir kez olur.',
      `Kadro süresi <b>${cfg.time / 60} dk</b>. Bitirince <b>Kadro hazır</b>'a bas; herkes hazırsa süre beklenmez.`,
      cfg.puan === 'nadir' ? 'Puan: kadrondaki her futbolcu, onu seçen kişi sayısına bölünmüş 100 puan. Herkesin aklına gelen değil, <b>az bilinen ama doğru</b> isim kazandırır.'
        : 'Puan: kadrolar açılınca herkes kendisi dışındaki en iyi kadroya oy verir, her oy <b>300</b> puan. (3 kişiden azsanız az seçilen kazanır.)',
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      deal(st, ctx);
      return st;
    },
    act(st, ctx, pid, a) {
      const sq = st.squads[pid];
      if (!sq || !ctx.players.some(p => p.id === pid)) return { err: 'Bu oyunda oyuncu değilsin' };
      if (a.t === 'vote') {
        if (st.stage !== 'vote') return { err: 'Oylama yok' };
        if (st.votes[pid]) return { err: 'Oyunu verdin' };
        if (a.to === pid || !st.squads[a.to]) return { err: 'Kendine oy veremezsin' };
        st.votes[pid] = a.to;
        if (ctx.players.every(p => st.votes[p.id])) score(st, ctx);
        return { ok: true };
      }
      if (st.stage !== 'build') return { err: 'Kadro süresi bitti' };
      if (a.t === 'ready') {
        if (sq.p.some(x => !x)) return { err: '11 futbolcuyu tamamla' };
        sq.ready = true;
        if (ctx.players.every(p => st.squads[p.id].ready)) endBuild(st, ctx);
        return { ok: true };
      }
      if (sq.ready) return { err: 'Kadron hazır' };
      if (a.t === 'form') { if (!FORM[a.f]) return { err: 'geçersiz' }; sq.f = a.f; return { ok: true }; }
      if (!(a.slot >= 0 && a.slot < 11)) return { err: 'geçersiz' };
      if (a.t === 'clear') { sq.p[a.slot] = null; return { ok: true }; }
      if (a.t !== 'pick') return { err: 'geçersiz' };
      const cands = PDB.resolve(String(a.name || '').slice(0, 40));
      const fit = cands.find(p => fits(p, st.cat) && !sq.p.includes(p.name));
      let r, shown;
      if (fit) { r = R.OK; shown = fit.name; sq.p[a.slot] = fit.name; }
      else if (cands.some(p => fits(p, st.cat))) { r = R.BAD; shown = 'Zaten kadronda'; }
      else { r = cands.length ? R.NO : R.BAD; shown = cands.length ? cands[0].name + ': ' + (st.cat.t === 'club' ? 'bu kulüpte oynamadı' : 'bu milli takımdan değil') : 'Futbolcu bulunamadı'; }
      MP.tally(st, pid, r);
      MP.evt(st, { pid, r, shown });
      return { ok: true, r };
    },
    tick(st, ctx) {
      if (st.stage === 'build') return endBuild(st, ctx);
      if (st.stage === 'vote') return score(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; deal(st, ctx);
    },
    view(st, pid) {
      const open = st.stage !== 'build' || pid === 'L', squads = {};
      for (const [id, s] of Object.entries(st.squads)) squads[id] = open || id === pid ? s : { f: s.f, ready: s.ready, n: s.p.filter(Boolean).length };
      return { round: st.round, n: st.n, cat: st.cat, stage: st.stage, deadline: st.deadline, squads, voted: Object.keys(st.votes), myVote: st.votes[pid] || null,
        votes: st.stage === 'rev' ? st.votes : null, got: st.stage === 'rev' ? st.got : {}, pp: st.stage === 'rev' ? st.pp : {}, ev: st.ev };
    },
    done: st => !!st.over,
    result: (st, ctx) => MP.ranking(ctx, st.stats),
  });

  if (!MP.whoPick) return;
  const rowsOf = f => { const r = FORM[f]; let i = 0; return r.map((n, k) => ({ pos: k === 0 ? 'KL' : k === r.length - 1 ? 'FV' : k === 1 ? 'DF' : 'OS', s: Array.from({ length: n }, () => i++) })); };
  // saha: forvetler üstte, kaleci altta
  const pitch = (sq, { edit, sel, pts } = {}) => `<div class="e11-p">${rowsOf(sq.f).reverse().map(row => `<div class="e11-r">${row.s.map(i => {
    const n = sq.p ? sq.p[i] : null;
    return `<button type="button" class="e11-s ${n ? 'full' : ''} ${sel === i ? 'sel' : ''}" data-slot="${i}" ${edit ? '' : 'disabled'}><i>${row.pos}</i><b>${n ? esc(n) : '+'}</b>${pts && n ? `<em>${pts[i]}</em>` : ''}</button>`;
  }).join('')}</div>`).join('')}</div>`;
  MP.ui.on1 = {
    mount(el, api) {
      const local = api.role === 'local', display = api.role === 'display';
      el.innerHTML = `<div class="qz qz-e11" data-role="${api.role}">
        <div class="qz-hud"><span class="qz-no"></span><div class="mp-clock" id="e11-clock"><b>–</b></div><span class="qz-tag"></span></div>
        <div class="qz-main"><div class="qz-stage"><div class="e11-cat"></div><div class="e11-body"></div></div>
          <div class="qz-side">${local ? '<div class="qz-who"></div>' : ''}<ol class="qz-sb"></ol></div></div></div>`;
      const $ = s => el.querySelector(s), clock = MP.clock($('#e11-clock'), api.now);
      let v = null, sel = null, lastEv = 0, bodyKey = '';
      const who = local ? MP.whoPick($('.qz-who'), () => { sel = null; bodyKey = ''; paint(); }) : null;
      const me = () => (local ? who.cur : v.me);
      const send = m => { const pid = me(); if (!pid) return api.toast('Önce oyuncu seç', 'bad'); api.send(Object.assign(m, local ? { as: pid } : {})); };
      let ac = null;
      const body = $('.e11-body');
      body.addEventListener('click', e => {
        const g = v.g, t = e.target;
        const s = t.closest('[data-slot]'); if (s && !s.disabled) { sel = +s.dataset.slot; paint(); const i = body.querySelector('input'); if (i) i.focus(); return; }
        const f = t.closest('[data-f]'); if (f) return send({ t: 'form', f: f.dataset.f });
        if (t.closest('[data-ready]')) return send({ t: 'ready' });
        if (t.closest('[data-clear]') && sel != null) { send({ t: 'clear', slot: sel }); return; }
        const vt = t.closest('[data-vote]'); if (vt && g.stage === 'vote') { send({ t: 'vote', to: vt.dataset.vote }); if (local) who.clear(); }
      });
      function paint() {
        const g = v.g, P = new Map(v.players.map(p => [p.id, p])), pid = me(), sq = pid && g.squads[pid];
        $('.qz-no').textContent = `Tur ${g.round} / ${g.n}`;
        $('.qz-tag').textContent = g.stage === 'build' ? 'Kadronu kur' : g.stage === 'vote' ? `Oylama · ${g.voted.length}/${v.players.filter(p => !p.spec).length}` : 'Sonuç';
        clock.set(g.deadline, g.stage === 'build' ? v.cfg.time * 1000 : g.stage === 'vote' ? VOTE : REV);
        $('.e11-cat').innerHTML = `<span class="mp-k">${g.cat.t === 'club' ? 'Kulüp' : 'Milli takım'}</span><b>${esc(g.cat.v)}</b><small>formasını giymiş en iyi 11</small>`;
        if (who) who.set(v, id => (g.stage === 'build' ? !g.squads[id].ready : g.stage === 'vote' ? !g.voted.includes(id) : false));
        const name = id => `${esc((P.get(id) || {}).av || '')} ${esc((P.get(id) || {}).name || '')}`;
        let k = g.stage + g.round + '|' + pid;
        if (g.stage === 'build' && sq && sq.p && !sq.ready && !display) {
          const sKey = k + JSON.stringify(sq) + sel;
          if (sKey === bodyKey) return board();
          bodyKey = sKey;
          const filled = sq.p.filter(Boolean).length;
          body.innerHTML = `<div class="seg e11-f">${Object.keys(FORM).map(f => `<button type="button" data-f="${f}" class="${f === sq.f ? 'on' : ''}">${f}</button>`).join('')}</div>
            ${pitch(sq, { edit: true, sel })}
            <form class="qz-tx e11-in" autocomplete="off"><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Futbolcu" placeholder="${sel == null ? 'Sahadan bir yer seç' : (sq.p[sel] ? 'Değiştir: ' + esc(sq.p[sel]) : 'Futbolcu yaz')}" ${sel == null ? 'disabled' : ''}></div>
              <button class="big" type="submit" ${sel == null ? 'disabled' : ''}>Ekle</button>${sel != null && sq.p[sel] ? '<button class="big ghost" type="button" data-clear>Çıkar</button>' : ''}</form>
            <button class="big e11-ok" type="button" data-ready ${filled < 11 ? 'disabled' : ''}>${filled < 11 ? `${filled} / 11` : 'Kadro hazır'}</button>`;
          const f = body.querySelector('form'), input = f.querySelector('input');
          const pick = n => { if (sel == null || !n) return; send({ t: 'pick', slot: sel, name: n }); const nx = sq.p.findIndex((x, i) => !x && i !== sel); sel = nx >= 0 ? nx : null; ac.clear(); };
          ac = MP.ac(input, { submit: pick, exclude: () => new Set(sq.p.filter(Boolean)) });
          f.onsubmit = e => { e.preventDefault(); pick(input.value.trim()); };
          if (sel != null) setTimeout(() => input.focus(), 0);
        } else if (g.stage === 'build') {
          bodyKey = '';
          body.innerHTML = `<p class="mp-wait">${sq && sq.ready ? 'Kadron hazır. Diğerleri bekleniyor…' : local ? 'Kadrosunu kuracak oyuncuyu seç.' : 'Oyuncular kadrolarını kuruyor…'}</p>
            <ul class="e11-st">${v.players.filter(p => !p.spec).map(p => { const s = g.squads[p.id]; const n = s.p ? s.p.filter(Boolean).length : s.n; return `<li class="${s.ready ? 'ok' : ''}">${name(p.id)}<b>${s.ready ? 'hazır' : n + '/11'}</b></li>`; }).join('')}</ul>`;
        } else {
          bodyKey = '';
          body.innerHTML = (g.stage === 'vote' ? `<p class="mp-wait">${local ? 'Oy verecek oyuncuyu seç, sonra beğendiği kadroya dokunsun.' : g.myVote ? 'Oyun alındı.' : 'Kendi kadron dışında en iyi kadroya dokun.'}</p>` : '')
            + `<div class="e11-all">${v.players.filter(p => !p.spec).map(p => `<div class="e11-c ${g.stage === 'vote' && pid && p.id !== pid && !g.voted.includes(pid) ? 'can' : ''}" ${g.stage === 'vote' && pid && p.id !== pid ? `data-vote="${p.id}"` : ''}>
              <h3>${name(p.id)} <small>${g.squads[p.id].f}</small>${g.stage === 'rev' ? `<em>+${g.got[p.id] || 0}</em>` : ''}</h3>${pitch(g.squads[p.id], { pts: g.pp[p.id] })}</div>`).join('')}</div>`;
        }
        board();
        function board() {
          $('.qz-sb').innerHTML = MP.scoreboard(v, p => (g.stage === 'rev' ? `<i class="sb-p">+${g.got[p.id] || 0}</i>` : g.stage === 'vote' ? (g.voted.includes(p.id) ? '<i class="sb-ok">✓</i>' : '<i class="sb-w">…</i>') : g.squads[p.id].ready ? '<i class="sb-ok">✓</i>' : '<i class="sb-w">…</i>'));
          if (g.ev && g.ev.id !== lastEv) {
            lastEv = g.ev.id; const e = g.ev;
            if (e.r !== R.OK && (local || e.pid === v.me)) api.toast(`${local ? (P.get(e.pid) || {}).name + ': ' : ''}${e.shown}`, 'bad');
          }
        }
      }
      return { update(nv) { v = nv; paint(); }, destroy() { clock.stop(); } };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
