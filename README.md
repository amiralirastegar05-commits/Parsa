# BLACKSITE: ZERO

A tactical first-person military shooter built as a **fully static website** — no build step, no server, no backend. Open `index.html` and play.

![Engine](https://img.shields.io/badge/engine-three.js%20r147-black) ![Type](https://img.shields.io/badge/type-static%20site-green) ![Platform](https://img.shields.io/badge/platform-desktop%20%2B%20mobile-blue)

---

## Deploy to GitHub Pages

1. Push this repository to GitHub (all game files live in the repo root).
2. In **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`.
3. Done — the game is served at `https://<user>.github.io/<repo>/` (subpaths fully supported; all paths are relative).

No Node.js, PHP, Python or custom backend is required at runtime.

---

## File Structure

```
/
├── index.html        # entry point — all screens + HUD DOM (fa/en, RTL-aware)
├── style.css         # tactical military UI theme + Persian/RTL styles
├── game.js           # engine: world, player, weapons, grenades, match flow
├── config.js         # constants, balance, graphics presets, save system
├── i18n.js           # Persian/English localization (persisted language toggle)
├── assets.js         # procedural textures + low-poly model builders
├── audio.js          # 100% synthesized Web Audio sound engine
├── controls.js       # keyboard/mouse (pointer lock) + touch controls
├── inventory.js      # purchases, loadout, persistence
├── missions.js       # 6-mission campaign + endless survival mode
├── achievements.js   # persistent achievement unlocks
├── leaderboard.js    # live simulated theater rankings (offline AI)
├── enemies.js        # hostile AI (patrol/alert/combat, LOS, burst fire)
├── weapons.js        # weapon defs, skins, operators, armor, gear catalog
├── ui.js             # menus, armory, HUD, minimap, results, achievements
├── assets/img/       # generated weapon renders + operator portraits (PNG)
├── three.min.js      # vendored three.js r147 (UMD)
├── manifest.json
├── README.md
└── LICENSE
```

## Game Systems

- **Persian / English UI** — full fa/en localization with RTL layout, Vazirmatn font, and a persisted language toggle (menu button + settings).
- **Day / Night theaters** — switch the whole theater between night and day from settings (sky, sun/moon, lighting, fog, clouds). Flashlight is automatic at night.
- **Tactical flashlight** — player-mounted light with subtle beam so night maps are readable. Toggle with `F`.
- **Campaign** — 6 operations; completing one unlocks the next. Progress auto-saves.
- **Survival mode** — endless enemy waves with escalating HP/damage/accuracy/speed; best wave is recorded.
- **Achievements** — 8 persistent unlocks (first blood, headshots, grenade kills, no-death run, wave 10, campaign completion…).
- **Combat** — hitscan ballistics with spread/recoil, headshots, tracers, floating damage numbers, kill slow-motion, armor absorption, health/armor pickups.
- **Grenades** — thrown exactly where the crosshair points (ballistic arc solver), with a hold-to-preview trajectory (hold `G`, release to throw), bounce physics and radial damage.
- **Enemy AI** — patrol, alert propagation, line-of-sight raycasts, range holding, strafing, burst fire with accuracy falloff, hit reactions, death animations.
- **Armory** — weapons, weapon skins, operators, armor tiers, field equipment and inventory slot expansions. Every purchase updates and saves the inventory. Prices balanced against mission rewards.
- **Death & Respawn** — professional elimination screen with live stats; respawn validates clear spawn locations (never inside obstacles) with a score penalty.
- **HUD** — circular minimap with live contacts, objective tracker, health/armor, ammunition, weapon panel, grenade count, match timer, score, killfeed — modeled on the reference layout.
- **Leaderboard** — live rankings of 10 operatives (single-player offline simulation — no multiplayer is claimed), final standings, rank-based coin bonuses.
- **Audio** — fully synthesized: menu score, weapon reports, reloads, footsteps, rain/wind ambience, thunder, helicopter rotor, explosions, UI feedback. Independent buses: master / music / effects / ambience.
- **Graphics** — night theater with dynamic moon shadows, floodlights, burning wreck, rain, lightning, helicopter searchlight, wet-ground speculars, fog, particles. Quality presets (LOW → ULTRA) applied live.
- **Smooth & fast** — smoothed camera follow, throttled shadow-map refresh (≈11 Hz for the static moon/sun), capped render resolution and 20 Hz minimap redraw keep frame times even; movement acceleration is crisp.

## Controls

| Desktop | | Touch | |
|---|---|---|---|
| WASD / Arrows | Move | Left stick | Move |
| Mouse | Aim | Drag right side | Aim |
| LMB / RMB | Fire / ADS | FIRE / crosshair btn | Fire / ADS |
| Shift | Sprint | Push stick full | Sprint |
| Space | Jump | ▲ btn | Jump |
| C / Ctrl | Crouch | ▼ btn | Crouch |
| R | Reload | R btn | Reload |
| G (hold) | Aim grenade arc — release to throw | grenade btn (hold) | Aim / throw |
| F | Toggle flashlight | — | — |
| 1–3 / wheel | Weapons | swap btn | Weapons |
| Tab (hold) | Rankings | bars btn | Rankings |
| P / Esc | Pause | ❚❚ btn | Pause |

## Notes

- All 3D textures, models and audio are generated procedurally at runtime; the only binary assets are the generated 2D UI art in `assets/img/` (weapon renders, operator portraits) and the vendored three.js.
- Save data (progress, purchases, records, settings) persists in `localStorage`.
- Rankings are **AI-simulated** for the single-player theater; no network multiplayer is implemented or claimed.

## License

MIT — see [LICENSE](LICENSE).
