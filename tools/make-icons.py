"""Emoji -> piksel ikon atlası.

Girdi : tools/icon-map.json   { "<emoji>": <Kenney 1-Bit karo no (49 sütun)> | null }
        + aşağıdaki CUSTOM (1-bit paketinde karşılığı olmayan ikonlar, aynı stil ve paletle elle çizildi)
Çıktı : assets/ui/icons.png         (yalnız kullanılan karolar, 16 sütunluk sıkı atlas)
        src/ui/pixelIconMap.js      (emoji -> atlas indeksi; U+FE0F atılmış anahtarlar)
Çalıştırma (repo kökünden): python tools/make-icons.py   (Pillow gerekir)
"""
import json
from pathlib import Path

from PIL import Image

SHEET = Path('assets/vendor/kenney-1-bit/colored-transparent_packed.png')
COLS_SRC = 49
OUT_PNG = Path('assets/ui/icons.png')
OUT_JS = Path('src/ui/pixelIconMap.js')
COLS = 16

Y = (244, 180, 27)
R = (230, 72, 46)
B = (60, 172, 215)
G = (56, 217, 115)
BR = (191, 121, 88)
L = (207, 198, 184)

ARROWS = [
    '................',
    '.....######.....',
    '...###....###...',
    '..##........##..',
    '.##........####.',
    '.##.........##..',
    '##..............',
    '##..............',
    '..............##',
    '..............##',
    '..##.........##.',
    '.####........##.',
    '..##........##..',
    '...###....###...',
    '.....######.....',
    '................',
]
CUSTOM = {
    '⚡': (Y, [
        '................',
        '.........####...',
        '........####....',
        '.......####.....',
        '......####......',
        '.....####.......',
        '....#########...',
        '...#########....',
        '.......####.....',
        '......####......',
        '.....####.......',
        '....###.........',
        '...##...........',
        '..#.............',
        '................',
        '................',
    ]),
    '⭐': (Y, [
        '................',
        '.......##.......',
        '.......##.......',
        '......####......',
        '......####......',
        '.##############.',
        '..############..',
        '...##########...',
        '....########....',
        '....########....',
        '...####..####...',
        '...###....###...',
        '..###......###..',
        '..##........##..',
        '................',
        '................',
    ]),
    '🌑': (L, [
        '................',
        '.....#####......',
        '...######.......',
        '..#####.........',
        '.#####..........',
        '.####...........',
        '#####...........',
        '####............',
        '####............',
        '#####...........',
        '.####...........',
        '.#####..........',
        '..#####.........',
        '...######.......',
        '.....#####......',
        '................',
    ]),
    '🩸': (R, [
        '................',
        '.......##.......',
        '.......##.......',
        '......####......',
        '......####......',
        '.....######.....',
        '....########....',
        '....########....',
        '...##########...',
        '...##########...',
        '...######.###...',
        '...######.###...',
        '....####.###....',
        '.....######.....',
        '................',
        '................',
    ]),
    '👟': (BR, [
        '................',
        '....#####.......',
        '....#####.......',
        '....#####.......',
        '....#####.......',
        '....#####.......',
        '....######......',
        '....#######.....',
        '....########....',
        '...###########..',
        '...############.',
        '...############.',
        '..#############.',
        '..##############',
        '................',
        '................',
    ]),
    '🐌': (G, [
        '................',
        '................',
        '.....######.....',
        '....##....##....',
        '...##.####.##...',
        '...#.##..#..#...',
        '...#.#.##.#.#.#.',
        '...#.##...#.#.#.',
        '#...##.####.###.',
        '##...######.##..',
        '.##############.',
        '..#############.',
        '................',
        '................',
        '................',
        '................',
    ]),
    '🌊': (B, [
        '................',
        '................',
        '.....####.......',
        '...###..###.....',
        '..##.....##.....',
        '.##...##..#.....',
        '.#...####.......',
        '##..##..##...##.',
        '#..##....##.##..',
        '..##......###...',
        '.##..####..##...',
        '##..##..##..##..',
        '#..##....##..##.',
        '..##......##..#.',
        '................',
        '................',
    ]),
    '🔄': (L, ARROWS),
    '🔁': (L, ARROWS),
}


P = (176, 112, 230)
DR = (170, 30, 40)
# Statların kendi ikonları: özel kullanım alanı karakteri (U+E0xx) -> (1-Bit karo no, renk).
# src/ui/icons.js STAT_ICON aynı karakterleri kullanır; böylece her stat ayırt edilebilir (yedek ✦ yok).
STATS = {
    '': (1061, Y),   # attackSpeed: hız çizgili ok
    '': (616, R),    # critDmg: patlayan vuruş
    '': (288, L),    # armorPen: kazma (zırh kırar)
    '': (326, R),    # lethality: hançer
    '': (228, P),    # magicPen: büyü asası
    '': (278, P),    # magicFlat: üç dişli asa
    '': (580, DR),   # omnivamp: kan iksiri
    '': (233, B),    # mr: haçlı kalkan (büyü direnci)
    '': (529, G),    # regen: yeşil kalp
    '': (377, BR),   # backstab: kısa bıçak
    '': (1048, Y),   # multishot: dört yöne ok
    '': (1066, P),   # resPen: yasak işareti (direnç kırma)
    '': (676, R),    # blastRadius: kesik halka
    '': (617, R),    # blastCount: kıvılcım kümesi
    '': (1062, G),   # dashCharges: hız oku
    '': (627, G),    # dashCdMul: kum saati
    '': (565, R),    # dashBlast: savrulan kesikler
    '': (504, R),    # dashTrail: alev izi
    '': (625, B),    # dashIframe: koruma halkası
    '': (1063, B),   # homing: güdümlü füze
    '': (628, R),    # rageDur: dolu kum saati
    '': (1056, Y),   # focus: hedef halkası
    '': (1074, L),   # stillBonus: duran heykel
    '': (622, L),    # soldierLife: kafatası
    '': (620, L),    # soldierMax: kemik
    '': (88, BR),    # speed: çizme
    '': (564, L),    # orbitCount: kavisli tırpan ağzı
}
WOLF = [
    '................',
    '.##..........##.',
    '.###........###.',
    '.####......####.',
    '.##############.',
    '.##############.',
    '.###..####..###.',
    '.###..####..###.',
    '..############..',
    '..############..',
    '...##########...',
    '....###..###....',
    '.....######.....',
    '......####......',
    '.......##.......',
    '................',
]
# Yoldaş ikonları: her yoldaş kendi renginde ve ayırt edilebilir (tilki ile kurt aynı karoyu paylaşıyordu).
PET_ICONS = {
    '🦊': (374, (255, 138, 61)),   # Alev Tilkisi
    '🐺': (WOLF, (143, 216, 255)),  # Kış Kurdu: elle çizilen kurt başı
    '🐈‍⬛': (373, (170, 130, 255)),  # Gölge Kedisi
    '🦅': (369, (255, 224, 102)),  # Fırtına Kartalı
    '🐉': (421, (255, 90, 42)),    # Kadim Ejderha
}
# Eşya id ->(1-Bit karo no, yeniden boyama rengi ya da None). Envanter ve yerdeki düşüşler kullanır.
ITEMS = {
    'boots': ('👟', None),  # 1-Bit'te çizme yok: elle çizilen ikon
    'amulet': (388, None),
    'sword': (375, None),
    'rod': (278, None),
    'ring': (337, None),
    'cloak': (86, None),
    'vamp': (424, R),
    'guard': (82, None),
    'orb': (523, None),
    'lens': (1056, B),
    'piercer': (179, None),
    'fang': (473, G),
    'storm': (280, B),
    'gauntlet': (90, L),
    'frostring': (340, None),
    'drinker': (476, P),
    'windcharm': (389, G),
    'stormcrown': (141, B),
    'titanplate': (85, Y),
    'chalice': (824, R),
    'reaper': (564, R),       # Biçici Kılıç: kavisli kızıl ağız
    'voidpen': (435, P),      # Boşluk Kolyesi
    'hunter': (91, G),        # Avcı Pençesi
    'crown': (141, None),     # Kumarbaz Tacı: altın taç
    'heart': (532, Y),        # Titan Kalbi
    'venomcrown': (142, G),   # Zehir Kraliçesi Tacı
    'h1a': (89, BR),          # Kadim Pençe
    'h1b': (817, None),       # Kadim Rün: parşömen
    'h2a': (279, Y),          # İlahi Asa
    'h2b': (233, Y),          # İlahi Kalkan
    'h3a': (187, P),          # Kozmik Küre
    'h3b': (83, P),           # Kozmik Zırh
    'wormtooth': (669, G),    # Solucan Dişi
    'bloodcrown': (142, R),   # Kan Tacı
    'glassorb': (187, B),     # Cam Küre
    'madheart': (531, P),     # Çılgın Kalp
}


def recolor(tile, rgb):
    out = Image.new('RGBA', tile.size, (0, 0, 0, 0))
    out.paste(Image.new('RGBA', tile.size, rgb + (255,)), mask=tile.split()[3])
    return out


def draw(rgb, rows):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '#':
                im.putpixel((x, y), rgb + (255,))
    return im


def norm(e):
    return e.replace('️', '')


if __name__ == '__main__':
    mapping = json.loads(Path('tools/icon-map.json').read_text(encoding='utf8'))
    sheet = Image.open(SHEET).convert('RGBA')
    tiles, by_src, emoji_idx = [], {}, {}
    for e, src in mapping.items():
        if src is None or norm(e) in emoji_idx:
            continue
        if src not in by_src:
            x, y = (src % COLS_SRC) * 16, (src // COLS_SRC) * 16
            by_src[src] = len(tiles)
            tiles.append(sheet.crop((x, y, x + 16, y + 16)))
        emoji_idx[norm(e)] = by_src[src]
    for e, (rgb, rows) in CUSTOM.items():
        emoji_idx[norm(e)] = len(tiles)
        tiles.append(draw(rgb, rows))
    for ch, (src, rgb) in STATS.items():
        x, y = (src % COLS_SRC) * 16, (src // COLS_SRC) * 16
        emoji_idx[ch] = len(tiles)
        tiles.append(recolor(sheet.crop((x, y, x + 16, y + 16)), rgb))
    for e, (src, rgb) in PET_ICONS.items():
        emoji_idx[norm(e)] = len(tiles)
        if isinstance(src, list):
            tiles.append(draw(rgb, src))
        else:
            x, y = (src % COLS_SRC) * 16, (src // COLS_SRC) * 16
            tiles.append(recolor(sheet.crop((x, y, x + 16, y + 16)), rgb))
    item_idx = {}
    for iid, (src, rgb) in ITEMS.items():
        if isinstance(src, str):  # emoji ikonunu paylaş
            item_idx[iid] = emoji_idx[norm(src)]
            continue
        x, y = (src % COLS_SRC) * 16, (src // COLS_SRC) * 16
        t = sheet.crop((x, y, x + 16, y + 16))
        item_idx[iid] = len(tiles)
        tiles.append(recolor(t, rgb) if rgb else t)
    rows_n = (len(tiles) + COLS - 1) // COLS
    atlas = Image.new('RGBA', (COLS * 16, rows_n * 16), (0, 0, 0, 0))
    for i, t in enumerate(tiles):
        atlas.paste(t, ((i % COLS) * 16, (i // COLS) * 16))
    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT_PNG)
    body = ',\n'.join(f'  {json.dumps(k, ensure_ascii=False)}: {v}' for k, v in sorted(emoji_idx.items(), key=lambda kv: kv[1]))
    OUT_JS.write_text(
        '// OTOMATİK ÜRETİLDİ: tools/make-icons.py (elle düzenlemeyin; tools/icon-map.json\'u değiştirip yeniden çalıştırın).\n'
        f'// Emoji (U+FE0F atılmış) -> assets/ui/icons.png içindeki 16 px karo indeksi ({COLS} sütun).\n'
        f'export const ICON_COLS = {COLS},\n  ICON_ROWS = {rows_n};\n'
        f'export const EMOJI_ICON = {{\n{body},\n}};\n'
        '// Eşya id -> atlas indeksi (data/items.js; eşyaların emoji alanı yok)\n'
        f'export const ITEM_ICON = {json.dumps(item_idx)};\n',
        encoding='utf8',
    )
    print('tiles', len(tiles), 'emojis', len(emoji_idx), 'items', len(item_idx), 'atlas', atlas.size)
