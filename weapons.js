/* ============================================================
   BLACKSITE: ZERO — weapons.js
   Weapon definitions, skins, characters, armor, gear catalog.
   All balance values tuned around mission coin rewards.
   nameFa/descFa power the Persian UI (see i18n.js).
   img = relative path (static, works from file:// too).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.WEAPONS = [
  { id: 'm4',    name: 'M4A1 RANGER',  cls: 'ASSAULT RIFLE', dmg: 26, headMult: 2.0, rpm: 640, mag: 30, reserve: 120, spread: 1.5, adsSpread: .35, recoil: .55, range: 90,  reloadT: 2.1, auto: true,  pellets: 1, price: 0,    snd: 'm4',    img: 'assets/img/weapons/m4.png',    desc: 'Standard-issue carbine. Balanced in every engagement range.',
    nameFa: 'M4A1 رنجر', descFa: 'کاربین استاندارد. در همه فاصله‌های درگیری متعادل.' },
  { id: 'p9',    name: 'P9 SIDEARM',   cls: 'PISTOL',        dmg: 22, headMult: 2.2, rpm: 320, mag: 12, reserve: 60,  spread: 1.8, adsSpread: .8,  recoil: .7,  range: 45,  reloadT: 1.5, auto: false, pellets: 1, price: 0,    snd: 'p9',    img: 'assets/img/weapons/p9.png',    desc: 'Reliable last resort. Fast draw, quick reload.',
    nameFa: 'کلت P9', descFa: 'آخرین راهکار قابل‌اعتماد. کشیدن سریع، شارژ سریع.' },
  { id: 'mp5',   name: 'VK-9 SHADOW',  cls: 'SMG',           dmg: 19, headMult: 1.8, rpm: 830, mag: 32, reserve: 160, spread: 2.1, adsSpread: .8,  recoil: .42, range: 55,  reloadT: 1.9, auto: true,  pellets: 1, price: 2200, snd: 'mp5',   img: 'assets/img/weapons/mp5.png',   desc: 'High rate of fire. Dominates close quarters.',
    nameFa: 'مسلسل VK-9 شدو', descFa: 'نرخ آتش بالا. در فاصله نزدیک حاکم میدان است.' },
  { id: 'm870',  name: 'M870 BREACHER',cls: 'SHOTGUN',       dmg: 11, headMult: 1.5, rpm: 70,  mag: 6,  reserve: 36,  spread: 6.5, adsSpread: 4.5, recoil: 1.6, range: 26,  reloadT: 2.6, auto: false, pellets: 8, price: 3400, snd: 'm870',  img: 'assets/img/weapons/m870.png',  desc: 'Eight-pellet devastation under 15 meters.',
    nameFa: 'ساچمه‌زن M870 بریچر', descFa: 'ویرانی هشت‌ساچمه‌ای زیر 15 متر.' },
  { id: 'ak47',  name: 'KR-47 RAVAGER',cls: 'ASSAULT RIFLE', dmg: 34, headMult: 2.0, rpm: 560, mag: 30, reserve: 120, spread: 2.0, adsSpread: .5,  recoil: .9,  range: 95,  reloadT: 2.3, auto: true,  pellets: 1, price: 4200, snd: 'ak47',  img: 'assets/img/weapons/ak47.png',  desc: 'Heavy hitting rifle with aggressive recoil.',
    nameFa: 'تفنگ KR-47 ریویجر', descFa: 'شلیک سنگین با لگد تهاجمی.' },
  { id: 'lr50',  name: 'LR-50 LONGSHOT',cls:'DMR',           dmg: 95, headMult: 2.4, rpm: 52,  mag: 5,  reserve: 30,  spread: 2.8, adsSpread: .05, recoil: 2.2, range: 220, reloadT: 2.9, auto: false, pellets: 1, price: 5600, snd: 'lr50',  img: 'assets/img/weapons/lr50.png',  desc: 'Anti-materiel precision. One shot, one elimination.', scope: true,
    nameFa: 'تیرانداز LR-50 لانگ‌شات', descFa: 'دقت ضدتجهیزات. یک شلیک، یک حذف.' },
  { id: 'm249',  name: 'M249 BASTION', cls: 'LMG',           dmg: 24, headMult: 1.7, rpm: 750, mag: 80, reserve: 160, spread: 3.2, adsSpread: 1.4, recoil: .8,  range: 80,  reloadT: 4.2, auto: true,  pellets: 1, price: 6800, snd: 'm249',  img: 'assets/img/weapons/m249.png',  desc: 'Sustained suppressive fire. Belt-fed wall of lead.',
    nameFa: 'مسلسل سنگین M249 باستیون', descFa: 'آتش سرکوب‌کننده مداوم. دیواری از گلوله.' }
];

BZ.SKINS = [
  { id: 'm4_default',  w: 'm4',   name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'm4_arctic',   w: 'm4',   name: 'ARCTIC OPS', cols: [0xaeb8c2, 0x6d7681, 0x3c444e], price: 900, nameFa: 'عملیات قطبی' },
  { id: 'm4_gold',     w: 'm4',   name: 'GILDED',     cols: [0x8a6d2f, 0x4a3a1a, 0xc9a23a], price: 2600, nameFa: 'طلایی' },
  { id: 'p9_default',  w: 'p9',   name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'p9_chrome',   w: 'p9',   name: 'CHROME',     cols: [0x9aa4ae, 0x2c3138, 0xd7dee6], price: 700, nameFa: 'کروم' },
  { id: 'mp5_default', w: 'mp5',  name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'mp5_crimson', w: 'mp5',  name: 'CRIMSON',    cols: [0x5d2320, 0x2b1210, 0x8a352e], price: 1200, nameFa: 'زرشکی' },
  { id: 'm870_default',w: 'm870', name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'm870_jungle', w: 'm870', name: 'JUNGLE',     cols: [0x37452c, 0x513f22, 0x20291a], price: 1200, nameFa: 'جنگلی' },
  { id: 'ak47_default',w: 'ak47', name: 'FACTORY',    cols: [0x22262b, 0x513f22, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'ak47_red',    w: 'ak47', name: 'RED GUARD',  cols: [0x4a1d1d, 0x6b4a2c, 0x8a2f2a], price: 1500, nameFa: 'گارد سرخ' },
  { id: 'lr50_default',w: 'lr50', name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'lr50_ghost',  w: 'lr50', name: 'GHOST',      cols: [0x3c444e, 0x23262b, 0x6d7681], price: 1800, nameFa: 'روح' },
  { id: 'm249_default',w: 'm249', name: 'FACTORY',    cols: [0x22262b, 0x3a3229, 0x111417], price: 0, nameFa: 'کارخانه‌ای' },
  { id: 'm249_bronze', w: 'm249', name: 'BRONZE AGE', cols: [0x5c4a2c, 0x3a2f1d, 0x8a6d3f], price: 2000, nameFa: 'عصر برنز' }
];

BZ.CHARACTERS = [
  { id: 'op_ranger',  name: 'RANGER',  desc: 'Standard woodland kit.',          price: 0,    img: 'assets/img/operators/op_ranger.png',
    nameFa: 'رنجر', descFa: 'تجهیزات استاندارد جنگلی.' },
  { id: 'op_night',   name: 'NIGHTFALL', desc: 'Low-visibility black ops kit.',  price: 1500, img: 'assets/img/operators/op_night.png',
    nameFa: 'نایتفال', descFa: 'تجهیزات عملیات سیاه با دید کم.' },
  { id: 'op_desert',  name: 'DUNE',    desc: 'Arid theater camouflage.',         price: 1500, img: 'assets/img/operators/op_desert.png',
    nameFa: 'دیون', descFa: 'استتار میدان خشک و بیابانی.' },
  { id: 'op_arctic',  name: 'WHITEOUT', desc: 'Cold-weather operations kit.',    price: 1800, img: 'assets/img/operators/op_arctic.png',
    nameFa: 'وایت‌اوت', descFa: 'تجهیزات عملیات در هوای سرد.' },
  { id: 'op_crimson', name: 'CRIMSON', desc: 'Veteran assault rig. Earned.',     price: 3200, img: 'assets/img/operators/op_crimson.png',
    nameFa: 'کریمسون', descFa: 'تجهیزات حمله کهنه‌سربازان. به‌دست‌آوردنی.' }
];

BZ.ARMOR = [
  { id: 'mk1', name: 'VEST MK.I',  armor: 50,  price: 0,    desc: 'Standard ballistic vest.',
    nameFa: 'جلیقه MK.I', descFa: 'جلیقه ضدگلوله استاندارد.' },
  { id: 'mk2', name: 'VEST MK.II', armor: 75,  price: 1800, desc: 'Reinforced ceramic inserts. +25 armor.',
    nameFa: 'جلیقه MK.II', descFa: 'صفحات سرامیکی تقویت‌شده. 25+ زره.' },
  { id: 'mk3', name: 'VEST MK.III',armor: 100, price: 3600, desc: 'Composite plate carrier. +50 armor.',
    nameFa: 'جلیقه MK.III', descFa: 'حامل صفحات کامپوزیتی. 50+ زره.' },
  { id: 'mk4', name: 'VEST MK.IV', armor: 125, price: 6000, desc: 'Prototype reactive plating. +75 armor.',
    nameFa: 'جلیقه MK.IV', descFa: 'صفحات واکنشی آزمایشی. 75+ زره.' }
];

BZ.GEAR = [
  { id: 'nade1',   name: 'GRENADE POUCH',  price: 900,  desc: '+1 frag grenade capacity.',        req: null,
    nameFa: 'کیف نارنجک', descFa: '1+ ظرفیت نارنجک ترکشی.' },
  { id: 'nade2',   name: 'BANDOLIER',      price: 1800, desc: '+2 frag grenade capacity.',        req: 'nade1',
    nameFa: 'فانسقه', descFa: '2+ ظرفیت نارنجک ترکشی.' },
  { id: 'fastmag', name: 'FAST HANDS',     price: 1400, desc: 'Reload 25% faster.',               req: null,
    nameFa: 'دست‌های سریع', descFa: 'شارژ 25% سریع‌تر.' },
  { id: 'extmag',  name: 'EXTENDED Mags',  price: 1600, desc: '+50% reserve ammunition.',         req: null,
    nameFa: 'خشاب‌های بزرگ', descFa: '50+ مهمات ذخیره.' },
  { id: 'medic',   name: 'FIELD STIM',     price: 2400, desc: 'Regenerate 2 HP/s after 6s without damage.', req: null,
    nameFa: 'مُسکن میدانی', descFa: 'بازیابی 2 جان/ثانیه پس از 6 ثانیه بدون آسیب.' },
  { id: 'plates',  name: 'SPARE PLATES',   price: 2000, desc: 'Begin each life with +25 bonus armor.', req: null,
    nameFa: 'صفحات یدکی', descFa: 'هر جان را با 25+ زره اضافی شروع کنید.' }
];

BZ.SLOTS = [
  { id: 'slot3', name: 'LOADOUT SLOT III', price: 5000, desc: 'Carry a second primary weapon into the field. Cycle with key 3.',
    nameFa: 'شماره سوم تجهیزات', descFa: 'یک سلاح اصلی دوم را به میدان ببرید. با کلید 3 عوض کنید.' }
];

BZ.weapons = {
  get(id) { return BZ.WEAPONS.find(w => w.id === id) || BZ.WEAPONS[0]; },
  skinColors(wid) {
    const skins = BZ.SKINS.filter(s => s.w === wid);
    return skins.length ? skins[0].cols : [0x22262b, 0x3a3229, 0x111417];
  },
  skinById(id) { return BZ.SKINS.find(s => s.id === id); },
  armorOf(id) { return BZ.ARMOR.find(a => a.id === id) || BZ.ARMOR[0]; },

  // Aggregate stat modifiers from owned gear
  modifiers() {
    const gear = (BZ.store.data && BZ.store.data.owned.gear) || [];
    return {
      grenadeCap: 3 + (gear.includes('nade1') ? 1 : 0) + (gear.includes('nade2') ? 2 : 0),
      reloadMult: gear.includes('fastmag') ? .75 : 1,
      reserveMult: gear.includes('extmag') ? 1.5 : 1,
      regen: gear.includes('medic') ? 2 : 0,
      bonusArmor: gear.includes('plates') ? 25 : 0,
      slot3: (BZ.store.data && BZ.store.data.owned.slots >= 3)
    };
  }
};
