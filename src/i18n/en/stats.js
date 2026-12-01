// İngilizce sözlük: statlar, stat etiketleri ve açıklamaları.

export const STATS = {
  // statlar
  'Saldırı gücü (AD)': 'Attack damage (AD)',
  'Büyü gücü (AP)': 'Ability power (AP)',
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
  'Dash hakkı': 'Dash charges',
  'Dash bekleme çarpanı': 'Dash cooldown multiplier',
  'Dash patlaması': 'Dash blast',
  'Dash izi': 'Dash trail',
  'Dash dokunulmazlığı': 'Dash invulnerability',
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
  'Dash dokunulmazlığı (sn)': 'Dash invulnerability (s)',
};

export const STAT_LABELS = {
  // — stat etiketleri —
  'Hilal dalgası': 'Crescent wave',
  Üçleme: 'Triple Strike',
  'Ok yağmuru': 'Arrow rain',
  Çekim: 'Pull',
  'Dash yenileme': 'Dash refresh',
  Sekme: 'Ricochet',
  Odak: 'Focus',
  Güdüm: 'Homing',
  'Mermi hızı': 'Projectile speed',
  'Ölüm patlaması': 'Death blast',
  'Öfke kazanımı': 'Rage gain',
  'Öfke süresi (sn)': 'Rage duration (s)',
  'Nişan gücü': 'Aim power',
  'Gölge hasarı': 'Shadow damage',
  'Arkana aralığı (skill)': 'Arcana interval (skills)',
  'Ruh hasadı aralığı (öldürme)': 'Soul harvest interval (kills)',
  'Asker sınırı': 'Soldier limit',
  'Asker ömrü (sn)': 'Soldier lifetime (s)',
  'Can çalma (silah)': 'Lifesteal (weapon)',
};

export const STAT_DESCS = {
  // — stat açıklamaları —
  'Fiziksel skillerin taban hasarına eklenir.':
    'Adds to the base damage of physical skills.',
  'Büyü skillerinin taban hasarına eklenir.':
    'Adds to the base damage of magic skills.',
  'Silah saldırı hızı çarpanı.': 'Weapon attack speed multiplier.',
  'Skill bekleme süresini kısaltır (100 hızlandırma = yarı süre).':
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
  'Altın ve itemları çekme menzili.':
    'Range at which gold and items are pulled to you.',
  'Şans: kart/item/class nadirliğini yükseltir; item düşme şansına çok az etki eder.':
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
  'Düşmanların efekt dirençlerinden düşer (zehir/yavaşlatma/void/zincir).':
    'Subtracts from enemy effect resistances (poison/slow/void/chain).',
  'Patlamanın, vuruş hasarının yüzde kaçını vurduğu (başlangıç %80).':
    "What percentage of the hit's damage the blast deals (starts at 80%).",
  'Patlama alanı çarpanı.': 'Blast area multiplier.',
  'Bir patlama tetiklenince oluşan ek patlama sayısı.':
    'Number of extra explosions when a blast triggers.',
  'Art arda atabileceğin dash sayısı.': 'Number of dashes you can use back to back.',
  // labels.js'teki güncel açıklamalar
  'Hareket hızı.': 'Movement speed.',
  'Vuruşun kritik olma şansı.': 'Chance for each hit to be a critical hit.',
  'Kritik vuruşun hasar çarpanı.': 'Damage multiplier of a critical hit.',
  'Nadir kart/sınıf/item çıkma şansını ve drop oranını artırır.':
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
  'Dash dolum süresi çarpanı (düşük = hızlı).':
    'Dash recharge time multiplier (lower = faster).',
  'Dash bittiğinde patlama hasarı çarpanı.':
    'Blast damage multiplier when a dash ends.',
  'Dash yolunda bırakılan yanan iz gücü.':
    'Strength of the burning trail left along your dash path.',
  'Dash sırasındaki dokunulmazlık süresi (saniye).':
    'Invulnerability duration during a dash (seconds).',
  "Her 3. saldırıda ek olarak delici bir hilal dalgası fırlatır (hasarı: temel hasarın %60'ı × değer).":
    'Every 3rd attack also fires a piercing crescent wave (damage: 60% of base × value).',
  'Her 3. saldırı +%50 hasar, +%35 alan (mermide +1 delme, daha büyük) ile vurur.':
    'Every 3rd attack hits with +50% damage and +35% area (projectiles +1 pierce, larger).',
  'Her 5. atışta hedefin çevresine 5 ok yağdırır.':
    'Every 5th shot rains 5 arrows around the target.',
  'Vuruşlar, düşmanları sana doğru çeker (değer = çekim gücü).':
    'Hits pull enemies toward you (value = pull strength).',
  'Kılıçla bir düşman öldürünce 1 dash hakkın geri gelir.':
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
  'ile güçlenir; bu stat silahını değil diğer skillerini etkiler.':
    'scales with it; this stat affects your other skills, not your weapon.',
  'vuruşu:': 'hit:',
  Sadece: 'Only valid for',
  'için geçerli': '',
  'Skill slotu': 'Skill slots',
  '· BOSS': '· BOSS',
  'Kısa mesafe atılır ve': 'Dashes a short distance, and you are invulnerable for',
  'sn dokunulmaz olursun.': 's.',
  '+%25 saldırı hızı, +%15 hareket hızı': '+25% attack speed, +15% move speed',
  '+%15 saldırı hızı': '+15% attack speed',
  'hasar/sn · savunmayı yok sayar': 'damage/s · ignores defenses',
};
// Hesap bonusu satırı ("Hasar +%12") koddan üretilir; yüzde işareti İngilizcede sayıdan sonra gelir.
for (let n = 1; n <= 100; n++) STATS['Hasar +%' + n] = 'Damage +' + n + '%';
