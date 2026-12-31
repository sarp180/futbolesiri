const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const fb = read('firebase.js'), css = read('panel.css'), rules = read('firestore.rules');

const ctx = { window: {}, document: { createElement: () => ({}), head: { append() {} } } };
vm.runInNewContext(read('cerceve.js'), ctx);
const C = ctx.window.Cerceve, ids = [...fb.matchAll(/\{ id: '([\w-]+)', cat: '\w+'/g)].map(m => m[1]);
assert.strictEqual(new Set(ids).size, ids.length, 'aynı kimlik iki kez');
for (const id of ids) assert(C.ids().includes(id), id + ': çizimi yok');
for (const id of C.ids()) {
  assert(ids.includes(id) || id === 'semt-allahi' || id.startsWith('semt-'), id + ': tanımı yok');
  assert(!/undefined|NaN|&(?!\w+;)/.test(C.svg(id)), id + ': bozuk çizim');
}
assert(C.ids().filter(C.hareketli).length >= 45, 'hareketli çerçeve sayısı');
for (const [, ad] of read('cerceve.js').matchAll(/[`',]([a-z]+2?) (?:\d*\.?\d+|\$\{[^}]+\})s (?:linear|ease|steps)/g)) assert(css.includes('@keyframes ce-' + ad + '{'), 'ce-' + ad + ' yok');
for (const [, k] of fb.matchAll(/\blimit\((\d+)\)/g)) assert(+k <= 10000, 'limit(' + k + ')');
assert(/filter\(id => !alinan\.has\(id\)\)/.test(fb) && /alinan: d\.alinan \|\| \[\]/.test(fb));
assert(/!d\(\)\.unlocked\.hasAny\(d\(\)\.get\('alinan', \[\]\)\)/.test(rules));
console.log('çerçeve testleri geçti (' + ids.length + ' çerçeve)');
