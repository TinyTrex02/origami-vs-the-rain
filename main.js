{
  const { Sim, SECTIONS, STORMS, LEN } = CraneSim, $ = id => document.getElementById(id);
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('crane-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('crane-' + k, JSON.stringify(v)); } catch {} } };
  let mode = 'menu', storm = STORMS[store.get('storm')] ? store.get('storm') : 'shower', from = 0, best = store.get('best3', {}), sim = new Sim(storm), acc = 0, last = 0, endAt = 0, callT = 0, slow = 0;
  const keys = { l: 0, r: 0 }; let drag = null;
  const world = makeWorld($('view')), sound = makeSound();

  function radios(box, list, get, set) {
    box.innerHTML = list.map(([v, h]) => `<button type="button" role="radio" data-v="${v}">${h}</button>`).join('');
    const sync = () => [...box.children].forEach(b => { const on = b.dataset.v === String(get()); b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { set(b.dataset.v); sync(); info(); } });
    box.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); const a = [...box.children], n = a[(a.indexOf(document.activeElement) + k + a.length) % a.length]; n.focus(); n.click(); });
    sync();
  }
  function info() {
    const b = best[storm];
    $('best').textContent = from ? 'Practice runs don’t count toward your best.' : !b ? 'No runs in this storm yet.' : `Best: ${b.score} points, ${b.dry ? `home ${b.dry}% dry` : `${b.cm} cm`}`;
    $('start').textContent = from ? `Practise from ${from} cm` : 'Start';
  }
  radios($('storms'), Object.entries(STORMS).map(([k, s]) => [k, `${s.name}<small>${s.note}</small>`]), () => storm, v => { storm = v; store.set('storm', v); });
  radios($('froms'), [0, 50, 100, 150, 200, 250].map(n => [n, n]), () => from, v => { from = +v; });
  info();

  function show() {
    $('menu').hidden = mode !== 'menu'; $('hud').hidden = mode === 'menu'; $('end').hidden = mode !== 'end' && mode !== 'pause';
    $('pause').hidden = $('flap').hidden = mode !== 'play'; $('hint').hidden = mode !== 'play' || sim.t > 4;
  }
  function start() {
    sound.on(); world.clear(); sim = new Sim(storm, from); keys.l = keys.r = 0; drag = null; acc = 0; endAt = 0; mode = 'play'; show(); $('view').focus({ preventScroll: true });
  }
  function menu() { world.clear(); sim = new Sim(storm); mode = 'menu'; $('call').className = ''; show(); $('start').focus({ preventScroll: true }); }
  function pause() {
    if (mode !== 'play') return; mode = 'pause'; $('end').className = ''; sound.sleep(true); keys.l = keys.r = 0; drag = null;
    $('endTitle').textContent = 'Holding your breath'; $('endText').textContent = `${Math.round(sim.dry)}% dry, ${Math.ceil(LEN - sim.d)} cm to go.`; $('again').textContent = 'Carry on'; $('back').textContent = 'Give up'; show(); $('again').focus({ preventScroll: true });
  }
  function resume() { mode = 'play'; sound.sleep(false); show(); $('view').focus({ preventScroll: true }); }
  const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
  function finish() {
    $('pop').className = '';
    mode = 'end'; const home = sim.over === 'home', dry = Math.max(1, Math.round(sim.dry)), cm = Math.floor(sim.d), b = best[storm]; let text, rec = false;
    if (!from) { rec = !b || sim.score > b.score; if (rec) { best[storm] = { score: sim.score, cm, dry: home ? dry : 0 }; store.set('best3', best); } }
    if (home) text = sim.hits ? `${dry}% dry after ${sim.hits} ${sim.hits === 1 ? 'hit' : 'hits'}. The stars are safe.` : 'Not one drop touched you.';
    else text = `You got ${cm} cm. The jar was ${LEN - cm} cm away.\n${SECTIONS[sim.section].tip}`;
    text += `\n${sim.score} points: ${n(sim.picked, 'star')}, ${n(sim.popped, 'shot')} returned, ${n(sim.close, 'close call')}.`;
    if (rec) text += '\nYour best in this storm.'; else if (from) text += '\nPractice run.';
    $('endTitle').textContent = home ? 'Home and dry' : 'You are now papier-mâché'; $('endText').textContent = text; $('again').textContent = home ? 'Fly again' : 'Try again'; $('back').textContent = 'Change storm';
    $('end').className = home ? 'low' : ''; show(); info(); $('again').focus({ preventScroll: true });
  }
  function call(name, tip, secs = 3.2) { $('callName').textContent = name; $('callTip').textContent = tip; $('call').className = 'on'; callT = secs; }

  function pop(text) { const p = $('pop'); p.textContent = text; p.className = ''; void p.offsetWidth; p.className = 'on'; }
  function flap() { if (mode === 'play') sim.flap(); }
  const on = {
    section(e) { call(SECTIONS[e.index].name, SECTIONS[e.index].tip); if (e.index > 1) { world.bolt(.9); sound.thunder(); } },
    hit(e) { world.hit(e.x, e.z); sound.hit(); if (drag) navigator.vibrate?.(40); $('meter').className = 'hurt'; setTimeout(() => $('meter').className = '', 350); },
    land(e) { world.land({ ...e, z: sim.z }); sound.splash({ x: 0, near: true }); },
    gust(e) { sound.omen(e.dir); }, curtain() { sound.pluck(); },
    fire(e) { sound.shoot(e.big); }, star(e) { world.star(sim, e.x); sound.star(sim.charge); if (e.ready) { sound.ready(); if (sim.picked <= sim.cfg.stars) call('Flap!', 'Press Space or the button to send the water back.', 2.4); } },
    close() { pop('Close!'); }, flap(e) { world.flap(sim, e); sound.flap(); slow = .3; if (e.pops) { setTimeout(() => sound.pops(Math.min(6, e.pops)), 420); pop('Direct hit!'); } },
    hush() { call('One last curtain', 'Find the gap.', 1.4); }, flash(e) { world.land({ ...e, z: sim.z }); world.bolt(1); world.thump(.9); sound.thunder(); },
    pulp() { sound.pulp(); endAt = 1.7; }, home() { sound.home(); endAt = 3; }
  };
  function steer() {
    const k = keys.r - keys.l; if (k || !drag) return k;
    return Math.max(-1, Math.min(1, (drag.want - sim.x) * 8));
  }
  function tick(real) {
    let dt = real; if (slow > 0) { slow -= real; dt = real * .35; }
    if (mode === 'play') {
      if (!sim.over) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; sim.step(1 / 120, steer()); } }
      for (const e of sim.events) on[e.type]?.(e); sim.events.length = 0;
      if (endAt) { sim.v *= .9; sim.wind *= .9; if ((endAt -= dt) <= 0) finish(); }
      if (callT > 0 && (callT -= dt) <= 0) $('call').className = '';
      const dry = Math.max(0, sim.dry); $('dry').textContent = Math.round(dry); $('left').textContent = Math.ceil(LEN - sim.d); $('fill').style.width = sim.d / 3 + '%';
      $('wl').style.fill = `color-mix(in srgb,#2c4450 ${sim.L * 100}%,#e2402b)`; $('wr').style.fill = `color-mix(in srgb,#2c4450 ${sim.R * 100}%,#e2402b)`;
      $('wl').style.transform = `translateY(${sim.L * 10}px)`; $('wr').style.transform = `translateY(${sim.R * 10}px)`;
      $('hint').hidden = sim.t > 4; const need = sim.cfg.stars, full = sim.charge >= need; if ($('flap').dataset.n !== `${sim.charge}/${need}`) { $('flap').dataset.n = `${sim.charge}/${need}`; $('pips').textContent = '★'.repeat(sim.charge) + '☆'.repeat(need - sim.charge); $('flap').className = full ? 'full' : ''; $('flap').setAttribute('aria-label', full ? 'Flap, ready' : `Flap, ${sim.charge} of ${need} stars`); }
    }
    sound.air(mode === 'play' ? sim.wind + sim.omen * .3 : 0, sim.over === 'home' ? .008 : .045 + Math.max(0, sim.section) * .012);
    if (mode !== 'pause') world.render(sim, dt, mode);
  }
  let laps = 0, spent = 0;
  function frame(now) { const lap = now - last; if (lap < 250 && !document.hidden) { spent += lap; if (++laps === 90) { if (spent / laps > 24) world.slower(); laps = spent = 0; } }
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);

  $('flap').addEventListener('pointerdown', e => { e.preventDefault(); flap(); });
  $('start').onclick = start; $('pause').onclick = pause;
  $('again').onclick = () => mode === 'pause' ? resume() : start(); $('back').onclick = () => { sound.sleep(false); menu(); };
  const setMute = m => { sound.mute(m); store.set('mute', m); $('mute').textContent = m ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', m); };
  $('mute').onclick = () => setMute(!sound.muted); if (store.get('mute', false)) setMute(true);
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
    if (k === 'm') return setMute(!sound.muted);
    if (k === 'p' || k === 'escape') return mode === 'pause' ? resume() : pause();
    if (k === 'r' && mode === 'end') return start();
    if (mode !== 'play') return;
    if (k === ' ' || k === 'arrowup' || k === 'w') { e.preventDefault(); if (!e.repeat) flap(); return; }
    if (k === 'arrowleft' || k === 'a') { keys.l = 1; drag = null; e.preventDefault(); } if (k === 'arrowright' || k === 'd') { keys.r = 1; drag = null; e.preventDefault(); }
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') keys.l = 0; if (k === 'arrowright' || k === 'd') keys.r = 0; });
  const view = $('view');
  view.addEventListener('pointerdown', e => { if (mode !== 'play') return; drag = { id: e.pointerId, px: e.clientX, want: sim.x }; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; drag.want = Math.max(-1.75, Math.min(1.75, drag.want + (e.clientX - drag.px) * 4.4 / Math.min(innerWidth, 620))); drag.px = e.clientX; });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, () => { drag = null; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => { keys.l = keys.r = 0; });
  window.craneGame = { tick, get sim() { return sim; }, get mode() { return mode; }, keys, start, flap };
}
