// Futbolcu XOX arayüzü (sadece tarayıcı; kurallar mp/games/xox.js).
// Roller: local = tek ekran (solda X, sağda O alanı; aynı anda tek alan açık, iki dokunuş gerekmez),
//         player = telefon / kendi cihazı (sadece kendi alanı), display = tahta ekranı (telefon kumandası modunda sadece gösterir).
// Kilitli giriş: sırası / hakkı olmayan tarafın kutusu kapalı (disabled); ekran klavyesi (vk.js) sadece açık kutuya yazar.
(function (G) {
  const MP = G.MP, esc = MP.esc;
  const head = c => {
    // FDB (futboldb.js) sayfada const: window üzerinden değil, adıyla erişilir
    const src = typeof FDB !== 'undefined' ? (c.t === 'club' ? FDB.crest(c.v) : FDB.flag(c.v)) : '';
    return `<span class="xo-h xo-${c.t}">${src ? `<img src="${src}" alt="" draggable="false" loading="lazy">` : `<i aria-hidden="true">${esc(c.v.slice(0, 2))}</i>`}<b>${esc(c.v)}</b></span>`;
  };
  const pad = s => `<form class="xo-pad" data-s="${s}" autocomplete="off">
      <p class="xo-ps"></p>
      <button type="button" class="big xo-buzz">Yazmaya Başla</button>
      <div class="xo-prep" aria-hidden="true"><i></i></div>
      <p class="xo-cell"></p>
      <div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Futbolcu adı"></div>
      <div class="xo-btns"><button class="big" type="submit">Gönder</button><button type="button" class="big ghost xo-pass">Pas</button></div>
    </form>`;

  MP.ui.xox = {
    mount(el, api) {
      el.innerHTML = `<div class="xo" data-role="${api.role}">
        <div class="xo-hud"><div class="xo-side" data-s="X"></div>
          <div class="xo-mid"><span class="xo-bd"></span><div class="mp-clock" id="xo-clock"><b>–</b></div><p class="xo-st" aria-live="polite"></p></div>
          <div class="xo-side" data-s="O"></div></div>
        <div class="xo-main">${api.role === 'local' ? pad('X') : ''}
          <div class="xo-gw"><div class="xo-grid" role="grid"></div><div class="xo-over" hidden></div></div>
          ${api.role === 'local' ? pad('O') : ''}</div>
        ${api.role === 'player' ? `<div class="xo-mine">${pad('me')}</div>` : ''}
      </div>`;
      const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
      const clock = MP.clock($('#xo-clock'), api.now);
      let v = null, key = '', lastEv = 0, sel = { X: null, O: null };
      const pads = $$('.xo-pad').map(f => {
        const p = { f, input: f.querySelector('input'), was: false, len: 0, prep: MP.clock(f.querySelector('.xo-prep'), api.now) };
        p.side = () => (f.dataset.s === 'me' ? v && v.g.side : f.dataset.s);
        p.ac = MP.ac(p.input, { submit: n => claim(p, n), exclude: () => new Set(v ? v.g.used : []) });
        f.onsubmit = e => { e.preventDefault(); claim(p, p.input.value.trim()); };
        f.querySelector('.xo-buzz').onclick = () => act(p, { t: 'buzz' });
        f.querySelector('.xo-pass').onclick = () => act(p, { t: 'pass' });
        // ilk basan biçiminde sunucu yazmaya başladığını / her şeyi sildiğini bilmeli (2 sn kuralı); sadece boş↔dolu değişimi gider
        p.input.addEventListener('input', () => {
          const n = p.input.value.length;
          if (v && v.cfg.mode === 'hiz' && (n > 0) !== (p.len > 0)) act(p, { t: 'len', len: n });
          p.len = n;
        });
        return p;
      });
      // tek ekranda eylem kimin adına: o tarafın hakkı olan oyuncusu
      const who = s => (v.g.holder && v.g.sides[s].includes(v.g.holder) ? v.g.holder : v.g.sides[s][0]);
      const act = (p, m) => { const s = p.side(); if (!s) return; api.send(api.role === 'local' ? Object.assign(m, { as: who(s) }) : m); };
      const canAct = s => {
        if (!v || !s || v.g.stage !== 'play') return false;
        if (v.cfg.mode === 'sira') return v.g.turn === s;
        return v.g.bz.who === s && (api.role === 'local' || !v.g.holder || v.g.holder === v.me);
      };
      function claim(p, name) {
        const s = p.side();
        if (!canAct(s) || !name) return;
        if (sel[s] == null) { api.toast('Önce tahtadan bir kare seç', 'bad'); return; }
        act(p, { t: 'claim', cell: sel[s], name });
        p.ac.clear(); p.len = 0; sel[s] = null;
      }
      $('.xo-grid').addEventListener('click', e => {
        const c = e.target.closest('[data-c]');
        if (!c || !v || api.role === 'display') return;
        const s = api.role === 'player' ? v.g.side : ['X', 'O'].find(canAct);
        if (!canAct(s)) { api.toast(v.cfg.mode === 'hiz' ? 'Önce Yazmaya Başla' : 'Sıra rakipte', 'bad'); return; }
        if (v.g.cells[+c.dataset.c]) return;
        sel[s] = +c.dataset.c; paint();
        const p = pads.find(x => x.side() === s); if (p) p.input.focus();
      });

      function paint() {
        const st = v.g, cfg = v.cfg, hiz = cfg.mode === 'hiz', P = new Map(v.players.map(p => [p.id, p]));
        // üst bilgi: taraflar, tahta skoru, sıra / hak
        for (const s of ['X', 'O']) {
          const box = el.querySelector(`.xo-side[data-s="${s}"]`), on = hiz ? st.bz.who === s : st.turn === s;
          box.className = `xo-side ${on && st.stage === 'play' ? 'on' : ''} ${hiz && st.bz.out.includes(s) ? 'out' : ''} ${st.side === s ? 'me' : ''}`;
          box.innerHTML = `<span class="xo-mk">${s}</span><span class="xo-nm">${st.sides[s].map(id => { const p = P.get(id); return p ? `<b class="${p.on ? '' : 'off'}">${esc(p.av)} ${esc(p.name)}</b>` : ''; }).join('')}</span>
            <span class="xo-w" aria-label="${st.wins[s]} tahta">${Array.from({ length: Math.floor(cfg.rounds / 2) + 1 }, (_, i) => `<i class="${i < st.wins[s] ? 'f' : ''}"></i>`).join('')}</span>`;
        }
        $('.xo-bd').textContent = `Tahta ${st.board} / ${cfg.rounds}`;
        const prep = hiz && st.bz.until && st.deadline === st.bz.until;
        clock.set(st.deadline, st.stage === 'break' ? 0 : prep ? MP.buzz.PREP : cfg.time * 1000);
        const nm = s => st.sides[s].map(id => (P.get(id) || {}).name).join(', ');
        $('.xo-st').textContent = st.stage === 'break' ? '' : hiz
          ? (st.bz.who ? `${nm(st.bz.who)} yazıyor` + (prep ? ' · 2 sn içinde başlamalı' : '') : 'İlk basan yazar')
          : `Sıra: ${nm(st.turn)}`;
        // tahta: başlıklar tahta değişince, kareler her seferinde
        const k = st.board + st.rows.map(r => r.v).join() + st.cols.map(c => c.v).join();
        const grid = $('.xo-grid');
        if (k !== key) {
          key = k; sel = { X: null, O: null };
          grid.innerHTML = '<span class="xo-corner" aria-hidden="true">×</span>' + st.cols.map(head).join('')
            + st.rows.map((r, ri) => head(r) + [0, 1, 2].map(ci => `<button type="button" class="xo-c" data-c="${ri * 3 + ci}"></button>`).join('')).join('');
        }
        const selNow = ['X', 'O'].map(s => canAct(s) ? sel[s] : null);
        grid.querySelectorAll('[data-c]').forEach(b => {
          const i = +b.dataset.c, c = st.cells[i], ans = st.ans && st.ans[i];
          b.className = `xo-c ${c ? 'is-' + c.s : ''} ${st.line && st.line.includes(i) ? 'win' : ''} ${selNow.includes(i) ? 'sel' : ''}`;
          b.disabled = !!c || api.role === 'display' || st.stage !== 'play';
          b.setAttribute('aria-label', `${st.rows[Math.floor(i / 3)].v} ve ${st.cols[i % 3].v}` + (c ? `: ${c.s}, ${c.name}` : ''));
          b.innerHTML = c ? `<span class="xo-cm">${c.s}</span><small>${esc(c.name)}</small>` : ans && ans.length ? `<small class="xo-ans">${ans.map(esc).join('<br>')}</small>` : '';
        });
        const ov = $('.xo-over');
        ov.hidden = st.stage !== 'break';
        if (st.stage === 'break') ov.innerHTML = `<b>${st.bw ? `${st.bw} · ${esc(nm(st.bw))} tahtayı aldı` : 'Berabere'}</b><span>${st.last ? 'Maç bitiyor…' : 'Sıradaki tahta geliyor…'}${st.ans ? ' Boş karelerin cevapları tahtada.' : ''}</span>`;
        // oyuncu alanları: sadece hakkı olanınki açık, diğeri kilitli
        for (const p of pads) {
          const s = p.side(), on = canAct(s);
          p.f.hidden = !s;
          if (!s) continue;
          p.f.dataset.side = s;
          p.f.classList.toggle('on', on);
          const canBuzz = hiz && st.stage === 'play' && !st.bz.who && !st.bz.out.includes(s);
          p.f.querySelector('.xo-buzz').hidden = !canBuzz;
          p.f.querySelector('.xo-pass').hidden = !on;
          p.f.querySelector('[type=submit]').disabled = !on;
          p.input.disabled = !on;
          p.input.placeholder = on ? (sel[s] == null ? 'Kare seç, futbolcu yaz…' : 'Futbolcu yaz…') : 'Kilitli';
          const ps = p.f.querySelector('.xo-ps');
          ps.textContent = (api.role === 'local' ? `${s} · ${nm(s)} — ` : '') + (st.stage !== 'play' ? 'Tahta bitti' : on ? (sel[s] == null ? 'Sıra sende: tahtadan bir kare seç' : 'Futbolcuyu yaz, Enter ile gönder')
            : hiz ? (st.bz.out.includes(s) ? 'Bu turda hakkın bitti' : st.bz.who ? 'Rakip yazıyor, giriş kilitli' : 'İlk basan yazar') : 'Rakibin sırası, giriş kilitli');
          p.f.querySelector('.xo-cell').textContent = on && sel[s] != null ? `${st.rows[Math.floor(sel[s] / 3)].v} × ${st.cols[sel[s] % 3].v}` : '';
          const prepOn = on && hiz && st.bz.until && !st.bz.typing;
          p.f.querySelector('.xo-prep').hidden = !prepOn;
          p.prep.set(prepOn ? st.bz.until : 0, MP.buzz.PREP);
          if (on && !p.was) { p.ac.clear(); p.len = 0; if (api.role !== 'display') setTimeout(() => p.input.focus(), 0); }
          if (!on && p.was) p.ac.clear();
          p.was = on;
        }
        // son olay: doğru / yanlış / süre
        if (st.ev && st.ev.id !== lastEv) {
          lastEv = st.ev.id;
          const e = st.ev, who = e.side ? `${e.side} · ${nm(e.side)}` : '';
          const msg = e.k === 'claim' ? (e.r === MP.R.OK ? `✓ ${e.name}: ${who} kareyi aldı` : `✗ ${e.name}: ${e.why}`)
            : e.k === 'late' ? `${who}: 2 sn içinde yazmadı, hak rakipte` : e.k === 'time' ? 'Süre doldu' + (e.side ? `: ${who}` : ', kimse alamadı') : e.k === 'pass' ? `${who} pas geçti` : '';
          if (msg) api.toast(msg, e.r === MP.R.OK ? 'good' : e.k === 'buzz' ? '' : 'bad');
          if (e.k === 'claim') { const b = grid.querySelector(`[data-c="${e.cell}"]`); if (b) { b.classList.remove('fx-ok', 'fx-no'); void b.offsetWidth; b.classList.add(e.r === MP.R.OK ? 'fx-ok' : 'fx-no'); } }
        }
      }
      return {
        update(nv) { v = nv; paint(); },
        destroy() { clock.stop(); pads.forEach(p => p.prep.stop()); },
      };
    },
    result(v) {
      const r = v.result, P = new Map(v.players.map(p => [p.id, p]));
      const nm = s => r.sides[s].map(id => (P.get(id) || {}).name).filter(Boolean).join(', ');
      const d = Math.abs(r.score.X - r.score.O);
      const row = (t, k) => `<tr><th>${t}</th><td>${r.stats.X[k]}</td><td>${r.stats.O[k]}</td></tr>`;
      return `<span class="mp-k">Maç sonu</span>
        <h2 class="mp-win">${r.winner === 'tie' ? 'Berabere' : `<span class="xo-mk is-${r.winner}">${r.winner}</span> ${esc(nm(r.winner))} kazandı`}</h2>
        <div class="mp-score"><span><b>${r.score.X}</b>${esc(nm('X'))}</span><i>–</i><span><b>${r.score.O}</b>${esc(nm('O'))}</span></div>
        <p class="mp-d">${r.winner === 'tie' ? 'İki taraf da aynı sayıda tahta aldı.' : `${d} tahta fark.`}</p>
        <table class="mp-stats"><thead><tr><th></th><th>X</th><th>O</th></tr></thead><tbody>${row('Doğru cevap', 'ok')}${row('Yanlış / geçersiz', 'no')}${row('Süre doldu', 'time')}</tbody></table>`;
    },
  };
})(globalThis);
