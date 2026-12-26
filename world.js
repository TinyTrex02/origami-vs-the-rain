// Everything you see: sill, house, town, jar, ghosts, crane and water. Units: 1 = 10 cm on the game's scale.
window.makeWorld = function (canvas) {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), END = -30;
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, 0.1, 160);
  scene.background = new T.Color('#1c3541'); scene.fog = new T.Fog('#1c3541', 14, 95);

  // ---------- textures ----------
  function tex(w, h, draw, o = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace;
    t.anisotropy = gl.capabilities.getMaxAnisotropy();
    if (o.rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.rep); }
    return t;
  }
  const glowTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffff88'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const planks = 4;
  function wood(g, w, h, rough) {
    for (let p = 0; p < planks; p++) {
      const x0 = p * w / planks, pw = w / planks;
      g.save(); g.beginPath(); g.rect(x0, 0, pw, h); g.clip();
      g.fillStyle = rough ? '#7a7a7a' : ['#a86c3a', '#b67a45', '#9d6233', '#b17340'][p]; g.fillRect(x0, 0, pw, h);
      const knot = rnd(.8, .2) * h, kx = x0 + pw * rnd(.7, .3);
      for (let i = 0; i < 70; i++) {
        const bx = x0 + pw * i / 70, a = rnd(.3, .04);
        g.strokeStyle = rough ? `rgba(${i % 3 ? 30 : 210},${i % 3 ? 30 : 210},${i % 3 ? 30 : 210},${a * .5})` : (i % 4 ? `rgba(74,36,14,${a})` : `rgba(240,184,120,${a * .7})`);
        g.lineWidth = rnd(3, .6); g.beginPath();
        for (let y = -8; y <= h + 8; y += 16) {
          const k = Math.exp(-(((y - knot) / 60) ** 2)) * Math.sign(bx - kx) * 16 * Math.exp(-Math.abs(bx - kx) / 40);
          g.lineTo(bx + k + Math.sin(y / h * Math.PI * 2 + p) * 4, y);
        }
        g.stroke();
      }
      if (!rough) { g.fillStyle = '#4a240eaa'; g.beginPath(); g.ellipse(kx, knot, 5, 13, 0, 0, 7); g.fill(); }
      g.restore(); g.fillStyle = rough ? '#fff' : '#2c1408'; g.fillRect(x0 - 2, 0, 4, h);
    }
    if (rough) for (let i = 0; i < 26; i++) { // wet patches: dark = shiny
      const x = rnd(w), y = rnd(h), r = rnd(80, 20);
      for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x, y + oy, 0, x, y + oy, r); q.addColorStop(0, '#101010ee'); q.addColorStop(.7, '#181818bb'); q.addColorStop(1, '#2020'); g.fillStyle = q; g.fillRect(x - r, y + oy - r, r * 2, r * 2); }
    }
  }
  const washi = tex(256, 256, (g, w) => { // overlapping wave pattern on red paper
    g.fillStyle = '#d5301f'; g.fillRect(0, 0, w, w);
    const R = 32;
    for (let row = 0; row < 18; row++) for (let c = -1; c < 6; c++) {
      const x = c * R * 2 + (row % 2 ? R : 0), y = row * R / 2;
      for (const [k, col] of [[1, '#f4d9a8'], [.9, '#d5301f'], [.62, '#f4d9a8'], [.52, '#d5301f'], [.24, '#f4d9a8']]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, R * k, 0, 7); g.fill(); }
    }
  }, { rep: [1, 1] });
  const room = tex(512, 512, (g, w, h) => { // the warm room behind the panes
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#8a4a1c'); b.addColorStop(.6, '#e59a45'); b.addColorStop(1, '#7b3d18'); g.fillStyle = b; g.fillRect(0, 0, w, h);
    g.filter = 'blur(5px)';
    g.fillStyle = '#5a2a12'; g.fillRect(40, 190, 170, 10); g.fillRect(40, 280, 170, 10);
    ['#8d2f22', '#2f5560', '#d9b26a', '#6b3a1c', '#a8562b', '#31474a', '#e0c79a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(48 + i * 22, 130 + i % 3 * 8, 16, 60 - i % 3 * 8); g.fillRect(56 + i * 21, 226 + i % 2 * 10, 15, 54 - i % 2 * 10); });
    g.fillStyle = '#4a2210'; g.fillRect(330, 300, 8, 212); g.fillStyle = '#fff0c0'; g.beginPath(); g.moveTo(290, 210); g.lineTo(378, 210); g.lineTo(408, 305); g.lineTo(260, 305); g.fill();
    g.filter = 'none';
    const q = g.createRadialGradient(334, 260, 10, 334, 260, 230); q.addColorStop(0, '#fff3c8dd'); q.addColorStop(1, '#ffb54a00'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6d2a1acc'; g.beginPath(); g.moveTo(430, 0); g.quadraticCurveTo(400, 300, 440, 512); g.lineTo(512, 512); g.lineTo(512, 0); g.fill();
    for (let i = 0; i < 230; i++) { const x = rnd(w), y = rnd(h), r = rnd(4, 1); g.fillStyle = '#fff7dc66'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#5a2a1266'; g.beginPath(); g.arc(x, y - r * .4, r * .7, 0, 7); g.fill(); }
  });
  const patch = tex(256, 256, (g) => { g.filter = 'blur(9px)'; g.fillStyle = '#fff'; g.fillRect(26, 26, 92, 204); g.fillRect(138, 26, 92, 204); });

  // reflections for glass, water and wet wood
  { const e = new T.Scene(), box = (c, x, y, z, w, h, d, k = 1) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); };
    e.background = new T.Color('#16303c'); box('#ffa94d', 6, 1, 0, .2, 4, 3, 5); box('#ffa94d', 6, 1, -6, .2, 4, 3, 5); box('#9fd0e6', -5, 6, -4, 7, .2, 9, 2.2); box('#0a1318', 0, -6, 0, 30, .2, 30); box('#ffcf87', 0, .5, -9, 1.4, 1.6, .2, 7);
    const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(e, .03).texture; }
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .75, envMapIntensity: .55, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene, sh = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !!(sh & 1); o.receiveShadow = !!(sh & 2); parent.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);

  // ---------- light ----------
  scene.add(new T.HemisphereLight('#a5cbdc', '#3b2517', 1.05));
  const moon = new T.DirectionalLight('#cfe9f5', 2.1); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -5, right: 5, top: 7, bottom: -7, near: 1, far: 30 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; moon.shadow.radius = 5;
  scene.add(moon, moon.target);
  const warm = new T.PointLight('#ff9d45', 26, 11, 1.7); scene.add(warm);

  // ---------- sky and town ----------
  const sky = new T.Mesh(new T.SphereGeometry(110, 32, 18), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, map: tex(1024, 512, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, 0, h * .56); b.addColorStop(0, '#0c1a23'); b.addColorStop(.6, '#1d3a48'); b.addColorStop(1, '#55808c'); g.fillStyle = b; g.fillRect(0, 0, w, h); g.fillStyle = '#0b161c'; g.fillRect(0, h * .57, w, h);
    for (let i = 0; i < 80; i++) { const x = rnd(w), y = rnd(h * .5), r = rnd(80, 30), k = y / h * 2; g.save(); g.translate(x, y); g.scale(2.1, .55); const q = g.createRadialGradient(0, -r * .2, 0, 0, 0, r); const l = i % 3 ? '12,26,36' : '110,150,164'; q.addColorStop(0, `rgba(${l},${i % 3 ? .55 : .3 + k * .15})`); q.addColorStop(1, `rgba(${l},0)`); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
    g.filter = 'blur(4px)'; g.drawImage(g.canvas, 0, 0);
  }) })); scene.add(sky);
  const town = new T.Group(); scene.add(town);
  { const wall = [std('#24404a'), std('#2c4a52'), std('#1e3640')], roof = std('#142831', { roughness: .35, envMapIntensity: 1 }), lit = new T.MeshBasicMaterial({ color: '#ffc36b' }), dim = new T.MeshBasicMaterial({ color: '#b86f35' });
    const prism = new T.BufferGeometry(); prism.setAttribute('position', new T.Float32BufferAttribute([-.6,0,.55, .6,0,.55, 0,.5,.55, .6,0,-.55, -.6,0,-.55, 0,.5,-.55, .6,0,.55, .6,0,-.55, 0,.5,-.55, .6,0,.55, 0,.5,-.55, 0,.5,.55, -.6,0,-.55, -.6,0,.55, 0,.5,.55, -.6,0,-.55, 0,.5,.55, 0,.5,-.55], 3)); prism.computeVertexNormals();
    const pane = new T.PlaneGeometry(.8, 1.1);
    const house = (x, z, w, h, d, base) => { const g = new T.Group(); g.position.set(x, base, z); add(box(w, h, d), wall[Math.floor(rnd(3))], 0, h / 2, 0, g); const r = add(prism, roof, 0, h, 0, g); r.scale.set(w, w * .7, d);
      for (let i = 0; i < 4; i++) { const m = i % 3 ? lit : dim; if (rnd() < .7) add(pane, m, rnd(w * .32, -w * .32), h * rnd(.85, .55), d / 2 + .02, g); if (rnd() < .7) { const p = add(pane, m, w / 2 + .02, h * rnd(.85, .55), rnd(d * .4, -d * .4), g); p.rotation.y = Math.PI / 2; } } town.add(g); };
    for (let i = 0; i < 13; i++) house(-10 - (i % 3) * 6 - rnd(2), 4 - i * 5, rnd(6, 4), rnd(8, 5), rnd(6, 4), -9 + (i % 3) * 1.2);
    for (let i = 0; i < 9; i++) house(-24 + i * 6.5 + rnd(2), END - 26 - (i % 2) * 9, rnd(7, 5), rnd(11, 7), 5, -8 + (i % 2) * 2);
  }

  // ---------- sill, wall and windows ----------
  const wTop = 4.9, zMid = -17, zLen = 62;
  const woodRep = [1, zLen / 9.8];
  const sill = add(box(wTop, .42, zLen), [0, 0, 1, 0, 0, 0].map(k => k ? new T.MeshStandardMaterial({ map: tex(512, 1024, (g, w, h) => wood(g, w, h), { rep: woodRep }), roughnessMap: tex(512, 1024, (g, w, h) => wood(g, w, h, true), { data: true, rep: woodRep }), envMapIntensity: .8 }) : std('#6d3f1f')), 0, -.21, zMid, scene, 2);
  const paint = std('#1f4a4c', { roughness: .45 }), dark = std('#16383a', { roughness: .5 });
  add(box(1, 5, zLen), dark, 2.95, -2.85, zMid);
  const glassM = new T.MeshBasicMaterial({ map: room }), patches = new T.MeshBasicMaterial({ map: patch, color: '#ff9a3c', transparent: true, opacity: .12, blending: T.AdditiveBlending, depthWrite: false });
  const bay = 5.2;
  for (let i = -1; i < 10; i++) {
    const z = 4 - i * bay;
    const p = add(new T.PlaneGeometry(bay - .5, 5), glassM, 2.7, 3, z); p.rotation.y = -Math.PI / 2;
    add(box(.5, 6.4, .5), paint, 2.62, 3, z + bay / 2, scene, 1);
    add(box(.16, 5, .13), paint, 2.6, 3, z); add(box(.16, .13, bay), paint, 2.6, 2.7, z);
    const s = add(new T.PlaneGeometry(4, 4.2), patches, .75, .006, z - .3); s.rotation.set(-Math.PI / 2, 0, -.2);
  }
  add(box(.62, .5, zLen), paint, 2.6, .25, zMid, scene, 3); add(box(.7, .6, zLen), paint, 2.6, 5.8, zMid);
  add(box(1.5, .16, zLen), dark, 2.75, 6.7, zMid).rotation.z = .16;

  // ---------- props down the outer edge ----------
  { const clay = std('#a4512f'), leaf = std('#4f8a54', { side: T.DoubleSide, roughness: .5 }), blue = std('#2f6f86', { roughness: .15, envMapIntensity: 1.4 }), cream = std('#eadfc8', { roughness: .3 }), bottle = std('#123f38', { roughness: .08, envMapIntensity: 2 });
    const potG = lathe([[0, 0], [.26, 0], [.36, .5], [.42, .5], [.42, .64], [.34, .64], [.32, .52], [0, .52]]), cupG = lathe([[0, 0], [.18, 0], [.3, .16], [.33, .42], [.29, .42], [.25, .16], [0, .1]]), botG = lathe([[0, 0], [.24, 0], [.25, .06], [.25, .72], [.09, 1], [.09, 1.28], [.12, 1.3], [.12, 1.4], [0, 1.4]]);
    const leafG = new T.PlaneGeometry(.17, .75, 1, 4); { const a = leafG.attributes.position; for (let i = 0; i < a.count; i++) { const t = a.getY(i) / .75 + .5; a.setXYZ(i, a.getX(i) * Math.sin(Math.PI * Math.min(.97, t * .85 + .12)) * 1.4, t * .7, t * t * .35); } leafG.computeVertexNormals(); }
    const kinds = [(x, z) => { add(potG, clay, x, 0, z, scene, 3); for (let i = 0; i < 11; i++) { const l = add(leafG, leaf, x, .5, z, scene, 1); l.rotation.set(rnd(.5), i * 2.4, 0, 'YXZ'); l.scale.setScalar(rnd(1.25, .7)); } },
      (x, z) => add(cupG, blue, x, 0, z, scene, 3), (x, z) => add(botG, bottle, x, 0, z, scene, 3), (x, z) => { for (let i = 0; i < 3; i++) add(cupG, cream, x, i * .13, z, scene, 3); }];
    [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 3, 0, 2].forEach((k, i) => kinds[k](-2.28 + rnd(.06), 1.4 - i * 2.35 + rnd(.5)));
  }

  // ---------- the jar of paper stars ----------
  const jar = new T.Group(); jar.position.set(0, 0, END - 15); scene.add(jar);
  const glass = new T.MeshPhysicalMaterial({ color: '#c8e8ea', transparent: true, opacity: .2, roughness: .03, envMapIntensity: 2.6, side: T.DoubleSide, depthWrite: false });
  add(lathe([[0, .04], [1.2, .04], [1.4, .2], [1.45, .5], [1.45, 2.5], [1.2, 3], [1.05, 3.15], [1.05, 3.45]], 48), glass, 0, 0, 0, jar);
  const rim = new T.MeshBasicMaterial({ color: '#d8f4f2', transparent: true, opacity: .5 });
  for (const [r, y] of [[1.06, 3.42], [1.38, .1]]) add(new T.TorusGeometry(r, .035, 8, 48), rim, 0, y, 0, jar).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const h = add(new T.CapsuleGeometry(.035, 1.7, 4, 8), rim, s * 1.2, 1.5, .62, jar); h.material = rim; }
  const lid = new T.Group(); lid.position.y = 3.42; jar.add(lid);
  const cork = std('#b88350', { roughness: .9 }); add(new T.CylinderGeometry(1.14, 1, .5, 36), cork, 0, .2, 0, lid, 1); add(new T.SphereGeometry(.24, 18, 12), cork, 0, .62, 0, lid, 1);
  let starG; { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .5 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    const g = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .16, bevelThickness: .2, bevelSegments: 1 }); starG = g;
    const ms = ['#ffb72e', '#f2602a', '#ffe08a', '#2fa596', '#dc2f4c'].map(c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .3, flatShading: true }));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt((i % 14) / 14) * 1.12, m = add(g, ms[i % 5], Math.cos(a) * r, .28 + Math.floor(i / 14) * .27 + rnd(.12), Math.sin(a) * r, jar); m.scale.setScalar(.17); m.rotation.set(rnd(6), rnd(6), 0); } }
  const jarLight = new T.PointLight('#ffb04d', 6, 16, 1.4); jarLight.position.y = 1.4; jar.add(jarLight);
  const glow = (c, s, o, p, x = 0, y = 0, z = 0) => { const q = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); q.scale.setScalar(s); q.position.set(x, y, z); p.add(q); return q; };
  const jarGlow = glow('#ff9d35', 10, .6, jar, 0, 1.1, -.4);

  // ---------- post frame behind the jar ----------
  for (const s of [-1, 1]) add(box(.45, 13, .45), paint, s * 3.6, 6, END - 17);
  add(box(8.6, .5, .6), paint, 0, 11.3, END - 17); add(box(7.4, .26, .4), dark, 0, 10.4, END - 17);

  // ---------- ghosts: one shape for the whole family ----------
  const ink = new T.MeshBasicMaterial({ color: '#141a22' });
  const ghostG = (() => { // a sheet over a head, with a scalloped hem
    const g = lathe([[.56, 0], [.53, .12], [.47, .34], [.43, .58], [.4, .74], [.33, .92], [.2, 1.04], [.08, 1.09], [0, 1.1]], 48), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = Math.max(0, 1 - y / .5), an = Math.atan2(a.getX(i), a.getZ(i)), k = 1 + Math.sin(an * 7) * .1 * t; a.setXYZ(i, a.getX(i) * k, y + Math.cos(an * 7) * .07 * t, a.getZ(i) * k); }
    g.computeVertexNormals(); return g; })();
  const ball8 = new T.SphereGeometry(1, 20, 14);
  function makeGhost(big) {
    const o = new T.Group(), m = std(big ? '#cfe0f2' : '#f2f8ff', { transparent: true, opacity: .96, side: T.DoubleSide, emissive: big ? '#5b83b5' : '#86a9cc', emissiveIntensity: .42, roughness: .6 }); scene.add(o);
    const part = (sx, sy, sz, x, y, z, mat) => { const p = add(ball8, mat, x, y, z, o); p.scale.set(sx, sy, sz); return p; };
    add(ghostG, m, 0, 0, 0, o, 1); const arms = [-1, 1].map(s => { const p = part(.09, .17, .09, s * .47, .5, .12, m); p.rotation.z = s * .9; return p; });
    const eyes = [-1, 1].map(s => part(.062, .1, .04, s * .15, .76, .375, ink)), mouth = part(.07, .07, .04, 0, .57, .42, ink);
    const pink = new T.MeshBasicMaterial({ color: '#ff9fb0', transparent: true, opacity: .75 }); if (!big) for (const s of [-1, 1]) part(.055, .032, .02, s * .27, .65, .345, pink);
    const brows = big ? [-1, 1].map(s => { const b = add(new T.CapsuleGeometry(.022, .15, 4, 8), ink, s * .16, .9, .33, o); b.rotation.set(-.35, 0, s * -1.15); return b; }) : [];
    const grin = add(new T.TorusGeometry(.12, .02, 8, 20, Math.PI), ink, 0, .66, .455, o); grin.rotation.z = Math.PI; grin.visible = false;
    const halo = glow('#8fd0ff', 2.1, .22, o, 0, .5, -.25);
    return { o, m, arms, eyes, mouth, pink, brows, grin, halo, x: 0, y: 0, z: 0, gone: 0, puff: 0 };
  }
  const minis = Array.from({ length: 6 }, () => makeGhost(false)), boss = makeGhost(true);

  // ---------- the crane ----------
  const crane = new T.Group(), body = new T.Group(); crane.add(body); scene.add(crane);
  const paperM = () => new T.MeshStandardMaterial({ map: washi, side: T.DoubleSide, flatShading: true, roughness: .8, envMapIntensity: .5, emissive: '#d5301f', emissiveIntensity: .1 });
  const mats = { L: paperM(), R: paperM(), body: paperM() }, folds = [];
  function paper(pts, tris, mat, parent) { // triangles, plus a crumpled copy to collapse into
    const pos = [], uv = [], end = [];
    for (const t of tris) for (const i of t) { const p = pts[i]; pos.push(...p); uv.push(p[0] * .9 + p[1] * .5, p[2] * .9 + p[1] * .5); const h = Math.sin(i * 12.9) * .5; end.push(p[0] * .62 + h * .1, (parent === body ? .03 : -.33) + Math.abs(h) * .3 * (1 - Math.min(1, Math.abs(p[0]))), p[2] * .6 + Math.cos(i * 7.7) * .13); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    folds.push({ g, a: pos, b: end }); return add(g, mat, 0, 0, 0, parent, 3);
  }
  paper([[0, .46, 0], [0, .02, -.38], [0, .02, .38], [-.17, .2, 0], [.17, .2, 0]], [[0, 1, 3], [0, 3, 2], [0, 4, 1], [0, 2, 4], [1, 2, 3], [1, 4, 2]], mats.body, body);
  paper([[-.085, .16, -.2], [.085, .16, -.2], [0, .06, -.36], [0, .28, -.14], [0, .92, -.72]], [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4]], mats.body, body);
  paper([[0, .94, -.73], [-.045, .82, -.66], [.045, .82, -.66], [0, .74, -1.02]], [[0, 1, 3], [0, 3, 2], [1, 2, 3]], mats.body, body);
  paper([[-.1, .16, .16], [.1, .16, .16], [0, .05, .34], [0, .3, .1], [0, .9, .82]], [[0, 4, 2], [2, 4, 1], [1, 4, 3], [3, 4, 0]], mats.body, body);
  const wings = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * .05, .36, 0); body.add(w);
    paper([[0, -.02, -.32], [0, .06, 0], [0, -.02, .3], [s * .5, .17, -.24], [s * .52, .25, 0], [s * .5, .17, .22], [s * 1.0, .2, -.02]], [[0, 3, 1], [3, 4, 1], [1, 4, 5], [1, 5, 2], [3, 6, 4], [4, 6, 5]], s < 0 ? mats.L : mats.R, w); return w; });
  crane.scale.setScalar(.9);
  const dryC = new T.Color('#fff'), wetC = new T.Color('#5d3b45');
  function crush(k) { for (const f of folds) { const p = f.g.attributes.position; for (let i = 0; i < p.array.length; i++) p.array[i] = f.a[i] + (f.b[i] - f.a[i]) * k; p.needsUpdate = true; f.g.computeVertexNormals(); } }

  // ---------- rain sheets, crane mark, wind arrows, splashes ----------
  const flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  // Rain on the wood: a bright leading edge, a solid wet body and rippling rings. Blue is used for nothing else.
  const sheetMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { a: { value: 1 }, t: { value: 0 }, size: { value: new T.Vector2(1, 1) } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float a,t;uniform vec2 size;
      float drop(vec2 p,float s){vec2 c=floor(p),f=fract(p)-.5;float h=fract(sin(dot(c,vec2(12.9,78.2))+s)*43758.5),k=fract(t*1.6+h);return smoothstep(.07,0.,abs(length(f)-k*.45))*(1.-k);}
      void main(){ vec2 m=u*size; float front=m.y, side=min(m.x,size.x-m.x), back=size.y-m.y;
        float n=.05*sin(m.x*7.+t*2.)+.03*sin(m.x*17.-t*3.); float edge=smoothstep(.17,.1,front)+.35*smoothstep(.07,.03,side); float soft=smoothstep(0.,.03,side)*smoothstep(0.,.16,back+n);
        float rip=drop(m*2.6,1.)+drop(m*2.6+.5,7.);
        vec3 col=mix(vec3(.0,.13,.42),vec3(.86,.98,1.),clamp(edge+rip*.45,0.,1.));
        gl_FragColor=vec4(col,a*soft*max(.88,min(1.,edge)));
        #include <colorspace_fragment>
      }` });
  const pool = (n, make) => Array.from({ length: n }, () => { const o = make(); o.visible = false; scene.add(o); return o; });
  const quad = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const sheets = pool(20, () => { const m = new T.Mesh(quad(), sheetMat()); m.frustumCulled = false; m.renderOrder = 3; return m; });
  // Easy only: a warm strip of light leading into the next gap.
  const guide = pool(1, () => { const m = new T.Mesh(quad(), new T.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; return m; })[0];
  // The mark under the crane is exactly as wide as the part that can be hit.
  const mark = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .95, depthWrite: false, depthTest: false })); mark.renderOrder = 6; scene.add(mark);
  const arrows = pool(3, () => { const s = new T.Shape([[-.3, .34], [.02, 0], [-.3, -.34], [-.02, -.34], [.32, 0], [-.02, .34]].map(p => new T.Vector2(...p))); const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide })); m.renderOrder = 5; return m; });
  const spots = pool(70, () => { const m = new T.Mesh(flat, new T.MeshStandardMaterial({ map: glowTex, alphaMap: glowTex, color: '#1a0e08', transparent: true, roughness: .05, envMapIntensity: 1.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.renderOrder = 1; return m; });
  const balls = pool(26, () => { const m = new T.Mesh(ball8, new T.MeshStandardMaterial({ color: '#2b8cf0', emissive: '#0b4fae', emissiveIntensity: .7, roughness: .04, envMapIntensity: 2.6, transparent: true })); m.castShadow = true; m.renderOrder = 4; return m; });
  const starM = new T.MeshStandardMaterial({ color: '#ffc21f', emissive: '#ff9a00', emissiveIntensity: .8, roughness: .35, flatShading: true });
  const stars = pool(8, () => { const o = new T.Group(); const m = add(starG, starM, 0, 0, 0, o, 1); m.scale.setScalar(.27); glow('#ffc94a', 1.5, .5, o); return o; });
  const ring = pool(1, () => new T.Mesh(new T.RingGeometry(.95, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, side: T.DoubleSide })))[0];
  let returned = [], flapT = 0, pops = 0;
  let si = 0;
  const spot = (x, z, r, c = '#1a0e08', o = .55) => { const s = spots[si++ % spots.length]; s.visible = true; s.position.set(x, .008 + (si % 20) * .0004, z); s.scale.set(r, 1, r * rnd(1.2, .9)); s.material.color.set(c); s.userData = { t: 0, o }; };
  const PN = 420, pp = new Float32Array(PN * 3).fill(-50), pv = new Float32Array(PN * 3), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); let pi = 0;
  const beads = new T.Points(pg, new T.PointsMaterial({ map: glowTex, color: '#dcf6ff', size: .15, transparent: true, depthWrite: false })); beads.frustumCulled = false; scene.add(beads);
  const burst = (x, y, z, n, s) => { for (let i = 0; i < n; i++) { const k = (pi++ % PN) * 3, a = rnd(6.28), q = rnd(s, s * .35); pp[k] = x; pp[k + 1] = y; pp[k + 2] = z; pv[k] = Math.cos(a) * q; pv[k + 1] = rnd(s * 2, s * .9); pv[k + 2] = Math.sin(a) * q; } };

  // falling rain and wind streaks
  const lines = (n, c, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 6), 3)); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); l.frustumCulled = false; scene.add(l); return l; };
  const RN = 700, rain = lines(RN, '#b9dfec', .3), rp = Array.from({ length: RN }, () => [rnd(26, 0), rnd(14), rnd(44), rnd(26, 17)]);
  const GN = 46, gale = lines(GN, '#f2fbff', 0), gp = Array.from({ length: GN }, () => [rnd(14), rnd(3.2, .15), rnd(14), rnd(1.6, .5)]);
  let level = 1, slant = 0, shake = 0, flash = 0, lamp = 1, clock = 0, trail = 0, hop = 0, pulp = 0, dawn = 0, roll = 0, hero = 1, blink = 0;

  function resize() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); cam.aspect = w / h; }
  addEventListener('resize', resize); resize();

  function render(s, dt, mode) {
    clock += dt; const menu = mode === 'menu', a = cam.aspect, soak = s.soak, cz = s.z;
    // crane pose
    const list = s.R - s.L, wantRoll = -list * .5 - (s.v + s.wind) * .07;
    roll += (wantRoll - roll) * Math.min(1, dt * 9);
    if (s.over === 'pulp') { if (!pulp) spot(s.x, cz, 1.25, '#8c1408', .85); pulp = Math.min(1, pulp + dt * 1.1); } else if (pulp) pulp = 0;
    hop = s.over === 'home' ? Math.min(1, hop + dt * .62) : 0;
    dawn += ((hop >= .8 ? 1 : 0) - dawn) * Math.min(1, dt * 1.4);
    crush(pulp * pulp * (3 - 2 * pulp));
    crane.position.set(s.x, .02 + Math.abs(roll) * .32 * (1 - pulp) + Math.sin(clock * 5) * .012 * (1 - soak), cz);
    body.rotation.set((menu ? 0 : -.05) + soak * .1, -s.v * .05, roll * (1 - pulp));
    const beat = flapT ? Math.sin(flapT * 19) * flapT * 1.3 : 0, flap = beat + Math.sin(clock * (hop ? 24 : 6)) * (hop ? .5 : .05) * (1 - soak * .7);
    wings[0].rotation.z = -(flap - s.L * .62) * (1 - pulp); wings[1].rotation.z = (flap - s.R * .62) * (1 - pulp);
    wings[0].rotation.x = s.L * .16; wings[1].rotation.x = s.R * .16;
    for (const k of ['L', 'R', 'body']) { const w = k === 'body' ? soak : s[k]; mats[k].color.lerpColors(dryC, wetC, Math.min(1, w * 1.1)); mats[k].roughness = .8 - w * .62; mats[k].envMapIntensity = .5 + w * 1.1; mats[k].emissiveIntensity = .1 * (1 - w); }
    if (hop) { const h = Math.min(1, hop / .75), e = h * h * (3 - 2 * h); crane.position.set(s.x * (1 - e), Math.sin(Math.min(1, h * 1.02) * Math.PI) * 5.4 + e * .95, cz + e * -15); crane.scale.setScalar(.9 - e * .12); }
    else crane.scale.setScalar(menu ? 1.08 : .9);
    const open = hop ? Math.sin(Math.min(1, hop / .95) * Math.PI) : 0; lid.position.set(open * 1.9, 3.42 + open * 1.5, 0); lid.rotation.z = -open * .9;
    // dye bleeds out behind soaked paper
    trail -= dt; if (soak > .12 && trail < 0 && !menu && mode === 'play') { trail = .3 - soak * .16; const sd = list < 0 ? -1 : 1; spot(s.x + sd * rnd(.4, .1), cz + .3, .07 + soak * .1, '#8c1408', .7); if (soak > .3) burst(s.x + sd * .55, .35, cz, 1, .4); }

    // rain sheets: z runs away from the crane, and distance is time
    { let n = 0, bn = 0; const play = mode !== 'menu' && !s.over, ghostZ = cz - CraneSim.VIEW - .5;
      const ball = (x, y, z, rad, o = 1) => { if (bn >= balls.length || rad < .02) return; const m = balls[bn++], q = 1 + Math.sin(clock * 13 + bn * 2) * .06; m.visible = o > .02; m.position.set(x, y, z); m.scale.set(rad * q, rad / q, rad); m.material.opacity = .93 * o; };
      let volley = null;
      if (play) for (const p of s.sheets) {
        const k = Math.min(1, (s.t - p.born) / CraneSim.CHARGE), flying = s.t >= p.fire, near = flying ? (s.t - p.at) * p.v : -CraneSim.VIEW, z = x => near - p.skew * p.v * x, d = Math.max(0, -near);
        if (s.t < p.fire + .22 || !volley) volley = p;
        if (near > 5) continue;
        const fade = p.dim < 1 ? p.dim + (1 - p.dim) * Math.min(1, Math.max(0, (d - 3.4) / 1.6)) : 1, seen = near > 0 ? 1 : fade;
        for (const [a, b] of p.spans) {
          if (b - a < .05) continue;
          if (flying && n < sheets.length) { const m = sheets[n++], q = m.geometry.attributes.position, u = m.material.uniforms; m.visible = true; // the wet track under the water
            q.array.set([a, .025, cz + z(a), b, .025, cz + z(b), b, .025, cz + z(b) - p.len, a, .025, cz + z(a) - p.len]); q.needsUpdate = true;
            u.a.value = seen * Math.min(1, (s.t - p.fire) * 6); u.t.value = clock; u.size.value.set(b - a, p.len); }
          const c = p.big ? 1 : CraneSim.balls(b - a), wid = (b - a) / c, rad = Math.min(p.big ? 1.02 : .4, wid * .47);
          for (let i = 0; i < c; i++) { const x = a + wid * (i + .5); if (p.hitAt !== undefined && Math.abs(x - p.hitAt) < wid * .6) continue; // this one burst on the crane
            for (let row = 0; row < (p.big ? 1 : Math.round(p.len / .8)); row++) ball(x, rad + (1 - k) * .3, cz + z(x) - rad - row * .8, rad * k, seen); }
        }
      }
      // flapped water flies back and pops whoever threw it
      for (const f of returned) { f.t += dt * 2.6; const e = Math.min(1, f.t); ball(f.x + (f.to - f.x) * e, f.r + Math.sin(e * Math.PI) * 1.5, f.z + (ghostZ - f.z) * e, f.r); if (e >= 1) { burst(f.to, .7, ghostZ, 16, 2); f.big ? boss.gone = 1.1 : 0; } }
      if (returned.length && (returned = returned.filter(f => f.t < 1)).length === 0) { minis.forEach((g, i) => { if (i < pops) { g.gone = 1.5; burst(g.x, .7, g.z, 22, 2.2); } }); }
      for (; bn < balls.length; bn++) balls[bn].visible = false; for (; n < sheets.length; n++) sheets[n].visible = false;

      // mini ghosts slide to where they will shoot from, puff up, and recoil
      const slots = volley && !volley.big ? volley.spans.flatMap(([a, b]) => { const c = b - a < .05 ? 0 : CraneSim.balls(b - a); return Array.from({ length: c }, (_, i) => a + (b - a) * (i + .5) / c); }) : [];
      const charge = volley ? Math.max(0, Math.min(1, (s.t - volley.born) / CraneSim.CHARGE)) : 0, kick = volley ? Math.max(0, 1 - Math.abs(s.t - volley.fire - .06) / .16) : 0;
      const hide = play && s.section === 4 ? .1 : 1, bossIn = play && s.section === 5;
      minis.forEach((g, i) => { const on = i < slots.length; let x = on ? slots[i] : (i - 2.5) * .78, y = on ? .12 : .35 + Math.sin(clock * 2.2 + i * 1.7) * .16, z = ghostZ;
        if (play && slots.length && !on) { x = -2.6 - (i - slots.length) * .8; y = 1 + Math.sin(clock * 2.2 + i * 1.7) * .16; }
        if (menu) { x = -.75 + i * .78 - (i > 2 ? .4 : 0); z = cz - 5.2 - (i % 3) * 1.3; }
        const q = Math.min(1, dt * (on ? 15 : 7)); g.x += (x - g.x) * q; g.y += (y - g.y) * q; g.z = z + (on ? kick * -.45 : 0);
        g.gone = Math.max(0, g.gone - dt); const show = s.over === 'home' ? Math.max(0, 1 - hop * 4) : g.gone > .35 ? 0 : 1 - g.gone / .35, puff = on && s.t < volley.fire ? charge : 0; g.puff += (puff - g.puff) * Math.min(1, dt * 22);
        g.o.visible = show > .01; g.o.position.set(g.x, g.y, g.z); g.o.scale.set((.95 + g.puff * .16) * show, (.95 + g.puff * .1 - kick * (on ? .18 : 0)) * show, (.95 + g.puff * .2) * show);
        g.o.rotation.set(on ? kick * .3 : 0, 0, Math.sin(clock * 3 + i) * .07); g.mouth.scale.set(.05 + g.puff * .06 + (on ? kick * .05 : 0), .045 + g.puff * .08 + (on ? kick * .05 : 0), .04); g.arms.forEach((a, j) => a.rotation.z = (j ? 1 : -1) * (.9 + g.puff * 1.2 + Math.sin(clock * 5 + i) * .15));
        const f = 1 - Math.min(1, dt * 6); g.m.opacity = .96 * (hide + (g.m.opacity / .96 - hide) * f); g.pink.opacity = .75 * hide; g.halo.material.opacity = .22 * hide + g.puff * .35; });

      // the big ghost waits over the jar, then joins the line
      const g0 = boss, big = volley && volley.big, bx = bossIn ? (big ? (volley.spans[0][0] + volley.spans[0][1]) / 2 : Math.sin(clock * .9) * .8) : s.omen * 1.4 + Math.sin(clock * .6) * .5;
      const tz = bossIn ? ghostZ - 1.5 : END - 14.5, depth = cam.position.z - tz, ty = bossIn ? (big ? .15 : 1.25) : Math.min(4.6, 3.4 + depth * .085 - 2.9 * (1 - dawn) + dawn * 4), bq = Math.min(1, dt * (big ? 9 : 3));
      g0.x += (bx - g0.x) * bq; g0.y += (ty - g0.y) * bq; g0.z += (tz - g0.z) * Math.min(1, dt * 4); g0.gone = Math.max(0, g0.gone - dt);
      const blow = Math.max(Math.abs(s.omen) * (s.gust && s.t < s.gust.start ? 1 : .6), big && s.t < volley.fire ? charge : 0); g0.puff += (blow - g0.puff) * Math.min(1, dt * 12);
      const bs = 2.9 * (g0.gone > .3 ? .82 : 1); g0.o.position.set(g0.x, g0.y + Math.sin(clock * 1.7) * .15, g0.z); g0.o.scale.set(bs * (1 + g0.puff * .16), bs * (1 + g0.puff * .06), bs * (1 + g0.puff * .16)); g0.o.rotation.set(big ? kick * .25 : 0, s.gust ? s.gust.dir * .45 : 0, Math.sin(clock * 1.3) * .05 + (g0.gone ? Math.sin(clock * 40) * .1 : 0) - s.omen * .12);
      const happy = dawn > .4; g0.grin.visible = happy; g0.mouth.visible = !happy; g0.brows.forEach(b => b.visible = !happy); g0.mouth.scale.set(.06 + g0.puff * .09, .03 + g0.puff * .11, .04); g0.halo.material.opacity = .25 + g0.puff * .3; g0.m.opacity = .96;

      stars.forEach((o, i) => { const p = play && s.stars[i]; o.visible = !!p && s.t > p.fire; if (o.visible) { o.position.set(p.x, .5 + Math.sin(clock * 5 + i) * .07, cz + (s.t - p.at) * p.v); o.rotation.y = clock * 3.4; } });
      flapT = Math.max(0, flapT - dt * 1.8); ring.visible = flapT > 0; if (ring.visible) { const e = 1 - flapT; ring.position.set(s.x, .1, cz - e * 3); ring.scale.setScalar(.5 + e * 6); ring.material.opacity = flapT * .8; }
      const g = play && s.cfg.guide && s.sheets.find(p => p.gap !== null && s.t < p.at + .15); guide.visible = !!g;
      if (g && g.at - s.t < .15) guide.visible = false; else if (g) { const h = s.cfg.gap * .55, far = Math.min(9.5, (g.at - s.t) * g.v); guide.geometry.attributes.position.array.set([g.gap - h, .02, cz - .55, g.gap + h, .02, cz - .55, g.gap + h, .02, cz - far, g.gap - h, .02, cz - far]); guide.geometry.attributes.position.needsUpdate = true; guide.material.opacity = g.dim < 1 && far < 3.4 ? .12 : .5; }
      mark.visible = play; mark.position.set(s.x, .04, cz + .02); mark.scale.set(.4, 1, .13); mark.material.color.set(s.danger ? '#ff2d1c' : '#ffffff');
      const w = play ? s.gust : null; arrows.forEach((m, i) => { m.visible = !!w; if (!w) return; m.position.set(s.x + w.dir * (.75 + i * .42), .5, cz); m.scale.setScalar(.8); m.rotation.x = 0; m.rotation.y = w.dir < 0 ? Math.PI : 0; m.material.opacity = .25 + .75 * Math.max(0, Math.sin(clock * 9 - i * 1.1)); }); }
    for (const q of spots) if (q.visible) { const t = q.userData.t += dt / 9; q.material.opacity = q.userData.o * Math.min(1, (1 - t) * 2); if (t >= 1) q.visible = false; }
    for (let i = 0; i < PN; i++) { const k = i * 3; if (pp[k + 1] < -2) continue; pv[k + 1] -= 11 * dt; for (let j = 0; j < 3; j++) pp[k + j] += pv[k + j] * dt; if (pp[k + 1] < 0) pp[k + 1] = -50; } pg.attributes.position.needsUpdate = true;

    // weather
    const wantLevel = dawn > .1 ? 0 : menu ? .6 : .45 + s.section * .11; level += (wantLevel - level) * Math.min(1, dt * 2);
    slant += ((s.wind * 1.6 + s.omen * 1.2 + (s.section === 3 || s.section >= 4 ? s.dir * 2.2 : 0)) - slant) * Math.min(1, dt * 3);
    { const q = rain.geometry.attributes.position, A = q.array; rain.geometry.setDrawRange(0, Math.floor(RN * level) * 2);
      for (let i = 0; i < RN; i++) { const r = rp[i]; r[1] -= r[3] * dt; r[0] += slant * 2 * dt; if (r[1] < -4) { r[1] = 11; r[0] = rnd(26); r[2] = rnd(44); } const x = r[0] - 28.8, z = cam.position.z - 2.5 - r[2]; A.set([x, r[1], z, x - slant * .05, r[1] + .75, z], i * 6); } q.needsUpdate = true; }
    { const w = s.wind, q = gale.geometry.attributes.position, A = q.array; gale.material.opacity = Math.min(.55, Math.abs(w) * .4); for (let i = 0; i < GN; i++) { const r = gp[i]; r[0] = ((r[0] + w * 9 * dt) % 14 + 14) % 14; const x = r[0] - 7, z = cz + 3 - r[2]; A.set([x, r[1], z, x - Math.sign(w) * r[3], r[1] + .04, z], i * 6); } q.needsUpdate = true; }

    // light
    lamp += ((s.section === 4 && mode !== 'menu' ? .3 : 1) - lamp) * Math.min(1, dt * 3); flash = Math.max(0, flash - dt * 2.2);
    const f = flash * flash * (calm ? .25 : 1); glassM.color.setScalar(lamp); patches.opacity = .12 * lamp; warm.intensity = 13 * lamp;
    moon.intensity = 2.1 + f * 5 + dawn * 1.2; moon.color.lerpColors(new T.Color('#cfe9f5'), new T.Color('#ffd9ae'), dawn); sky.material.color.setRGB(1 + f * 1.6 + dawn * .9, 1 + f * 1.8 + dawn * .55, 1 + f * 2 + dawn * .3);
    moon.position.set(s.x - 4.5, 11, cz + 3); moon.target.position.set(s.x, 0, cz - 2.5); warm.position.set(2.1, 2.1, cz - .8);
    jarGlow.material.opacity = .5 + Math.sin(clock * 2) * .05 + dawn * .25;

    // camera: behind and above; pulled back on tall screens so the whole sill fits
    shake = Math.max(0, shake - dt * 2.4); const sh = shake * shake * (calm ? .02 : .16), tall = Math.max(0, 1 - a);
    hero += ((menu ? 1 : 0) - hero) * Math.min(1, dt * 2.6); const H = hero, close = Math.max(0, 1 - (300 - s.d) / 30) * (1 - H);
    const back = 5.9 + tall * 2.6 - H * 1.3 + close * 1.4 + dawn * 2.6;
    const dist = back, half = 2.25; cam.fov = Math.min(86, Math.max(44, 2 * Math.atan(half / (dist * a)) * 57.3)) - H * Math.max(0, tall) * 10; cam.updateProjectionMatrix();
    const push = Math.min(1, hop / .75) ** 2 * 11;
    cam.position.set(s.x * .42 * (1 - H) + H * (.95 - tall * .95) + rnd(sh, -sh) + Math.sin(clock * .3) * .06 * H, 3.9 + tall * 1.1 - H * 1.6 + rnd(sh, -sh), cz + back - push);
    cam.lookAt(s.x * .3 * (1 - H) + H * (.8 - tall * .8), 0.35 + tall * -.5 + close * .5 + dawn * 1.7 - H * tall * 2.2 + H * .5, cz - 6 - push); cam.rotateZ(-s.wind * .012 * (calm ? 0 : 1));
    sky.position.set(0, 0, cam.position.z);
    gl.render(scene, cam);
  }
  return { render, hit(x, z) { burst(x, .5, z, 34, 2.1); shake = 1; }, land(e) { for (const [a, b] of e.spans) for (let x = a + .2; x < b; x += .45) burst(x, .05, e.z, 4, .9); },
    flap(s, e) { flapT = 1; pops = e.pops; returned = []; const VIEW = CraneSim.VIEW;
      for (const p of e.back) { const near = s.t >= p.fire ? (s.t - p.at) * p.v : -VIEW; for (const [a, b] of p.spans) { if (b - a < .05) continue; const c = p.big ? 1 : CraneSim.balls(b - a), wid = (b - a) / c; for (let i = 0; i < c && returned.length < 18; i++) { const x = a + wid * (i + .5); returned.push({ x, to: x * .9, z: s.z + near - p.skew * p.v * x, r: Math.min(p.big ? 1.02 : .4, wid * .47), t: 0, big: p.big }); } } }
      if (!returned.length) pops = 0; burst(s.x, .3, s.z - .4, 30, 2.4); shake = .6; },
    star(s, x) { for (let i = 0; i < 2; i++) burst(x, .5, s.z, 7, 1.1); },
    bolt(k = 1) { flash = k; }, thump(k) { shake = Math.max(shake, k); }, clear() { for (const o of spots) o.visible = false; pp.fill(-50); shake = flash = 0; hop = pulp = flapT = 0; returned = []; for (const g of [...minis, boss]) g.gone = 0; boss.z = END - 14.5; } };
};
