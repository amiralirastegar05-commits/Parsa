/* ============================================================
   BLACKSITE: ZERO — missions.js
   Campaign: 6 missions + endless survival (id 99).
   Completing one unlocks the next. Progress saved automatically.
   ============================================================ */
window.BZ = window.BZ || {};

BZ.MISSIONS = [
  {
    id: 1, code: 'OPERATION NIGHTFALL', name: 'PERIMETER BREACH',
    briefing: 'Infiltrate the BLACKSITE outer compound. Hostile patrols are light but alert. Eliminate all opposition, then reach the extraction beacon.',
    objective: 'Eliminate all hostiles',
    extraction: 'Reach the extraction point',
    waves: [4, 5], enemyHP: 70, enemyDmg: 8, enemyAcc: .32, enemySpeed: 3.2,
    timeLimit: 0, reward: 1200, rain: .4, pickups: 2,
    fa: {
      code: 'عملیات شب‌گرد', name: 'نفوذ به حصار',
      briefing: 'به محوطه بیرونی بلک‌سایت نفوذ کنید. گشت‌های دشمن سبک اما هوشیارند. همه مخالفان را از پا درآورید، سپس به چراغ خروج برسید.',
      objective: 'همه دشمنان را از پا درآورید',
      extraction: 'به نقطه خروج برسید'
    }
  },
  {
    id: 2, code: 'OPERATION BLACKOUT', name: 'SIGNAL DARK',
    briefing: 'The dish array coordinates hostile strikes. Sweep the facility grounds and neutralize the reinforced garrison guarding it.',
    objective: 'Purge the dish garrison',
    extraction: 'Exfil at the north gate',
    waves: [5, 6, 5], enemyHP: 85, enemyDmg: 10, enemyAcc: .38, enemySpeed: 3.5,
    timeLimit: 0, reward: 1700, rain: .7, pickups: 3,
    fa: {
      code: 'عملیات خاموشی', name: 'سیگنال تاریک',
      briefing: 'آرایه دیش، ضربات دشمن را هماهنگ می‌کند. محوطه مرکز را جارو کنید و پادگان تقویت‌شده محافظ آن را خنثی کنید.',
      objective: 'پادگان دیش را پاک‌سازی کنید',
      extraction: 'خروج از دروازه شمالی'
    }
  },
  {
    id: 3, code: 'OPERATION EMBER', name: 'BURNING YARD',
    briefing: 'A fuel convoy is burning in the motor pool. Enemy QRF inbound. Hold your nerve, clear the yard, extract before the area is overrun.',
    objective: 'Clear the motor pool',
    extraction: 'Exfil — 6:00 window',
    waves: [6, 6, 7], enemyHP: 100, enemyDmg: 12, enemyAcc: .44, enemySpeed: 3.8,
    timeLimit: 360, reward: 2300, rain: .3, pickups: 3,
    fa: {
      code: 'عملیات شعله', name: 'حیاط سوزان',
      briefing: 'یک کاروان سوخت در پارکینگ خودروها می‌سوزد. نیروی کمکی سریع دشمن در راه است. مقاومت کنید، حیاط را پاک کنید و قبل از سقوط منطقه خارج شوید.',
      objective: 'پارکینگ را پاک‌سازی کنید',
      extraction: 'خروج — پنجره ۶ دقیقه‌ای'
    }
  },
  {
    id: 4, code: 'OPERATION STORMLINE', name: 'THE LONG RAIN',
    briefing: 'Storm front closing. Visibility minimal. Elite sentries patrol in pairs with improved armor. Weapons free — clear the compound.',
    objective: 'Neutralize elite sentries',
    extraction: 'Exfil — 5:30 window',
    waves: [6, 7, 8], enemyHP: 120, enemyDmg: 14, enemyAcc: .5, enemySpeed: 4.0,
    timeLimit: 330, reward: 3000, rain: 1, pickups: 4,
    fa: {
      code: 'عملیات خط طوفان', name: 'باران طولانی',
      briefing: 'جبهه طوفان در حال نزدیک شدن است. دید به حداقل رسیده. نگهبانان نخبه با زره بهتر جفت‌جفت گشت می‌زنند. سلاح آزاد — محوطه را پاک کنید.',
      objective: 'نگهبانان نخبه را خنثی کنید',
      extraction: 'خروج — پنجره ۵:۳۰'
    }
  },
  {
    id: 5, code: 'OPERATION VOIDWALKER', name: 'ZERO HOUR',
    briefing: 'The blackout protocol has begun. Hostile veterans hold the HQ block with overwatch positions. Expect coordinated counterattacks.',
    objective: 'Break the HQ defense',
    extraction: 'Exfil — 5:00 window',
    waves: [7, 8, 9], enemyHP: 140, enemyDmg: 16, enemyAcc: .56, enemySpeed: 4.2,
    timeLimit: 300, reward: 3800, rain: .8, pickups: 4,
    fa: {
      code: 'عملیات ره‌گذر خلأ', name: 'ساعت صفر',
      briefing: 'پروتکل خاموشی آغاز شده است. کهنه‌سربازان دشمن بلوک ستاد را با موقعیت‌های دیده‌بانی نگه داشته‌اند. انتظار ضدحمله‌های هماهنگ را داشته باشید.',
      objective: 'دفاع ستاد را بشکنید',
      extraction: 'خروج — پنجره ۵:۰۰'
    }
  },
  {
    id: 6, code: 'OPERATION BLACKSITE ZERO', name: 'FINAL EXTRACTION',
    briefing: 'This is it. Everything the enemy has left is converging on this facility. Survive the onslaught, reach the beacon, and burn the site to memory. Good hunting, operative.',
    objective: 'Survive the onslaught',
    extraction: 'Final exfil — 4:30 window',
    waves: [8, 9, 10], enemyHP: 160, enemyDmg: 19, enemyAcc: .62, enemySpeed: 4.5,
    timeLimit: 270, reward: 5000, rain: 1, pickups: 5,
    fa: {
      code: 'عملیات بلک‌سایت زیرو', name: 'خروج نهایی',
      briefing: 'همین است. هرچه از دشمن مانده به این مجموعه می‌آید. این حمله را تحمل کنید، به چراغ برسید و این پایگاه را در حافظه بسوزانید. شکار موفق، نیرو.',
      objective: 'از حمله جان سالم به در ببرید',
      extraction: 'خروج نهایی — پنجره ۴:۳۰'
    }
  },
  {
    /* endless survival — excluded from campaign list, shown as its own card */
    id: 99, endless: true,
    code: 'OPERATION INFINITY', name: 'SURVIVAL',
    briefing: 'Endless hostile waves with escalating strength. No extraction, no mercy — only your record matters. How long can you hold the line?',
    objective: 'Survive the endless waves', extraction: '—',
    waves: [], enemyHP: 70, enemyDmg: 8, enemyAcc: .32, enemySpeed: 3.2,
    timeLimit: 0, reward: 0, rain: .6, pickups: 4,
    fa: {
      code: 'عملیات بی‌نهایت', name: 'بقا',
      briefing: 'موج‌های بی‌پایان دشمن با قدرت فزاینده. نه خروجی، نه رحمت — فقط رکورد شما اهمیت دارد. تا کی می‌توانید خط را نگه دارید؟',
      objective: 'از موج‌های بی‌پایان جان سالم به در ببرید', extraction: '—'
    }
  }
];

BZ.missions = {
  list() {
    const unlocked = BZ.store.data.unlockedMission;
    return BZ.MISSIONS.filter(m => !m.endless).map(m => Object.assign({ locked: m.id > unlocked }, m));
  },
  endless() { return BZ.MISSIONS.find(m => m.endless); },
  get(id) { return BZ.MISSIONS.find(m => m.id === id) || BZ.MISSIONS[0]; },
  isUnlocked(id) { const m = this.get(id); return m.endless ? true : id <= BZ.store.data.unlockedMission; },
  complete(id) {
    const m = this.get(id);
    if (m.endless) return false;
    const d = BZ.store.data;
    const last = BZ.MISSIONS.reduce((a, x) => (!x.endless && x.id > a) ? x.id : a, 0);
    let unlockedNew = false;
    if (id >= d.unlockedMission && id < last) {
      d.unlockedMission = id + 1;
      unlockedNew = true;
    }
    BZ.store.save();
    return unlockedNew;
  }
};
