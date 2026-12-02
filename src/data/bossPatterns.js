// BOSS SALDIRI KALIPLARI (boss/patterns.js MOVES): [[faz 1], [faz 2 (%66 can)], [faz 3 (%33 can)]].
// Her tur bitince boss YORULUR (açık: hasar ×1.6). Kendi yetenekleri olan bosslar hamleler arasında onları da atar.
// Hamleler: leap (uçup çarpma), charge (hızlı çarpma), breath (koni nefes), guard (sarı kalkan), rain (yağmur),
// spiral, summon, blink (ışınlanma), nova (patlama halkası), siphon (kan bağı), slashX (çapraz kesik),
// sweep (süpüren ışınlar), vortex (girdap: çekip patlatır).
const c = (col) => ({ col });

export const BOSS_PATTERNS = {
  // KAN RAHİBİ: kan bağıyla can emer, yaklaşınca kan havuzu bırakıp ışınlanır (flee), kan gölleri yağdırır.
  bloodPriest: [
    [['siphon', c('#ff2a4a')], ['rain', { n: 5, pool: true, col: '#b01030' }], ['nova', { col: '#ff2a4a', pool: true }]],
    [['blink', { nova: 12, col: '#ff2a4a' }], ['siphon', { dur: 3, col: '#ff2a4a' }], ['summon', { n: 3 }], ['rain', { n: 7, pool: true, col: '#b01030' }]],
    [['vortex', { col: '#ff2a4a', r: 190 }], ['siphon', { dur: 3, heal: 4, col: '#ff2a4a' }], ['blink', { nova: 16, col: '#ff2a4a' }], ['spiral', { arms: 4, col: '#ff2a4a' }], ['rain', { n: 9, pool: true, col: '#b01030', r: 80 }]],
  ],
  nel: [[['sweep', { col: '#ff9ad5', n: 6 }]], [['sweep', { col: '#ff9ad5', n: 8 }], ['nova', c('#ff9ad5')]]],
  // Nel grubunun diğer ikisi: Don ağır çarpar, Peshce hızlı ve kaçak
  don: [[['charge', { n: 1, dmg: 26 }], ['leap', {}]], [['charge', { n: 2, dmg: 26 }], ['leap', {}], ['nova', c('#6aa0ff')]]],
  peshce: [[['charge', { n: 2, dmg: 20 }], ['sweep', { col: '#6affc0', n: 5 }]], [['blink', { dmg: 22 }], ['charge', { n: 3, dmg: 20 }], ['rain', { n: 6, col: '#6affc0', pool: true }]]],
  kaboom: [
    [['rain', { n: 6, col: '#ff7a2a' }], ['nova', c('#ff7a2a')]],
    [['charge', { n: 2 }], ['rain', { n: 8, col: '#ff7a2a', pool: true }], ['nova', { col: '#ff7a2a', n: 20 }]],
    [['vortex', c('#ff7a2a')], ['rain', { n: 10, col: '#ff7a2a', pool: true }], ['charge', { n: 3 }]],
  ],
  // ITSUGO: kılıç ustası; çapraz kesikler, art arda çarpmalar, arkana ışınlanıp kesme.
  itsugo: [
    [['slashX', { dmg: 28 }], ['charge', { n: 2, dmg: 28 }]],
    [['slashX', { n: 2, dmg: 28 }], ['charge', { n: 3, dmg: 28 }], ['blink', { dmg: 28 }]],
    [['blink', { dmg: 30 }], ['slashX', { n: 3, dmg: 30 }], ['charge', { n: 3, len: 480, dmg: 30 }]],
  ],
  windLord: [
    [['sweep', c('#bfe8ff')], ['vortex', { col: '#bfe8ff', force: 120 }]],
    [['sweep', { col: '#bfe8ff', n: 9 }], ['spiral', { arms: 4, col: '#bfe8ff' }], ['vortex', c('#bfe8ff')]],
    [['blink', { away: true, nova: 14, col: '#bfe8ff' }], ['sweep', { col: '#bfe8ff', n: 11, spread: 2 }], ['vortex', { col: '#bfe8ff', force: 180 }]],
  ],
  vesper: [
    [['blink', { col: '#cfd8ff' }], ['sweep', c('#cfd8ff')]],
    [['blink', { col: '#cfd8ff' }], ['slashX', { n: 2 }], ['blink', { away: true, nova: 12, col: '#cfd8ff' }]],
    [['blink', { col: '#cfd8ff' }], ['slashX', { n: 2 }], ['blink', { col: '#cfd8ff' }], ['sweep', { col: '#cfd8ff', n: 10, spread: 2 }]],
  ],
  kronos: [
    [['nova', c('#6f7bff')], ['rain', { n: 6, col: '#6f7bff' }]],
    [['vortex', c('#6f7bff')], ['rain', { n: 8, col: '#6f7bff' }], ['spiral', { arms: 3, col: '#6f7bff' }]],
    [['vortex', c('#6f7bff')], ['spiral', { arms: 5, col: '#6f7bff', spin: 2 }], ['nova', { col: '#6f7bff', r: 240 }]],
  ],
  iceDragon: [
    [['breath', c('#8fd8ff')], ['leap', { r: 110 }]],
    [['breath', { col: '#8fd8ff', w: 0.6 }], ['rain', { n: 7, col: '#8fd8ff' }], ['leap', { r: 110, ring: 10 }]],
    [['leap', { n: 2, ring: 12 }], ['breath', { col: '#8fd8ff', w: 0.7 }], ['spiral', { arms: 4, col: '#8fd8ff' }]],
  ],
  fireLord: [
    [['breath', c('#ff8a3d')], ['rain', { n: 5, pool: true, col: '#ff5a1a' }]],
    [['breath', { col: '#ff8a3d', w: 0.6 }], ['nova', { col: '#ff8a3d', pool: true }], ['rain', { n: 7, pool: true, col: '#ff5a1a' }]],
    [['vortex', c('#ff8a3d')], ['breath', { col: '#ff8a3d', w: 0.7 }], ['rain', { n: 9, pool: true, col: '#ff5a1a' }]],
  ],
  raiden: [
    [['sweep', c('#ffe066')], ['rain', { n: 6, col: '#ffe066' }]],
    [['sweep', { col: '#ffe066', n: 9 }], ['slashX', { n: 2 }], ['rain', { n: 8, col: '#ffe066' }]],
    [['blink', { away: true, nova: 14, col: '#ffe066' }], ['sweep', { col: '#ffe066', n: 11, spread: 2 }], ['slashX', { n: 3 }]],
  ],
  crimsonGolem: [
    [['leap', { r: 120 }], ['charge', { dmg: 34 }]],
    [['leap', { r: 120, ring: 10 }], ['nova', c('#d94a3f')], ['charge', { n: 2, dmg: 34 }]],
    [['leap', { n: 2, r: 120, ring: 12 }], ['charge', { n: 3, dmg: 34 }], ['nova', { col: '#d94a3f', r: 240 }]],
  ],
  ironTitan: [
    [['leap', { r: 130, dmg: 40 }], ['nova', { r: 240, col: '#c0c8d8' }]],
    [['leap', { r: 130, ring: 12, dmg: 40 }], ['charge', { dmg: 40 }], ['nova', { r: 240, col: '#c0c8d8' }]],
    [['leap', { n: 2, r: 130, ring: 12, dmg: 40 }], ['charge', { n: 2, dmg: 40 }], ['nova', { r: 260, n: 20, col: '#c0c8d8' }]],
  ],
  nefer: [
    [['vortex', c('#e0c070')], ['rain', { n: 5, pool: true, col: '#c9a560' }]],
    [['sweep', c('#e0c070')], ['vortex', c('#e0c070')], ['rain', { n: 7, pool: true, col: '#c9a560' }]],
    [['blink', { away: true, nova: 12, col: '#e0c070' }], ['vortex', { col: '#e0c070', force: 190 }], ['sweep', { col: '#e0c070', n: 10 }]],
  ],
  magmor: [
    [['breath', c('#ff5a1a')], ['leap', { ring: 10 }]],
    [['breath', { col: '#ff5a1a', w: 0.6 }], ['rain', { n: 7, pool: true, col: '#ff5a1a' }], ['leap', { ring: 12 }]],
    [['nova', { col: '#ff5a1a', pool: true, r: 230 }], ['breath', { col: '#ff5a1a', w: 0.7 }], ['leap', { n: 2, ring: 12 }]],
  ],
  ancientSpirit: [
    [['spiral', { arms: 4, col: '#ffd84f' }], ['nova', c('#ffd84f')]],
    [['sweep', { col: '#ffd84f', n: 9 }], ['spiral', { arms: 5, col: '#ffd84f' }], ['nova', c('#ffd84f')]],
    [['vortex', c('#ffd84f')], ['blink', { away: true, nova: 16, col: '#ffd84f' }], ['sweep', { col: '#ffd84f', n: 12, spread: 2.4 }], ['guard', { waves: 4, n: 18 }]],
  ],
  itachi: [
    [['slashX', { dmg: 26 }], ['blink', { col: '#c01030' }]],
    [['breath', { col: '#301018', w: 0.6 }], ['slashX', { n: 2 }], ['blink', { col: '#c01030' }]], // amaterasu: kara alevler
    [['spiral', { arms: 5, col: '#201018' }], ['breath', { col: '#301018', w: 0.7 }], ['blink', { away: true, nova: 14, col: '#c01030' }], ['slashX', { n: 3 }]], // kargalar
  ],
  kakashi: [
    [['charge', { n: 2, dmg: 30 }], ['slashX', {}]], // chidori
    [['charge', { n: 3, dmg: 30 }], ['blink', { col: '#9bd8ff' }], ['slashX', { n: 2 }]],
    [['sweep', { col: '#9bd8ff', n: 9 }], ['charge', { n: 3, dmg: 32, stun: 1.2 }], ['blink', { col: '#9bd8ff' }]],
  ],
  pain: [
    [['vortex', { col: '#ff9a3a', r: 200 }], ['rain', { n: 6, col: '#ff9a3a' }]],
    [['nova', { col: '#ff9a3a', r: 260 }], ['vortex', { col: '#ff9a3a', force: 180 }], ['rain', { n: 8, col: '#ff9a3a' }]],
    [['vortex', { col: '#ff9a3a', force: 200 }], ['spiral', { arms: 5, col: '#ff9a3a' }], ['nova', { col: '#ff9a3a', r: 280, n: 22 }]],
  ],
  kenpachi: [
    [['charge', { n: 2, dmg: 34 }], ['slashX', { w: 60, dmg: 32 }]],
    [['leap', { r: 110, dmg: 40 }], ['charge', { n: 2, dmg: 36 }], ['slashX', { n: 2, w: 60 }]],
    [['charge', { n: 3, dmg: 38 }], ['nova', { col: '#e04a3a', r: 220 }], ['leap', { n: 2, r: 110 }]],
  ],
  byakuro: [
    [['spiral', { arms: 5, col: '#ffb0d0' }], ['blink', { col: '#ffb0d0' }]],
    [['sweep', { col: '#ffb0d0', n: 9 }], ['spiral', { arms: 6, col: '#ffb0d0' }], ['blink', { col: '#ffb0d0' }]],
    [['slashX', { n: 2 }], ['sweep', { col: '#ffb0d0', n: 12, spread: 2.4 }], ['guard', { waves: 4, n: 20, col: '#ffb0d0' }]],
  ],
  ulkiora: [
    [['sweep', c('#37f08a')], ['blink', { col: '#37f08a' }]],
    [['nova', c('#37f08a')], ['sweep', { col: '#37f08a', n: 9 }], ['blink', { col: '#37f08a' }]],
    [['vortex', c('#37f08a')], ['sweep', { col: '#37f08a', n: 12, spread: 2.2 }], ['blink', { away: true, nova: 16, col: '#37f08a' }]],
  ],
  grimmjow: [
    [['charge', { n: 2, dmg: 32 }], ['slashX', {}]],
    [['leap', { r: 100 }], ['charge', { n: 3, dmg: 32 }], ['slashX', { n: 2 }]],
    [['charge', { n: 4, len: 480, dmg: 34 }], ['sweep', { col: '#4ac8ff', n: 9 }], ['leap', { n: 2, r: 100, ring: 10 }]],
  ],
  aizen: [
    [['slashX', {}], ['blink', { col: '#c08aff' }]],
    [['sweep', { col: '#c08aff', n: 9 }], ['slashX', { n: 2 }], ['blink', { col: '#c08aff' }]],
    [['nova', { col: '#c08aff', r: 240 }], ['spiral', { arms: 5, col: '#c08aff' }], ['slashX', { n: 3 }], ['blink', { away: true, nova: 16, col: '#c08aff' }]],
  ],
  frieza: [
    [['sweep', c('#d070ff')], ['rain', { n: 6, col: '#d070ff' }]],
    [['sweep', { col: '#d070ff', n: 9 }], ['nova', c('#d070ff')], ['rain', { n: 8, col: '#d070ff' }]],
    [['vortex', c('#d070ff')], ['nova', { col: '#d070ff', r: 260, n: 22 }], ['sweep', { col: '#d070ff', n: 12, spread: 2.4 }]],
  ],
  sukuna: [
    [['slashX', { n: 2, dmg: 30 }], ['charge', { dmg: 34 }]],
    [['sweep', { col: '#ff3a5a', n: 9 }], ['slashX', { n: 2, dmg: 30 }], ['charge', { n: 2, dmg: 34 }]],
    [['slashX', { n: 3, dmg: 32 }], ['nova', { col: '#ff3a5a', r: 240 }], ['breath', { col: '#ff7a2a', w: 0.7 }]], // fuga: ateş oku
  ],
};

// ITSUGO KIZIL MOD (yeniden doğunca): yanan çarpmalar (iz bırakır), ışınlanıp kesme, kızıl süpürme.
export const ITSUGO_CRIMSON = [
  [['charge', { n: 3, dmg: 32, stun: 1.2 }], ['slashX', { n: 2, t: 0.75, dmg: 32 }], ['blink', { nova: 12, col: '#ff3a2a', dmg: 32 }]],
  [['blink', { nova: 14, col: '#ff3a2a', dmg: 32 }], ['sweep', { col: '#ff3a2a', n: 9 }], ['charge', { n: 4, dmg: 34 }], ['slashX', { n: 3, t: 0.7 }]],
  [['sweep', { col: '#ff3a2a', n: 12, spread: 2.4 }], ['charge', { n: 4, len: 520, dmg: 36 }], ['blink', { nova: 16, col: '#ff3a2a', dmg: 34 }], ['slashX', { n: 3, t: 0.65 }]],
];
