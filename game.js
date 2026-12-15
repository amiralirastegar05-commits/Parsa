/* ============================================================
   BLACKSITE: ZERO — game.js
   Core engine: world, player controller, weapons, enemies,
   grenades, particles, weather, match flow, extraction.
   ============================================================ */
window.BZ = window.BZ || {};

BZ.game = (function () {
  const C = BZ.CONFIG;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let renderer, scene, camera, clock;
  let state = 'loading';
  let settingsReturn = 'menu';
  let currentMissionId = 1;

  /* world */
  const world = { colliders: [], enemySpawns: [], playerSpawns: [], fires: [], blinkers: [], size: C.WORLD.SIZE };
  let moonLight, hemiLight, ambLight;
  let heli = null, heliT = 0;
  let rainPts = null, rainVel = null, rainCount = 0;
  let lightningT = 6;
  let clouds = [];

  /* player */
  const player = {
    pos: new THREE.Vector3(0, 0, 95), vel: new THREE.Vector3(),
    yaw: 0, pitch: 0, yawTgt: 0, pitchTgt: 0, hp: C.PLAYER.MAX_HP, armor: C.PLAYER.BASE_ARMOR, maxArmor: 50,
    crouch: false, eyeH: C.PLAYER.EYE, onGround: true, bob: 0, speed2d: 0,
    recoil: 0, shake: 0, lastHurtT: 0, grenades: 3, alive: true, moving: false
  };

  /* weapons */
  let loadout = [];       // {def, skin, mag, reserve, model, muzzle}
  let curW = 0, switchT = 0;
  let reloading = 0, reloadTotal = 1;
  let lastShot = 0, triggerHeld = false;
  let ads = 0;            // 0..1
  let vmRoot, vmMuzzleFlash, muzzleLight;

  /* match */
  const match = {
    active: false, kills: 0, score: 0, shots: 0, hits: 0, headshots: 0, grenadeKills: 0,
    deaths: 0, time: 0, timeLeft: 0, wave: 0, enemiesTotal: 0, spawned: 0,
    mode: 'combat', // combat | extraction | done
    spawnQueue: 0, spawnT: 0, interactT: 0
  };

  let enemies = [];
  let pickups = [];
  let nades = [];
  const envRefs = { floods: [] }; // scene refs for the day/night system
  let extraction = null; // {pos, mesh, active}

  /* effects pools */
  let particles = null;
  const tracers = [];
  const MAX_TRACERS = 26;
  let flashes = [];

  const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
  const _v4 = new THREE.Vector3(), _v5 = new THREE.Vector3();
  const _ray = new THREE.Ray();

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    BZ.store.load();
    BZ.i18n.init();
    const loadFill = document.getElementById('load-fill');
    const loadText = document.getElementById('load-text');
    const steps = ['load.s1', 'load.s2', 'load.s3', 'load.s4', 'load.s5', 'load.s6'].map(k => BZ.i18n.t(k));
    let step = 0;
    const stepTimer = setInterval(() => {
      step++;
      loadFill.style.width = Math.min(100, step / (steps.length - 1) * 100) + '%';
      loadText.textContent = steps[Math.min(step, steps.length - 1)];
      if (step === 2) buildRenderer();
      if (step === 3) buildWorld();
      if (step === 4) { BZ.ui.init(); bindControls(); buildViewModel(); buildParticles(); buildTracers(); }
      if (step >= steps.length - 1) {
        clearInterval(stepTimer);
        applyQuality();
        clock = new THREE.Clock();
        renderer.setAnimationLoop(loop);
        navigate('menu');
      }
    }, 120);

    // audio unlock on first gesture
    const unlock = () => {
      BZ.audio.unlock();
      if (state === 'menu') BZ.audio.menuMusic(true);
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
    document.addEventListener('pointerdown', unlock);
    document.addEventListener('keydown', unlock);

    window.addEventListener('resize', onResize);
  }

  function buildRenderer() {
    const canvas = document.getElementById('gl');
    const q = C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: q.antialias, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // throttled in loop() — huge perf win
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setSize(innerWidth, innerHeight);
    scene = new THREE.Scene();
    scene.background = new THREE.Color(C.WORLD.NIGHT_SKY);
    scene.fog = new THREE.FogExp2(C.WORLD.FOG_COLOR, q.fogDensity);
    camera = new THREE.PerspectiveCamera(C.PLAYER.FOV, innerWidth / innerHeight, .08, 600);
  }

  function onResize() {
    if (!renderer) return;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    applyPixelRatio();
  }

  /* ============================================================
     WORLD BUILD
     ============================================================ */
  function addSolid(obj, opts) {
    opts = opts || {};
    scene.add(obj);
    if (opts.collide !== false) {
      const b = new THREE.Box3().setFromObject(obj);
      world.colliders.push(b);
    }
    return obj;
  }

  function buildWorld() {
    const A = BZ.assets;
    const S = world.size / 2;

    // ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(world.size + 80, world.size + 80),
      new THREE.MeshStandardMaterial({ map: A.groundWet(), bumpMap: A.groundWet(), bumpScale: .28, roughness: .38, metalness: .42, color: 0x8d939e })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // puddles (glossy discs)
    const pudM = new THREE.MeshStandardMaterial({ color: 0x0a0e16, roughness: .06, metalness: .95 });
    for (let i = 0; i < 26; i++) {
      const r = rand(1.2, 4.2);
      const p = new THREE.Mesh(new THREE.CircleGeometry(r, 18), pudM);
      p.rotation.x = -Math.PI / 2;
      p.position.set(rand(-S + 8, S - 8), .015, rand(-S + 8, S - 8));
      p.receiveShadow = true;
      scene.add(p);
    }

    // perimeter walls
    const wallM = A.mat.concrete();
    const mkWall = (w, h, d, x, z) => {
      const m = A.box(w, h, d, wallM, x, h / 2, z);
      addSolid(m);
      return m;
    };
    mkWall(world.size, 3.4, .8, 0, -S);
    mkWall(world.size, 3.4, .8, 0, S);
    mkWall(.8, 3.4, world.size, -S, 0);
    mkWall(.8, 3.4, world.size, S, 0);
    // wall hazard stripes top
    for (let i = 0; i < 4; i++) {
      const horiz = i < 2;
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(horiz ? world.size : .9, .5), A.mat.hazard());
      stripe.position.set(horiz ? 0 : (i === 2 ? -S + .41 : S - .41), 3.1, horiz ? (i === 0 ? -S + .41 : S - .41) : 0);
      if (!horiz) stripe.rotation.y = Math.PI / 2;
      if (i === 1) stripe.rotation.y = Math.PI;
      if (i === 2) stripe.rotation.y = -Math.PI / 2;
      scene.add(stripe);
    }

    // HQ with emblem + dish tower
    const hq = A.buildBuilding(30, 12, 14, { emblem: true });
    hq.position.set(0, 0, -58);
    addSolid(hq);
    const dish = A.buildDish();
    dish.position.set(14, 12, -58);
    dish.scale.setScalar(.8);
    scene.add(dish);

    // barracks
    const b1 = A.buildBuilding(16, 5.5, 9); b1.position.set(-38, 0, -18); addSolid(b1);
    const b2 = A.buildBuilding(16, 5.5, 9); b2.position.set(-40, 0, 2); b2.rotation.y = Math.PI / 2; addSolid(b2);
    const b3 = A.buildBuilding(12, 4.5, 8); b3.position.set(36, 0, -30); addSolid(b3);
    const b4 = A.buildBuilding(20, 7, 12, { winColor: 0x5a3b1e }); b4.position.set(42, 0, 28); b4.rotation.y = -Math.PI / 5; addSolid(b4);

    // watchtowers
    [[-52, -42], [52, -48], [-56, 42]].forEach(([x, z]) => {
      const t = A.buildWatchtower();
      t.position.set(x, 0, z);
      addSolid(t);
    });

    // big dish structure
    const d2 = A.buildDish();
    d2.position.set(-58, 0, -62);
    d2.scale.setScalar(1.4);
    addSolid(d2);

    // containers
    const contCols = [0x5a3b2e, 0x2e4a5a, 0x4a4a34, 0x5a2e2e];
    [[-14, -20, .3], [-8, -22, .1], [20, 8, 1.2], [24, 12, 1.3], [-22, 30, 2.2], [12, -38, .7], [-46, 26, 1.7], [30, 44, .4]]
      .forEach(([x, z, r], i) => {
        const c = A.buildContainer(contCols[i % contCols.length]);
        c.position.set(x, 0, z); c.rotation.y = r;
        addSolid(c);
      });

    // scatter helper: keep spawn points & extraction clear
    const clearZones = [new THREE.Vector3(0, 0, 95), new THREE.Vector3(-30, 0, 88), new THREE.Vector3(30, 0, 88), new THREE.Vector3(-60, 0, 70), new THREE.Vector3(58, 0, 72), new THREE.Vector3(0, 0, -88)];
    const scatterPos = () => {
      for (let t = 0; t < 12; t++) {
        const x = rand(-S + 12, S - 12), z = rand(-S + 12, S - 12);
        if (clearZones.every(cz => Math.hypot(cz.x - x, cz.z - z) > 7)) return { x, z };
      }
      return { x: rand(-S + 12, -S + 22), z: rand(-S + 12, -S + 22) };
    };

    // crates clusters
    for (let i = 0; i < 14; i++) {
      const c = A.buildCrate(rand(1, 1.8));
      const p = scatterPos();
      c.position.set(p.x, 0, p.z);
      c.rotation.y = rand(0, 3);
      addSolid(c);
    }

    // sandbag lines
    [[0, -14, 8, 0], [-16, 12, 6, .8], [18, 26, 7, 2.4], [-30, -34, 6, 1.4], [34, 2, 6, .2], [8, 52, 8, 1.1]].forEach(([x, z, w, r]) => {
      const sb = A.buildSandbags(w);
      sb.position.set(x, 0, z); sb.rotation.y = r;
      addSolid(sb);
    });

    // barriers
    for (let i = 0; i < 10; i++) {
      const b = A.buildBarrier();
      const p = scatterPos();
      b.position.set(p.x, 0, p.z);
      b.rotation.y = rand(0, 3);
      addSolid(b);
    }

    // floodlight towers (light sources)
    [[-24, -46], [28, -12], [-6, 34], [46, 52]].forEach(([x, z]) => {
      const t = A.buildFloodTower();
      t.position.set(x, 0, z);
      scene.add(t);
      const sp = new THREE.SpotLight(0xffeecf, 1.5, 46, .62, .45, 1.2);
      sp.position.set(x, 7.2, z);
      sp.target.position.set(x + rand(-6, 6), 0, z + rand(4, 8));
      scene.add(sp, sp.target);
      // volumetric light cone (visual)
      const fcone = new THREE.Mesh(
        new THREE.ConeGeometry(5.4, 7.2, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffeecf, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      fcone.position.set(x, 3.55, z);
      scene.add(fcone);
      envRefs.floods.push({ light: sp, cone: fcone });
      world.colliders.push(new THREE.Box3(new THREE.Vector3(x - .3, 0, z - .3), new THREE.Vector3(x + .3, 7.5, z + .3)));
    });

    // antennas with blinking beacons
    [[-64, -20, 14], [58, -64, 17], [8, -70, 12]].forEach(([x, z, h]) => {
      const a = A.buildAntenna(h);
      a.position.set(x, 0, z);
      scene.add(a);
      const beacon = a.children[a.children.length - 1];
      world.blinkers.push(beacon);
    });

    // wrecked burning truck
    const wreck = A.buildWreck();
    wreck.position.set(-18, 0, 62);
    wreck.rotation.y = .7;
    addSolid(wreck);
    const fireLight = new THREE.PointLight(0xff6a1a, 2.2, 22, 1.6);
    fireLight.position.set(-18, 2.2, 62);
    scene.add(fireLight);
    world.fires.push({ light: fireLight, pos: new THREE.Vector3(-18, 1.2, 62), base: 2.2 });

    // extraction helipad beacon (hidden until active)
    const exPad = new THREE.Mesh(new THREE.CircleGeometry(4.4, 28), new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: .5, metalness: .4 }));
    exPad.rotation.x = -Math.PI / 2;
    exPad.position.set(0, .02, -88);
    scene.add(exPad);
    const exBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.4, 60, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    exBeam.position.set(0, 30, -88);
    scene.add(exBeam);
    const exLight = new THREE.PointLight(0x4ade80, 0, 30);
    exLight.position.set(0, 4, -88);
    scene.add(exLight);
    extraction = { pos: new THREE.Vector3(0, 0, -88), beam: exBeam, light: exLight, active: false };

    // spawn points
    world.playerSpawns = [
      new THREE.Vector3(0, 0, 95), new THREE.Vector3(-30, 0, 88), new THREE.Vector3(30, 0, 88),
      new THREE.Vector3(-60, 0, 70), new THREE.Vector3(58, 0, 72)
    ];
    world.enemySpawns = [];
    const gridPts = [[-40, -30], [40, -20], [0, -40], [-20, 0], [24, 4], [-44, 30], [36, 34], [0, 30], [-10, -60], [30, -50], [52, 10], [-56, -6], [10, 68], [-34, 56], [48, 60], [-8, 20]];
    gridPts.forEach(([x, z]) => world.enemySpawns.push(new THREE.Vector3(x, 0, z)));

    /* ---------- sky ---------- */
    // gradient sky dome (horizon glow) — night and day variants
    const mkSkyTex = (stops) => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 256;
      const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 256);
      stops.forEach(([o, col]) => g.addColorStop(o, col));
      x.fillStyle = g; x.fillRect(0, 0, 16, 256);
      return new THREE.CanvasTexture(c);
    };
    const skyTex = mkSkyTex([[0, '#02030a'], [.42, '#070b16'], [.78, '#101a2e'], [.93, '#1d2b45'], [1, '#26354f']]);
    const skyTexDay = mkSkyTex([[0, '#2b62ab'], [.45, '#5b93d2'], [.8, '#9cc2e8'], [.93, '#cce2f3'], [1, '#e6f0f8']]);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(500, 24, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    skyDome.renderOrder = -10;
    scene.add(skyDome);
    envRefs.skyDome = skyDome;
    envRefs.skyTex = skyTex;
    envRefs.skyTexDay = skyTexDay;

    // distant skyline silhouettes
    const skyLineMat = new THREE.MeshBasicMaterial({ color: 0x0a1220, fog: false });
    envRefs.skyLineMat = skyLineMat;
    for (let i = 0; i < 42; i++) {
      const a = i / 42 * Math.PI * 2 + rand(-.06, .06);
      const r = rand(360, 460);
      const h = rand(18, 95), w = rand(22, 60), d = rand(18, 44);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), skyLineMat);
      bl.position.set(Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r);
      scene.add(bl);
    }

    // stars
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const a = rand(0, Math.PI * 2), e = rand(.08, 1.4), r = 480;
      starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      starPos[i * 3 + 1] = Math.sin(e) * r;
      starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xaebadd, size: 1.15, sizeAttenuation: false, fog: false }));
    scene.add(stars);
    envRefs.stars = stars;

    // moon
    const moonC = document.createElement('canvas'); moonC.width = moonC.height = 128;
    const mctx = moonC.getContext('2d');
    const grd = mctx.createRadialGradient(64, 64, 10, 64, 64, 64);
    grd.addColorStop(0, 'rgba(235,242,255,1)');
    grd.addColorStop(.45, 'rgba(210,224,250,.95)');
    grd.addColorStop(.6, 'rgba(160,180,220,.25)');
    grd.addColorStop(1, 'rgba(140,160,200,0)');
    mctx.fillStyle = grd; mctx.fillRect(0, 0, 128, 128);
    const moonTex = new THREE.CanvasTexture(moonC);
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false }));
    moon.scale.setScalar(90);
    moon.position.set(-160, 190, -300);
    scene.add(moon);
    // soft halo behind the moon
    const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false, transparent: true, opacity: .28, blending: THREE.AdditiveBlending }));
    moonHalo.scale.setScalar(340);
    moonHalo.position.copy(moon.position);
    scene.add(moonHalo);
    envRefs.moon = moon;
    envRefs.moonHalo = moonHalo;

    // sun (hidden until day mode)
    const sunC = document.createElement('canvas'); sunC.width = sunC.height = 128;
    const sctx = sunC.getContext('2d');
    const sgrd = sctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    sgrd.addColorStop(0, 'rgba(255,252,235,1)');
    sgrd.addColorStop(.32, 'rgba(255,238,185,.92)');
    sgrd.addColorStop(.62, 'rgba(255,218,150,.26)');
    sgrd.addColorStop(1, 'rgba(255,205,130,0)');
    sctx.fillStyle = sgrd; sctx.fillRect(0, 0, 128, 128);
    const sunTex = new THREE.CanvasTexture(sunC);
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false }));
    sun.scale.setScalar(110);
    sun.position.set(160, 300, -240);
    sun.visible = false;
    scene.add(sun);
    const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, fog: false, depthWrite: false, transparent: true, opacity: .3, blending: THREE.AdditiveBlending }));
    sunHalo.scale.setScalar(420);
    sunHalo.position.copy(sun.position);
    sunHalo.visible = false;
    scene.add(sunHalo);
    envRefs.sun = sun;
    envRefs.sunHalo = sunHalo;

    // clouds
    const cloudC = document.createElement('canvas'); cloudC.width = 256; cloudC.height = 128;
    const cctx = cloudC.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const g2 = cctx.createRadialGradient(rand(30, 226), rand(30, 98), 4, rand(30, 226), rand(30, 98), rand(20, 60));
      g2.addColorStop(0, 'rgba(16,20,30,.55)');
      g2.addColorStop(1, 'rgba(16,20,30,0)');
      cctx.fillStyle = g2; cctx.fillRect(0, 0, 256, 128);
    }
    const cloudTex = new THREE.CanvasTexture(cloudC);
    // lighter cloud texture for day mode
    const cloudC2 = document.createElement('canvas'); cloudC2.width = 256; cloudC2.height = 128;
    const cctx2 = cloudC2.getContext('2d');
    for (let i = 0; i < 26; i++) {
      const g3 = cctx2.createRadialGradient(rand(30, 226), rand(30, 98), 4, rand(30, 226), rand(30, 98), rand(20, 60));
      g3.addColorStop(0, 'rgba(238,244,252,.62)');
      g3.addColorStop(1, 'rgba(238,244,252,0)');
      cctx2.fillStyle = g3; cctx2.fillRect(0, 0, 256, 128);
    }
    const cloudTexDay = new THREE.CanvasTexture(cloudC2);
    envRefs.cloudTex = cloudTex;
    envRefs.cloudTexDay = cloudTexDay;
    for (let i = 0; i < 7; i++) {
      const cl = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: rand(.5, .85), depthWrite: false, fog: false }));
      cl.scale.set(rand(160, 320), rand(60, 120), 1);
      cl.position.set(rand(-400, 400), rand(120, 220), rand(-400, 400));
      scene.add(cl);
      clouds.push(cl);
    }

    /* ---------- lights ---------- */
    hemiLight = new THREE.HemisphereLight(0x25324a, 0x0a0c12, .62);
    scene.add(hemiLight);
    ambLight = new THREE.AmbientLight(0x1a2333, .55);
    scene.add(ambLight);
    moonLight = new THREE.DirectionalLight(0x9fb8e8, .98);
    moonLight.position.set(-90, 130, -160);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.left = -130; moonLight.shadow.camera.right = 130;
    moonLight.shadow.camera.top = 130; moonLight.shadow.camera.bottom = -130;
    moonLight.shadow.camera.far = 500;
    moonLight.shadow.bias = -0.0004;
    scene.add(moonLight);

    /* ---------- helicopter ---------- */
    const hb = A.buildHelicopter();
    heli = { g: hb.group, rotor: hb.rotor, tail: hb.tailRotor, light: null, tgt: new THREE.Object3D() };
    heli.g.scale.setScalar(1.15);
    scene.add(heli.g, heli.tgt);
    const sl = new THREE.SpotLight(0xcfe2ff, 2.6, 90, .3, .4, 1.1);
    sl.castShadow = false;
    heli.g.add(sl);
    sl.position.set(0, -1, 2);
    sl.target = heli.tgt;
    heli.light = sl;
    // searchlight cone visual
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(9, 34, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xbdd4ff, transparent: true, opacity: .06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    cone.position.set(0, -18, 2);
    heli.g.add(cone);
    envRefs.heliCone = cone;
  }

  /* ============================================================
     PARTICLES / TRACERS / FLASHES
     ============================================================ */
  const P_CAP = 1600;
  function buildParticles() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(P_CAP * 3);
    const col = new Float32Array(P_CAP * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    particles = {
      pts: new THREE.Points(geo, new THREE.PointsMaterial({ size: .16, vertexColors: true, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending })),
      vel: new Float32Array(P_CAP * 3),
      life: new Float32Array(P_CAP),
      maxLife: new Float32Array(P_CAP),
      grav: new Float32Array(P_CAP),
      head: 0
    };
    particles.pts.frustumCulled = false;
    scene.add(particles.pts);
    for (let i = 0; i < P_CAP; i++) particles.life[i] = -1;
  }

  function emit(pos, vel, spread, count, color, life, grav, up) {
    const q = (C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high).particles;
    count = Math.max(1, Math.round(count * q));
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = particles.head; particles.head = (particles.head + 1) % P_CAP;
      const p = particles.pts.geometry.attributes.position.array;
      const co = particles.pts.geometry.attributes.color.array;
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      particles.vel[i * 3] = vel.x + rand(-spread, spread);
      particles.vel[i * 3 + 1] = vel.y + rand(-spread, spread) + (up || 0);
      particles.vel[i * 3 + 2] = vel.z + rand(-spread, spread);
      particles.life[i] = particles.maxLife[i] = life * rand(.6, 1.3);
      particles.grav[i] = grav;
      const shade = rand(.7, 1.15);
      co[i * 3] = c.r * shade; co[i * 3 + 1] = c.g * shade; co[i * 3 + 2] = c.b * shade;
    }
  }

  function updateParticles(dt) {
    const p = particles.pts.geometry.attributes.position.array;
    for (let i = 0; i < P_CAP; i++) {
      if (particles.life[i] < 0) continue;
      particles.life[i] -= dt;
      if (particles.life[i] < 0) { p[i * 3 + 1] = -100; continue; }
      particles.vel[i * 3 + 1] -= particles.grav[i] * dt;
      p[i * 3] += particles.vel[i * 3] * dt;
      p[i * 3 + 1] += particles.vel[i * 3 + 1] * dt;
      p[i * 3 + 2] += particles.vel[i * 3 + 2] * dt;
      if (p[i * 3 + 1] < .02 && particles.grav[i] > 0) { p[i * 3 + 1] = .02; particles.vel[i * 3 + 1] *= -.3; particles.vel[i * 3] *= .7; particles.vel[i * 3 + 2] *= .7; }
    }
    particles.pts.geometry.attributes.position.needsUpdate = true;
    particles.pts.geometry.attributes.color.needsUpdate = true;
  }

  function buildTracers() {
    const m = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < MAX_TRACERS; i++) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const l = new THREE.Line(g, m.clone());
      l.visible = false; l.frustumCulled = false;
      scene.add(l);
      tracers.push({ line: l, life: -1 });
    }
  }

  function tracer(from, to, color) {
    let t = tracers.find(x => x.life < 0);
    if (!t) t = tracers[0];
    const pos = t.line.geometry.attributes.position.array;
    pos[0] = from.x; pos[1] = from.y; pos[2] = from.z;
    pos[3] = to.x; pos[4] = to.y; pos[5] = to.z;
    t.line.geometry.attributes.position.needsUpdate = true;
    t.line.material.color.set(color || 0xffd27a);
    t.line.material.opacity = .9;
    t.line.visible = true;
    t.life = .07 + Math.random() * .03;
  }

  function updateTracers(dt) {
    for (const t of tracers) {
      if (t.life < 0) continue;
      t.life -= dt;
      t.line.material.opacity = Math.max(0, t.life * 12);
      if (t.life <= 0) t.line.visible = false;
    }
  }

  function buildFlashes() {
    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xffc27a, 0, 9, 1.8);
      scene.add(l);
      flashes.push({ light: l, life: -1 });
    }
  }

  function flash(pos, color, intensity, dist) {
    let f = flashes.find(x => x.life < 0) || flashes[0];
    f.light.position.copy(pos);
    f.light.color.set(color || 0xffc27a);
    f.light.intensity = intensity || 2.4;
    f.light.distance = dist || 9;
    f.life = .06;
  }

  function updateFlashes(dt) {
    for (const f of flashes) {
      if (f.life < 0) continue;
      f.life -= dt;
      f.light.intensity *= .6;
      if (f.life <= 0) f.light.intensity = 0;
    }
  }

  /* expanding explosion shockwave rings */
  let shocks = [];
  function shockwave(pos) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(.6, 1, 36),
      new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.copy(pos).setY(.12);
    scene.add(m);
    shocks.push({ m, t: 0 });
  }

  function updateShocks(dt) {
    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i];
      s.t += dt * 2.4;
      s.m.scale.setScalar(1 + s.t * C.BALANCE.GRENADE_RADIUS * 1.5);
      s.m.material.opacity = Math.max(0, .85 * (1 - s.t));
      if (s.t >= 1) {
        scene.remove(s.m);
        s.m.geometry.dispose();
        s.m.material.dispose();
        shocks.splice(i, 1);
      }
    }
  }

  /* floating damage number at a world position */
  const _proj = new THREE.Vector3();
  function spawnDamageNum(worldPos, amount, kind) {
    if (!camera) return;
    _proj.copy(worldPos).project(camera);
    if (_proj.z > 1) return;
    BZ.ui.damageNum((_proj.x * .5 + .5) * innerWidth, (-_proj.y * .5 + .5) * innerHeight, amount, kind);
  }

  /* ============================================================
     VIEWMODEL
     ============================================================ */
  function buildViewModel() {
    buildFlashes();
    vmRoot = new THREE.Group();
    camera.add(vmRoot);
    scene.add(camera);
    vmRoot.position.set(.34, -.34, -.62);
    muzzleLight = new THREE.PointLight(0xffc27a, 0, 7, 1.8);
    camera.add(muzzleLight);
    muzzleLight.position.set(.34, -.2, -1.2);
    buildFlashlight();
  }

  /* ============================================================
     FLASHLIGHT — player-mounted tactical light for night maps.
     Toggle with F. Automatically off during day maps.
     ============================================================ */
  let flashLight = null, flashCone = null, flashOn = true;

  function buildFlashlight() {
    flashLight = new THREE.SpotLight(0xfff1d6, 2.6, 62, .58, .5, 1.1);
    flashLight.position.set(.25, -.16, .1);
    camera.add(flashLight);
    flashLight.target.position.set(.12, -.38, -8);
    camera.add(flashLight.target);
    // subtle visible beam
    flashCone = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 15, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe9c0, transparent: true, opacity: .032, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    flashCone.rotation.x = Math.PI / 2;
    flashCone.position.set(.15, -.32, -8);
    camera.add(flashCone);
  }

  function toggleFlash() {
    if (state !== 'playing') return;
    flashOn = !flashOn;
    applyFlash();
    BZ.audio.ui();
    BZ.ui.toast(BZ.i18n.t(flashOn ? 'toast.flashOn' : 'toast.flashOff'), 'ok');
  }

  function applyFlash() {
    if (!flashLight) return;
    const on = flashOn && !isDay();
    flashLight.visible = on;
    if (flashCone) flashCone.visible = on;
  }

  /* ============================================================
     TIME OF DAY — night / day theater variants
     ============================================================ */
  function isDay() {
    return BZ.store.data && BZ.store.data.settings.time === 'day';
  }

  function applyTimeOfDay() {
    if (!scene || !hemiLight) return;
    const day = isDay();
    const q = C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high;
    if (day) {
      scene.background.set(0x8fb4dc);
      scene.fog.color.set(0x9db9d6);
      scene.fog.density = q.fogDensity * .75;
      hemiLight.color.set(0x9cc0ec); hemiLight.groundColor.set(0x59503c); hemiLight.intensity = 1.05;
      ambLight.color.set(0x92a8c4); ambLight.intensity = .55;
      moonLight.color.set(0xfff0d2); moonLight.intensity = 2.35;
      moonLight.position.set(70, 150, -110);
      if (envRefs.skyDome) { envRefs.skyDome.material.map = envRefs.skyTexDay; envRefs.skyDome.material.needsUpdate = true; }
      if (envRefs.skyLineMat) envRefs.skyLineMat.color.set(0x7792b2);
      if (envRefs.stars) envRefs.stars.visible = false;
      if (envRefs.moon) envRefs.moon.visible = false;
      if (envRefs.moonHalo) envRefs.moonHalo.visible = false;
      if (envRefs.sun) envRefs.sun.visible = true;
      if (envRefs.sunHalo) envRefs.sunHalo.visible = true;
      clouds.forEach(c => { c.material.map = envRefs.cloudTexDay; c.material.needsUpdate = true; });
      envRefs.floods.forEach(f => { f.light.intensity = 0; f.cone.visible = false; });
      if (envRefs.heliCone) envRefs.heliCone.visible = false;
      if (heli && heli.light) heli.light.visible = false;
    } else {
      scene.background.set(C.WORLD.NIGHT_SKY);
      scene.fog.color.set(C.WORLD.FOG_COLOR);
      scene.fog.density = q.fogDensity;
      hemiLight.color.set(0x25324a); hemiLight.groundColor.set(0x0a0c12); hemiLight.intensity = .62;
      ambLight.color.set(0x1a2333); ambLight.intensity = .6;
      moonLight.color.set(0x9fb8e8); moonLight.intensity = .98;
      moonLight.position.set(-90, 130, -160);
      if (envRefs.skyDome) { envRefs.skyDome.material.map = envRefs.skyTex; envRefs.skyDome.material.needsUpdate = true; }
      if (envRefs.skyLineMat) envRefs.skyLineMat.color.set(0x0a1220);
      if (envRefs.stars) envRefs.stars.visible = true;
      if (envRefs.moon) envRefs.moon.visible = true;
      if (envRefs.moonHalo) envRefs.moonHalo.visible = true;
      if (envRefs.sun) envRefs.sun.visible = false;
      if (envRefs.sunHalo) envRefs.sunHalo.visible = false;
      clouds.forEach(c => { c.material.map = envRefs.cloudTex; c.material.needsUpdate = true; });
      envRefs.floods.forEach(f => { f.light.intensity = 1.5; f.cone.visible = true; });
      if (envRefs.heliCone) envRefs.heliCone.visible = true;
      if (heli && heli.light) heli.light.visible = q.heliLight;
    }
    applyFlash();
    if (renderer) renderer.shadowMap.needsUpdate = true;
  }

  function setWeaponModel(i) {
    // clear old
    while (vmRoot.children.length) vmRoot.remove(vmRoot.children[0]);
    const w = loadout[i];
    if (!w) return;
    w.model = BZ.assets.buildWeapon(w.def.id, w.skin.cols);
    w.model.rotation.y = Math.PI; // muzzle forward (-z)
    vmRoot.add(w.model);
    w.muzzle = new THREE.Object3D();
    const mzLen = { p9: .3, mp5: .62, m870: .78, ak47: .8, lr50: 1.0, m249: .85, m4: .72 }[w.def.id] || .7;
    w.muzzle.position.set(0, .06, mzLen);
    w.model.add(w.muzzle);
    // muzzle flash sprite
    if (!vmMuzzleFlash) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.4, 'rgba(255,180,80,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      vmMuzzleFlash = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      vmMuzzleFlash.scale.setScalar(.3);
    }
    w.muzzle.add(vmMuzzleFlash);
    vmMuzzleFlash.visible = false;
    BZ.ui.setWeapon(w.def, w.skin, i, loadout.length, loadout.map(x => x.def.name.split(' ')[0]));
    BZ.ui.setAmmo(w.mag, w.reserve);
  }

  /* ============================================================
     CONTROLS BINDING
     ============================================================ */
  function bindControls() {
    BZ.controls.init(document.getElementById('gl'), {
      onJump: () => { if (state === 'playing' && player.onGround && player.alive) { player.vel.y = C.PLAYER.JUMP_VEL; player.onGround = false; BZ.audio.jump(); } },
      onReload: () => startReload(),
      onFlash: () => toggleFlash(),
      onNadeDown: () => startNadeAim(),
      onNadeUp: () => releaseNade(),
      onNadeCancel: () => cancelNadeAim(),
      onInteract: () => { match.interactHeld = true; },
      onWeapon: (i) => { if (i < loadout.length) switchWeapon(i); },
      onCycle: (dir) => { if (loadout.length > 1 && state === 'playing') switchWeapon((curW + dir + loadout.length) % loadout.length); },
      onPause: () => pauseGame(),
      onScore: (on) => BZ.ui.showBoard(on && state === 'playing'),
      onLockLost: () => { if (state === 'playing' && !BZ.controls.isTouch) pauseGame(); }
    });
  }

  /* ============================================================
     NAVIGATION / STATE
     ============================================================ */
  function navigate(target) {
    if (target === 'settings') {
      settingsReturn = BZ.ui.settingsFrom || 'menu';
      BZ.ui.settingsFrom = null;
      if (settingsReturn === 'pause') { // keep the live match untouched
        state = 'settings';
        BZ.ui.syncSettings();
        BZ.ui.show('settings');
        return;
      }
    }
    if (target === 'menu' && settingsReturn === 'pause' && state === 'settings') {
      settingsReturn = 'menu';
      showPause();
      return;
    }
    cleanupMatch();
    state = target;
    BZ.controls.enabled = false;
    BZ.controls.reset();
    BZ.audio.stopLoop('tension');
    switch (target) {
      case 'menu':
        BZ.ui.updateMenu(); BZ.ui.show('menu'); BZ.audio.menuMusic(true); break;
      case 'missions':
        BZ.ui.renderMissions(); BZ.ui.show('missions'); break;
      case 'armory':
        BZ.ui.renderArmory(); BZ.ui.show('armory'); break;
      case 'leaderboard':
        BZ.ui.renderLeaderboard(); BZ.ui.show('leaderboard'); break;
      case 'settings':
        BZ.ui.syncSettings(); BZ.ui.show('settings'); break;
      default:
        BZ.ui.show('menu'); BZ.ui.updateMenu();
    }
  }

  function pauseGame() {
    if (state !== 'playing' || !player.alive) return;
    cancelNadeAim();
    state = 'paused';
    BZ.controls.enabled = false;
    BZ.controls.unlock();
    showPause();
    BZ.audio.ui();
  }

  function showPause() {
    state = 'paused';
    BZ.ui.renderPause({ kills: match.kills, score: match.score, time: match.time });
    BZ.ui.show('pause');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    BZ.ui.show('hud');
    BZ.controls.enabled = true;
    BZ.controls.lock();
    BZ.audio.ui();
  }

  /* ============================================================
     MISSION FLOW
     ============================================================ */
  function startMission(id) {
    currentMissionId = id;
    const m = BZ.missions.get(id);
    cleanupMatch();

    // reset match state
    Object.assign(match, {
      active: true, kills: 0, score: 0, shots: 0, hits: 0, headshots: 0, grenadeKills: 0,
      deaths: 0, time: 0, timeLeft: m.timeLimit, wave: 0, mode: 'combat',
      enemiesTotal: m.endless ? 0 : m.waves.reduce((a, b) => a + b, 0), spawned: 0,
      spawnQueue: 0, spawnT: 1.2, interactT: 0, interactHeld: false
    });

    // player reset
    const mods = BZ.weapons.modifiers();
    player.maxArmor = BZ.inventory.armorTier().armor + mods.bonusArmor;
    player.hp = C.PLAYER.MAX_HP;
    player.armor = player.maxArmor;
    player.alive = true;
    player.grenades = mods.grenadeCap;
    player.vel.set(0, 0, 0);
    player.yaw = 0; player.pitch = 0; player.yawTgt = 0; player.pitchTgt = 0; player.recoil = 0;
    player.pos.copy(world.playerSpawns[0]);
    player.crouch = false;

    // loadout
    loadout = BZ.inventory.equippedWeapons();
    curW = 0; reloading = 0; ads = 0;
    setWeaponModel(0);

    // weather
    setRain(m.rain);
    flashOn = true;
    applyFlash();

    // leaderboard
    BZ.leaderboard.startMatch(id);

    // extraction reset
    extraction.active = false;
    extraction.beam.material.opacity = 0;
    extraction.light.intensity = 0;

    // mission pickups
    for (let i = 0; i < m.pickups; i++) {
      const kind = i % 2 === 0 ? 'hp' : 'armor';
      spawnPickup(kind, new THREE.Vector3(rand(-40, 40), 0, rand(30, 80)));
    }

    // first wave
    nextWave();

    state = 'playing';
    BZ.ui.show('hud');
    BZ.ui.setObjective(BZ.i18n.mf(m, 'objective'));
    BZ.ui.setScore(0);
    BZ.ui.setGrenades(player.grenades);
    BZ.ui.setVitals(player.hp, C.PLAYER.MAX_HP, player.armor, player.maxArmor);
    BZ.ui.hint(BZ.store.data.settings.showHints ? BZ.i18n.t(BZ.controls.isTouch ? 'hint.touch' : 'hint.kb') : '');
    BZ.ui.waveBanner(m.endless ? BZ.i18n.t('wave') + ' 1' : BZ.i18n.t('waveBanner', { a: 1, b: m.waves.length }));
    BZ.controls.enabled = true;
    BZ.controls.reset();
    BZ.controls.lock();
    BZ.audio.menuMusic(false);
    BZ.audio.tension(true);
    BZ.audio.wind(true);
    BZ.audio.heli(true);
    if (m.rain > .3) BZ.audio.rain(true); else BZ.audio.rain(false);
    BZ.audio.objective();
  }

  function cleanupMatch() {
    cancelNadeAim();
    match.active = false;
    enemies.forEach(e => scene.remove(e.group));
    enemies = [];
    pickups.forEach(p => scene.remove(p.mesh));
    pickups = [];
    nades.forEach(n => scene.remove(n.mesh));
    nades = [];
    if (extraction) { extraction.active = false; extraction.beam.material.opacity = 0; extraction.light.intensity = 0; }
    BZ.ui.showBoard(false);
  }

  function nextWave() {
    const m = BZ.missions.get(currentMissionId);
    match.wave++;
    if (m.endless) {
      match.spawnQueue = 3 + Math.round(match.wave * 1.35);
      match.enemiesTotal += match.spawnQueue;
      match.spawnT = 1.1;
      if (match.wave > 1) BZ.ui.waveBanner(BZ.i18n.t('wave') + ' ' + match.wave);
      if (match.wave >= 10) BZ.ach.unlock('survivor');
      if (match.wave > (BZ.store.data.stats.bestWave || 0)) {
        BZ.store.data.stats.bestWave = match.wave;
        BZ.store.save();
      }
      return;
    }
    if (match.wave > m.waves.length) return;
    match.spawnQueue = m.waves[match.wave - 1];
    match.spawnT = .8;
    if (match.wave > 1) BZ.ui.waveBanner(BZ.i18n.t('waveBanner', { a: match.wave, b: m.waves.length }));
  }

  function spawnEnemy() {
    const m = BZ.missions.get(currentMissionId);
    // choose spawn away from player
    const opts = world.enemySpawns.filter(p => p.distanceTo(player.pos) > 24);
    const sp = (opts.length ? opts : world.enemySpawns)[Math.floor(Math.random() * (opts.length || 1))];
    const wv = m.endless ? match.wave : 1;
    const hpS = m.enemyHP * (m.endless ? 1 + .15 * (wv - 1) : 1);
    const dmgS = m.enemyDmg * (m.endless ? 1 + .09 * (wv - 1) : 1);
    const accS = m.endless ? Math.min(.75, m.enemyAcc + .02 * (wv - 1)) : m.enemyAcc;
    const spdS = m.endless ? Math.min(5.2, m.enemySpeed + .07 * (wv - 1)) : m.enemySpeed;
    const e = new BZ.Enemy({
      pos: sp.clone().add(new THREE.Vector3(rand(-2, 2), 0, rand(-2, 2))),
      hp: hpS, dmg: dmgS, acc: accS, speed: spdS * rand(.9, 1.1)
    });
    e.ping = 0;
    scene.add(e.group);
    enemies.push(e);
    match.spawned++;
  }

  function spawnPickup(kind, pos) {
    const mesh = BZ.assets.buildPickup(kind);
    mesh.position.copy(pos).setY(.1);
    scene.add(mesh);
    pickups.push({ kind, mesh, t: rand(0, 6) });
  }

  function completeMission() {
    if (match.mode === 'done') return;
    match.mode = 'done';
    state = 'results';
    BZ.controls.enabled = false;
    BZ.controls.unlock();

    const m = BZ.missions.get(currentMissionId);
    const acc = match.shots ? Math.round(match.hits / match.shots * 100) : 0;
    const final = BZ.leaderboard.finish();
    const rank = final.rank;
    const rankBonus = C.BALANCE.RANK_BONUS[Math.min(rank - 1, 4)];
    const rewards = {
      mission: m.reward,
      kills: match.kills * C.BALANCE.COIN_PER_KILL,
      acc: Math.round(acc / 100 * C.BALANCE.ACCURACY_BONUS_MAX),
      rankBonus: rankBonus
    };
    rewards.total = rewards.mission + rewards.kills + rewards.acc + rewards.rankBonus;
    BZ.inventory.addCoins(rewards.total);
    const unlockedNew = BZ.missions.complete(currentMissionId);
    const next = BZ.missions.get(Math.min(currentMissionId + 1, 6));
    BZ.inventory.recordMatch({
      kills: match.kills, deaths: match.deaths, shots: match.shots, hits: match.hits,
      headshots: match.headshots, grenadeKills: match.grenadeKills || 0,
      time: Math.round(match.time), score: match.score, rank
    });
    if (match.deaths === 0) BZ.ach.unlock('ghost');
    if (currentMissionId === 6) BZ.ach.unlock('legend');

    BZ.ui.renderResults({
      rank, board: final.board, kills: match.kills, headshots: match.headshots,
      acc, time: match.time, deaths: match.deaths, score: match.score,
      rewards, unlockedNew: unlockedNew, unlockedName: BZ.i18n.mf(next, 'code'), completedAll: currentMissionId === 6
    });
    BZ.ui.show('results');
    BZ.audio.tension(false);
    BZ.audio.unlockSfx();
  }

  function failMission(reason) {
    if (match.mode === 'done') return;
    match.mode = 'done';
    state = 'fail';
    BZ.controls.enabled = false;
    BZ.controls.unlock();
    BZ.ui.renderFail(reason);
    BZ.ui.show('fail');
    BZ.audio.tension(false);
    BZ.audio.denied();
  }

  function playerDied() {
    player.alive = false;
    match.deaths++;
    if (BZ.missions.get(currentMissionId).endless) {
      const s = BZ.store.data.stats;
      if (match.wave > (s.bestWave || 0)) { s.bestWave = match.wave; BZ.store.save(); }
    }
    state = 'dead';
    BZ.controls.enabled = false;
    BZ.controls.unlock();
    const acc = match.shots ? Math.round(match.hits / match.shots * 100) : 0;
    BZ.ui.renderDeath({ kills: match.kills, score: match.score, time: match.time, acc, headshots: match.headshots, wave: match.wave });
    BZ.ui.show('death');
    BZ.audio.tension(false);
    BZ.audio.hurt();
  }

  function respawn() {
    // valid spawn: clear of obstacles, far from enemies
    let best = null, bestDist = -1;
    for (const sp of world.playerSpawns) {
      if (!isSpawnValid(sp)) continue;
      let minD = Infinity;
      enemies.forEach(e => { if (e.alive) minD = Math.min(minD, e.pos.distanceTo(sp)); });
      if (minD > bestDist) { bestDist = minD; best = sp; }
    }
    if (!best) best = world.playerSpawns[0];
    player.pos.copy(best);
    player.vel.set(0, 0, 0);
    player.hp = C.PLAYER.MAX_HP;
    player.armor = player.maxArmor;
    player.alive = true;
    match.score = Math.max(0, match.score - C.PLAYER.RESPAWN_PENALTY);
    // reload all weapons on respawn
    loadout.forEach(w => { w.mag = w.def.mag; w.reserve = Math.round(w.def.reserve * BZ.weapons.modifiers().reserveMult); });
    BZ.ui.setAmmo(loadout[curW].mag, loadout[curW].reserve);
    BZ.ui.setScore(match.score);
    BZ.ui.setVitals(player.hp, C.PLAYER.MAX_HP, player.armor, player.maxArmor);
    BZ.ui.setGrenades(player.grenades);
    state = 'playing';
    BZ.ui.show('hud');
    BZ.controls.enabled = true;
    BZ.controls.reset();
    BZ.controls.lock();
    BZ.audio.tension(true);
    BZ.audio.ui();
    BZ.ui.toast(BZ.i18n.t('toast.redeploy'), 'err');
  }

  function isSpawnValid(p) {
    const r = C.PLAYER.RADIUS + .1, h = C.PLAYER.HEIGHT;
    for (const b of world.colliders) {
      if (p.x + r > b.min.x && p.x - r < b.max.x &&
          p.z + r > b.min.z && p.z - r < b.max.z &&
          p.y < b.max.y && p.y + h > b.min.y) return false;
    }
    return true;
  }

  /* ============================================================
     COMBAT
     ============================================================ */
  function switchWeapon(i) {
    if (i === curW || state !== 'playing') return;
    curW = i;
    reloading = 0;
    BZ.ui.showReload(false);
    switchT = .32;
    setWeaponModel(i);
    BZ.audio.reload(1);
  }

  function startReload() {
    if (state !== 'playing' || !player.alive) return;
    const w = loadout[curW];
    if (!w || reloading > 0 || w.mag >= w.def.mag || w.reserve <= 0) return;
    reloading = w.def.reloadT * BZ.weapons.modifiers().reloadMult;
    reloadTotal = reloading;
    BZ.ui.showReload(true);
    BZ.audio.reload(0);
    setTimeout(() => BZ.audio.reload(2), reloading * 500);
  }

  function finishReload() {
    const w = loadout[curW];
    const need = w.def.mag - w.mag;
    const take = Math.min(need, w.reserve);
    w.mag += take; w.reserve -= take;
    BZ.ui.setAmmo(w.mag, w.reserve);
    BZ.ui.showReload(false);
    BZ.audio.reload(2);
  }

  function tryFire(now) {
    const w = loadout[curW];
    if (!w || reloading > 0 || switchT > 0 || !player.alive) return;
    const interval = 60 / w.def.rpm;
    if (now - lastShot < interval) return;
    if (!w.def.auto && triggerHeld) return; // semi: need fresh press
    lastShot = now;
    if (w.mag <= 0) { BZ.audio.dry(); triggerHeld = true; return; }
    triggerHeld = true;
    w.mag--;
    match.shots += w.def.pellets;

    // spread
    const moving = player.speed2d > .5;
    let spread = (ads > .5 ? w.def.adsSpread : w.def.spread);
    if (moving) spread *= 1.5;
    if (player.crouch) spread *= .75;
    if (!player.onGround) spread *= 1.8;
    const spreadRad = spread * Math.PI / 180;

    // direction base
    camera.getWorldDirection(_v1);
    const origin = camera.getWorldPosition(_v2.clone());

    let anyHit = false, anyKill = false, anyHead = false;

    for (let p = 0; p < w.def.pellets; p++) {
      const dir = _v1.clone();
      dir.x += rand(-spreadRad, spreadRad);
      dir.y += rand(-spreadRad, spreadRad);
      dir.z += rand(-spreadRad, spreadRad);
      dir.normalize();

      // wall distance
      _ray.origin.copy(origin); _ray.direction.copy(dir);
      let wallDist = w.def.range * 2;
      for (const b of world.colliders) {
        const hit = _ray.intersectBox(b, _v3);
        if (hit) { const d = hit.distanceTo(origin); if (d < wallDist) wallDist = d; }
      }

      // enemy test
      let bestT = Infinity, bestE = null, bestHead = false;
      for (const e of enemies) {
        if (!e.alive) continue;
        // head sphere
        const headP = e.headPos(_v4);
        const tH = raySphere(origin, dir, headP, .3);
        const chest = _v5.set(e.pos.x, e.pos.y + 1.05, e.pos.z);
        const tB = raySphere(origin, dir, chest, .62);
        let t = Infinity, isHead = false;
        if (tH > 0 && tH < tB) { t = tH; isHead = true; } else if (tB > 0) t = tB;
        if (t > 0 && t < bestT && t < wallDist && t < w.def.range) { bestT = t; bestE = e; bestHead = isHead; }
      }

      if (typeof window !== 'undefined' && window.__BZ_SHOTLOG) {
        window.__BZ_SHOTLOG.push({ o: origin.toArray().map(v => +v.toFixed(3)), d: dir.toArray().map(v => +v.toFixed(3)), bestT: bestT === Infinity ? null : +bestT.toFixed(2), wallDist: +wallDist.toFixed(2), hit: !!bestE, nEnemies: enemies.filter(e => e.alive).length });
      }
      const hitPoint = origin.clone().addScaledVector(dir, bestE ? bestT : Math.min(wallDist, w.def.range));
      // tracer from muzzle
      const mw = getMuzzleWorld();
      tracer(mw, hitPoint, 0xffd27a);

      if (bestE) {
        anyHit = true;
        match.hits++;
        const dmg = w.def.dmg * (bestHead ? w.def.headMult : 1) * (w.def.pellets > 1 ? 1 : 1);
        const res = bestE.takeDamage(dmg, bestHead);
        spawnDamageNum(hitPoint.clone().add(_v4.set(rand(-.25, .25), rand(-.1, .35), rand(-.25, .25))), Math.round(dmg), bestHead ? 'head' : (res === 'dead' ? 'kill' : ''));
        bestE.ping = 4;
        alertNearby(bestE.pos, 18);
        emit(hitPoint, new THREE.Vector3(0, .8, 0), 1.2, 6, 0x8a1a1a, .5, 4, 0);
        if (bestHead) { anyHead = true; match.headshots++; }
        if (res === 'dead') {
          anyKill = true;
          onEnemyKilled(bestE, bestHead);
        }
      } else if (wallDist < w.def.range * 2) {
        emit(hitPoint, new THREE.Vector3(0, .6, 0), 1, 4, 0xffcf8a, .3, 3, 0);
      }
    }

    // feedback
    BZ.audio.shot(w.def.snd);
    flash(getMuzzleWorld(), 0xffc27a, 2, 6);
    muzzleLight.intensity = 2.2;
    if (vmMuzzleFlash) { vmMuzzleFlash.visible = true; vmMuzzleFlash.material.opacity = .95; vmMuzzleFlash.material.rotation = rand(0, 6); }
    player.recoil += w.def.recoil * (ads > .5 ? .55 : 1) * .02;
    vmRoot.position.z += .05;
    BZ.ui.setAmmo(w.mag, w.reserve);
    if (anyHit) BZ.ui.hitmarker(anyKill);
    if (anyHit) BZ.audio.hitmarker(anyKill);
    if (w.mag === 0 && w.reserve > 0) startReload(); // auto-reload on empty
    alertNearby(player.pos, 40); // gunfire draws attention
  }

  function raySphere(o, d, c, r) {
    const ox = c.x - o.x, oy = c.y - o.y, oz = c.z - o.z;
    const tca = ox * d.x + oy * d.y + oz * d.z;
    if (tca < 0) return -1;
    const d2 = ox * ox + oy * oy + oz * oz - tca * tca;
    if (d2 > r * r) return -1;
    return tca - Math.sqrt(Math.max(0, r * r - d2));
  }

  function getMuzzleWorld() {
    const w = loadout[curW];
    if (w && w.muzzle) return w.muzzle.getWorldPosition(new THREE.Vector3());
    return camera.getWorldPosition(new THREE.Vector3());
  }

  function alertNearby(pos, radius) {
    for (const e of enemies) {
      if (e.alive && e.pos.distanceTo(pos) < radius) { e.alert(player.pos); e.ping = 4; }
    }
  }

  function onEnemyKilled(e, headshot, source) {
    match.kills++;
    if (source === 'grenade') match.grenadeKills = (match.grenadeKills || 0) + 1;
    let gain = C.BALANCE.KILL_SCORE + (headshot ? C.BALANCE.HEADSHOT_BONUS : 0);
    match.score += gain;
    BZ.ui.setScore(match.score);
    BZ.leaderboard.setPlayer(match.kills, match.score);
    BZ.ui.killfeed((headshot ? BZ.i18n.t('feed.headshot') : BZ.i18n.t('feed.kill')) + BZ.i18n.t('feed.hostile') + '  +' + gain, headshot);
    // brief slow-motion on every elimination (extra feature)
    slowmoT = headshot ? .3 : .16;
    timeScale = headshot ? .55 : .72;
    // achievements
    BZ.ach.unlock('first_blood');
    if (match.kills >= 25) BZ.ach.unlock('rampage');
    if ((BZ.store.data.stats.headshots + match.headshots) >= 10) BZ.ach.unlock('deadeye');
    if (((BZ.store.data.stats.grenadeKills || 0) + (match.grenadeKills || 0)) >= 5) BZ.ach.unlock('grenadier');
    // drops
    const roll = Math.random();
    if (roll < .16) spawnPickup('hp', e.pos.clone());
    else if (roll < .3) spawnPickup('armor', e.pos.clone());
  }

  function damagePlayer(dmg) {
    if (!player.alive || state !== 'playing') return;
    // armor absorbs portion
    if (player.armor > 0) {
      const absorbed = Math.min(player.armor, dmg * C.BALANCE.ARMOR_ABSORB);
      player.armor -= absorbed;
      dmg -= absorbed;
    }
    player.hp -= dmg;
    player.lastHurtT = match.time;
    BZ.ui.damageFlash(.7);
    BZ.ui.setVitals(player.hp, C.PLAYER.MAX_HP, player.armor, player.maxArmor);
    BZ.audio.hurt();
    player.shake = Math.min(.5, player.shake + .18);
    if (player.hp <= 0) playerDied();
  }

  /* ============================================================
     GRENADES — ballistics aim exactly at the crosshair point.
     Hold G (or the touch button) to preview the trajectory arc,
     release to throw.
     ============================================================ */
  function computeNadeThrow() {
    // apply look input that arrived since the last rendered frame so
    // the grenade goes exactly where the crosshair is right now
    const look = BZ.controls.consumeLook();
    player.yawTgt -= look.dx;
    player.pitchTgt = clamp(player.pitchTgt - look.dy, -1.45, 1.45);
    camera.rotation.set(0, 0, 0);
    camera.rotateY(player.yaw);
    camera.rotateX(player.pitch + player.recoil * .8);
    camera.updateMatrixWorld(true);

    const dir = camera.getWorldDirection(new THREE.Vector3());
    const camPos = camera.getWorldPosition(new THREE.Vector3());
    const start = camPos.clone().addScaledVector(dir, .55);
    start.y = Math.max(.25, start.y - .05);

    // find where the crosshair points (walls + ground plane)
    _ray.origin.copy(camPos); _ray.direction.copy(dir);
    let hitDist = Infinity, hit = null;
    for (const b of world.colliders) {
      const h = _ray.intersectBox(b, _v3);
      if (h) { const d = h.distanceTo(camPos); if (d < hitDist) { hitDist = d; hit = h.clone(); } }
    }
    if (dir.y < -.02) {
      const tg = -camPos.y / dir.y;
      if (tg > 0 && tg < hitDist) { hitDist = tg; hit = camPos.clone().addScaledVector(dir, tg); }
    }

    const MAX_THROW = 34;
    const target = (hit && hitDist <= MAX_THROW) ? hit : camPos.clone().addScaledVector(dir, MAX_THROW);

    // solve a toss that arcs onto the target point
    const g = C.PLAYER.GRAVITY * .8;
    const delta = target.clone().sub(start);
    const dist = Math.hypot(delta.x, delta.z);
    const flight = clamp(.5 + dist * .05, .55, 1.7);
    const vel = new THREE.Vector3(
      delta.x / flight,
      (delta.y + .5 * g * flight * flight) / flight,
      delta.z / flight
    );
    const sp = vel.length();
    if (sp > 24) vel.multiplyScalar(24 / sp);
    vel.add(player.vel.clone().multiplyScalar(.25));
    return { start, vel, target };
  }

  let nadeAiming = false;
  let nadePreview = null; // { dots: [], ring }

  function buildNadePreview() {
    const dots = [];
    const geo = new THREE.SphereGeometry(.075, 6, 5);
    const mat = new THREE.MeshBasicMaterial({ color: 0xe8c65c, transparent: true, opacity: .9, depthWrite: false, fog: false });
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      dots.push(m);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(.55, .72, 26),
      new THREE.MeshBasicMaterial({ color: 0xe8c65c, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false, fog: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
    nadePreview = { dots, ring };
  }

  function startNadeAim() {
    if (state !== 'playing' || !player.alive || player.grenades <= 0) return;
    if (!nadePreview) buildNadePreview();
    nadeAiming = true;
    updateNadePreview();
  }

  function cancelNadeAim() {
    nadeAiming = false;
    if (!nadePreview) return;
    nadePreview.dots.forEach(d => d.visible = false);
    nadePreview.ring.visible = false;
  }

  function releaseNade() {
    if (!nadeAiming) return;
    cancelNadeAim();
    throwGrenade();
  }

  function updateNadePreview() {
    if (!nadeAiming || !nadePreview) return;
    const { start, vel } = computeNadeThrow();
    const g = C.PLAYER.GRAVITY * .8;
    const step = .075;
    let p = start.clone(), v = vel.clone();
    const pts = [p.clone()];
    for (let i = 0; i < nadePreview.dots.length - 1; i++) {
      v.y -= g * step;
      const next = p.clone().addScaledVector(v, step);
      let stop = next.y <= .08;
      if (!stop) {
        for (const b of world.colliders) {
          if (next.x > b.min.x && next.x < b.max.x && next.y > b.min.y && next.y < b.max.y && next.z > b.min.z && next.z < b.max.z) { stop = true; break; }
        }
      }
      if (stop) { next.y = Math.max(.08, next.y); pts.push(next.clone()); break; }
      pts.push(next.clone());
      p = next;
    }
    for (let i = 0; i < nadePreview.dots.length; i++) {
      const d = nadePreview.dots[i];
      const pt = pts[Math.min(i, pts.length - 1)];
      d.position.copy(pt);
      d.visible = i < pts.length;
    }
    const last = pts[pts.length - 1];
    nadePreview.ring.position.copy(last).setY(Math.max(.09, last.y));
    nadePreview.ring.visible = true;
  }

  function throwGrenade() {
    if (state !== 'playing' || !player.alive || player.grenades <= 0) return;
    player.grenades--;
    BZ.ui.setGrenades(player.grenades);
    BZ.audio.pin();
    const toss = computeNadeThrow();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), BZ.assets.mat.gunmetal());
    mesh.position.copy(toss.start);
    scene.add(mesh);
    nades.push({ mesh, vel: toss.vel, fuse: 2.3 });
  }

  function updateGrenades(dt) {
    for (let i = nades.length - 1; i >= 0; i--) {
      const n = nades[i];
      n.fuse -= dt;
      n.vel.y -= C.PLAYER.GRAVITY * .8 * dt;
      n.mesh.position.addScaledVector(n.vel, dt);
      const p = n.mesh.position;
      // ground bounce
      if (p.y < .09) {
        p.y = .09;
        if (Math.abs(n.vel.y) > 1) BZ.audio.bounce();
        n.vel.y *= -.38;
        n.vel.x *= .72; n.vel.z *= .72;
        // rolling friction so the nade settles where it landed
        if (Math.abs(n.vel.y) < 1.2) {
          n.vel.x *= Math.max(0, 1 - 2.2 * dt);
          n.vel.z *= Math.max(0, 1 - 2.2 * dt);
        }
      }
      // box bounce
      for (const b of world.colliders) {
        if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) {
          const dx1 = b.max.x - p.x, dx2 = p.x - b.min.x, dz1 = b.max.z - p.z, dz2 = p.z - b.min.z, dy1 = b.max.y - p.y;
          const m = Math.min(dx1, dx2, dz1, dz2, dy1);
          if (m === dx1) { p.x = b.max.x + .09; n.vel.x *= -.4; }
          else if (m === dx2) { p.x = b.min.x - .09; n.vel.x *= -.4; }
          else if (m === dz1) { p.z = b.max.z + .09; n.vel.z *= -.4; }
          else if (m === dz2) { p.z = b.min.z - .09; n.vel.z *= -.4; }
          else { p.y = b.max.y + .09; n.vel.y *= -.4; }
          break;
        }
      }
      if (n.fuse <= 0) {
        explode(p.clone());
        scene.remove(n.mesh);
        nades.splice(i, 1);
      }
    }
  }

  function explode(pos) {
    const R = C.BALANCE.GRENADE_RADIUS;
    BZ.audio.explosion(player.pos.distanceTo(pos));
    flash(pos, 0xffa040, 6, 26);
    shockwave(pos);
    emit(pos, new THREE.Vector3(0, 5, 0), 5, 40, 0xffa040, .7, 6, 0);
    emit(pos, new THREE.Vector3(0, 2.5, 0), 7, 26, 0x3a3a3a, 1.1, 2, 0);
    emit(pos, new THREE.Vector3(0, 7, 0), 2.5, 14, 0xffe6a0, .35, 4, 0);
    // ring
    emit(pos.clone().setY(.15), new THREE.Vector3(0, .4, 0), 8, 22, 0xff8a30, .45, 1, 0);
    // damage enemies
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = e.pos.distanceTo(pos);
      if (d < R) {
        const dmg = C.BALANCE.GRENADE_DAMAGE * (1 - d / R);
        const dead = e.takeDamage(dmg, false) === 'dead';
        e.ping = 4;
        spawnDamageNum(e.pos.clone().setY(1.6), Math.round(dmg), dead ? 'kill' : '');
        if (dead) onEnemyKilled(e, false, 'grenade');
      }
    }
    // damage player (reduced, for realism)
    const pd = player.pos.distanceTo(pos);
    if (pd < R * .8 && player.alive) damagePlayer(C.BALANCE.GRENADE_DAMAGE * .4 * (1 - pd / R));
    player.shake = Math.min(.6, player.shake + clamp(1 - pd / 30, 0, .5));
    alertNearby(pos, 50);
  }

  /* ============================================================
     PLAYER UPDATE
     ============================================================ */
  function updatePlayer(dt, now) {
    const PL = C.PLAYER;
    // look — raw input accumulates into targets, the camera follows with
    // light exponential smoothing so uneven frame times stay fluid
    const look = BZ.controls.consumeLook();
    player.yawTgt -= look.dx;
    player.pitchTgt = clamp(player.pitchTgt - look.dy - player.recoil, -1.45, 1.45);
    player.recoil *= Math.pow(.001, dt); // fast decay
    player.recoil = Math.max(0, player.recoil - dt * .12);
    const kLook = 1 - Math.exp(-dt * 22);
    player.yaw += (player.yawTgt - player.yaw) * kLook;
    player.pitch += (player.pitchTgt - player.pitch) * kLook;

    // movement
    const axes = BZ.controls.moveAxes();
    const sprinting = BZ.controls.sprint() && axes.z > .3 && !player.crouch && ads < .5;
    player.crouch = BZ.controls.crouch();
    const targetEye = player.crouch ? PL.EYE_CROUCH : PL.EYE;
    player.eyeH += (targetEye - player.eyeH) * Math.min(1, dt * 10);

    let speed = player.crouch ? PL.CROUCH_SPEED : sprinting ? PL.SPRINT : PL.WALK;
    if (ads > .5) speed *= .55;

    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    const wishX = (axes.x * cos - axes.z * sin) * speed;
    const wishZ = (-axes.z * cos - axes.x * sin) * speed;

    const accel = player.onGround ? PL.ACCEL : PL.ACCEL * .3;
    player.vel.x += (wishX - player.vel.x) * Math.min(1, accel * dt / speed * 4);
    player.vel.z += (wishZ - player.vel.z) * Math.min(1, accel * dt / speed * 4);
    if (player.onGround && Math.abs(axes.x) + Math.abs(axes.z) < .05) {
      player.vel.x *= Math.max(0, 1 - PL.FRICTION * dt);
      player.vel.z *= Math.max(0, 1 - PL.FRICTION * dt);
    }

    player.vel.y -= PL.GRAVITY * dt;
    player.pos.x += player.vel.x * dt;
    player.pos.z += player.vel.z * dt;
    player.pos.y += player.vel.y * dt;

    // ground
    if (player.pos.y <= 0) {
      if (!player.onGround && player.vel.y < -6) { BZ.audio.land(); player.shake += .06; }
      player.pos.y = 0; player.vel.y = 0; player.onGround = true;
    }

    // world bounds
    const lim = world.size / 2 - 1.2;
    player.pos.x = clamp(player.pos.x, -lim, lim);
    player.pos.z = clamp(player.pos.z, -lim, lim);

    resolvePlayerCollision();

    player.speed2d = Math.hypot(player.vel.x, player.vel.z);
    player.moving = player.speed2d > .6;

    // footsteps
    if (player.moving && player.onGround) {
      player.bob += dt * player.speed2d * 1.6;
      const stride = Math.sin(player.bob * 2);
      if (stride > .96 && !player._stepLatch) { player._stepLatch = true; BZ.audio.footstep(sprinting); }
      if (stride < 0) player._stepLatch = false;
    }

    // medic regen
    const mods = BZ.weapons.modifiers();
    if (mods.regen && player.alive && match.time - player.lastHurtT > 6 && player.hp < C.PLAYER.MAX_HP) {
      player.hp = Math.min(C.PLAYER.MAX_HP, player.hp + mods.regen * dt);
      BZ.ui.setVitals(player.hp, C.PLAYER.MAX_HP, player.armor, player.maxArmor);
    }

    // ADS
    const wantAds = BZ.controls.aiming && player.alive && reloading <= 0 ? 1 : 0;
    ads += (wantAds - ads) * Math.min(1, dt * 9);
    const w = loadout[curW];
    const baseFov = BZ.store.data.settings.fov;
    const adsFov = w && w.def.scope ? 24 : baseFov - 24;
    const fov = baseFov + (adsFov - baseFov) * ads;
    if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }
    BZ.ui.showScope(!!(w && w.def.scope && ads > .75));
    BZ.ui.showCrosshair(!(w && w.def.scope && ads > .75));
    vmRoot.visible = !(w && w.def.scope && ads > .75);

    // firing
    if (BZ.controls.firing && state === 'playing') {
      tryFire(now);
      if (!BZ.controls.firing) triggerHeld = false;
    } else triggerHeld = false;

    // reload timer
    if (reloading > 0) {
      reloading -= dt;
      if (reloading <= 0) { reloading = 0; finishReload(); }
    }
    switchT = Math.max(0, switchT - dt);

    // spread UI
    if (w) {
      const moving = player.speed2d > .5;
      let spread = (ads > .5 ? w.def.adsSpread : w.def.spread) * (moving ? 1.5 : 1) * (player.crouch ? .75 : 1);
      BZ.ui.setSpread(3 + spread * 4.5 + player.recoil * 130);
    }

    // camera transform
    const bobY = player.moving && player.onGround ? Math.sin(player.bob * 2) * .022 * (sprinting ? 1.4 : 1) : 0;
    const bobX = player.moving && player.onGround ? Math.cos(player.bob) * .014 : 0;
    camera.position.set(player.pos.x + bobX * cos, player.pos.y + player.eyeH + bobY, player.pos.z - bobX * sin);
    player.shake = Math.max(0, player.shake - dt * 1.4);
    const shX = (Math.random() - .5) * player.shake * .05;
    const shY = (Math.random() - .5) * player.shake * .05;
    camera.rotation.set(0, 0, 0);
    camera.rotateY(player.yaw + shX);
    camera.rotateX(player.pitch + shY + player.recoil * .8);

    // viewmodel sway/bob/recoil
    const tgtPos = _v1.set(.34 - ads * .34, -.34 + ads * .13 + bobY * .5, -.62 + ads * .18);
    vmRoot.position.x += (tgtPos.x - vmRoot.position.x) * Math.min(1, dt * 10);
    vmRoot.position.y += (tgtPos.y - vmRoot.position.y) * Math.min(1, dt * 10);
    vmRoot.position.z += ((-0.62 + ads * .18) - vmRoot.position.z) * Math.min(1, dt * 6);
    vmRoot.rotation.y = clamp(look.dx * 1.6, -.06, .06);
    vmRoot.rotation.x = clamp(look.dy * 1.6, -.05, .05) + player.recoil * .55;
    if (switchT > 0) vmRoot.position.y -= switchT * .8;

    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 26);
    if (vmMuzzleFlash && vmMuzzleFlash.visible) {
      vmMuzzleFlash.material.opacity -= dt * 14;
      if (vmMuzzleFlash.material.opacity <= 0) vmMuzzleFlash.visible = false;
    }
  }

  function resolvePlayerCollision() {
    const r = C.PLAYER.RADIUS, h = player.crouch ? C.PLAYER.CROUCH_HEIGHT : C.PLAYER.HEIGHT;
    const p = player.pos;
    for (const b of world.colliders) {
      if (p.x + r < b.min.x || p.x - r > b.max.x || p.z + r < b.min.z || p.z - r > b.max.z) continue;
      if (p.y >= b.max.y - .01 || p.y + h <= b.min.y + .01) continue;
      // allow stepping onto low obstacles
      if (b.max.y - p.y <= .55 && player.vel.y <= 0) { p.y = b.max.y; player.vel.y = 0; player.onGround = true; continue; }
      const dx1 = b.max.x - (p.x - r), dx2 = (p.x + r) - b.min.x;
      const dz1 = b.max.z - (p.z - r), dz2 = (p.z + r) - b.min.z;
      const m = Math.min(dx1, dx2, dz1, dz2);
      if (m === dx1) { p.x = b.max.x + r; player.vel.x = Math.max(0, player.vel.x); }
      else if (m === dx2) { p.x = b.min.x - r; player.vel.x = Math.min(0, player.vel.x); }
      else if (m === dz1) { p.z = b.max.z + r; player.vel.z = Math.max(0, player.vel.z); }
      else { p.z = b.min.z - r; player.vel.z = Math.min(0, player.vel.z); }
    }
  }

  /* ============================================================
     ENEMIES / PICKUPS UPDATE
     ============================================================ */
  function updateEnemies(dt) {
    const ctx = {
      playerPos: player.pos, playerHead: _v1.set(player.pos.x, player.pos.y + player.eyeH, player.pos.z),
      playerAlive: player.alive, playerMoving: player.moving, playerCrouch: player.crouch,
      colliders: world.colliders,
      enemyShot: enemyShoot
    };
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.ping = Math.max(0, (e.ping || 0) - dt);
      const remove = e.update(dt, ctx);
      if (remove) { scene.remove(e.group); enemies.splice(i, 1); }
    }
  }

  function enemyShoot(e, didHit) {
    const from = e.muzzle.getWorldPosition(new THREE.Vector3());
    const target = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeH * rand(.8, 1), player.pos.z);
    if (!didHit) {
      target.x += rand(-2.2, 2.2); target.y += rand(-.8, 1.4); target.z += rand(-2.2, 2.2);
    }
    tracer(from, target, 0xff8866);
    flash(from, 0xff9a5a, 1.6, 5);
    const dist = from.distanceTo(player.pos);
    BZ.audio.shot('enemy', clamp(1 - dist / 80, .1, .8));
    if (didHit) damagePlayer(e.dmg * rand(.85, 1.15));
    e.ping = 4;
  }

  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.t += dt;
      p.mesh.rotation.y = p.t * 1.6;
      p.mesh.position.y = .12 + Math.sin(p.t * 2.4) * .07;
      if (player.alive && p.mesh.position.distanceTo(player.pos) < 1.5) {
        if (p.kind === 'hp') {
          if (player.hp >= C.PLAYER.MAX_HP) continue;
          player.hp = Math.min(C.PLAYER.MAX_HP, player.hp + C.BALANCE.PICKUP_HP);
          BZ.ui.killfeed(BZ.i18n.t('feed.dressing'), false);
        } else {
          if (player.armor >= player.maxArmor) continue;
          player.armor = Math.min(player.maxArmor, player.armor + C.BALANCE.PICKUP_ARMOR);
          BZ.ui.killfeed(BZ.i18n.t('feed.plate'), false);
        }
        BZ.ui.setVitals(player.hp, C.PLAYER.MAX_HP, player.armor, player.maxArmor);
        BZ.audio.purchase();
        scene.remove(p.mesh);
        pickups.splice(i, 1);
      }
    }
  }

  /* ============================================================
     MATCH UPDATE
     ============================================================ */
  function updateMatch(dt) {
    const m = BZ.missions.get(currentMissionId);
    match.time += dt;
    if (m.timeLimit) {
      match.timeLeft -= dt;
      if (match.timeLeft <= 0) { failMission(BZ.i18n.t('fail.overrun')); return; }
    }

    // wave spawning
    if (match.spawnQueue > 0) {
      match.spawnT -= dt;
      if (match.spawnT <= 0) {
        match.spawnT = rand(.35, .8);
        match.spawnQueue--;
        spawnEnemy();
      }
    }

    // leaderboard simulation
    BZ.leaderboard.tick(dt);

    // objective / wave clear detection
    if (match.mode === 'combat') {
      const alive = enemies.filter(e => e.alive).length;
      const remaining = match.enemiesTotal - match.kills;
      if (m.endless) {
        BZ.ui.setObjective(BZ.i18n.t('objLeft', {
          obj: BZ.i18n.t('survive') + ' · ' + BZ.i18n.t('wave') + ' ' + match.wave,
          n: Math.max(0, remaining)
        }));
      } else {
        BZ.ui.setObjective(BZ.i18n.t('objLeft', { obj: BZ.i18n.mf(m, 'objective'), n: Math.max(0, remaining) }));
      }
      if (match.spawnQueue <= 0 && alive === 0) {
        if (m.endless || match.wave < m.waves.length) {
          nextWave();
        } else {
          match.mode = 'extraction';
          extraction.active = true;
          extraction.light.intensity = 2.4;
          BZ.ui.setObjective(BZ.i18n.mf(m, 'extraction'));
          BZ.ui.waveBanner(BZ.i18n.t('exfilEnabled'));
          BZ.audio.objective();
          BZ.ui.killfeed(BZ.i18n.t('feed.exfil'), false);
        }
      }
    } else if (match.mode === 'extraction') {
      extraction.beam.material.opacity = .14 + Math.sin(match.time * 3) * .06;
      const d = player.pos.distanceTo(extraction.pos);
      if (d < 4 && player.alive) {
        BZ.ui.showInteract(true, BZ.i18n.t(BZ.controls.isTouch ? 'interact.exfil' : 'interact.hold'));
        match.interactT += dt;
        if (match.interactT > 1.4) { BZ.ui.showInteract(false); completeMission(); }
      } else {
        match.interactT = 0;
        BZ.ui.showInteract(false);
      }
    }

    // HUD timer/score
    BZ.ui.setTimer(m.timeLimit ? match.timeLeft : match.time, !!m.timeLimit);

    // minimap (20 Hz is plenty and saves CPU every frame)
    mmT += dt;
    if (mmT >= .05) {
    mmT = 0;
    BZ.ui.drawMinimap({
      colliders: world.colliders.filter((b, i) => i % 1 === 0 && (b.max.x - b.min.x) > 1.5),
      player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw },
      enemies: enemies.filter(e => e.alive && e.ping > 0).map(e => ({ x: e.pos.x, z: e.pos.z, alive: e.alive, ping: true })),
      objective: match.mode === 'combat' ? null : { x: extraction.pos.x, z: extraction.pos.z },
      extraction: { x: extraction.pos.x, z: extraction.pos.z, active: extraction.active }
    });
    }

    // live board refresh
    if (BZ.ui.showBoard && document.getElementById('hud-board').classList.contains('visible')) {
      if (!updateMatch._bt || match.time - updateMatch._bt > 1) {
        updateMatch._bt = match.time;
        BZ.ui.hudBoard(BZ.leaderboard.board());
      }
    }
  }

  /* ============================================================
     WEATHER & AMBIENT LIFE
     ============================================================ */
  function setRain(intensity) {
    if (rainPts) { scene.remove(rainPts); rainPts = null; }
    if (intensity <= 0) return;
    const q = C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high;
    rainCount = Math.round(q.rain * intensity);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(rainCount * 3);
    rainVel = new Float32Array(rainCount);
    for (let i = 0; i < rainCount; i++) {
      pos[i * 3] = rand(-40, 40); pos[i * 3 + 1] = rand(0, 30); pos[i * 3 + 2] = rand(-40, 40);
      rainVel[i] = rand(14, 22);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rainPts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x8ea4c8, size: .07, transparent: true, opacity: .5 }));
    rainPts.frustumCulled = false;
    scene.add(rainPts);
  }

  function updateRain(dt) {
    if (!rainPts) return;
    const pos = rainPts.geometry.attributes.position.array;
    const cx = camera.position.x, cz = camera.position.z;
    for (let i = 0; i < rainCount; i++) {
      pos[i * 3 + 1] -= rainVel[i] * dt;
      if (pos[i * 3 + 1] < 0) {
        pos[i * 3] = cx + rand(-40, 40);
        pos[i * 3 + 1] = rand(20, 30);
        pos[i * 3 + 2] = cz + rand(-40, 40);
      }
    }
    rainPts.geometry.attributes.position.needsUpdate = true;
  }

  function updateWeather(dt) {
    // lightning
    const m = match.active ? BZ.missions.get(currentMissionId) : null;
    const rainAmt = m ? m.rain : .5;
    if (rainAmt > .45 && !isDay()) {
      lightningT -= dt;
      if (lightningT <= 0) {
        lightningT = rand(7, 20);
        moonLight.intensity = 3.2;
        setTimeout(() => moonLight.intensity = .98, 90);
        setTimeout(() => { moonLight.intensity = 2.2; setTimeout(() => moonLight.intensity = .98, 70); }, 160);
        setTimeout(() => BZ.audio.thunder(), rand(300, 1400));
      }
    }
    // fires flicker
    for (const f of world.fires) {
      f.light.intensity = f.base + Math.sin(performance.now() / 90) * .5 + Math.random() * .4;
      if (Math.random() < .25) emit(f.pos, new THREE.Vector3(0, 1.6, 0), .7, 2, 0xff7a20, .8, -.6, 0);
      if (Math.random() < .12) emit(f.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), new THREE.Vector3(0, 1, 0), .5, 1, 0x555560, 2.2, -.5, 0);
    }
    // blinking beacons
    const blink = Math.sin(performance.now() / 400) > .4;
    for (const b of world.blinkers) b.material.emissiveIntensity = blink ? 3 : .2;
    // clouds drift
    for (const c of clouds) {
      c.position.x += dt * 1.1;
      if (c.position.x > 450) c.position.x = -450;
    }
    // helicopter
    if (heli) {
      heliT += dt * .09;
      const r = 130;
      const hx = Math.cos(heliT) * r, hz = Math.sin(heliT) * r;
      heli.g.position.set(hx, 44 + Math.sin(heliT * 3) * 3, hz);
      heli.g.rotation.y = -heliT - Math.PI / 2 + Math.PI;
      heli.rotor.rotation.y += dt * 22;
      heli.tail.rotation.z += dt * 30;
      // searchlight target sweeps ground ahead
      const tx = Math.cos(heliT + .5) * (r - 70), tz = Math.sin(heliT + .5) * (r - 70);
      heli.tgt.position.set(tx, 0, tz);
      if (BZ.audio.setHeliDist) BZ.audio.setHeliDist(camera ? camera.position.distanceTo(heli.g.position) : 100);
    }
  }

  /* ============================================================
     QUALITY
     ============================================================ */
  function applyPixelRatio() {
    const q = C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.pixelRatio * 1.25));
  }

  function applyQuality() {
    const q = C.GRAPHICS[BZ.store.data.settings.quality] || C.GRAPHICS.high;
    applyPixelRatio();
    renderer.shadowMap.enabled = q.shadows;
    if (moonLight) {
      moonLight.castShadow = q.shadows;
      moonLight.shadow.mapSize.set(q.shadowMap, q.shadowMap);
      if (moonLight.shadow.map) { moonLight.shadow.map.dispose(); moonLight.shadow.map = null; }
    }
    scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
    scene.fog.density = q.fogDensity;
    if (heli) heli.light.visible = q.heliLight;
    // re-apply rain with new density
    if (match.active) setRain(BZ.missions.get(currentMissionId).rain);
    else setRain(.4);
    applyTimeOfDay();
    renderer.shadowMap.needsUpdate = true;
  }

  function setFov() {
    if (!camera) return;
    const f = BZ.store.data.settings.fov;
    if (ads < .1) { camera.fov = f; camera.updateProjectionMatrix(); }
  }

  /* ============================================================
     ATTRACT (menu background)
     ============================================================ */
  let attractT = 0;
  function updateAttract(dt) {
    attractT += dt * .045;
    const r = 68;
    camera.position.set(Math.cos(attractT) * r, 20 + Math.sin(attractT * 2.3) * 6, Math.sin(attractT) * r);
    camera.lookAt(0, 5, -20);
    if (Math.abs(camera.fov - 58) > .5) { camera.fov = 58; camera.updateProjectionMatrix(); }
  }

  /* ============================================================
     MAIN LOOP
     ============================================================ */
  let hudBoardT = 0;
  let timeScale = 1, slowmoT = 0, shadowT = 0, mmT = 0;
  function loop() {
    const rdt = Math.min(clock.getDelta(), .05);
    // refresh the moon/sun shadow map at ~11 Hz (moon is static — cheap + smooth)
    shadowT += rdt;
    if (shadowT >= .09) { shadowT -= .09; renderer.shadowMap.needsUpdate = true; }
    // kill slow-motion: ease back toward real time
    slowmoT = Math.max(0, slowmoT - rdt);
    if (slowmoT <= 0) timeScale += (1 - timeScale) * Math.min(1, rdt * 7);
    const dt = rdt * timeScale;
    const now = performance.now() / 1000;

    if (state === 'playing') {
      updatePlayer(dt, now);
      updateEnemies(dt);
      updateGrenades(dt);
      updatePickups(dt);
      updateMatch(dt);
      if (nadeAiming) updateNadePreview();
    } else if (state === 'dead' || state === 'paused') {
      // world stays visible behind dialogs; hostiles advance only while you're down
      if (state === 'dead') updateEnemies(dt);
      updateParticles(dt);
      updateTracers(dt);
      updateFlashes(dt);
      updateShocks(dt);
      updateRain(dt);
      updateWeather(dt);
      renderer.render(scene, camera);
      return;
    } else if (state !== 'loading') {
      updateAttract(dt);
    }

    updateParticles(dt);
    updateTracers(dt);
    updateFlashes(dt);
    updateShocks(dt);
    updateRain(dt);
    updateWeather(dt);

    // HUD board refresh (hold-to-view)
    if (state === 'playing') {
      hudBoardT += dt;
      if (hudBoardT > 1.2) {
        hudBoardT = 0;
        const hb = document.getElementById('hud-board');
        if (hb && hb.classList.contains('visible')) BZ.ui.hudBoard(BZ.leaderboard.board());
      }
    }

    renderer.render(scene, camera);
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */
  return {
    init,
    navigate,
    startMission: (id) => startMission(id),
    pause: pauseGame,
    resume: resumeGame,
    restart: () => startMission(currentMissionId),
    abortToMenu: () => { BZ.audio.stopAllLoops(); navigate('menu'); },
    respawn,
    applyQuality,
    applyTimeOfDay,
    setFov,
    getState: () => state,
    // dev/testing handle (not used by gameplay UI)
    _debug: () => ({ enemies, player, match, damagePlayer, loadout, extraction, startReload, completeMission }),
    _probe: (ox, oy, oz, tx, ty, tz) => {
      const o = new THREE.Vector3(ox, oy, oz);
      const dir = new THREE.Vector3(tx - ox, ty - oy, tz - oz).normalize();
      _ray.origin.copy(o); _ray.direction.copy(dir);
      let wallDist = Infinity, wall = -1;
      world.colliders.forEach((b, i) => {
        const h = _ray.intersectBox(b, _v3.clone());
        if (h) { const d = h.distanceTo(o); if (d < wallDist) { wallDist = d; wall = i; } }
      });
      return {
        camDir: camera.getWorldDirection(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)),
        camPos: camera.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)),
        wallDist: wallDist === Infinity ? null : +wallDist.toFixed(2), wall,
        enemies: enemies.filter(e => e.alive).map(e => ({
          id: e.id,
          pos: [+e.pos.x.toFixed(2), +e.pos.y.toFixed(2), +e.pos.z.toFixed(2)],
          tH: +raySphere(o, dir, e.headPos(_v4), .3).toFixed(2),
          tB: +raySphere(o, dir, _v5.set(e.pos.x, e.pos.y + 1.05, e.pos.z), .62).toFixed(2)
        }))
      };
    }
  };
})();

document.addEventListener('DOMContentLoaded', BZ.game.init);
