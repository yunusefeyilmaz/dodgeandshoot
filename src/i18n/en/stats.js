// İngilizce sözlük: statlar, stat etiketleri ve açıklamaları.
import { LABELS, DESCS } from '../../core/labels.js';

export const STATS = {
  // statlar
  'Saldırı hızı': 'Attack speed',
  'Yetenek hızlandırma': 'Ability haste',
  'Kritik şansı': 'Crit chance',
  'Kritik hasarı': 'Crit damage',
  'Zırh delme': 'Armor penetration',
  'Büyü delme': 'Magic penetration',
  'Sabit büyü delme': 'Flat magic penetration',
  Ölümcüllük: 'Lethality',
  'Büyü direnci': 'Magic resist',
  Zırh: 'Armor',
  'Max can': 'Max health',
  'Can yenileme': 'Health regen',
  'Can yenileme /sn': 'Health regen /s',
  'Can çalma': 'Lifesteal',
  'Tam can çalma': 'Omnivamp',
  'Hareket hızı': 'Move speed',
  'Mıknatıs alanı': 'Magnet range',
  Şans: 'Luck',
  'Arka vuruş hasarı': 'Backstab damage',
  'Geri itme': 'Knockback',
  'Zehir (süreli hasar)': 'Poison (damage over time)',
  'Büyü zinciri': 'Chain lightning',
  Yavaşlatma: 'Slow',
  'Void aşındırma': 'Void shred',
  'Efekt gücü': 'Effect power',
  'Direnç delme': 'Resist penetration',
  'Patlama ihtimali': 'Blast chance',
  'Patlama hasarı': 'Blast damage',
  'Patlama alanı': 'Blast radius',
  'Ek patlama': 'Extra blasts',
  'Atılma hakkı': 'Dash charges',
  'Atılma bekleme çarpanı': 'Dash cooldown multiplier',
  'Atılma patlaması': 'Dash blast',
  'Atılma izi': 'Dash trail',
  'Atılma dokunulmazlığı': 'Dash invulnerability',
  Hasar: 'Damage',
  Alan: 'Area',
  Delme: 'Pierce',
  'Ek ok': 'Extra arrow',
  Lethality: 'Lethality',
  'Hasar azaltma': 'Damage reduction',
  Direnç: 'Resist',
  zehir: 'poison',
  zincir: 'chain',
  void: 'void',
  Fiziksel: 'Physical',
  Büyü: 'Magic',
  'Mükemmel Kaçış': 'Perfect Dodge',
  Sersemletme: 'Stun',
  Yavaşlama: 'Slowed',
  Zehir: 'Poison',
  'Void aşınması': 'Void shred',
  'Seri Katil': 'Killing Spree',
  'Can yenileme/sn': 'Health regen/s',
  'Atılma dokunulmazlığı (sn)': 'Dash invulnerability (s)',
};

export const STAT_LABELS = {
  // — stat etiketleri —
  'Hilal dalgası': 'Crescent wave',
  Üçleme: 'Triple Strike',
  'Ok yağmuru': 'Arrow rain',
  Çekim: 'Pull',
  'Atılma yenileme': 'Dash refresh',
  Sekme: 'Ricochet',
  Odak: 'Focus',
  Güdüm: 'Homing',
  'Mermi hızı': 'Projectile speed',
  'Ölüm patlaması': 'Death blast',
  'Öfke kazanımı': 'Rage gain',
  'Öfke süresi (sn)': 'Rage duration (s)',
  'Nişan gücü': 'Aim power',
  'Gölge hasarı': 'Shadow damage',
  'Arkana aralığı (yetenek)': 'Arcana interval (skills)',
  'Ruh hasadı aralığı (öldürme)': 'Soul harvest interval (kills)',
  'Asker sınırı': 'Soldier limit',
  'Asker ömrü (sn)': 'Soldier lifetime (s)',
  'Can çalma (silah)': 'Lifesteal (weapon)',
};

export const STAT_DESCS = {
  // — stat açıklamaları —
  'Fiziksel yeteneklerin taban hasarına eklenir.':
    'Adds to the base damage of physical skills.',
  'Büyü yeteneklerinin taban hasarına eklenir.':
    'Adds to the base damage of magic skills.',
  'Silah saldırı hızı çarpanı.': 'Weapon attack speed multiplier.',
  'Yetenek bekleme süresini kısaltır (100 hızlandırma = yarı süre).':
    'Shortens skill cooldowns (100 haste = half the time).',
  'Her vuruşun kritik olma ihtimali. Kritik vuruş, Kritik hasarı çarpanı kadar vurur.':
    'Chance for each hit to crit. A crit hits for the Crit damage multiplier.',
  'Kritik vuruşun hasar çarpanı (başlangıç ×1.5).':
    'Damage multiplier of a crit (starts at ×1.5).',
  'Fiziksel hasarı azaltır: 100/(100+zırh).':
    'Reduces physical damage: 100/(100+armor).',
  'Büyü hasarını azaltır.': 'Reduces magic damage.',
  'Hedef zırhının yüzdesini yok sayar.':
    "Ignores a percentage of the target's armor.",
  'Hedef zırhından sabit miktar düşer.':
    "Subtracts a flat amount from the target's armor.",
  'Hedef büyü direncinin yüzdesini yok sayar.':
    "Ignores a percentage of the target's magic resist.",
  'Hedef büyü direncinden sabit miktar düşer.':
    "Subtracts a flat amount from the target's magic resist.",
  'Maksimum can.': 'Maximum health.',
  'Saniyede yenilenen can.': 'Health regenerated per second.',
  'Silah hasarının yüzdesi kadar can.':
    'Health equal to a percentage of weapon damage.',
  'Tüm hasarın yüzdesi kadar can.':
    'Health equal to a percentage of all damage.',
  'Altın ve eşyaları çekme menzili.':
    'Range at which gold and items are pulled to you.',
  'Şans: kart/eşya/class nadirliğini yükseltir; eşya düşme şansına çok az etki eder.':
    'Luck: raises card/item/class rarity; barely affects item drop chance.',
  'Düşmanın arkasından vuruş hasar çarpanı.':
    'Damage multiplier for hitting an enemy from behind.',
  'Tüm hasara uygulanan çarpan.': 'Multiplier applied to all damage.',
  'Vuruşta düşmanı iten güç (güçlü düşmanlar direnir).':
    'Force that pushes enemies on hit (strong enemies resist).',
  'Yavaşlatma: vurulan düşman 1.5 saniye boyunca %X yavaşlar (en fazla %70).':
    'Slow: the hit enemy is slowed by X% for 1.5 seconds (max 70%).',
  'Zehir, zincir, yavaşlatma ve void efektlerinin gücü.':
    'Strength of poison, chain, slow and void effects.',
  'Düşmanların efekt dirençlerinden düşer (zehir/yavaşlatma/boşluk/zincir).':
    'Subtracts from enemy effect resistances (poison/slow/void/chain).',
  'Patlamanın, vuruş hasarının yüzde kaçını vurduğu (başlangıç %80).':
    "What percentage of the hit's damage the blast deals (starts at 80%).",
  'Patlama alanı çarpanı.': 'Blast area multiplier.',
  'Bir patlama tetiklenince oluşan ek patlama sayısı.':
    'Number of extra explosions when a blast triggers.',
  'Art arda atabileceğin atılma sayısı.': 'Number of dashes you can use back to back.',
  // labels.js'teki güncel açıklamalar
  'Hareket hızı.': 'Movement speed.',
  'Vuruşun kritik olma şansı.': 'Chance for each hit to be a critical hit.',
  'Kritik vuruşun hasar çarpanı.': 'Damage multiplier of a critical hit.',
  'Nadir kart/sınıf/eşya çıkma şansını ve eşya düşme oranını artırır.':
    'Raises the chance of rare cards, classes and items, and the drop rate.',
  'Vuruşun yüzdesi kadar 3 sn zehir hasarı.':
    'Poison damage over 3 s, equal to a percentage of the hit.',
  'Vuruşun yüzdesi kadar yakındaki 2 düşmana şimşek.':
    'Lightning to 2 nearby enemies, equal to a percentage of the hit.',
  'Vurulan düşmanın yavaşlama oranı.': 'How much the hit enemy is slowed.',
  "Hedefin zırh/MR'sini aşındırır + void hasarı.":
    "Shreds the target's armor/MR + void damage.",
  'Her vuruşun bu ihtimalle patlama yaratması.':
    'Chance for each hit to cause an explosion.',
  'Patlamanın, vuruş hasarının yüzde kaçını vurduğu.':
    "Percentage of the hit's damage that the blast deals.",
  'Atılma dolum süresi çarpanı (düşük = hızlı).':
    'Dash recharge time multiplier (lower = faster).',
  'Atılma bittiğinde patlama hasarı çarpanı.':
    'Blast damage multiplier when a dash ends.',
  'Atılma yolunda bırakılan yanan iz gücü.':
    'Strength of the burning trail left along your dash path.',
  'Atılma sırasındaki dokunulmazlık süresi (saniye).':
    'Invulnerability duration during a dash (seconds).',
  "Her 3. saldırıda ek olarak delici bir hilal dalgası fırlatır (hasarı: temel hasarın %60'ı × değer).":
    'Every 3rd attack also fires a piercing crescent wave (damage: 60% of base × value).',
  'Her 3. saldırı +%50 hasar, +%35 alan (mermide +1 delme, daha büyük) ile vurur.':
    'Every 3rd attack hits with +50% damage and +35% area (projectiles +1 pierce, larger).',
  'Her 5. atışta hedefin çevresine 5 ok yağdırır.':
    'Every 5th shot rains 5 arrows around the target.',
  'Vuruşlar, düşmanları sana doğru çeker (değer = çekim gücü).':
    'Hits pull enemies toward you (value = pull strength).',
  'Kılıçla bir düşman öldürünce 1 atılma hakkın geri gelir.':
    'Killing an enemy with the sword refunds 1 dash charge.',
  'Mermi vurduktan sonra yakındaki başka bir düşmana sekerek devam eder (değer kadar kez).':
    'After hitting, the projectile bounces on to another nearby enemy (that many times).',
  'Aynı hedefe art arda vuruşlarda her seferinde hasar +%X artar (en fazla 5 kez). Hedef değişince sıfırlanır.':
    'Consecutive hits on the same target each deal +X% more damage (max 5 stacks). Resets when the target changes.',
  'Mermiler, yakındaki düşmanlara doğru döner (değer = dönüş hızı).':
    'Projectiles curve toward nearby enemies (value = turn speed).',
  'Mermilerin uçuş hızı çarpanı.': 'Projectile flight speed multiplier.',
  "Öldürdüğün düşman patlar: çevresine, öldüren vuruşun hasarının %X'i kadar büyü hasarı verir.":
    "Enemies you kill explode: dealing X% of the killing hit's damage as magic damage around them.",
  "Zehir: her vuruşun hasarının %X'i kadar ek hasar, 3 saniyeye yayılarak işler (zırhı ve büyü direncini yok sayar). Örn. %35 zehir: 100 hasarlık vuruş → 35 zehir hasarı.":
    'Poison: extra damage equal to X% of each hit, dealt over 3 seconds (ignores armor and magic resist). E.g. 35% poison: a 100-damage hit → 35 poison damage.',
  "Zincir: her vuruş, yakındaki 2 düşmana vuruş hasarının %X'i kadar büyü hasarı (şimşek) atlatır. Örn. %50 zincir: 100 hasarlık vuruş → 2 düşmana 50 büyü hasarı.":
    'Chain: each hit arcs magic damage (lightning) equal to X% of the hit to 2 nearby enemies. E.g. 50% chain: a 100-damage hit → 50 magic damage to 2 enemies.',
  "Void: vurulan düşmanın zırh ve büyü direnci 4 saniye %X azalır, ayrıca vuruşun %X'inin yarısı kadar saf void hasarı verir.":
    "Void: the hit enemy's armor and magic resist are reduced by X% for 4 seconds, and it takes pure void damage equal to half of X% of the hit.",
  "Patlama: her vuruş bu ihtimalle patlar; patlama çevredeki düşmanlara vuruşun 'Patlama hasarı' oranında hasar verir.":
    "Blast: each hit explodes with this chance; the blast damages nearby enemies by the 'Blast damage' ratio of the hit.",
};

export const STAT_FRAGMENTS = {
  'Ejderha Gücü': 'Dragon Might',
  '+%15 hasar': '+15% damage',
  'ile güçlenir; bu nitelik silahını değil diğer yeteneklerini etkiler.':
    'scales with it; this stat affects your other skills, not your weapon.',
  'vuruşu:': 'hit:',
  ' şansı': ' chance',
  'Boşluk Aşındırma': 'Void Shred',
  'büyü delme +%6': 'magic penetration +6%',
  Sadece: 'Only valid for',
  'için geçerli': '',
  'Yetenek yuvası': 'Skill slots',
  '· BOSS': '· BOSS',
  'Kısa mesafe atılır ve': 'Dashes a short distance, and you are invulnerable for',
  'sn dokunulmaz olursun.': 's.',
  '+%25 saldırı hızı, +%15 hareket hızı': '+25% attack speed, +15% move speed',
  '+%15 saldırı hızı': '+15% attack speed',
  'hasar/sn · savunmayı yok sayar': 'damage/s · ignores defenses',
};
// Hesap bonusu satırı ("Hasar +%12") koddan üretilir; yüzde işareti İngilizcede sayıdan sonra gelir.
for (let n = 1; n <= 100; n++) STATS['Hasar +%' + n] = 'Damage +' + n + '%';

// — Stat adları ve açıklamaları: anahtarlar labels.js'ten okunur, Türkçe metin değişince eşleşme kendiliğinden korunur —
const LABEL_EN = {
  ad: 'Attack Power',
  ap: 'Ability Power',
  attackSpeed: 'Attack Speed',
  haste: 'Ability Haste',
  critChance: 'Crit Chance',
  critDmg: 'Crit Damage',
  armor: 'Armor',
  mr: 'Magic Resist',
  armorPen: 'Armor Penetration',
  lethality: 'Flat Armor Penetration',
  magicPen: 'Magic Penetration',
  magicFlat: 'Flat Magic Penetration',
  maxHp: 'Max Health',
  regen: 'Health Regen/s',
  lifesteal: 'Lifesteal',
  omnivamp: 'Omnivamp',
  speed: 'Move Speed',
  magnet: 'Magnet Range',
  luck: 'Luck',
  backstab: 'Backstab',
  area: 'Area Size',
  pierce: 'Pierce',
  multishot: 'Extra Projectiles',
  damage: 'Damage Multiplier',
  poison: 'Poison',
  chain: 'Chain Lightning',
  slow: 'Slow',
  voidShred: 'Void Shred',
  knockback: 'Knockback',
  effPower: 'Effect Power',
  resPen: 'Effect Resist Penetration',
  blast: 'Blast Chance',
  blastPower: 'Blast Damage',
  blastRadius: 'Blast Radius',
  blastCount: 'Extra Blasts',
  dashCharges: 'Dash Charges',
  dashCdMul: 'Dash Cooldown Multiplier',
  dashBlast: 'Dash Blast',
  dashTrail: 'Dash Trail',
  dashIframe: 'Dash Invulnerability (s)',
  crescent: 'Crescent Wave',
  surge: 'Triple Strike',
  volley: 'Arrow Rain',
  pull: 'Pull',
  refreshDash: 'Dash Refresh',
  dashSlash: 'Dash Slash',
  ricochet: 'Ricochet',
  focus: 'Focus',
  homing: 'Homing',
  projSpeed: 'Projectile Speed',
  killNova: 'Death Blast',
  fifthBlast: '5th Hit Blast',
  rageGain: 'Rage Gain',
  rageDur: 'Rage Duration (s)',
  stillBonus: 'Aim Power',
  shadowDmg: 'Shadow Damage',
  arcanaEvery: 'Arcana Interval',
  soulEvery: 'Soul Harvest Interval',
  soldierMax: 'Soldier Limit',
  soldierLife: 'Soldier Lifetime (s)',
  orbitCount: 'Extra Scythes',
  orbitSpeed: 'Spin Speed',
};
const DESC_EN = {
  ad: 'Added to every hit of physical skills and physical weapons (times the skill ratio, ×1 for most), then the Damage Multiplier applies.',
  ap: 'Added to every hit of magic skills and magic weapons (times the skill ratio, ×1 for most), then the Damage Multiplier applies.',
  damage:
    'Multiplies all your damage: hit = (base + Attack/Ability Power) × this value. Only 40% of the part above ×3 counts.',
  attackSpeed:
    'Weapon only: the weapon cooldown is divided by this value (max ×3, shortest 0.16 s).',
  haste:
    'Shortens weapon, skill and dash cooldowns: time × 100/(100+value). 100 = half the time.',
  critChance:
    'Chance for each hit to crit (max 80%). Extra damage such as poison, chain and blasts never crits.',
  critDmg: 'A crit multiplies the hit by this value (starts at ×1.5, max ×4).',
  backstab:
    'Hitting an enemy from behind multiplies the damage by this value (starts at ×1).',
  armorPen:
    "Ignores this percentage of the target's armor (max 60%). Applied before Flat Armor Penetration.",
  lethality:
    "After percentage penetration, subtracts this much from the target's armor (armor can't go below 0).",
  magicPen:
    "Ignores this percentage of the target's magic resist (max 60%). Applied before Flat Magic Penetration.",
  magicFlat:
    "After percentage penetration, subtracts this much from the target's magic resist (can't go below 0).",
  maxHp:
    'Maximum health. A single enemy hit can take at most 35% of it (50% for bosses).',
  armor:
    'Reduces incoming physical damage: damage taken × 100/(100+armor). 100 armor = 50% less damage.',
  mr: 'Reduces incoming magic damage: damage taken × 100/(100+resist). 100 resist = 50% less damage.',
  regen: 'Health regenerated per second (max 12/s).',
  lifesteal:
    'Weapon hits only: you heal this percentage of the damage dealt (after reductions), max 25%.',
  omnivamp:
    'Heal this percentage of all damage you deal, including weapon, skills, poison and blasts (max 25%). Stacks with Lifesteal.',
  speed: 'Distance moved per second (max 380).',
  magnet: 'Distance at which gold and items are pulled toward you.',
  luck: 'Raises card/item/class rarity; each point adds +1% gold value and slightly raises item drop chance.',
  knockback:
    'Force that pushes enemies on hit (strong enemies and bosses partly resist).',
  area: 'Multiplier for skill radius, range and orbiting weapon size.',
  pierce:
    'Extra enemies a projectile can pass through before it is destroyed (max 5).',
  multishot:
    'Extra projectiles on projectile skills, extra strikes on rain skills (max 4).',
  projSpeed: 'Projectile flight speed multiplier.',
  poison:
    'X% of each hit (after reductions) as poison over 3 seconds; ignores armor and magic resist. E.g. 35%: a 100-damage hit → 35 poison.',
  chain:
    'Each hit arcs magic damage (lightning) equal to X% of the hit to 2 nearby enemies. E.g. 50%: a 100-damage hit → 50 to each.',
  slow: 'The hit enemy is slowed by X% for 1.5 seconds (max 70%).',
  voidShred:
    "The hit enemy's armor and magic resist drop by X% for 4 seconds (max 60%); it also takes void damage that ignores defenses, equal to half of X% of the hit.",
  effPower:
    'Multiplies Poison, Chain Lightning, Slow and Void Shred (does not affect blasts).',
  resPen:
    "Subtracts this much from enemy poison/slow/void/chain resistances. Doesn't affect Magic Resist.",
  blast:
    'Chance for each hit to explode; the blast hits nearby enemies for the Blast Damage share of the hit.',
  blastPower:
    "What percentage of the hit's damage the blast deals (starts at 80%).",
  blastRadius: 'Blast radius multiplier (base 70).',
  blastCount: 'Number of extra blasts that land nearby when a blast triggers.',
  killNova:
    "Enemies you kill explode: dealing X% of the killing hit's damage as magic damage around them.",
  fifthBlast:
    'Every 5th weapon attack explodes around the nearest enemy for this multiple of weapon damage.',
  dashCharges: 'Number of dashes you can use back to back.',
  dashCdMul:
    'Dash recharge time multiplier (lower = faster). Ability Haste also shortens the dash recharge.',
  dashBlast:
    'Blast where the dash ends: (20 + Attack Power + Ability Power) × this value × Damage Multiplier as magic damage.',
  dashTrail:
    'Leaves a trail that burns for 2.5 s: (20 + Attack Power + Ability Power) × this value damage per second.',
  dashIframe: 'How long you take no damage during a dash (seconds).',
  refreshDash: 'Killing an enemy with the sword refunds 1 dash charge.',
  dashSlash: 'While dashing, every enemy you pass through takes 60% × this of your sword damage; a short slash wave fires when the dash ends.',
  crescent:
    "Every 3rd attack also fires a piercing crescent wave (damage: 60% of the weapon's base damage × value, plus Attack/Ability Power).",
  surge:
    'Every 3rd attack hits with +50% damage and +35% area (projectiles +1 pierce, larger).',
  volley: 'Every 5th shot rains 5 arrows around the target.',
  pull: 'Hits pull enemies toward you (value = pull strength).',
  ricochet:
    'After hitting, the projectile bounces on to another nearby enemy (that many times).',
  focus:
    'Consecutive hits on the same target each deal +X% more damage (max 5 stacks). Resets when the target changes.',
  homing: 'Projectiles curve toward nearby enemies (value = turn speed).',
  rageGain: 'Multiplier for how fast Rage fills as you hit and take damage.',
  rageDur: 'How long the Rage boost lasts once full (seconds).',
  stillBonus:
    'Multiplier for the attack speed and crit chance bonus you get after standing still for half a second.',
  shadowDmg:
    'Extra damage on your first weapon hit after a dash (+80% = ×1.8 damage).',
  arcanaEvery: 'Skill casts needed for a free Arcana burst.',
  soulEvery: 'Kills needed for a Soul Harvest.',
  soldierMax: 'Maximum number of soldiers you can have at once.',
  soldierLife: 'How long a summoned soldier lives (seconds).',
  orbitCount: 'Scythes added to every spinning scythe ring (up to 4).',
  orbitSpeed: 'Spin speed multiplier of the scythes; faster scythes hit the same enemy more often.',
};
for (const k in LABEL_EN) if (LABELS[k]) STAT_LABELS[LABELS[k]] = LABEL_EN[k];
for (const k in DESC_EN) if (DESCS[k]) STAT_DESCS[DESCS[k]] = DESC_EN[k];
Object.assign(STAT_FRAGMENTS, {
  // kart/sınıf/item açıklamalarındaki stat adları ve ipucu etiketleri
  'Saldırı Gücü': 'Attack Power',
  'Büyü Gücü': 'Ability Power',
  '+2 Saldırı Gücü': '+2 Attack Power',
  '+2 Büyü Gücü': '+2 Ability Power',
  '+4 Saldırı Gücü': '+4 Attack Power',
  '+14 Saldırı Gücü, +14 Büyü Gücü, +70 maksimum can':
    '+14 Attack Power, +14 Ability Power, +70 max health',
  'genel can çalma': 'omnivamp',
  'sabit zırh delme': 'flat armor penetration',
  'boşluk aşındırma': 'void shred',
  'Boşluk aşındırma': 'Void shred',
  'boşluk hasarı': 'void damage',
  boşluk: 'void',
  yavaşlatma: 'slow',
  'Hasar Azaltma': 'Damage Reduction',
  'Efekt Direnci': 'Effect Resist',
  'Can Çalma (silah)': 'Lifesteal (weapon)',
  'yalnızca silah': 'weapon only',
  'yalnızca kılıç': 'sword only',
  'yalnızca yay': 'bow only',
  'yalnızca asa': 'staff only',
  'yalnızca mermiler': 'projectiles only',
  'yalnızca alan hasarı': 'area damage only',
  'yalnızca ateş': 'fire only',
  'yalnızca buz': 'ice only',
  'yalnızca dönen silahlar': 'orbiting weapons only',
  'yalnızca tırpanlar': 'scythes only',
  Yörünge: 'Orbit',
  Tırpan: 'Scythe',
  'yalnızca bu yetenek': 'this skill only',
});
