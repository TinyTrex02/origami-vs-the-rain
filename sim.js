// Rules of the game, with no drawing: rain patterns, wind, soaking, winning and losing.
// Distances along the sill are in cm (0 to 300); x and z are world units.
(function (root) {
  const LEN = 300, CM = 0.1, SPEED = 5, EDGE = 1.75, BODY = 0.28;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SECTIONS = [
    { name: 'First drops', tip: 'Rings on the wood show where a drop will land.' },
    { name: 'Two at a time', tip: 'One aims at you. The other cuts off your escape.' },
    { name: 'The wind joins in', tip: 'Watch the doll. It swings the way the gust will blow.' },
    { name: 'Curtains', tip: 'Every sheet of rain has one gap.' },
    { name: 'Lamps out', tip: 'The rings fade early. Remember where they were.' },
    { name: 'The whole sky', tip: 'Everything at once, then one silent flash.' }
  ];
  // lead = warning time, gap = how often, room = half width of a safe gap
  const STORMS = {
    shower: { name: 'Shower', note: 'Normal', lead: 1, gap: 1, room: 0.77, wind: 1 },
    storm: { name: 'Storm', note: 'Hard', lead: 0.84, gap: 0.88, room: 0.73, wind: 1.2 },
    typhoon: { name: 'Typhoon', note: 'Very hard', lead: 0.72, gap: 0.8, room: 0.7, wind: 1.3 }
  };

  class Sim {
    constructor(storm = 'shower', from = 0, rnd = Math.random) {
      Object.assign(this, { cfg: STORMS[storm], rnd, from, d: from, t: 0, x: 0, v: 0, L: 0, R: 0,
        wind: 0, gust: null, omen: 0, drops: [], events: [], over: null, section: -1,
        next: 1.2, nextGust: 0, beat: 0, dir: 1, safe: 0, hits: 0, finale: 0 });
    }
    get soak() { return (this.L + this.R) / 2; }
    get dry() { return clamp(100 * (1 - this.soak), 0, 100); }
    get z() { return -this.d * CM; }
    get vmax() { return 3.7 * (1 - 0.5 * this.soak); }
    emit(type, o = {}) { this.events.push({ type, ...o }); }

    drop(x, lead, r = 0.34, o = {}) {
      const at = this.t + lead;
      this.drops.push({ x, r, born: this.t, at, z: -(this.d + SPEED * lead) * CM + (o.dz || 0),
        fade: o.fade || 9, slant: o.slant || 0 });
    }
    // A sheet of drops across the whole sill, leaving one gap the player can reach.
    curtain(lead, o = {}) {
      const reach = Math.min(1.5, this.vmax * lead * 0.55), room = this.cfg.room;
      let g = this.x + (this.rnd() * 2 - 1) * reach;
      if (Math.abs(g - this.x) < 0.5) g = this.x + (this.x > 0 ? -1 : 1) * Math.min(reach, 0.8);
      g = clamp(g, -1.4, 1.4);
      const step = 0.47, n = 9, dir = this.dir = -this.dir, stag = o.stagger ?? 0.06;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * step;
        if (Math.abs(x - g) < room) continue;
        const k = dir > 0 ? i : n - 1 - i;
        for (let row = 0; row < (o.rows || 1); row++)
          this.drop(x, lead + k * stag, 0.29, { dz: -row * 0.62, fade: o.fade, slant: dir * 2.6 });
      }
      this.safe = g;
      this.emit('curtain', { dir });
      return g;
    }
    blow(dir, len, power) {
      this.gust = { dir, start: this.t + 0.85, end: this.t + 0.85 + len, power: power * this.cfg.wind };
      this.emit('gust', { dir });
    }

    pattern() {
      const c = this.cfg, r = this.rnd, aim = s => clamp(this.x + (r() * 2 - 1) * s, -EDGE, EDGE);
      const far = () => { const s = this.x > 0 ? -1 : 1; return clamp(this.x + s * (1.05 + r() * 0.9), -EDGE, EDGE); };
      const deco = () => this.drop((r() * 2 - 1) * EDGE, 1.3, 0.24, { dz: (r() < 0.5 ? 1.2 : -1.2) - r() });
      this.beat++;
      switch (this.section) {
        case 0:
          this.drop(aim(0.3), 1.3 * c.lead, 0.4); deco();
          return 1.0;
        case 1:
          this.drop(aim(0.2), 1.15 * c.lead, 0.38); this.drop(far(), 1.3 * c.lead, 0.36);
          if (this.beat % 2) deco();
          return 0.88;
        case 2: {
          const g = this.gust, push = g ? g.dir * 0.75 : 0;
          this.drop(clamp(this.x + push + (r() - 0.5) * 0.3, -EDGE, EDGE), 1.1 * c.lead, 0.4);
          if (this.beat % 2) this.drop(clamp(this.x - push * 1.9, -EDGE, EDGE), 1.45 * c.lead, 0.32);
          return 0.98;
        }
        case 3:
          this.curtain(1.25 * c.lead);
          return 1.3;
        case 4:
          if (this.beat % 3 === 0) { this.drop(aim(0.1), 1.1 * c.lead, 0.42, { fade: 0.5 }); this.drop(far(), 1.1 * c.lead, 0.38, { fade: 0.5 }); return 0.95; }
          this.curtain(1.3 * c.lead, { fade: 0.55 });
          return 1.4;
        default: {
          const lead = 1.1 * c.lead, g = this.curtain(lead, { stagger: 0.045 });
          if (this.beat % 2) this.drop(clamp(g + (r() - 0.5) * 0.2, -EDGE, EDGE), lead + 0.8, 0.34);
          return 1.42;
        }
      }
    }

    step(dt, input) {
      if (this.over) return;
      const c = this.cfg;
      this.t += dt;
      this.d = Math.min(LEN, this.d + SPEED * dt);

      const s = Math.min(5, Math.floor(this.d / 50));
      if (s !== this.section) {
        this.section = s; this.beat = 0;
        this.next = this.t + (s ? 1.1 : 0.9); this.nextGust = this.t + 0.7;
        this.emit('section', { index: s });
      }

      // Rain. The last 14 cm hold their breath for a single all-over strike.
      if (this.d < LEN - 14) {
        if (this.t >= this.next) this.next = this.t + this.pattern() * c.gap;
        if ((s === 2 || s === 5) && !this.gust && this.t >= this.nextGust) {
          this.blow(this.rnd() < 0.5 ? -1 : 1, s === 2 ? 1.3 : 0.8, s === 2 ? 1.4 : 1.2);
          this.nextGust = this.t + (s === 2 ? 3.1 : 4.2);
        }
      } else if (!this.finale && this.d > LEN - 10.5) {
        this.finale = this.t + 1.55;
        this.curtain(1.55, { stagger: 0, rows: 3, fade: 0.7 });
        this.emit('hush');
      }

      // Wind: the omen leads, the push follows.
      const g = this.gust;
      let want = 0, omen = 0;
      if (g) {
        omen = g.dir;
        if (this.t > g.start) want = g.dir * g.power;
        if (this.t > g.end) this.gust = null;
      }
      this.omen += (omen - this.omen) * Math.min(1, dt * 5);
      this.wind += (want - this.wind) * Math.min(1, dt * 6);

      // Wet paper is slow, slower still when hauling its heavy side uphill, and always sliding that way.
      const list = this.R - this.L;
      let top = this.vmax;
      if (input * list < 0) top *= 1 - 0.28 * Math.min(1, Math.abs(list));
      this.v += (clamp(input, -1, 1) * top - this.v) * Math.min(1, dt * (24 - 14 * this.soak));
      this.x += (this.v + this.wind + list * 0.55) * dt;
      if (Math.abs(this.x) > EDGE) { this.x = clamp(this.x, -EDGE, EDGE); this.v *= 0.3; }

      let flash = false;
      this.drops = this.drops.filter(p => {
        if (this.t < p.at) return true;
        const dx = p.x - this.x, dz = p.z - this.z, dist = Math.hypot(dx, dz), reach = p.r + BODY;
        const hit = dist < reach && this.t > (this.immune || 0);
        if (hit) {
          const amt = 0.2 + 0.12 * (1 - dist / reach), right = clamp(0.5 + dx * 1.6, 0, 1);
          this.L += amt * (1 - right); this.R += amt * right;
          if (this.L > 1) { this.R += this.L - 1; this.L = 1; }
          if (this.R > 1) { this.L = Math.min(1, this.L + this.R - 1); this.R = 1; }
          this.immune = this.t + 0.4; this.hits++;
          this.emit('hit', { x: p.x, z: p.z, side: Math.sign(dx) || 1 });
        }
        if (this.finale && !flash && Math.abs(p.at - this.finale) < 0.02) { flash = true; this.emit('flash'); }
        this.emit('splash', { x: p.x, z: p.z, r: p.r, hit, near: !hit && dist < reach + 0.22 });
        return false;
      });

      if (this.dry < 10) { this.over = 'pulp'; this.emit('pulp'); }
      else if (this.d >= LEN) { this.over = 'home'; this.emit('home'); }
    }
  }
  root.CraneSim = { Sim, SECTIONS, STORMS, LEN, CM, EDGE, BODY };
})(typeof window === 'undefined' ? globalThis : window);
