// All sound is synthesised: rain bed, ring chimes, splashes, wind, thunder and a plucked string on each curtain.
window.makeSound = function () {
  let ac, out, bed, windG, windF, noise, muted = false;
  const scale = [0, 1, 5, 7, 8, 12, 13, 17]; let note = 0;
  function on() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q, g) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b); b.connect(v); v.connect(out); s.start(); return [b, v]; };
    bed = loop('bandpass', 2400, .4, .05)[1]; loop('lowpass', 300, .5, .05); [windF, windG] = loop('bandpass', 500, 2.5, 0);
  }
  function env(node, v, a, d, pan = 0) { const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null, t = ac.currentTime; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); node.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(out); } else g.connect(out); }
  function tone(f0, f1, len, v, pan, type = 'sine') { if (!ac) return; const o = ac.createOscillator(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); env(o, v, .004, len, pan); o.start(); o.stop(t + len + .1); }
  function hiss(f, len, v, pan, type = 'bandpass', a = .004) { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.value = f; s.connect(b); env(b, v, a, len, pan); s.start(0, Math.random() * 2); s.stop(ac.currentTime + a + len + .1); }
  return { on, get muted() { return muted; }, mute(m) { muted = m; if (ac) out.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); },
    sleep(b) { if (ac) b ? ac.suspend() : ac.resume(); },
    air(wind, level) { if (!ac) return; const t = ac.currentTime; windG.gain.setTargetAtTime(Math.min(.4, Math.abs(wind) * .2), t, .1); windF.frequency.setTargetAtTime(380 + Math.abs(wind) * 330, t, .15); bed.gain.setTargetAtTime(level, t, .4); },
    splash(e) { const n = e.near ? .16 : .08; tone(620 + Math.random() * 500, 1500, .07, n, e.x * .5); hiss(3200, .09, n, e.x * .5); },
    hit() { tone(190, 55, .28, .55, 0); hiss(700, .22, .5, 0, 'lowpass'); },
    pluck() { const f = 220 * 2 ** (scale[note] / 12); note = (note + [1, 2, 3, 5][Math.floor(Math.random() * 4)]) % scale.length; tone(f, f * .995, .9, .16, 0, 'triangle'); tone(f * 2.01, f * 2, .35, .05, 0); tone(95, 45, .16, .3, 0); },
    omen(dir) { hiss(900, .7, .12, dir * -.8, 'bandpass', .4); tone(330, 262, .5, .09, -dir * .8, 'triangle'); },
    thunder() { hiss(130, 2.6, .9, 0, 'lowpass', .06); tone(60, 30, 1.6, .3, 0); },
    home() { [0, 5, 7, 12, 17].forEach((n, i) => setTimeout(() => tone(330 * 2 ** (n / 12), 330 * 2 ** (n / 12), 1.4, .16, 0, 'triangle'), i * 150)); },
    pulp() { [7, 5, 1, 0].forEach((n, i) => setTimeout(() => tone(165 * 2 ** (n / 12), 163 * 2 ** (n / 12), .9, .2, 0, 'triangle'), i * 240)); hiss(400, 1.2, .4, 0, 'lowpass', .1); } };
};
