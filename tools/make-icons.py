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
        f'export const EMOJI_ICON = {{\n{body},\n}};\n',
        encoding='utf8',
    )
    print('tiles', len(tiles), 'emojis', len(emoji_idx), 'atlas', atlas.size)
