(function (G) {
  const MP = G.MP = G.MP || {};
  MP.games = MP.games || {};
  MP.def = g => (MP.games[g.id] = g);

  MP.R = { OK: 'dogru', NO: 'yanlis', TIME: 'sure', BAD: 'gecersiz' };

  MP.SET = {
    rounds: { label: 'Tur sayısı', opts: [1, 3, 5, 7] },
    time: { label: 'Tur süresi', opts: [15, 20, 30, 45, 60], fmt: v => v + ' sn' },
    level: { label: 'Zorluk', opts: ['kolay', 'orta', 'zor'], fmt: v => v[0].toLocaleUpperCase('tr') + v.slice(1) },
    reveal: { label: 'Doğru cevap', opts: [true, false], fmt: v => (v ? 'Tur sonunda göster' : 'Gösterme') },
    teams: { label: 'Takım modu', opts: [false, true], fmt: v => (v ? 'İki takım' : 'Bireysel') },
  };
  MP.cfg = (game, raw = {}) => {
    const o = {};
    for (const [k, s] of Object.entries(game.settings || {})) {
      const opts = s.opts || (MP.SET[k] && MP.SET[k].opts) || [s.def];
      o[k] = opts.some(v => v === raw[k]) ? raw[k] : s.def;
    }
    return o;
  };

  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  MP.code = (rnd = Math.random) => Array.from({ length: 5 }, () => ALPHA[Math.floor(rnd() * ALPHA.length)]).join('');
  MP.isCode = c => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{5}$/.test(c);
  MP.MAXP = 16;
  const AV = ['⚽', '🧤', '👟', '🏆', '🥅', '🎯', '⭐', '🔥', '⚡', '🦁', '🦅', '🐺', '🐯', '🦊', '🐻', '🦈'];
  MP.AV = AV;
  const cleanName = s => String(s || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

  const PREP = 2000;
  MP.buzz = {
    PREP,
    make: () => ({ who: null, until: 0, typing: false, out: [] }),
    press(bz, pid, now) {
      if (bz.who || bz.out.includes(pid)) return false;
      Object.assign(bz, { who: pid, until: now + PREP, typing: false });
      return true;
    },
    input(bz, pid, len, now) {
      if (bz.who !== pid) return false;
      if (len > 0) { bz.typing = true; bz.until = 0; } else { bz.typing = false; bz.until = now + PREP; }
      return true;
    },
    drop(bz, pid) { if (bz.who !== pid) return false; bz.out.push(pid); Object.assign(bz, { who: null, until: 0, typing: false }); return true; },
    expire(bz, now) { if (bz.who && bz.until && now >= bz.until) { const p = bz.who; this.drop(bz, p); return p; } return null; },
    pass(bz, eligible, now) { const left = eligible.filter(p => !bz.out.includes(p)); if (!bz.who && left.length === 1) this.press(bz, left[0], now); },
    reset(bz) { Object.assign(bz, { who: null, until: 0, typing: false, out: [] }); },
  };

  class Room {
    constructor({ code, game, cfg, display = false, local = false }, rnd = Math.random) {
      const g = MP.games[game];
      if (!g) throw new Error('oyun yok');
      Object.assign(this, { code, game, cfg: MP.cfg(g, cfg), display: !!display, local: !!local, phase: 'lobby', host: null, players: [], state: null, v: 0, seq: {}, ev: null });
      this.rnd = rnd;
    }
    get g() { return MP.games[this.game]; }
    ctx(now) { return { now, rnd: this.rnd, cfg: this.cfg, players: this.active(), room: this }; }
    active() { return this.players.filter(p => !p.spec).map(({ id, name, team }) => ({ id, name, team })); }
    find(pid) { return this.players.find(p => p.id === pid); }

    join({ name, av, token, role }, now) {
      const old = token && this.players.find(p => p.token === token);
      if (old) { old.on = true; return { pid: old.id, token: old.token }; }
      if (token && this.disp && this.disp.token === token) { this.disp.on = true; return { pid: 'D', token }; }
      const tok = Array.from({ length: 16 }, () => ALPHA[Math.floor(this.rnd() * ALPHA.length)]).join('');
      if (role === 'display') {
        if (!this.display || this.disp) return { err: 'Bu odada zaten bir ekran var' };
        this.disp = { token: tok, on: true }; this.host = 'D'; this.v++;
        return { pid: 'D', token: tok };
      }
      if (this.players.length >= MP.MAXP) return { err: 'Oda dolu (en fazla ' + MP.MAXP + ' oyuncu)' };
      const n = cleanName(name) || 'Oyuncu';
      const taken = new Set(this.players.map(p => p.name.toLocaleLowerCase('tr')));
      let nm = n; for (let i = 2; taken.has(nm.toLocaleLowerCase('tr')); i++) nm = n.slice(0, 13) + ' ' + i;
      const id = 'p' + (this.players.length ? Math.max(...this.players.map(p => +p.id.slice(1))) + 1 : 1);
      const p = { id, token: tok, name: nm, av: AV.includes(av) ? av : AV[this.players.length % AV.length], team: this.players.length % 2, on: true, spec: this.phase !== 'lobby', score: 0 };
      this.players.push(p);
      if (!this.host) this.host = id;
      this.v++;
      return { pid: id, token: tok };
    }
    conn(pid, on) {
      const p = pid === 'D' ? this.disp : this.find(pid);
      if (p && p.on !== on) { p.on = on; this.v++; }
    }
    leave(pid) {
      if (this.phase === 'lobby') {
        this.players = this.players.filter(p => p.id !== pid);
        if (this.host === pid) this.host = this.players[0] ? this.players[0].id : null;
      } else this.conn(pid, false);
      this.v++;
    }

    cmd(pid, m, now) {
      if (!m || typeof m.t !== 'string') return { err: 'geçersiz' };
      if (typeof m.n === 'number') { if (m.n <= (this.seq[pid] || 0)) return { dup: true }; this.seq[pid] = m.n; }
      const host = pid === this.host || this.local, me = this.find(pid);
      switch (m.t) {
        case 'cfg': if (!host || this.phase !== 'lobby') return { err: 'Sadece oda sahibi' }; this.cfg = MP.cfg(this.g, Object.assign({}, this.cfg, m.cfg)); break;
        case 'team': {
          if (this.phase !== 'lobby') return { err: 'Oyun başladı' };
          const who = host && m.pid ? this.find(m.pid) : me;
          if (!who || ![0, 1].includes(m.team)) return { err: 'geçersiz' };
          who.team = m.team; break;
        }
        case 'name': if (!me || this.phase !== 'lobby') return { err: 'geçersiz' }; me.name = cleanName(m.name) || me.name; if (AV.includes(m.av)) me.av = m.av; break;
        case 'kick': { if (!host || m.pid === this.host) return { err: 'Sadece oda sahibi' }; this.players = this.players.filter(p => p.id !== m.pid); break; }
        case 'start': {
          if (!host || this.phase !== 'lobby') return { err: 'Sadece oda sahibi' };
          const err = this.canStart(); if (err) return { err };
          this.phase = 'rules'; break;
        }
        case 'go': if (!host || this.phase !== 'rules') return { err: 'geçersiz' }; this.begin(now); break;
        case 'again':
          if (!host || this.phase !== 'over') return { err: 'Sadece oda sahibi' };
          this.state = null; this.ev = null; this.phase = 'lobby';
          this.players.forEach(p => { p.spec = false; p.score = 0; });
          break;
        case 'end': if (!host) return { err: 'Sadece oda sahibi' }; if (this.phase === 'play') this.finish(); else return { err: 'geçersiz' }; break;
        default: {
          if (this.phase !== 'play') return { err: 'Oyun başlamadı' };
          if (pid !== 'D' && (!me || me.spec) && !this.local) return { err: 'İzleyicisin' };
          const r = this.g.act(this.state, this.ctx(now), m.as && this.local ? m.as : pid, m) || {};
          if (r.err) return r;
          this.after(now);
          this.v++;
          return r;
        }
      }
      this.v++;
      return { ok: true };
    }
    canStart() {
      const ps = this.active(), g = this.g;
      if (ps.length < g.min) return 'En az ' + g.min + ' oyuncu gerekli';
      const teams = g.teams === 'need' || (g.teams === 'opt' && this.cfg.teams);
      if (!teams && ps.length > g.max) return 'Bu oyun en fazla ' + g.max + ' oyuncuyla oynanır' + (g.teams === 'opt' ? ' (takım modunu aç)' : '');
      if (teams && [0, 1].some(t => !ps.some(p => p.team === t))) return 'İki takımda da en az bir oyuncu olmalı';
      return '';
    }
    begin(now) { this.players.forEach(p => { p.score = 0; }); this.state = this.g.init(this.ctx(now)); this.phase = 'play'; this.after(now); }
    after(now) { if (this.phase === 'play' && this.g.done(this.state)) this.finish(); }
    finish() { this.phase = 'over'; this.result = this.g.result(this.state, this.ctx(0)); this.v++; }
    deadline() { return this.phase === 'play' && this.state && this.state.deadline ? this.state.deadline : 0; }
    tick(now) {
      if (this.phase !== 'play' || !this.state.deadline || now < this.state.deadline) return false;
      this.g.tick(this.state, this.ctx(now));
      this.after(now); this.v++;
      return true;
    }
    view(pid, now) {
      return {
        code: this.code, game: this.game, cfg: this.cfg, phase: this.phase, host: this.host, me: pid, display: this.display, local: this.local,
        screen: !!(this.disp && this.disp.on), now, v: this.v,
        players: this.players.map(({ id, name, av, team, on, spec, score }) => ({ id, name, av, team, on, spec, score })),
        g: this.state ? this.g.view(this.state, pid, this.ctx(now)) : null,
        result: this.phase === 'over' ? this.result : null,
      };
    }
    save() { const { rnd, ...o } = this; return JSON.parse(JSON.stringify(o)); }
    static load(o, rnd = Math.random) { const r = Object.create(Room.prototype); Object.assign(r, o); r.rnd = rnd; return r; }
  }
  MP.Room = Room;
})(globalThis);
