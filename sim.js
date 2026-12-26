// Rules of the game, with no drawing: ghost attacks, wind, soaking, stars, flapping and scoring.
// Distances along the sill are in cm (0 to 300); x and z are world units.
(function (root) {
  const LEN = 300, CM = 0.1, SPEED = 5, EDGE = 1.75, BODY = 0.2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SECTIONS = [
    { name: 'A ghost!', tip: 'Slide clear of its water. Only the white mark can be hit.' },
    { name: 'Ganging up', tip: 'They block one side. Slip round to the other.' },
    { name: 'Big breath', tip: 'The big ghost blows. Steer against the arrows.' },
    { name: 'Shoulder to shoulder', tip: 'One ghost is always missing. Go there.' },
    { name: 'Peekaboo', tip: 'They hide and the water fades. Remember the gap.' },
    { name: 'The big ghost', tip: 'It has joined the line. Flap its water right back!' }
  ];
  // speed = how fast rain comes down the sill, gap = half width of a safe gap, pace = time between sheets,
  // harm = how much a hit soaks, dim = how visible rain stays with the lamps out, guide = light the safe gap, stars = how many charge a flap
  const STORMS = {
    shower: { name: 'Shower', note: 'Easy', speed: 4.4, gap: 0.62, pace: 1.12, harm: 0.7, wind: 0.8, dim: 0.35, guide: true, stars: 3 },
    storm: { name: 'Storm', note: 'Hard', speed: 6, gap: 0.5, pace: 0.84, harm: 1, wind: 1.1, dim: 0.1, guide: false, stars: 4 },
    typhoon: { name: 'Typhoon', note: 'Very hard', speed: 8.2, gap: 0.43, pace: 0.62, harm: 1.2, wind: 1.35, dim: 0, guide: false, stars: 5 }
  };
  // Ghosts hover VIEW units ahead and puff up for CHARGE seconds before they fire.
  const VIEW = 9.5, WALL = 2.05, CHARGE = 0.5;

  // How many balls (and ghosts) it takes to fill a span.
  const balls = w => Math.max(1, Math.round(w / 0.74));

  class Sim {
    constructor(storm = 'shower', from = 0, rnd = Math.random) {
      Object.assign(this, { cfg: STORMS[storm], rnd, from, d: from, t: 0, x: 0, v: 0, L: 0, R: 0,
        wind: 0, gust: null, omen: 0, sheets: [], stars: [], charge: 0, picked: 0, popped: 0, close: 0, events: [], over: null, section: -1,
        next: 1.2, nextGust: 0, beat: 0, dir: 1, safe: 0, hits: 0, finale: 0 });
    }
    get soak() { return (this.L + this.R) / 2; }
    get dry() { return clamp(100 * (1 - this.soak), 0, 100); }
    get z() { return -this.d * CM; }
    get vmax() { return 3.7 * (1 - 0.5 * this.soak); }
    emit(type, o = {}) { this.events.push({ type, ...o }); }

    // A volley of water travels down the sill as a sheet covering one or more spans of x.
    // It reaches the crane at time `at`; `skew` makes one end arrive later, so the sheet runs diagonally.
    sheet(spans, o = {}) {
      const v = this.cfg.speed;
      const p = { spans, v, fire: this.t + CHARGE, at: this.t + CHARGE + VIEW / v, len: o.len || 0.8, skew: (o.skew || 0) / v, gap: o.gap ?? null, born: this.t, dim: o.dim ?? 1, big: !!o.big };
      this.sheets.push(p);
      return p;
    }
    // A stolen star rolls down the sill, reaching the crane `wait` seconds after the latest volley.
    star(x, wait = 0) {
      const p = this.sheets.at(-1);
      this.stars.push({ x: clamp(x, -1.5, 1.5), at: p.at + wait, fire: p.fire + wait, v: p.v });
    }
    // Spend a full charge: every ball in the air goes back and pops the ghost that threw it.
    flap() {
      if (this.over || this.charge < this.cfg.stars) return false;
      const back = this.sheets.filter(p => !p.landed);
      this.sheets = this.sheets.filter(p => p.landed);
      const pops = Math.min(6, back.reduce((n, p) => n + (p.big ? 3 : p.spans.reduce((m, [a, b]) => m + balls(b - a), 0)), 0));
      this.charge = 0; this.popped += pops; this.gust = null; this.immune = this.t + 0.8;
      this.L = Math.max(0, this.L - 0.12); this.R = Math.max(0, this.R - 0.12);
      this.next = Math.max(this.next, this.t + 1.3); this.safe = clamp(this.x, -1.25, 1.25);
      this.emit('flap', { back, pops });
      return true;
    }
    get score() { return Math.round(this.d - this.from + this.picked * 25 + this.popped * 50 + this.close * 15 + (this.over === 'home' ? this.dry * 10 : 0)); }
    patch(x, half, o) { return this.sheet([[Math.max(-WALL, x - half), Math.min(WALL, x + half)]], o); }
    // A curtain across the whole sill with one gap, always within reach of the gap before it.
    curtain(o = {}) {
      const half = this.cfg.gap * (o.wide || 1), from = this.safe, far = 0.7 + this.rnd() * 0.65;
      let side = this.rnd() < 0.5 ? -1 : 1;
      if (Math.abs(from + side * far) > 1.25) side = -side;
      const g = clamp(from + side * far, -1.25, 1.25);
      this.dir = -this.dir; this.safe = g;
      this.sheet([[-WALL, g - half], [g + half, WALL]], { skew: this.dir * 0.42, gap: g, ...o });
      this.emit('curtain', { dir: this.dir });
      return g;
    }
    blow(dir, len, power) {
      this.gust = { dir, start: this.t + 0.85, end: this.t + 0.85 + len, power: power * this.cfg.wind };
      this.emit('gust', { dir });
    }

    // Sends the next piece of rain and returns the wait before the one after it.
    pattern() {
      const r = this.rnd, x = clamp(this.x, -1.3, 1.3);
      this.beat++;
      switch (this.section) {
        case 0:
          this.patch(x, 0.5);
          if (this.beat % 2 === 0) this.star(x + (x > 0 ? -1.1 : 1.1), 0.3);
          return 1.5;
        case 1: { // blocks where you are and one side; the other side stays open
          const side = Math.abs(x) > 0.35 ? Math.sign(x) : r() < 0.5 ? -1 : 1;
          this.sheet([side > 0 ? [x - 0.5, WALL] : [-WALL, x + 0.5]]);
          if (this.beat % 2) this.star(x + side * 0.5, 0.7); // greedy: back where the water just was
          return 1.45;
        }
        case 2: {
          const g = this.gust;
          this.patch(clamp(x + (g ? g.dir * 0.7 : 0), -1.4, 1.4), 0.5);
          if (this.beat % 2 === 0) this.star(-x * 0.8, 0.6);
          return 1.5;
        }
        case 3: {
          const g = this.curtain({ wide: 1.1 });
          if (this.beat % 2 === 0) this.star(g + (r() < 0.5 ? -1 : 1) * this.cfg.gap * 0.5);
          return 1.55;
        }
        case 4: {
          const g = this.curtain({ wide: 1.1, dim: this.cfg.dim });
          if (this.beat % 2 === 0) this.star(g, 0.25); // a clue for anyone who lost the gap
          return 1.6;
        }
        default: {
          if (this.beat % 3 === 0) { // the big ghost's giant ball fills half the sill
            const side = this.safe > 0 ? 1 : -1;
            this.sheet([side > 0 ? [-0.1, WALL] : [-WALL, 0.1]], { big: true, len: 1.6 });
            this.safe = -side; this.star(-side * 0.55);
            return 1.7;
          }
          const g = this.curtain();
          if (this.beat % 3 === 1) this.star(g + (r() < 0.5 ? -1 : 1) * this.cfg.gap * 0.5);
          return this.beat % 3 === 2 ? 1.5 : 1.2;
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
        this.next = this.t + 0.5; this.nextGust = this.t + 1.2; this.safe = clamp(this.x, -1.25, 1.25);
        this.emit('section', { index: s });
      }

      // Rain stops being sent early enough for the sill to clear before the last, deepest curtain.
      const travel = SPEED * (VIEW / c.speed + CHARGE);
      if (this.d < LEN - 9 - travel) {
        if (this.t >= this.next) this.next = this.t + this.pattern() * c.pace;
        if (s === 2 && !this.gust && this.t >= this.nextGust) {
          this.blow(this.rnd() < 0.5 ? -1 : 1, 1.2, 1.3);
          this.nextGust = this.t + 3.4;
        }
      } else if (!this.finale && this.d > LEN - 3 - travel) {
        this.curtain({ len: 2.2, wide: 1.1, skew: 0 });
        this.finale = this.sheets.at(-1).at;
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

      this.danger = false; let next = true;
      this.sheets = this.sheets.filter(p => {
        if (!p.fired && this.t >= p.fire) { p.fired = true; this.emit('fire', { big: p.big }); }
        const since = this.t - p.at - p.skew * this.x;
        const span = p.spans.find(([a, b]) => this.x + BODY > a && this.x - BODY < b);
        if (next && since < p.len / p.v) { next = false; this.danger = !!span; }
        if (since < 0) return true;
        if (!p.landed) { p.landed = true; this.emit(p.at === this.finale ? 'flash' : 'land', { spans: p.spans });
          const miss = Math.min(...p.spans.map(([a, b]) => Math.max(a - this.x, this.x - b) - BODY));
          if (miss > 0 && miss < 0.1) { this.close++; this.emit('close'); } }
        if (span && since < p.len / p.v && this.t > (this.immune || 0)) {
          // The side facing the rain takes most of it.
          const lean = clamp(((span[0] + span[1]) / 2 - this.x) * 1.6, -1, 1), right = 0.5 + lean * 0.38, amt = 0.3 * c.harm;
          this.L += amt * (1 - right); this.R += amt * right;
          if (this.L > 1) { this.R += this.L - 1; this.L = 1; }
          if (this.R > 1) { this.L = Math.min(1, this.L + this.R - 1); this.R = 1; }
          this.immune = this.t + 0.7; this.hits++; p.hitAt = this.x;
          this.emit('hit', { x: this.x + lean * 0.3, z: this.z, side: lean < 0 ? -1 : 1 });
        }
        return since < 0.9;
      });

      this.stars = this.stars.filter(p => {
        const since = this.t - p.at;
        if (since > -0.08 && since < 0.12 && Math.abs(p.x - this.x) < 0.45) {
          this.picked++; const was = this.charge; this.charge = Math.min(c.stars, was + 1);
          this.emit('star', { x: p.x, ready: this.charge === c.stars && was < c.stars });
          return false;
        }
        return since < 0.6;
      });

      if (this.dry < 10) { this.over = 'pulp'; this.emit('pulp'); }
      else if (this.d >= LEN) { this.over = 'home'; this.emit('home'); }
    }
  }
  root.CraneSim = { Sim, SECTIONS, STORMS, LEN, CM, EDGE, BODY, VIEW, CHARGE, WALL, balls };
})(typeof window === 'undefined' ? globalThis : window);
