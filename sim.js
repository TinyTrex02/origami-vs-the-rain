// Rules of the game, with no drawing: rain patterns, wind, soaking, winning and losing.
// Distances along the sill are in cm (0 to 300); x and z are world units.
(function (root) {
  const LEN = 300, CM = 0.1, SPEED = 5, EDGE = 1.75, BODY = 0.2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SECTIONS = [
    { name: 'First drops', tip: 'Blue is rain. Keep the white mark out of it.' },
    { name: 'Pick a side', tip: 'The rain blocks one whole side. Slip round to the other.' },
    { name: 'The wind joins in', tip: 'The arrows show where the gust will push you. Steer against it.' },
    { name: 'Curtains', tip: 'Every curtain has one gap. Line up with it early.' },
    { name: 'Lamps out', tip: 'The rain fades as it gets close. Remember the gap.' },
    { name: 'The whole sky', tip: 'Take one gap, then look for the next.' }
  ];
  // speed = how fast rain comes down the sill, gap = half width of a safe gap, pace = time between sheets,
  // harm = how much a hit soaks, dim = how visible rain stays with the lamps out, guide = light the safe gap
  const STORMS = {
    shower: { name: 'Shower', note: 'Easy', speed: 4.4, gap: 0.62, pace: 1.12, harm: 0.7, wind: 0.8, dim: 0.35, guide: true },
    storm: { name: 'Storm', note: 'Hard', speed: 6, gap: 0.5, pace: 0.84, harm: 1, wind: 1.1, dim: 0.1, guide: false },
    typhoon: { name: 'Typhoon', note: 'Very hard', speed: 7.6, gap: 0.43, pace: 0.66, harm: 1.2, wind: 1.35, dim: 0, guide: false }
  };
  const VIEW = 9.5, WALL = 2.05;

  class Sim {
    constructor(storm = 'shower', from = 0, rnd = Math.random) {
      Object.assign(this, { cfg: STORMS[storm], rnd, from, d: from, t: 0, x: 0, v: 0, L: 0, R: 0,
        wind: 0, gust: null, omen: 0, sheets: [], events: [], over: null, section: -1,
        next: 1.2, nextGust: 0, beat: 0, dir: 1, safe: 0, hits: 0, finale: 0 });
    }
    get soak() { return (this.L + this.R) / 2; }
    get dry() { return clamp(100 * (1 - this.soak), 0, 100); }
    get z() { return -this.d * CM; }
    get vmax() { return 3.7 * (1 - 0.5 * this.soak); }
    emit(type, o = {}) { this.events.push({ type, ...o }); }

    // Rain travels down the sill as a sheet covering one or more spans of x.
    // It reaches the crane at time `at`; `skew` makes one end arrive later, so the sheet runs diagonally.
    sheet(spans, o = {}) {
      const v = this.cfg.speed;
      const p = { spans, v, at: this.t + (o.view || VIEW) / v, len: o.len || 0.8, skew: (o.skew || 0) / v, gap: o.gap ?? null, born: this.t, dim: o.dim ?? 1 };
      this.sheets.push(p);
      return p;
    }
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
          this.patch(x, 0.55);
          return 1.5;
        case 1: { // blocks where you are and one side; the other side stays open
          const side = Math.abs(x) > 0.35 ? Math.sign(x) : r() < 0.5 ? -1 : 1;
          this.sheet([side > 0 ? [x - 0.5, WALL] : [-WALL, x + 0.5]], { gap: null });
          return 1.45;
        }
        case 2: {
          const g = this.gust;
          this.patch(clamp(x + (g ? g.dir * 0.7 : 0), -1.4, 1.4), 0.55);
          return 1.5;
        }
        case 3:
          this.curtain({ wide: 1.1 });
          return 1.55;
        case 4:
          this.curtain({ wide: 1.1, dim: this.cfg.dim });
          return 1.6;
        default:
          this.curtain({ wide: 1 });
          return this.beat % 3 ? 1.15 : 1.7;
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
      const travel = SPEED * VIEW / c.speed;
      if (this.d < LEN - 9 - travel) {
        if (this.t >= this.next) this.next = this.t + this.pattern() * c.pace;
        if (s === 2 && !this.gust && this.t >= this.nextGust) {
          this.blow(this.rnd() < 0.5 ? -1 : 1, 1.2, 1.3);
          this.nextGust = this.t + 3.4;
        }
      } else if (!this.finale && this.d > LEN - 3 - travel) {
        this.finale = this.t + VIEW / c.speed;
        this.curtain({ len: 2.2, wide: 1.1, skew: 0 });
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
        const since = this.t - p.at - p.skew * this.x;
        const span = p.spans.find(([a, b]) => this.x + BODY > a && this.x - BODY < b);
        if (next && since < p.len / p.v) { next = false; this.danger = !!span; }
        if (since < 0) return true;
        if (!p.landed) { p.landed = true; this.emit(p.at === this.finale ? 'flash' : 'land', { spans: p.spans }); }
        if (span && since < p.len / p.v && this.t > (this.immune || 0)) {
          // The side facing the rain takes most of it.
          const lean = clamp(((span[0] + span[1]) / 2 - this.x) * 1.6, -1, 1), right = 0.5 + lean * 0.38, amt = 0.3 * c.harm;
          this.L += amt * (1 - right); this.R += amt * right;
          if (this.L > 1) { this.R += this.L - 1; this.L = 1; }
          if (this.R > 1) { this.L = Math.min(1, this.L + this.R - 1); this.R = 1; }
          this.immune = this.t + 0.7; this.hits++;
          this.emit('hit', { x: this.x + lean * 0.3, z: this.z, side: lean < 0 ? -1 : 1 });
        }
        return since < 0.9;
      });

      if (this.dry < 10) { this.over = 'pulp'; this.emit('pulp'); }
      else if (this.d >= LEN) { this.over = 'home'; this.emit('home'); }
    }
  }
  root.CraneSim = { Sim, SECTIONS, STORMS, LEN, CM, EDGE, BODY, VIEW };
})(typeof window === 'undefined' ? globalThis : window);
