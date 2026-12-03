// Oyunun tek paylaşılan durum nesnesi. Sistemler buradan okur/yazar.
export const W = 2400,
  H = 1800; // dünya boyutu (oynanabilir alan; kamera oyuncuyu hep ortalar, dışarısı manzara)
export const state = {
  touch: { x: 0, y: 0, active: false },
  ents: [],
  projs: [],
  pickups: [],
  fx: [],
  texts: [],
  deaths: [],
  bubbles: [], // konuşma balonları (bossların son sözleri): systems/boss/deathFx.js
  lines: [],
  flash: 0,
  abStats: {},
  cardKills: {},
  pois: [],
  props: [], // kalıcı dünya nesneleri (yere saplı kılıç): systems/run/sideQuests.js
  quests: [], // yan görevler (kılıcı al, yıkıntıyı ara...)
  relic: null, // özel eşya yuvası (satılamaz)
  obstacles: [], // haritadaki katı nesneler (taş, yıkıntı, ağaç): systems/run/obstacles.js
  rubble: [], // boss saldırısıyla kırılan engeller (boss ölünce geri gelir)
  prompt: null,
  curse: null,
  hitstop: 0,
  vacuum: 0,
  bannerQ: [],
  waypoint: null,
  runTime: 0,
  bestStreakRun: 0,
  arena: {
    mines: [],
    waves: [],
    pillars: [],
    dark: null,
    ring: null,
    wind: null,
  },
  rerolls: 2,
  banishes: 1,
  banned: [],
  mut: {
    crowd: 1,
    coinMul: 1,
    itemMul: 1,
    enemySpeed: 1,
    enemyHp: 1,
    explode: false,
  },
  mutators: [],
  heat: 0,
  obj: null,
  trial: null,
  hitsTaken: 0,
  bossKillsRun: 0,
  parts: [],
  teles: [],
  zones: [],
  spawnAt: null,
  target: null,
  pets: [],
  petSlots: 1,
  petSkillSlots: 2,
  rings: [],
  shake: 0,
  picked: [],
  mode: 'menu',
  streak: 0,
  streakT: 0,
  pendingClass: false,
  player: null,
  coins: 0,
  xp: 0,
  level: 1,
  kills: 0,
  paused: false,
  over: false,
  msg: '',
  msgT: 0,
  wave: {
    n: 0,
    phase: 'idle',
    toSpawn: 0,
    timer: 0,
    cd: 4, // ilk tur: koşu başlayınca birkaç saniye hazırlık
    auto: true, // otomatik tur varsayılan açık; oyuncu HUD'dan kapatabilir
    bossPending: false,
  },
  upgradeLevels: {},
  inventory: Array(10).fill(null),
  view: { w: 800, h: 500, x: 0, y: 0 },
  classSlots: 2,
  weapon: null,
  showMagnet: false,
  combos: [],
};
export const toast = (s) => {
  state.msg = s;
  state.msgT = 2.5;
};
export const rnd = (a, b) => a + Math.random() * (b - a);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
