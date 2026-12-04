// BOSSLARIN SON SÖZLERİ: boss ölünce başının üstünde konuşma balonunda çıkar (systems/boss/deathFx.js, render/fx.js drawBubbles).
// Her boss için birkaç satır; biri rastgele seçilir. Listede olmayan boss/mini boss GENERIC'ten konuşur.
export const BOSS_LAST_WORDS = {
  shadowWarden: ['Gölgeler... beni bırakmıyor...', 'Kapı artık... sende...'],
  hulud: ['Kum... beni geri çağırıyor...', 'Çöl... seni de yutacak...'],
  bloodPriest: ['Kanım... yetmedi demek...', 'Sunak... boş kalmayacak...'],
  mira: ['Arkadaşlarım... kaçın...', 'Daha... oynayacaktık...'],
  bodo: ['Göbeğim... yenildi...', 'Bodo... biraz... uyuyacak...'],
  pip: ['Ben... kahramandım aslında...', 'Pip... geri... döne...cek...'],
  kaboom: ['Son fitil... bendim...', 'Bum... küçük bir bum...'],
  ren: ['Kılıcım... sana emanet...', 'Güzel... bir düelloydu...'],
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
  baran: ['Taş... çatladı...', 'Yumruğum... seni tanıdı...'],
  korvin: ['Kuzgunlar... dağılıyor...', 'Kehanetim... yanlış çıktı...'],
  seiran: ['Gölgem... yetişemedi...', 'Bir adım... geç kaldım...'],
  orbis: ['Yörüngem... bozuldu...', 'Her şey... yere düşer...'],
  borak: ['Ha! İyi... bir kavgaydı...', 'Kılıcım... köreldi...'],
  lavin: ['Yapraklar... rüzgara karıştı...', 'Bahçem... soldu...'],
  velkor: ['Boşluk... geri çağırıyor...', 'Kanatlarım... ağırlaştı...'],
  zark: ['Pençelerim... köreldi...', 'Bir dahaki av... benim...'],
  valen: ['Serap... dağıldı...', 'Gerçek... buymuş demek...'],
  zorvak: ['Yıldızım... söndü...', 'Bu gezegen... beni yuttu...'],
  ragor: ['Kızıl sunak... soğudu...', 'Kanım... toprağa karıştı...'],
};
export const GENERIC_LAST_WORDS = ['Bu... son değil...', 'Nasıl... olur...', 'Daha... güçlü dönerim...'];
export const lastWords = (id) => {
  const L = BOSS_LAST_WORDS[id] || GENERIC_LAST_WORDS;
  return L[Math.floor(Math.random() * L.length)];
};
