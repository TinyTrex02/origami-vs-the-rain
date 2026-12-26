// Plays many simulated runs per difficulty and prints win rates and hits per section.
// Usage: node tools/balance.js [runs]
require('../sim.js');
const { Sim, STORMS, EDGE, BODY } = CraneSim;
const RUNS = Number(process.argv[2]) || 300;

// react: seconds before new rain is noticed; lapse: chance of no input on a frame;
// miss: how far off target the player aims, in world units; ahead: how early they act, in seconds
const BOTS = {
  still: null,
  good: { react: 0.3, lapse: 0.1, miss: 0.08, ahead: 1.6 },
  average: { react: 0.5, lapse: 0.35, miss: 0.22, ahead: 1.1 },
  beginner: { react: 0.7, lapse: 0.5, miss: 0.34, ahead: 0.8 }
};

// Go for the middle of the nearest opening in the next sheet of rain.
function chooseTarget(sim, bot) {
  const p = sim.sheets.find(q => sim.t < q.at + q.skew * sim.x + q.len / q.v);
  if (!p || sim.t - p.born < bot.react || p.at - sim.t > bot.ahead) return sim.x;
  p.miss ??= (Math.random() * 2 - 1) * bot.miss;
  if (p.gap !== null) return p.gap + p.miss;
  const [a, b] = p.spans[0], room = BODY + 0.2;
  if (sim.x + room <= a || sim.x - room >= b) return sim.x;
  const left = a - room, right = b + room;
  const pick = left < -EDGE ? right : right > EDGE ? left : Math.abs(left - sim.x) < Math.abs(right - sim.x) ? left : right;
  return pick + p.miss;
}

function play(storm, bot, hits) {
  const sim = new Sim(storm);
  while (!sim.over) {
    let input = 0;
    if (bot) {
      const target = chooseTarget(sim, bot);
      if (Math.random() >= bot.lapse) input = Math.max(-1, Math.min(1, (target - sim.x - sim.wind * 0.2) * 7));
    }
    if (bot && sim.danger && sim.charge >= sim.cfg.stars && Math.random() < 0.05) sim.flap();
    sim.step(1 / 60, input);
    for (const e of sim.events) if (e.type === 'hit') hits[sim.section]++;
    sim.events.length = 0;
  }
  return sim;
}

for (const storm of Object.keys(STORMS)) for (const [name, bot] of Object.entries(BOTS)) {
  const hits = [0, 0, 0, 0, 0, 0];
  let wins = 0, cm = 0, stars = 0, pops = 0;
  for (let i = 0; i < RUNS; i++) { const s = play(storm, bot, hits); if (s.over === 'home') wins++; cm += s.d; stars += s.picked; pops += s.popped; }
  console.log(storm.padEnd(8), name.padEnd(8), `win ${Math.round(100 * wins / RUNS)}%`.padEnd(9),
    `avg ${Math.round(cm / RUNS)} cm`.padEnd(11), `stars ${(stars / RUNS).toFixed(0)} pops ${(pops / RUNS).toFixed(0)}`.padEnd(17), 'hits/section', hits.map(h => (h / RUNS).toFixed(1)).join(' '));
}
