// Tasarım Stüdyosu: ayar taşıma, palet renkleri ve beyaz yazı kontrastı. Çalıştır: node test/studio.test.js
const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync(__dirname + '/../studio.js', 'utf8');

function boot(store = {}, prefersLight = false) {
  const props = {}, ds = {};
  const root = { dataset: ds, style: { setProperty: (k, v) => props[k] = v, removeProperty: k => delete props[k] }, classList: { add() {}, remove() {} } };
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => store[k] = String(v) };
  const win = { addEventListener() {}, dispatchEvent() {}, matchMedia: () => ({ matches: prefersLight, addEventListener() {} }) };
  const ctx = { Event: class {}, window: win, document: { documentElement: root, querySelector: () => null }, localStorage: ls, matchMedia: win.matchMedia, setTimeout: () => {}, location: { search: '', origin: 'x' }, innerWidth: 1440 };
  vm.runInNewContext(src, ctx);
  return { Studio: win.Studio, props, ds, store };
}
const rgb = s => s.split(',').map(Number);
const lum = c => c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const contrastWhite = c => 1.05 / (lum(c) + .05);

// eski tek tuşlu seçim (aydınlık, tahta) korunur; hiç seçim yoksa varsayılan ana tasarım Sahne'dir ve karanlık açılır
assert.strictEqual(boot({ 'fe.theme': 'light' }).ds.theme, 'light');
assert.strictEqual(boot({ 'fe.theme': 'tahta' }).ds.theme, 'tahta');
const d = boot();
assert.strictEqual(d.ds.theme, 'dark');
assert.strictEqual(d.ds.layout, 'salon');
// eski varsayılan (Midnight mavi) bir kez yeni tasarıma taşınır; sonradan bilerek seçilirse kalır
assert.strictEqual(boot({ 'fe.layout': 'midnight' }).ds.layout, 'salon');
assert.strictEqual(boot({ 'fe.layout': 'midnight', 'fe.d2': '1' }).ds.layout, 'midnight');
// Karanlık/aydınlık tuşu seçimi saklar; seçim yoksa Sahne ve Petek karanlık, Akış aydınlık açılır
assert.strictEqual(boot({ 'fe.color': '{"bright":"light"}' }).ds.theme, 'light');
assert.strictEqual(boot({ 'fe.color': '{"bright":"dark"}' }).ds.theme, 'dark');
assert.deepStrictEqual((({ layout, sahne, theme }) => [layout, sahne, theme])(boot({ 'fe.layout': 'petek', 'fe.d2': '1' }).ds), ['salon', 'petek', 'dark']);
assert.strictEqual(boot({ 'fe.layout': 'akis', 'fe.d2': '1' }).ds.theme, 'light');
assert.strictEqual(boot({ 'fe.layout': 'akis', 'fe.d2': '1', 'fe.color': '{"bright":"dark"}' }).ds.theme, 'dark');
assert.strictEqual(boot({ 'fe.color': '{"palette":"emerald"}' }).props['--b1'], boot().props['--b1']);
// bozuk kayıt varsayılana düşer
const bad = boot({ 'fe.layout': 'x', 'fe.color': '{"palette":"y","accent":"red","bright":"z"}', 'fe.studio': '{"bgi":"abc","card":"q"}' }).Studio.get();
assert.deepStrictEqual([bad.layout, bad.palette, bad.accent, bad.bright, bad.bgi, bad.card], ['salon', 'amber', '', 'auto', 60, 'auto']);
// sistem parlaklığı cihazı izler; Arctic düzeni kendiliğinden açık
assert.strictEqual(boot({ 'fe.layout': 'midnight', 'fe.d2': '1', 'fe.color': '{"bright":"system"}' }, true).ds.theme, 'light');
assert.strictEqual(boot({ 'fe.layout': 'arctic' }).ds.theme, 'light');
// düzen kendi zemin/kart/yazı tipini getirir, elle seçim onu ezer
assert.deepStrictEqual([boot({ 'fe.layout': 'arena' }).ds.bg, boot({ 'fe.layout': 'arena' }).ds.font], ['pitch', 'sport']);
assert.strictEqual(boot({ 'fe.layout': 'arena', 'fe.studio': '{"bg":"grid"}' }).ds.bg, 'grid');

// Midnight Blue, sitenin özgün mavisini birebir korur
assert.strictEqual(boot({ 'fe.layout': 'midnight', 'fe.d2': '1', 'fe.color': '{"palette":"blue"}' }).props['--b1'], '59,130,246');
// her palette ve parlak özel renklerde birincil butondaki beyaz yazı okunur kalır (≥ 3:1, büyük/kalın yazı ölçüsü)
// (Sahne paleti kullanmaz, bu yüzden Midnight'ta denenir)
const s = boot({ 'fe.layout': 'midnight', 'fe.d2': '1' });
assert.ok(contrastWhite(rgb(boot().props['--b1'])) >= 4.5, 'Sahne moru üstünde beyaz yazı okunmuyor');
for (const p of Object.keys(s.Studio.PALETTES)) {
  if (p === 'amber') continue; // kehribar tuşlarda yazı beyaz değil koyudur
  s.Studio.set({ palette: p, accent: '' });
  assert.ok(contrastWhite(rgb(s.props['--b1'])) >= 3, p + ' kontrastı düşük');
}
for (const hex of ['#ffff00', '#00ff88', '#ffffff', '#000000']) {
  s.Studio.set({ accent: hex });
  assert.ok(contrastWhite(rgb(s.props['--b1'])) >= 3, hex + ' kontrastı düşük');
}
// düzen ve renk ayrı anahtarlara kaydedilir
s.Studio.set({ layout: 'dashboard', palette: 'emerald', accent: '' });
assert.strictEqual(s.store['fe.layout'], 'dashboard');
assert.strictEqual(JSON.parse(s.store['fe.color']).palette, 'emerald');
assert.strictEqual(boot(s.store).Studio.get().layout, 'dashboard');
// tahtada palet değişkenleri ve kart/zemin seçenekleri kaldırılır
s.Studio.set({ layout: 'tahta' });
assert.ok(!('--b1' in s.props) && s.ds.card === undefined && s.ds.bg === undefined);
assert.strictEqual(s.store['fe.theme'], 'tahta');
console.log('tasarım stüdyosu testleri geçti');
