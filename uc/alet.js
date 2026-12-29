// Model aletleri: her model basit parçalardan (kutu, silindir, boru, levha, torna) kurulur ve tek geometriye kaynaştırılır.
// Renk, pürüz, metallik ve ışıma köşe noktalarında durur; böylece bütün modeller tek malzemeyle, model başına tek çizimle basılır.
import * as T from './three.js?v=20261229c';

// malzeme: [renk, pürüz, metallik, ışıma]
export const M = {
  ak: ['#f8f6f1', .34], sut: ['#ffffff', .22], kara: ['#1c1b29', .3], gece: ['#262a4d', .34], kirmizi: ['#e5243a', .26], mavi: ['#1f62ea', .26], sari: ['#ffbf12', .28], yesil: ['#14a354', .32], pembe: ['#ff5a9c', .3],
  turuncu: ['#ff7a1c', .3], mor: ['#7440ea', .3], buz: ['#a9e3ff', .12], gok: ['#57b7f5', .28], ten: ['#f0b88d', .5], celik: ['#d3d8e0', .24, 1], koyu: ['#666d7c', .34, .9], altin: ['#ffc23d', .24, 1], ahsap: ['#b8723a', .5], kahve: ['#7a431f', .55],
  lastik: ['#2b2b33', .78], krem: ['#f4dfb6', .6], bordo: ['#9c1530', .4], cim: ['#3fb45f', .7], cim2: ['#33a052', .7], yol: ['#4c5163', .75], nane: ['#4fd8b4', .3], gul: ['#ffb3c6', .4], ates: ['#ff6a0a', .5, 0, .5], kor: ['#ffc21f', .5, 0, .55], isik: ['#fff3c4', .4, 0, .7],
};
const gecici = new T.Vector3();

// Keskin kenarları koruyup eğri yüzeyleri yumuşatan normal hesabı (levhalar ve elle kurulan yüzeyler için)
function yumusat(g, aci = 38) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, n = p.count, yuz = new Float32Array(n), es = new Map(), c = Math.cos(aci * Math.PI / 180), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), birim = new Float32Array(n);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d); const u = b.length() || 1;
    yuz[i] = b.x; yuz[i + 1] = b.y; yuz[i + 2] = b.z; birim[i] = b.x / u; birim[i + 1] = b.y / u; birim[i + 2] = b.z / u;
    for (let k = 0; k < 3; k++) { const h = Math.round(p.getX(i + k) * 2e4) + ',' + Math.round(p.getY(i + k) * 2e4) + ',' + Math.round(p.getZ(i + k) * 2e4); let l = es.get(h); if (!l) es.set(h, l = []); l.push(i, i + k); }
  }
  const N = new Float32Array(n * 3);
  for (const l of es.values()) for (let q = 0; q < l.length; q += 2) {
    const f = l[q]; let x = 0, y = 0, z = 0;
    for (let r = 0; r < l.length; r += 2) { const o = l[r]; if (birim[f] * birim[o] + birim[f + 1] * birim[o + 1] + birim[f + 2] * birim[o + 2] > c) { x += yuz[o]; y += yuz[o + 1]; z += yuz[o + 2]; } }
    const u = Math.hypot(x, y, z) || 1, v = l[q + 1] * 3; N[v] = x / u; N[v + 1] = y / u; N[v + 2] = z / u;
  }
  g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
}

export class Yap {
  constructor() { this.l = []; this.m = new T.Matrix4(); }
  // içindekileri taşır, döndürür, büyütür
  grup(p, r, s, f) { const e = this.m; this.m = e.clone().multiply(mat(p, r, s)); f(this); this.m = e; return this; }
  ekle(g, m, p, r, s) { this.l.push([g, typeof m === 'string' ? M[m] || [m, .32] : m, this.m.clone().multiply(mat(p, r, s))]); return this; }
  kutu(m, [w, h, d], b = .05, p, r) { if (b <= .015) return this.ekle(new T.BoxGeometry(w, h, d), m, p, r); return this.ekle(new T.RoundedBoxGeometry(w, h, d, b <= .04 ? 1 : b < .08 ? 2 : 3, Math.min(b, w / 2.01, h / 2.01, d / 2.01)), m, p, r); }
  kure(m, y, p, s, r, n = 28) { return this.ekle(new T.SphereGeometry(y, n, Math.round(n * .7)), m, p, r, s); }
  halka(m, R, y, p, r, a = Math.PI * 2, n = 12) { return this.ekle(new T.TorusGeometry(R, y, n, Math.max(8, Math.round(a / Math.PI * 24))), m, p, r); }
  // kenarları yuvarlatılmış silindir / koni (dikey eksende); b: yuvarlama
  sil(m, y, h, p, r, { b = .03, ust = y, n = 40 } = {}) {
    const q = [[.0001, h / 2]], k = Math.min(b, h / 2.02, y * .98, Math.max(ust, .001) * .98), e = 4; if (ust - k * 1.6 > .01) q.push([ust - k * 1.6, h / 2]);
    for (let i = 0; i <= e; i++) { const t = i / e * Math.PI / 2; q.push([ust - k + k * Math.sin(t), h / 2 - k + k * Math.cos(t)]); }
    for (let i = 0; i <= e; i++) { const t = i / e * Math.PI / 2; q.push([y - k + k * Math.cos(t), -h / 2 + k - k * Math.sin(t)]); }
    if (y - k * 1.6 > .01) q.push([y - k * 1.6, -h / 2]); q.push([.0001, -h / 2]); return this.torna(m, q, p, r, n);
  }
  torna(m, q, p, r, n = 40, bas = 0, tam = Math.PI * 2) { return this.ekle(new T.LatheGeometry(q.map(v => new T.Vector2(Math.max(.0001, v[0]), v[1])).reverse(), n, bas, tam), m, p, r); }
  // iki nokta arası yuvarlak uçlu çubuk
  cub(m, a, b, y, y2 = y, n = 14) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), u = A.distanceTo(B), q = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; q.push([y2 * Math.sin(t), u / 2 + y2 * Math.cos(t)]); } for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2; q.push([y * Math.cos(t), -u / 2 - y * Math.sin(t)]); }
    const g = new T.LatheGeometry(q.map(v => new T.Vector2(Math.max(.0001, v[0]), v[1])).reverse(), n); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return this.ekle(g, m, A.add(B).multiplyScalar(.5).toArray());
  }
  // noktalardan geçen boru, uçları yuvarlak
  boru(m, nk, y, { kapali = false, n = 0, k = 10, duz = false, uc = true } = {}, p, r, s) {
    const v = nk.map(q => new T.Vector3(q[0], q[1], q[2] || 0)), e = new T.CatmullRomCurve3(v, kapali, 'catmullrom', duz ? 0 : .5);
    this.ekle(new T.TubeGeometry(e, n || nk.length * 7, y, k, kapali), m, p, r, s);
    if (!kapali && uc) this.grup(p, r, s, () => { this.kure(m, y, v[0].toArray(), 1, 0, k + 2); this.kure(m, y, v[v.length - 1].toArray(), 1, 0, k + 2); }); return this;
  }
  // kenarı pahlı levha: şekil z ekseninde kalınlaşır, ortası z=0
  lev(m, sekil, d, b = .03, p, r, s, n = 14) { const g = new T.ExtrudeGeometry(sekil, { depth: Math.max(.001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: b < .015 ? 1 : b < .04 ? 2 : 3, curveSegments: n }); g.translate(0, 0, -(d - 2 * b) / 2); return this.ekle(yumusat(g), m, p, r, s); }
  // f(u, v) → [x, y, z]; u ve v 0…1
  yuzey(m, f, nu, nv, p, r, s) {
    const q = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = f(i / nu, j / nv), b = f((i + 1) / nu, j / nv), c = f((i + 1) / nu, (j + 1) / nv), d = f(i / nu, (j + 1) / nv); q.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(q), 3)); return this.ekle(yumusat(g, 62), m, p, r, s);
  }
  bitir() {
    let nv = 0, ni = 0; for (const [g] of this.l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Int16Array(nv * 3), C = new Uint8Array(nv * 3), X = new Uint8Array(nv * 3), I = new Uint32Array(ni), nm = new Nor(), c = new T.Color(); let v = 0, i = 0;
    for (const [g, ml, mt] of this.l) {
      const p = g.attributes.position, n = g.attributes.normal; nm.kur(mt); c.set(ml[0]);
      for (let k = 0; k < p.count; k++) {
        const o = (v + k) * 3; gecici.fromBufferAttribute(p, k).applyMatrix4(mt); P[o] = gecici.x; P[o + 1] = gecici.y; P[o + 2] = gecici.z;
        gecici.fromBufferAttribute(n, k); nm.uygula(gecici); N[o] = gecici.x * 32767; N[o + 1] = gecici.y * 32767; N[o + 2] = gecici.z * 32767; C[o] = Math.round(c.r * 255); C[o + 1] = Math.round(c.g * 255); C[o + 2] = Math.round(c.b * 255); X[o] = ml[1] * 255; X[o + 1] = (ml[2] || 0) * 255; X[o + 2] = (ml[3] || 0) * 255;
      }
      const ters = mt.determinant() < 0;
      if (g.index) for (let k = 0; k < g.index.count; k += 3) { I[i++] = v + g.index.getX(k); I[i++] = v + g.index.getX(k + (ters ? 2 : 1)); I[i++] = v + g.index.getX(k + (ters ? 1 : 2)); } else for (let k = 0; k < p.count; k += 3) { I[i++] = v + k; I[i++] = v + k + (ters ? 2 : 1); I[i++] = v + k + (ters ? 1 : 2); }
      v += p.count; g.dispose();
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('color', new T.BufferAttribute(C, 3, true)); g.setAttribute('pm', new T.BufferAttribute(X, 3, true)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
  }
}
// eşit olmayan büyütmede de doğru normal: ters matrisin devriği
class Nor { kur(m) { this.e = m.clone().invert().elements; } uygula(v) { const e = this.e, { x, y, z } = v; return v.set(e[0] * x + e[1] * y + e[2] * z, e[4] * x + e[5] * y + e[6] * z, e[8] * x + e[9] * y + e[10] * z).normalize(); } }
const _e = new T.Euler(), _q = new T.Quaternion();
function mat(p, r, s) { p = p || [0, 0, 0]; r = r || [0, 0, 0]; const b = s == null ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s; return new T.Matrix4().compose(new T.Vector3(...p), _q.setFromEuler(_e.set(...r)).clone(), new T.Vector3(...b)); }

/* ---------------- şekiller ---------------- */
export const cok = l => { const s = new T.Shape(); l.forEach((q, i) => i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])); s.closePath(); return s; };
export const daire = (r, x = 0, y = 0) => new T.Shape().absarc(x, y, r, 0, Math.PI * 2, false);
export const delik = (s, ...l) => { l.forEach(([x, y, r]) => s.holes.push(new T.Path().absarc(x, y, r, 0, Math.PI * 2, true))); return s; };
export const dort = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
// köşeleri yuvarlatılmış yıldız
export const yildiz = (R, ic = .5, n = 5, y = .12) => { const q = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? R * ic : R; q.push([r * Math.cos(a), r * Math.sin(a)]); } return yuv(q, R * y); };
// çokgenin köşelerini yuvarlatır
export function yuv(q, r) {
  const s = new T.Shape(), n = q.length; for (let i = 0; i < n; i++) { const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, u * .45, v * .45), A = [b[0] + (a[0] - b[0]) / u * k, b[1] + (a[1] - b[1]) / u * k], C = [b[0] + (c[0] - b[0]) / v * k, b[1] + (c[1] - b[1]) / v * k]; i ? s.lineTo(...A) : s.moveTo(...A); s.quadraticCurveTo(b[0], b[1], ...C); } s.closePath(); return s;
}
export const kalp = r => { const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * .5, -r * .55, -r * 1.15, -r * .1, -r * 1.05, r * .42); s.bezierCurveTo(-r * .95, r * .95, -r * .25, r * 1.02, 0, r * .45); s.bezierCurveTo(r * .25, r * 1.02, r * .95, r * .95, r * 1.05, r * .42); s.bezierCurveTo(r * 1.15, -r * .1, r * .5, -r * .55, 0, -r); return s; };
export const kalkan = (w, h) => { const s = new T.Shape(); s.moveTo(-w, h * .82); s.quadraticCurveTo(-w * .45, h * .8, 0, h); s.quadraticCurveTo(w * .45, h * .8, w, h * .82); s.lineTo(w, h * .02); s.bezierCurveTo(w, -h * .55, w * .45, -h * .82, 0, -h); s.bezierCurveTo(-w * .45, -h * .82, -w, -h * .55, -w, h * .02); s.closePath(); return s; };
// kalın çizgiyle yazılan işaretler: birim boyda, ortası 0
export const ISARET = {
  soru: { c: [[[-.24, .3], [-.2, .46], [0, .55], [.21, .45], [.24, .26], [.1, .08], [0, -.06], [0, -.2]]], n: [[0, -.47]] }, 1: { c: [[[-.15, .3], [.04, .46], [.04, -.46]]], duz: 1 },
  2: { c: [[[-.24, .24], [-.14, .44], [.08, .46], [.24, .28], [.16, .06], [-.08, -.2], [-.25, -.43]], [[-.25, -.43], [.27, -.43]]] }, 3: { c: [[[-.22, .36], [0, .47], [.21, .32], [.16, .1], [-.02, .03]], [[-.02, .03], [.2, -.05], [.24, -.26], [.06, -.45], [-.18, -.42], [-.26, -.32]]] },
  tl: { c: [[[-.1, .48], [-.1, -.42]], [[-.1, -.42], [.12, -.36], [.27, -.16], [.3, .0]], [[-.3, .04], [.18, .26]], [[-.3, -.16], [.18, .06]]] }, tik: { c: [[[-.42, .02], [-.12, -.3], [.44, .34]]], duz: 1 }, z: { c: [[[-.26, .34], [.26, .34], [-.26, -.34], [.26, -.34]]], duz: 1 }, x: { c: [[[-.34, .34], [.34, -.34]], [[.34, .34], [-.34, -.34]]] },
};
export function isaret(k, m, ad, p, s, y = .1, r, yas = .6) { const g = ISARET[ad]; k.grup(p, r, [s, s, s * yas], () => { g.c.forEach(c => { if (g.duz) for (let i = 1; i < c.length; i++) k.cub(m, [...c[i - 1], 0], [...c[i], 0], y); else k.boru(m, c, y, { n: c.length * 6 }); }); (g.n || []).forEach(q => k.kure(m, y * 1.25, [...q, 0], 1, 0, 16)); }); }
export const D = Math.PI / 180;
