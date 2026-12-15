/* ============================================================
   BLACKSITE: ZERO — inventory.js
   Player inventory, purchases, loadout, persistence.
   Every purchase immediately updates + saves the inventory.
   ============================================================ */
window.BZ = window.BZ || {};

BZ.inventory = {
  get d() { return BZ.store.data; },
  coins() { return this.d.coins; },
  addCoins(n) { this.d.coins = Math.max(0, this.d.coins + n); if (n > 0) this.d.stats.coinsEarned += n; BZ.store.save(); },

  ownsWeapon(id) { return this.d.owned.weapons.includes(id); },
  ownsSkin(id) { return Object.values(this.d.owned.skins).includes(id); },
  ownsCharacter(id) { return this.d.owned.characters.includes(id); },
  ownsGear(id) { return this.d.owned.gear.includes(id); },
  armorTier() { return BZ.weapons.armorOf(this.d.owned.armor); },

  canAfford(price) { return this.d.coins >= price; },

  buyWeapon(id) {
    const w = BZ.weapons.get(id);
    if (this.ownsWeapon(id)) return { ok: false, reason: 'already_owned' };
    if (!this.canAfford(w.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-w.price);
    this.d.owned.weapons.push(id);
    const skinId = id + '_default';
    this.d.owned.skins[id] = skinId;
    BZ.store.save();
    return { ok: true };
  },

  buySkin(id) {
    const s = BZ.weapons.skinById(id);
    if (!s) return { ok: false, reason: 'unknown' };
    if (!this.ownsWeapon(s.w)) return { ok: false, reason: 'weapon_req' };
    if (this.d.owned.skins[s.w] === id) return { ok: false, reason: 'already_owned' };
    if (!this.canAfford(s.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-s.price);
    this.d.owned.skins[s.w] = id;
    BZ.store.save();
    return { ok: true };
  },

  buyCharacter(id) {
    const c = BZ.CHARACTERS.find(x => x.id === id);
    if (this.ownsCharacter(id)) return { ok: false, reason: 'already_owned' };
    if (!this.canAfford(c.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-c.price);
    this.d.owned.characters.push(id);
    BZ.store.save();
    return { ok: true };
  },

  buyArmor(id) {
    const a = BZ.ARMOR.find(x => x.id === id);
    if (this.d.owned.armor === id) return { ok: false, reason: 'equipped' };
    const cur = BZ.ARMOR.findIndex(x => x.id === this.d.owned.armor);
    const nxt = BZ.ARMOR.findIndex(x => x.id === id);
    if (nxt <= cur) return { ok: false, reason: 'lower_tier' };
    if (!this.canAfford(a.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-a.price);
    this.d.owned.armor = id;
    BZ.store.save();
    return { ok: true };
  },

  buyGear(id) {
    const g = BZ.GEAR.find(x => x.id === id);
    if (this.ownsGear(id)) return { ok: false, reason: 'already_owned' };
    if (g.req && !this.ownsGear(g.req)) return { ok: false, reason: 'requires', extra: BZ.i18n.item(BZ.GEAR.find(x => x.id === g.req)) };
    if (!this.canAfford(g.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-g.price);
    this.d.owned.gear.push(id);
    BZ.store.save();
    return { ok: true };
  },

  buySlot(id) {
    const s = BZ.SLOTS.find(x => x.id === id);
    if (this.d.owned.slots >= 3) return { ok: false, reason: 'already_owned' };
    if (!this.canAfford(s.price)) return { ok: false, reason: 'funds' };
    this.addCoins(-s.price);
    this.d.owned.slots = 3;
    BZ.store.save();
    return { ok: true };
  },

  equipWeapon(slot, id) {
    if (!this.ownsWeapon(id)) return { ok: false };
    this.d.equipped[slot] = id;
    const skinKey = slot === 'primary' ? 'skinPrimary' : slot === 'secondary' ? 'skinSecondary' : 'skinExtra';
    const ownedSkin = this.d.owned.skins[id];
    if (ownedSkin) this.d.equipped[skinKey] = ownedSkin;
    BZ.store.save();
    return { ok: true };
  },

  equipSkin(wid, skinId) {
    if (this.d.owned.skins[wid] !== skinId) return { ok: false };
    if (this.d.equipped.primary === wid) this.d.equipped.skinPrimary = skinId;
    else if (this.d.equipped.secondary === wid) this.d.equipped.skinSecondary = skinId;
    else if (this.d.equipped.extra === wid) this.d.equipped.skinExtra = skinId;
    BZ.store.save();
    return { ok: true };
  },

  equipCharacter(id) {
    if (!this.ownsCharacter(id)) return { ok: false };
    this.d.equipped.character = id;
    BZ.store.save();
    return { ok: true };
  },

  equippedWeapons() {
    const e = this.d.equipped, out = [];
    const mods = BZ.weapons.modifiers();
    const mk = (id, skinId) => {
      if (!id) return null;
      const def = BZ.weapons.get(id);
      const skin = BZ.weapons.skinById(skinId) || { cols: BZ.weapons.skinColors(id) };
      return { def, skin, mag: def.mag, reserve: Math.round(def.reserve * mods.reserveMult) };
    };
    out.push(mk(e.primary, e.skinPrimary));
    out.push(mk(e.secondary, e.skinSecondary));
    if (mods.slot3 && e.extra && this.ownsWeapon(e.extra)) out.push(mk(e.extra, e.skinExtra));
    return out.filter(Boolean);
  },

  ownedSkinsFor(wid) { return BZ.SKINS.filter(s => s.w === wid); },
  currentSkinId(wid) { return this.d.owned.skins[wid]; },

  recordMatch(r) {
    const s = this.d.stats;
    s.kills += r.kills; s.deaths += r.deaths; s.shots += r.shots; s.hits += r.hits;
    s.headshots += r.headshots; s.grenadeKills = (s.grenadeKills || 0) + (r.grenadeKills || 0);
    s.matches += 1; s.playtime += r.time;
    if (r.wave && r.wave > (s.bestWave || 0)) s.bestWave = r.wave;
    if (r.score > s.bestScore) s.bestScore = r.score;
    if (!s.bestRank || (r.rank && r.rank < s.bestRank)) s.bestRank = r.rank;
    BZ.store.save();
  }
};
