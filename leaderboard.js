/* ============================================================
   BLACKSITE: ZERO — leaderboard.js
   Live theater rankings. NOTE: single-player offline game —
   rivals are AI-simulated operatives (no multiplayer claimed).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.leaderboard = (function () {
  const ROSTER = [
    { name: 'VIPER-6', hue: 96 }, { name: 'GHOST', hue: 210 }, { name: 'SABLE', hue: 28 },
    { name: 'REAPER', hue: 0 }, { name: 'HAVOC', hue: 150 }, { name: 'ORION', hue: 262 },
    { name: 'NOMAD', hue: 42 }, { name: 'JACKAL', hue: 330 }, { name: 'DUSTOFF', hue: 190 }
  ];

  let entries = [];
  let skill = 1;

  function makeEntry(name, hue, isPlayer) {
    return {
      name, hue, isPlayer: !!isPlayer,
      avatar: BZ.assets.avatar(name.split('').reduce((a, c) => a + c.charCodeAt(0), 7), hue),
      kills: 0, score: 0, rate: 0, jitter: Math.random()
    };
  }

  const L = {
    startMatch(difficulty) {
      skill = difficulty || 1;
      entries = [makeEntry('YOU — RANGER', 130, true)];
      ROSTER.forEach((r, i) => {
        const e = makeEntry(r.name, r.hue);
        // skill spread: some bots stronger than player baseline
        e.rate = (0.55 + (i / ROSTER.length) * 0.9) * (0.8 + skill * 0.12) * (0.85 + Math.random() * 0.4);
        entries.push(e);
      });
    },

    tick(dt) {
      for (const e of entries) {
        if (e.isPlayer) continue;
        // average kill every ~14-30s scaled by skill
        const pPerSec = e.rate / 24;
        if (Math.random() < pPerSec * dt) {
          e.kills++;
          e.score += BZ.CONFIG.BALANCE.KILL_SCORE + (Math.random() < .25 ? BZ.CONFIG.BALANCE.HEADSHOT_BONUS : 0);
        }
      }
    },

    player() { return entries.find(e => e.isPlayer); },

    setPlayer(kills, score) {
      const p = this.player();
      if (p) { p.kills = kills; p.score = score; }
    },

    board() {
      const sorted = entries.slice().sort((a, b) => b.score - a.score || b.kills - a.kills);
      sorted.forEach((e, i) => e.rank = i + 1);
      return sorted;
    },

    playerRank() {
      const b = this.board();
      const p = b.find(e => e.isPlayer);
      return p ? p.rank : 0;
    },

    finish() {
      const b = this.board();
      const p = b.find(e => e.isPlayer);
      const result = { rank: p.rank, score: p.score, kills: p.kills, board: b, when: Date.now() };
      BZ.store.data.board = result;
      BZ.store.save();
      return result;
    },

    lastResult() { return BZ.store.data.board; }
  };

  return L;
})();
