// İngilizce sözlük: skiller, mutatörler, yıldız yetenekleri, yetenek ağacı.

export const SKILL_NAMES = {
  // — skiller —
  'Kıvılcım Yağmuru': 'Spark Rain',
  'Alev Dalgası': 'Flame Wave',
  'Buz Kükremesi': 'Frost Roar',
  'Pençe Yağmuru': 'Claw Rain',
  'Yıldırım Düşür': 'Call Lightning',
  'Ejder Nefesi': 'Dragon Breath',
  'Bombacı Çağrısı': 'Bomber Call',
  'Iaido Zinciri': 'Iaido Chain',
  'Yumruk Fırtınası': 'Fist Storm',
  'Akış Yumruğu': 'Flow Punch',
  'Karga Sürüsü': 'Crow Flock',
  'Yıldırım Hamlesi': 'Thunder Lunge',
  Şuriken: 'Shuriken',
  'Savaş Darbesi': 'War Strike',
  'Yarma Zinciri': 'Slash Chain',
  'Pençe Zinciri': 'Claw Chain',
  'Ruh Küreleri': 'Spirit Orbs',
  'Yıldız Işını': 'Star Beam',
  'Yıldız Küresi': 'Star Orb',
  'Mavi Kükreme': 'Blue Roar',
  'Yüklü Işın': 'Charged Beam',
  'Hiçlik Işını': 'Void Beam',
  'Hiçlik Mızrağı': 'Void Lance',
  'Kara Alev': 'Black Flame',
  'Alev Oku': 'Flame Arrow',
  'Kılıç Çemberi': 'Sword Circle',
  'Yaprak Fırtınası': 'Petal Storm',
  'Çekim Çekirdeği': 'Gravity Core',
  'İtme Dalgası': 'Repulsion Wave',
  Parçala: 'Cleave',
  'Kesik Yelpazesi': 'Cleave Fan',
  'Kadim Yağmur': 'Arcane Rain',
  'Sürü Ruhu': 'Pack Spirit',
  '+%20 saldırı hızı': '+20% attack speed',
};

export const MUTATORS = {
  // — mutatörler —
  Kalabalık: 'Crowded',
  '%40 daha çok düşman, %30 daha çok altın': '40% more enemies, 30% more gold',
  'Cam Top': 'Glass Cannon',
  'Hasar +%35 ama maksimum can -%40': 'Damage +35% but max health -40%',
  'Zehir Ruhu': 'Poison Spirit',
  'Vampir Gecesi': 'Vampire Night',
  'Vuruşların %40 zehirler ama hasar -%15':
    'Hits poison for 40% but damage -15%',
  'Hızlı Dünya': 'Fast World',
  'Düşmanlar %20 hızlı; sen +20 hız, atılma %20 hızlı dolar':
    'Enemies 20% faster; you get +20 speed, dash recharges 20% faster',
  'Patlayıcı Dünya': 'Explosive World',
  'Tüm düşmanlar ölünce patlar (uyarı halkasıyla)':
    'All enemies explode on death (with a warning ring)',
  '%10 genel can çalma ama maksimum can -%20': '10% omnivamp but max health -20%',
  'Altın ×1.5, eşya şansı ×1.5 ama düşman canı +%20':
    'Gold ×1.5, item chance ×1.5 but enemy health +20%',
};

export const STAR_ABILITIES = {
  // — yıldız yetenekleri —
  'Yıldız Gücü': 'Star Power',
  'Tüm hasar +%5': 'All damage +5%',
  'Yıldız Kalkanı': 'Star Shield',
  '+25 maksimum can': '+25 max health',
  'Hafif Ayak': 'Light Foot',
  'Hareket hızı +%5': 'Move speed +5%',
  'Altın Bereketi': 'Golden Blessing',
  'Her koşuya +40 altınla başla': 'Start every run with +40 gold',
  'Şans Yıldızı': 'Lucky Star',
  '+3 şans (daha nadir kart/eşya)': '+3 luck (rarer cards/items)',
  'İkinci Nefes': 'Second Wind',
  'Ölünce bir kez %40 canla geri dön (2 sn dokunulmaz)':
    'Revive once at 40% health when you die (2s invulnerable)',
};

export const SKILL_TIPS = {
  // — skill ipuçları —
  'Çevresine alan hasarı:': 'Area damage around you:',
  yarıçap: 'radius',
  'Rüzgarla iter': 'Pushes with wind',
  'düşman çağırır': 'enemies summoned',
  'Yakın müttefikleri iyileştirir': 'Heals nearby allies',
  'Işınlanıp alan hasarı:': 'Teleports and deals area damage:',
  'Yavaşlatan alanlar': 'Slowing zones',
  'Fitil yakıp patlar:': 'Lights a fuse and explodes:',
  Yarıçap: 'Radius',
  'Vuruş sayısı': 'Strike count',
  'Etkisi (şu an → sonra):': 'Effect (now → after):',
  'Mermi adedi': 'Projectile count',
  Delme: 'Pierce',
  'Bekleme (sn)': 'Cooldown (s)',
  Menzil: 'Range',
};

export const SKILL_TREE = {
  'Bir yeteneğe dokun: ne kazandıracağını önce → sonra olarak gör. "Satın al" ile al.':
    'Tap a skill to see what it gives, before → after. Use "Buy" to get it.',
  'Satın al': 'Buy',
  'Henüz alınamaz': 'Cannot buy yet',
  '✔ Tamamlandı': '✔ Completed',
};
