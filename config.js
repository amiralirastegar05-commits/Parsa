/* ============================================================
   BLACKSITE: ZERO — config.js
   Global configuration, balance constants, graphics presets.
   ============================================================ */
window.BZ = window.BZ || {};

BZ.CONFIG = {
  VERSION: '1.0.0',
  SAVE_KEY: 'bz_save_v1',

  WORLD: {
    SIZE: 220,            // playable square (m)
    GROUND: 0,
    FOG_COLOR: 0x070a12,
    NIGHT_SKY: 0x05070e,
    MOON_COLOR: 0xbfd4ff
  },

  PLAYER: {
    MAX_HP: 100,
    BASE_ARMOR: 50,
    HEIGHT: 1.78,
    CROUCH_HEIGHT: 1.15,
    RADIUS: 0.38,
    EYE: 1.62,
    EYE_CROUCH: 1.02,
    WALK: 4.4,            // m/s
    SPRINT: 7.2,
    CROUCH_SPEED: 2.3,
    ACCEL: 48,
    FRICTION: 12,
    JUMP_VEL: 5.4,
    GRAVITY: 15.5,
    FOV: 75,
    FOV_ADS: 50,
    RESPAWN_PENALTY: 150  // score
  },

  BALANCE: {
    ARMOR_ABSORB: 0.62,   // portion of damage soaked by armor
    KILL_SCORE: 100,
    HEADSHOT_BONUS: 50,
    COIN_PER_KILL: 25,
    ACCURACY_BONUS_MAX: 300,
    GRENADE_DAMAGE: 120,
    GRENADE_RADIUS: 7.5,
    PICKUP_HP: 35,
    PICKUP_ARMOR: 25,
    RANK_BONUS: [600, 400, 250, 120, 60]  // coins by final rank 1..5+
  },

  // Graphics presets — applied live by game.js
  GRAPHICS: {
    low:    { pixelRatio: 0.75, shadows: false, shadowMap: 512,  rain: 250,  particles: 0.4, fogDensity: 0.016, heliLight: false, bloomLike: false, antialias: false },
    medium: { pixelRatio: 1.0,  shadows: true,  shadowMap: 1024, rain: 600,  particles: 0.7, fogDensity: 0.013, heliLight: true,  bloomLike: false, antialias: true  },
    high:   { pixelRatio: 1.25, shadows: true,  shadowMap: 2048, rain: 1100, particles: 1.0, fogDensity: 0.011, heliLight: true,  bloomLike: true,  antialias: true  },
    ultra:  { pixelRatio: 1.6,  shadows: true,  shadowMap: 2048, rain: 1700, particles: 1.3, fogDensity: 0.009, heliLight: true,  bloomLike: true,  antialias: true  }
  },

  CONTROLS: {
    DEFAULT_SENS: 0.55,   // multiplier
    TOUCH_SENS: 0.75
  }
};

/* ---------- persistent store (settings + profile wrapper) ---------- */
BZ.store = {
  data: null,
  defaults() {
    return {
      coins: 1500,
      unlockedMission: 1,
      owned: {
        weapons: ['m4', 'p9'],
        skins: { m4: 'm4_default', p9: 'p9_default' },
        characters: ['op_ranger'],
        armor: 'mk1',
        gear: [],
        slots: 2
      },
      equipped: {
        primary: 'm4',
        secondary: 'p9',
        skinPrimary: 'm4_default',
        skinSecondary: 'p9_default',
        character: 'op_ranger'
      },
      settings: {
        quality: 'high',
        language: 'fa',
        time: 'night',
        sens: 0.55,
        invertY: false,
        volMaster: 0.8,
        volMusic: 0.7,
        volSfx: 0.9,
        volAmb: 0.7,
        fov: 75,
        showHints: true
      },
      stats: { kills: 0, deaths: 0, shots: 0, hits: 0, headshots: 0, grenadeKills: 0, matches: 0, bestScore: 0, bestRank: 0, bestWave: 0, coinsEarned: 0, playtime: 0 },
      achievements: {},
      board: null
    };
  },
  load() {
    try {
      const raw = localStorage.getItem(BZ.CONFIG.SAVE_KEY);
      this.data = raw ? Object.assign(this.defaults(), JSON.parse(raw)) : this.defaults();
      // deep-merge critical nodes so new fields appear after updates
      const d = this.defaults();
      this.data.owned = Object.assign(d.owned, this.data.owned || {});
      this.data.owned.skins = Object.assign(d.owned.skins, (this.data.owned || {}).skins || {});
      this.data.equipped = Object.assign(d.equipped, this.data.equipped || {});
      this.data.settings = Object.assign(d.settings, this.data.settings || {});
      this.data.stats = Object.assign(d.stats, this.data.stats || {});
    } catch (e) {
      this.data = this.defaults();
    }
    return this.data;
  },
  save() {
    try { localStorage.setItem(BZ.CONFIG.SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ }
  },
  wipe() { this.data = this.defaults(); this.save(); }
};
