// Herkesin kendi alanında aynı anda oynadığı oyunların ekran iskeleti (Göz Kararı, Hafızadan Çiz, Yörünge).
//   tahtada iki kişi (local)  → solda 1. oyuncunun alanı, sağda 2. oyuncunun alanı, ortada soru ve süre
//   çevrimiçi / telefon       → kendi alanın ve yanında soru, süre, puan durumu
//   ekran (telefonlar kumanda) → sadece soru, süre, puan durumu
// MP.pano(el, api, { cls, center }) → { $, P: [{ i, id, b, st }], sync(v, …) , … }; P sadece bu ekranda oynayanlar.
(function (G) {
  const MP = G.MP;
  if (!MP.scoreboard) return;
  MP.pano = (el, api, { cls = '', center = '' }) => {
    const local = api.role === 'local', display = api.role === 'display';
    const side = i => `<section class="du-p" data-i="${i}" data-s="${i}"><header><span class="pn-who">${local ? Art.who(i + 1) : ''}</span><b class="du-n"></b><strong class="du-s">0</strong></header><div class="du-b"></div><p class="du-st" aria-live="polite"></p></section>`;
    el.innerHTML = `<div class="duo pano ${cls}" data-role="${api.role}">${display ? '' : side(0)}<div class="du-m"><div class="du-hud"><span class="du-no"></span><div class="mp-clock"><b>–</b></div><span class="du-tag"></span></div>${center}${local ? '' : '<ol class="qz-sb"></ol>'}</div>${local ? side(1) : ''}</div>`;
    const $ = s => el.querySelector(s), clock = MP.clock($('.mp-clock'), api.now);
    const P = [...el.querySelectorAll('.du-p')].map((r, i) => ({ i, r, id: null, b: r.querySelector('.du-b'), n: r.querySelector('.du-n'), sc: r.querySelector('.du-s'), s: r.querySelector('.du-st'), shown: 0 }));
    return {
      $, P, clock, local, display,
      send: (x, m) => api.send(Object.assign({}, m, local ? { as: x.id } : {})),
      // open: puanlar güncellensin mi; tur sürerken doğru cevabı ele vermesin diye beklenebilir
      sync(v, open, no, tag, mark) {
        const ps = v.players.filter(p => !p.spec);
        P.forEach((x, i) => {
          const p = local ? ps[i] : ps.find(q => q.id === v.me);
          x.r.hidden = !p; if (!p) return; // izleyicinin alanı yok
          x.id = p.id; x.n.textContent = p.name;
          if (!local) { x.r.dataset.s = ps.indexOf(p) % 2; x.r.querySelector('.pn-who').innerHTML = MP.av(p.av); }
          if (open && x.shown !== p.score) { x.shown = p.score; x.sc.textContent = p.score; x.sc.classList.remove('bump'); void x.sc.offsetWidth; x.sc.classList.add('bump'); }
        });
        el.firstElementChild.classList.toggle('no-p', !P.some(x => x.id)); el.firstElementChild.classList.toggle('solo', ps.length === 1);
        $('.du-no').textContent = no || ''; $('.du-tag').textContent = tag || '';
        if (!local) $('.qz-sb').innerHTML = MP.scoreboard(v, mark);
      },
      // Tek başına: sorunun yerine canlı rekor yarışı ("Rekora 15 kaldı" ve dolan çubuk). ilk: rekor yokken gösterilen ipucu
      rekor(v, ilk) {
        const ask = $('.pn-ask'), r = MP.rekor.al(MP.rekor.ad(v.game, v.cfg)), p = (v.players.find(x => !x.spec) || {}).score || 0, y = n => n.toLocaleString('tr-TR');
        let c = $('.yn-rk'); if (!c) { c = document.createElement('div'); c.className = 'yn-rk'; c.innerHTML = '<i></i>'; ask.after(c); }
        c.hidden = !r; c.classList.toggle('gecti', !!r && p > r); c.style.setProperty('--u', r ? Math.min(1, p / r).toFixed(3) : 0);
        ask.querySelector('b').textContent = !r ? 'Rekor kır' : p > r ? 'Yeni rekor!' : p === r ? 'Rekora denk!' : `Rekora ${y(r - p)} kaldı`;
        ask.querySelector('span').textContent = r ? `En iyi ${y(r)}` : ilk;
      },
      st(x, text, kind) { x.s.textContent = text || ''; x.s.className = 'du-st ' + (kind || ''); },
    };
  };
  // Başlangıç sayacı: herkes aynı anda başlasın diye 3, 2, 1. set(an): o ana kadar sayar, 0 gizler
  MP.sayac = (el, now) => {
    const e = document.createElement('div'); e.className = 'yn-say'; e.hidden = true; e.setAttribute('role', 'status'); el.append(e);
    let dl = 0, raf = 0;
    const loop = () => { raf = requestAnimationFrame(loop); const n = Math.ceil((dl - now()) / 1000), t = n > 0 ? String(Math.min(3, n)) : ''; if (e.hidden !== !t) e.hidden = !t; if (t && e.textContent !== t) { e.textContent = t; e.classList.remove('vur'); void e.offsetWidth; e.classList.add('vur'); } };
    loop();
    return { set(d) { dl = d; }, stop() { cancelAnimationFrame(raf); e.remove(); } };
  };
  // Parmakla sürükleme: her alanın kendi parmağı olur, iki kişi aynı anda dokunabilir. f: { down(p), move(p), up(p) }; p = { x, y } (0–w, 0–h). Ölçü ekran dönünce değişiyorsa: surukle(node, () => [w, h], f)
  MP.surukle = (node, w, h, f) => {
    if (typeof w === 'function') f = h;
    let id = null; const olcu = typeof w === 'function' ? w : null;
    const at = e => { if (olcu) [w, h] = olcu(); const r = node.getBoundingClientRect(), k = Math.min(r.width / w, r.height / h); return { x: (e.clientX - r.left - (r.width - w * k) / 2) / k, y: (e.clientY - r.top - (r.height - h * k) / 2) / k, e }; };
    node.style.touchAction = 'none';
    node.addEventListener('pointerdown', e => { if (id !== null || (e.button && e.pointerType === 'mouse')) return; if (f.down(at(e)) === false) return; id = e.pointerId; try { node.setPointerCapture(id); } catch (x) {} e.preventDefault(); });
    node.addEventListener('pointermove', e => { if (e.pointerId === id) for (const c of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) f.move(at(c)); });
    const end = e => { if (e.pointerId !== id) return; id = null; f.up && f.up(at(e)); };
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
  };
  // Dik ekran mı, yatık telefon mu: çizimini ona göre döndüren oyunlar için
  const dik = matchMedia('(max-aspect-ratio:1/1)'), yatik = matchMedia('(max-height:500px) and (min-aspect-ratio:1/1)');
  const telDik = matchMedia('(max-width:600px) and (max-aspect-ratio:1/1)');
  MP.dik = () => dik.matches; MP.yatik = () => yatik.matches; MP.telDik = () => telDik.matches;
  MP.sakin = () => document.documentElement.dataset.anim === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
})(globalThis);
