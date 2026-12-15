/* ============================================================
   BLACKSITE: ZERO — missions.js
   Campaign: 6 missions. Completing one unlocks the next.
   Progress saved automatically.
   ============================================================ */
window.BZ = window.BZ || {};

BZ.MISSIONS = [
  {
    id: 1, code: 'OPERATION NIGHTFALL', name: 'PERIMETER BREACH',
    briefing: 'Infiltrate the BLACKSITE outer compound. Hostile patrols are light but alert. Eliminate all opposition, then reach the extraction beacon.',
    objective: 'Eliminate all hostiles',
    extraction: 'Reach the extraction point',
    waves: [4, 5], enemyHP: 70, enemyDmg: 8, enemyAcc: .32, enemySpeed: 3.2,
    timeLimit: 0, reward: 1200, rain: .4, pickups: 2
  },
  {
    id: 2, code: 'OPERATION BLACKOUT', name: 'SIGNAL DARK',
    briefing: 'The dish array coordinates hostile strikes. Sweep the facility grounds and neutralize the reinforced garrison guarding it.',
    objective: 'Purge the dish garrison',
    extraction: 'Exfil at the north gate',
    waves: [5, 6, 5], enemyHP: 85, enemyDmg: 10, enemyAcc: .38, enemySpeed: 3.5,
    timeLimit: 0, reward: 1700, rain: .7, pickups: 3
  },
  {
    id: 3, code: 'OPERATION EMBER', name: 'BURNING YARD',
    briefing: 'A fuel convoy is burning in the motor pool. Enemy QRF inbound. Hold your nerve, clear the yard, extract before the area is overrun.',
    objective: 'Clear the motor pool',
    extraction: 'Exfil — 6:00 window',
    waves: [6, 6, 7], enemyHP: 100, enemyDmg: 12, enemyAcc: .44, enemySpeed: 3.8,
    timeLimit: 360, reward: 2300, rain: .3, pickups: 3
  },
  {
    id: 4, code: 'OPERATION STORMLINE', name: 'THE LONG RAIN',
    briefing: 'Storm front closing. Visibility minimal. Elite sentries patrol in pairs with improved armor. Weapons free — clear the compound.',
    objective: 'Neutralize elite sentries',
    extraction: 'Exfil — 5:30 window',
    waves: [6, 7, 8], enemyHP: 120, enemyDmg: 14, enemyAcc: .5, enemySpeed: 4.0,
    timeLimit: 330, reward: 3000, rain: 1, pickups: 4
  },
  {
    id: 5, code: 'OPERATION VOIDWALKER', name: 'ZERO HOUR',
    briefing: 'The blackout protocol has begun. Hostile veterans hold the HQ block with overwatch positions. Expect coordinated counterattacks.',
    objective: 'Break the HQ defense',
    extraction: 'Exfil — 5:00 window',
    waves: [7, 8, 9], enemyHP: 140, enemyDmg: 16, enemyAcc: .56, enemySpeed: 4.2,
    timeLimit: 300, reward: 3800, rain: .8, pickups: 4
  },
  {
    id: 6, code: 'OPERATION BLACKSITE ZERO', name: 'FINAL EXTRACTION',
    briefing: 'This is it. Everything the enemy has left is converging on this facility. Survive the onslaught, reach the beacon, and burn the site to memory. Good hunting, operative.',
    objective: 'Survive the onslaught',
    extraction: 'Final exfil — 4:30 window',
    waves: [8, 9, 10], enemyHP: 160, enemyDmg: 19, enemyAcc: .62, enemySpeed: 4.5,
    timeLimit: 270, reward: 5000, rain: 1, pickups: 5
  }
];

BZ.missions = {
  list() {
    const unlocked = BZ.store.data.unlockedMission;
    return BZ.MISSIONS.map(m => Object.assign({ locked: m.id > unlocked }, m));
  },
  get(id) { return BZ.MISSIONS.find(m => m.id === id) || BZ.MISSIONS[0]; },
  isUnlocked(id) { return id <= BZ.store.data.unlockedMission; },
  complete(id) {
    const d = BZ.store.data;
    let unlockedNew = false;
    if (id >= d.unlockedMission && id < BZ.MISSIONS.length) {
      d.unlockedMission = id + 1;
      unlockedNew = true;
    }
    BZ.store.save();
    return unlockedNew;
  }
};
