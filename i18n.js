/* ============================================================
   BLACKSITE: ZERO — i18n.js
   Persian / English localization. Language persists in
   BZ.store.data.settings.language ('fa' | 'en').
   Static DOM strings use data-i18n keys; dynamic strings call
   BZ.i18n.t(key, vars).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.i18n = (function () {
  const I = {};

  const STR = {
    en: {
      /* loading */
      'load.s1': 'ESTABLISHING UPLINK…', 'load.s2': 'CALIBRATING OPTICS…',
      'load.s3': 'BUILDING THEATER…', 'load.s4': 'ARMING SYSTEMS…',
      'load.s5': 'DEPLOYING UI…', 'load.s6': 'READY',
      /* menu */
      'menu.tag': 'TACTICAL OPERATIONS // NIGHT THEATER',
      'menu.foot': 'OFFLINE OPS NETWORK — SIMULATED THEATER',
      'btn.deploy': 'DEPLOY', 'btn.armory': 'ARMORY', 'btn.rankings': 'RANKINGS',
      'btn.settings': 'SETTINGS', 'btn.endless': 'SURVIVAL MODE',
      'btn.back': '◄ BACK', 'btn.abort': '◄ ABORT', 'btn.retry': 'RETRY',
      'btn.resume': 'RESUME', 'btn.replay': 'REPLAY', 'btn.continue': 'CONTINUE',
      'stat.funds': 'FUNDS', 'stat.campaign': 'CAMPAIGN', 'stat.elims': 'ELIMINATIONS',
      'stat.best': 'BEST SCORE', 'stat.bestwave': 'SURVIVAL BEST',
      /* missions / briefing */
      'missions.title': 'MISSION SELECT', 'mission': 'MISSION',
      'brief.reward': 'REWARD', 'brief.obj': 'OBJECTIVE', 'brief.exfil': 'EXFIL',
      'brief.hostiles': 'HOSTILES', 'brief.loadout': 'LOADOUT', 'brief.start': 'START MISSION',
      'st.locked': 'LOCKED', 'st.done': 'COMPLETE ✓', 'st.open': 'AVAILABLE',
      'hostiles': 'HOSTILES', 'waves': 'WAVES', 'wave': 'WAVE', 'timed': 'TIMED', 'nolimit': 'NO LIMIT',
      'wavesSummary': '{n} HOSTILES IN {w} WAVES', 'objLeft': '{obj}  ·  {n} LEFT',
      'survive': 'SURVIVE THE WAVES',
      /* armory */
      'armory.title': 'ARMORY',
      'tab.weapons': 'WEAPONS', 'tab.skins': 'SKINS', 'tab.characters': 'OPERATORS',
      'tab.armor': 'ARMOR', 'tab.gear': 'EQUIPMENT', 'tab.slots': 'INVENTORY',
      's.dmg': 'DMG', 's.rpm': 'RPM', 's.mag': 'MAG', 's.rng': 'RNG',
      'owned': 'OWNED', 'equip': 'EQUIP', 'equipped': 'EQUIPPED', 'active': 'ACTIVE',
      'apply': 'APPLY', 'applied': 'APPLIED', 'free': 'FREE', 'inuse': 'IN USE',
      'assign': 'ASSIGN', 'surpassed': 'SURPASSED',
      'skin.finish': '{weapon} FINISH', 'op.kit': 'OPERATOR KIT',
      'armor.tier': 'PROTECTION TIER', 'armor': 'ARMOR',
      'gear.class': 'FIELD EQUIPMENT', 'gear.req': 'REQUIRES {name}',
      'slots.class': 'INVENTORY EXPANSION',
      'loadout': 'ACTIVE LOADOUT:', 'frags': 'FRAGS',
      /* leaderboard */
      'lb.title': 'THEATER RANKINGS', 'lb.sim': 'SIMULATED OPS NETWORK',
      'lb.last': 'LAST OPERATION', 'lb.career': 'SERVICE RECORD',
      'lb.empty': 'NO OPERATIONS ON RECORD.<br>DEPLOY TO ESTABLISH STANDING.',
      'career.kills': 'ELIMINATIONS', 'career.deaths': 'DEATHS', 'career.kd': 'K/D RATIO',
      'career.acc': 'ACCURACY', 'career.ops': 'OPERATIONS', 'career.best': 'BEST SCORE',
      'career.rank': 'BEST RANK', 'career.coins': 'COINS EARNED',
      'eli': 'ELI', 'you': 'YOU — RANGER',
      /* achievements */
      'ach.title': 'ACHIEVEMENTS', 'ach.locked': 'LOCKED',
      /* settings */
      'set.title': 'SETTINGS', 'set.interface': 'INTERFACE', 'set.lang': 'LANGUAGE',
      'set.graphics': 'GRAPHICS', 'set.quality': 'QUALITY',
      'q.low': 'LOW', 'q.medium': 'MEDIUM', 'q.high': 'HIGH', 'q.ultra': 'ULTRA',
      'set.fov': 'FIELD OF VIEW', 'set.controls': 'CONTROLS', 'set.sens': 'SENSITIVITY',
      'set.time': 'THEATER TIME', 'time.night': 'NIGHT', 'time.day': 'DAY',
      'set.invert': 'INVERT Y-AXIS', 'set.hints': 'SHOW HINTS',
      'set.audio': 'AUDIO', 'set.master': 'MASTER', 'set.music': 'MUSIC',
      'set.sfx': 'EFFECTS', 'set.amb': 'AMBIENCE',
      'set.data': 'DATA', 'set.wipe': 'RESET ALL PROGRESS',
      'set.wipeConfirm': 'Reset ALL progress, purchases and records?',
      /* HUD */
      'hud.obj': 'MAIN OBJECTIVE:', 'hud.reload': 'RELOADING…',
      'hud.interact': 'PRESS E — EXFILTRATE', 'hud.score': 'SCORE',
      'hint.kb': 'WASD MOVE · SHIFT SPRINT · R RELOAD · HOLD G — TRAJECTORY · TAB RANKINGS',
      'hint.touch': 'LEFT STICK — MOVE · DRAG — AIM · HOLD FIRE',
      'waveBanner': 'WAVE {a} / {b}', 'exfilEnabled': 'EXFIL ENABLED',
      'interact.exfil': 'EXFILTRATING…', 'interact.hold': 'HOLD POSITION — EXFILTRATING',
      'feed.headshot': 'HEADSHOT — ', 'feed.kill': 'ELIMINATED — ', 'feed.hostile': 'HOSTILE',
      'feed.dressing': '+35 FIELD DRESSING', 'feed.plate': '+25 ARMOR PLATE',
      'feed.exfil': 'EXFIL BEACON ACTIVE — MOVE TO THE PAD',
      /* dialogs */
      'pause.title': 'OPERATION PAUSED', 'pause.settings': 'SETTINGS',
      'pause.restart': 'RESTART MISSION', 'pause.abort': 'ABORT TO MENU',
      'death.title': 'OPERATIVE DOWN', 'death.respawn': 'RESPAWN',
      'death.cost': '−150 SCORE', 'death.abort': 'ABORT MISSION',
      'results.title': 'MISSION COMPLETE',
      'results.rank': 'FINAL RANK  #{rank} OF {n} OPERATIVES',
      'results.unlock': '▸ NEW OPERATION UNLOCKED: {name}',
      'results.all': '▸ CAMPAIGN COMPLETE — ALL OPERATIONS CLEARED',
      'rw.mission': 'MISSION', 'rw.kills': 'ELIMINATIONS', 'rw.acc': 'ACCURACY',
      'rw.rank': 'RANK BONUS', 'rw.total': 'TOTAL',
      'fail.title': 'MISSION FAILED', 'fail.default': 'The exfil window has closed.',
      'fail.overrun': 'The exfil window has closed. The site is overrun.',
      'dstat.elims': 'ELIMINATIONS', 'dstat.score': 'SCORE', 'dstat.time': 'TIME',
      'dstat.acc': 'ACCURACY', 'dstat.headshots': 'HEADSHOTS', 'dstat.wave': 'WAVE',
      'dstat.deaths': 'DEATHS', 'dstat.final': 'FINAL SCORE',
      /* toasts */
      'toast.graphics': 'GRAPHICS: {v}', 'toast.wipe': 'ALL DATA RESET',
      'toast.acquire': '{name} ACQUIRED', 'toast.skinApplied': '{skin} APPLIED TO {weapon}',
      'toast.recruit': '{name} RECRUITED', 'toast.fit': '{name} FITTED',
      'toast.issue': '{name} ISSUED', 'toast.slot3': 'LOADOUT SLOT III UNLOCKED',
      'toast.noSpare': 'NO SPARE PRIMARY OWNED — BUY ONE FIRST',
      'toast.equip': '{name} → {slot}', 'toast.redeploy': 'REDEPLOYED — SCORE PENALTY APPLIED',
      'toast.flashOn': 'FLASHLIGHT ON', 'toast.flashOff': 'FLASHLIGHT OFF',
      'toast.ach': 'ACHIEVEMENT UNLOCKED — {name}',
      'slot.primary': 'PRIMARY', 'slot.secondary': 'SECONDARY', 'slot.extra': 'SLOT III',
      /* inventory reasons */
      'reason.already_owned': 'ALREADY OWNED', 'reason.funds': 'INSUFFICIENT FUNDS',
      'reason.unknown': 'UNKNOWN ITEM', 'reason.weapon_req': 'WEAPON REQUIRED',
      'reason.equipped': 'ALREADY EQUIPPED', 'reason.lower_tier': 'LOWER TIER',
      'reason.requires': 'REQUIRES {name}'
    },
    fa: {
      /* loading */
      'load.s1': 'در حال برقراری ارتباط…', 'load.s2': 'تنظیم اپتیک…',
      'load.s3': 'ساخت میدان نبرد…', 'load.s4': 'آماده‌سازی سلاح‌ها…',
      'load.s5': 'بارگذاری رابط…', 'load.s6': 'آماده',
      /* menu */
      'menu.tag': 'عملیات تاکتیکی // میدان نبرد شبانه',
      'menu.foot': 'شبکه عملیات آفلاین — میدان شبیه‌سازی‌شده',
      'btn.deploy': 'شروع عملیات', 'btn.armory': 'تسلیحات', 'btn.rankings': 'رتبه‌بندی',
      'btn.settings': 'تنظیمات', 'btn.endless': 'حالت بقا',
      'btn.back': 'بازگشت ►', 'btn.abort': 'انصراف ►', 'btn.retry': 'تلاش دوباره',
      'btn.resume': 'ادامه', 'btn.replay': 'تکرار', 'btn.continue': 'ادامه',
      'stat.funds': 'بودجه', 'stat.campaign': 'کمپین', 'stat.elims': 'کشتارها',
      'stat.best': 'بهترین امتیاز', 'stat.bestwave': 'بهترین موج بقا',
      /* missions / briefing */
      'missions.title': 'انتخاب مأموریت', 'mission': 'مأموریت',
      'brief.reward': 'پاداش', 'brief.obj': 'هدف', 'brief.exfil': 'خروج',
      'brief.hostiles': 'دشمنان', 'brief.loadout': 'تجهیزات', 'brief.start': 'شروع مأموریت',
      'st.locked': 'قفل‌شده', 'st.done': 'کامل ✓', 'st.open': 'در دسترس',
      'hostiles': 'دشمنان', 'waves': 'موج‌ها', 'wave': 'موج', 'timed': 'زمان‌دار', 'nolimit': 'بدون محدودیت',
      'wavesSummary': '{n} دشمن در {w} موج', 'objLeft': '{obj}  ·  {n} باقی‌مانده',
      'survive': 'زنده بمانید',
      /* armory */
      'armory.title': 'تسلیحات',
      'tab.weapons': 'سلاح‌ها', 'tab.skins': 'پوسته‌ها', 'tab.characters': 'نیروها',
      'tab.armor': 'زره', 'tab.gear': 'تجهیزات', 'tab.slots': 'انبار',
      's.dmg': 'آسیب', 's.rpm': 'شلیک/دقیقه', 's.mag': 'خشاب', 's.rng': 'برد',
      'owned': 'خریداری‌شده', 'equip': 'استفاده', 'equipped': 'فعال', 'active': 'فعال',
      'apply': 'اعمال', 'applied': 'اعمال‌شده', 'free': 'رایگان', 'inuse': 'در حال استفاده',
      'assign': 'تخصیص', 'surpassed': 'پشت‌سر گذاشته‌شده',
      'skin.finish': 'پوشش {weapon}', 'op.kit': 'تجهیزات نیروی ویژه',
      'armor.tier': 'سطح محافظت', 'armor': 'زره',
      'gear.class': 'تجهیزات میدانی', 'gear.req': 'نیازمند: {name}',
      'slots.class': 'گسترش انبار',
      'loadout': 'تجهیزات فعال:', 'frags': 'نارنجک',
      /* leaderboard */
      'lb.title': 'رتبه‌بندی میدان', 'lb.sim': 'شبکه شبیه‌سازی‌شده',
      'lb.last': 'آخرین عملیات', 'lb.career': 'کارنامه خدمت',
      'lb.empty': 'هنوز عملیاتی ثبت نشده است.<br>برای ثبت رکورد وارد میدان شوید.',
      'career.kills': 'کشتارها', 'career.deaths': 'مرگ‌ها', 'career.kd': 'نسبت ک/م',
      'career.acc': 'دقت', 'career.ops': 'عملیات‌ها', 'career.best': 'بهترین امتیاز',
      'career.rank': 'بهترین رتبه', 'career.coins': 'سکه به‌دست‌آمده',
      'eli': 'حذف', 'you': 'شما — رنجر',
      /* achievements */
      'ach.title': 'دستاوردها', 'ach.locked': 'قفل‌شده',
      /* settings */
      'set.title': 'تنظیمات', 'set.interface': 'رابط کاربری', 'set.lang': 'زبان',
      'set.graphics': 'گرافیک', 'set.quality': 'کیفیت',
      'q.low': 'ضعیف', 'q.medium': 'متوسط', 'q.high': 'بالا', 'q.ultra': 'فوق‌العاده',
      'set.fov': 'میدان دید', 'set.controls': 'کنترل‌ها', 'set.sens': 'حساسیت',
      'set.time': 'زمان میدان', 'time.night': 'شب', 'time.day': 'روز',
      'set.invert': 'معکوس کردن محور عمودی', 'set.hints': 'نمایش راهنما',
      'set.audio': 'صدا', 'set.master': 'صدای اصلی', 'set.music': 'موسیقی',
      'set.sfx': 'جلوه‌ها', 'set.amb': 'محیط',
      'set.data': 'داده‌ها', 'set.wipe': 'پاک کردن همه پیشرفت‌ها',
      'set.wipeConfirm': 'همه پیشرفت‌ها، خریدها و رکوردها پاک شود؟',
      /* HUD */
      'hud.obj': 'هدف اصلی:', 'hud.reload': 'در حال شارژ…',
      'hud.interact': 'دکمه E — خروج از میدان', 'hud.score': 'امتیاز',
      'hint.kb': 'WASD حرکت · Shift دویدن · R شارژ · نگه‌داشتن G — مسیر پرتاب · Tab رتبه‌بندی',
      'hint.touch': 'استیک چپ — حرکت · کشیدن — نشانه‌روی · نگه‌داشتن — شلیک',
      'waveBanner': 'موج {a} / {b}', 'exfilEnabled': 'خروج فعال شد',
      'interact.exfil': 'در حال خروج…', 'interact.hold': 'در محل بمانید — در حال خروج',
      'feed.headshot': 'هدشات — ', 'feed.kill': 'حذف — ', 'feed.hostile': 'دشمن',
      'feed.dressing': '+35 جعبه کمک‌های اولیه', 'feed.plate': '+25 صفحه زره',
      'feed.exfil': 'چراغ خروج فعال شد — به سکوی خروج بروید',
      /* dialogs */
      'pause.title': 'عملیات متوقف شد', 'pause.settings': 'تنظیمات',
      'pause.restart': 'شروع دوباره مأموریت', 'pause.abort': 'بازگشت به منو',
      'death.title': 'نیروی شما از پا درآمد', 'death.respawn': 'بازگشت به نبرد',
      'death.cost': '−150 امتیاز', 'death.abort': 'لغو مأموریت',
      'results.title': 'مأموریت با موفقیت انجام شد',
      'results.rank': 'رتبه نهایی  #{rank} از {n} نیرو',
      'results.unlock': '▸ عملیات جدید باز شد: {name}',
      'results.all': '▸ کمپین کامل شد — همه عملیات‌ها انجام شد',
      'rw.mission': 'مأموریت', 'rw.kills': 'کشتارها', 'rw.acc': 'دقت',
      'rw.rank': 'پاداش رتبه', 'rw.total': 'مجموع',
      'fail.title': 'مأموریت ناموفق', 'fail.default': 'پنجره خروج بسته شد.',
      'fail.overrun': 'پنجره خروج بسته شد. میدان به‌طور کامل سقوط کرد.',
      'dstat.elims': 'کشتارها', 'dstat.score': 'امتیاز', 'dstat.time': 'زمان',
      'dstat.acc': 'دقت', 'dstat.headshots': 'هدشات', 'dstat.wave': 'موج',
      'dstat.deaths': 'مرگ‌ها', 'dstat.final': 'امتیاز نهایی',
      /* toasts */
      'toast.graphics': 'گرافیک: {v}', 'toast.wipe': 'همه داده‌ها پاک شد',
      'toast.acquire': '{name} خریداری شد', 'toast.skinApplied': '{skin} روی {weapon} اعمال شد',
      'toast.recruit': '{name} استخدام شد', 'toast.fit': '{name} نصب شد',
      'toast.issue': '{name} صادر شد', 'toast.slot3': 'شماره سوم تجهیزات باز شد',
      'toast.noSpare': 'هیچ سلاح اصلی اضافی ندارید — اول یکی بخرید',
      'toast.equip': '{name} → {slot}', 'toast.redeploy': 'دوباره مستقر شدید — جریمه امتیاز اعمال شد',
      'toast.flashOn': 'چراغ قوه روشن شد', 'toast.flashOff': 'چراغ قوه خاموش شد',
      'toast.ach': 'دستاورد باز شد: {name}',
      'slot.primary': 'سلاح اصلی', 'slot.secondary': 'سلاح فرعی', 'slot.extra': 'شماره ۳',
      /* inventory reasons */
      'reason.already_owned': 'قبلاً خریداری شده', 'reason.funds': 'بودجه ناکافی',
      'reason.unknown': 'آیتم ناشناخته', 'reason.weapon_req': 'ابتدا سلاح مورد نیاز را بخرید',
      'reason.equipped': 'در حال حاضر فعال است', 'reason.lower_tier': 'سطح پایین‌تر',
      'reason.requires': 'نیازمند: {name}'
    }
  };

  I.lang = 'fa';

  I.t = function (key, vars) {
    const dict = STR[I.lang] || STR.en;
    let s = dict[key];
    if (s === undefined) s = STR.en[key];
    if (s === undefined) return key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  };

  /* localized field of a catalog item ({name, nameFa, desc, descFa}) */
  I.item = (o) => (o ? (I.lang === 'fa' && o.nameFa ? o.nameFa : o.name) : '');
  I.desc = (o) => (o ? (I.lang === 'fa' && o.descFa ? o.descFa : o.desc) : '');

  const CLS_FA = {
    'ASSAULT RIFLE': 'تفنگ حمله‌ای', 'PISTOL': 'کلت', 'SMG': 'مسلسل',
    'SHOTGUN': 'ساچمه‌زن', 'DMR': 'تیرانداز دقیق', 'LMG': 'مسلسل سنگین'
  };
  I.cls = (c) => (I.lang === 'fa' ? (CLS_FA[c] || c) : c);

  /* mission fields live under mission.fa = {code,name,briefing,objective,extraction} */
  I.mf = function (m, field) {
    if (I.lang === 'fa' && m && m.fa && m.fa[field] !== undefined) return m.fa[field];
    return m ? m[field] : '';
  };

  /* inventory failure codes → text */
  I.reason = function (code, extra) {
    const key = 'reason.' + String(code || 'unknown').toLowerCase();
    return I.t(key, { name: extra || '' });
  };

  I.applyStatic = function () {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const v = I.t(el.getAttribute('data-i18n'));
      if (el.innerHTML !== v) el.innerHTML = v;
    });
    document.title = I.lang === 'fa'
      ? 'بلک‌سایت: زیرو — شوتر تاکتیکی'
      : 'BLACKSITE: ZERO — Tactical FPS';
  };

  I.setLang = function (l, silent) {
    I.lang = (l === 'fa') ? 'fa' : 'en';
    const root = document.documentElement;
    root.lang = I.lang;
    root.dir = I.lang === 'fa' ? 'rtl' : 'ltr';
    try {
      if (BZ.store && BZ.store.data) {
        BZ.store.data.settings.language = I.lang;
        BZ.store.save();
      }
    } catch (e) { /* store not ready yet */ }
    I.applyStatic();
    if (!silent && BZ.ui && BZ.ui.applyLang) BZ.ui.applyLang();
  };

  I.init = function () {
    const saved = (BZ.store && BZ.store.data && BZ.store.data.settings.language) || 'fa';
    I.setLang(saved, true);
  };

  return I;
})();
