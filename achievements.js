/* ============================================================
   BLACKSITE: ZERO — achievements.js
   Persistent achievement unlocks (localStorage via BZ.store).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.ach = (function () {
  const A = {};

  A.defs = [
    { id: 'first_blood', icon: '🩸', name: 'FIRST BLOOD', desc: 'Eliminate your first hostile.',
      nameFa: 'اولین خون', descFa: 'اولین دشمن خود را از پا درآورید.' },
    { id: 'deadeye', icon: '🎯', name: 'DEAD EYE', desc: 'Score 10 headshots.',
      nameFa: 'تیرانداز ماهر', descFa: '10 هدشات ثبت کنید.' },
    { id: 'rampage', icon: '💀', name: 'RAMPAGE', desc: '25 eliminations in a single operation.',
      nameFa: 'قتل‌عام', descFa: 'در یک عملیات 25 کشتار انجام دهید.' },
    { id: 'grenadier', icon: '💣', name: 'GRENADIER', desc: '5 grenade eliminations.',
      nameFa: 'نارنجک‌انداز', descFa: '5 کشتن با نارنجک ثبت کنید.' },
    { id: 'ghost', icon: '👻', name: 'GHOST', desc: 'Complete an operation without dying.',
      nameFa: 'روح', descFa: 'یک مأموریت را بدون مرگ کامل کنید.' },
    { id: 'survivor', icon: '🛡️', name: 'SURVIVOR', desc: 'Reach wave 10 in Survival mode.',
      nameFa: 'بازمانده', descFa: 'در حالت بقا به موج 10 برسید.' },
    { id: 'collector', icon: '🔫', name: 'COLLECTOR', desc: 'Own 5 different weapons.',
      nameFa: 'مجموعه‌دار', descFa: '5 سلاح مختلف داشته باشید.' },
    { id: 'legend', icon: '⭐', name: 'LEGEND', desc: 'Complete the whole campaign.',
      nameFa: 'افسانه', descFa: 'کل کمپین را کامل کنید.' }
  ];

  function bag() {
    const d = BZ.store.data;
    if (!d.achievements) d.achievements = {};
    return d.achievements;
  }

  A.has = (id) => !!bag()[id];

  A.unlock = function (id) {
    if (A.has(id)) return false;
    const def = A.defs.find(x => x.id === id);
    if (!def) return false;
    bag()[id] = Date.now();
    BZ.store.save();
    const name = BZ.i18n.lang === 'fa' ? def.nameFa : def.name;
    if (BZ.ui && BZ.ui.toast) {
      BZ.ui.toast('🏅 ' + BZ.i18n.t('toast.ach', { name }), 'ok');
    }
    if (BZ.audio) { try { BZ.audio.objective(); } catch (e) { } }
    return true;
  };

  /* called after purchases / on load */
  A.checkOwned = function () {
    const d = BZ.store.data;
    if (d.owned.weapons.length >= 5) A.unlock('collector');
  };

  A.unlockedCount = function () { return A.defs.filter(x => A.has(x.id)).length; };

  return A;
})();
