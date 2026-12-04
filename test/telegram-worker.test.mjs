// worker/telegram.js: Firestore ve Telegram taklit edilerek kart, yönetici, bekleme ve mesaj metni denetlenir.
import assert from 'node:assert';
import W from '../worker/telegram.js';
const jwt = uid => 'x.' + Buffer.from(JSON.stringify({ user_id: uid })).toString('base64url') + '.sig';
const sent = [];
globalThis.fetch = async (url, o) => {
  if (url.includes('firestore')) return o.headers.Authorization.endsWith('.sig')
    ? new Response(JSON.stringify({ fields: { username: { stringValue: 'ali' } } })) : new Response('', { status: 403 });
  sent.push(JSON.parse(o.body)); return new Response('{}');
};
const env = { TG_TOKEN: 'T', TG_CHAT: '42' };
const post = b => W.fetch(new Request('https://w/', { method: 'POST', headers: { Origin: 'https://futbolesiri.online' }, body: JSON.stringify(b) }), env);

assert.equal((await post({ t: jwt('user1234567') .replace('.sig', '.bad'), kind: 'login' })).status, 401); // sahte kart
assert.equal((await post({ t: jwt('WQCej7MSsTMCkTY5eE8V1lqtlfk1'), kind: 'login' })).status, 204);      // yönetici
assert.equal(sent.length, 0);
assert.equal((await post({ t: jwt('user1234567'), kind: 'login' })).status, 204);
assert.equal((await post({ t: jwt('user1234567'), kind: 'login' })).status, 429);                      // 2 dk bekleme
assert.equal((await post({ t: jwt('user1234567'), kind: 'game', game: '5 Takım Avı' })).status, 204);
assert.deepEqual(sent.map(m => [m.chat_id, m.text]), [['42', '🟢 @ali siteye girdi!'], ['42', '🎮 @ali - 5 Takım Avı oyununu başlattı!']]);
console.log('telegram worker testleri geçti');
