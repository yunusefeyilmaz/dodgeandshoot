// Stat adları (Başlık Düzeni, kısaltma yok) ve açıklamaları. Açıklamalar oyunun GERÇEK formüllerini anlatır:
// damage.js (dealDamage), helpers.js (power), update.js (bekleme), dash.js, rewards.js, rarity.js.
import { CAPS } from '../data/balance.js';
const pc = (v) => '%' + Math.round(v * 100);
export const LABELS = {
  ad: 'Saldırı Gücü',
  ap: 'Büyü Gücü',
  attackSpeed: 'Saldırı Hızı',
  haste: 'Yetenek Hızlandırma',
  critChance: 'Kritik Şansı',
  critDmg: 'Kritik Hasarı',
  armor: 'Zırh',
  mr: 'Büyü Direnci',
  armorPen: 'Zırh Delme',
  lethality: 'Sabit Zırh Delme',
  magicPen: 'Büyü Delme',
  magicFlat: 'Sabit Büyü Delme',
  maxHp: 'Maksimum Can',
  regen: 'Can Yenileme/sn',
  lifesteal: 'Can Çalma',
  omnivamp: 'Genel Can Çalma',
  speed: 'Hareket Hızı',
  magnet: 'Mıknatıs Menzili',
  luck: 'Şans',
  backstab: 'Arkadan Vuruş',
  area: 'Alan Büyüklüğü',
  pierce: 'Delip Geçme',
  multishot: 'Ek Mermi',
  damage: 'Hasar Çarpanı',
  poison: 'Zehir (vuruş hasarının %)',
  chain: 'Zincir Şimşek (vuruş hasarının %)',
  slow: 'Yavaşlatma',
  voidShred: 'Boşluk Aşındırma',
  knockback: 'Geri İtme',
  effPower: 'Efekt Gücü',
  resPen: 'Efekt Direnci Delme',
  blast: 'Patlama Şansı',
  blastPower: 'Patlama Hasarı (vuruş hasarının %)',
  blastRadius: 'Patlama Alanı',
  blastCount: 'Ek Patlama',
  dashCharges: 'Atılma Hakkı',
  dashCdMul: 'Atılma Bekleme Çarpanı',
  dashBlast: 'Atılma Patlaması',
  dashTrail: 'Atılma İzi',
  dashIframe: 'Atılma Koruması (sn)',
  crescent: 'Hilal Dalgası',
  surge: 'Üçleme',
  volley: 'Ok Yağmuru',
  pull: 'Çekim',
  refreshDash: 'Atılma Yenileme',
  dashSlash: 'Atılma Kesiği',
  ricochet: 'Sekme',
  focus: 'Odak',
  homing: 'Güdüm',
  projSpeed: 'Mermi Hızı',
  killNova: 'Ölüm Patlaması',
  fifthBlast: '5. Vuruş Patlaması',
  rageGain: 'Öfke Kazanımı',
  rageDur: 'Öfke Süresi (sn)',
  stillBonus: 'Nişan Gücü',
  shadowDmg: 'Gölge Hasarı',
  arcanaEvery: 'Arkana Aralığı',
  soulEvery: 'Ruh Hasadı Aralığı',
  soldierMax: 'Asker Sınırı',
  soldierLife: 'Asker Ömrü (sn)',
  orbitCount: 'Ek Tırpan',
  orbitSpeed: 'Dönüş Hızı',
};
const PCT = new Set([
  'critChance',
  'critDmg',
  'armorPen',
  'magicPen',
  'lifesteal',
  'omnivamp',
  'poison',
  'chain',
  'slow',
  'voidShred',
  'resPen',
  'blast',
  'blastPower',
]);
const MUL = new Set([
  'attackSpeed',
  'damage',
  'backstab',
  'area',
  'effPower',
  'blastRadius',
  'dashCdMul',
  'projSpeed',
  'orbitSpeed',
]);
export const DESCS = {
  // — saldırı —
  ad: 'Fiziksel yeteneklerin ve fiziksel silahın her vuruşuna eklenir (yeteneğin oranıyla çarpılarak, çoğunda ×1); sonra Hasar Çarpanı uygulanır.',
  ap: 'Büyü yeteneklerinin ve büyü silahının her vuruşuna eklenir (yeteneğin oranıyla çarpılarak, çoğunda ×1); sonra Hasar Çarpanı uygulanır.',
  damage:
    'Tüm hasarını çarpar: vuruş = (taban + Saldırı/Büyü Gücü) × bu değer. ×3 üstündeki kısmın yalnızca %40’ı sayılır.',
  attackSpeed:
    `Yalnızca silah: silah bekleme süresi bu değere bölünür (en fazla ×${CAPS.attackSpeed}, en kısa 0,16 sn).`,
  haste:
    'Silah, yetenek ve atılma bekleme sürelerini kısaltır: süre × 100/(100+değer). 100 = yarı süre.',
  critChance:
    `Her vuruşun kritik olma ihtimali (en fazla ${pc(CAPS.critChance)}). Zehir, zincir, patlama gibi ek hasarlar kritik olmaz.`,
  critDmg:
    `Kritik vuruşun hasarı bu değerle çarpılır (başlangıç ×1,5, en fazla ×${CAPS.critDmg}).`,
  backstab:
    'Düşmana arkasından vurduğunda hasar bu değerle çarpılır (başlangıç ×1).',
  armorPen:
    `Hedefin zırhının bu yüzdesini yok sayar (en fazla ${pc(CAPS.armorPen)}). Sabit Zırh Delme’den önce uygulanır.`,
  lethality:
    'Yüzde delmeden sonra hedefin zırhından bu kadar düşer (zırh 0’ın altına inmez).',
  magicPen:
    `Hedefin büyü direncinin bu yüzdesini yok sayar (en fazla ${pc(CAPS.magicPen)}). Sabit Büyü Delme’den önce uygulanır.`,
  magicFlat:
    'Yüzde delmeden sonra hedefin büyü direncinden bu kadar düşer (direnç 0’ın altına inmez).',
  // — savunma —
  maxHp:
    'Maksimum can. Tek bir düşman vuruşu bunun en fazla %35’ini (boss %50’sini) götürebilir.',
  armor:
    'Gelen fiziksel hasarı azaltır: alınan hasar × 100/(100+zırh). 100 zırh = %50 az hasar.',
  mr: 'Gelen büyü hasarını azaltır: alınan hasar × 100/(100+direnç). 100 direnç = %50 az hasar.',
  regen: `Saniyede yenilenen can (en fazla ${CAPS.regen}/sn).`,
  lifesteal:
    `Yalnızca silah vuruşları: verdiğin (azaltma sonrası) hasarın bu yüzdesi kadar can kazanırsın (en fazla ${pc(CAPS.lifesteal)}).`,
  omnivamp:
    `Silah, yetenek, zehir, patlama dahil verdiğin tüm hasarın bu yüzdesi kadar can (en fazla ${pc(CAPS.omnivamp)}). Can Çalma ile toplanır.`,
  // — hareket ve şans —
  speed: `Saniyedeki hareket mesafesi (en fazla ${CAPS.speed}).`,
  magnet: 'Altın ve eşyaların sana doğru çekildiği mesafe.',
  luck: 'Kart/eşya/sınıf nadirliğini yükseltir; her puan altın değerini +%1 artırır, eşya düşme şansını biraz yükseltir.',
  knockback:
    'Vuruşta düşmanı iten güç (güçlü düşmanlar ve bosslar kısmen direnir).',
  area: 'Yetenek yarıçapı, menzil ve dönen silah boyutu çarpanı.',
  pierce:
    `Merminin yok olmadan içinden geçebileceği ek düşman sayısı (en fazla ${CAPS.pierce}).`,
  multishot:
    `Mermili yeteneklerde ek mermi, yağmur yeteneklerinde ek vuruş sayısı (en fazla ${CAPS.multishot}).`,
  projSpeed: 'Mermilerin uçuş hızı çarpanı.',
  // — on-hit efektler —
  poison:
    "Her vuruşun (azaltma sonrası) hasarının %X'i kadar zehir, 3 saniyeye yayılır; zırh ve büyü direncini yok sayar. Örn. %35: 100 hasarlık vuruş → 35 zehir.",
  chain:
    "Her vuruş, yakındaki 2 düşmana vuruş hasarının %X'i kadar büyü hasarı (şimşek) atlatır. Örn. %50: 100 hasarlık vuruş → 2 düşmana 50'şer.",
  slow: `Vurulan düşman 1,5 saniye boyunca %X yavaşlar (en fazla ${pc(CAPS.slow)}).`,
  voidShred:
    `Vurulan düşmanın zırhı ve büyü direnci 4 saniye %X azalır (en fazla ${pc(CAPS.voidShred)}); ayrıca vuruşun %X'inin yarısı kadar savunmayı yok sayan boşluk hasarı alır.`,
  effPower:
    'Zehir, Zincir Şimşek, Yavaşlatma ve Boşluk Aşındırma değerlerini çarpar (patlamayı etkilemez).',
  resPen:
    'Düşmanların zehir/yavaşlatma/boşluk/zincir dirençlerinden bu kadar düşer. Büyü Direncine etki etmez.',
  blast:
    'Her vuruşun bu ihtimalle patlaması; patlama çevredeki düşmanlara vuruşun Patlama Hasarı oranında hasar verir.',
  blastPower: 'Patlamanın, vuruş hasarının yüzde kaçını vurduğu (başlangıç %80).',
  blastRadius: 'Patlama yarıçapı çarpanı (taban 70).',
  blastCount: 'Bir patlama tetiklenince çevreye düşen ek patlama sayısı.',
  killNova:
    "Öldürdüğün düşman patlar: çevresine, öldüren vuruşun hasarının %X'i kadar büyü hasarı verir.",
  fifthBlast:
    "Her 5. silah saldırısında en yakın düşmanın çevresinde, silah hasarının bu katı kadar alan patlaması.",
  // — dash —
  dashCharges: 'Art arda atabileceğin atılma sayısı.',
  dashCdMul:
    'Atılma dolum süresi çarpanı (düşük = hızlı). Yetenek Hızlandırma da atılma dolumunu kısaltır.',
  dashBlast:
    'Atılma bittiği yerde patlama: (20 + Saldırı Gücü + Büyü Gücü) × bu değer × Hasar Çarpanı büyü hasarı.',
  dashTrail:
    'Atılma yolunda 2,5 sn yanan iz bırakır: saniyede (20 + Saldırı Gücü + Büyü Gücü) × bu değer hasar.',
  dashIframe: 'Atılma sırasında hasar almadığın süre (saniye).',
  refreshDash: 'Kılıçla bir düşman öldürünce 1 atılma hakkın geri gelir.',
  dashSlash: 'Atılırken içinden geçtiğin her düşmana kılıç hasarının %60 × bu değer kadarıyla vurursun; atılma bitince kısa bir kesik dalgası çıkar.',
  // — silah ağacı —
  crescent:
    "Her 3. saldırıda ek olarak delici bir hilal dalgası fırlatır (hasarı: silahın taban hasarının %60'ı × değer, üstüne Saldırı/Büyü Gücü eklenir).",
  surge:
    'Her 3. saldırı +%50 hasar, +%35 alan (mermide +1 delme, daha büyük) ile vurur.',
  volley: 'Her 5. atışta hedefin çevresine 5 ok yağdırır.',
  pull: 'Vuruşlar, düşmanları sana doğru çeker (değer = çekim gücü).',
  ricochet:
    'Mermi vurduktan sonra yakındaki başka bir düşmana sekerek devam eder (değer kadar kez).',
  focus:
    'Aynı hedefe art arda vuruşlarda her seferinde hasar +%X artar (en fazla 5 kez). Hedef değişince sıfırlanır.',
  homing: 'Mermiler, yakındaki düşmanlara doğru döner (değer = dönüş hızı).',
  // — karakter pasifleri —
  rageGain: 'Vurdukça ve hasar aldıkça dolan Öfke’nin kazanım çarpanı.',
  rageDur: 'Öfke dolunca güçlenmenin süresi (saniye).',
  stillBonus:
    'Yarım saniye durunca kazandığın saldırı hızı ve kritik şansı bonusunun çarpanı.',
  shadowDmg:
    'Atılma sonrası ilk silah vuruşuna eklenen hasar (+%80 = ×1,8 hasar).',
  arcanaEvery: 'Bedava Arkana patlaması için gereken yetenek kullanımı sayısı.',
  soulEvery: 'Ruh Hasadı için gereken öldürme sayısı.',
  soldierMax: 'Aynı anda yanında olabilecek en fazla asker sayısı.',
  soldierLife: 'Çağrılan bir askerin yaşadığı süre (saniye).',
  orbitCount: `Her dönen tırpan halkasına eklenen tırpan sayısı (en fazla ${CAPS.orbitCount}).`,
  orbitSpeed: 'Dönen tırpanların dönüş hızı çarpanı; hızlı dönen tırpan aynı düşmana daha sık değer.',
};
export const fmtMod = (m) =>
  m.op === 'mul'
    ? (m.value >= 1 ? '+%' : '-%') + Math.abs(Math.round((m.value - 1) * 100))
    : (m.value < 0 ? '' : '+') +
      (PCT.has(m.stat)
        ? +(m.value * 100).toFixed(2) + '%'
        : +m.value.toFixed(2));
export const fmtStat = (s, v) =>
  PCT.has(s)
    ? (v * 100).toFixed(1) + '%'
    : MUL.has(s)
      ? '×' + v.toFixed(2)
      : String(+v.toFixed(1));

// KART ÜSTÜ KISA AÇIKLAMA: yüzdeli efekt kartlarında "%50 zincir ne demek?" sorusunu kartın üstünde cevaplar (ui/cards.js)
export const EFFECT_HINT = {
  poison: "Zehir %X: vuruş hasarının %X'i kadar zehir, 3 sn'de işler (zırh/direnç yok sayılır).",
  chain: "Zincir Şimşek %X: her vuruşta yakındaki 2 düşmana vuruş hasarının %X'i kadar şimşek.",
  slow: 'Yavaşlatma %X: vurulan düşman 1,5 sn %X yavaş hareket eder.',
  voidShred: 'Boşluk Aşındırma %X: vurulanın zırh ve büyü direnci 4 sn %X düşer.',
  blast: 'Patlama %X: her vuruş %X ihtimalle patlar, çevreye hasar verir.',
  effPower: 'Efekt Gücü: zehir, zincir, yavaşlatma ve aşındırma değerlerini çarpar.',
  resPen: 'Efekt Direnci Delme: düşmanın zehir/yavaşlatma/zincir direncini azaltır.',
};
