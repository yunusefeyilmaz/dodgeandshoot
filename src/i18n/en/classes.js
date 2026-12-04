// İngilizce sözlük: silah/sınıf/skill temeli ve sınıf adları.

export const LOADOUT = {
  // silah / sınıf / skill
  Kılıç: 'Sword',
  Yay: 'Bow',
  Asa: 'Staff',
  Ok: 'Arrow',
  Suikastçı: 'Assassin',
  Vampir: 'Vampire',
  Savunmacı: 'Defender',
  Kumarbaz: 'Gambler',
  'Büyü Hırsızı': 'Spell Robber',
  'Çılgın Savaşçı': 'Berserker',
  'Baş Büyücü': 'Archmage',
  'Ateş Topu': 'Fireball',
  'Buz Patlaması': 'Frost Nova',
  'Meteor Yağmuru': 'Meteor Rain',
  Meteor: 'Meteor',
  'Bıçak Halkası': 'Blade Ring',
  'Zehir Dikeni': 'Venom Spike',
  'Gök Gürültüsü': 'Thunderclap',
  'Dönen Tırpanlar': 'Spinning Scythes',
  'Karanlık Tükürük': 'Dark Spit',
  'Gölge Yelpazesi': 'Shadow Fan',
  'Spor Tükürüğü': 'Spore Spit',
  'Kan Halkası': 'Blood Ring',
  Deprem: 'Quake',
  Patlama: 'Blast',
  Fitil: 'Fuse',
  'Büyük Fitil': 'Big Fuse',
  'Küçük Rüzgar': 'Minor Gust',
  'Rüzgar Patlaması': 'Gust',
  Hortum: 'Tornado',
  'Zaman Alanı': 'Time Field',
  'Yıldırım Hatları': 'Lightning Lines',
  'Buz Yelpazesi': 'Frost Fan',
  'Gölge Adımı': 'Shadow Step',
  Atılış: 'Lunge',
  'Hızlı Atılış': 'Quick Lunge',
  Çağrı: 'Summon',
  Şifa: 'Mend',
  'Bomba Yağmuru': 'Bomb Rain',
  Havan: 'Mortar',
  Bomba: 'Bomb',
  'Hilal Dalgası': 'Crescent Wave',
  Katana: 'Katana',
  'Yıkım Yağmuru': 'Ruin Rain',
};

export const CLASS_NAMES = {
  // — sınıflar —
  'Arkadan vuruş +%40 hasar. Her öldürmede +%0.005 kritik şansı (en fazla +%12).':
    'Backstab +40% damage. Each kill gives +0.005% crit chance (max +12%).',
  '%10 genel can çalma. Her öldürmede 3 can.': '10% omnivamp. 3 health per kill.',
  '+60 can, +12 zırh, +12 büyü direnci. Her 20 öldürmede +1 zırh.':
    '+60 health, +12 armor, +12 magic resist. +1 armor per 20 kills.',
  'Öldürdüğün düşmanın (güvenli) yeteneğini çalarsın. +10 yetenek hızlandırma.':
    'Steal the (safe) skill of enemies you kill. +10 ability haste.',
  '+5 Şans. Her öldürmede +0.015 Şans (en fazla +15). Şans: eşya düşme, altın ve nadir kart şansı.':
    '+5 luck. Each kill gives +0.015 luck (max +15). Luck: drops, gold and rare card chance.',
  '+6 Saldırı Gücü. Canın azaldıkça hasarın artar (en fazla +%60).': '+6 Attack Power. Damage rises as your health drops (up to +60%).',
  '+12 Büyü Gücü, +15 yetenek hızlandırma, vuruşlar %30 zincir şimşek atar.': '+12 Ability Power, +15 ability haste, hits arc 30% chain lightning.',
  Paladin: 'Paladin',
  "+50 can, +8 zırh. Canın %50'nin altındayken yenileme +3/sn.":
    '+50 health, +8 armor. Regen +3/s while below 50% health.',
  Avcı: 'Hunter',
  'Kritik şansı +%8, mermi hızı +%20, mermiler +1 düşmanı deler.':
    'Crit chance +8%, projectile speed +20%, projectiles pierce +1 enemy.',
  Piroman: 'Pyromancer',
  '+8 Büyü Gücü. Vuruşlar %25 ihtimalle patlar (alan hasarı).': '+8 Ability Power. Hits explode with 25% chance (area damage).',
  Keşiş: 'Monk',
  '+1 atılma hakkı, atılma dolumu %15 hızlı, hareket hızı +%10, +20 yetenek hızlandırma.':
    '+1 dash charge, dash recharge 15% faster, move speed +10%, +20 ability haste.',
  'Boşluk Yürüyücüsü': 'Voidwalker',
  'Vuruşlar zırh ve büyü direncini %25 aşındırır, %4 genel can çalma, %15 büyü delme.': 'Hits shred 25% armor and magic resist, 4% omnivamp, 15% magic penetration.',
};
// Kombo açıklaması koddan üretilir (systems/player/classes.js): [bonus %, can dönüşü %, zırh etkisi]
for (const [b, h, a] of [
  [20, 50, false],
  [10, 0, true],
  [10, 60, true],
  [18, 0, false],
  [20, 0, false],
  [12, 0, false],
])
  CLASS_NAMES[
    'Her vuruşa +%' +
      b +
      ' ekstra kombo hasarı (zırh yok sayılır, kritik vurabilir)' +
      (h ? ', hasarın %' + h + "'si can" : '') +
      (a ? ', zırhından hasar' : '')
  ] =
    'Every hit deals +' +
    b +
    '% extra combo damage (ignores armor, can crit)' +
    (h ? ', ' + h + '% of it returns as health' : '') +
    (a ? ', scales with your armor' : '');
