// Parmakla sürükleme (mp/pano.js MP.surukle): iki çağrı biçimi de ayarları bulmalı, koordinatı doğru vermeli. node test/surukle.test.js
const assert = require('assert');
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.window = globalThis; globalThis.document = { documentElement: { dataset: {} } };
require('../mp/core.js'); globalThis.MP.scoreboard = () => ({}); require('../mp/pano.js'); // pano sadece ekranı olan yerde yüklenir
const MP = globalThis.MP;

function dene(...boyut) {
  const L = {}, gor = [];
  const node = { style: {}, addEventListener: (t, f) => { L[t] = f; }, getBoundingClientRect: () => ({ left: 10, top: 20, width: 200, height: 400 }), setPointerCapture() {} };
  MP.surukle(node, ...boyut, { down(p) { gor.push(['down', p.x, p.y]); }, move(p) { gor.push(['move', p.x, p.y]); }, up(p) { gor.push(['up', p.x, p.y]); } });
  const e = (x, y) => ({ pointerId: 7, pointerType: 'touch', button: 0, clientX: x, clientY: y, preventDefault() {} });
  L.pointerdown(e(10, 20)); L.pointermove(e(110, 220)); L.pointerup(e(210, 420));
  return gor;
}
const bek = [['down', 0, 0], ['move', 50, 100], ['up', 100, 200]];
assert.deepStrictEqual(dene(100, 200), bek, 'sabit ölçü: (node, w, h, f)');
assert.deepStrictEqual(dene(() => [100, 200]), bek, 'değişen ölçü: (node, fonksiyon, f)'); // Blok Savaşı böyle çağırır
console.log('sürükleme testleri geçti');
