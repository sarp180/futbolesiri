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
          if (!local) { x.r.dataset.s = ps.indexOf(p) % 2; x.r.querySelector('.pn-who').textContent = p.av; }
          if (open && x.shown !== p.score) { x.shown = p.score; x.sc.textContent = p.score; x.sc.classList.remove('bump'); void x.sc.offsetWidth; x.sc.classList.add('bump'); }
        });
        el.firstElementChild.classList.toggle('no-p', !P.some(x => x.id));
        $('.du-no').textContent = no || ''; $('.du-tag').textContent = tag || '';
        if (!local) $('.qz-sb').innerHTML = MP.scoreboard(v, mark);
      },
      st(x, text, kind) { x.s.textContent = text || ''; x.s.className = 'du-st ' + (kind || ''); },
    };
  };
  // Parmakla sürükleme: her alanın kendi parmağı olur, iki kişi aynı anda dokunabilir. f: { down(p), move(p), up(p) }; p = { x, y } (0–w, 0–h)
  MP.surukle = (node, w, h, f) => {
    let id = null;
    const at = e => { const r = node.getBoundingClientRect(), k = Math.min(r.width / w, r.height / h); return { x: (e.clientX - r.left - (r.width - w * k) / 2) / k, y: (e.clientY - r.top - (r.height - h * k) / 2) / k, e }; };
    node.style.touchAction = 'none';
    node.addEventListener('pointerdown', e => { if (id !== null || (e.button && e.pointerType === 'mouse')) return; if (f.down(at(e)) === false) return; id = e.pointerId; try { node.setPointerCapture(id); } catch (x) {} e.preventDefault(); });
    node.addEventListener('pointermove', e => { if (e.pointerId === id) for (const c of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) f.move(at(c)); });
    const end = e => { if (e.pointerId !== id) return; id = null; f.up && f.up(at(e)); };
    node.addEventListener('pointerup', end); node.addEventListener('pointercancel', end);
  };
  MP.sakin = () => document.documentElement.dataset.anim === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
})(globalThis);
