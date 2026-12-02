# Dodge And Shoot V2 (Progress)

Ders projesi olarak başlayan bu oyunu bırakmak istemedim ve üstüne baya bir şey ekledim. Hâlâ geliştirmeye devam ediyorum, o yüzden başlıkta **Progress** yazıyor :d. Yine JavaScript, Html ve CSS ile yazıldı, yine hiçbir oyun kütüphanesi kullanılmadı.

Oyunu internet üzerinden oynamak için [buraya tıklayınız](https://dodgeandshoot.vercel.app).

## Neler Değişti?

İlk versiyonda tek bir karakter vardı, düşmanlar turlarla geliyordu ve amaç hayatta kalmaktı. V2'de oyunu biraz daha "roguelike" bir hale getirdim. Her oyunda farklı kartlar, eşyalar ve yetenekler çıkıyor, böylece iki oyun birbirine pek benzemiyor.

Önce karakter ve silah seçiyorsunuz. 5 karakter var (Savaşçı, Okçu, Suikastçı, Büyücü ve Nekromant), her birinin kendine ait bir pasifi var. Silah olarak kılıç, yay ve asa seçilebiliyor. Her silahın kendi yetenek ağacı var. Mesela kılıçta hilal dalgası, yayda sekme, asada etrafında dönen büyü küreleri açılabiliyor.

Seviye atladıkça 3 kart arasından birini seçiyorsunuz. Kartların nadirlikleri var, sıradandan başlayıp kadim ve kozmik seviyeye kadar gidiyor. Bazı kartlar birlikte alınınca **evrim kartı** açılıyor, bu kısmı yapmak en eğlenceli kısımlardan biriydi. Kartlardan yeni yetenekler (ateş topu, meteor, dönen tırpanlar...), yoldaşlar ve sınıflar da geliyor. Sınıflar (Vampir, Kumarbaz, Çılgın Savaşçı gibi) birleşince ekstra bonuslar veriyor.

## Haritalar ve Bosslar

Artık 3 harita var: **Gölge Ormanı**, **Kızıl Çöl** ve **Boşluk Kalesi**. Her haritanın kendine ait düşmanları var. Haritanın içinde sandıklar, tüccar, sunaklar ve risk portalı gibi şeyler de bulunuyor. Tüccardan altınla eşya alabiliyorsunuz, sandıklardan da rastgele ödüller çıkıyor.

Her 5 turda bir boss geliyor. Toplamda 30'a yakın boss var ve her birinin kendine ait saldırıları var. Bazılarını sevdiğim animelerden esinlenerek yaptım, oynayanlar tanıyacaktır :d. Bossların saldırılarından önce yerde uyarı çıkıyor, böylece kaçmak için zamanınız oluyor. Oyunun adı da zaten buradan geliyor, kaç ve vur.

## Görseller

İlk versiyonda bütün çizimleri kendim yapmıştım. V2'de bu kadar çok düşman ve boss olunca hepsini elle çizmek mümkün olmadı. Bu yüzden oyunu baştan **piksel sanat** stiline geçirdim. Ana karakterler, zemin ve arayüz için ücretsiz (CC0) piksel paketleri kullandım. Bossların, mini bossların, harita düşmanlarının ve yoldaşların sprite'larını ise paketlerin stiline uysun diye Python ile kod yazarak ürettim. Kullanılan paketlerin hepsini `assets/CREDITS.md` dosyasına yazdım.

## Testler

Bu sefer de ailem ve arkadaşlarım oynadı. Tabiki de yine hatalar vardı :(.

> Düzeltilenler ; <br>
> Düşman saldırı uyarılarının eski yerinde kalması.<br>
> Sandık açılmadan içinden ne çıkacağının belli olması.<br>
> Kart seçme ekranının kasması.<br>
> Sayıların zor okunması (2 ile 8 karışıyordu).<br>
> Türkçe ve İngilizce yazıların birbirine karışması.<br>
> Eklenenler ; <br>
> Türkçe ve İngilizce dil desteği.<br>
> Telefonda oynamak için dokunmatik kontroller.<br>
> Başarımlar ve oyunlar arası kalıcı ilerleme.<br>
> Yoldaşlar (Alev Tilkisi, Kış Kurdu, Gölge Kedisi, Fırtına Kartalı ve Kadim Ejderha).<br>
> Düşmanların ellerinde silah, bossların zehir ve karanlık gibi alan saldırıları.

---

# Dodge And Shoot ( Oyun )

Bu oyun **Web Tabanlı Programlama** dersinin proje ödevi olarak hazırlanmıştır. Oyun JavaScript,Html,CSS kullanılarak hazırlanmıştır. Bu projede JavaScript'in hiçbir oyun kütüphanesi kullanılmamıştır. Kullanılan görseller bana aittir.

Oyunu internet üzerinden oynamak için [buraya tıklayınız](https://dodgeandshoot.vercel.app).

Oyun hakkında bilgi edinmek için bu videoyuda izleyebilirsiniz. [tıklayınız](https://www.youtube.com/watch?v=I1MFfeqhGWo).

## Yapım Aşaması

İlk olarak yapacağım oyunun nasıl olacağı düşünüp paint yardımı ile çizdim. Çizim becerilerim pek iyi değildir :d.

<img src="https://user-images.githubusercontent.com/89478740/235720569-d5224c45-8b5e-4158-9413-16d60c27fd42.png"  style="height: 300px; width:500px;">

Sonra oyunun ana mekaniklerini belirleyip gerekli kodlamaları yaptım. Görselleri eklemeden önce kareler çizerek oyunu test ettim.

<img src="https://user-images.githubusercontent.com/89478740/235720799-dcd2f09b-a8ec-4a14-8774-fe9a42828e17.png"  style="height: 300px; width:500px;">

Düşmanların tura bağlı artmasını, oyunun ilerlemesiyle güçlenmesini ve düşmanlar rastgele doğmasını ekledim. Böylelikle oyun daha oynanabilir bir hale geldi.

Ve en sevidiğim kısma geldik çizim aşaması. Çizimi tablet üzerinden **sketchbook** uygulaması yardımı ile elim ile çizdim. Eğlenceli ve yorucuydu ama kullanmak isterseniz diye resimler klasörünü ekledim.

<img src="https://user-images.githubusercontent.com/89478740/235720940-fe23a3ed-c855-4a47-b682-62211b0ba499.png"  style="height: 400px; width:900px;">

Her şey bittikten sonra oyun tam olarak böyle gözüktü.

<img src="https://user-images.githubusercontent.com/89478740/235721211-d43eb3b9-844b-4d8d-bebb-7a6336965532.png"  style="height: 400px; width:800px;">

### Testler

Oyunu bitirdikten sonra ailem ve arkadaşlarıma oynattım. Tabiki de hatalar vardı :(.

> Düzeltilenler ; <br>
> Düşmanın bazen hasar vurmaması.<br>
> Düşmanın seviye dengesi<br>
> Seviye artırma hataları.<br>
> Oyun bitmeme hatası.<br>
> Ekran çözünürlük hataları.<br>
> Eklenenler ; <br>
> Düşmanları daha iyi hedef almak için nişangah.<br>
> Nasıl hareket edilimesi ile ilgili görseller.
