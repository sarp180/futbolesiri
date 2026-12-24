// Güvenlik kontrolleri: node test/guvenlik.test.js
const fs = require('fs'), path = require('path'), assert = require('assert'), { execSync } = require('child_process');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

// 1) Rakibin yazdığı oda verisi HTML olarak çalışamaz; sayı, Türkçe ad, tarih nesnesi bozulmaz
const src = read('firebase.js'), m = src.match(/const safeRoom = [\s\S]*?: o;\r?\n/);
assert(m, 'safeRoom bulunamadı');
const safeRoom = new Function(m[0] + 'return safeRoom;')();
class Ts { constructor() { this.s = 1; } }
const ts = new Ts(), out = safeRoom({ createdAt: ts, state: { sc: { a: '<img src=x onerror=alert(1)>', b: 3 }, chain: [{ n: "N'Golo Kanté" }, null], 'x"><b': true } });
assert(!/[<>"]/.test(out.state.sc.a) && !Object.keys(out.state).some(k => /[<>"]/.test(k)));
assert.strictEqual(out.state.sc.b, 3);
assert.strictEqual(out.state.chain[0].n, "N'Golo Kanté");
assert.strictEqual(out.state.chain[1], null);
assert.strictEqual(out.createdAt, ts);
// oda belgesi süzülmeden ekrana verilmez
assert(/H\.server\(s\.exists\(\) \? safeRoom\(/.test(src) && /karar\(safeRoom\(s\.data\(\)\)\)/.test(src));

// 2) Depoda gizli anahtar yok (Firebase web anahtarı gizli değildir, sadece firebase.js içinde durur)
const files = execSync('git ls-files -co --exclude-standard', { cwd: root }).toString().trim().split('\n').filter(f => /\.(js|mjs|html|json|toml|md|css|rules|webmanifest)$/.test(f) && fs.existsSync(path.join(root, f)));
const SECRET = /\b\d{8,10}:AA[\w-]{30,}|ghp_\w{30,}|github_pat_\w{30,}|sk-[\w-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY|MLY\|\d+\|\w+/;
for (const f of files) {
  const t = read(f);
  assert(!SECRET.test(t), f + ': gizli anahtar var');
  if (f !== 'firebase.js') assert(!/AIza[\w-]{30,}/.test(t), f + ': Google anahtarı var');
}
console.log('güvenlik testleri geçti (' + files.length + ' dosya)');
