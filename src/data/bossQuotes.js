// BOSSLARIN SON SÖZLERİ: boss ölünce başının üstünde konuşma balonunda çıkar (systems/boss/deathFx.js, render/fx.js drawBubbles).
// Her boss için birkaç satır; biri rastgele seçilir. Listede olmayan boss/mini boss GENERIC'ten konuşur.
export const BOSS_LAST_WORDS = {
  shadowWarden: ['Gölgeler... beni bırakmıyor...', 'Kapı artık... sende...'],
  hulud: ['Kum... beni geri çağırıyor...', 'Çöl... seni de yutacak...'],
  bloodPriest: ['Kanım... yetmedi demek...', 'Sunak... boş kalmayacak...'],
  nel: ['Kardeşlerim... kaçın...', 'Bu... oyun değildi...'],
  don: ['Göbeğim... yenildi...', 'Don pes etmez... ama bu sefer...'],
  peshce: ['Ben... kahramandım aslında...', 'Peshce... geri... döne...cek...'],
  kaboom: ['Son fitil... bendim...', 'Bum... küçük bir bum...'],
  itsugo: ['Kılıcım... sana emanet...', 'Güzel... bir düelloydu...'],
  windLord: ['Rüzgar... dindi...', 'Fırtınasız... sessizlik...'],
  vesper: ['Gece... çok kısaydı...', 'Ay doğmadan... gidiyorum...'],
  venomQueen: ['Yumurtalarım... intikamımı alacak...', 'Zehrim... sende kalsın...'],
  kronos: ['Zamanım... doldu...', 'Saat... durdu...', 'Geri saramıyorum... artık...'],
  iceDragon: ['Buz... eriyor...', 'Kanatlarım... dondu...'],
  fireLord: ['Alev... sönmez... sadece bekler...', 'Küllerimden... döneceğim...'],
  raiden: ['Gök gürültüsü... sustu...', 'Şimşek... iki kez... düşmez...'],
  crimsonGolem: ['Taş... kırıldı...', 'Toprağa... dönüyorum...'],
  ironTitan: ['Sistem... kapanıyor...', 'Çelik... paslandı...'],
  nefer: ['Mezarım... açık kalsın...', 'Güneş... batıyor...'],
  magmor: ['Çekirdeğim... soğuyor...', 'Lav... taşlaştı...'],
  ancientSpirit: ['Bin yıl... bekledim... bunun için...', 'Ruhum... serbest...'],
  garu: ['Daha... güçlü... olmalıydım...', 'Son vuruşu... sen yaptın...'],
  itachi: ['Gözlerim... artık görmüyor...', 'Belki... doğrusu buydu...'],
  kakashi: ['Kitabımı... bitiremedim...', 'Geç kaldım... yine...'],
  pain: ['Acıyı... sen de tanıyacaksın...', 'Barış... bu muydu...'],
  kenpachi: ['Ha! İşte bu... dövüştü...', 'Sonunda... eğlendim...'],
  byakuro: ['Yapraklar... döküldü...', 'Onurum... kırıldı...'],
  ulkiora: ['Kalp... bu muydu...', 'Hiçliğe... dönüyorum...'],
  grimmjow: ['Bu iş... bitmedi...', 'Kral... düşmez... sadece dinlenir...'],
  aizen: ['İmkansız... bu bir yanılsama olmalı...', 'Göğe... bu kadar yakınken...'],
  frieza: ['Bir maymun... beni yendi...', 'Bu... son formum değildi...'],
  sukuna: ['Eğlenceliydi... velet...', 'Parmaklarım... dağılıyor...'],
};
export const GENERIC_LAST_WORDS = ['Bu... son değil...', 'Nasıl... olur...', 'Daha... güçlü dönerim...'];
export const lastWords = (id) => {
  const L = BOSS_LAST_WORDS[id] || GENERIC_LAST_WORDS;
  return L[Math.floor(Math.random() * L.length)];
};
