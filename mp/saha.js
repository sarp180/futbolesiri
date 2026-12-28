// İki kişinin tek büyük sahada oynadığı oyunların ekran iskeleti (Boya Savaşı, Penguen Kapışması): üstte iki oyuncu ve süre, altta tuval.
//   MP.saha(el, api, { cls }) → { P: [{ id, i, … }], cv, c, clock, sync(v), yaz(b, kucuk), ben(v) }
//   MP.tuval(cv) → { w, h, k }: tuvali kutusuna uydurur (piksel); k: ekran pikseli → tuval pikseli
//   MP.elIp(kutu, 'kay' | 'git' | 'bas', yazi, yer) → yer: ellerin kutudaki yerleri [[x, y]…] (yoksa ortada tek el); ilk dokunuşa kadar ne yapılacağını gösteren hareketli el; { sil() }
(function (G) {
  const MP = G.MP;
  if (!MP.clock) return;
  MP.tuval = cv => {
    const r = cv.getBoundingClientRect(), k = Math.min(2, G.devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k);
    if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; }
    return { w, h, k };
  };
  MP.elIp = (kutu, hareket, yazi, yer) => {
    const e = document.createElement('div'); e.className = 'pn-ip'; e.setAttribute('aria-hidden', 'true');
    const el = s => `<svg viewBox="0 0 120 80"${s}>${hareket === 'bas' ? Rehber.C.basili() : Rehber.el(60, 22, hareket)}</svg>`;
    e.innerHTML = (yer ? yer.map(([x, y]) => el(` class="yerli" style="left:${x}px;top:${y}px"`)).join('') : el('')) + `<b>${yazi}</b>`; kutu.append(e);
    const sil = () => { kutu.removeEventListener('pointerdown', sil, true); e.classList.add('git'); setTimeout(() => e.remove(), 260); };
    kutu.addEventListener('pointerdown', sil, true);
    return { sil };
  };
  MP.saha = (el, api, { cls = '' } = {}) => {
    const local = api.role === 'local', yan = i => `<div class="sh-o" data-s="${i}"><span class="pn-who">${local ? Art.who(i + 1) : ''}</span><b class="sh-n"></b><strong class="sh-p">0</strong><i class="sh-d" hidden></i></div>`;
    el.innerHTML = `<div class="saha ${cls}" data-role="${api.role}"><header>${yan(0)}<div class="sh-m"><div class="mp-clock"><b>–</b></div><p class="sh-y" aria-live="polite"><b></b><span></span></p></div>${yan(1)}</header><div class="sh-f"><canvas></canvas><div class="sh-u"></div></div></div>`;
    const q = s => el.querySelector(s), cv = q('canvas'), clock = MP.clock(q('.mp-clock'), api.now), y = [q('.sh-y b'), q('.sh-y span')];
    const P = [...el.querySelectorAll('.sh-o')].map((r, i) => ({ i, r, id: null, p: r.querySelector('.sh-p'), d: r.querySelector('.sh-d'), son: null }));
    cv.style.touchAction = 'none';
    return {
      q, P, cv, c: cv.getContext('2d'), clock, local, kok: el.firstElementChild, ust: q('.sh-u'),
      send: (id, m) => api.send(Object.assign({}, m, local ? { as: id } : {})),
      ben: v => (local || api.role === 'display' ? -1 : v.players.filter(p => !p.spec).findIndex(p => p.id === v.me)), // −1: ikisi de bu ekranda ya da izleyici
      sync(v, puan) {
        v.players.filter(p => !p.spec).slice(0, 2).forEach((p, i) => {
          const x = P[i], s = puan ? puan(p) : p.score; x.id = p.id; x.r.querySelector('.sh-n').textContent = p.name; if (!local) x.r.querySelector('.pn-who').innerHTML = MP.av(p.av); x.r.classList.toggle('ben', p.id === v.me);
          if (x.son !== s) { x.son = s; x.p.textContent = s; x.p.classList.remove('bump'); void x.p.offsetWidth; x.p.classList.add('bump'); }
        });
      },
      yaz(a, b) { if (y[0].textContent !== a) y[0].textContent = a; if (y[1].textContent !== (b || '')) y[1].textContent = b || ''; },
    };
  };
})(globalThis);
