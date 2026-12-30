// Atölye: ışık, malzeme ve model deposu. Bütün modeller aynı ışıkta, aynı malzemeyle çizilir.
import * as T from './three.js?v=20261230a';
import { Yap } from './alet.js?v=20261230a';
import { MODEL } from './modeller.js?v=20261230a';

// Stüdyo ışığı: yumuşak kutularla kurulan küçük sahne, yansıma haritasına çevrilir
export function isikKutusu(rend) {
  const s = new T.Scene(), oda = new T.Mesh(new T.BoxGeometry(20, 14, 20), new T.MeshBasicMaterial({ color: new T.Color(.74, .76, .82), side: T.BackSide })); s.add(oda);
  const kutu = (g, p, w, h, bak = [0, 0, 0]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(g[0], g[1], g[2]), side: T.DoubleSide })); m.position.set(...p); m.lookAt(...bak); s.add(m); };
  kutu([9, 9, 9], [0, 6.6, 1], 9, 7); kutu([6.5, 6.2, 5.8], [-8, 3, 5], 5, 6); kutu([3.2, 3.6, 4.6], [8.5, 1, 3], 2.2, 9); kutu([5, 5, 5.4], [3, 3, -9], 8, 2.4); kutu([1.5, 1.45, 1.4], [0, -6.6, 0], 16, 16);
  const p = new T.PMREMGenerator(rend), t = p.fromScene(s, .035).texture; p.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

// Pürüz, metallik ve ışıma köşe verisinden gelir (alet.js, "pm")
export function malzeme() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pm;\nvarying vec3 vPm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = pm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPm.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vPm.z;');
  };
  return m;
}

const depo = {};
export function model(ad) { if (!depo[ad]) { const k = new Yap(); MODEL[ad](k); depo[ad] = sigdir(k.bitir()); } return depo[ad]; }
// Modeli ortalar ve hepsi yan yana aynı irilikte görünecek kadar büyütür
function sigdir(g) {
  g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new T.Vector3()), y = b.getSize(new T.Vector3()).multiplyScalar(.5), p = g.attributes.position, v = new T.Vector3(); let r = 0;
  for (let i = 0; i < p.count; i++) r = Math.max(r, v.fromBufferAttribute(p, i).sub(c).length()); const s = 1.12 / (.5 * r + .5 * Math.max(y.x, y.y)); g.translate(-c.x, -c.y, -c.z); g.scale(s, s, s); g.boundingSphere = new T.Sphere(new T.Vector3(), r * s); return g;
}
export const adlar = Object.keys(MODEL);

export function kur(tuval, { golge = 1024, saydam = true } = {}) {
  const rend = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: saydam, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  rend.toneMapping = T.NeutralToneMapping; rend.toneMappingExposure = 1; rend.outputColorSpace = T.SRGBColorSpace;
  const sahne = new T.Scene(); sahne.environment = isikKutusu(rend); sahne.environmentIntensity = .62;
  const ana = new T.DirectionalLight('#fff6ea', 2.1); ana.position.set(-3.2, 6.5, 6); sahne.add(ana, ana.target);
  if (golge) { rend.shadowMap.enabled = true; rend.shadowMap.type = T.PCFShadowMap; ana.castShadow = true; ana.shadow.mapSize.set(golge, golge); ana.shadow.radius = 3.5; ana.shadow.normalBias = .025; ana.shadow.bias = -.0004; }
  return { rend, sahne, ana, mal: malzeme() };
}
export { T };
