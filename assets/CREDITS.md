# Asset kaynakları

Tüm üçüncü taraf görseller `assets/vendor/<paket>/` altında, her biri kendi lisans dosyasıyla birlikte.
Hepsi **CC0** (kamu malı): ticari kullanım ve dağıtım serbest, atıf zorunlu değil — yine de teşekkürler:

| Klasör | Paket | Yazar | Kaynak |
|---|---|---|---|
| `0x72/` | 16x16 DungeonTileset II v1.7 | 0x72 | https://0x72.itch.io/dungeontileset-ii |
| `kenney-tiny-dungeon/` | Tiny Dungeon | Kenney | https://kenney.nl/assets/tiny-dungeon |
| `kenney-tiny-town/` | Tiny Town | Kenney | https://kenney.nl/assets/tiny-town |
| `kenney-1-bit/` | 1-Bit Pack | Kenney | https://kenney.nl/assets/1-bit-pack |
| `kenney-fantasy-ui-borders/` | Fantasy UI Borders | Kenney | https://kenney.nl/assets/fantasy-ui-borders |
| `foozle-magic/` | Pixel Magic Effects | Foozle (çizen: lordfitoi) | https://foozlecc.itch.io/pixel-magic-sprite-effects |
| `cs5475-effects/` | Free Pixel Effects | cs5475 | https://cs5475.itch.io/free-pixel-effects |

## Türetilmiş görseller (`assets/ui/`)

- `frame-*.png`: Kenney Fantasy UI Borders çerçevelerinin oyun renklerine boyanmışı (`tools/make-ui-frames.py`).
- `icons.png`: arayüz ikonları — Kenney 1-Bit Pack karoları (`tools/icon-map.json` eşlemesi) + paket
  karşılığı olmayan 8 ikon (şimşek, yıldız, ay, kan, çizme, salyangoz, dalga, döngü) aynı stille elle çizildi
  (`tools/make-icons.py`). Emojiler `src/ui/pixelIcons.js` ile bu ikonlara çevrilir.

## Özgün görseller (`assets/sprites/`)

- `custom.png` + `custom_list.txt`: harita düşmanları, mini bosslar ve bossların sprite'ları özgündür (üçüncü taraf kaynak yok), `tools/make-sprites.py` ile kodla üretilir; 0x72 paketinin stiline uyacak şekilde çizildi.

Yeni paket eklerken: yalnızca CC0 / OFL gibi yeniden dağıtıma izin veren lisanslar (repo herkese açık).
"No redistribution" lisanslı paketler (BDragon, Pimen, CraftPix, Unity Asset Store, Fab) repoya konmaz.

## Yazı tipi

- **Silkscreen** (The Silkscreen Project Authors), SIL Open Font License 1.1: `assets/fonts/` (lisans: `assets/fonts/OFL.txt`). Yalnız rakamlar için kullanılır (`PxDigits`).
