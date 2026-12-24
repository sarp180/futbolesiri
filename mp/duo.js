// Tahtada iki kişi: aynı ekranın solunda 1. oyuncu (kırmızı), sağında 2. oyuncu (mavi), ortada soru.
// Kurallar yine mp/quiz.js ve mp/games/*.js'te; burası sadece "tek ekran + tam 2 oyuncu" görünümüdür (mp/ui.js, MP.duo[oyun]).
//   arena, xy      herkesin kendi şıkları var, aynı anda cevaplanır; tur bitene kadar kimin ne seçtiği görünmez
//   emoji, bul     önce BİLİYORUM'a basan yazar (tek klavye); yanlışta hak rakibe geçer
//   altmis         satranç saati: herkesin kendi süresi var, doğru cevap sırayı rakibe geçirir
//   kor            iki ayrı liste; rakibin o anki yerleştirmesi gizli
//   harita         sırayla işaretlenir, rakibin tahmini tur sonuna kadar gizli
(function (G) {
  const MP = G.MP, R = MP.R, esc = MP.esc;
  if (!MP.quizOpts) return;
  const LBL = { [R.OK]: 'Doğru', [R.NO]: 'Yanlış', [R.TIME]: 'Süre doldu', [R.BAD]: 'Geçersiz' };

  // İskelet: iki oyuncu paneli + orta alan. Puan tur sürerken değişmez (yoksa cevabın doğruluğu sızar).
  function frame(el, api, cls, center) {
    const side = i => `<section class="du-p" data-s="${i}"><header>${Art.who(i + 1)}<b class="du-n"></b><strong class="du-s">0</strong></header><div class="du-b"></div><p class="du-st" aria-live="polite"></p></section>`;
    el.innerHTML = `<div class="duo ${cls}">${side(0)}<div class="du-m"><div class="du-hud"><span class="du-no"></span><div class="mp-clock"><b>–</b></div><span class="du-tag"></span></div>${center}</div>${side(1)}</div>`;
    const $ = s => el.querySelector(s), clock = MP.clock($('.mp-clock'), api.now);
    const P = [0, 1].map(i => { const r = el.querySelector(`.du-p[data-s="${i}"]`); return { r, b: r.querySelector('.du-b'), name: r.querySelector('.du-n'), sc: r.querySelector('.du-s'), st: r.querySelector('.du-st'), id: null, shown: 0 }; });
    return {
      $, clock, P,
      sync(v, open, no, tag) {
        v.players.filter(p => !p.spec).slice(0, 2).forEach((p, i) => {
          const x = P[i]; x.id = p.id; x.name.textContent = p.name;
          if (open && x.shown !== p.score) { x.shown = p.score; x.sc.textContent = p.score; x.sc.classList.remove('bump'); void x.sc.offsetWidth; x.sc.classList.add('bump'); }
        });
        $('.du-no').textContent = no; $('.du-tag').textContent = tag || '';
      },
      st(i, text, kind) { const e = P[i].st; e.textContent = text || ''; e.className = 'du-st ' + (kind || ''); },
      on(i, on) { P[i].r.classList.toggle('on', !!on); },
    };
  }
  const span = (g, v, o) => (g.stage === 'rev' ? MP.games[v.game].revMs || MP.REV : o.mode === 'clue' && g.clue < g.nclue ? Math.ceil(v.cfg.time * 1000 / g.nclue) : v.cfg.time * 1000);
  const verdict = (F, i, a) => F.st(i, a ? LBL[a.r] + (a.pts ? ' +' + a.pts : '') : LBL[R.TIME], a && a.r === R.OK ? 'ok' : 'no');

  /* ---------- şıklı oyunlar ---------- */
  const choice = id => (el, api) => {
    const o = MP.quizOpts[id], F = frame(el, api, 'du-ch ' + o.cls, '<div class="du-q"></div><div class="du-rev" hidden></div>');
    let key = '', v = null;
    F.P.forEach(x => { x.b.onclick = e => { const b = e.target.closest('[data-ch]'); if (b && !b.disabled) api.send({ t: 'ans', v: +b.dataset.ch, as: x.id }); }; });
    return {
      update(nv) {
        v = nv; const g = v.g, rev = g.stage === 'rev';
        F.sync(v, rev || !Object.keys(g.ans).length, `${g.i + 1} / ${g.n}`, o.tag(g, v));
        F.clock.set(g.deadline, span(g, v, o));
        if (key !== g.i + '') {
          key = g.i + ''; F.$('.du-q').innerHTML = o.q(g.pub, v);
          F.P.forEach(x => { x.b.innerHTML = o.choices(g.pub).map((l, i) => `<button type="button" class="qz-c" data-ch="${i}">${id === 'arena' ? `<i>${'ABCD'[i]}</i>` : ''}<span>${l}</span></button>`).join(''); });
        }
        F.P.forEach((x, i) => {
          const a = g.ans[x.id];
          x.b.querySelectorAll('[data-ch]').forEach(b => {
            const k = +b.dataset.ch;
            b.disabled = rev || !!a;
            b.classList.toggle('good', !!(rev && g.sol && g.sol.i === k)); b.classList.toggle('bad', !!(rev && a && a.v === k && a.r !== R.OK));
          });
          x.r.classList.toggle('done', !rev && !!a);
          if (rev) verdict(F, i, a); else F.st(i, a ? 'Cevabın alındı' : '');
        });
        const rv = F.$('.du-rev'); rv.hidden = !rev || !g.sol; if (rev && g.sol) rv.innerHTML = o.sol(g.sol, v);
      },
      destroy() { F.clock.stop(); },
    };
  };

  /* ---------- önce basan yazar ---------- */
  const buzz = id => (el, api) => {
    const o = MP.quizOpts[id], F = frame(el, api, 'du-bz ' + o.cls, `<div class="du-q"></div>
      <form class="du-tx" autocomplete="off" hidden><label></label><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Cevap" placeholder="Futbolcunun adını yaz"></div><button class="big" type="submit">Gönder</button></form>
      <div class="du-rev" hidden></div><button type="button" class="sbtn du-skip"></button>`);
    const f = F.$('.du-tx'), input = f.querySelector('input');
    let v = null, key = '', who = null, ev = 0;
    const say = t => { if (who) api.send({ t: 'ans', v: t, as: who }); ac.clear(); };
    const ac = MP.ac(input, { submit: say });
    f.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (t) say(t); };
    F.P.forEach(x => { x.b.innerHTML = '<button type="button" class="du-buzz">BİLİYORUM</button>'; x.b.firstChild.onclick = () => api.send({ t: 'buzz', as: x.id }); });
    F.$('.du-skip').onclick = () => api.send({ t: 'skip', as: F.P[0].id });
    return {
      update(nv) {
        v = nv; const g = v.g, rev = g.stage === 'rev', bz = g.buzz, last = o.mode !== 'clue' || g.clue >= g.nclue;
        F.sync(v, true, `${g.i + 1} / ${g.n}`, o.mode === 'clue' ? `Şimdi bilen ${Math.max(250, 1000 - 150 * (g.clue - 1))} puan alır` : '');
        F.clock.set(g.deadline, bz ? 12000 : span(g, v, o));
        const k = g.i + '|' + g.stage + '|' + (g.clue || 0); if (k !== key) { key = k; F.$('.du-q').innerHTML = o.q(g.pub, v); }
        F.P.forEach((x, i) => {
          const locked = o.mode === 'first' ? !!g.lock[x.id] : g.lock[x.id] === g.clue, b = x.b.firstChild;
          b.disabled = rev || !!bz || locked;
          F.on(i, bz && bz.pid === x.id);
          F.st(i, rev ? (g.win === x.id ? 'Doğru +' + g.ans[x.id].pts : '') : bz ? (bz.pid === x.id ? 'Yaz bakalım' : 'Rakip yazıyor') : locked ? (o.mode === 'first' ? 'Bu soruda hakkın bitti' : 'Yeni ipucunu bekle') : '', rev ? 'ok' : locked ? 'no' : '');
        });
        const was = who; who = bz ? bz.pid : null; f.hidden = !who; input.disabled = !who;
        if (who) { const i = F.P.findIndex(x => x.id === who); f.dataset.s = i; f.querySelector('label').textContent = F.P[i].name.textContent + ' yazıyor'; if (who !== was) setTimeout(() => input.focus(), 0); } else if (was) ac.clear();
        const rv = F.$('.du-rev'); rv.hidden = !rev; if (rev) rv.innerHTML = (g.sol ? o.sol(g.sol, v) : '<b>Tur bitti</b>') + (g.win ? '' : '<small>Kimse bilemedi</small>');
        const sk = F.$('.du-skip'); sk.hidden = rev || !!bz; sk.textContent = last ? 'İkimiz de bilmiyoruz' : 'Sonraki ipucu';
        if (g.ev && g.ev.id !== ev) { ev = g.ev.id; if (g.ev.r !== R.OK && !rev) api.toast(g.ev.r === R.TIME ? 'Süre doldu' : g.ev.r === R.BAD ? 'Böyle bir futbolcu bulunamadı' : g.ev.shown + ' değil', 'bad'); }
      },
      destroy() { F.clock.stop(); },
    };
  };

  /* ---------- 60 Saniye: satranç saati ---------- */
  const altmis = (el, api) => {
    const F = frame(el, api, 'du-60', `<div class="s60-cat"></div>
      <form class="du-tx" autocomplete="off"><label></label><div class="xo-in"><input maxlength="40" spellcheck="false" autocapitalize="words" aria-label="Futbolcu" placeholder="Futbolcunun adını yaz"></div><button class="big" type="submit">Ekle</button></form><div class="du-rev" hidden></div>`);
    const f = F.$('.du-tx'), input = f.querySelector('input');
    let v = null, key = '', ev = 0, was = null;
    const say = n => { api.send({ t: 'say', name: n, as: v.g.turn }); ac.clear(); input.focus(); };
    const ac = MP.ac(input, { submit: say, exclude: () => new Set(v ? v.g.found.map(x => x.name) : []) });
    f.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (t) say(t); };
    F.P.forEach(x => { x.b.innerHTML = '<div class="du-time">–</div><ul class="du-found"></ul>'; });
    const iv = setInterval(() => {
      if (!v || !v.g.clock) return;
      F.P.forEach(x => {
        const g = v.g, left = Math.max(0, (g.clock[x.id] || 0) - (g.stage === 'play' && g.turn === x.id ? api.now() - g.since : 0)), t = x.b.firstChild, s = String(Math.ceil(left / 1000));
        if (t.textContent !== s) t.textContent = s; t.classList.toggle('low', left < 10000);
      });
    }, 100);
    return {
      update(nv) {
        v = nv; const g = v.g, play = g.stage === 'play';
        F.sync(v, true, `Tur ${g.round} / ${g.n}`, '');
        const k = g.round + g.cat.v; if (k !== key) { key = k; F.$('.s60-cat').innerHTML = `${MP.pic(g.cat)}<div><b>${esc(g.cat.v)}</b><small>formasını kim giydi?</small></div>`; }
        F.P.forEach((x, i) => {
          F.on(i, play && g.turn === x.id); F.st(i, play ? (g.turn === x.id ? 'Sıra sende' : g.clock[x.id] > 0 ? '' : 'Süren bitti') : (g.got[x.id] || 0) + ' futbolcu');
          x.b.lastChild.innerHTML = g.found.filter(q => q.pid === x.id).reverse().map(q => `<li>${esc(q.name)}</li>`).join('');
        });
        f.hidden = !play; input.disabled = !play;
        if (play) { const i = F.P.findIndex(x => x.id === g.turn); f.dataset.s = i; f.querySelector('label').textContent = F.P[i].name.textContent + ' yazıyor'; if (was !== g.turn) { ac.clear(); setTimeout(() => input.focus(), 0); } }
        was = play ? g.turn : null;
        const rv = F.$('.du-rev'); rv.hidden = play; if (!play) rv.innerHTML = g.missed && g.missed.length ? `<small>Aklınıza gelmeyenler</small><p>${g.missed.slice(0, 8).map(esc).join(', ')}</p>` : '<b>Süre bitti</b>';
        if (g.ev && g.ev.id !== ev) { ev = g.ev.id; if (g.ev.r !== R.OK) api.toast(g.ev.shown + ' · 2 saniye gitti', 'bad'); }
      },
      destroy() { clearInterval(iv); F.clock.stop(); },
    };
  };

  /* ---------- Kör Sıralama ---------- */
  const kor = (el, api) => {
    const F = frame(el, api, 'du-kor', '<div class="kr-card"></div><div class="du-rev" hidden></div>');
    let v = null;
    F.P.forEach(x => { x.b.onclick = e => { const b = e.target.closest('[data-sl]'); if (b && !b.disabled) api.send({ t: 'place', slot: +b.dataset.sl, as: x.id }); }; });
    return {
      update(nv) {
        v = nv; const g = v.g, rev = g.stage === 'rev';
        F.sync(v, true, `Tur ${g.round} / ${g.n}`, '');
        F.clock.set(g.deadline, rev ? 8000 : v.cfg.time * 1000);
        F.$('.kr-card').hidden = rev;
        F.$('.kr-card').innerHTML = rev ? '' : `<small>${esc(g.t)}</small><b>${esc(g.names[g.k])}</b><span>${g.k + 1} / 5</span>`;
        F.P.forEach((x, i) => {
          const bd = g.boards[x.id] || [], done = !rev && bd.includes(g.k);
          x.b.innerHTML = bd.map((it, s) => {
            const hide = done && it === g.k, full = it != null && !hide, t = rev && g.truth ? g.truth[s] === it : null;
            return `<button type="button" class="kr-s ${full ? 'full' : ''} ${t === true ? 'hit' : t === false ? 'miss' : ''}" data-sl="${s}" ${rev || done || it != null ? 'disabled' : ''}><i>${s + 1}</i><b>${full ? esc(g.names[it]) : ''}</b>${full ? '' : `<small>${s === 0 ? esc(g.top) : s === 4 ? esc(g.bot) : ''}</small>`}</button>`;
          }).join('');
          x.r.classList.toggle('done', done);
          F.st(i, rev ? '+' + (g.got[x.id] || 0) + ' puan' : done ? 'Yerleştirdin' : 'Bir yer seç', rev ? 'ok' : '');
        });
        const rv = F.$('.du-rev'); rv.hidden = !rev;
        if (rev) rv.innerHTML = `<small>Doğru sıra</small><ol class="kr-truth">${g.truth.map(i => `<li><b>${esc(g.names[i])}</b>${g.vals ? `<small>${esc(g.vals[i])}</small>` : ''}</li>`).join('')}</ol>`;
      },
      destroy() { F.clock.stop(); },
    };
  };

  /* ---------- Futbol Haritası ---------- */
  const harita = (el, api) => {
    const o = MP.quizOpts.harita, F = frame(el, api, 'du-map', '<div class="du-q"></div><div class="qz-a"></div><div class="du-rev" hidden></div>');
    let v = null, key = '';
    const map = o.kind(F.$('.qz-a'), val => api.send({ t: 'ans', v: val, as: v.g.turn }), api);
    return {
      update(nv) {
        v = nv; const g = v.g, rev = g.stage === 'rev';
        F.sync(v, rev || !Object.keys(g.ans).length, `${g.i + 1} / ${g.n}`, '');
        F.clock.set(g.deadline, rev ? 7000 : v.cfg.time * 1000);
        if (key !== g.i + '') { key = g.i + ''; F.$('.du-q').innerHTML = o.q(g.pub, v); }
        F.P.forEach((x, i) => {
          const a = g.ans[x.id]; F.on(i, !rev && g.turn === x.id);
          x.b.innerHTML = rev ? `<div class="du-km">${a && a.shown ? esc(a.shown) : '–'}</div>` : `<div class="du-turn">${g.turn === x.id ? 'Haritada stadın yerine dokun' : a ? 'İşaretlendi' : 'Sıranı bekle'}</div>`;
          F.st(i, rev ? '+' + ((a && a.pts) || 0) + ' puan' : g.turn === x.id ? 'Sıra sende' : '', rev && a && a.pts ? 'ok' : '');
        });
        map.update(v, !rev && !!g.turn);
        const rv = F.$('.du-rev'); rv.hidden = true;
      },
      destroy() { F.clock.stop(); map.destroy(); },
    };
  };
  MP.duo = { arena: choice('arena'), xy: choice('xy'), emoji: buzz('emoji'), bul: buzz('bul'), altmis, kor, harita };

  // Tahtada kuralların farklı olduğu oyunlar: "Nasıl oynanır?" bunu gösterir (mp/ui.js)
  MP.duoRules = {
    arena: c => ['Soru ortada, şıklar iki tarafta. <b>Herkes kendi tarafından</b> cevaplar.', 'Doğru cevap <b>500 puan</b>, hızlıysan <b>500\'e kadar</b> ek puan.', `Kimin ne seçtiği tur bitince görünür. ${c.rounds} soru, her biri ${c.time} saniye.`],
    xy: c => ['İki futbolcu ve bir soru çıkar. <b>Herkes kendi tarafından</b> seçer.', 'Doğru cevap <b>100 puan</b>. Üst üste bildikçe her seferinde <b>50 fazlası</b> gelir.', `${c.rounds} soru, her biri ${c.time} saniye.`],
    emoji: c => ['Emojiler bir futbolcuyu anlatır. Bilen <b>BİLİYORUM</b>\'a basar ve ismi yazar.', 'Yanlış yazarsan o soruda hakkın biter, sıra rakibinde.', `Hızlı bilen çok puan alır: <b>500 ile 1000</b> arası. ${c.rounds} soru.`],
    bul: c => ['Bir futbolcunun kulüpleri <b>ilkinden sonuncusuna</b> tek tek açılır.', 'Bilen <b>BİLİYORUM</b>\'a basar ve ismi yazar. Yanlışsa yeni ipucunu bekler.', `İlk ipucunda bilen <b>1000 puan</b> alır, her yeni ipucunda 150 azalır. ${c.rounds} futbolcu.`],
    altmis: c => [`Ortada bir takım, iki tarafta iki saat. Herkesin <b>${c.time} saniyesi</b> var.`, 'O formayı giymiş bir futbolcu yaz: <b>100 puan</b>, sıra ve saat rakibe geçer.', `Yanlış cevap <b>2 saniye</b> götürür. Saati biten durur, diğeri devam eder. ${c.rounds} tur.`],
    kor: c => ['5 futbolcu ya da kulüp <b>tek tek</b> gelir. Herkes kendi listesinde bir yere koyar.', 'Koyduğun yer <b>değişmez</b> ve sıradaki ismi bilmezsin.', `Doğru sırada duran her ikili <b>100 puan</b>. ${c.rounds} tur.`],
    harita: c => ['Bir kulüp çıkar. <b>Sırayla</b> stadının yerini haritada işaretlersiniz.', '15 km içinde <b>1000 puan</b>, uzaklaştıkça azalır.', `Rakibin nereyi seçtiği tur bitince görünür. ${c.rounds} kulüp.`],
  };
})(globalThis);
