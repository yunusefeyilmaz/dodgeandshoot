import { defineBoss } from './enemyFactories.js';
import { BOSS_PATTERNS, ITSUGO_CRIMSON } from './bossPatterns.js';

// Her 5 turda bir boss. Liste bitince başa döner, her döngüde %75 güçlenir. Özel: Hulud, Nel·Don·Peshce, Itsugo. Kendi tasarımlarım: Kaboom, Rüzgar Efendisi, Vesper, Kronos, Raiden. Sondaki 11 boss anime esinli (kendi skilleri, fazları (SCRIPTS) ve arena mekaniği var).
// arena: boss arena mekaniği (systems/boss/arena.js MECH tablosu). Demir Titan'ın kalkan kristalleri: systems/boss/bossScripts.js 'titan'
// absorb: bu etiketli hasar bossu iyileştirir (oyuncu o skili kapatmalı)
export const BOSSES = [
  defineBoss(
    'shadowWarden',
    'Gölge Bekçi',
    '#8b3fd9',
    220, // orman haritasının ilk bossu (saniyelik hasar sınırı kalktı, açık pencereleri var: ~35-45 sn)
    50,
    10,
    [],
    {
      arena: 'dark',
      script: 'pat',
      // GÖLGE BEKÇİ (öğretici boss): çarpma → yağmur → sarmal, sonra yorulur. Faz 2'de uçup çarpar, faz 3'te kalkan açar.
      pat: [
        ['charge', 'rain', ['spiral', { arms: 2, spin: 1.2, dur: 2.2 }]],
        [['charge', { n: 2 }], 'leap', 'rain', ['spiral', { arms: 3 }]],
        [['leap', { n: 2, ring: 10 }], ['charge', { n: 3 }], ['guard', { waves: 3, n: 12 }], ['rain', { n: 7 }]],
      ],
    },
  ),
  defineBoss('hulud', 'Hulud', '#c9a23a', 2200, 95, 50, ['ring', 'quake'], {
    script: 'worm',
    r: 30,
    contact: 2.5,
    keep: 0,
    drop: 'wormtooth',
  }),
  defineBoss(
    'bloodPriest',
    'Kan Rahibi',
    '#ff4f6a',
    1000,
    55,
    20,
    ['ring'],
    {
      orbit: [{ n: 3, r: 95, speed: 2.4, dmg: 18, size: 12 }],
      arena: 'blood',
      flee: true, // yaklaşınca kan havuzu bırakıp ışınlanır
    },
  ),
  {
    id: 'nelDonPeshce',
    name: 'Nel · Don · Peshce',
    col: '#ff9ad5',
    boss: true,
    group: [
      defineBoss('nel', 'Nel', '#ff9ad5', 1500, 45, 30, ['cero', 'fan'], {
        script: 'nel',
        keep: 380,
        r: 24,
      }),
      defineBoss('don', 'Don', '#6aa0ff', 1700, 110, 60, ['dashstun'], {
        keep: 0,
        r: 24,
        dr: 0.2,
      }),
      defineBoss('peshce', 'Peshce', '#6affc0', 1400, 135, 40, ['dashstun'], {
        keep: 0,
        r: 22,
      }),
    ],
  },
  defineBoss(
    'kaboom',
    'Kaboom',
    '#ff7a2a',
    2400,
    55,
    40,
    ['bomb', 'mortar', 'summonbomb'],
    {
      keep: 300,
      dr: 0.3,
      shape: 'square',
      r: 28,
      arena: 'mines',
    },
  ), // bomba atan boss
  defineBoss('itsugo', 'Itsugo', '#e0e0f0', 3600, 95, 60, ['katana', 'iaido'], {
    script: 'itsugo',
    r: 20,
    dodge: true,
    dr: 0.2,
    contact: 1.2,
    keep: 0,
  }),
  defineBoss(
    'windLord',
    'Rüzgar Efendisi',
    '#bfe8ff',
    2600,
    70,
    25,
    ['gust', 'tornado', 'fan'],
    {
      dodge: true,
      keep: 200,
      arena: 'wind',
    },
  ),
  defineBoss(
    'vesper',
    'Vesper',
    '#cfd8ff',
    2200,
    80,
    20,
    ['blink', 'fan', 'spit'],
    {
      dodge: true,
      shape: 'diamond',
      orbit: [{ n: 2, r: 80, speed: 3.2, dmg: 20, size: 10 }],
      arena: 'moon',
    },
  ), // ışınlanan hayalet
  defineBoss(
    'venomQueen',
    'Zehir Kraliçe',
    '#7bd94a',
    1800,
    60,
    30,
    [],
    {
      arena: 'clouds',
      absorb: ['Poison'],
      script: 'pat',
      // ZEHİR KRALİÇE: zehir nefesi (koni) → zehir yağmuru (havuz bırakır) → kalkan + mermi dalgaları, kalkan çökünce açık.
      pat: [
        [['breath', { col: '#7bd94a' }], ['rain', { pool: true, col: '#7bd94a' }], ['guard', { col: '#9bff6a' }]],
        [['breath', { col: '#7bd94a', w: 0.6 }], ['summon', { n: 3, kind: 'swarmer' }], ['rain', { n: 7, pool: true, col: '#7bd94a' }], ['guard', { waves: 4, col: '#9bff6a' }]],
        [['breath', { col: '#7bd94a', w: 0.7 }], ['spiral', { arms: 4, col: '#7bd94a' }], ['rain', { n: 8, pool: true, col: '#7bd94a' }], ['guard', { waves: 4, n: 18, col: '#9bff6a' }], ['breath', { col: '#7bd94a', w: 0.7 }]],
      ],
    },
  ),
  defineBoss(
    'kronos',
    'Kronos',
    '#6f7bff',
    3000,
    60,
    50,
    ['slowfield', 'rain', 'ring', 'dash'],
    {
      dodge: true,
      arena: 'ring',
    },
  ), // zaman alanları
  defineBoss(
    'iceDragon',
    'Buz Ejderi',
    '#6fd3ff',
    1400,
    50,
    30,
    ['frostfan', 'quake', 'dash'],
    {
      arena: 'frost',
      absorb: ['Ice'],
    },
  ),
  defineBoss(
    'fireLord',
    'Ateş Lordu',
    '#ff8a3d',
    2600,
    55,
    50,
    ['fan', 'ring', 'rain', 'dash', 'bomb'],
    {
      orbit: [{ n: 4, r: 110, speed: 2.6, dmg: 26, size: 13 }],
      arena: 'lava',
      absorb: ['Fire'],
    },
  ),
  defineBoss(
    'raiden',
    'Raiden',
    '#ffe066',
    3200,
    75,
    45,
    ['thunderbeams', 'rain', 'gust'],
    {
      keep: 260,
      arena: 'pillars',
      absorb: ['Lightning'],
    },
  ), // yıldırım hatları
  defineBoss(
    'crimsonGolem',
    'Kızıl Golem',
    '#d94a3f',
    2600,
    38,
    40,
    ['quake', 'rain'],
    {
      contact: 3,
      arena: 'golem',
    },
  ),
  defineBoss(
    'ironTitan',
    'Demir Titan',
    '#c0c8d8',
    4500,
    35,
    140,
    ['quake', 'fan', 'rain', 'summon'],
    {
      orbit: [{ n: 2, r: 125, speed: 1.6, dmg: 50, size: 20 }],
      dr: 0.4,
      shape: 'square',
      script: 'titan',
    },
  ),
  defineBoss(
    'nefer',
    'Nefer',
    '#e0c070',
    3400,
    65,
    40,
    ['slowfield', 'fan', 'dash', 'summon'],
    {
      dodge: true,
      arena: 'sand',
    },
  ), // kum çukurları
  defineBoss(
    'magmor',
    'Magmor',
    '#ff5a1a',
    4200,
    50,
    70,
    ['bomb', 'quake', 'dash', 'ring'],
    {
      dr: 0.3,
      arena: 'magma',
      absorb: ['Fire'],
    },
  ), // lav + sarsıntı dalgaları
  defineBoss(
    'ancientSpirit',
    'Kadim Ruh',
    '#ffd84f',
    5000,
    60,
    80,
    ['fan', 'ring', 'quake', 'rain', 'dash', 'summon', 'blink'],
    {
      dodge: true,
      dr: 0.4,
      orbit: [
        { n: 4, r: 120, speed: 2.8, dmg: 40, size: 14 },
        { n: 6, r: 180, speed: -2.2, dmg: 40, size: 14 },
      ],
      arena: 'rot',
    },
  ),
  defineBoss(
    'garu',
    'Garu',
    '#d9a35a',
    1800,
    120,
    25,
    [],
    {
      script: 'garu',
      // GARU (dövüşçü): seri çarpmalar ve uçan tekme. Karşı duruşu (garu script) korur: beyazken vurma!
      pat: [
        [['charge', { n: 2, dmg: 26 }], ['leap', { r: 90 }], ['charge', { n: 3, len: 420, dmg: 24 }]],
        [['charge', { n: 3, dmg: 28 }], ['leap', { n: 2, r: 90, ring: 8 }], ['spiral', { arms: 4, dur: 2 }]],
        [['charge', { n: 4, len: 460, dmg: 30, stun: 1.2 }], ['leap', { n: 3, r: 85, ring: 10 }], ['spiral', { arms: 5, dur: 2.4, spin: 2 }]],
      ],
      arena: 'shock',
      keep: 0,
      r: 22,
      dodge: true,
    },
  ),
  defineBoss(
    'itachi',
    'Itaçi',
    '#c01030',
    2800,
    85,
    30,
    ['crows', 'amaterasu', 'fan'],
    {
      arena: 'genjutsu',
      keep: 260,
      shape: 'diamond',
      dodge: true,
    },
  ),
  defineBoss(
    'kakashi',
    'Kakaşi',
    '#9bb0c8',
    3000,
    100,
    35,
    ['chidori', 'summonclone', 'shuriken'],
    {
      arena: 'storm',
      keep: 200,
      dodge: true,
    },
  ),
  defineBoss(
    'pain',
    'Peyn',
    '#ff9a3a',
    4000,
    60,
    40,
    ['shinra', 'chibaku', 'fan'],
    {
      arena: 'gravity',
      keep: 300,
      dr: 0.3,
    },
  ),
  defineBoss(
    'kenpachi',
    'Kenpaçi',
    '#e04a3a',
    4500,
    95,
    45,
    ['reiatsu', 'zan'],
    {
      script: 'kenpachi',
      arena: 'aura',
      keep: 0,
      contact: 3,
      dr: 0.3,
      r: 27,
    },
  ),
  defineBoss(
    'byakuro',
    'Byakuro',
    '#ffb0d0',
    3200,
    75,
    25,
    ['senbon', 'senkei', 'katana'],
    {
      arena: 'petals',
      keep: 240,
      dodge: true,
      orbit: [{ n: 6, r: 90, speed: 3.4, dmg: 14, size: 7 }],
    },
  ),
  defineBoss(
    'ulkiora',
    'Ulkiora',
    '#37f08a',
    4800,
    80,
    50,
    ['cerooscuras', 'blink'],
    {
      script: 'ulkiora',
      arena: 'abyss',
      keep: 330,
      dodge: true,
    },
  ),
  defineBoss(
    'grimmjow',
    'Grimjo',
    '#4ac8ff',
    4200,
    115,
    40,
    ['garrapanther', 'grandrey'],
    {
      arena: 'claws',
      keep: 0,
      dodge: true,
    },
  ),
  defineBoss(
    'aizen',
    'Ayzen',
    '#c08aff',
    5200,
    70,
    60,
    ['hado', 'reishi', 'blink'],
    {
      script: 'ayzen',
      arena: 'butterfly',
      keep: 280,
      dodge: true,
    },
  ),
  defineBoss('frieza', 'Frizo', '#d070ff', 6000, 70, 70, ['deathbeam', 'fan'], {
    script: 'frizo',
    arena: 'planet',
    keep: 300,
    r: 24,
  }),
  defineBoss('sukuna', 'Sukuno', '#ff3a5a', 7000, 90, 80, ['cleave', 'fuga'], {
    script: 'sukuno',
    arena: 'domain',
    keep: 250,
    dodge: true,
    dr: 0.35,
    orbit: [{ n: 4, r: 100, speed: 2.6, dmg: 30, size: 11 }],
  }),
];

// saldırı kalıpları (data/bossPatterns.js): tanımı olmayan bosslara eklenir
for (const b of BOSSES)
  for (const d of b.group || [b]) if (!d.pat && BOSS_PATTERNS[d.id]) d.pat = BOSS_PATTERNS[d.id];
BOSSES.find((b) => b.id === 'itsugo').patCrimson = ITSUGO_CRIMSON;

// HARİTA MEKANİKLERİ (tüm bosslar): faz 2'de bölgeleri MÜHÜRLER (dilimler kapanır), faz 3'te arenayı DARALTIR ve
// 6 dilimden 5'ini kapatır (tek açık dilim). Kendi daralan çemberi olan bosslarda (Kronos/Gezegen) daralma eklenmez.
const withArena = (pat, o = {}) =>
  pat.map((L, i) => {
    const l = [...L];
    if (i === 1 && !o.noSeal1) l.splice(1, 0, ['seal', {}]);
    if (i === 2) {
      l.splice(2, 0, ['seal', {}]);
      if (o.shrink) l.unshift(['shrink', {}]);
    }
    return l;
  });
for (const b of BOSSES) {
  const shrink = !['ring', 'planet'].includes(b.arena);
  if (b.group) {
    // grup bossu (Nel-Don-Peshce): sadece lider son fazda mühürler
    const lead = b.group[0];
    if (lead.pat) lead.pat = lead.pat.map((L, i) => (i === lead.pat.length - 1 ? [...L, ['seal', {}]] : L));
    continue;
  }
  if (b.pat) b.pat = withArena(b.pat, { shrink, noSeal1: b.id === 'shadowWarden' });
  if (b.patCrimson) b.patCrimson = withArena(b.patCrimson, { shrink });
}
