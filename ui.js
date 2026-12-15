/* ============================================================
   BLACKSITE: ZERO — ui.js
   All DOM wiring: menus, armory, settings, HUD, minimap,
   leaderboard, results, achievements. Every visible button is
   functional. Strings localized via BZ.i18n (fa/en).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.ui = (function () {
  const $ = (id) => document.getElementById(id);
  const T = (k, v) => BZ.i18n.t(k, v);
  const L = (o) => BZ.i18n.item(o);
  const U = {};
  let shopTab = 'weapons';
  let els = {};

  const SCREENS = ['loading', 'menu', 'missions', 'briefing', 'armory', 'leaderboard', 'settings', 'hud', 'pause', 'death', 'results', 'fail'];

  U.show = function (name) {
    SCREENS.forEach(s => {
      const el = $('screen-' + s);
      if (el) el.classList.toggle('visible', s === name);
    });
  };
  U.overlay = function (name, on) { // overlays that keep HUD visible underneath
    const el = $('screen-' + name);
    if (el) el.classList.toggle('visible', on);
  };

  U.toast = function (msg, type) {
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = msg;
    $('toast-wrap').appendChild(t);
    setTimeout(() => t.remove(), 3000);
  };

  /* image with graceful procedural fallback */
  function imgEl(src, fallbackFn, cls) {
    const img = new Image();
    if (cls) img.className = cls;
    img.alt = '';
    img.onerror = () => {
      if (!fallbackFn) return;
      const c = fallbackFn();
      if (img.parentNode) img.parentNode.replaceChild(c, img);
    };
    img.src = src;
    return img;
  }

  /* ================= init ================= */
  U.init = function () {
    els = {
      hpNum: $('hp-num'), hpFill: $('hp-fill'), armorNum: $('armor-num'), armorFill: $('armor-fill'),
      mag: $('ammo-mag'), reserve: $('ammo-reserve'), wpName: $('wp-name'), wpIcon: $('wp-icon'), wpSlots: $('wp-slots'),
      nade: $('nade-count'), timer: $('match-timer'), score: $('match-score'), obj: $('obj-text'),
      feed: $('killfeed'), cross: $('crosshair'), hitm: $('hitmarker'), vign: $('dmg-vignette'), lowhp: $('lowhp'),
      board: $('hud-board'), scope: $('scope-overlay'), tip: $('interact-tip'), reload: $('reload-tip'),
      wave: $('wave-banner'), hint: $('hint-bar'), mm: $('minimap')
    };
    mmCtx = els.mm.getContext('2d');

    // menu nav
    $('btn-deploy').addEventListener('click', () => { BZ.audio.ui(); BZ.game.navigate('missions'); });
    $('btn-endless').addEventListener('click', () => { BZ.audio.ui(); U.renderBriefing(99); });
    $('btn-armory').addEventListener('click', () => { BZ.audio.ui(); BZ.game.navigate('armory'); });
    $('btn-lb').addEventListener('click', () => { BZ.audio.ui(); BZ.game.navigate('leaderboard'); });
    $('btn-settings').addEventListener('click', () => { BZ.audio.ui(); BZ.game.navigate('settings'); });

    // language quick toggle
    const langBtn = $('btn-lang');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        BZ.audio.ui();
        BZ.i18n.setLang(BZ.i18n.lang === 'fa' ? 'en' : 'fa');
      });
    }

    // generic back buttons
    document.querySelectorAll('.back-btn, [data-back]').forEach(b => {
      b.addEventListener('click', () => { BZ.audio.ui('back'); BZ.game.navigate(b.dataset.back); });
    });

    // armory tabs
    $('armory-tabs').addEventListener('click', (e) => {
      const t = e.target.closest('.tab');
      if (!t) return;
      BZ.audio.ui();
      shopTab = t.dataset.tab;
      document.querySelectorAll('#armory-tabs .tab').forEach(x => x.classList.toggle('active', x === t));
      U.renderArmory();
    });

    // briefing
    $('btn-start-mission').addEventListener('click', () => { BZ.audio.ui(); BZ.game.startMission(BZ.ui.briefMission); });

    // pause
    $('btn-pause').addEventListener('click', () => BZ.game.pause());
    $('btn-resume').addEventListener('click', () => BZ.game.resume());
    $('btn-pause-settings').addEventListener('click', () => { BZ.audio.ui(); U.settingsFrom = 'pause'; BZ.game.navigate('settings'); });
    $('btn-restart').addEventListener('click', () => BZ.game.restart());
    $('btn-abort').addEventListener('click', () => BZ.game.abortToMenu());

    // death
    $('btn-respawn').addEventListener('click', () => BZ.game.respawn());
    $('btn-death-abort').addEventListener('click', () => BZ.game.abortToMenu());

    // results / fail
    $('btn-continue').addEventListener('click', () => BZ.game.navigate('missions'));
    $('btn-replay').addEventListener('click', () => BZ.game.restart());
    $('btn-retry').addEventListener('click', () => BZ.game.restart());
    $('btn-fail-abort').addEventListener('click', () => BZ.game.abortToMenu());

    // settings inputs
    bindSettings();

    // hover blips
    document.querySelectorAll('.btn, .tab, .mission-card').forEach(b => {
      b.addEventListener('mouseenter', () => BZ.audio.ui('hover'));
    });

    BZ.ach.checkOwned();
  };

  /* ================= language ================= */
  U.applyLang = function () {
    BZ.i18n.applyStatic();
    const vis = (id) => { const el = $('screen-' + id); return el && el.classList.contains('visible'); };
    if (vis('menu')) U.updateMenu();
    if (vis('missions')) U.renderMissions();
    if (vis('briefing') && U.briefMission) U.renderBriefing(U.briefMission, true);
    if (vis('armory')) U.renderArmory();
    if (vis('leaderboard')) U.renderLeaderboard();
    if (vis('settings') && U.syncSettings) U.syncSettings();
    const lb = $('btn-lang');
    if (lb) lb.textContent = BZ.i18n.lang === 'fa' ? 'EN' : 'فارسی';
  };

  /* ================= menu ================= */
  U.updateMenu = function () {
    const d = BZ.store.data;
    $('menu-coins').textContent = d.coins.toLocaleString();
    $('menu-progress').textContent = Math.min(d.unlockedMission, 6) + '/6';
    $('menu-kills').textContent = d.stats.kills.toLocaleString();
    $('menu-best').textContent = d.stats.bestScore.toLocaleString();
    const bw = $('menu-bestwave');
    if (bw) bw.textContent = d.stats.bestWave ? d.stats.bestWave : '—';
  };

  /* ================= missions ================= */
  U.renderMissions = function () {
    $('missions-coins').textContent = BZ.store.data.coins.toLocaleString();
    const grid = $('mission-grid');
    grid.innerHTML = '';
    BZ.missions.list().forEach(m => {
      const card = document.createElement('div');
      card.className = 'mission-card' + (m.locked ? ' locked' : '');
      const hostiles = m.waves.reduce((a, b) => a + b, 0);
      card.innerHTML = `
        <div class="mission-num">${T('mission')} 0${m.id}</div>
        ${m.locked ? '<div class="mission-lock"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>' : ''}
        <div class="mission-code">${BZ.i18n.mf(m, 'code')}</div>
        <div class="mission-name">${BZ.i18n.mf(m, 'name')}</div>
        <div class="mission-desc">${(BZ.i18n.mf(m, 'briefing').split('.')[0] || '')}.</div>
        <div class="mission-foot">
          <span class="mission-reward">◈ ${m.reward.toLocaleString()}</span>
          <span class="mission-status ${m.locked ? '' : m.id < BZ.store.data.unlockedMission ? 'done' : 'open'}">
            ${m.locked ? T('st.locked') : m.id < BZ.store.data.unlockedMission ? T('st.done') : T('st.open')}
          </span>
        </div>
        <div class="mission-foot" style="margin-top:6px;color:var(--dim)">
          <span>${T('hostiles')} ${hostiles}</span><span>${T('waves')} ${m.waves.length}</span><span>${m.timeLimit ? T('timed') + ' ' + fmtTime(m.timeLimit) : T('nolimit')}</span>
        </div>`;
      if (!m.locked) {
        card.addEventListener('click', () => { BZ.audio.ui(); U.renderBriefing(m.id); });
        card.addEventListener('mouseenter', () => BZ.audio.ui('hover'));
      }
      grid.appendChild(card);
    });

    // endless survival card
    const me = BZ.missions.endless();
    if (me) {
      const card = document.createElement('div');
      card.className = 'mission-card endless';
      card.innerHTML = `
        <div class="mission-num">${T('mission')} ∞</div>
        <div class="mission-code">${BZ.i18n.mf(me, 'code')}</div>
        <div class="mission-name">${BZ.i18n.mf(me, 'name')}</div>
        <div class="mission-desc">${(BZ.i18n.mf(me, 'briefing').split('.')[0] || '')}.</div>
        <div class="mission-foot">
          <span class="mission-reward">◈ ∞</span>
          <span class="mission-status open">${T('st.open')}</span>
        </div>
        <div class="mission-foot" style="margin-top:6px;color:var(--dim)">
          <span>${T('hostiles')} ∞</span><span>${T('waves')} ∞</span><span>${T('nolimit')}</span>
        </div>`;
      card.addEventListener('click', () => { BZ.audio.ui(); U.renderBriefing(99); });
      card.addEventListener('mouseenter', () => BZ.audio.ui('hover'));
      grid.appendChild(card);
    }
  };

  U.renderBriefing = function (id, keep) {
    const m = BZ.missions.get(id);
    U.briefMission = id;
    $('brief-code').textContent = BZ.i18n.mf(m, 'code');
    $('brief-name').textContent = BZ.i18n.mf(m, 'name');
    $('brief-text').textContent = BZ.i18n.mf(m, 'briefing');
    $('brief-reward').textContent = m.endless ? '—' : m.reward.toLocaleString();
    $('brief-obj').textContent = BZ.i18n.mf(m, 'objective');
    $('brief-exfil').textContent = BZ.i18n.mf(m, 'extraction');
    $('brief-hostiles').textContent = m.endless
      ? '∞'
      : T('wavesSummary', { n: m.waves.reduce((a, b) => a + b, 0), w: m.waves.length });
    const lo = BZ.inventory.equippedWeapons().map(w => L(w.def)).join('  ·  ');
    $('brief-loadout').textContent = lo + '  ·  ' + L(BZ.inventory.armorTier());
    if (!keep) U.show('briefing');
  };

  /* ================= armory ================= */
  function statChips(def) {
    return `<span class="mini-stat">${T('s.dmg')} ${def.dmg}${def.pellets > 1 ? '×' + def.pellets : ''}</span>
      <span class="mini-stat">${T('s.rpm')} ${def.rpm}</span><span class="mini-stat">${T('s.mag')} ${def.mag}</span>
      <span class="mini-stat">${T('s.rng')} ${def.range}m</span>`;
  }

  function weaponIconCanvas(wid, cols, w, h) {
    const c = document.createElement('canvas');
    c.width = w || 160; c.height = h || 76;
    drawWeaponIcon(c, wid, cols);
    return c;
  }
  U.weaponIconCanvas = weaponIconCanvas;

  function drawWeaponIcon(c, kind, cols) {
    const ctx = c.getContext('2d');
    const W = c.width, H = c.height, u = W / 160;
    const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    const body = hex(cols[0]), grip = hex(cols[1]), acc = hex(cols[2]);
    ctx.clearRect(0, 0, W, H);
    const y = H * .42, rh = 14 * u;
    const P = {
      m4: { rec: [30, 92], bar: 32, mag: [64, 20, -.18], stock: 26, sight: true, fh: [118, 24] },
      p9: { rec: [52, 42], bar: 14, mag: [58, 16, -.12], stock: 0, sight: false, fh: [96, 12], pistol: true },
      mp5: { rec: [36, 74], bar: 26, mag: [66, 22, -.14], stock: 22, sight: true, fh: [106, 20] },
      m870: { rec: [26, 86], bar: 34, mag: null, stock: 24, sight: false, fh: [108, 26], tube: true },
      ak47: { rec: [30, 80], bar: 38, mag: [68, 26, -.3], stock: 26, sight: false, fh: [112, 26], wood: true },
      lr50: { rec: [24, 92], bar: 40, mag: [62, 14, -.1], stock: 28, sight: true, scope: true, fh: [120, 26] },
      m249: { rec: [30, 84], bar: 34, mag: [58, 26, 0], stock: 24, sight: true, fh: [114, 22], box: true }
    }[kind] || { rec: [30, 92], bar: 32, mag: [64, 20, -.18], stock: 26, sight: true, fh: [118, 24] };

    const rx = P.rec[0] * u, rw = P.rec[1] * u;
    // stock
    if (P.stock) { ctx.fillStyle = grip; ctx.fillRect(rx - P.stock * u, y - rh * .3, P.stock * u, rh * .9); }
    // receiver
    ctx.fillStyle = body; ctx.fillRect(rx, y - rh / 2, rw, rh);
    // barrel
    ctx.fillStyle = acc; ctx.fillRect(rx + rw, y - rh * .18, P.bar * u, rh * .36);
    // foregrip / wood
    if (P.fh) { ctx.fillStyle = P.wood ? '#6b4a2c' : grip; ctx.fillRect(P.fh[0] * u, y - rh * .42, P.fh[1] * u, rh * .84); }
    // tube under barrel (shotgun)
    if (P.tube) { ctx.fillStyle = acc; ctx.fillRect(rx + rw * .5, y + rh * .35, rw * .6, rh * .3); }
    // mag
    if (P.mag) {
      ctx.save();
      ctx.translate(P.mag[0] * u, y + rh / 2);
      ctx.rotate(P.mag[2] || 0);
      ctx.fillStyle = P.box ? grip : acc;
      ctx.fillRect(-4 * u, 0, (P.box ? 18 : 8) * u, P.mag[1] * u);
      ctx.restore();
    }
    // grip
    ctx.fillStyle = grip;
    ctx.save(); ctx.translate(rx + 12 * u, y + rh / 2); ctx.rotate(.22);
    ctx.fillRect(-3 * u, 0, 7 * u, 14 * u); ctx.restore();
    // sight / scope
    if (P.sight) { ctx.fillStyle = acc; ctx.fillRect(rx + rw * .32, y - rh / 2 - (P.scope ? 10 : 7) * u, (P.scope ? 26 : 12) * u, (P.scope ? 9 : 6) * u); }
    // muzzle
    ctx.fillStyle = acc; ctx.fillRect(rx + rw + P.bar * u - 4 * u, y - rh * .3, 5 * u, rh * .6);
    // pistol slide top
    if (P.pistol) { ctx.fillStyle = acc; ctx.fillRect(rx, y - rh / 2 - 2 * u, rw + 14 * u, 4 * u); }
  }
  U.drawWeaponIcon = drawWeaponIcon;

  U.renderArmory = function () {
    const inv = BZ.inventory;
    $('armory-coins').textContent = inv.coins().toLocaleString();
    const list = $('shop-list');
    list.innerHTML = '';
    const mk = (html) => { const d = document.createElement('div'); d.className = 'shop-item'; d.innerHTML = html; list.appendChild(d); return d; };
    const buyBtn = (price, owned) => owned
      ? `<span class="owned-tag">${T('owned')}</span>`
      : `<button class="btn-buy" ${inv.canAfford(price) ? '' : 'disabled'}>◈ ${price.toLocaleString()}</button>`;

    if (shopTab === 'weapons') {
      BZ.WEAPONS.forEach(w => {
        const owned = inv.ownsWeapon(w.id);
        const eq = [inv.d.equipped.primary, inv.d.equipped.secondary, inv.d.equipped.extra].includes(w.id);
        const el = mk(`
          <div class="shop-icon"></div>
          <div class="shop-body">
            <div class="shop-name">${L(w)}</div>
            <div class="shop-cls">${BZ.i18n.cls(w.cls)}</div>
            <div class="shop-desc">${BZ.i18n.desc(w)}</div>
            <div class="shop-stats">${statChips(w)}</div>
            <div class="shop-actions">
              ${buyBtn(w.price, owned)}
              ${owned && !eq ? `<button class="btn-equip">${T('equip')}</button>` : ''}
              ${eq ? `<span class="owned-tag">${T('equipped')}</span>` : ''}
            </div>
          </div>`);
        el.querySelector('.shop-icon').appendChild(
          imgEl(w.img, () => weaponIconCanvas(w.id, BZ.weapons.skinColors(w.id))));
        if (eq) el.classList.add('equipped');
        const buy = el.querySelector('.btn-buy');
        if (buy) buy.addEventListener('click', () => {
          const r = inv.buyWeapon(w.id);
          r.ok ? (BZ.audio.purchase(), U.toast(T('toast.acquire', { name: L(w) }), 'ok'), BZ.ach.checkOwned())
            : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
          U.renderArmory();
        });
        const eqB = el.querySelector('.btn-equip');
        if (eqB) eqB.addEventListener('click', () => { openEquipDialog(w.id); });
      });
    } else if (shopTab === 'skins') {
      const ownedWeapons = BZ.WEAPONS.filter(w => inv.ownsWeapon(w.id));
      if (!ownedWeapons.length) list.innerHTML = `<div class="lb-empty">${T('owned')} —</div>`;
      ownedWeapons.forEach(w => {
        inv.ownedSkinsFor(w.id).forEach(s => {
          const owned = inv.currentSkinId(w.id) === s.id;
          const isFree = s.price === 0;
          const el = mk(`
            <div class="shop-icon"><div class="skin-swatch" style="background:linear-gradient(135deg,${hex(s.cols[0])},${hex(s.cols[1])} 55%,${hex(s.cols[2])})"></div></div>
            <div class="shop-body">
              <div class="shop-name">${L(s)}</div>
              <div class="shop-cls">${T('skin.finish', { weapon: L(w) })}</div>
              <div class="shop-actions">
                ${owned || isFree ? `<span class="owned-tag">${owned ? T('applied') : T('free')}</span>` : buyBtn(s.price, false)}
                ${owned && !isAppliedSkin(w.id, s.id) ? `<button class="btn-equip">${T('apply')}</button>` : ''}
                ${isAppliedSkin(w.id, s.id) ? `<span class="owned-tag">${T('inuse')}</span>` : ''}
              </div>
            </div>`);
          const buy = el.querySelector('.btn-buy');
          if (buy) buy.addEventListener('click', () => {
            const r = inv.buySkin(s.id);
            r.ok ? (BZ.audio.purchase(), U.toast(T('toast.skinApplied', { skin: L(s), weapon: L(w) }), 'ok'))
              : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
            U.renderArmory();
          });
          const ap = el.querySelector('.btn-equip');
          if (ap) ap.addEventListener('click', () => { inv.equipSkin(w.id, s.id); BZ.audio.ui(); U.renderArmory(); });
        });
      });
    } else if (shopTab === 'characters') {
      BZ.CHARACTERS.forEach(c => {
        const owned = inv.ownsCharacter(c.id);
        const eq = inv.d.equipped.character === c.id;
        const el = mk(`
          <div class="shop-icon portrait"></div>
          <div class="shop-body">
            <div class="shop-name">${L(c)}</div>
            <div class="shop-cls">${T('op.kit')}</div>
            <div class="shop-desc">${BZ.i18n.desc(c)}</div>
            <div class="shop-actions">
              ${buyBtn(c.price, owned)}
              ${owned && !eq ? `<button class="btn-equip">${T('equip')}</button>` : ''}
              ${eq ? `<span class="owned-tag">${T('active')}</span>` : ''}
            </div>
          </div>`);
        el.querySelector('.shop-icon').appendChild(
          imgEl(c.img, () => operatorIcon(c.id)));
        if (eq) el.classList.add('equipped');
        const buy = el.querySelector('.btn-buy');
        if (buy) buy.addEventListener('click', () => {
          const r = inv.buyCharacter(c.id);
          r.ok ? (BZ.audio.purchase(), U.toast(T('toast.recruit', { name: L(c) }), 'ok'))
            : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
          U.renderArmory();
        });
        const eqB = el.querySelector('.btn-equip');
        if (eqB) eqB.addEventListener('click', () => { inv.equipCharacter(c.id); BZ.audio.ui(); U.renderArmory(); });
      });
    } else if (shopTab === 'armor') {
      BZ.ARMOR.forEach(a => {
        const owned = BZ.ARMOR.findIndex(x => x.id === inv.d.owned.armor) >= BZ.ARMOR.findIndex(x => x.id === a.id);
        const cur = inv.d.owned.armor === a.id;
        const el = mk(`
          <div class="shop-icon"></div>
          <div class="shop-body">
            <div class="shop-name">${L(a)}</div>
            <div class="shop-cls">${T('armor.tier')}</div>
            <div class="shop-desc">${BZ.i18n.desc(a)}</div>
            <div class="shop-stats"><span class="mini-stat">${T('armor')} ${a.armor}</span></div>
            <div class="shop-actions">${cur ? `<span class="owned-tag">${T('equipped')}</span>` : owned ? `<span class="owned-tag">${T('surpassed')}</span>` : buyBtn(a.price, false)}</div>
          </div>`);
        el.querySelector('.shop-icon').appendChild(armorIcon(a.armor));
        if (cur) el.classList.add('equipped');
        const buy = el.querySelector('.btn-buy');
        if (buy) buy.addEventListener('click', () => {
          const r = inv.buyArmor(a.id);
          r.ok ? (BZ.audio.purchase(), U.toast(T('toast.fit', { name: L(a) }), 'ok'))
            : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
          U.renderArmory();
        });
      });
    } else if (shopTab === 'gear') {
      BZ.GEAR.forEach(g => {
        const owned = inv.ownsGear(g.id);
        const locked = g.req && !inv.ownsGear(g.req);
        const el = mk(`
          <div class="shop-icon"></div>
          <div class="shop-body">
            <div class="shop-name">${L(g)}</div>
            <div class="shop-cls">${T('gear.class')}</div>
            <div class="shop-desc">${BZ.i18n.desc(g)}${locked ? ` <b style="color:var(--red)">${T('gear.req', { name: L(BZ.GEAR.find(x => x.id === g.req)) })}</b>` : ''}</div>
            <div class="shop-actions">${owned ? `<span class="owned-tag">${T('owned')}</span>` : `<button class="btn-buy" ${inv.canAfford(g.price) && !locked ? '' : 'disabled'}>◈ ${g.price.toLocaleString()}</button>`}</div>
          </div>`);
        el.querySelector('.shop-icon').appendChild(gearIcon(g.id));
        if (owned) el.classList.add('equipped');
        const buy = el.querySelector('.btn-buy');
        if (buy) buy.addEventListener('click', () => {
          const r = inv.buyGear(g.id);
          r.ok ? (BZ.audio.purchase(), U.toast(T('toast.issue', { name: L(g) }), 'ok'))
            : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
          U.renderArmory();
        });
      });
    } else if (shopTab === 'slots') {
      BZ.SLOTS.forEach(s => {
        const owned = inv.d.owned.slots >= 3;
        const el = mk(`
          <div class="shop-icon"></div>
          <div class="shop-body">
            <div class="shop-name">${L(s)}</div>
            <div class="shop-cls">${T('slots.class')}</div>
            <div class="shop-desc">${BZ.i18n.desc(s)}</div>
            <div class="shop-actions">${owned ? `<span class="owned-tag">${T('owned')}</span>` : buyBtn(s.price, false)}
            ${owned ? `<button class="btn-equip">${T('assign')}</button>` : ''}</div>
          </div>`);
        el.querySelector('.shop-icon').appendChild(gearIcon('slot3'));
        if (owned) el.classList.add('equipped');
        const buy = el.querySelector('.btn-buy');
        if (buy) buy.addEventListener('click', () => {
          const r = inv.buySlot(s.id);
          r.ok ? (BZ.audio.purchase(), U.toast(T('toast.slot3'), 'ok'))
            : (BZ.audio.denied(), U.toast(BZ.i18n.reason(r.reason, r.extra), 'err'));
          U.renderArmory();
        });
        const as = el.querySelector('.btn-equip');
        if (as) as.addEventListener('click', () => {
          // assign the best owned primary-class weapon not already equipped
          const inv2 = BZ.inventory;
          const candidate = BZ.WEAPONS.find(w =>
            w.cls !== 'PISTOL' && inv2.ownsWeapon(w.id) &&
            w.id !== inv2.d.equipped.primary && w.id !== inv2.d.equipped.extra);
          if (!candidate) { BZ.audio.denied(); U.toast(T('toast.noSpare'), 'err'); return; }
          inv2.equipWeapon('extra', candidate.id);
          BZ.audio.ui();
          U.toast(L(candidate) + ' → ' + T('slot.extra'), 'ok');
          U.renderArmory();
        });
      });
    }
    renderLoadoutBar();
  };

  function isAppliedSkin(wid, skinId) {
    const e = BZ.inventory.d.equipped;
    return (e.primary === wid && e.skinPrimary === skinId) || (e.secondary === wid && e.skinSecondary === skinId) || (e.extra === wid && e.skinExtra === skinId);
  }

  function openEquipDialog(wid, forceSlot) {
    const inv = BZ.inventory;
    const mods = BZ.weapons.modifiers();
    const slots = ['primary', 'secondary'];
    if (mods.slot3) slots.push('extra');
    const cur = inv.d.equipped;
    // pick first slot not using this weapon: prefer forceSlot, else a free choice via toast prompt
    if (forceSlot) { applyEquip(forceSlot, wid); return; }
    // simple rule: if weapon is pistol class → secondary; else primary (or extra if already primary equipped elsewhere & slot3)
    const def = BZ.weapons.get(wid);
    if (def.id === 'p9' || def.cls === 'PISTOL') applyEquip('secondary', wid);
    else applyEquip('primary', wid);
    function applyEquip(slot, id) {
      inv.equipWeapon(slot, id);
      BZ.audio.ui();
      U.toast(T('toast.equip', { name: L(BZ.weapons.get(id)), slot: T('slot.' + slot) }), 'ok');
      U.renderArmory();
    }
  }

  function renderLoadoutBar() {
    const lo = BZ.inventory.equippedWeapons();
    const mods = BZ.weapons.modifiers();
    $('armory-loadout').innerHTML =
      `<span>${T('loadout')}</span>` +
      lo.map((w, i) => `<span><b>[${i + 1}]</b> ${L(w.def)}</span>`).join('') +
      `<span><b>${T('armor')}</b> ${L(BZ.inventory.armorTier())} (+${BZ.inventory.armorTier().armor})</span>` +
      `<span><b>${T('frags')}</b> ×${mods.grenadeCap}</span>`;
  }

  const hex = (n) => '#' + n.toString(16).padStart(6, '0');

  function operatorIcon(id) {
    const c = document.createElement('canvas'); c.width = 84; c.height = 60;
    const ctx = c.getContext('2d');
    const p = BZ.assets.palettes[id] || BZ.assets.palettes.op_ranger;
    ctx.fillStyle = 'rgba(215,221,232,.05)'; ctx.fillRect(0, 0, 84, 60);
    ctx.fillStyle = p.cols[0]; ctx.fillRect(30, 22, 24, 30);       // torso
    ctx.fillStyle = p.vest; ctx.fillRect(32, 24, 20, 14);
    ctx.fillStyle = p.skin; ctx.fillRect(34, 8, 16, 14);            // head
    ctx.fillStyle = p.cols[2] || p.cols[1]; ctx.fillRect(32, 4, 20, 8); // helmet
    ctx.fillStyle = p.cols[1]; ctx.fillRect(24, 24, 6, 22); ctx.fillRect(54, 24, 6, 22); // arms
    return c;
  }
  function armorIcon(v) {
    const c = document.createElement('canvas'); c.width = 84; c.height = 60;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#9fc4ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(42, 8); ctx.lineTo(66, 18); ctx.lineTo(66, 34); ctx.quadraticCurveTo(66, 48, 42, 55); ctx.quadraticCurveTo(18, 48, 18, 34); ctx.lineTo(18, 18); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(159,196,255,.15)'; ctx.fill();
    ctx.fillStyle = '#9fc4ff'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
    ctx.fillText('+' + v, 42, 38);
    return c;
  }
  function gearIcon(id) {
    const c = document.createElement('canvas'); c.width = 84; c.height = 60;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2.5;
    const m = { nade1: 'FRAG+', nade2: 'FRAG++', fastmag: 'RLD', extmag: 'MAG+', medic: 'STIM', plates: 'PLATE', slot3: 'SLOT' }[id] || 'EQ';
    ctx.strokeRect(16, 14, 52, 32);
    ctx.beginPath(); ctx.moveTo(16, 30); ctx.lineTo(68, 30); ctx.stroke();
    ctx.fillStyle = '#c9a23a'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
    ctx.fillText(m, 42, 27);
    ctx.fillText('BZ', 42, 42);
    return c;
  }

  /* ================= leaderboard screens ================= */
  U.renderLeaderboard = function () {
    const s = BZ.store.data.stats;
    const kd = s.deaths ? (s.kills / s.deaths).toFixed(2) : s.kills.toFixed(0);
    const acc = s.shots ? Math.round(s.hits / s.shots * 100) : 0;
    $('lb-career').innerHTML = `<h3>${T('lb.career')}</h3><div class="career-grid">
      <div class="career-cell"><div class="k">${T('career.kills')}</div><div class="v">${s.kills}</div></div>
      <div class="career-cell"><div class="k">${T('career.deaths')}</div><div class="v">${s.deaths}</div></div>
      <div class="career-cell"><div class="k">${T('career.kd')}</div><div class="v">${kd}</div></div>
      <div class="career-cell"><div class="k">${T('career.acc')}</div><div class="v">${acc}%</div></div>
      <div class="career-cell"><div class="k">${T('career.ops')}</div><div class="v">${s.matches}</div></div>
      <div class="career-cell"><div class="k">${T('career.best')}</div><div class="v gold">${s.bestScore}</div></div>
      <div class="career-cell"><div class="k">${T('career.rank')}</div><div class="v gold">${s.bestRank ? '#' + s.bestRank : '—'}</div></div>
      <div class="career-cell"><div class="k">${T('career.coins')}</div><div class="v gold">${s.coinsEarned.toLocaleString()}</div></div>
    </div>`;
    const last = BZ.leaderboard.lastResult();
    $('lb-last-body').innerHTML = last ? boardHTML(last.board, true) : `<div class="lb-empty">${T('lb.empty')}</div>`;

    // achievements
    $('lb-achs').innerHTML = `<h3>${T('ach.title')}</h3><div class="ach-grid">` +
      BZ.ach.defs.map(a => {
        const on = BZ.ach.has(a.id);
        const nm = BZ.i18n.lang === 'fa' ? a.nameFa : a.name;
        const ds = BZ.i18n.lang === 'fa' ? a.descFa : a.desc;
        return `<div class="ach ${on ? 'on' : ''}"><div class="ico">${a.icon}</div><div><div class="nm">${nm}</div><div class="ds">${ds}</div></div></div>`;
      }).join('') + '</div>';
  };

  function boardHTML(board, full) {
    return board.map(e => `
      <div class="lb-row ${e.isPlayer ? 'you' : ''}">
        <span class="lb-rank r${e.rank}">#${e.rank}</span>
        <img src="${e.avatar}" alt="">
        <span class="lb-name">${e.isPlayer ? T('you') : e.name}</span>
        <span class="lb-kills">${e.kills} ${T('eli')}</span>
        <span class="lb-score">${e.score.toLocaleString()}</span>
      </div>`).join('');
  }
  U.boardHTML = boardHTML;

  U.hudBoard = function (board) {
    els.board.innerHTML = board.map(e => `
      <div class="lb-row ${e.isPlayer ? 'you' : ''}">
        <span class="lb-rank r${e.rank}">#${e.rank}</span><img src="${e.avatar}" alt="">
        <span class="lb-name">${e.isPlayer ? T('you') : e.name}</span><span class="lb-kills">${e.kills}</span>
        <span class="lb-score">${e.score}</span>
      </div>`).join('');
  };
  U.showBoard = function (on) { els.board.classList.toggle('visible', on); };

  /* ================= HUD ================= */
  U.setVitals = function (hp, maxHp, armor, maxArmor) {
    hp = Math.max(0, Math.ceil(hp)); armor = Math.max(0, Math.ceil(armor));
    els.hpNum.textContent = hp;
    els.armorNum.textContent = armor;
    els.hpFill.style.width = (hp / maxHp * 100) + '%';
    els.armorFill.style.width = Math.min(100, armor / maxArmor * 100) + '%';
    els.hpFill.classList.toggle('hurt', hp <= 35);
    els.lowhp.classList.toggle('active', hp <= 30 && hp > 0);
  };

  U.setAmmo = function (mag, reserve) {
    els.mag.textContent = mag;
    els.reserve.textContent = reserve;
    els.mag.classList.toggle('low', mag <= 6);
  };

  U.setWeapon = function (def, skin, index, total, names) {
    els.wpName.textContent = L(def);
    els.wpIcon.innerHTML = '';
    els.wpIcon.appendChild(
      imgEl(def.img, () => weaponIconCanvas(def.id, skin.cols, 150, 72)));
    els.wpSlots.innerHTML = names.map((n, i) => `<span class="wp-slot ${i === index ? 'on' : ''}">${i + 1} ${n}</span>`).join('');
  };

  U.setGrenades = function (n) { els.nade.textContent = n; };

  U.setTimer = function (sec, countdown) {
    els.timer.textContent = fmtTime(Math.max(0, sec));
    els.timer.classList.toggle('low', countdown && sec <= 60);
  };
  U.setScore = function (n) { els.score.innerHTML = T('hud.score') + ' ' + n.toLocaleString(); };
  U.setObjective = function (t) { els.obj.textContent = t; };

  U.setSpread = function (px) { els.cross.style.setProperty('--sp', px.toFixed(1) + 'px'); };
  U.showCrosshair = function (on) { els.cross.classList.toggle('hidden', !on); };
  U.showScope = function (on) { els.scope.classList.toggle('visible', on); };

  U.hitmarker = function (kill) {
    els.hitm.classList.remove('show', 'kill');
    void els.hitm.offsetWidth;
    els.hitm.classList.add('show');
    if (kill) els.hitm.classList.add('kill');
  };

  U.killfeed = function (msg, head) {
    const d = document.createElement('div');
    d.className = 'feed-item' + (head ? ' head' : '');
    d.textContent = msg;
    els.feed.appendChild(d);
    while (els.feed.children.length > 4) els.feed.firstChild.remove();
    setTimeout(() => d.remove(), 4000);
  };

  U.damageFlash = function (a) {
    els.vign.style.opacity = Math.min(1, a);
    clearTimeout(U._vt);
    U._vt = setTimeout(() => els.vign.style.opacity = 0, 140);
  };

  /* floating damage numbers (extra feature) */
  U.damageNum = function (x, y, val, kind) {
    const wrap = $('dmg-nums');
    if (!wrap) return;
    const d = document.createElement('div');
    d.className = 'dmg-num ' + (kind || '');
    d.textContent = Math.round(val);
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    wrap.appendChild(d);
    while (wrap.children.length > 26) wrap.firstChild.remove();
    setTimeout(() => d.remove(), 900);
  };

  U.showReload = function (on) { els.reload.classList.toggle('visible', on); };
  U.showInteract = function (on, label) {
    els.tip.textContent = label || T('hud.interact');
    els.tip.classList.toggle('visible', on);
  };
  U.waveBanner = function (text) {
    els.wave.textContent = text;
    els.wave.classList.remove('show');
    void els.wave.offsetWidth;
    els.wave.classList.add('show');
  };
  U.hint = function (t) { els.hint.textContent = t || ''; };

  /* ================= minimap ================= */
  let mmCtx = null;
  U.drawMinimap = function (data) {
    const ctx = mmCtx, S = els.mm.width, C = S / 2;
    const scale = S / 66; // show ~66m radius
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.arc(C, C, C - 2, 0, 7); ctx.clip();
    // bg grid
    ctx.fillStyle = 'rgba(8,12,19,.9)'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(120,140,170,.07)'; ctx.lineWidth = 1;
    for (let i = 0; i < S; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke(); }

    const px = data.player.x, pz = data.player.z;
    const toMap = (x, z) => [C + (x - px) * scale, C + (z - pz) * scale];

    // structures
    ctx.fillStyle = 'rgba(120,134,158,.34)';
    data.colliders.forEach(b => {
      const [x1, z1] = toMap(b.min.x, b.min.z);
      const w = (b.max.x - b.min.x) * scale, h = (b.max.z - b.min.z) * scale;
      if (x1 + w < 0 || z1 + h < 0 || x1 > S || z1 > S) return;
      ctx.fillRect(x1, z1, Math.max(2, w), Math.max(2, h));
    });

    // extraction
    if (data.extraction && data.extraction.active) {
      const [ex, ez] = toMap(data.extraction.x, data.extraction.z);
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2;
      const r = 6 + Math.sin(performance.now() / 240) * 2;
      ctx.beginPath(); ctx.arc(ex, ez, r, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(74,222,128,.9)';
      ctx.beginPath(); ctx.arc(ex, ez, 2.4, 0, 7); ctx.fill();
    }

    // enemies (only alerted ones ping)
    data.enemies.forEach(e => {
      if (!e.alive || !e.ping) return;
      const [x, z] = toMap(e.x, e.z);
      ctx.fillStyle = 'rgba(229,72,77,.95)';
      ctx.beginPath(); ctx.arc(x, z, 2.6, 0, 7); ctx.fill();
    });

    // objective marker (gold diamond)
    if (data.objective) {
      const [ox, oz] = toMap(data.objective.x, data.objective.z);
      ctx.save(); ctx.translate(ox, oz); ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 2;
      ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // player arrow
    ctx.save();
    ctx.translate(C, C);
    ctx.rotate(-data.player.yaw);
    ctx.fillStyle = '#e8c65c';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();

    // ring
    ctx.beginPath(); ctx.arc(C, C, C - 1.5, 0, 7);
    ctx.strokeStyle = 'rgba(201,162,58,.35)'; ctx.lineWidth = 2; ctx.stroke();
  };

  /* ================= dialogs ================= */
  function dstat(k, v) { return `<div class="dstat"><div class="k">${k}</div><div class="v">${v}</div></div>`; }

  U.renderPause = function (st) {
    $('pause-stats').innerHTML = dstat(T('dstat.elims'), st.kills) + dstat(T('dstat.score'), st.score.toLocaleString()) + dstat(T('dstat.time'), fmtTime(st.time));
  };

  U.renderDeath = function (st) {
    $('death-stats').innerHTML =
      dstat(T('dstat.elims'), st.kills) + dstat(T('dstat.score'), st.score.toLocaleString()) + dstat(T('dstat.time'), fmtTime(st.time)) +
      dstat(T('dstat.acc'), st.acc + '%') + dstat(T('dstat.headshots'), st.headshots) + dstat(T('dstat.wave'), st.wave);
  };

  U.renderResults = function (r) {
    $('result-rank').textContent = T('results.rank', { rank: r.rank, n: r.board.length });
    $('result-grid').innerHTML =
      dstat(T('dstat.elims'), r.kills) + dstat(T('dstat.headshots'), r.headshots) + dstat(T('dstat.acc'), r.acc + '%') +
      dstat(T('dstat.time'), fmtTime(r.time)) + dstat(T('dstat.deaths'), r.deaths) + dstat(T('dstat.final'), r.score.toLocaleString());
    $('result-rewards').innerHTML =
      `<span class="reward-chip">${T('rw.mission')} +${r.rewards.mission}</span>` +
      `<span class="reward-chip">${T('rw.kills')} +${r.rewards.kills}</span>` +
      `<span class="reward-chip">${T('rw.acc')} +${r.rewards.acc}</span>` +
      (r.rewards.rankBonus ? `<span class="reward-chip">${T('rw.rank')} +${r.rewards.rankBonus}</span>` : '') +
      `<span class="reward-chip total">${T('rw.total')} ◈ ${r.rewards.total.toLocaleString()}</span>`;
    $('result-unlock').textContent = r.unlockedNew
      ? T('results.unlock', { name: r.unlockedName })
      : (r.completedAll ? T('results.all') : '');
    $('result-board').innerHTML = boardHTML(r.board, true);
  };

  U.renderFail = function (reason) { $('fail-reason').textContent = reason; };

  /* ================= settings ================= */
  function bindSettings() {
    const s = () => BZ.store.data.settings;
    const q = $('set-quality'), fov = $('set-fov'), sens = $('set-sens'), inv = $('set-inverty'), hints = $('set-hints');
    const vm = $('set-vm'), vmu = $('set-vmu'), vs = $('set-vs'), va = $('set-va');
    const lang = $('set-lang');
    const tm = $('set-time');

    U.syncSettings = function () {
      if (lang) lang.value = BZ.i18n.lang;
      if (tm) tm.value = s().time || 'night';
      q.value = s().quality;
      fov.value = s().fov; $('fov-val').textContent = s().fov;
      sens.value = s().sens; $('sens-val').textContent = (+s().sens).toFixed(2);
      inv.checked = s().invertY; hints.checked = s().showHints;
      vm.value = s().volMaster; $('vm-val').textContent = Math.round(s().volMaster * 100);
      vmu.value = s().volMusic; $('vmu-val').textContent = Math.round(s().volMusic * 100);
      vs.value = s().volSfx; $('vs-val').textContent = Math.round(s().volSfx * 100);
      va.value = s().volAmb; $('va-val').textContent = Math.round(s().volAmb * 100);
    };

    if (lang) lang.addEventListener('change', () => {
      BZ.i18n.setLang(lang.value);
      BZ.audio.ui();
    });
    if (tm) tm.addEventListener('change', () => {
      s().time = tm.value === 'day' ? 'day' : 'night';
      BZ.store.save();
      BZ.game.applyTimeOfDay();
      BZ.audio.ui();
      U.toast(T('time.' + s().time), 'ok');
    });
    q.addEventListener('change', () => { s().quality = q.value; BZ.store.save(); BZ.game.applyQuality(); BZ.audio.ui(); U.toast(T('toast.graphics', { v: T('q.' + q.value) }), 'ok'); });
    fov.addEventListener('input', () => { s().fov = +fov.value; $('fov-val').textContent = fov.value; BZ.store.save(); BZ.game.setFov(); });
    sens.addEventListener('input', () => { s().sens = +sens.value; $('sens-val').textContent = (+sens.value).toFixed(2); BZ.store.save(); });
    inv.addEventListener('change', () => { s().invertY = inv.checked; BZ.store.save(); BZ.audio.ui(); });
    hints.addEventListener('change', () => { s().showHints = hints.checked; BZ.store.save(); BZ.audio.ui(); });
    const vols = () => {
      BZ.audio.setVolumes(s().volMaster, s().volMusic, s().volSfx, s().volAmb);
      BZ.store.save();
    };
    vm.addEventListener('input', () => { s().volMaster = +vm.value; $('vm-val').textContent = Math.round(vm.value * 100); vols(); });
    vmu.addEventListener('input', () => { s().volMusic = +vmu.value; $('vmu-val').textContent = Math.round(vmu.value * 100); vols(); });
    vs.addEventListener('input', () => { s().volSfx = +vs.value; $('vs-val').textContent = Math.round(vs.value * 100); vols(); BZ.audio.shot('m4', .5); });
    va.addEventListener('input', () => { s().volAmb = +va.value; $('va-val').textContent = Math.round(va.value * 100); vols(); });

    $('btn-wipe').addEventListener('click', () => {
      if (confirm(T('set.wipeConfirm'))) {
        const langKeep = BZ.i18n.lang;
        BZ.store.wipe();
        BZ.i18n.setLang(langKeep);
        BZ.audio.ui('back');
        U.toast(T('toast.wipe'), 'err');
        U.syncSettings();
        U.updateMenu();
        BZ.game.navigate('menu');
      }
    });
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  U.fmtTime = fmtTime;

  return U;
})();
