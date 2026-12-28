// Soru turlu oyunların ortak arayüzü (sadece tarayıcı; kurallar mp/quiz.js + oyunun dosyası).
// Oyun sadece görünümü verir: q (soru alanı), kind ('choice' | 'text' | özel answer bileşeni), sol (tur sonu cevabı).
// Roller: local = tek ekran; oyuncu önce "kim cevaplıyor" düğmesinden kendini seçer, sonra cevaplar (aynı anda iki dokunuş gerekmez).
//         player = kendi cihazı; display = telefon kumandası modunda tahta (sadece gösterir).
(function (G) {
  const MP = G.MP, esc = MP.esc, R = MP.R;
  MP.ui = MP.ui || {};
  const RES = { [R.OK]: 'Doğru', [R.NO]: 'Yanlış', [R.TIME]: 'Süre doldu', [R.BAD]: 'Geçersiz' };
  MP.resLabel = r => RES[r] || '';

  // Ortak skor tablosu: puana göre; durum işareti (cevapladı / kilitli / turda aldığı puan)
  MP.scoreboard = (v, mark = () => '') => {
    const ps = v.players.filter(p => !p.spec).slice().sort((a, b) => b.score - a.score);
    return ps.map((p, i) => `<li class="${p.id === v.me ? 'me' : ''} ${p.on ? '' : 'off'}"><span class="sb-r">${i + 1}</span><span class="mp-av">${MP.av(p.av)}</span><b>${esc(p.name)}</b>${mark(p)}<em>${p.score}</em></li>`).join('');
  };
  // Tek ekranda oyuncu seçici: sadece cevap hakkı olanlar
  MP.whoPick = (el, onPick) => {
    let cur = null;
    el.addEventListener('click', e => { const b = e.target.closest('[data-who]'); if (b && !b.disabled) { cur = b.dataset.who; onPick(cur); } });
    return {
      get cur() { return cur; },
      set(v, can) {
        const ok = v.players.filter(p => !p.spec && can(p.id));
        if (cur && !ok.some(p => p.id === cur)) cur = null;
        if (!cur && ok.length === 1) cur = ok[0].id;
        el.innerHTML = `<span class="qz-who-l">${ok.length ? 'Kim cevaplıyor?' : 'Herkes cevapladı'}</span>` + v.players.filter(p => !p.spec).map(p => `<button type="button" data-who="${p.id}" class="${p.id === cur ? 'on' : ''}" ${ok.includes(p) ? '' : 'disabled'}>${MP.av(p.av)} ${esc(p.name)}</button>`).join('');
        return cur;
      },
      clear() { cur = null; },
    };
  };
  let tek = null;
  MP.resultHTML = (v, extra = () => '') => {
    const r = v.result, P = new Map(v.players.map(p => [p.id, p])), rows = r.rows || [];
    const nm = id => esc((P.get(id) || {}).name || '?');
    // tek başına: büyük puan ve bu cihazdaki rekor. Ekran aynı sonuçla yeniden çizilirse rekor ikinci kez karşılaştırılmaz
    if (rows.length === 1) {
      const x = rows[0], k = MP.rekor.ad(v.game, v.cfg), im = k + '|' + v.v; if (!tek || tek.im !== im) { tek = { im, eski: MP.rekor.al(k) }; if (x.pts > tek.eski) MP.rekor.koy(k, x.pts); }
      const y = x.pts > tek.eski, f = n => n.toLocaleString('tr-TR');
      return `<h2 class="mp-win yn-tek">${y ? 'Yeni rekor!' : 'Oyun bitti'}</h2><div class="yn-puan"><strong>${f(x.pts)}</strong><span>${y ? (tek.eski ? `Eski rekorun ${f(tek.eski)}` : 'İlk rekorun') : `Rekorun ${f(tek.eski)}`}</span>${x.alt ? `<small>${esc(x.alt)}</small>` : ''}</div>${extra(r)}`;
    }
    // iki kişi: her biri kendi renginde, büyük puan
    if (rows.length === 2) return `<h2 class="mp-win">${r.winner === 'tie' ? 'Berabere!' : nm(r.winner) + ' kazandı!'}</h2><div class="du-end">${v.players.filter(p => !p.spec).map((p, i) => { const x = rows.find(q => q.id === p.id); return x ? `<div data-s="${i}" class="${r.winner === p.id ? 'win' : ''}"><b>${esc(p.name)}</b><strong>${x.pts}</strong><small>${x.alt ? esc(x.alt) : `${x.ok || 0} doğru, ${x.no || 0} yanlış`}</small></div>` : ''; }).join('')}</div>${extra(r)}`;
    const d = rows.length > 1 ? rows[0].pts - rows[1].pts : 0;
    return `<span class="mp-k">Oyun sonu</span>
      <h2 class="mp-win">${r.winner === 'tie' ? 'Berabere' : `${MP.av((P.get(r.winner) || {}).av)} ${nm(r.winner)} kazandı`}</h2>
      ${rows.length > 1 ? `<p class="mp-d">${r.winner === 'tie' ? 'İlk iki oyuncu aynı puanda.' : `İkinciyle arasında ${d} puan fark var.`}</p>` : ''}
      <table class="mp-stats qz-rank"><thead><tr><th></th><th>Puan</th>${rows[0] && rows[0].alt ? '<th></th>' : '<th>Doğru</th><th>Yanlış</th><th>Süre</th>'}</tr></thead><tbody>
      ${rows.map((x, i) => `<tr><th>${i + 1}. ${MP.av((P.get(x.id) || {}).av)} ${nm(x.id)}</th><td><b>${x.pts}</b></td>${x.alt ? `<td>${esc(x.alt)}</td>` : `<td>${x.ok || 0}</td><td>${x.no || 0}</td><td>${x.time || 0}</td>`}</tr>`).join('')}</tbody></table>${extra(r)}`;
  };

  // opts: { cls, q(pub, v), kind: 'choice' | 'text' | answer(el, send) → {update(v, can), clear()}, choices(pub), sol(sol, v), mode }
  MP.quizOpts = {}; // iki kişilik tahta görünümü (mp/duo.js) aynı soru ve cevap parçalarını kullanır
  MP.quizUI = (id, opts) => {
    MP.quizOpts[id] = opts;
    MP.ui[id] = {
      mount(el, api) {
        const local = api.role === 'local', display = api.role === 'display';
        el.innerHTML = `<div class="qz ${opts.cls || ''}" data-role="${api.role}">
          <div class="qz-hud"><span class="qz-no"></span><div class="mp-clock" id="qz-clock"><b>–</b></div><span class="qz-tag"></span></div>
          <div class="qz-main"><div class="qz-stage"><div class="qz-q"></div>${display && opts.kind === 'text' ? '' : '<div class="qz-a"></div>'}<div class="qz-rev" hidden></div></div>
            <div class="qz-side">${local ? '<div class="qz-who"></div>' : ''}<ol class="qz-sb"></ol></div></div>
        </div>`;
        const $ = s => el.querySelector(s);
        const clock = MP.clock($('#qz-clock'), api.now);
        let v = null, key = '', lastEv = 0;
        const who = local ? MP.whoPick($('.qz-who'), () => paint()) : null;
        const me = () => (local ? who.cur : v.me);
        const send = val => { const pid = me(); if (!pid) return api.toast('Önce kim cevaplıyor seç', 'bad'); api.send(Object.assign({ t: 'ans', v: val }, local ? { as: pid } : {})); if (local) who.clear(); };
        // cevap hakkı: tur sürüyor, bu oyuncu cevaplamamış ve kilitli değil
        const can = pid => {
          const g = v.g; if (display || !g || g.stage !== 'q' || !pid) return false;
          if (g.ans[pid] || (g.turn && g.turn !== pid)) return false;
          if (opts.mode === 'first') return !g.lock[pid];
          if (opts.mode === 'clue') return g.lock[pid] !== g.clue;
          return true;
        };
        let ans = null;
        const box = $('.qz-a');
        if (box) {
          if (opts.kind === 'choice') {
            box.innerHTML = '<div class="qz-ch"></div>';
            // seçilen şık cevap beklenmeden işaretlenir; sunucu kabul etmezse sonraki görünüm düzeltir
            box.addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (!b || b.disabled) return; send(+b.dataset.ch); if (local) return; box.querySelectorAll('[data-ch]').forEach(x => { x.disabled = true; }); b.classList.add('pick'); });
            ans = {
              update(v2, ok, mine) {
                const labels = opts.choices(v2.g.pub), k = JSON.stringify(labels);
                const wrap = box.firstElementChild;
                if (wrap.dataset.k !== k) { wrap.dataset.k = k; wrap.innerHTML = labels.map((l, i) => `<button type="button" class="qz-c" data-ch="${i}"><i>${'ABCD'[i] || i + 1}</i><span>${l}</span></button>`).join(''); }
                const sol = v2.g.sol;
                wrap.querySelectorAll('[data-ch]').forEach(b => {
                  const i = +b.dataset.ch;
                  b.disabled = !ok;
                  b.classList.toggle('pick', !!(mine && mine.v === i));
                  b.classList.toggle('good', !!(sol && sol.i === i));
                  b.classList.toggle('bad', !!(sol && mine && mine.v === i && sol.i !== i));
                });
              },
            };
          } else if (opts.kind === 'text') {
            box.innerHTML = `<form class="qz-tx" autocomplete="off"><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Cevap" placeholder="Futbolcu yaz…"></div><button class="big" type="submit">Gönder</button></form>`;
            const f = box.firstElementChild, input = f.querySelector('input');
            const ac = MP.ac(input, { submit: n => { send(n); ac.clear(); } });
            f.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (t) { send(t); ac.clear(); } };
            let was = false;
            ans = {
              update(v2, ok) {
                input.disabled = !ok; f.querySelector('button').disabled = !ok;
                input.placeholder = ok ? (opts.ph ? opts.ph(v2) : 'Futbolcu yaz…') : v2.g.stage !== 'q' ? 'Tur bitti' : local ? 'Önce kim cevaplıyor seç' : 'Bekle';
                if (ok && !was) setTimeout(() => input.focus(), 0);
                if (!ok && was) ac.clear();
                was = ok;
              },
            };
          } else ans = opts.kind(box, send, api);
        }

        function paint() {
          const g = v.g, rev = g.stage === 'rev';
          $('.qz-no').textContent = `${opts.unit || 'Soru'} ${g.i + 1} / ${g.n}`;
          $('.qz-tag').textContent = opts.tag ? opts.tag(g, v) : '';
          clock.set(g.deadline, rev ? MP.games[v.game].revMs || MP.REV : opts.mode === 'clue' && g.clue < g.nclue ? Math.ceil(v.cfg.time * 1000 / g.nclue) : v.cfg.time * 1000);
          const k = g.i + '|' + g.stage + '|' + (g.clue || 0);
          if (k !== key) { key = k; $('.qz-q').innerHTML = opts.q(g.pub, v); }
          const rv = $('.qz-rev');
          rv.hidden = !rev;
          if (rev) {
            const P = new Map(v.players.map(p => [p.id, p]));
            const mine = !local && g.ans[v.me];
            rv.innerHTML = (g.sol ? `<div class="qz-sol"><span class="mp-k">Doğru cevap</span>${opts.sol(g.sol, v)}</div>` : '<div class="qz-sol"><span class="mp-k">Tur bitti</span><b>Cevap bu oyunda gösterilmiyor</b></div>')
              + (opts.mode === 'first' ? `<p class="qz-res">${g.win ? `${MP.av(P.get(g.win).av)} <b>${esc(P.get(g.win).name)}</b> ilk bilen oldu` : 'Kimse bilemedi'}</p>`
                : mine ? `<p class="qz-res ${mine.r === R.OK ? 'ok' : 'no'}">${MP.resLabel(mine.r)}${mine.pts ? ` · +${mine.pts}` : ''}${mine.shown ? ` · ${esc(mine.shown)}` : ''}</p>` : '');
          }
          if (who) who.set(v, can);
          if (ans) ans.update(v, can(me()), local ? null : g.ans[v.me]);
          $('.qz-sb').innerHTML = MP.scoreboard(v, p => {
            const a = g.ans[p.id];
            if (rev) return a && a.pts ? `<i class="sb-p">+${a.pts}</i>` : '<i class="sb-p no">–</i>';
            return a ? '<i class="sb-ok" title="cevapladı">✓</i>' : g.lock[p.id] ? '<i class="sb-no" title="kilitli">✗</i>' : '<i class="sb-w" title="düşünüyor">…</i>';
          });
          if (g.ev && g.ev.id !== lastEv) {
            lastEv = g.ev.id;
            const e = g.ev, P = v.players.find(p => p.id === e.pid);
            if (local || e.pid === v.me) api.toast(`${local && P ? P.name + ': ' : ''}${MP.resLabel(e.r)}${e.pts ? ' +' + e.pts : ''}${e.shown ? ' · ' + e.shown : ''}`, e.r === R.OK ? 'good' : 'bad');
          }
        }
        return {
          update(nv) { v = nv; paint(); },
          destroy() { clock.stop(); if (ans && ans.destroy) ans.destroy(); },
        };
      },
      result: v => MP.resultHTML(v),
    };
  };
})(globalThis);
