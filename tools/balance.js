// Plays many simulated runs per difficulty and prints win rates and hits per section.
// Usage: node tools/balance.js [runs]
require('../sim.js');
const { Sim, STORMS, EDGE, BODY } = CraneSim;
const RUNS = Number(process.argv[2]) || 300;

// react: seconds before a new ring is noticed; lapse: chance of no input on a frame
const BOTS = {
  still: null,
  good: { react: 0.3, lapse: 0.1, margin: 0.05 },
  average: { react: 0.42, lapse: 0.3, margin: 0 },
  slow: { react: 0.55, lapse: 0.45, margin: 0 }
};

// Pick the cheapest spot on the sill: close by, near the last choice, and clear of visible drops.
function chooseTarget(sim, bot, last) {
  let best = Infinity, target = sim.x;
  for (let x = -EDGE; x <= EDGE; x += 0.07) {
    let cost = Math.abs(x - sim.x) * 0.25 + Math.abs(x) * 0.03 + Math.abs(x - last) * 0.5;
    for (const p of sim.drops) {
      const eta = p.at - sim.t;
      if (sim.t - p.born < bot.react || eta > 1.4) continue;
      if (Math.abs(p.z + (sim.d + 5 * eta) * 0.1) > p.r + BODY) continue;
      const overlap = p.r + BODY + bot.margin - Math.abs(p.x - x);
      if (overlap > 0) cost += (overlap * 8 + 2) * (1.6 - eta);
    }
    if (cost < best) { best = cost; target = x; }
  }
  return target;
}

function play(storm, bot, hits) {
  const sim = new Sim(storm);
  let last = 0;
  while (!sim.over) {
    let input = 0;
    if (bot) {
      last = chooseTarget(sim, bot, last);
      if (Math.random() >= bot.lapse) input = Math.max(-1, Math.min(1, (last - sim.x - sim.wind * 0.2) * 7));
    }
    sim.step(1 / 60, input);
    for (const e of sim.events) if (e.type === 'hit') hits[sim.section]++;
    sim.events.length = 0;
  }
  return sim;
}

for (const storm of Object.keys(STORMS)) for (const [name, bot] of Object.entries(BOTS)) {
  const hits = [0, 0, 0, 0, 0, 0];
  let wins = 0, cm = 0;
  for (let i = 0; i < RUNS; i++) { const s = play(storm, bot, hits); if (s.over === 'home') wins++; cm += s.d; }
  console.log(storm.padEnd(8), name.padEnd(8), `win ${Math.round(100 * wins / RUNS)}%`.padEnd(9),
    `avg ${Math.round(cm / RUNS)} cm`.padEnd(11), 'hits/section', hits.map(h => (h / RUNS).toFixed(1)).join(' '));
}
