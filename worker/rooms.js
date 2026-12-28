// Oda sunucusu (Cloudflare Worker + Durable Object): telefon kumandası ve çevrimiçi oyunlar.
// Her oda kodu ayrı bir Durable Object: odalar birbirinden yalıtılmış, mesajlar tek sırada işlenir (aynı anda basmalarda yarış yok).
// Oyun kuralları, süreler ve puanlar burada (mp/core.js + mp/games/*.js); istemci sadece niyet gönderir.
// WebSocket hazırda bekletme (hibernation): bağlı kimse yazmazken ücret işlemez; durum her değişimde depoya yazılır, süreler alarmla.
// Kurulum ve yerel deneme: worker/README.md
import '../mp/pdb-data.js';
import '../mp/pdb.js';
import '../mp/core.js';
import '../mp/games/xox.js';
import '../mp/facts.js';
import '../mp/career-data.js';
import '../mp/quiz.js';
import '../mp/games/quiz-games.js';
import '../mp/games/kor.js';
import '../mp/games/altmis.js';
import '../mp/games/goz.js';
import '../mp/games/ciz.js';
import '../mp/games/yorunge.js';
import '../kapis.js';
import '../logo.js';
import '../podyum.js';
import '../bilek.js';
import '../mp/games/kapis-oda.js';
import '../mp/games/pembe-oda.js';
import '../mp/yakin-data.js';
import '../mp/games/yakin.js';
import '../mp/games/cakmak.js';
import '../mp/games/blok.js';
import '../mp/games/kule.js';
import '../mp/games/kasa.js';
import '../mp/games/ters.js';
import '../mp/games/boya.js';
import '../mp/games/kedi.js';
import '../mp/games/aci.js';
import '../mp/games/penguen.js';
import '../mp/games/klon.js';

const MP = globalThis.MP;
const ORIGINS = ['https://futbolesiri.online', 'https://www.futbolesiri.online'];
const okOrigin = o => ORIGINS.includes(o) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o || '');
const IDLE = 6 * 3600e3; // 6 saat kimse yoksa oda silinir

const cors = o => ({ 'Access-Control-Allow-Origin': okOrigin(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' });
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { ...h, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '', h = cors(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (origin && !okOrigin(origin)) return json({ err: 'izin yok' }, 403, h);
    // POST /room {game, cfg, display} → {code}
    if (url.pathname === '/room' && req.method === 'POST') {
      let b; try { b = JSON.parse(await req.text()); } catch (e) { return json({ err: 'json' }, 400, h); }
      if (!b || !MP.games[b.game]) return json({ err: 'Oyun bulunamadı' }, 400, h);
      for (let i = 0; i < 6; i++) {
        const code = MP.code();
        const r = await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch('https://room/init', { method: 'POST', body: JSON.stringify({ code, game: b.game, cfg: b.cfg || {}, display: !!b.display }) });
        if (r.status === 201) return json({ code }, 201, h);
        if (r.status !== 409) return json({ err: 'Oda kurulamadı' }, 500, h);
      }
      return json({ err: 'Oda kurulamadı' }, 503, h);
    }
    // GET /room/KOD → oda var mı (katılma formu) ; GET /room/KOD/ws → WebSocket
    const m = url.pathname.match(/^\/room\/([A-Z0-9]{5})(\/ws)?$/);
    if (m && req.method === 'GET') {
      if (!MP.isCode(m[1])) return json({ err: 'Kod geçersiz' }, 404, h);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(m[1]));
      if (m[2]) {
        if (req.headers.get('Upgrade') !== 'websocket') return json({ err: 'websocket' }, 426, h);
        return stub.fetch('https://room/ws', req);
      }
      const r = await stub.fetch('https://room/info');
      return new Response(r.body, { status: r.status, headers: { ...h, 'Content-Type': 'application/json' } });
    }
    return json({ err: 'yok' }, 404, h);
  },
};

export class RoomDO {
  constructor(ctx) {
    this.ctx = ctx;
    this.room = null;
    ctx.blockConcurrencyWhile(async () => { const o = await ctx.storage.get('room'); if (o) this.room = MP.Room.load(o); });
  }
  async fetch(req) {
    const p = new URL(req.url).pathname;
    if (p === '/init') {
      if (this.room) return new Response('var', { status: 409 });
      const b = await req.json();
      this.room = new MP.Room({ code: b.code, game: b.game, cfg: b.cfg, display: b.display });
      await this.persist();
      return new Response('ok', { status: 201 });
    }
    if (!this.room) return json({ err: 'Oda bulunamadı. Kodu kontrol et.' }, 404);
    if (p === '/info') return json({ game: this.room.game, phase: this.room.phase, players: this.room.players.length, display: this.room.display }, 200);
    if (p === '/ws') {
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('yok', { status: 404 });
  }
  async webSocketMessage(ws, data) {
    const now = Date.now(), room = this.room;
    if (!room || typeof data !== 'string' || data.length > 2000) return;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    const att = ws.deserializeAttachment() || {};
    if (m.t === 'ping') return ws.send(JSON.stringify({ t: 'pong', now }));
    if (m.t === 'hello') {
      if (att.pid) return;
      const r = room.join({ name: m.name, av: m.av, token: m.token, role: m.role }, now);
      if (r.err) { ws.send(JSON.stringify({ t: 'err', msg: r.err, fatal: true })); return ws.close(4001, 'join'); }
      ws.serializeAttachment({ pid: r.pid });
      ws.send(JSON.stringify({ t: 'you', pid: r.pid, token: r.token }));
    } else if (!att.pid) return;
    else if (m.t === 'leave') { room.leave(att.pid); ws.close(1000, 'leave'); }
    else {
      const r = room.cmd(att.pid, m, now);
      if (r.err) ws.send(JSON.stringify({ t: 'err', msg: r.err, n: m.n }));
      if (r.err || r.dup) return; // durum değişmedi
    }
    this.broadcast(); // önce haber ver: depoya yazma beklenirse her hamle birkaç ms geç gider
    await this.persist(m.t !== 'hello' && m.t !== 'leave' && MP.games[room.game].sik);
  }
  async webSocketClose(ws) {
    const { pid } = ws.deserializeAttachment() || {};
    if (!pid || !this.room) return;
    // aynı oyuncunun başka açık bağlantısı yoksa "bağlantısız" görünür; yeri korunur
    if (!this.ctx.getWebSockets().some(w => w !== ws && (w.deserializeAttachment() || {}).pid === pid)) this.room.conn(pid, false);
    await this.persist();
    this.broadcast();
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() {
    if (!this.room) return;
    const now = Date.now();
    let moved = false;
    for (let i = 0; i < 5 && this.room.tick(now); i++) moved = true;
    if (!moved && !this.room.deadline() && !this.ctx.getWebSockets().length && now - (this.room.at || 0) > IDLE) {
      this.room = null; await this.ctx.storage.deleteAll(); return;
    }
    if (moved) this.broadcast();
    await this.persist();
  }
  // seyrek: saniyede çok hamle gelen oyunlarda (Boya Savaşı) durum en çok 2 saniyede bir yazılır; süre değiştiyse beklemeden
  async persist(seyrek) {
    const dl = this.room.deadline();
    if (seyrek && dl === this.dl) { if (!this.yaz) this.yaz = setTimeout(() => { this.yaz = 0; if (this.room) this.persist(); }, 2000); return; }
    clearTimeout(this.yaz); this.yaz = 0; this.dl = dl;
    this.room.at = Date.now();
    await this.ctx.storage.put('room', this.room.save());
    await this.ctx.storage.setAlarm(dl || Date.now() + IDLE);
  }
  broadcast() {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const { pid } = ws.deserializeAttachment() || {};
      if (pid) try { ws.send(JSON.stringify({ t: 'view', ...this.room.view(pid, now) })); } catch (e) {}
    }
  }
}
