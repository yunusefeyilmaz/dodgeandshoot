import { state } from '../core/state.js';
import { ABILITIES } from './abilities.js';
import { PETS } from './pets.js';
import { addPet } from '../systems/player/pets.js';
import { BAL } from './balance.js';
const m = (stat, value, op = 'add', tag) => ({ stat, op, value, tag });
// requires: o kart bu oyunda alınmadan çıkmaz · repeat: tekrar çıkabilir (sıradanlar) · cond: ek koşul · codex: başarılar sekmesinde listelenir
const C = (name, rarity, desc, mods, o = {}) => ({
  name,
  rarity,
  desc,
  codex: 1,
  repeat: rarity === 'common',
  part: { mods },
  ...o,
});
const S = (name, rarity, desc, ability) => ({
  name,
  rarity,
  desc,
  codex: 1,
  kind: 'Skill',
  part: { ability },
});
const scythe = (n, r, speed, dmg, size) => ({
  orbit: {
    n,
    r,
    speed,
    dmg,
    size,
    tags: ['Orbit', 'Scythe'],
    kind: 'scythe',
    pos: [],
    hit: new Map(),
    a: 0,
  },
});
export const CARDS = [
  // Yaygın
  C('Keskin', 'common', '+3 Saldırı Gücü', [m('ad', 3)]),
  C('Büyücü', 'common', '+3 Büyü Gücü', [m('ap', 3)]),
  C('Sağlam', 'common', '+20 maksimum can, +0.2 can/sn', [m('maxHp', 20), m('regen', 0.2)]),
  C('Çevik', 'common', '+8 hareket hızı', [m('speed', 8)]),
  C('Hassas', 'common', '+%3 kritik şansı, +%5 kritik hasarı', [m('critChance', 0.03), m('critDmg', 0.05)]),
  C('Zırhlı', 'common', '+4 zırh, +4 büyü direnci', [m('armor', 4), m('mr', 4)]),
  C('Zihin', 'common', '+3 yetenek hızlandırma', [m('haste', 3)]),
  S(
    'Ateş Topu',
    'uncommon',
    'Yeni yetenek: Ateş Topu (Büyü Gücü ile güçlenir)',
    ABILITIES.fireball,
  ),
  S(
    'Buz Patlaması',
    'uncommon',
    'Yeni yetenek: Buz Patlaması, yavaşlatır (Büyü Gücü)',
    ABILITIES.nova,
  ),
  {
    name: 'Sırt Çantası',
    rarity: 'epic',
    codex: 1,
    desc: '+2 envanter yuvası',
    max: 3,
    apply: () => {
      state.inventory.push(null, null);
    },
  },
  // Yaygın Olmayan
  C('Ateş Ustalığı', 'uncommon', 'Ateş yetenekleri +%25', [
    m('damage', 1.25, 'mul', 'Fire'),
  ]),
  C('Aşırı Yük', 'uncommon', 'Tüm hasar +%10', [m('damage', 1.1, 'mul')]),
  C('Şanslı Tılsım', 'rare', '+3 Şans', [m('luck', 3)], {
    repeat: true,
    max: 6,
  }),
  C('Delici Mermiler', 'uncommon', 'Tüm mermiler +1 düşman deler', [
    m('pierce', 1, 'add', 'Projectile'),
  ]),
  C('Seri El', 'uncommon', 'Silah saldırı hızı +%10', [
    m('attackSpeed', 1.1, 'mul', 'Weapon'),
  ]),
  C('Geniş Alan', 'uncommon', 'Alan yetenekleri ve kılıç +%10 geniş', [
    m('area', 1.1, 'mul', 'Area'),
  ]),
  C('Efekt Gücü', 'uncommon', 'Zehir/zincir/yavaşlatma/boşluk +%10 güçlü', [
    m('effPower', 1.1, 'mul'),
  ]),
  // Nadir
  C('Zehirli Uçlar', 'rare', "Vuruşlar zehirler: vuruş hasarının %35'i kadar zehir, 3 sn'ye yayılarak işler", [
    m('poison', 0.35),
  ]),
  C(
    'Şimşek Zinciri',
    'rare',
    "Her vuruşta yakındaki 2 düşmana, vuruş hasarının %50'si kadar şimşek sıçrar",
    [m('chain', 0.5)],
  ),
  C('Ağır Darbe', 'rare', 'Vuruşlar %30 yavaşlatır, +120 geri itme', [
    m('slow', 0.3),
    m('knockback', 120),
  ]),
  C('Direnç Kırıcı', 'rare', 'Düşmanların efekt dirençlerini %15 deler', [
    m('resPen', 0.15),
  ]),
  C('Kritik Ustası', 'rare', 'Kritik hasarı +%20', [m('critDmg', 0.2)]),
  // Çok Nadir
  C('Ölümcül Zehir', 'veryrare', "Zehir güçlenir: vuruş hasarının %35'i kadar daha zehir", [m('poison', 0.35)], {
    requires: 'Zehirli Uçlar',
  }),
  C('Fırtına', 'veryrare', "Şimşek güçlenir: sıçrama vuruş hasarının %40'ı kadar daha vurur", [m('chain', 0.4)], {
    requires: 'Şimşek Zinciri',
  }),
  S(
    'Zehir Dikeni',
    'veryrare',
    'Yeni yetenek: zehirleyen diken (Büyü Gücü)',
    ABILITIES.venom,
  ),
  C('Kan Susuzluğu', 'veryrare', '%4 genel can çalma', [m('omnivamp', 0.04)]),
  // Aşırı Nadir
  C(
    'Boşluğun Dokunuşu',
    'ultrarare',
    "Vurduğun düşmanın zırhı ve büyü direnci 4 sn %30 düşer, ayrıca vuruşun %15'i kadar boşluk hasarı",
    [m('voidShred', 0.3)],
  ),
  C('Çift Atış', 'ultrarare', 'Tüm mermi yeteneklerine +1 mermi', [
    m('multishot', 1, 'add', 'Projectile'),
  ]),
  {
    name: 'Dönen Tırpanlar',
    rarity: 'ultrarare',
    codex: 1,
    kind: 'Skill',
    desc: 'Etrafında dönen 3 tırpan, değdiği düşmanlara hasar verir',
    part: scythe(3, 85, 2.6, 14, 11),
  },
  S(
    'Gök Gürültüsü',
    'ultrarare',
    'Yeni yetenek: rastgele alanlara zincirli yıldırım (Büyü Gücü)',
    ABILITIES.thunder,
  ),
  // Destansı
  C(
    'Toksik Salgın',
    'epic',
    "Zehir vuruş hasarının %50'si kadar daha güçlü, vurulanlar %20 yavaşlar",
    [m('poison', 0.5), m('slow', 0.2)],
    { requires: 'Ölümcül Zehir' },
  ),
  C(
    'Yıldırım Çarpması',
    'epic',
    "Şimşek sıçraması vuruş hasarının %60'ı kadar daha güçlü, +8 Büyü Gücü",
    [m('chain', 0.6), m('ap', 8)],
    { requires: 'Fırtına' },
  ),
  C(
    'Boşluk Çağrısı',
    'epic',
    "Zırh/direnç aşındırma %30 daha güçlü, +10 sabit zırh delme",
    [m('voidShred', 0.3), m('lethality', 10)],
    { requires: 'Boşluğun Dokunuşu' },
  ),
  {
    name: 'Tırpan Ustalığı',
    rarity: 'epic',
    codex: 1,
    kind: 'Skill',
    desc: 'İkinci bir dış halka: 4 büyük tırpan ters yönde döner',
    requires: 'Dönen Tırpanlar',
    part: scythe(4, 135, -2.2, 22, 13),
  },
  S('Meteor', 'epic', 'Yeni yetenek: Meteor (büyük alan, Büyü Gücü)', ABILITIES.meteor),
  S(
    'Bıçak Halkası',
    'epic',
    'Yeni yetenek: etrafa 12 bıçak (Saldırı Gücü)',
    ABILITIES.blades,
  ),
  {
    name: 'Sınıf Yuvası',
    rarity: 'mythic',
    codex: 1,
    desc: '+1 sınıf yuvası',
    max: 2,
    apply: () => state.classSlots++,
  },
  // Mitik / Efsanevi
  S(
    'Meteor Yağmuru',
    'mythic',
    'Yeni yetenek: rastgele alanlara meteor yağdırır (Büyü Gücü)',
    ABILITIES.rainp,
  ),
  // NADİRLİK = GÜÇ: Mitik ve üstü kartlar oyun tarzını değiştirir (yeni mekanik ya da büyük takas); sıradanlar küçük kalır.
  C('Kaos Fırtınası', 'mythic', "Şimşek sıçraması vuruşun %60'ı kadar daha güçlü, +1 mermi, tüm hasar +%20", [
    m('chain', 0.6),
    m('multishot', 1, 'add', 'Projectile'),
    m('damage', 1.2, 'mul'),
  ]),
  C('Ölümsüz', 'legendary', 'YAŞAM MAKİNESİ: +150 can, +3 can/sn, %10 genel can çalma', [
    m('maxHp', 150),
    m('regen', 3),
    m('omnivamp', 0.1),
  ]),
  C('Altın Çağ', 'legendary', "HER 5. SALDIRI PATLAR: silah hasarının ×1.5'i kadar alan patlaması, +5 Şans", [
    m('fifthBlast', 1.5),
    m('luck', 5),
  ]),
  // Petler (sadece kartlardan; en düşük nadirlik Efsanevi) ve pet slotu/yeteneği
  ...Object.entries(PETS).map(([id, d]) => ({
    name: d.name,
    rarity: d.rarity,
    kind: 'Pet',
    desc: d.desc,
    repeat: true,
    cond: () =>
      state.pets.length < state.petSlots &&
      !state.pets.some((x) => x.petId === id),
    apply: () => addPet(id),
  })),
  {
    name: 'Yoldaş Yuvası',
    rarity: 'ancient',
    codex: 1,
    desc: '+1 yoldaş yuvası',
    max: 2,
    apply: () => state.petSlots++,
  },
  {
    name: 'Yoldaş Yeteneği',
    rarity: 'legendary',
    codex: 1,
    desc: 'Yoldaşların +1 yetenek yuvası olur (rastgele bir yeteneğine sahip olurlar)',
    max: 2,
    cond: () => state.pets.length > 0,
    apply: () => state.petSkillSlots++,
  },
];
// Kadim ve üstü kademeler: oyunu değiştiren büyük kartlar
CARDS.push(
  C('Kadim Güç', 'ancient', 'CAM TOP: hasar ×1.6, ama maksimum can -%30', [
    m('damage', 1.6, 'mul'),
    m('maxHp', 0.7, 'mul'),
  ]),
  C('İlahi Kalkan', 'divine', 'DOKUNULMAZ DANS: +2 atılma, atılma dokunulmazlığı +0.3 sn, atılmalar patlar, hasar +%30', [
    m('dashCharges', 2),
    m('dashIframe', 0.3),
    m('dashBlast', 1),
    m('damage', 1.3, 'mul'),
  ]),
  C('Kozmik Güç', 'cosmic', 'KOZMİK: hasar ×1.8, +2 mermi, her 5. saldırı patlar', [
    m('damage', 1.8, 'mul'),
    m('multishot', 2, 'add', 'Projectile'),
    m('fifthBlast', 1),
  ]),
);

// --- PATLAMA (exploit): vuruşlar ihtimalle patlar. Yükseltmeleri de kartlardan gelir (ihtimal, hasar, alan, adet)
CARDS.push(
  C(
    'Patlayıcı Vuruş',
    'rare',
    "Vuruşların %15 ihtimalle patlar: hasarın %80'i alan hasarı",
    [m('blast', 0.15)],
  ),
  C(
    'Patlama: İhtimal', // eski İhtimal/Hasar/Alan kartları tek kartta birleşti
    'veryrare',
    'Patlama ihtimali +%10, hasarı +%30, alanı +%15',
    [m('blast', 0.1), m('blastPower', 0.3), m('blastRadius', 1.15, 'mul')],
    { requires: 'Patlayıcı Vuruş', repeat: true, max: 4 },
  ),
  C(
    'Patlama: Adet',
    'ultrarare',
    'Her patlamada +1 ek patlama',
    [m('blastCount', 1)],
    { requires: 'Patlayıcı Vuruş', repeat: true, max: 4 },
  ),
  C(
    'Zincirleme Patlama',
    'epic',
    'Patlama ihtimali +%15, +1 patlama, hasar +%30',
    [m('blast', 0.15), m('blastCount', 1), m('blastPower', 0.3)],
    { requires: 'Patlama: Adet' },
  ),
);
// --- YETENEK SEVİYELERİ ve EVRİMLER (eski küçük "X: Hasar / Hız / Adet / Alan" kartlarının yerine).
// Her kart-yeteneği Sv 1 ile gelir; "X · Sv 2..5" kartları sırayla açılır ve her biri hissedilir bir adım verir.
// Sv 5'ten sonra kart ekranı yalnız o yeteneğin İKİ EVRİMİNİ sunar (ui/cards.js drawPicks): birini seçersin,
// diğeri bir daha gelmez. Evrimler yeteneğin etiketine bağlı mevcut statlarla kurulur (kind: proj/area/rain/orbit).
export const LV_MAX = 5;
export const lvName = (n, L) => n + ' · Sv ' + L;
// yeteneğin bu koşudaki seviyesi (kart seçimlerinden türetilir; kayıttan devamda da doğru kalır)
export const skillLevel = (n) =>
  !state.picked.includes(n) ? 0 : 1 + state.picked.filter((x) => x.startsWith(n + ' · Sv ')).length;
const LV_STEPS = {
  // [Sv2, Sv3, Sv4, Sv5]: [açıklama parçası, mod] listeleri; her seviyeye ayrıca hasar +%20
  proj: [
    [['+1 mermi', 'multishot', 1, 'add']],
    [['bekleme süresi -%15', 'haste', 18, 'add']],
    [['+1 mermi', 'multishot', 1, 'add'], ['+1 delme', 'pierce', 1, 'add']],
    [['hasar +%30', 'damage', 1.3, 'mul']],
  ],
  area: [
    [['alan +%15', 'area', 1.15, 'mul']],
    [['bekleme süresi -%15', 'haste', 18, 'add']],
    [['alan +%15', 'area', 1.15, 'mul']],
    [['hasar +%30', 'damage', 1.3, 'mul']],
  ],
  rain: [
    [['+1 vuruş', 'multishot', 1, 'add']],
    [['bekleme süresi -%15', 'haste', 18, 'add']],
    [['+1 vuruş', 'multishot', 1, 'add']],
    [['hasar +%30', 'damage', 1.3, 'mul']],
  ],
  orbit: [
    [['+1 tırpan', 'orbitCount', 1, 'add']],
    [['tırpanlar %20 hızlı döner', 'orbitSpeed', 1.2, 'mul']],
    [['+1 tırpan', 'orbitCount', 1, 'add']],
    [['hasar +%30', 'damage', 1.3, 'mul']],
  ],
};
// evrim çiftleri: [ad eki, açıklama, modlar]
const EVO_KIND = {
  proj: [
    ['Fırtına', 'Evrim: +3 mermi, +1 sekme. Ekranı doldurur.', [['multishot', 3, 'add'], ['ricochet', 1, 'add']]],
    ['Keskinlik', 'Evrim: hasar +%80, +3 delme, kritik şansı +%15. Az ama ölümcül.', [['damage', 1.8, 'mul'], ['pierce', 3, 'add'], ['critChance', 0.15, 'add']]],
  ],
  area: [
    ['Genişleme', 'Evrim: alan +%50, düşmanları %30 yavaşlatır.', [['area', 1.5, 'mul'], ['slow', 0.3, 'add']]],
    ['Yoğunlaşma', 'Evrim: hasar +%70, bekleme süresi -%25.', [['damage', 1.7, 'mul'], ['haste', 33, 'add']]],
  ],
  rain: [
    ['Sağanak', 'Evrim: +3 vuruş. Her yere yağar.', [['multishot', 3, 'add']]],
    ['Yıkım', 'Evrim: hasar +%80, vuruşlar %35 ihtimalle patlar.', [['damage', 1.8, 'mul'], ['blast', 0.35, 'add']]],
  ],
  orbit: [
    ['Halka', 'Evrim: +3 tırpan, halka genişler.', [['orbitCount', 3, 'add'], ['area', 1.3, 'mul']]],
    ['Kasırga', 'Evrim: tırpanlar %50 hızlı döner, hasar +%60.', [['orbitSpeed', 1.5, 'mul'], ['damage', 1.6, 'mul']]],
  ],
};
const evoPair = (key, rarity, defs, tag, requires, cond) => {
  const names = defs.map((d) => d[0]);
  defs.forEach(([name, desc, mods], i) =>
    CARDS.push({
      ...C(name, rarity, desc, mods.map(([st, v, op]) => m(st, v, op, tag))),
      kind: 'Evrim',
      evo2: key, // ui/cards.js: bu grup hazırsa ekranda yalnız bu iki kart çıkar
      requires,
      repeat: false,
      cond: () => !state.picked.includes(names[1 - i]) && (!cond || cond()),
    }),
  );
};
const UP = (n, tag, rarity, kind) => {
  LV_STEPS[kind].forEach((steps, i) => {
    const L = i + 2,
      parts = [['hasar +%20', 'damage', 1.2, 'mul'], ...steps];
    CARDS.push(
      C(
        lvName(n, L),
        rarity,
        parts.map((x) => x[0]).join(', '),
        parts.map(([, st, v, op]) => m(st, v, op, tag)),
        { requires: L === 2 ? n : lvName(n, L - 1), kind: 'Seviye', lvOf: n, lv: L },
      ),
    );
  });
  evoPair(
    'sk_' + n,
    'mythic',
    EVO_KIND[kind].map(([suf, desc, mods]) => [n + ': ' + suf, desc, mods]),
    tag,
    lvName(n, LV_MAX),
  );
};
UP('Ateş Topu', 'ab_fireball', 'uncommon', 'proj');
UP('Buz Patlaması', 'ab_nova', 'uncommon', 'area');
UP('Zehir Dikeni', 'ab_venom', 'veryrare', 'proj');
UP('Gök Gürültüsü', 'ab_thunder', 'ultrarare', 'rain');
UP('Meteor', 'ab_meteor', 'epic', 'area');
UP('Bıçak Halkası', 'ab_blades', 'epic', 'proj');
UP('Meteor Yağmuru', 'ab_rainp', 'mythic', 'rain');
UP('Dönen Tırpanlar', 'Scythe', 'ultrarare', 'orbit');

// --- DASH kartları (Shift ile dash; dokunulmaz kaçış)
CARDS.push(
  C('Çift Atılma', 'rare', '+1 atılma hakkı', [m('dashCharges', 1)], { max: 2 }),
  C(
    'Tazelik',
    'uncommon',
    'Atılma dolumu %15 hızlanır',
    [m('dashCdMul', 0.85, 'mul')],
    { max: 3 },
  ),
  C(
    'Gölge Adımı',
    'rare',
    'Atılma dokunulmazlığı +0.1 sn',
    [m('dashIframe', 0.1)],
    { max: 2 },
  ),
  C('Patlayan Atılma', 'epic', 'Atılma bittiği yerde patlama çıkar', [
    m('dashBlast', 1),
  ]),
  C(
    'Patlayan Atılma: Hasar',
    'epic',
    'Atılma patlaması +%50',
    [m('dashBlast', 0.5)],
    { requires: 'Patlayan Atılma', repeat: true, max: 3 },
  ),
  C('Ateş İzi', 'epic', 'Atılma yolunda yanan iz bırakır', [m('dashTrail', 1)]),
  C('Ateş İzi: Hasar', 'epic', 'İz hasarı +%60', [m('dashTrail', 0.6)], {
    requires: 'Ateş İzi',
    repeat: true,
    max: 3,
  }),
);

CARDS.push(
  {
    name: 'Kader Çarkı',
    rarity: 'epic',
    codex: 1,
    desc: '+2 kart yenileme hakkı',
    max: 3,
    apply: () => {
      state.rerolls += 2;
    },
  },
  {
    name: 'Kara Liste',
    rarity: 'epic',
    codex: 1,
    desc: '+1 kart yasaklama hakkı',
    max: 3,
    apply: () => {
      state.banishes += 1;
    },
  },
);
// --- EVRİMLER: iki kart birlikte alınınca gizli üçüncü kart açılır (sonraki seçimde hazır olarak teklif edilir)
const EVO = (name, rarity, desc, needs, mods) =>
  CARDS.push({
    ...C(name, rarity, desc, mods),
    needs,
    evo: true,
    kind: 'Evrim',
    repeat: false,
  });
EVO(
  'Salgın Fırtınası',
  'mythic',
  "Zehir ve şimşek sıçraması vuruşun %30'u kadar daha güçlü, efekt gücü +%15",
  ['Zehirli Uçlar', 'Şimşek Zinciri'],
  [m('poison', 0.3), m('chain', 0.3), m('effPower', 1.15, 'mul')],
);
EVO(
  'Patlayan Oklar',
  'mythic',
  'Mermiler: patlama +%15, +1 ek patlama',
  ['Patlayıcı Vuruş', 'Delici Mermiler'],
  [
    m('blast', 0.15, 'add', 'Projectile'),
    m('blastCount', 1, 'add', 'Projectile'),
  ],
);
EVO(
  'Buzul Çağı',
  'epic',
  'Buz Patlaması: yavaşlatma +%30, alan +%25, hızlandırma +20',
  ['Buz Patlaması', 'Ağır Darbe'],
  [
    m('slow', 0.3, 'add', 'ab_nova'),
    m('area', 1.25, 'mul', 'ab_nova'),
    m('haste', 20, 'add', 'ab_nova'),
  ],
);
EVO(
  'Gölge Dansı',
  'mythic',
  '+1 atılma hakkı, +0.1 sn dokunulmazlık, ateş izi',
  ['Çift Atılma', 'Gölge Adımı'],
  [m('dashCharges', 1), m('dashIframe', 0.1), m('dashTrail', 1)],
);
EVO(
  'Boşluk Fırtınası',
  'mythic',
  "Şimşek sıçraması vuruşun %40'ı kadar daha güçlü, zırh/direnç aşındırma +%20",
  ['Boşluğun Dokunuşu', 'Fırtına'],
  [m('chain', 0.4), m('voidShred', 0.2)],
);
EVO(
  'Altın Zehir',
  'epic',
  "Zehir vuruşun %30'u kadar daha güçlü, +4 Şans",
  ['Zehirli Uçlar', 'Şanslı Tılsım'],
  [m('poison', 0.3), m('luck', 4)],
);

// --- v14: yeni skiller ve yükseltmeleri
CARDS.push(
  S(
    'Buz Mızrağı',
    'rare',
    'Yeni yetenek: delici, yavaşlatan buz mızrağı (Büyü Gücü)',
    ABILITIES.icelance,
  ),
  S(
    'Gölge Hançerleri',
    'uncommon',
    'Yeni yetenek: 3 hançer fırlatır (Saldırı Gücü)',
    ABILITIES.knives,
  ),
  S(
    'Şifa Çiçeği',
    'rare',
    'Yeni yetenek: canını yeniler + çevreye hasar (Büyü Gücü)',
    ABILITIES.bloom,
  ),
);
UP('Buz Mızrağı', 'ab_icelance', 'rare', 'proj');
UP('Gölge Hançerleri', 'ab_knives', 'uncommon', 'proj');
UP('Şifa Çiçeği', 'ab_bloom', 'rare', 'area');

// --- Her kademede TEKRAR alınabilen "dolgu" kartlar: kademeler hiç boşalmasın (nadir kartlar bitince oranlar bozulmasın)
const FILL = (name, rarity, desc, mods, max) =>
  CARDS.push(C(name, rarity, desc, mods, { max, repeat: true }));
// (Güç/Zihin Antrenmanı, Atik Adımlar, Demir Deri, Kanlı Keskinlik, Yaşam Pınarı Yaygın kartlarla aynı statı veriyordu: kaldırıldı)
FILL(
  'Savaş Çılgınlığı',
  'epic',
  'Saldırı hızı +%12, hasar +%8',
  [m('attackSpeed', 1.12, 'mul'), m('damage', 1.08, 'mul')],
  4,
);
FILL(
  'Zırh Delici',
  'epic',
  '+%10 zırh delme, +%10 büyü delme',
  [m('armorPen', 0.1), m('magicPen', 0.1)],
  4,
);
FILL(
  'Ejder Kanı',
  'mythic',
  '+20 Saldırı Gücü, +20 Büyü Gücü, +100 maksimum can',
  [m('ad', 20), m('ap', 20), m('maxHp', 100)],
  3,
);
FILL(
  'Kader Dokunuşu',
  'mythic',
  '+5 şans, kritik hasarı +%40',
  [m('luck', 5), m('critDmg', 0.4)],
  3,
);
FILL(
  'Yarı Tanrı',
  'legendary',
  "ÖLÜM ZİNCİRİ: öldürdüğün düşmanlar patlar (hasarın %60'ı çevreye), +60 can",
  [m('killNova', 0.6), m('maxHp', 60)],
  3,
);
FILL(
  'Fırtına Kalbi',
  'legendary',
  'GÜDÜMLÜ FIRTINA: mermiler düşmanı takip eder ve 2 kez seker, saldırı hızı +%15',
  [m('homing', 4, 'add', 'Projectile'), m('ricochet', 2, 'add', 'Projectile'), m('attackSpeed', 1.15, 'mul')],
  1,
);
FILL(
  'Kadim Kan',
  'ancient',
  'ODAK: aynı hedefe her silah vuruşu +%12 hasar (5 kata kadar), kritik hasarı +%50, hasar +%15',
  [m('focus', 0.12), m('critDmg', 0.5), m('damage', 1.15, 'mul')],
  2,
);

// --- SİLAH EVRİMLERİ: oyuncu seviyesi BAL.weaponEvoLevel'e ulaşınca kart ekranı silahın iki evrimini sunar (birini seç).
export const WEAPON_EVO = {
  sword: ['Sword', [
    ['Kasırga Kılıcı', 'Silah evrimi: kılıç alanı +%40, her savuruş hilal dalgası atar.', [['area', 1.4, 'mul'], ['crescent', 1, 'add']]],
    ['Kan Kılıcı', 'Silah evrimi: kılıç hasarı +%60, kritik şansı +%15, vuruşlar can çalar (%8).', [['damage', 1.6, 'mul'], ['critChance', 0.15, 'add'], ['lifesteal', 0.08, 'add']]],
  ]],
  bow: ['Bow', [
    ['Yağmur Yayı', 'Silah evrimi: +2 ok, oklar 1 kez seker.', [['multishot', 2, 'add'], ['ricochet', 1, 'add']]],
    ['Avcı Yayı', 'Silah evrimi: ok hasarı +%80, +3 delme, kritik hasarı +%50.', [['damage', 1.8, 'mul'], ['pierce', 3, 'add'], ['critDmg', 0.5, 'add']]],
  ]],
  staff: ['Staff', [
    ['Fırtına Asası', "Silah evrimi: büyüler yakındaki 2 düşmana vuruşun %40'ı kadar şimşek sıçratır ve %25 ihtimalle patlar.", [['chain', 0.4, 'add'], ['blast', 0.25, 'add']]],
    ['Kara Asa', 'Silah evrimi: büyü hasarı +%70, alan +%30.', [['damage', 1.7, 'mul'], ['area', 1.3, 'mul']]],
  ]],
};
for (const [id, [tag, defs]] of Object.entries(WEAPON_EVO))
  evoPair('w_' + id, 'legendary', defs, tag, undefined, () => state.weapon === id && state.level >= BAL.weaponEvoLevel);

// --- YETENEK YUVASI: kartla gelen yetenekler (Yeni yetenek kartları; Tırpan Ustalığı gibi "requires"lı olanlar hariç)
// en çok BAL.skillSlots tane. Silah, sınıf, karakter ve yoldaş yetenekleri bu sınıra sayılmaz.
export const isSlotSkill = (c) => c.kind === 'Skill' && !c.requires;
const SLOT_SKILLS = CARDS.filter(isSlotSkill).map((c) => c.name);
export const slotsUsed = () => SLOT_SKILLS.filter((n) => state.picked.includes(n)).length;
export const slotsFull = () => slotsUsed() >= BAL.skillSlots;
