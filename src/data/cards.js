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
  C('Keskin', 'common', '+2 Saldırı Gücü', [m('ad', 2)]),
  C('Büyücü', 'common', '+2 Büyü Gücü', [m('ap', 2)]),
  C('Sağlam', 'common', '+15 maksimum can', [m('maxHp', 15)]),
  C('Çevik', 'common', '+8 hareket hızı', [m('speed', 8)]),
  C('Hassas', 'common', '+%2 kritik şansı', [m('critChance', 0.02)]),
  C('Zırhlı', 'common', '+3 zırh', [m('armor', 3)]),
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
  C('Zehirli Uçlar', 'rare', "Vuruşlar zehirler: hasarın %35'i 3 sn süreli hasar", [
    m('poison', 0.35),
  ]),
  C(
    'Şimşek Zinciri',
    'rare',
    'Vuruşlar yakındaki 2 düşmana %50 büyü hasarı zincirler',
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
  C('Ölümcül Zehir', 'veryrare', 'Zehir gücü +%35', [m('poison', 0.35)], {
    requires: 'Zehirli Uçlar',
  }),
  C('Fırtına', 'veryrare', 'Zincir hasarı +%40', [m('chain', 0.4)], {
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
    'Hedefin zırhını ve büyü direncini %30 aşındırır + boşluk hasarı',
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
    'Zehir +%50, zehirli düşmanlar yavaşlar',
    [m('poison', 0.5), m('slow', 0.2)],
    { requires: 'Ölümcül Zehir' },
  ),
  C(
    'Yıldırım Çarpması',
    'epic',
    'Zincir +%60, +8 Büyü Gücü',
    [m('chain', 0.6), m('ap', 8)],
    { requires: 'Fırtına' },
  ),
  C(
    'Boşluk Çağrısı',
    'epic',
    'Boşluk aşındırma +%30, +10 sabit zırh delme',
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
  C('Kaos Fırtınası', 'mythic', 'Zincir +%40, +1 mermi, hasar +%10', [
    m('chain', 0.4),
    m('multishot', 1, 'add', 'Projectile'),
    m('damage', 1.1, 'mul'),
  ]),
  C('Ölümsüz', 'legendary', '+80 can, +1 can/sn, %5 genel can çalma', [
    m('maxHp', 80),
    m('regen', 1),
    m('omnivamp', 0.05),
  ]),
  C('Altın Çağ', 'legendary', '+8 Şans, +%12 hasar', [
    m('luck', 8),
    m('damage', 1.12, 'mul'),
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
// Kadim ve üstü kademeler: her kademe için güçlü bir kart
[
  ['ancient', 'Kadim Güç'],
  ['divine', 'İlahi Kalkan'],
  ['cosmic', 'Kozmik Güç'],
].forEach(([r, n], i) => {
  const k = i + 1;
  CARDS.push(
    C(n, r, `Hasar +%${4 + k * 4}, +${40 * k} can, +${2 * k} Şans`, [
      m('damage', 1 + 0.04 + k * 0.04, 'mul'),
      m('maxHp', 40 * k),
      m('luck', 2 * k),
    ]),
  );
});

// --- PATLAMA (exploit): vuruşlar ihtimalle patlar. Yükseltmeleri de kartlardan gelir (ihtimal, hasar, alan, adet)
CARDS.push(
  C(
    'Patlayıcı Vuruş',
    'rare',
    "Vuruşların %15 ihtimalle patlar: hasarın %80'i alan hasarı",
    [m('blast', 0.15)],
  ),
  C(
    'Patlama: İhtimal',
    'veryrare',
    'Patlama ihtimali +%10',
    [m('blast', 0.1)],
    { requires: 'Patlayıcı Vuruş', repeat: true, max: 4 },
  ),
  C(
    'Patlama: Hasar',
    'veryrare',
    'Patlama hasarı +%30',
    [m('blastPower', 0.3)],
    { requires: 'Patlayıcı Vuruş', repeat: true, max: 4 },
  ),
  C(
    'Patlama: Alan',
    'veryrare',
    'Patlama alanı +%25',
    [m('blastRadius', 1.25, 'mul')],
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
  'Zehir +%30, zincir +%30, efekt gücü +%15',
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
  'Zincir +%40, boşluk aşındırma +%20',
  ['Boşluğun Dokunuşu', 'Fırtına'],
  [m('chain', 0.4), m('voidShred', 0.2)],
);
EVO(
  'Altın Zehir',
  'epic',
  'Zehir +%30, +4 Şans',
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
FILL('Güç Antrenmanı', 'uncommon', '+4 Saldırı Gücü', [m('ad', 4)], 6);
FILL('Zihin Antrenmanı', 'uncommon', '+4 Büyü Gücü', [m('ap', 4)], 6);
FILL(
  'Atik Adımlar',
  'uncommon',
  '+12 hareket hızı, +6 yetenek hızlandırma',
  [m('speed', 12), m('haste', 6)],
  4,
);
FILL(
  'Demir Deri',
  'rare',
  '+8 zırh, +8 büyü direnci',
  [m('armor', 8), m('mr', 8)],
  5,
);
FILL(
  'Kanlı Keskinlik',
  'rare',
  '+%4 kritik şansı, +%10 kritik hasarı',
  [m('critChance', 0.04), m('critDmg', 0.1)],
  5,
);
FILL(
  'Yaşam Pınarı',
  'rare',
  '+40 maksimum can, +0.5 can/sn',
  [m('maxHp', 40), m('regen', 0.5)],
  5,
);
FILL(
  'Savaş Çılgınlığı',
  'epic',
  'Saldırı hızı +%8, hasar +%6',
  [m('attackSpeed', 1.08, 'mul'), m('damage', 1.06, 'mul')],
  4,
);
FILL(
  'Zırh Delici',
  'epic',
  '+%8 zırh delme, +%8 büyü delme',
  [m('armorPen', 0.08), m('magicPen', 0.08)],
  4,
);
FILL(
  'Ejder Kanı',
  'mythic',
  '+14 Saldırı Gücü, +14 Büyü Gücü, +70 maksimum can',
  [m('ad', 14), m('ap', 14), m('maxHp', 70)],
  3,
);
FILL(
  'Kader Dokunuşu',
  'mythic',
  '+4 şans, kritik hasarı +%25',
  [m('luck', 4), m('critDmg', 0.25)],
  3,
);
FILL(
  'Yarı Tanrı',
  'legendary',
  'Hasar +%10, +100 maksimum can, +3 şans',
  [m('damage', 1.1, 'mul'), m('maxHp', 100), m('luck', 3)],
  3,
);
FILL(
  'Fırtına Kalbi',
  'legendary',
  'Saldırı hızı +%12, hareket hızı +20, yetenek hızlandırma +12',
  [m('attackSpeed', 1.12, 'mul'), m('speed', 20), m('haste', 12)],
  3,
);
FILL(
  'Kadim Kan',
  'ancient',
  'Hasar +%12, +25 Saldırı Gücü, +25 Büyü Gücü',
  [m('damage', 1.12, 'mul'), m('ad', 25), m('ap', 25)],
  2,
);

// --- SİLAH EVRİMLERİ: oyuncu seviyesi BAL.weaponEvoLevel'e ulaşınca kart ekranı silahın iki evrimini sunar (birini seç).
const WEAPON_EVO = {
  sword: ['Sword', [
    ['Kasırga Kılıcı', 'Silah evrimi: kılıç alanı +%40, her savuruş hilal dalgası atar.', [['area', 1.4, 'mul'], ['crescent', 1, 'add']]],
    ['Kan Kılıcı', 'Silah evrimi: kılıç hasarı +%60, kritik şansı +%15, vuruşlar can çalar (%8).', [['damage', 1.6, 'mul'], ['critChance', 0.15, 'add'], ['lifesteal', 0.08, 'add']]],
  ]],
  bow: ['Bow', [
    ['Yağmur Yayı', 'Silah evrimi: +2 ok, oklar 1 kez seker.', [['multishot', 2, 'add'], ['ricochet', 1, 'add']]],
    ['Avcı Yayı', 'Silah evrimi: ok hasarı +%80, +3 delme, kritik hasarı +%50.', [['damage', 1.8, 'mul'], ['pierce', 3, 'add'], ['critDmg', 0.5, 'add']]],
  ]],
  staff: ['Staff', [
    ['Fırtına Asası', 'Silah evrimi: büyüler %40 zincirlenir ve %25 ihtimalle patlar.', [['chain', 0.4, 'add'], ['blast', 0.25, 'add']]],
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
