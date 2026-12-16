// Futbolcu Zinciri: sırayla futbolcu söylenir; yeni futbolcunun adı, öncekinin SOYADININ son harfiyle başlamalı.
//   Cristiano Ronaldo → O… (Oliver Kahn) → N… (Neymar) → R…   Tek isimli futbolcuda (Neymar, Pelé) o isim soyadı sayılır.
// Harfler Türkçe karakterden arındırılır (Ş=S, Ö=O, Ğ=G…). O harfle neredeyse hiç isim yoksa bir önceki harfe geçilir.
// Süresinde geçerli isim veremeyen bir can kaybeder (yanlış denemenin cezası yok, süre içinde tekrar denenir); canı biten elenir, son kalan kazanır.
// İsim havuzu: Futbolcu Bombası'nın 31 bin futbolcusu (bomba-data.js) + site veritabanı (PDB). Tam ad yazılır; PDB'deki ünlülerde soyadı da yeter.
(function (G) {
  const MP = G.MP, R = MP.R, PDB = G.PDB, esc = MP.esc;
  const N = PDB.norm;
  let IDX = null;
  function idx() {
    if (IDX && IDX.bomb === !!G.BOMB_DATA) return IDX;
    const full = new Map(), starts = {};
    const add = n => { const k = N(n); if (k.length >= 3 && !full.has(k)) full.set(k, n); };
    PDB.all.forEach(p => add(p.name));
    if (G.BOMB_DATA) G.BOMB_DATA.names.forEach(add); // dizi (bomba-data.js)
    for (const k of full.keys()) starts[k[0]] = (starts[k[0]] || 0) + 1;
    return (IDX = { full, starts, bomb: !!G.BOMB_DATA });
  }
  const find = typed => { const k = N(typed); const n = idx().full.get(k); if (n) return n; const c = PDB.resolve(typed); return c.length ? c[0].name : ''; };
  const surname = n => { const t = n.split(/\s+/).filter(Boolean); return N(t[t.length - 1]); };
  function nextLetter(name) {
    const s = surname(name), st = idx().starts;
    for (let i = s.length - 1; i >= 0; i--) if ((st[s[i]] || 0) >= 20) return s[i];
    return 'A';
  }
  MP.zincir = { find, nextLetter };

  const alive = st => st.order.filter(id => st.lives[id] > 0);
  function nextTurn(st, ctx) {
    const n = st.order.length;
    for (let i = 1; i <= n; i++) { const id = st.order[(st.order.indexOf(st.turn) + i) % n]; if (st.lives[id] > 0) { st.turn = id; break; } }
    st.deadline = ctx.now + ctx.cfg.time * 1000;
  }

  MP.def({
    id: 'zincir', title: 'Futbolcu Zinciri', min: 2, max: 12, teams: 'off', need: ['bomba-data.js'],
    settings: { time: { def: 15, opts: [10, 15, 20, 30] }, can: { label: 'Can', opts: [1, 2, 3], def: 2, fmt: v => v + ' can' } },
    rules: cfg => [
      'Sırayla bir futbolcu söylersin. Yeni futbolcunun adı, öncekinin <b>soyadının son harfiyle</b> başlamalı: Cristiano Ronaldo → <b>O</b>liver Kahn → <b>N</b>eymar.',
      `Her hamle için <b>${cfg.time} sn</b>. Yanlış denemenin cezası yok, süre içinde tekrar dene. Süre biterse <b>bir can</b> gider, sıra geçer.`,
      `Herkesin <b>${cfg.can}</b> canı var. Bir futbolcu zincirde bir kez kullanılır. Son kalan kazanır; her doğru isim 100 puan.`,
    ],
    init(ctx) {
      const order = MP.shuffle(ctx.players.map(p => p.id), ctx.rnd);
      const st = { order, turn: order[0], lives: {}, chain: [], letter: null, stats: {}, ev: null, deadline: ctx.now + ctx.cfg.time * 1000 };
      order.forEach(id => { st.lives[id] = ctx.cfg.can; st.stats[id] = MP.stat0(); });
      return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'say') return { err: 'geçersiz' };
      if (st.turn !== pid) return { err: 'Sıra sende değil' };
      const typed = String(a.name || '').slice(0, 40).trim();
      if (!typed) return { err: 'Futbolcu yaz' };
      const name = find(typed);
      let r = R.OK, shown = name;
      if (!name) { r = R.BAD; shown = 'Futbolcu bulunamadı'; }
      else if (st.chain.some(c => c.name === name)) { r = R.BAD; shown = name + ' zincirde var'; }
      else if (st.letter && N(name)[0] !== st.letter) { r = R.NO; shown = `${name}: ${st.letter} ile başlamalı`; }
      MP.tally(st, pid, r);
      MP.evt(st, { pid, r, shown });
      if (r !== R.OK) return { ok: true, r };
      st.chain.push({ name, pid });
      st.letter = nextLetter(name);
      MP.addScore(ctx, pid, 100);
      nextTurn(st, ctx);
      return { ok: true, r };
    },
    tick(st, ctx) {
      st.lives[st.turn]--;
      MP.tally(st, st.turn, R.TIME);
      MP.evt(st, { pid: st.turn, r: R.TIME, shown: st.lives[st.turn] > 0 ? 'bir can gitti' : 'elendi' });
      if (alive(st).length <= 1) { st.over = true; st.deadline = 0; return; }
      nextTurn(st, ctx);
    },
    view: st => ({ order: st.order, turn: st.turn, lives: st.lives, chain: st.chain.slice(-8), total: st.chain.length, letter: st.letter, deadline: st.deadline, ev: st.ev }),
    done: st => !!st.over,
    // kazanan: son ayakta kalan (puanı düşük olsa da)
    result(st, ctx) {
      const r = MP.ranking(ctx, st.stats), w = alive(st);
      r.rows.sort((a, b) => (st.lives[b.id] > 0) - (st.lives[a.id] > 0) || b.pts - a.pts);
      r.winner = w.length === 1 ? w[0] : r.winner;
      return r;
    },
  });

  if (!MP.whoPick) return;
  MP.ui.zincir = {
    mount(el, api) {
      const display = api.role === 'display', local = api.role === 'local';
      el.innerHTML = `<div class="qz qz-zn" data-role="${api.role}">
        <div class="qz-hud"><span class="qz-no"></span><div class="mp-clock" id="zn-clock"><b>–</b></div><span class="qz-tag"></span></div>
        <div class="qz-main"><div class="qz-stage"><div class="zn-l"><span class="mp-k">Sıradaki harf</span><b></b><small></small></div><ol class="zn-ch"></ol>
          ${display ? '' : `<form class="qz-tx" autocomplete="off"><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Futbolcu"></div><button class="big" type="submit">Söyle</button></form>`}</div>
          <div class="qz-side"><ol class="zn-pl"></ol></div></div></div>`;
      const $ = s => el.querySelector(s), clock = MP.clock($('#zn-clock'), api.now);
      let v = null, lastEv = 0, was = false;
      const f = $('.qz-tx'), input = f && f.querySelector('input');
      const say = n => { if (!n || !mine()) return; api.send(Object.assign({ t: 'say', name: n }, local ? { as: v.g.turn } : {})); ac.clear(); };
      const ac = f ? MP.ac(input, { submit: say, exclude: () => new Set(v ? v.g.chain.map(c => c.name) : []) }) : null;
      if (f) f.onsubmit = e => { e.preventDefault(); say(input.value.trim()); };
      // tek ekranda giriş her zaman sırası gelen oyuncunun
      const mine = () => v && (local || v.g.turn === v.me);
      function paint() {
        const g = v.g, P = new Map(v.players.map(p => [p.id, p])), t = P.get(g.turn) || {};
        $('.qz-no').textContent = `${g.total} halka`;
        $('.qz-tag').textContent = `Sıra: ${t.name || ''}`;
        clock.set(g.deadline, v.cfg.time * 1000);
        $('.zn-l b').textContent = g.letter || '?';
        $('.zn-l small').textContent = g.letter ? `${g.letter} ile başlayan bir futbolcu` : 'İlk isim serbest';
        $('.zn-ch').innerHTML = g.chain.map(c => { const s = c.name.split(' '), last = s.pop(); return `<li><span class="mp-av">${esc((P.get(c.pid) || {}).av || '')}</span>${s.length ? esc(s.join(' ')) + ' ' : ''}<b>${esc(last.slice(0, -1))}<u>${esc(last.slice(-1))}</u></b></li>`; }).join('');
        $('.zn-pl').innerHTML = g.order.map(id => { const p = P.get(id) || {}; return `<li class="${id === g.turn ? 'on' : ''} ${g.lives[id] > 0 ? '' : 'out'} ${id === v.me ? 'me' : ''}"><span class="mp-av">${esc(p.av || '')}</span><b>${esc(p.name || '')}</b><span class="zn-h" aria-label="${g.lives[id]} can">${'●'.repeat(Math.max(0, g.lives[id]))}${'○'.repeat(Math.max(0, v.cfg.can - g.lives[id]))}</span><em>${p.score || 0}</em></li>`; }).join('');
        if (f) {
          const ok = mine();
          input.disabled = !ok; f.querySelector('button').disabled = !ok;
          input.placeholder = ok ? (local ? `${t.name}: ${g.letter ? g.letter + ' ile başlayan futbolcu' : 'bir futbolcu yaz'}` : g.letter ? g.letter + ' ile başlayan futbolcu' : 'Bir futbolcu yaz') : `${t.name || ''} düşünüyor…`;
          if (ok && (!was || local)) setTimeout(() => input.focus(), 0);
          was = ok;
        }
        if (g.ev && g.ev.id !== lastEv) {
          lastEv = g.ev.id; const e = g.ev, nm = (P.get(e.pid) || {}).name || '';
          if (e.r === R.TIME || local || e.pid === v.me || display) api.toast(e.r === R.OK ? `✓ ${e.shown}` : e.r === R.TIME ? `${nm}: süre doldu, ${e.shown}` : `✗ ${e.shown}`, e.r === R.OK ? 'good' : 'bad');
        }
      }
      return { update(nv) { v = nv; paint(); }, destroy() { clock.stop(); } };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
