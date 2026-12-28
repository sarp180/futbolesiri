// Futbol dışı kapışma oyunları: tek ekranda iki kişi (solda 1 kırmızı, sağda 2 mavi) ya da tek başına.
// İnternet, oda ya da hazır soru listesi gerekmez; sorular her turda sıfırdan üretilir, bu yüzden tekrara düşmez.
//   Kapis.game(tanım) → { mount(root) }: ortak başlangıç ekranı (start.js) + sahne + sonuç ekranı. Gerçek Logo (logo.js) da bunu kullanır.
//   Kapis.halat, refleks, renk, dort, hafiza → oyunların kendisi (index.html EXPLORE listesinde)
// Görünüm: play.css (.duo iskeleti mp/duo.js ile ortak, .kp-… bu dosyanın).
const Kapis = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  const between = (a, b) => a + rnd(b - a + 1);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- sahne ----------
     o: { title, names, cls, center, solo } → iki yan panel + orta alan. solo'da yan panel yok, puan üst şeritte.
     Bütün zamanlayıcılar sahneye bağlı: oyundan çıkınca hepsi durur. */
  function stage(root, o) {
    let alive = true, clock = null; const ts = new Set(), offs = [];
    const side = i => o.solo ? '' : `<section class="du-p" data-s="${i}"><header>${Art.who(i + 1)}<b class="du-n">${esc(o.names[i])}</b><strong class="du-s">0</strong></header><div class="du-b"></div><p class="du-st" aria-live="polite"></p></section>`;
    root.innerHTML = `<section class="kp tam-o ${o.cls || ''}">
      <div class="top"><button class="back" type="button">← Çık</button><span class="crumb">${esc(o.title)}</span>${Tam.dugme || '<span></span>'}</div>
      <div class="kp-b"><div class="duo${o.solo ? ' one' : ''}">${side(0)}<div class="du-m"><div class="du-hud"><span class="du-no"></span><div class="mp-clock"><b>–</b></div><span class="du-tag"></span></div>${o.center || ''}</div>${side(1)}</div></div></section>`;
    const $ = s => root.querySelector(s);
    const P = o.solo ? [] : [0, 1].map(i => { const r = root.querySelector(`.du-p[data-s="${i}"]`); return { r, b: r.querySelector('.du-b'), sc: r.querySelector('.du-s'), st: r.querySelector('.du-st') }; });
    const S = {
      $, P, names: o.names, solo: o.solo,
      alive: () => alive,
      after(ms, fn) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); return t; },
      cancel(t) { clearTimeout(t); ts.delete(t); },
      on(el, ev, fn) { el.addEventListener(ev, fn); offs.push(() => el.removeEventListener(ev, fn)); },
      clock(ms) { if (!clock) clock = MP.clock($('.mp-clock'), () => Date.now()); clock.set(ms ? Date.now() + ms : 0, ms || 1); },
      hud(no, tag) { if (no != null) $('.du-no').textContent = no; if (tag != null) $('.du-tag').textContent = tag; },
      score(i, n) { const e = P[i].sc; if (e.textContent === String(n)) return; e.textContent = n; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); },
      st(i, text, kind) { if (!P[i]) return; P[i].st.textContent = text || ''; P[i].st.className = 'du-st ' + (kind || ''); },
      turn(i) { P.forEach((p, k) => p.r.classList.toggle('on', k === i)); },
      stop() { alive = false; ts.forEach(clearTimeout); offs.forEach(f => f()); if (clock) clock.stop(); },
      // Sonuç: iki kişide puanlar yan yana, tek başına büyük sayı + rekor. win: 0 | 1 | -1 (berabere). html: oyunun kendi sonucu
      end(r) {
        ts.forEach(clearTimeout); ts.clear(); if (clock) { clock.stop(); clock = null; }
        const two = `<h2 class="mp-win">${r.win < 0 ? 'Berabere!' : esc(o.names[r.win]) + ' kazandı!'}</h2><div class="du-end">${[0, 1].map(i => `<div data-s="${i}" class="${r.win === i ? 'win' : ''}"><b>${esc(o.names[i])}</b><strong>${esc(r.scores ? r.scores[i] : '')}</strong><small>${esc((r.subs || [])[i] || '')}</small></div>`).join('')}</div>`;
        const one = `<h2 class="mp-win">${esc(r.title || 'Bitti')}</h2><div class="kp-one"><strong>${esc(r.big)}</strong><span>${esc(r.unit || '')}</span></div>${r.note ? `<p class="kp-note">${r.note}</p>` : ''}`;
        $('.kp-b').innerHTML = `<div class="mp-center"><div class="mp-card mp-result ${o.solo ? 'kp-solo' : ''}">${r.html || (o.solo ? one : two)}${r.extra || ''}
          <div class="mp-row"><button class="big" type="button" data-again>Tekrar oyna</button><button class="big ghost" type="button" data-set>Ayarlar</button><button class="big ghost" type="button" data-home>Başka oyun seç</button></div></div></div>`;
        $('[data-again]').onclick = o.again; $('[data-set]').onclick = o.setup; $('[data-home]').onclick = o.home; o.over = true;
        $('[data-again]').focus({ preventScroll: true });
      },
    };
    $('.back').onclick = async () => { if (o.over || await Start.ask('Oyundan çıkılsın mı?', 'Bu maçın puanları silinir.', 'Çık')) o.setup(); };
    return S;
  }

  // Dokunma: parmak değer değmez çalışır (tahtada iki kişi aynı anda basabilir), klavyeyle de seçilir. el içindeki seçiciye uyan tuşlar için.
  function dokun(S, el, sel, fn) {
    const hit = e => { const b = e.target.closest(sel); return b && el.contains(b) && !b.disabled ? b : null; };
    S.on(el, 'pointerdown', e => { const b = !e.button && hit(e); if (b) { e.preventDefault(); fn(b); } });
    S.on(el, 'click', e => { const b = !e.detail && hit(e); if (b) fn(b); });
  }

  /* Çevrimiçi: d.oda = { id: MP oyunu, cfg(cfg) } varsa başlangıç ekranına "Çevrimiçi" eklenir; kuralları ve ekranı mp/games/kapis-oda.js, pembe-oda.js.
     d: { id, no, icon, title, line, list (dönülecek bölüm; varsayılan 'diger'), modes, rules(cfg), cfg, opts(cfg), note(mod, cfg), ready?, center(solo), cls, run(S, cfg, mode) } */
  function game(d) {
    return {
      mount(root) {
        let S = null, off = null; const oda = d.oda && globalThis.MP && MP.games[d.oda.id], pembe = d.list === 'pembe';
        const cfg = Object.assign({}, d.cfg, ls.get('fe.k.' + d.id, {}));
        const quit = () => { if (S) S.stop(); S = null; if (off) off(); off = null; };
        const home = () => { quit(); Home.show(d.list || 'diger'); };
        const gir = (code, o) => { quit(); off = MP.gir(root, code, Object.assign({ back: setup }, o)); };
        function setup() {
          quit(); document.documentElement.classList.toggle('pembe', pembe); // başka oyunun odasından dönülmüş olabilir
          off = Start.mount(root, {
            icon: d.icon, no: d.no, title: d.title, line: d.line, list: d.list || 'diger', modes: oda ? [...d.modes, 'online'] : d.modes, ready: d.ready && d.ready(),
            rules: m => (m === 'online' ? oda.rules(MP.cfg(oda, d.oda.cfg ? d.oda.cfg(cfg) : cfg)) : d.rules(cfg, m)), note: d.note && (m => d.note(m, cfg)),
            opts: d.opts(cfg).map(([key, label, vals, only]) => ({ label, vals, val: cfg[key], only: only && oda && key in oda.settings ? [...only, 'online'] : only, main: key === d.main, set: v => { cfg[key] = v; ls.set('fe.k.' + d.id, cfg); } })),
            join: oda && (c => { if (!MP.isCode(c)) return 'Oda kodu 5 karakterdir, örnek: K7M2Q'; gir(c, {}); }),
            go: async a => { if (a.mode !== 'online') return play(a); const code = await MP.kur(oda.id, MP.cfg(oda, d.oda.cfg ? d.oda.cfg(cfg) : cfg)); gir(code, { ad: (window.FE && FE.user && FE.user() || {}).username || a.names[0] }); },
          });
        }
        const play = ({ mode, names }) => {
          quit();
          const solo = mode === 'solo';
          S = stage(root, { title: d.title, names: mode === 'bot' ? [names[0], 'Bot'] : names, solo, cls: d.cls, center: d.center ? d.center(solo) : '', setup, home, again: () => play({ mode, names }) });
          d.run(S, cfg, mode);
        };
        setup();
        return quit;
      },
    };
  }
  const best = { get: id => ls.get('fe.k.best.' + id, 0), hit(id, v, less) { const b = best.get(id); if (!b || (less ? v < b : v > b)) { ls.set('fe.k.best.' + id, v); return true; } return false; } };
  const four = items => `<div class="kp-4">${items.map((t, i) => `<button type="button" class="qz-c" data-i="${i}">${t}</button>`).join('')}</div>`;
  const LEVEL = ['level', 'Zorluk', [[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']]];

  /* ---------- Halat Çekme: doğru işlem ipi kendi tarafına çeker ---------- */
  const OPS = {
    topla: l => { const m = [20, 100, 400][l - 1], a = between(l * 2, m), b = between(2, m); return Math.random() < .5 ? [`${a} + ${b}`, a + b] : a >= b ? [`${a} − ${b}`, a - b] : [`${b} − ${a}`, b - a]; },
    carp: l => { const a = between(2, [6, 10, 15][l - 1]), b = between(2, [6, 10, 12][l - 1]); return Math.random() < (l === 1 ? .25 : .4) ? [`${a * b} ÷ ${a}`, b] : [`${a} × ${b}`, a * b]; },
  };
  function sum(cfg, last) {
    let q; do q = OPS[cfg.op === 'karisik' ? pick(['topla', 'carp']) : cfg.op](cfg.level); while (last && q[0] === last);
    const c = new Set([q[1]]), near = [1, -1, 2, -2, 10, -10, 3, -3, 5, -5];
    while (c.size < 4) { const v = q[1] + (q[1] > 12 ? pick(near) : between(-4, 5)); if (v >= 0) c.add(v); }
    return { q: q[0], a: q[1], c: shuffle([...c]) };
  }
  const puller = (x, c, dir) => `<g transform="translate(${x} 0) scale(${dir} 1)"><g class="kp-pull"><path d="M0 178 24 138 44 178" fill="none" stroke="#33454a" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 138 6 92" stroke="${c}" stroke-width="28" stroke-linecap="round"/><path d="M8 98 50 112" stroke="#f3c9a0" stroke-width="10" stroke-linecap="round"/><circle cx="-2" cy="58" r="19" fill="#f3c9a0"/><path d="M-22 56Q-22 36-2 37T18 54Q4 54-4 46-12 56-22 56Z" fill="#10201d"/></g></g>`;
  const ROPE = `<svg class="kp-rope" viewBox="0 0 640 210" role="img" aria-label="Halat"><rect x="0" y="178" width="640" height="32" rx="10" fill="#1e302d"/><path d="M320 118v72" stroke="#fff0cc" stroke-width="5" stroke-dasharray="9 8"/><path d="M176 160v44M464 160v44" stroke-width="7" stroke-linecap="round" stroke="#5b726c"/><g class="kp-move"><path d="M96 112H544" stroke="#e0b070" stroke-width="10" stroke-linecap="round"/><path d="M320 112v-3l0 40-15-12z" fill="#ffc23d"/><rect x="314" y="98" width="12" height="28" rx="4" fill="#ffc23d"/>${puller(120, '#ff5664', 1)}${puller(196, '#ff5664', 1)}${puller(520, '#4a98ff', -1)}${puller(444, '#4a98ff', -1)}</g></svg>`;
  const halat = game({
    id: 'halat', oda: { id: 'halat' }, no: '19', icon: 'rope', title: 'Halat Çekme', line: 'İşlemi çöz, halatı kendi tarafına çek.', modes: ['two', 'bot'], cls: 'kp-halat',
    cfg: { op: 'karisik', level: 1, time: 90 },
    opts: () => [['op', 'İşlemler', [['karisik', 'Karışık'], ['topla', 'Toplama, çıkarma'], ['carp', 'Çarpma, bölme']]], LEVEL, ['time', 'Süre', [[60, '60 sn'], [90, '90 sn'], [120, '120 sn']]]],
    rules: c => ['Herkesin <b>kendi işlemi</b> var, ikiniz aynı anda çözersiniz.', 'Doğru cevap halatı <b>bir adım</b> sana çeker. Yanlış cevap rakibine çektirir.', `Halatı çizgiyi geçirecek kadar çeken kazanır. ${c.time} saniye dolarsa halat kimin tarafındaysa o kazanır.`],
    center: () => ROPE + '<p class="kp-say">Doğru cevap halatı sana çeker</p>',
    run(S, cfg, mode) {
      const WIN = 7, ok = [0, 0], no = [0, 0], q = [null, null]; let pos = 0, over = false;
      const draw = i => { q[i] = sum(cfg, q[i] && q[i].q); S.P[i].b.innerHTML = `<div class="kp-q">${q[i].q}</div>${four(q[i].c)}`; };
      const move = d => { pos += d; S.$('.kp-move').style.transform = `translateX(${pos * 18}px)`; S.$('.kp-rope').dataset.lead = pos < 0 ? 0 : pos > 0 ? 1 : ''; S.hud(null, ''); if (Math.abs(pos) >= WIN) finish(); };
      const finish = () => { if (over) return; over = true; const w = pos < 0 ? 0 : pos > 0 ? 1 : -1; S.P.forEach(p => p.b.querySelectorAll('button').forEach(b => { b.disabled = true; })); S.after(900, () => S.end({ win: w, scores: ok, subs: [0, 1].map(i => `doğru, ${no[i]} yanlış`) })); };
      const answer = (i, k) => {
        if (over) return;
        const bs = S.P[i].b.querySelectorAll('.qz-c'), good = q[i].c[k] === q[i].a;
        bs.forEach(b => { b.disabled = true; }); bs[k].classList.add(good ? 'good' : 'bad');
        if (good) { ok[i]++; S.score(i, ok[i]); S.st(i, 'Çektin!', 'ok'); } else { no[i]++; bs[q[i].c.indexOf(q[i].a)].classList.add('good'); S.st(i, 'Kaydı!', 'no'); }
        move((i ? 1 : -1) * (good ? 1 : -1));
        S.after(good ? 260 : 1100, () => { if (!over) { draw(i); S.st(i, ''); } });
      };
      S.P.forEach((p, i) => { if (mode !== 'bot' || !i) p.b.onclick = e => { const b = e.target.closest('.qz-c'); if (b && !b.disabled) answer(i, +b.dataset.i); }; draw(i); });
      S.hud('', ''); S.clock(cfg.time * 1000); S.after(cfg.time * 1000, finish);
      if (mode === 'bot') { const lv = cfg.level, tick = () => S.after([4600, 3700, 3600][lv - 1] * (.7 + Math.random() * .7), () => { if (over) return; const right = Math.random() < [.8, .88, .93][lv - 1], c = q[1].c; answer(1, right ? c.indexOf(q[1].a) : (c.indexOf(q[1].a) + 1) % 4); tick(); }); S.P[1].r.classList.add('bot'); tick(); }
    },
  });

  /* ---------- Refleks: sadece yeşilde bas ---------- */
  const TRAP = [['#ff8a1f', 'Turuncu'], ['#8b5cf6', 'Mor'], ['#2f7fe8', 'Mavi'], ['#e8c61f', 'Sarı'], ['#e8589f', 'Pembe']];
  const refleks = game({
    id: 'refleks', oda: { id: 'refleks' }, no: '20', icon: 'react', title: 'Refleks', line: 'Işık yeşil yanınca ilk basan alır. Erken basma!', modes: ['two', 'solo'], cls: 'kp-ref',
    cfg: { win: 5, trap: true },
    opts: () => [['win', 'Kaç puanda biter', [[3, '3 puan'], [5, '5 puan'], [10, '10 puan']], ['two']], ['trap', 'Tuzak renkler', [[true, 'Var'], [false, 'Yok']]]],
    rules: (c, m) => ['Ortadaki ışık kırmızı yanar. Ne zaman yeşile döneceği belli değildir.', m === 'solo' ? 'Yeşil yanınca ekrana bas. <b>5 deneme</b>, ortalaman puanındır.' : 'Yeşil yanınca <b>ilk basan</b> puanı alır.', (c.trap ? 'Arada <b>tuzak renkler</b> yanar, onlara basma. ' : '') + (m === 'solo' ? 'Erken basarsan o deneme 1000 ms sayılır.' : 'Erken basarsan puan rakibine gider.')],
    note: m => m === 'solo' && best.get('refleks') ? `Rekorun: <b>${best.get('refleks')} ms</b>` : '',
    center: solo => `<${solo ? 'button type="button"' : 'div'} class="rf-lamp" data-c="off"><b></b><small></small></${solo ? 'button' : 'div'}>`,
    run(S, cfg, mode) {
      const lamp = S.$('.rf-lamp'), solo = mode === 'solo', pts = [0, 0], tries = [], TRIES = 5; let st = 'idle', t0 = 0, timers = [], round = 0, first = null;
      const show = (c, b, s) => { lamp.dataset.c = c; lamp.style.setProperty('--l', c[0] === '#' ? c : ''); lamp.querySelector('b').textContent = b || ''; lamp.querySelector('small').textContent = s || ''; };
      const clear = () => { timers.forEach(S.cancel); timers = []; };
      const go = () => {
        round++; first = null; st = 'wait'; show('red', 'BEKLE', 'Yeşili bekle');
        S.hud(solo ? `${round} / ${TRIES}` : `Tur ${round}`, solo ? '' : `${cfg.win} puanda biter`); S.P.forEach((p, i) => S.st(i, ''));
        let at = between(1300, 4200);
        if (cfg.trap) for (let n = pick([0, 1, 1, 2]); n--;) { const c = pick(TRAP), a = at; timers.push(S.after(a, () => show(c[0], c[1].toLocaleUpperCase('tr'), 'Bu yeşil değil!')), S.after(a + 620, () => show('red', 'BEKLE', 'Yeşili bekle'))); at += 620 + between(500, 1900); }
        timers.push(S.after(at, () => { show('go', 'BAS!', ''); st = 'go'; requestAnimationFrame(() => { t0 = performance.now(); }); }));
      };
      const next = ms => { S.after(ms, () => { if (solo ? round >= TRIES : pts.some(p => p >= cfg.win)) finish(); else go(); }); };
      const finish = () => {
        if (!solo) return S.end({ win: pts[0] > pts[1] ? 0 : 1, scores: pts });
        const avg = Math.round(tries.reduce((a, b) => a + b, 0) / tries.length), rec = best.hit('refleks', avg, true);
        S.end({ title: rec ? 'Yeni rekor!' : avg < 280 ? 'Şimşek gibisin' : avg < 380 ? 'İyi refleks' : 'Biraz uykulusun', big: avg, unit: 'ms ortalama', note: 'Denemelerin: ' + tries.map(x => x + ' ms').join(', ') });
      };
      const press = i => {
        if (st === 'idle') { return; }
        if (st === 'late') { if (first !== i) { S.st(i, `${Math.round(performance.now() - t0)} ms`, ''); st = 'idle'; } return; }
        clear();
        if (st === 'wait') {
          st = 'idle';
          if (solo) { tries.push(1000); show('bad', 'ERKEN!', 'Bu deneme 1000 ms'); return next(1700); }
          pts[1 - i]++; S.score(1 - i, pts[1 - i]); S.st(i, 'Erken bastın', 'no'); S.st(1 - i, 'Puan senin', 'ok'); show('bad', 'ERKEN!', S.names[i] + ' yeşili beklemedi'); return next(2000);
        }
        const ms = Math.max(1, Math.round(performance.now() - (t0 || performance.now())));
        if (solo) { st = 'idle'; tries.push(ms); show('done', ms + ' ms', round < TRIES ? 'Sıradaki geliyor' : ''); return next(1500); }
        first = i; st = 'late'; pts[i]++; S.score(i, pts[i]); S.st(i, `${ms} ms`, 'ok'); show('done', S.names[i], `${ms} ms`); next(2000);
      };
      // pointerdown: parmak ekrana değer değmez sayılır, iki kişi aynı anda basabilir
      const bind = (el, i) => { S.on(el, 'pointerdown', e => { e.preventDefault(); press(i); }); S.on(el, 'click', e => { if (!e.detail) press(i); }); };
      if (solo) bind(lamp, 0);
      else S.P.forEach((p, i) => { p.b.innerHTML = '<button type="button" class="du-buzz">BAS</button>'; bind(p.b.firstChild, i); });
      show('off', 'HAZIR OL', solo ? 'Yeşil yanınca buraya bas' : 'Yeşil yanınca kendi tuşuna bas'); S.clock(0); S.after(1600, go);
    },
  });

  /* ---------- Renk Avı: tonu farklı kareyi bul ---------- */
  // Tahta: turlar ilerledikçe kareler çoğalır, ton farkı azalır. odd: farklı karenin numarası
  const tahta = (round, level) => {
    const n = Math.min(7, 3 + Math.floor((round - 1) / 3) + (level > 2 ? 1 : 0)), diff = Math.max([7, 5, 3.4][level - 1], [22, 16, 11][level - 1] - round * [.8, .8, .7][level - 1]);
    const h = rnd(360), s = between(45, 75), l = between(42, 62), up = Math.random() < .5 ? 1 : -1;
    return { n, odd: rnd(n * n), c: `hsl(${h} ${s}% ${l}%)`, o: `hsl(${h} ${s}% ${(l + up * diff).toFixed(1)}%)` };
  };
  const kareler = t => `<div class="rk" style="--n:${t.n};--c:${t.c};--o:${t.o}">${Array.from({ length: t.n * t.n }, (_, k) => `<button type="button" data-k="${k}" class="${k === t.odd ? 'o' : ''}" aria-label="${k + 1}. kare"></button>`).join('')}</div>`;
  const renk = game({
    id: 'renk', oda: { id: 'renk' }, no: '21', icon: 'odd', title: 'Renk Avı', line: 'Karelerden biri farklı tonda. Önce bulan alır.', modes: ['two', 'solo'], cls: 'kp-renk',
    cfg: { win: 10, level: 2 },
    opts: () => [['win', 'Kaç puanda biter', [[5, '5 puan'], [10, '10 puan'], [15, '15 puan']], ['two']], LEVEL],
    rules: (c, m) => ['Karelerin hepsi aynı renk, <b>biri biraz farklı</b>.', m === 'solo' ? '<b>60 saniyen</b> var. Bulduğun her kare 1 puan, yanlış kare <b>3 saniye</b> götürür.' : 'İkinizde de aynı tahta var. Farklı kareye <b>önce dokunan</b> puanı alır, yanlışa dokunan 1,5 saniye bekler.', 'Turlar ilerledikçe kareler çoğalır, fark azalır.'],
    note: (m, c) => m === 'solo' && best.get('renk' + c.level) ? `Bu zorlukta rekorun: <b>${best.get('renk' + c.level)}</b>` : '',
    center: solo => solo ? '<div class="rk-solo"></div>' : '<p class="kp-say">Farklı kareyi bul</p><div class="rk-goal"></div>',
    run(S, cfg, mode) {
      const solo = mode === 'solo', pts = [0, 0]; let round = 0, odd = 0, busy = false, lock = [false, false], end = 0, endT = null, over = false;
      const boxes = solo ? [S.$('.rk-solo')] : S.P.map(p => p.b);
      const go = () => {
        round++; busy = false; lock = [false, false];
        const t = tahta(round, cfg.level); odd = t.odd;
        boxes.forEach((b, i) => { b.innerHTML = kareler(t); S.st(i, ''); });
        S.hud(solo ? `${pts[0]} puan` : `Tur ${round}`, solo ? 'Farklı kareye dokun' : '');
      };
      const goal = () => { const g = S.$('.rk-goal'); if (g) g.innerHTML = `<b>${cfg.win}</b><span>puana ulaşan kazanır</span>`; };
      const time = () => { S.cancel(endT); const left = Math.max(0, end - Date.now()); S.clock(left); endT = S.after(left, finish); };
      const finish = () => {
        if (over) return; over = true;
        if (!solo) return S.end({ win: pts[0] > pts[1] ? 0 : 1, scores: pts });
        const rec = pts[0] > 0 && best.hit('renk' + cfg.level, pts[0]);
        S.end({ title: rec ? 'Yeni rekor!' : 'Süre doldu', big: pts[0], unit: 'kare buldun' });
      };
      const tap = (i, k) => {
        if (busy || over || lock[i]) return;
        const box = boxes[i], cell = box.querySelector(`[data-k="${k}"]`);
        if (k !== odd) {
          cell.classList.add('x');
          if (solo) { end -= 3000; time(); S.hud(null, '3 saniye gitti'); return; }
          lock[i] = true; box.firstChild.classList.add('lock'); S.st(i, 'Yanlış, bekle', 'no');
          return S.after(1500, () => { if (!busy && box.firstChild) { lock[i] = false; box.firstChild.classList.remove('lock'); S.st(i, ''); } });
        }
        busy = true; pts[i]++; boxes.forEach(b => b.querySelector('.o').classList.add('hit'));
        if (solo) { S.hud(`${pts[0]} puan`, ''); return S.after(260, go); }
        S.score(i, pts[i]); S.st(i, 'Buldun!', 'ok'); S.st(1 - i, ''); S.after(pts[i] >= cfg.win ? 1100 : 900, () => pts[i] >= cfg.win ? finish() : go());
      };
      boxes.forEach((b, i) => S.on(b, 'pointerdown', e => { const c = e.target.closest('[data-k]'); if (c) { e.preventDefault(); tap(i, +c.dataset.k); } }));
      boxes.forEach((b, i) => S.on(b, 'click', e => { const c = e.target.closest('[data-k]'); if (c && !e.detail) tap(i, +c.dataset.k); }));
      goal(); go(); if (solo) { end = Date.now() + 60000; time(); } else S.clock(0);
    },
  });

  /* ---------- Dört Taş ---------- */
  const COLS = 7, ROWS = 6;
  const LINES = (() => { const l = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const x = [0, 1, 2, 3].map(k => [r + dr * k, c + dc * k]); if (x.every(([a, b]) => a >= 0 && a < ROWS && b >= 0 && b < COLS)) l.push(x.map(([a, b]) => a * COLS + b)); } return l; })();
  const c4 = {
    drop(b, c) { for (let r = ROWS - 1; r >= 0; r--) if (b[r * COLS + c] < 0) return r * COLS + c; return -1; },
    line: b => LINES.find(l => b[l[0]] >= 0 && l.every(i => b[i] === b[l[0]])) || null,
    value(b, me) { let v = 0; for (const l of LINES) { let a = 0, o = 0; for (const i of l) if (b[i] === me) a++; else if (b[i] >= 0) o++; if (!o) v += [0, 1, 6, 40][a] || 0; else if (!a) v -= [0, 1, 6, 48][o] || 0; } for (let r = 0; r < ROWS; r++) v += b[r * COLS + 3] === me ? 3 : 0; return v; },
    // alfa-beta araması; order: ortadaki sütunlar önce
    search(b, me, depth, a = -1e9, z = 1e9, who = me) {
      if (c4.line(b)) return [who === me ? -1e6 - depth : 1e6 + depth, -1];
      const moves = [3, 2, 4, 1, 5, 0, 6].filter(c => b[c] < 0);
      if (!moves.length) return [0, -1];
      if (!depth) return [c4.value(b, me), -1];
      let bs = who === me ? -1e9 : 1e9, bc = moves[0];
      for (const c of moves) {
        const i = c4.drop(b, c); b[i] = who; const v = c4.search(b, me, depth - 1, a, z, 1 - who)[0]; b[i] = -1;
        if (who === me ? v > bs : v < bs) { bs = v; bc = c; }
        if (who === me) a = Math.max(a, v); else z = Math.min(z, v);
        if (a >= z) break;
      }
      return [bs, bc];
    },
  };
  const C4 = `<div class="c4" role="grid" aria-label="Dört Taş tahtası">${Array.from({ length: COLS }, (_, c) => `<button type="button" class="c4-c" data-c="${c}" aria-label="${c + 1}. sütun">${'<i></i>'.repeat(ROWS)}</button>`).join('')}</div>`;
  const dort = game({
    id: 'dort', oda: { id: 'dort' }, no: '22', icon: 'four', title: 'Dört Taş', line: 'Taşları sırayla bırak, dördünü yan yana diz.', modes: ['two', 'bot'], cls: 'kp-dort',
    cfg: { win: 2, level: 2 },
    opts: () => [['win', 'Kaç kazanan alır', [[1, 'Tek oyun'], [2, '2 galibiyet'], [3, '3 galibiyet']]], [...LEVEL, ['bot']]],
    rules: c => ['Sırası gelen bir sütuna dokunur, taşı en alta düşer.', 'Dört taşını <b>yatay, dikey ya da çapraz</b> yan yana getiren oyunu alır.', c.win > 1 ? `${c.win} oyun kazanan maçı alır. Her oyuna sırayla başlanır.` : 'Tahta dolarsa berabere biter.'],
    center: () => C4,
    run(S, cfg, mode) {
      const wins = [0, 0]; let b, turn = 0, start = 0, busy = true, n = 0;
      const cell = i => S.$(`[data-c="${i % COLS}"]`).children[Math.floor(i / COLS)];
      const say = () => { S.turn(turn); [0, 1].forEach(i => { S.st(i, i === turn ? (mode === 'bot' && i ? 'Düşünüyor…' : 'Sıra sende') : ''); S.P[i].b.innerHTML = `<div class="c4-coin" data-p="${i}"></div>`; }); S.$('.c4').dataset.t = turn; };
      const fresh = () => { n++; b = Array(COLS * ROWS).fill(-1); S.$('.c4').querySelectorAll('i').forEach(x => { x.className = ''; }); turn = start; start = 1 - start; busy = false; S.hud(cfg.win > 1 ? `${n}. oyun` : '', cfg.win > 1 ? `${cfg.win} galibiyete ulaşan kazanır` : ''); say(); bot(); };
      const play = c => {
        const i = c4.drop(b, c); if (busy || i < 0) return;
        b[i] = turn; const e = cell(i); e.style.setProperty('--r', Math.floor(i / COLS) + 1); e.className = 'p' + turn + ' fall';
        const l = c4.line(b);
        if (l) { busy = true; const w = turn; wins[w]++; S.after(500, () => { l.forEach(k => cell(k).classList.add('w')); S.score(w, wins[w]); S.st(w, 'Dört taş!', 'ok'); S.st(1 - w, ''); S.after(2200, () => wins[w] >= cfg.win ? S.end({ win: w, scores: wins }) : fresh()); }); return; }
        if (b.every(x => x >= 0)) { busy = true; S.st(0, 'Berabere'); S.st(1, 'Berabere'); return S.after(2000, () => cfg.win === 1 ? S.end({ win: -1, scores: wins }) : fresh()); }
        turn = 1 - turn; say(); bot();
      };
      const bot = () => { if (mode !== 'bot' || turn !== 1 || busy) return; busy = true; S.after(700, () => { const lv = cfg.level; let c = c4.search(b.slice(), 1, [2, 4, 6][lv - 1])[1]; if (lv === 1 && Math.random() < .3) c = pick([0, 1, 2, 3, 4, 5, 6].filter(x => b[x] < 0)); busy = false; play(c); }); };
      S.$('.c4').onclick = e => { const c = e.target.closest('[data-c]'); if (c && !(mode === 'bot' && turn === 1)) play(+c.dataset.c); };
      S.clock(0); fresh();
    },
  });

  /* ---------- Hafıza Kartları: kartların yüzünde logolar (logo-data.js) ---------- */
  const hafiza = game({
    id: 'hafiza', oda: { id: 'hafiza' }, no: '23', icon: 'cards', title: 'Hafıza Kartları', line: 'Aynı logoyu saklayan iki kartı bul.', modes: ['two', 'solo'], cls: 'kp-haf', main: 'n',
    cfg: { n: 20 }, ready: () => Logo.load(),
    opts: () => [['n', 'Kaç kart', [[12, '12 kart'], [20, '20 kart'], [30, '30 kart']]]],
    rules: (c, m) => ['Kartlar kapalı durur. Her seferinde <b>iki kart</b> açarsın.', m === 'solo' ? 'Eşi bulunan kartlar açık kalır. Bütün çiftleri <b>en az denemede</b> bul.' : 'Eşini bulan <b>1 puan</b> alır ve bir daha oynar. Bulamazsa sıra rakibe geçer.', m === 'solo' ? '' : 'En çok çifti bulan kazanır.'].filter(Boolean),
    note: (m, c) => m === 'solo' && best.get('hafiza' + c.n) ? `${c.n} kartta rekorun: <b>${best.get('hafiza' + c.n)} deneme</b>` : '',
    center: () => '<div class="hf"></div>',
    run(S, cfg, mode) {
      const solo = mode === 'solo', pts = [0, 0], box = S.$('.hf'), set = Logo.sample(cfg.n / 2); let turn = 0, open = [], busy = false, left = cfg.n / 2, tries = 0;
      const deck = shuffle([...set, ...set]); box.style.setProperty('--k', cfg.n);
      box.innerHTML = deck.map((l, i) => `<button type="button" class="hf-c" data-i="${i}" aria-label="${i + 1}. kart, kapalı"><span class="hf-f"></span><span class="hf-b">${Logo.svg(l)}</span></button>`).join('');
      const say = () => { if (solo) return S.hud(`${tries} deneme`, `${left} çift kaldı`); S.turn(turn); [0, 1].forEach(i => S.st(i, i === turn ? 'Sıra sende' : '')); S.hud(`${left} çift kaldı`, ''); };
      const flip = (e, on) => { e.classList.toggle('up', on); e.setAttribute('aria-label', `${+e.dataset.i + 1}. kart, ${on ? deck[+e.dataset.i].n : 'kapalı'}`); };
      box.onclick = e => {
        const c = e.target.closest('.hf-c'); if (!c || busy || c.classList.contains('up')) return;
        flip(c, true); open.push(c); if (open.length < 2) return;
        const [a, z] = open; open = []; busy = true; tries++;
        if (deck[+a.dataset.i] === deck[+z.dataset.i]) {
          left--; S.after(420, () => { [a, z].forEach(x => { x.classList.add('ok'); x.dataset.p = solo ? '' : turn; }); if (!solo) { pts[turn]++; S.score(turn, pts[turn]); } busy = false; say(); if (!solo) S.st(turn, 'Buldun, bir daha!', 'ok'); if (!left) S.after(1000, finish); });
        } else S.after(1150, () => { flip(a, false); flip(z, false); busy = false; if (!solo) turn = 1 - turn; say(); });
        if (solo) say();
      };
      const finish = () => {
        if (!solo) return S.end({ win: pts[0] === pts[1] ? -1 : pts[0] > pts[1] ? 0 : 1, scores: pts, subs: ['çift', 'çift'] });
        const rec = best.hit('hafiza' + cfg.n, tries, true); S.end({ title: rec ? 'Yeni rekor!' : 'Hepsini buldun', big: tries, unit: 'denemede' });
      };
      S.clock(0); say();
    },
  });

  return { game, stage, dokun, best, four, shuffle, pick, rnd, between, esc, halat, refleks, renk, dort, hafiza, _t: { sum, c4, tahta, kareler, TRAP, ROPE, C4 } };
})();
globalThis.Kapis = Kapis; // oda sunucusu da (worker/rooms.js) bu dosyadaki üretimleri kullanır
