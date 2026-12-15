/* ============================================================
   BLACKSITE: ZERO — assets.js
   Procedural textures & low-poly model builders (no external
   assets required — everything generated at runtime).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.assets = (function () {
  const A = {};
  const texCache = {};

  function canvasTex(key, w, h, fn, opts) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    if (opts && opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    texCache[key] = t;
    return t;
  }

  function noiseOver(ctx, w, h, alpha, dark) {
    for (let i = 0; i < w * h / 14; i++) {
      const v = Math.random() * 255 | 0;
      ctx.fillStyle = `rgba(${dark ? 0 : v},${dark ? 0 : v},${dark ? 0 : v},${alpha})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }

  /* ---------------- texture set ---------------- */
  A.groundWet = () => canvasTex('ground', 512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#23262b'); g.addColorStop(1, '#17191d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    noiseOver(ctx, w, h, 0.10);
    for (let i = 0; i < 40; i++) { // cracks / stains
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      let x = Math.random() * w, y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) { x += (Math.random() - .5) * 60; y += (Math.random() - .5) * 60; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (let i = 0; i < 26; i++) { // dark patches
      ctx.fillStyle = 'rgba(5,6,8,0.35)';
      ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 14 + Math.random() * 46, 10 + Math.random() * 30, Math.random() * 3, 0, 7); ctx.fill();
    }
  }, { repeat: [24, 24] });

  A.concrete = () => canvasTex('concrete', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3d4148'; ctx.fillRect(0, 0, w, h);
    noiseOver(ctx, w, h, 0.12);
    ctx.strokeStyle = 'rgba(0,0,0,0.30)';
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, i * h / 4); ctx.lineTo(w, i * h / 4); ctx.stroke(); }
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = 'rgba(10,12,14,0.18)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 40, 3 + Math.random() * 9);
    }
  });

  A.metal = () => canvasTex('metal', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2c3138'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { // panel seams
      ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, i * h / 8, w, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, i * h / 8 + 2, w, 1);
    }
    noiseOver(ctx, w, h, 0.08);
    for (let i = 0; i < 30; i++) { // rivets
      ctx.fillStyle = 'rgba(180,190,200,0.25)';
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 1.6, 0, 7); ctx.fill();
    }
  });

  A.camo = (key, cols) => canvasTex('camo_' + key, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h);
    for (let i = 1; i < cols.length; i++) {
      ctx.fillStyle = cols[i];
      for (let j = 0; j < 26; j++) {
        ctx.beginPath();
        const x = Math.random() * w, y = Math.random() * h;
        ctx.ellipse(x, y, 12 + Math.random() * 30, 8 + Math.random() * 18, Math.random() * 3, 0, 7);
        ctx.fill();
      }
    }
    noiseOver(ctx, w, h, 0.05, true);
  });

  A.crate = () => canvasTex('crate', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3a4132'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = 'rgba(220,200,90,0.5)'; ctx.font = 'bold 22px monospace'; ctx.fillText('A-17', w / 2 - 20, h / 2 + 8);
    noiseOver(ctx, w, h, 0.09, true);
  });

  A.hazard = () => canvasTex('hazard', 128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#15161a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c9a23a';
    for (let x = -h; x < w; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 12, 0); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 12, h); ctx.fill();
    }
  });

  A.emblem = () => canvasTex('emblem', 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(220,228,240,0.92)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(w/2, 22); ctx.lineTo(w-30, h-36); ctx.lineTo(30, h-36); ctx.closePath(); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(w/2, 52); ctx.lineTo(w-58, h-60); ctx.lineTo(58, h-60); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w/2, 86); ctx.lineTo(w/2, h-84); ctx.stroke();
    ctx.beginPath(); ctx.arc(w/2, h/2+18, 14, 0, 7); ctx.stroke();
  });

  A.avatar = (seed, hue) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const ctx = c.getContext('2d');
    const rnd = (() => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    ctx.fillStyle = `hsl(${hue},22%,12%)`; ctx.fillRect(0, 0, 96, 96);
    ctx.strokeStyle = `hsl(${hue},60%,62%)`; ctx.lineWidth = 4;
    ctx.beginPath();
    const sides = 3 + (seed % 3);
    for (let i = 0; i <= sides; i++) {
      const a = -Math.PI / 2 + i / sides * Math.PI * 2;
      const r = 30 + rnd() * 8;
      const x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = `hsl(${hue},70%,70%)`;
    ctx.beginPath(); ctx.arc(48, 48, 6 + rnd() * 5, 0, 7); ctx.fill();
    return c.toDataURL();
  };

  /* ---------------- materials ---------------- */
  A.mat = {
    concrete: () => new THREE.MeshStandardMaterial({ map: A.concrete(), roughness: .92, metalness: .05 }),
    metal: () => new THREE.MeshStandardMaterial({ map: A.metal(), roughness: .5, metalness: .75 }),
    darkMetal: () => new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .45, metalness: .8 }),
    gunmetal: () => new THREE.MeshStandardMaterial({ color: 0x191c20, roughness: .35, metalness: .85 }),
    crate: () => new THREE.MeshStandardMaterial({ map: A.crate(), roughness: .8, metalness: .2 }),
    hazard: () => new THREE.MeshStandardMaterial({ map: A.hazard(), roughness: .7, metalness: .3 }),
    camo: (k, c) => new THREE.MeshStandardMaterial({ map: A.camo(k, c), roughness: .9, metalness: .05 }),
    lamp: (c) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c || 0xfff2cf, emissiveIntensity: 2.4 }),
    redLamp: () => new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2211, emissiveIntensity: 2.8 })
  };

  /* ---------------- helpers ---------------- */
  function box(w, h, d, m, x, y, z) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    g.position.set(x || 0, y || 0, z || 0);
    g.castShadow = true; g.receiveShadow = true;
    return g;
  }
  function cyl(rt, rb, h, m, x, y, z, seg) {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), m);
    g.position.set(x || 0, y || 0, z || 0);
    g.castShadow = true; g.receiveShadow = true;
    return g;
  }
  A.box = box; A.cyl = cyl;

  /* ---------------- character soldier ---------------- */
  const PALETTES = {
    op_ranger:  { key: 'rng', cols: ['#3d4a35', '#2c3627', '#4d5c41', '#222a1d'], cloth: '#333d2c', skin: '#8a6a4e', vest: '#262b22' },
    op_night:   { key: 'ngt', cols: ['#23262e', '#191c22', '#2e3340', '#101318'], cloth: '#20242c', skin: '#7a5c44', vest: '#15181d' },
    op_desert:  { key: 'dst', cols: ['#8a7a56', '#6f6244', '#9c8c64', '#55492f'], cloth: '#7a6c4c', skin: '#8a6a4e', vest: '#4a4232' },
    op_arctic:  { key: 'arc', cols: ['#c9cfd6', '#a9b2bc', '#e3e8ee', '#8d97a3'], cloth: '#b9c0c9', skin: '#8a6a4e', vest: '#6d7681' },
    op_crimson: { key: 'crm', cols: ['#4a2020', '#331616', '#5d2b26', '#241010'], cloth: '#3a1d1b', skin: '#6e5340', vest: '#22100f' },
    enemy:      { key: 'hst', cols: ['#4c4438', '#3a342a', '#5c5342', '#2b2620'], cloth: '#453e32', skin: '#8a6a4e', vest: '#2a251d' }
  };
  A.palettes = PALETTES;

  A.buildSoldier = function (palKey) {
    const p = PALETTES[palKey] || PALETTES.enemy;
    const cloth = A.mat.camo(p.key, p.cols);
    const vest = new THREE.MeshStandardMaterial({ color: p.vest, roughness: .85 });
    const skin = new THREE.MeshStandardMaterial({ color: p.skin, roughness: .7 });
    const dark = A.mat.gunmetal();
    const g = new THREE.Group();
    const parts = {};

    parts.pelvis = box(.34, .18, .22, cloth, 0, .98, 0);
    parts.torso = box(.4, .5, .26, vest, 0, 1.3, 0);
    const chest = box(.42, .3, .3, cloth, 0, 1.32, 0);
    parts.head = new THREE.Group();
    const face = box(.2, .22, .2, skin, 0, 0, 0);
    const helm = box(.24, .14, .24, vest, 0, .08, 0);
    const visor = box(.18, .05, .02, dark, 0, .01, .11);
    parts.head.add(face, helm, visor);
    parts.head.position.set(0, 1.68, 0);

    parts.armL = new THREE.Group(); parts.armR = new THREE.Group();
    const armGeoM = cloth;
    const aL = box(.11, .46, .11, armGeoM, 0, -.18, 0);
    const aR = box(.11, .46, .11, armGeoM, 0, -.18, 0);
    parts.armL.add(aL); parts.armR.add(aR);
    parts.armL.position.set(-.26, 1.5, 0); parts.armR.position.set(.26, 1.5, 0);

    parts.legL = new THREE.Group(); parts.legR = new THREE.Group();
    parts.legL.add(box(.13, .9, .13, cloth, 0, -.45, 0));
    parts.legR.add(box(.13, .9, .13, cloth, 0, -.45, 0));
    parts.legL.position.set(-.1, .92, 0); parts.legR.position.set(.1, .92, 0);

    parts.gun = A.buildWeapon('m4', null, true);
    parts.gun.scale.setScalar(.8);
    parts.gun.position.set(.18, 1.28, .3);

    g.add(parts.pelvis, parts.torso, chest, parts.head, parts.armL, parts.armR, parts.legL, parts.legR, parts.gun);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    return { group: g, parts };
  };

  /* ---------------- weapons ---------------- */
  A.buildWeapon = function (kind, skinCols, worldScale) {
    const g = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: (skinCols && skinCols[0]) || 0x22262b, roughness: .38, metalness: .8 });
    const grip = new THREE.MeshStandardMaterial({ color: (skinCols && skinCols[1]) || 0x3a3229, roughness: .8, metalness: .1 });
    const accent = new THREE.MeshStandardMaterial({ color: (skinCols && skinCols[2]) || 0x111417, roughness: .3, metalness: .9 });
    const add = (m, w, h, d, x, y, z, rx) => { const q = box(w, h, d, m, x, y, z); if (rx) q.rotation.x = rx; g.add(q); return q; };

    switch (kind) {
      case 'p9': // pistol
        add(body, .05, .09, .22, 0, .045, 0);
        add(grip, .045, .12, .07, 0, -.03, -.075, .25);
        add(accent, .02, .02, .06, 0, .095, .1);
        break;
      case 'mp5':
        add(body, .06, .1, .5, 0, .05, .05);
        add(accent, .035, .035, .22, 0, .05, .38);           // barrel
        add(grip, .05, .14, .07, 0, -.03, -.06, .2);        // grip
        add(grip, .04, .16, .06, 0, -.05, .12, -.15);       // mag
        add(accent, .05, .05, .2, 0, .11, -.02);            // sight
        add(grip, .05, .07, .16, 0, .02, -.32);             // stock
        break;
      case 'm870':
        add(body, .06, .09, .62, 0, .05, .1);
        add(accent, .04, .04, .5, 0, .02, .28);             // tube
        add(grip, .07, .1, .18, 0, .05, -.26);              // stock
        add(grip, .05, .06, .14, 0, -.0, .18);              // pump
        add(grip, .05, .13, .06, 0, -.05, -.05, .2);
        break;
      case 'ak47':
        add(body, .06, .1, .62, 0, .05, .06);
        add(accent, .03, .03, .3, 0, .07, .44);
        add(grip, .07, .07, .26, 0, .05, .3);               // wood fore
        add(grip, .05, .14, .07, 0, -.04, -.02, .35);       // curved mag
        add(grip, .05, .12, .07, 0, -.04, -.14, .15);
        add(grip, .06, .09, .2, 0, .03, -.36);
        break;
      case 'lr50':
        add(body, .05, .09, .78, 0, .05, .1);
        add(accent, .025, .025, .5, 0, .07, .55);
        add(accent, .05, .05, .18, 0, .14, -.05);           // scope
        add(grip, .06, .1, .24, 0, .03, -.3);
        add(grip, .045, .13, .06, 0, -.05, -.02, .15);
        add(grip, .04, .1, .05, 0, -.05, .16, -.1);
        break;
      case 'm249':
        add(body, .09, .13, .6, 0, .05, .08);
        add(accent, .04, .04, .34, 0, .06, .44);
        add(grip, .1, .12, .16, 0, -.04, .05);              // box mag
        add(grip, .05, .13, .07, 0, -.04, -.16, .2);
        add(grip, .07, .1, .18, 0, .03, -.3);
        add(accent, .02, .08, .02, 0, -.08, .34);           // bipod
        break;
      default: // m4
        add(body, .06, .1, .6, 0, .05, .06);
        add(accent, .03, .03, .26, 0, .06, .4);             // barrel
        add(accent, .055, .06, .3, 0, .085, .22);           // rail
        add(grip, .05, .13, .07, 0, -.04, -.04, .2);        // grip
        add(grip, .045, .16, .06, 0, -.07, .12, -.12);      // mag
        add(accent, .05, .05, .14, 0, .14, -.02);           // optic
        add(grip, .05, .08, .18, 0, .03, -.34);             // stock
        break;
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = !worldScale; } });
    return g;
  };

  /* ---------------- structures ---------------- */
  A.buildBuilding = function (w, h, d, opts) {
    opts = opts || {};
    const g = new THREE.Group();
    const m = A.mat.concrete();
    const body = box(w, h, d, m, 0, h / 2, 0);
    g.add(body);
    // roof trim
    g.add(box(w + .3, .3, d + .3, A.mat.darkMetal(), 0, h + .15, 0));
    // windows (emissive strips)
    const winM = new THREE.MeshStandardMaterial({ color: 0x0a0c10, emissive: opts.winColor || 0x30405a, emissiveIntensity: .9, roughness: .4, metalness: .6 });
    const rows = Math.max(1, Math.floor(h / 3));
    const colsN = Math.max(2, Math.floor(w / 2.4));
    for (let r = 0; r < rows; r++) for (let c = 0; c < colsN; c++) {
      if (Math.random() < .42) continue;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), winM);
      win.position.set(-w / 2 + (c + .5) * (w / colsN), 1.8 + r * 3, d / 2 + .02);
      g.add(win);
    }
    // door
    const door = box(1.4, 2.2, .1, A.mat.darkMetal(), 0, 1.1, d / 2 + .04);
    g.add(door);
    if (opts.emblem) {
      const em = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ map: A.emblem(), transparent: true, emissive: 0xc8d4e8, emissiveIntensity: .55, emissiveMap: A.emblem() }));
      em.position.set(0, h * .62, d / 2 + .06);
      g.add(em);
    }
    return g;
  };

  A.buildWatchtower = function () {
    const g = new THREE.Group();
    const m = A.mat.darkMetal();
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      g.add(cyl(.08, .1, 6, m, x * 1.2, 3, z * 1.2));
    g.add(box(3.2, .2, 3.2, m, 0, 6, 0));
    g.add(box(3.2, 1, .08, m, 0, 6.6, 1.56));
    g.add(box(3.2, 1, .08, m, 0, 6.6, -1.56));
    g.add(box(.08, 1, 3.2, m, 1.56, 6.6, 0));
    g.add(box(.08, 1, 3.2, m, -1.56, 6.6, 0));
    g.add(box(3.6, .16, 3.6, A.mat.metal(), 0, 7.4, 0));
    for (const [x, z] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]])
      g.add(cyl(.05, .05, 1.3, m, x, 6.8, z));
    return g;
  };

  A.buildDish = function () {
    const g = new THREE.Group();
    const m = A.mat.metal();
    g.add(cyl(1.6, 2.2, 4, A.mat.concrete(), 0, 2, 0, 12));
    g.add(cyl(.3, .3, 5, m, 0, 6, 0));
    const dish = new THREE.Mesh(new THREE.SphereGeometry(3.6, 18, 10, 0, Math.PI * 2, 0, .62), new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: .55, metalness: .7, side: THREE.DoubleSide }));
    dish.position.set(0, 9.2, 0); dish.rotation.x = Math.PI * .78;
    dish.castShadow = true;
    g.add(dish);
    g.add(cyl(.05, .05, 3, m, 0, 9.4, 1.4));
    return g;
  };

  A.buildCrate = function (s) {
    const g = new THREE.Group();
    g.add(box(s, s, s, A.mat.crate(), 0, s / 2, 0));
    return g;
  };

  A.buildSandbags = function (w) {
    const g = new THREE.Group();
    const m = A.mat.camo('sand', ['#5c5340', '#4a4334', '#6b6150', '#3c362a']);
    const rows = 3, per = Math.floor(w / .62);
    for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
      const b = box(.6, .26, .4, m, -w / 2 + .31 + i * .62 + (r % 2 ? .2 : 0), .14 + r * .25, (Math.random() - .5) * .06);
      b.rotation.y = (Math.random() - .5) * .12;
      g.add(b);
    }
    return g;
  };

  A.buildBarrier = function () {
    const g = new THREE.Group();
    g.add(box(2.2, 1.1, .5, A.mat.concrete(), 0, .55, 0));
    const stripe = box(2.2, .3, .52, A.mat.hazard(), 0, .85, 0);
    g.add(stripe);
    return g;
  };

  A.buildContainer = function (color) {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: color || 0x5a3b2e, roughness: .7, metalness: .5 });
    g.add(box(6, 2.6, 2.4, m, 0, 1.3, 0));
    for (let i = -5; i <= 5; i++) g.add(box(.1, 2.5, 2.42, A.mat.darkMetal(), i * .55, 1.3, 0));
    return g;
  };

  A.buildFloodTower = function () {
    const g = new THREE.Group();
    const m = A.mat.darkMetal();
    g.add(cyl(.09, .14, 7.5, m, 0, 3.75, 0));
    g.add(box(1.6, .12, .5, m, 0, 7.4, 0));
    const lampM = A.mat.lamp(0xfff0c8);
    for (let i = -1; i <= 1; i++) {
      const l = box(.42, .3, .24, lampM, i * .52, 7.2, .2);
      l.rotation.x = -.5;
      g.add(l);
    }
    return g;
  };

  A.buildAntenna = function (h) {
    const g = new THREE.Group();
    const m = A.mat.darkMetal();
    g.add(cyl(.05, .12, h, m, 0, h / 2, 0));
    g.add(box(.8, .05, .05, m, 0, h * .75, 0));
    g.add(box(.5, .05, .05, m, 0, h * .9, 0));
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 8), A.mat.redLamp());
    beacon.position.y = h + .1;
    g.add(beacon);
    return g;
  };

  A.buildWreck = function () {
    const g = new THREE.Group();
    const rust = new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: .95, metalness: .3 });
    const body = box(2, .7, 4.4, rust, 0, .65, 0);
    const cab = box(1.8, .6, 1.6, rust, 0, 1.25, -.6);
    body.rotation.z = .06; cab.rotation.z = .06;
    g.add(body, cab);
    const wheelM = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .9 });
    for (const [x, z] of [[-.95, 1.5], [.95, 1.5], [-.95, -1.4], [.95, -1.4]]) {
      const w = cyl(.42, .42, .3, wheelM, x, .42, z, 12);
      w.rotation.z = Math.PI / 2;
      g.add(w);
    }
    return g;
  };

  A.buildHelicopter = function () {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: .5, metalness: .7 });
    const body = box(2.4, 1.8, 6.4, m, 0, 0, 0);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), m);
    nose.position.set(0, -.1, 3.1); nose.scale.set(1, .8, 1.2); nose.castShadow = true;
    const tail = box(.7, .7, 4.6, m, 0, .3, -5);
    const fin = box(.16, 1.6, .9, m, 0, 1.2, -7);
    const skids = new THREE.Group();
    for (const s of [-1, 1]) {
      const sk = box(.14, .14, 4.2, m, s * 1.05, -1.35, .4);
      skids.add(sk);
      skids.add(box(.1, .7, .1, m, s * 1.05, -1, 1.4));
      skids.add(box(.1, .7, .1, m, s * 1.05, -1, -.8));
    }
    const rotor = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const b = box(.32, .05, 7.6, A.mat.darkMetal(), 0, 0, 0);
      b.rotation.y = i * Math.PI / 2;
      rotor.add(b);
    }
    rotor.position.y = 1.15;
    const tailRotor = new THREE.Group();
    for (let i = 0; i < 2; i++) {
      const b = box(.12, 1.6, .06, A.mat.darkMetal(), 0, 0, 0);
      b.rotation.z = i * Math.PI / 2;
      tailRotor.add(b);
    }
    tailRotor.position.set(.42, .6, -7);
    tailRotor.rotation.y = Math.PI / 2;
    const glassM = new THREE.MeshStandardMaterial({ color: 0x0e1420, roughness: .1, metalness: .9 });
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.95, 12, 10), glassM);
    glass.position.set(0, .25, 2.9); glass.scale.set(.95, .7, 1);
    g.add(body, nose, tail, fin, skids, rotor, tailRotor, glass);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return { group: g, rotor, tailRotor };
  };

  A.buildPickup = function (kind) {
    const g = new THREE.Group();
    if (kind === 'hp') {
      const m = new THREE.MeshStandardMaterial({ color: 0xb8c4c9, roughness: .4, metalness: .3, emissive: 0x224411, emissiveIntensity: .35 });
      g.add(box(.5, .3, .5, m, 0, .35, 0));
      const c = new THREE.MeshStandardMaterial({ color: 0x33ff66, emissive: 0x22cc44, emissiveIntensity: 1.4 });
      g.add(box(.3, .08, .1, c, 0, .36, 0));
      g.add(box(.1, .08, .3, c, 0, .36, 0));
    } else {
      const m = new THREE.MeshStandardMaterial({ color: 0x36506b, roughness: .5, metalness: .6, emissive: 0x2244aa, emissiveIntensity: .4 });
      g.add(box(.44, .5, .18, m, 0, .42, 0));
    }
    return g;
  };

  return A;
})();
