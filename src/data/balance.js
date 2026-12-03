// Tüm denge ayarları tek yerde.
export const BAL = {
  skillSlots: 3, // kartla alınan yetenek sınırı (silah ve atılma hariç; data/cards.js slotsFull). Alt bardan bırakılabilir
  weaponEvoLevel: 10, // bu oyuncu seviyesinde silah evrimi kartları gelir
  tempoStart: 1.3, // başlangıçta saldırı/yetenek bekleme süreleri bu kadar uzun…
  tempoFadeWave: 12, // …ve bu tura kadar doğrusal olarak normale (×1) iner
  // UYARLANABİLİR ZORLUK (waves.js adaptWave): iki yönlü ama YUMUŞAK. Ölçüt "tek atma oranı" (tek vuruşta ölen düşman payı).
  // Hedef oran ilerledikçe düşer: erken turlarda çoğu düşman tek atılır, geç oyunda daha az. Tur başına can çarpanı en çok
  // +%5 artar / -%6 azalır; üst sınır da turla birlikte yavaş yükselir (erken oyunda neredeyse hiç zorlaşmaz).
  adaptOneShot0: 0.7, // adaptFrom turunda hedef tek atma oranı (0.9'du: çoğu oyuncu altında kalıp sürekli yardım alıyordu)
  adaptOneShotPerWave: 0.016, // her tur hedef bu kadar düşer
  adaptOneShotMin: 0.3, // geç oyunda bile düşmanların ~%30'u tek atılabilir
  adaptGain: 0.25, // (gerçek oran - hedef) bu katsayıyla adım olur
  adaptStepUp: 0.05,
  adaptStepDown: 0.03, // yardım yavaş gelir ve yalnızca gerçekten zorlanınca (waves.js adaptWave)
  adaptCapPerWave: 0.035, // can çarpanı tavanı: 1 + 0.035 × (tur - adaptFrom)
  adaptMax: 2.5,
  adaptMin: 0.75, // en fazla yardım: düşman canı ×0.75
  adaptHold: 2, // boss yenildikten sonra 2 tur zorluk artmaz: oyuncu yeni gücünü hissetsin
  adaptHurtLow: 1.2,
  adaptHurtHigh: 2.5, // turda maks canının 2.5 katı hasar aldıysan zorlanıyorsun (10'du: hiç tetiklenmiyordu)
  adaptDmgUp: 1.04,
  adaptDmgDown: 0.94,
  adaptDmgCapPerWave: 0.02, // düşman hasarı tavanı: 1 + 0.02 × (tur - 10), en çok adaptDmgMax
  adaptDmgMax: 1.6,
  adaptDmgMin: 0.75, // ikinci kontrolcü: tur başına alınan hasar (maks cana oranı) çok düşükse düşman hasarı artar
  adaptFrom: 6,
  adaptTarget0: 32,
  adaptTargetPerWave: 0.5,
  adaptTargetMax: 55,
  adaptDmg: 0.6, // can çarpanının düşman hasarına yansıyan payı
  enemyHpCube: 0.0002,
  enemyPenPerWave: 0.004,
  enemyPenMax: 0.2,
  enemyLethPerWave: 0.5,
  enemyDmgQuad: 0.0015,
  armorPerWave: 0.3,
  mrPerWave: 0.2,
  bossHpCube: 0.00006,
  bossDpsCap: 0.12,
  bossDpsCapLate: 0.06, // 20. turdan sonra boss saniyede en çok canının %6'sını kaybeder (en az ~17 sn)
  bossLateHp: 0.07, // 20. turdan sonra boss canı tur başına +%7 (25: ×1.35, 35: ×2.05, 50: ×3.1) // geç oyun eğrileri (kübik/kuadratik), düşman zırhı/MR tur başına, boss saniyede en çok bu oranda can kaybeder
  itemDropBase: 0.015, // eşya çok geliyordu: düşüş şansı yarıdan aşağı indirildi
  itemDropLuck: 0.0005,
  itemDropMax: 0.06,
  itemLife: 60, // item şansı (düşman başına), yerde kalma süresi
  enemyHp: 2.2,
  enemyHpPerWave: 0.24,
  enemyHpQuad: 0.004,
  enemyDmgPerWave: 0.09, // normal düşman can: taban * (1 + n*a + n²*b)
  bossHp: 8,
  bossHpPerWave: 0.1,
  bossHpQuad: 0.008,
  bossDmg: 1.6,
  bossDmgEarly: [0.4, 0.8], // 1. boss (5. tur) %40, 2. boss (10. tur) %20 daha az vurur: öğrenme payı
  miniHp: 6,
  waveBase: 10,
  wavePerWave: 2.7, // tur başına eklenen düşman (3.4'tü: kalabalık çok hızlı artıyordu)
  groupEvery: 4, // her 4 turda bir kerede doğan grup 1 büyür (3'tü)
  spawnBase: 0.7,
  spawnDecay: 0.012,
  spawnMin: 0.12,
  swarmBase: 30,
  swarmPerWave: 2,
  swarmMax: 90,
  coinMul: 0.55,
  coinLife: 25,
  enemyHitCap: 0.35,
  bossHitCap: 0.5,
  upgradeGrowth: 0.08,
  shopCostMul: 1.6, // altın kazancı ve mağaza fiyatı çarpanı
  minCd: { weapon: 0.16, skill: 0.3 }, // en kısa bekleme (atış hızı/haste ne kadar artsa da)
};
// Stat üst sınırları: hiçbir kart/item/upgrade yığını bunları aşamaz
// SERT LİMİTLER: kart + evrim + altın ağacı + menü ağaçları birlikte sınıra ancak geç oyunda dayanmalı (yoksa yükseltmeler boşa gider)
export const CAPS = {
  critChance: 1,
  critDmg: 6,
  armorPen: 0.8,
  magicPen: 0.8,
  lifesteal: 0.35,
  omnivamp: 0.35,
  attackSpeed: 4.5,
  speed: 450,
  magnet: 600,
  poison: 2.2,
  chain: 1.8,
  slow: 0.75,
  voidShred: 0.8,
  knockback: 1000,
  blast: 0.8,
  blastPower: 3.5,
  blastCount: 6,
  multishot: 6,
  pierce: 8,
  regen: 20,
  backstab: 3.5,
  effPower: 3,
  resPen: 0.8,
  haste: 400,
  area: 4,
  dashCharges: 5,
  dashIframe: 0.6,
  dashBlast: 5,
  dashTrail: 4,
  ricochet: 5,
  homing: 12,
  projSpeed: 3.5,
  focus: 0.3,
  crescent: 4,
  surge: 4,
  volley: 4,
  pull: 160,
  killNova: 2,
  fifthBlast: 4,
  orbitCount: 6,
  orbitSpeed: 2.8,
};
// OYUN TEMPOSU: n. turda tüm saldırı/yetenek bekleme sürelerinin çarpanı (oyuncu + düşman). Başta yavaş, BAL.tempoFadeWave'de ×1.
export const tempoAt = (n) => 1 + (BAL.tempoStart - 1) * Math.max(0, 1 - n / BAL.tempoFadeWave);
