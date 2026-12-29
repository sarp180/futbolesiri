// Çizim: ekranın tamamını kaplayan tek tuval. Nesneler piksel yeri ve piksel boyuyla verilir, burada dünyaya çevrilir.
//   ac()                 tuvali ve ışığı kurar
//   .hazirla(ad)         modeli kurar (bir kere), .hazir(ad) kurulmuş mu
//   .ciz(liste)          { ad, x, y, s (çap, px), rx, ry, rz, z (öne çıkma, px), k (gerilme), ka (gerilme yönü), g (gölge) }
//   .foto(ad, tuval2d, poz)  nesnenin durağan resmini başka bir tuvale basar
import { kur, model, T } from './atolye.js?v=20261229c';
import { DURUS } from './modeller.js?v=20261229c';

const D = 30, ACI = 14, BOY = 2 * D * Math.tan(ACI * Math.PI / 360), R = 1.12;
export const durus = ad => DURUS[ad] || [.24, -.42];

export function ac() {
  const tuval = document.createElement('canvas'), A = kur(tuval, { golge: 2048 }), { rend, sahne, ana } = A, kam = new T.PerspectiveCamera(ACI, 1, 4, 60), ag = new Map(), golgeler = [];
  kam.position.set(0, 0, D); rend.setClearColor(0, 0); rend.shadowMap.autoUpdate = true; rend.autoClear = true;
  let W = 1, H = 1, oran = 1, bir = 1, bos = true, tavan = 2;
  // yumuşak zemin gölgesi: ortası koyu, kenarı erir
  const gt = document.createElement('canvas'); gt.width = gt.height = 128; { const c = gt.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10; g.addColorStop(t, `rgba(34,38,74,${(1 - t) ** 2 * (1 + 2 * t)})`); } c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const gd = new T.CanvasTexture(gt); gd.colorSpace = T.SRGBColorSpace; const gg = new T.PlaneGeometry(1, 1);
  const golge = n => { while (golgeler.length <= n) { const m = new T.Mesh(gg, new T.MeshBasicMaterial({ map: gd, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = -1; m.matrixAutoUpdate = false; m.frustumCulled = false; sahne.add(m); golgeler.push(m); } return golgeler[n]; };
  const p = new T.Vector3(), q = new T.Quaternion(), qy = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), on = new T.Vector3(0, 0, 1), bir3 = new T.Vector3(1, 1, 1), eks = new T.Vector3();

  // aynı model bir karede birden çok yerde durabilir: her kopyaya ayrı ağ
  function agi(ad, n) { let l = ag.get(ad); if (!l) ag.set(ad, l = []); while (l.length <= n) { const m = new T.Mesh(model(ad), A.mal); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; sahne.add(m); l.push(m); } return l[n]; }
  function boyut(w, h) { W = w; H = h; const en = Math.min(Math.max(1.5, devicePixelRatio || 1), tavan); oran = Math.min(en, Math.sqrt(4.6e6 / (W * H))); rend.setPixelRatio(oran); rend.setSize(W, H, false); kam.aspect = W / H; kam.updateProjectionMatrix(); bir = BOY / H; bos = false; }
  // piksel → dünya; nesne kameraya döndürülür ki ekranın kenarında da ortadaki gibi görünsün
  function yer(o, w, h, b) { const z = (o.z || 0) * b, k = (D - z) / D * b; p.set((o.x - w / 2) * k, (h / 2 - o.y) * k, z); return k; }
  function koy(m, o, w, h, b) {
    const k = yer(o, w, h, b), s = o.s / 2 / R * k; v.set(-p.x, -p.y, D - p.z).normalize(); qy.setFromUnitVectors(on, v); q.setFromEuler(e.set(o.rx || 0, o.ry || 0, 0)); if (o.rz) { m1.makeRotationZ(o.rz); q.premultiply(new T.Quaternion().setFromRotationMatrix(m1)); } q.premultiply(qy);
    m.matrix.compose(p, q, v.set(s, s, s));
    if (o.k) { m1.makeRotationZ(o.ka || 0); m2.makeScale(1 + o.k, 1 / Math.sqrt(1 + o.k), 1); m1.multiply(m2).multiply(m2.makeRotationZ(-(o.ka || 0))); m2.makeTranslation(-p.x, -p.y, -p.z).premultiply(m1).premultiply(m1.makeTranslation(p.x, p.y, p.z)); m.matrix.premultiply(m2); }
    m.matrixWorldNeedsUpdate = true; return k;
  }
  function isigiAyarla(l, w, h, b) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const o of l) { const k = yer(o, w, h, b), r = o.s * .62 * k * (1 + (o.k || 0)); x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r); y0 = Math.min(y0, p.y - r); y1 = Math.max(y1, p.y + r); }
    const r = Math.max(.6, Math.hypot(x1 - x0, y1 - y0) / 2), c = ana.shadow.camera; ana.target.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); ana.position.copy(ana.target.position).add(v.set(-3.2, 6.5, 6).normalize().multiplyScalar(r + 6)); c.left = c.bottom = -r; c.right = c.top = r; c.near = .5; c.far = r * 2 + 12; c.updateProjectionMatrix(); ana.shadow.normalBias = r * .006; ana.shadow.bias = -.0005;
  }
  let acikAg = [];
  function hazirSahne(l, w, h, b) {
    acikAg.forEach(m => { m.visible = false; }); acikAg = []; golgeler.forEach(m => { m.visible = false; }); const say = {}; let g = 0;
    for (const o of l) {
      const n = say[o.ad] = (say[o.ad] || 0) + 1, m = agi(o.ad, n - 1), k = koy(m, o, w, h, b); m.visible = true; acikAg.push(m);
      if (o.g) { const u = golge(g++), z = -o.s * .75 * k; u.material.opacity = o.g; const kk = (D - z) / D * b; u.matrix.compose(p.set((o.x + o.s * (o.gx ?? .13) - w / 2) * kk, (h / 2 - o.y - o.s * (o.gy ?? .3)) * kk, z), q.identity(), v.set(o.s * 1.5 * kk, o.s * (o.gb ?? 1.4) * kk, 1)); u.matrixWorldNeedsUpdate = true; u.visible = true; }
    }
    if (l.length) isigiAyarla(l, w, h, b);
  }
  return {
    tuval, durus, boyut, hazirla: ad => { agi(ad, 0); }, hazir: ad => ag.has(ad),
    // malzemeyi ve gölge geçişini önceden derler: ilk karede takılma olmasın
    async derle(ad) { hazirSahne([{ ad, x: W / 2, y: H / 2, s: 100, g: .1 }], W, H, bir); try { await rend.compileAsync(sahne, kam); } catch (x) {} },
    ciz(l) { if (!l.length && bos) return; bos = !l.length; hazirSahne(l, W, H, bir); rend.render(sahne, kam); },
    // Resmi ekrandaki tuvalin köşesinde çizip kopyalar; aynı karede ardından ciz() çağrılmalı
    foto(ad, hedef, { px, rx, ry, rz = 0, pay = 1.24 } = {}) {
      const d = durus(ad), n = Math.min(px, tuval.width, tuval.height), k = n / oran, kk = kam.aspect, b = BOY / k; hedef.width !== n && (hedef.width = hedef.height = n);
      rend.setViewport(0, 0, k, k); rend.setScissor(0, 0, k, k); rend.setScissorTest(true); kam.aspect = 1; kam.updateProjectionMatrix(); hazirSahne([{ ad, x: k / 2, y: k / 2, s: k / pay, rx: rx ?? d[0], ry: ry ?? d[1], rz }], k, k, b); rend.render(sahne, kam);
      const c = hedef.getContext('2d'); c.clearRect(0, 0, n, n); c.drawImage(tuval, 0, tuval.height - n, n, n, 0, 0, n, n);
      rend.setScissorTest(false); rend.setViewport(0, 0, W, H); kam.aspect = kk; kam.updateProjectionMatrix(); bos = false;
    },
    // yavaş cihaz: önce keskinlik, sonra gölge kısılır
    hafiflet() { if (tavan > 1) { tavan = 1; boyut(W, H); return true; } if (rend.shadowMap.enabled) { rend.shadowMap.enabled = false; ana.castShadow = false; return true; } if (oran > .75) { tavan = .7; boyut(W, H); return true; } return false; },
    birak() { rend.dispose(); rend.forceContextLoss(); },
    olcu: () => rend.info.render, T,
  };
}
