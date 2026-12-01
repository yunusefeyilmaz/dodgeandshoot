"""Kenney Fantasy UI Borders (CC0, beyaz) çerçevelerini oyunun renklerine boyar -> assets/ui/*.png

Her çerçeve: renkli çizgi + 1 px koyu dış hat (koyu zeminde net okunsun).
CSS'te border-image olarak kullanılır (css/5-pixel.css): slice 16, genişlik 16px (1x) ya da 32px (2x).
Çalıştırma (repo kökünden): python tools/make-ui-frames.py   (Pillow gerekir)
"""
from pathlib import Path

from PIL import Image, ImageFilter

SRC = Path('assets/vendor/kenney-fantasy-ui-borders/PNG/Default/Border')
OUT = Path('assets/ui')

# çıktı adı: (kaynak çerçeve no, çizgi rengi)
FRAMES = {
    'frame-bronze': ('011', (176, 138, 78)),   # paneller: süslü köşeler
    'frame-gold': ('005', (240, 200, 105)),    # seçili/vurgulu: çentikli köşeler
    'frame-small': ('015', (138, 108, 62)),    # küçük kutular: düz
    'frame-red': ('005', (210, 80, 70)),       # tehlike/boss
}
OUTLINE = (20, 12, 22)


def make(num, rgb):
    src = Image.open(SRC / f'panel-border-{num}.png').convert('RGBA')
    a = src.split()[3].point(lambda v: 255 if v > 128 else 0)
    halo = a.filter(ImageFilter.MaxFilter(3))
    out = Image.new('RGBA', src.size, (0, 0, 0, 0))
    out.paste(Image.new('RGBA', src.size, OUTLINE + (255,)), mask=halo)
    out.paste(Image.new('RGBA', src.size, rgb + (255,)), mask=a)
    return out


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (num, rgb) in FRAMES.items():
        make(num, rgb).save(OUT / f'{name}.png')
        print('ok', name)
