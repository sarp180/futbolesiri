// Cloudflare Worker: yöneticiye Telegram bildirimi. Bot token'ı burada gizli değişken (TG_TOKEN), sitede ve repoda yok.
// Site POST eder: { t: Firebase kimlik kartı, kind: 'login' | 'game', game: 'Oyun adı' }.
// Kart, Firestore'dan users/{uid} okunarak doğrulanır (Firestore imzayı ve projeyi denetler); kullanıcı adı da oradan gelir.
// Kurulum: worker/README.md
const PROJECT = 'futbolesiri-b2b7b';
const ADMIN_UIDS = ['WQCej7MSsTMCkTY5eE8V1lqtlfk1']; // firebase.js ile aynı: yöneticinin kendi girişleri bildirilmez
const WAIT = 120000; // aynı kullanıcı + aynı olay için 2 dk
const ORIGINS = ['https://futbolesiri.online', 'https://www.futbolesiri.online'];
// shortcut: bekleme belleği Worker örneği başına (örnek yeniden başlarsa sıfırlanır); asıl bekleme sitede, bu sadece kötüye kullanıma karşı.
const last = new Map();

const cors = origin => ({
  'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
});
const uidOf = t => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).user_id || ''; } catch (e) { return ''; } };
const clean = s => String(s || '').replace(/[<>&]/g, '').slice(0, 40);

export default {
  async fetch(req, env) {
    const h = cors(req.headers.get('Origin') || '');
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (req.method !== 'POST') return new Response('POST', { status: 405, headers: h });
    const no = (code, msg) => new Response(code === 204 ? null : msg, { status: code, headers: h });
    let b;
    try { b = JSON.parse(await req.text()); } catch (e) { return no(400, 'json'); }
    const uid = uidOf(b.t || '');
    if (!uid || !/^[A-Za-z0-9]{10,40}$/.test(uid)) return no(400, 'token');
    if (ADMIN_UIDS.includes(uid)) return no(204, '');
    if (b.kind !== 'login' && b.kind !== 'game') return no(400, 'kind');
    const game = b.kind === 'game' ? clean(b.game) : '';
    const key = uid + '|' + b.kind + '|' + game, now = Date.now();
    if (now - (last.get(key) || 0) < WAIT) return no(429, 'wait');

    // Kartı doğrula: sahte ya da süresi geçmiş kartla Firestore okumaz
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}`,
      { headers: { Authorization: 'Bearer ' + b.t } });
    if (!r.ok) return no(401, 'auth');
    const name = clean((await r.json()).fields?.username?.stringValue) || 'bilinmeyen';
    last.set(key, now);
    if (last.size > 5000) last.clear();

    const text = b.kind === 'login' ? `🟢 @${name} siteye girdi!` : `🎮 @${name} - ${game} oyununu başlattı!`;
    const t = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TG_CHAT, text, disable_notification: false }),
    });
    return no(t.ok ? 204 : 502, t.ok ? '' : 'telegram');
  },
};
