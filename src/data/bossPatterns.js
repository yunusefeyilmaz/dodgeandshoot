// BOSS SALDIRI KALIPLARI: [[faz 1], [faz 2 (%66 can)], [faz 3 (%33 can)]]. Her tur bitince boss YORULUR (açık: hasar ×1.6).
// Her bossun EN AZ 3 İMZA HAMLESİ var (systems/boss/signatures.js) — başka bossta olmayan, adına/temasına özel mekanikler.
// Ortak hamleler (leap, charge, breath, rain, spiral, nova, sweep, slashX, blink, vortex, guard, seal, shrink) sadece ara dolgu.
// Arena kapatma (seal) sadece temaya uyan bosslarda: Nefer (kum fırtınası), Ragor (sunak), Mira (son faz);
// arena daralma (shrink): Borak (savaş aurası) ve Demir Titan.
const c = (col) => ({ col });

export const BOSS_PATTERNS = {
  // GÖLGE BEKÇİ (ilk boss, öğretici): gölge elleri, gölge kafesi, gölge aynası
  shadowWarden: [
    [['shadowGrasp'], 'charge', ['spiral', { arms: 2, spin: 1.2, dur: 2.2 }]],
    [['shadowGrasp'], ['shadowCage'], ['charge', { n: 2 }], 'leap'],
    [['shadowMirror'], ['shadowCage'], ['shadowGrasp'], ['charge', { n: 2 }], ['guard', { waves: 3, n: 12 }]],
  ],
  // KAN RAHİBİ: kan totemleri (kır yoksa iyileşir), kan izi (durma), kalp atışı (halkadaki açıklık)
  bloodPriest: [
    [['heartbeat'], ['siphon', c('#ff2a4a')], ['bloodTrail']],
    [['bloodTotems'], ['heartbeat'], ['siphon', { dur: 3, col: '#ff2a4a' }], ['bloodTrail']],
    [['bloodTotems'], ['bloodTrail'], ['heartbeat'], ['siphon', { dur: 3, heal: 4, col: '#ff2a4a' }], ['heartbeat']],
  ],
  // MIRA grubu: Mira mermileri yutup Yutan Işın ile tükürür; Bodo göbek şoku (iter); Pip sümük halkası
  mira: [[['devourBeam'], ['sweep', { col: '#ff9ad5', n: 6 }]], [['devourBeam'], ['sweep', { col: '#ff9ad5', n: 8 }], ['seal', { col: '#ff9ad5' }]]],
  bodo: [[['bellyShock'], ['charge', { n: 1, dmg: 26 }]], [['bellyShock'], ['charge', { n: 2, dmg: 26 }], ['bellyShock']]],
  pip: [[['slimeRing'], ['charge', { n: 2, dmg: 20 }]], [['slimeRing'], ['blink', { dmg: 22 }], ['charge', { n: 3, dmg: 20 }]]],
  // KABOOM: zıplayan bombalar, mega bomba, halı bombardımanı
  kaboom: [
    [['bounceBombs'], ['carpetBomb'], ['nova', c('#ff7a2a')]],
    [['megaBomb'], ['bounceBombs'], ['carpetBomb'], ['charge', { n: 2 }]],
    [['carpetBomb'], ['megaBomb'], ['bounceBombs'], ['charge', { n: 3 }], ['megaBomb']],
  ],
  // REN: crimsonArc (hilal dalga), yankı kesikleri, iaido (arenayı bölen kesik)
  ren: [
    [['crimsonArc'], ['charge', { n: 2, dmg: 28 }], ['iaido']],
    [['echoSlash'], ['crimsonArc'], ['iaido'], ['slashX', { n: 2, dmg: 28 }]],
    [['iaido'], ['echoSlash'], ['crimsonArc'], ['charge', { n: 3, len: 480, dmg: 30 }], ['echoSlash']],
  ],
  // RÜZGAR EFENDİSİ: hortumlar, rüzgar seli (sürüklenme), fırtınanın gözü (YANINA gel)
  windLord: [
    [['tornadoes'], ['gale'], ['sweep', c('#bfe8ff')]],
    [['stormEye'], ['tornadoes'], ['gale'], ['spiral', { arms: 4, col: '#bfe8ff' }]],
    [['tornadoes'], ['stormEye'], ['gale'], ['sweep', { col: '#bfe8ff', n: 11, spread: 2 }], ['stormEye']],
  ],
  // VESPER: yarasa sürüsü, gece avı, ay ışığı
  vesper: [
    [['batSwarm'], ['moonbeam'], ['blink', { col: '#cfd8ff' }]],
    [['nightHunt'], ['moonbeam'], ['batSwarm'], ['slashX', { n: 2 }]],
    [['nightHunt'], ['batSwarm'], ['moonbeam'], ['blink', { col: '#cfd8ff' }], ['nightHunt']],
  ],
  // ZEHİR KRALİÇE: yumurtalar (kır), asit çiçekleri (büyür), diken halkaları; faz 3'te üç yöne nefes duruyor
  venomQueen: [
    [['breath', { col: '#7bd94a' }], ['venomEggs'], ['acidBloom']],
    [['spikeRings'], ['venomEggs'], ['breath', { col: '#7bd94a', w: 0.6 }], ['acidBloom']],
    [['breath', { col: '#7bd94a', w: 0.7 }], ['spikeRings'], ['venomEggs'], ['acidBloom'], ['guard', { waves: 4, n: 18, col: '#9bff6a' }]],
  ],
  // KRONOS: zaman durdu (donan mermiler), saat kolları (dönen ışınlar), geri sar (eski yerine çekilirsin)
  kronos: [
    [['clockHands'], ['rain', { n: 6, col: '#6f7bff' }], ['rewind']],
    [['timeStop'], ['clockHands'], ['rewind'], ['vortex', c('#6f7bff')]],
    [['timeStop'], ['rewind'], ['clockHands'], ['spiral', { arms: 5, col: '#6f7bff', spin: 2 }], ['timeStop']],
  ],
  // BUZ EJDERİ: buz zemini (kayarsın), mutlak sıfır (sütunun arkasına saklan), çığ
  iceDragon: [
    [['breath', c('#8fd8ff')], ['iceFloor'], ['avalanche']],
    [['absoluteZero'], ['iceFloor'], ['avalanche'], ['leap', { r: 110, ring: 10 }]],
    [['iceFloor'], ['absoluteZero'], ['avalanche'], ['breath', { col: '#8fd8ff', w: 0.7 }], ['absoluteZero']],
  ],
  // ATEŞ LORDU: alev duvarı (tek açıklık), meteor, anka dalışı
  fireLord: [
    [['flameWall'], ['breath', c('#ff8a3d')], ['meteor']],
    [['phoenixDive'], ['flameWall'], ['meteor'], ['breath', { col: '#ff8a3d', w: 0.6 }]],
    [['meteor'], ['flameWall'], ['phoenixDive'], ['breath', { col: '#ff8a3d', w: 0.7 }], ['flameWall']],
  ],
  // RAİDEN: paratonerler, fırtına bulutu (kovalar), yıldırım hızı (zikzak)
  raiden: [
    [['rods'], ['sweep', c('#ffe066')], ['lightningStep']],
    [['stormCloud'], ['rods'], ['lightningStep'], ['sweep', { col: '#ffe066', n: 9 }]],
    [['rods'], ['stormCloud'], ['lightningStep'], ['sweep', { col: '#ffe066', n: 11, spread: 2 }], ['lightningStep']],
  ],
  // KIZIL GOLEM: kaya yuvarlama, kaya yörüngesi, yer yarıkları
  crimsonGolem: [
    [['boulder'], ['leap', { r: 120 }], ['fissures']],
    [['orbitRocks'], ['boulder'], ['fissures'], ['leap', { r: 120, ring: 10 }]],
    [['fissures'], ['orbitRocks'], ['boulder'], ['leap', { n: 2, r: 120, ring: 12 }], ['orbitRocks']],
  ],
  // DEMİR TİTAN (kalkan kristalleri ayrıca): roket yumruk (geri döner), hidrolik pres, çelik kasırga
  ironTitan: [
    [['rocketFist'], ['leap', { r: 130, dmg: 40 }], ['press']],
    [['steelSpin'], ['rocketFist'], ['press'], ['leap', { r: 130, ring: 12, dmg: 40 }]],
    [['shrink', {}], ['press'], ['steelSpin'], ['rocketFist'], ['press']],
  ],
  // NEFER: mumyalar, kum mezarı (çeker), Ra'nın ışınları (dönen çarpı); kum fırtınası mühürü
  nefer: [
    [['raRays'], ['quicksand'], ['mummies']],
    [['quicksand'], ['raRays'], ['seal', { col: '#e0c070' }], ['mummies']],
    [['mummies'], ['raRays'], ['seal', { col: '#e0c070' }], ['quicksand'], ['raRays']],
  ],
  // MAGMOR: lav damaları, magma yükselişi (taş adacıklar), magma çekirdekleri
  magmor: [
    [['lavaChecker'], ['breath', c('#ff5a1a')], ['magmaCores']],
    [['magmaRise'], ['lavaChecker'], ['magmaCores'], ['leap', { ring: 12 }]],
    [['magmaCores'], ['magmaRise'], ['lavaChecker'], ['breath', { col: '#ff5a1a', w: 0.7 }], ['magmaRise']],
  ],
  // KADİM RUH: yargı ışıkları (sarmal), ruh alevleri, kadim hafıza (başka bossun hamlesini taklit)
  ancientSpirit: [
    [['judgement'], ['wisps'], ['spiral', { arms: 4, col: '#ffd84f' }]],
    [['mimic'], ['judgement'], ['wisps'], ['mimic']],
    [['wisps'], ['mimic'], ['judgement'], ['mimic'], ['guard', { waves: 4, n: 18 }]],
  ],
  // BARAN (karşı duruşu ayrıca): ki dalgası, şimşek tekmeler, yüz el
  baran: [
    [['hops'], ['flurry'], ['kiBeam']],
    [['kiBeam'], ['hops'], ['flurry'], ['charge', { n: 3, dmg: 28 }]],
    [['flurry'], ['kiBeam'], ['hops'], ['charge', { n: 4, len: 460, dmg: 30, stun: 1.2 }], ['kiBeam']],
  ],
  // KORVİN: blackFlame (peşinden yayılan kara alev), karga bölünmesi, spiritGuard
  korvin: [
    [['blackFlame'], ['slashX', { dmg: 26 }], ['crowSplit']],
    [['crowSplit'], ['blackFlame'], ['spiritGuard'], ['slashX', { n: 2 }]],
    [['spiritGuard'], ['crowSplit'], ['blackFlame'], ['slashX', { n: 3 }], ['spiritGuard']],
  ],
  // SEIRAN: thunderHunt avı, riftStep, su ejderhası
  seiran: [
    [['thunderHunt'], ['waterDragon'], ['slashX', {}]],
    [['riftStep'], ['thunderHunt'], ['waterDragon'], ['blink', { col: '#9bd8ff' }]],
    [['thunderHunt'], ['riftStep'], ['waterDragon'], ['sweep', { col: '#9bd8ff', n: 9 }], ['thunderHunt']],
  ],
  // ORBIS: itme dalgası (iter), çekim çekirdeği (çekirdek), demir füzeler
  orbis: [
    [['repulsion'], ['ironMissiles'], ['rain', { n: 6, col: '#ff9a3a' }]],
    [['gravityWell'], ['repulsion'], ['ironMissiles'], ['nova', { col: '#ff9a3a', r: 260 }]],
    [['repulsion'], ['gravityWell'], ['ironMissiles'], ['repulsion'], ['ironMissiles']],
  ],
  // BORAK: dev kesik, çılgın hücum, savaş aurası dalgaları; son fazda baskı arenayı daraltır
  borak: [
    [['bigCut'], ['charge', { n: 2, dmg: 34 }], ['auraWaves']],
    [['berserk'], ['bigCut'], ['auraWaves'], ['charge', { n: 2, dmg: 36 }]],
    [['shrink', {}], ['berserk'], ['bigCut'], ['auraWaves'], ['berserk']],
  ],
  // LAVIN: petalArms (dönen yaprak kolları), bladeRing (kılıç halkası hapsi), yaprak küresi (kapanan küre)
  lavin: [
    [['petalArms'], ['blink', { col: '#ffb0d0' }], ['petalSphere']],
    [['bladeRing'], ['petalArms'], ['petalSphere'], ['sweep', { col: '#ffb0d0', n: 9 }]],
    [['petalArms'], ['bladeRing'], ['petalSphere'], ['slashX', { n: 2 }], ['petalArms']],
  ],
  // VELKOR: voidLance (gecikmeli dev patlama), takip eden chargeBeam, kara kanatlar (yanları süpürür)
  velkor: [
    [['voidTrack'], ['blink', { col: '#c060ff' }], ['voidLance']],
    [['wings'], ['voidTrack'], ['voidLance'], ['blink', { col: '#c060ff' }]],
    [['voidLance'], ['wings'], ['voidTrack'], ['voidLance'], ['wings']],
  ],
  // ZARK: pençe yarığı (paralel pençe izleri), mavi kükreme, panter hücumu
  zark: [
    [['pounce'], ['clawRend'], ['charge', { n: 2, dmg: 32 }]],
    [['roarBeam'], ['clawRend'], ['pounce'], ['leap', { r: 100 }]],
    [['clawRend'], ['pounce'], ['roarBeam'], ['charge', { n: 4, len: 480, dmg: 34 }], ['roarBeam']],
  ],
  // VALEN (sahte kopyaları ayrıca): shadowTomb (kara tabut), fırtına küresi (süzülen şimşek küresi), serap (yer değiştirme)
  valen: [
    [['shadowTomb'], ['slashX', {}], ['stormOrb']],
    [['mirageSwap'], ['shadowTomb'], ['stormOrb'], ['sweep', { col: '#c08aff', n: 9 }]],
    [['mirageSwap'], ['stormOrb'], ['shadowTomb'], ['mirageSwap'], ['slashX', { n: 3 }]],
  ],
  // ZORVAK (formları ayrıca): yıldız ışınları, süpernova, yıldız diskleri
  zorvak: [
    [['starBeam'], ['starDiscs'], ['rain', { n: 6, col: '#e0a030' }]],
    [['supernova'], ['starBeam'], ['starDiscs'], ['nova', c('#e0a030')]],
    [['starDiscs'], ['supernova'], ['starBeam'], ['starBeam'], ['supernova']],
  ],
  // RAGOR: parçala (ızgara kesik), ayır (üstüne üç kesik), flameArrow (ateş oku); sunak son fazlarda alanı mühürler
  ragor: [
    [['gridCut'], ['cleave'], ['charge', { dmg: 34 }]],
    [['flameArrow'], ['gridCut'], ['cleave'], ['seal', { col: '#ff3a5a' }]],
    [['gridCut'], ['flameArrow'], ['seal', { col: '#ff3a5a' }], ['cleave'], ['flameArrow']],
  ],
};

// REN KIZIL MOD (yeniden doğunca): imza hamleleri daha sık ve kızıl, araya yanan çarpmalar.
export const REN_CRIMSON = [
  [['echoSlash'], ['charge', { n: 3, dmg: 32, stun: 1.2 }], ['crimsonArc', { ph: 1 }], ['iaido']],
  [['iaido'], ['crimsonArc', { ph: 2 }], ['echoSlash'], ['charge', { n: 4, dmg: 34 }]],
  [['crimsonArc', { ph: 2 }], ['iaido'], ['echoSlash'], ['iaido'], ['charge', { n: 4, len: 520, dmg: 36 }]],
];
