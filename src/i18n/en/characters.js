// İngilizce sözlük: karakterler ve silahlar.

export const CHARACTERS = {
  // — karakterler —
  Savaşçı: 'Warrior',
  'Dayanıklı ön saf. Vurdukça ve vuruldukça Öfke birikir.':
    'Sturdy frontliner. Rage builds as you hit and get hit.',
  'Öfke Çubuğu': 'Rage Bar',
  'Vurdukça ve hasar aldıkça Öfke dolar. Dolunca 6 sn Öfke: saldırı hızı +%35, hasar +%25, %8 tam can çalma.':
    'Rage fills as you hit and take damage. When full, 6s of Rage: attack speed +35%, damage +25%, 8% omnivamp.',
  'Sert Deri': 'Tough Hide',
  '+25 maksimum can': '+25 max health',
  'Çelik Kas': 'Steel Muscle',
  '+3 AD': '+3 AD',
  'Kızgın Kan': 'Hot Blood',
  'Öfke %30 daha hızlı dolar': 'Rage fills 30% faster',
  'Demir Duruş': 'Iron Stance',
  'Uzayan Öfke': 'Lingering Rage',
  'Öfke +2 sn sürer': 'Rage lasts +2s',
  '%3 tam can çalma': '3% omnivamp',
  'Kan Susuzluğu': 'Bloodthirst',
  'Savaş Tanrısı': 'War God',
  'Hasar +%10, +40 can': 'Damage +10%, +40 health',
  Okçu: 'Archer',
  'Keskin nişancı. Yerinde dururken (0.5 sn) çok daha tehlikeli.':
    'A sharpshooter. Far more dangerous while standing still (0.5s).',
  'Av Sabrı': "Hunter's Patience",
  'Yarım saniye hareketsiz kalınca saldırı hızı +%35 ve kritik şansı +%15 (hareket edince biter).':
    'After half a second without moving: attack speed +35% and crit chance +15% (ends when you move).',
  'Keskin Göz': 'Keen Eye',
  'Kritik şansı +%3': 'Crit chance +3%',
  'Hafif Ok': 'Light Arrow',
  'Mermi hızı +%10': 'Projectile speed +10%',
  'Av Sabrı+': "Hunter's Patience+",
  'Nişan bonusu +%30': 'Aim bonus +30%',
  Nişancı: 'Marksman',
  'Kritik hasarı +0.2': 'Crit damage +0.2',
  'Uzun Menzil': 'Long Range',
  'Alan/menzil +%10': 'Area/range +10%',
  'Delici Bakış': 'Piercing Gaze',
  '%12 zırh delme, +4 ölümcüllük': '12% armor pen, +4 lethality',
  'Gölge Avcı': 'Shadow Hunter',
  'Hasar +%10, saldırı hızı +%8': 'Damage +10%, attack speed +8%',
  Suikastçı: 'Assassin',
  'Hızlı ve ölümcül. Her dash sonrası ilk vuruş ağır gelir.':
    'Fast and deadly. The first hit after each dash lands hard.',
  'Gölge Öldürüşü': 'Shadow Kill',
  'Dash attıktan sonraki 2.5 sn içindeki ilk silah vuruşu +%80 hasar verir. +1 dash hakkı ile başlar.':
    'The first weapon hit within 2.5s after a dash deals +80% damage. Starts with +1 dash charge.',
  'Hafif Adım': 'Light Step',
  'Hız +%5': 'Speed +5%',
  'Keskin Hançer': 'Sharp Dagger',
  'Gölge Darbe': 'Shadow Strike',
  'Gölge hasarı +%40': 'Shadow damage +40%',
  'Hızlı Bilek': 'Quick Wrist',
  'Saldırı hızı +%8': 'Attack speed +8%',
  Pusu: 'Ambush',
  'Arkadan vuruş hasarı +0.25': 'Backstab damage +0.25',
  'Kaçış Ustası': 'Escape Artist',
  'Dash dolumu %15 hızlı': 'Dash recharge 15% faster',
  'Ölüm Dansı': 'Death Dance',
  'Kritik +%6, kritik hasarı +0.3': 'Crit +6%, crit damage +0.3',
  Büyücü: 'Mage',
  'Cam top. Her 8. skill kullanımı bedava bir Arkana patlaması çıkarır.':
    'Glass cannon. Every 8th skill cast triggers a free Arcane burst.',
  'Arkana Akışı': 'Arcane Flow',
  'Her 8. skill kullanımında etrafında bedava bir Arkana patlaması (AP ile güçlenir, alan hasarı).':
    'Every 8th skill cast releases a free Arcane burst around you (scales with AP, area damage).',
  'Keskin Zihin': 'Sharp Mind',
  '+4 AP': '+4 AP',
  'Akıcı Güç': 'Fluid Power',
  '+10 hızlandırma': '+10 haste',
  'Çifte Akış': 'Double Flow',
  'Arkana 2 skill daha erken': 'Arcane triggers 2 skills earlier',
  'Büyü Zırhı': 'Spell Armor',
  '+12 büyü direnci, +15 can': '+12 magic resist, +15 health',
  'Delici Büyü': 'Piercing Magic',
  '%12 büyü delme': '12% magic pen',
  'Yıldız Çekirdeği': 'Star Core',
  '+8 AP': '+8 AP',
  Arkmaj: 'Archmage',
  'Hasar +%10, +10 hızlandırma': 'Damage +10%, +10 haste',
  Nekromant: 'Necromancer',
  'Ölüleri diriltir. Her 6 öldürmede bir iskelet asker çağırır.':
    'Raises the dead. Summons a skeleton soldier every 6 kills.',
  'Ruh Hasadı': 'Soul Harvest',
  'Her 6. öldürmede 18 sn yaşayan bir iskelet asker çağırır (aynı anda en çok 3). Askerler sana yakın düşmanlara saldırır.':
    'Every 6th kill summons a skeleton soldier that lives 18s (max 3 at once). Soldiers attack enemies near you.',
  'Kemik Zırh': 'Bone Armor',
  '+20 can': '+20 health',
  'Ruh Hasadı+': 'Soul Harvest+',
  'Her 5. öldürmede asker': 'Soldier every 5th kill',
  'Güçlü Ordu': 'Mighty Army',
  '+1 asker sınırı': '+1 soldier limit',
  'Kemik Büyüsü': 'Bone Magic',
  '+5 AP': '+5 AP',
  'Uzun Ömür': 'Long Life',
  'Askerler +6 sn yaşar': 'Soldiers live +6s',
  'Karanlık Emilim': 'Dark Absorption',
  'Ölüm Efendisi': 'Death Lord',
  '+2 asker sınırı, hasar +%8': '+2 soldier limit, damage +8%',
};

export const WEAPONS = {
  // — silahlar —
  'Yakındaki düşmanlara küçük alanda vurur.':
    'Strikes nearby enemies in a small area.',
  'Keskin Kenar': 'Keen Edge',
  'Kılıç hasarı +%10': 'Sword damage +10%',
  'Hızlı El': 'Quick Hand',
  'Kılıç hızı +%10': 'Sword speed +10%',
  'Geniş Salvo': 'Wide Sweep',
  'Kılıç alanı +%6': 'Sword area +6%',
  'Hilal Dalgası': 'Crescent Wave',
  'ÖZELLİK: Her 3. vuruşta delici bir hilal dalgası fırlatır':
    'FEATURE: Every 3rd hit fires a piercing crescent wave',
  'ÖZELLİK: Her 3. vuruş +%50 hasar ve +%35 alanla vurur':
    'FEATURE: Every 3rd hit deals +50% damage with +35% area',
  'Kan Çizgisi': 'Blood Line',
  "Kılıç vuruşları hasarın %6'sı kadar can verir":
    'Sword hits heal for 6% of damage dealt',
  Girdap: 'Whirlpool',
  'ÖZELLİK: Vuruşlar düşmanları sana doğru çeker':
    'FEATURE: Hits pull enemies toward you',
  'Karşı Duruş': 'Counter Stance',
  'ÖZELLİK: Kılıçla öldürünce 1 dash hakkı geri gelir':
    'FEATURE: Killing with the sword refunds 1 dash charge',
  'Kılıç Ustası': 'Sword Master',
  'Hasar +%25; hilal dalgası %50 güçlenir':
    'Damage +25%; crescent wave 50% stronger',
  'Kılıç hasarı': 'Sword damage',
  'Kılıç alanı': 'Sword area',
  'Kılıç hızı': 'Sword speed',
  'Ağır vuruş (geri itme)': 'Heavy hit (knockback)',
  'Kılıç kritik şansı': 'Sword crit chance',
  'Kılıç zırh delme': 'Sword armor penetration',
  'Uzaktan otomatik ok atar. Delme ve çoklu ok ile güçlenir.':
    'Automatically fires arrows from range. Grows with pierce and multishot.',
  'Keskin Uç': 'Keen Tip',
  'Ok hasarı +%10': 'Arrow damage +10%',
  'Hızlı Çekiş': 'Quick Draw',
  'Atış hızı +%10': 'Fire rate +10%',
  'Ok hızı +%25': 'Arrow speed +25%',
  'ÖZELLİK: Oklar vurduktan sonra yakındaki başka bir düşmana 2 kez seker':
    'FEATURE: Arrows ricochet to another nearby enemy up to 2 times after hitting',
  'ÖZELLİK: Her 5. atışta hedefin çevresine 5 ok yağar':
    'FEATURE: Every 5th shot rains 5 arrows around the target',
  'ÖZELLİK: Aynı hedefe art arda vuruşlarda her seferinde +%6 hasar (en fazla 5 kez)':
    'FEATURE: Consecutive hits on the same target deal +6% damage each time (max 5 stacks)',
  'Zırh Delici Uç': 'Armor-Piercing Tip',
  'Oklar %15 zırh deler, +3 ölümcüllük':
    'Arrows pierce 15% armor, +3 lethality',
  'Hayalet Ok': 'Ghost Arrow',
  'ÖZELLİK: Oklar yakındaki düşmanlara doğru döner':
    'FEATURE: Arrows curve toward nearby enemies',
  'Okçu Ustası': 'Archery Master',
  '+1 ok, hasar +%20': '+1 arrow, damage +20%',
  'Ok hasarı': 'Arrow damage',
  'Ok atış hızı': 'Arrow fire rate',
  'Ok hızı': 'Arrow speed',
  'Ok kritik şansı': 'Arrow crit chance',
  'Ok zırh delme': 'Arrow armor penetration',
  'Büyü mermileri atar (AP ile güçlenir). Zincir, delme ve patlama ile büyür.':
    'Fires magic projectiles (scales with AP). Grows with chain, pierce and blast.',
  'Büyülü Uç': 'Enchanted Tip',
  'Asa hasarı +%10': 'Staff damage +10%',
  'Akıcı Büyü': 'Fluid Spell',
  'Asa hızı +%10': 'Staff speed +10%',
  'Küre Dönüşü': 'Orb Orbit',
  'ÖZELLİK: Etrafında dönen 2 büyü küresi (temas hasarı verir)':
    'FEATURE: 2 magic orbs orbit you (deal contact damage)',
  'Aşırı Yükleme': 'Overload',
  'ÖZELLİK: Her 3. büyü +%50 hasar, +1 delme, daha büyük':
    'FEATURE: Every 3rd spell deals +50% damage, +1 pierce, and is larger',
  Kıvılcım: 'Spark',
  'ÖZELLİK: Büyü vurduktan sonra yakındaki bir düşmana 1 kez seker':
    'FEATURE: Spells ricochet once to a nearby enemy after hitting',
  'Ruh Peşinde': 'Soul Chaser',
  'ÖZELLİK: Büyüler yakındaki düşmanlara doğru döner':
    'FEATURE: Spells curve toward nearby enemies',
  'Yıldız Patlaması': 'Starburst',
  "ÖZELLİK: Asayla öldürdüğün düşman patlar (çevreye hasarının %40'ı)":
    'FEATURE: Enemies you kill with the staff explode (40% of the damage to surroundings)',
  'Asa hasarı +%25, +1 ek büyü': 'Staff damage +25%, +1 extra spell',
  'Asa hasarı': 'Staff damage',
  'Asa hızı': 'Staff speed',
  'Büyü hızı': 'Spell speed',
  'Asa menzili': 'Staff range',
  'Asa kritik şansı': 'Staff crit chance',
};
