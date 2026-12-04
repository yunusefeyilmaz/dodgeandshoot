// ÖĞRETİCİ METİNLERİ: her anlatım bir adım listesi döndürür.
// Adım: {sel: hedef (seçici / fonksiyon), title, text, keys: [[açıklama, tuş]], demo: 'inv'|'pet'|'cls'|'shop',
//        action + onAction + actionKey: son düğme özel iş yapar (ör. atılma)}. Hedefi olmayan/görünmeyen adımlar atlanır.
// Metinler düz Türkçe cümle: İngilizcesi src/i18n/en/tutorial.js (tam cümle eşleşmesi).
import { keyOf, keyName } from '../core/keymap.js';

const K = (a) => keyName(keyOf(a));
const touch = () => document.body.classList.contains('touch');
const nth = (sel, i) => () => document.querySelectorAll(sel)[i];
const M = (s) => () => document.getElementById('menu').querySelector(s);
// fare / dokunmatik metni: dokunmatikte "üstüne gel", "tıkla" yerine "dokun"
const tx = (mouse, tap) => (touch() ? tap : mouse);

export const TOURS = {
  // ——— koşu başı: arayüz tanıtımı (ilk koşu) ———
  run: () => [
    {
      title: 'Sefere hoş geldin!',
      text: 'Silahın en yakın düşmana kendiliğinden saldırır. Sen hareket etmeye, kaçmaya ve doğru yerde durmaya odaklan.',
      keys: touch()
        ? [['Hareket', 'Sol başparmak'], ['Atıl', 'ATIL düğmesi']]
        : [['Hareket', K('up') + K('left') + K('down') + K('right')], ['Atıl (kısa dokunulmazlık)', K('dash')], ['Etkileşim', K('interact')]],
    },
    // dokunmatik: ekran kontrolleri (anlatım açıkken görünür kalırlar: touch.js updateTouch)
    ...(touch()
      ? [
          {
            sel: '#joyZone',
            optional: false,
            pad: 0,
            title: 'Hareket',
            text: 'Ekranın sol yarısında herhangi bir yere başparmağını koyup sürükle: joystick orada belirir. Parmağını kaldırınca durursun.',
          },
          {
            sel: '#tDash',
            optional: false,
            title: 'Atıl düğmesi',
            text: 'ATIL seni kısa mesafe fırlatır ve bir anlığına dokunulmaz yapar. Sandık, tüccar gibi bir nesnenin yanına gelince yanında el düğmesi belirir: ona basarak etkileşirsin.',
          },
        ]
      : []),
    { sel: '#hero', title: 'Can ve deneyim', text: 'Kırmızı çubuk canın: sıfırlanırsa koşu biter. Altındaki çubuk deneyim: dolunca seviye atlar ve bir kart seçersin.' },
    { sel: '#chips', title: 'Altın ve güç', text: 'Düşmanlardan altın düşer; onunla yükseltme alırsın. Şimşek, karakterinin toplam gücünü gösterir.' },
    { sel: '#goals', title: 'Hedefler', text: 'Bu koşunun hedefleri. Tamamladıkça Ruh kazanırsın; Ruh ile yeni karakterler açılır.' },
    { sel: '#quests', title: 'Görevler', text: tx('Haritadaki yan görevler burada. İşaretli nesnenin yanında kısa süre durursan ödülü alırsın. Başlığa tıklayarak listeyi gizleyebilirsin.', 'Haritadaki yan görevler burada. İşaretli nesnenin yanında kısa süre durursan ödülü alırsın. Başlığa dokunarak listeyi gizleyebilirsin.') },
    { sel: '#tc', title: 'Turlar', text: 'Hangi turda olduğun ve kalan düşman sayısı. Her 5. tur bir BOSS, her 3. tur bir SÜRÜ. Turlar arasında nefes alırsın.' },
    { sel: '#skills', title: 'Yetenek çubuğu', text: tx('Silahın ve kartlardan gelen yetenekler kendiliğinden kullanılır. Üstüne gelince ne yaptığını görürsün, tıklayınca kapatıp açabilirsin.', 'Silahın ve kartlardan gelen yetenekler kendiliğinden kullanılır. Bir ikona dokununca ne yaptığını görürsün; aynı ikona tekrar dokunursan yeteneği kapatıp açarsın.') },
    { sel: '#clsRow', title: 'Mutatörler', text: 'Sol altta bu koşunun mutatörleri durur: oyunun kurallarını değiştirirler. Seçtiğin sınıflar da buraya gelir.' },
    { sel: '#tr', title: 'Menüler', text: tx('Envanter, Yoldaşlar, Sınıflar ve Yükseltmeler ilk kez işine yarayacakları an burada belirir ve parlar. Tıklayınca sana anlatırım.', 'Envanter, Yoldaşlar, Sınıflar ve Yükseltmeler ilk kez işine yarayacakları an burada belirir ve parlar. Dokununca sana anlatırım.') },
    { sel: '#hHelp', title: 'Yeniden dinle', text: 'Bu anlatımı istediğin zaman soru işaretine basarak yeniden açabilirsin. Hazırsan başlıyoruz!' },
  ],

  // ——— ilk kez beliren HUD menüleri (animasyonlu demo ile) ———
  inv: () => [
    {
      sel: '#invP',
      demo: 'inv',
      title: 'Envanter',
      text: tx(
        'İlk eşyanı aldın! Eşyalar burada birikir ve statları hemen sana eklenir. Üstüne gelince ne verdiğini görürsün; tıklayıp Sat dersen altına çevirirsin.',
        'İlk eşyanı aldın! Eşyalar burada birikir ve statları hemen sana eklenir. Bir eşyaya dokununca ne verdiğini görürsün; Sat dersen altına çevirirsin.',
      ),
    },
    { sel: '#invGrid', title: 'Yuvalar', text: 'Envanterde 10 yer var. Yer dolunca zayıf eşyaları satıp güçlülere yer aç. Eşyalar sandıklardan, tüccardan ve bosslardan gelir.' },
    { sel: '#relicRow', title: 'Özel eşya', text: 'Bazı bosslar yenilince görevle özel eşya kazanırsın. Ayrı yuvada durur, satılamaz.' },
  ],
  pet: () => [
    {
      sel: '#petP',
      demo: 'pet',
      title: 'Yoldaşlar',
      text: tx(
        'Bir yoldaş kazandın! Seninle birlikte savaşır. Yuvasına tıklayınca yeteneklerini görürsün; istemezsen Bırak ile yuvayı boşaltırsın.',
        'Bir yoldaş kazandın! Seninle birlikte savaşır. Yuvasına dokununca yeteneklerini görürsün; istemezsen Bırak ile yuvayı boşaltırsın.',
      ),
    },
    { sel: '#petRow', title: 'Sol alt', text: 'Yoldaşların burada da görünür. Yoldaş yetenekleri ve fazladan yuvalar kartlardan gelir.' },
  ],
  cls: () => [
    {
      sel: '#clsP',
      demo: 'cls',
      title: 'Sınıflar',
      text: 'İlk sınıfını seçtin! Sınıf kalıcı bir bonus ve silahınla sinerji verir. Uyumlu iki sınıf birleşince kombo açılır.',
    },
    { sel: '#clsCombos', title: 'Kombolar', text: 'Aktif kombolar burada listelenir. Yuvalar dolunca bir sınıfı bırakıp yerine yenisini alabilirsin.' },
  ],
  shop: () => [
    {
      sel: '#ov .treewrap',
      demo: 'shop',
      title: 'Yükseltmeler',
      text: tx(
        'Yeterince altın topladın! Burada altınla bu koşu boyunca kalıcı nitelik alırsın. Bir düğüme gelince şu anki ve sonraki değeri görürsün, tıklayınca satın alırsın.',
        'Yeterince altın topladın! Burada altınla bu koşu boyunca kalıcı nitelik alırsın. Bir düğüme dokununca şu anki ve sonraki değeri görürsün; Satın al düğmesiyle alırsın.',
      ),
    },
    { sel: '#ov .shoptabs', title: 'Sekmeler', text: 'Silah, savunma, hareket gibi gruplar. Alabileceğin yükseltme olan sekmede nokta yanar.' },
    { sel: '#ov .tdetail', title: 'Detay', text: 'Seçtiğin düğümün ne kazandıracağı burada. Altının yetiyorsa Yükseltmeler düğmesi yanıp söner.' },
  ],

  // ——— kart ve sınıf seçimi (ilk kez) ———
  cards: () => [
    { sel: '#choices .c2-row', title: 'Seviye atladın!', text: 'Üç karttan birini seç. Kartlar yeni yetenek, nitelik veya yoldaş verir. Aynı türden kartlar birikince sinerji açılır.', keys: touch() ? null : [['Kart seç', '1 · 2 · 3']] },
    { sel: '#choices .c2-ctl', title: 'Yenile ve yasakla', text: 'Yenile ile üç yeni kart çekersin. Yasakla ile istemediğin bir kartı bu koşuda bir daha görmezsin. İkisinin de hakkı sınırlı.' },
  ],
  classpick: () => [
    { sel: '#choices .c2-row', title: 'Sınıf seçimi', text: 'Bosslar yenildikçe sınıf seçersin. Sınıflar kalıcıdır ve sol altta, Sınıflar menüsünde görünür.' },
  ],

  // ——— mükemmel kaçış (ilk kez bir saldırı isabet etmek üzereyken oyun durur) ———
  dodge: (o) => [
    {
      sel: o.rect,
      pad: 14,
      title: 'Dikkat, saldırı geliyor!',
      text: tx(
        'Bir saldırı tam sana çarpmak üzereyken atılırsan MÜKEMMEL KAÇIŞ yaparsın: 4 saniye boyunca saldırı hızın yüzde 25, hareket hızın yüzde 15 artar. Hadi dene!',
        'Bir saldırı tam sana çarpmak üzereyken atılırsan MÜKEMMEL KAÇIŞ yaparsın: 4 saniye boyunca saldırı hızın yüzde 25, hareket hızın yüzde 15 artar. Hadi dene: aşağıdaki Atıl düğmesine bas!',
      ),
      keys: touch() ? null : [['Atıl', K('dash')]],
      action: '💨 Atıl!',
      actionKey: 'dash',
      onAction: o.dash,
    },
  ],

  // ——— ana menü sayfaları (ilk girişte) ———
  p_main: () => [
    { sel: () => M('#mPlay')() || M('#mResume')(), title: 'Oyna', text: 'Harita, karakter ve silah seçip sefere çıkarsın. Yarıda kalan koşun varsa Devam et ile sürdürürsün.' },
    { sel: M('.mm-btns'), title: 'Bölümler', text: 'Diğer bölümler. Koşu oynadıkça yenileri açılır; yeni açılan bölümde YENİ yazar ve ilk girişte sana anlatırım.' },
    { sel: M('.rank'), title: 'Hesap rütbesi', text: 'Her koşu hesabına deneyim verir. Rütben yükseldikçe her koşuda geçerli kalıcı bonuslar açılır.' },
    { sel: M('.rk-res'), title: 'Kaynaklar', text: 'Ruh karakter açar, Boss Puanı silah ağacında, Yıldız ise yıldız yeteneklerinde harcanır.' },
    { sel: M('.tutq'), title: 'Soru işareti', text: 'Her sayfada bu düğme var. Anlatımı yeniden dinlemek istersen bas.' },
  ],
  p_play: () => [
    { sel: nth('#menu .pickrow', 0), title: 'Harita', text: 'Her haritanın kendi düşmanları ve bossları var. Bitirdikçe yıldız kazanır, yeni haritalar açarsın.' },
    { sel: nth('#menu .pickrow', 1), title: 'Karakter', text: 'Her karakterin bir pasif yeteneği ve başlangıç statları var. Soru işaretli olanları Karakterler sayfasında keşfedersin.' },
    { sel: nth('#menu .pickrow', 2), title: 'Silah', text: 'Silah oyun tarzını belirler. Yeni silahlar bossları yendikçe açılır.' },
    { sel: M('.lz'), title: 'Zorluk', text: 'Zorluk arttıkça düşmanlar güçlenir ama ödüller de artar. Yüksek zorlukta bitirmek fazladan yıldız verir.' },
    { sel: M('#mTree'), title: 'Silah ağacı', text: 'Boss Puanı ile seçili silaha kalıcı yetenekler açarsın.' },
    { sel: M('#mGo'), title: 'Hazırsan', text: 'BAŞLA ile sefere çık!' },
  ],
  p_chars: () => [
    { sel: M('.wlist'), title: 'Karakterler', text: tx('Tüm karakterler burada. Birine tıklayınca ayrıntısını görürsün. Kilitli olanları Ruh ile açarsın.', 'Tüm karakterler burada. Birine dokununca ayrıntısını görürsün. Kilitli olanları Ruh ile açarsın.') },
    { sel: M('.cdet > div'), title: 'Ayrıntı', text: 'Karakterin pasif yeteneği, başlangıç statları ve seviyesi. Bir karakterle oynadıkça o karakter seviye atlar.' },
    { sel: M('#ctree'), title: 'Karakter ağacı', text: 'Her karakter seviyesi bir Ruh Puanı verir. Burada harcayıp karakterine kalıcı güç katarsın; istersen sıfırlayabilirsin.' },
    { sel: M('.mhead .sub'), title: 'Ruh', text: 'Ruh her koşu sonunda öldürme, tur ve boss başına kazanılır.' },
  ],
  p_stars: () => [
    { sel: nth('#menu .wlist', 0), title: 'Yıldızlar', text: 'Her harita üç yıldız verir: bitir, Zorluk 2 ve üstünde bitir, Zorluk 4 ve üstünde bitir.' },
    { sel: nth('#menu .wlist', 1), title: 'Yıldız yetenekleri', text: 'Yıldızları kalıcı yeteneklere harca. Geri alıp başka yeteneklere dağıtabilirsin.' },
  ],
  p_codex: () => [
    { sel: M('.wtabs'), title: 'Kodeks', text: 'Kartlar, sınıflar, eşyalar, düşmanlar ve bosslar sekmeler halinde.' },
    { sel: M('.cxgrid'), title: 'Keşifler', text: 'Oyunda karşılaştıkların görünür, karşılaşmadıkların soru işareti olarak kalır.' },
    { sel: M('#cxd'), title: 'Ayrıntı', text: tx('Bir öğeye tıkla, ne yaptığı burada yazar.', 'Bir öğeye dokun, ne yaptığı burada yazar.') },
  ],
  p_ach: () => [
    { sel: M('.mhead .sub'), title: 'Başarılar', text: tx('Oynadıkça başarılar açılır; bazıları ödül verir. Kilitli başarının üstüne gelince ne gerektiğini görürsün.', 'Oynadıkça başarılar açılır; bazıları ödül verir. Kilitli bir başarıya dokununca ne gerektiğini görürsün.') },
  ],
  p_stat: () => [
    { sel: M('.mhead'), title: 'İstatistikler', text: 'Tüm koşularının toplamı: öldürmeler, oynama süresi, en iyi turlar ve silah başına sonuçlar.' },
  ],
  p_guide: () => [
    { sel: M('.cdet'), title: 'Rehber', text: 'Oyunun kurallarını konu konu anlatır. Soldan bir başlık seç.' },
  ],
  p_set: () => [
    { sel: M('.keys'), title: 'Ayarlar', text: 'Dil, ses, grafik ve dokunmatik ayarları. Tuş atamalarını en altta değiştirebilirsin.' },
    { sel: M('#sTut'), title: 'Öğreticiler', text: 'Tüm anlatımları sıfırlarsan yeni oyuncu gibi her şey adım adım yeniden açılır.' },
  ],
  p_tree: () => [
    { sel: M('.wtabs'), title: 'Silah ağacı', text: 'Yukarıdan bir silah seç. Her silahın kendi kalıcı ağacı var.' },
    { sel: M('#mtree'), title: 'Düğümler', text: 'Boss Puanı ile düğüm açarsın; dallar sırayla açılır. Bossları yendikçe puan kazanırsın.' },
    { sel: M('#mdet'), title: 'Detay', text: tx('Üstüne geldiğin düğümün ne yaptığı ve maliyeti burada.', 'Dokunduğun düğümün ne yaptığı ve maliyeti burada.') },
    { sel: M('#mReset'), title: 'Sıfırla', text: 'Puanları geri alıp başka bir yola harcayabilirsin.' },
  ],
};
export const TOUR_IDS = Object.keys(TOURS);
