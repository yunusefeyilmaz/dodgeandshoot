#!/usr/bin/env python3
"""Özgün piksel-sanat düşman/boss sprite'ları üretir (0x72 DungeonTileset II stiline uyumlu).

Çıktı:
  assets/sprites/custom.png       tek paketlenmiş atlas
  assets/sprites/custom_list.txt  'ad x y w h' satırları (0x72 tile_list.txt ile aynı biçim)

Kare adları: x_<id>_idle_anim_f0..3, x_<id>_run_anim_f0..3 ('x_' öneki 0x72 adlarıyla çakışmayı önler).
Her karakter, katmanlı ilkel şekillerle (dikdörtgen/elips/çizgi/ASCII) ve malzeme anahtarlarıyla çizilir;
sonra otomatik gölgelendirme (üst-sol ışık, 3 ton) ve 1px koyu kontur (alfa genişletme) uygulanır.
Animasyon kareleri aynı çizim fonksiyonundan, 'a' (nefes/adım/salınım/süzülme) parametreleriyle türetilir.

Kullanım:  python tools/make-sprites.py [--sheet çıktı.png]
"""
import colorsys
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'assets', 'sprites')
OUTLINE = (26, 18, 32, 255)  # #1a1220


# ---------------------------------------------------------------- renk rampaları
def hx(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def hsv(rgb):
    return colorsys.rgb_to_hsv(*(v / 255 for v in rgb))


def rgb(h, s, v):
    h %= 1.0
    return tuple(int(round(max(0, min(1, c)) * 255)) for c in colorsys.hsv_to_rgb(h, max(0, min(1, s)), max(0, min(1, v))))


def toward(h, target, amt):
    d = ((target - h + 0.5) % 1.0) - 0.5
    return h + d * amt


def ramp(col, sat=0.85, val=0.88):
    """3 ton: (açık, taban, koyu). Gölgeler mora, ışıklar sarıya hafif kayar (0x72'deki gibi)."""
    h, s, v = hsv(hx(col) if isinstance(col, str) else col)
    base = rgb(h, s * sat, v * val)
    lite = rgb(toward(h, 0.14, 0.08), s * sat * 0.75, min(1, v * val + 0.16))
    dark = rgb(toward(h, 0.75, 0.12), min(1, s * sat * 1.1 + 0.05), v * val * 0.58)
    return (lite, base, dark)


def flat(col):
    return hx(col) if isinstance(col, str) else col


# sabit malzemeler
STD = {
    'skin': ramp('#f0c8a0', 0.9, 1.0),
    'tan': ramp('#c08a5a', 1.0, 1.0),
    'pale': ramp('#e8e4f0', 1.0, 1.0),
    'bone': ramp('#e6dcc0', 1.0, 1.0),
    'steel': ramp('#a8b4c4', 1.0, 1.0),
    'iron': ramp('#6a7484', 1.0, 1.0),
    'gold': ramp('#e8b84a', 1.0, 1.0),
    'wood': ramp('#8a5a3a', 1.0, 1.0),
    'black': ramp('#3a3450', 1.0, 1.0),
    'cloth': ramp('#4a4060', 1.0, 1.0),
    'leather': ramp('#6a4a3a', 1.0, 1.0),
    'stone': ramp('#7a7480', 1.0, 1.0),
    'white': ramp('#f4f4fa', 0.6, 1.0),
    'leaf': ramp('#4a9a4a', 1.0, 1.0),
}
INK = OUTLINE[:3]


# ---------------------------------------------------------------- tuval
class Spr:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.m = [[None] * w for _ in range(h)]

    def p(self, x, y, m):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.m[y][x] = m

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.m[y][x]
        return None

    def rect(self, x, y, w, h, m):
        for yy in range(int(round(y)), int(round(y)) + int(h)):
            for xx in range(int(round(x)), int(round(x)) + int(w)):
                self.p(xx, yy, m)

    def ell(self, cx, cy, rx, ry, m):
        """Dolu elips; cx/cy yarım piksel olabilir (çift genişlik için .5)."""
        for yy in range(int(cy - ry - 1), int(cy + ry + 2)):
            for xx in range(int(cx - rx - 1), int(cx + rx + 2)):
                dx = (xx + 0.5 - (cx + 0.5)) / (rx + 0.35)
                dy = (yy + 0.5 - (cy + 0.5)) / (ry + 0.35)
                if dx * dx + dy * dy <= 1.0:
                    self.p(xx, yy, m)

    def line(self, x0, y0, x1, y1, m, t=1):
        x0, y0, x1, y1 = int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1))
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.rect(x0, y0, t, t, m)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def poly(self, pts, m):
        ys = [p[1] for p in pts]
        for yy in range(int(min(ys)), int(max(ys)) + 1):
            xs = []
            n = len(pts)
            for i in range(n):
                (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
                if y0 == y1:
                    continue
                if min(y0, y1) <= yy + 0.5 < max(y0, y1):
                    xs.append(x0 + (yy + 0.5 - y0) * (x1 - x0) / (y1 - y0))
            xs.sort()
            for i in range(0, len(xs) - 1, 2):
                for xx in range(int(round(xs[i])), int(round(xs[i + 1]))):
                    self.p(xx, yy, m)

    def art(self, x, y, rows, key):
        """ASCII harita: key = {karakter: malzeme}; '.' ve ' ' boş."""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in key:
                    self.p(x + i, y + j, key[ch])

    def mirror_art(self, cx, y, rows, key):
        """Yarım ASCII haritayı simetrik çizer (sol yarı verilir, cx = simetri ekseninin sağ sütunu)."""
        for j, row in enumerate(rows):
            n = len(row)
            for i, ch in enumerate(row):
                if ch in key:
                    self.p(cx - n + i, y + j, key[ch])
                    self.p(cx + n - 1 - i, y + j, key[ch])

    def render(self, pal):
        """Malzeme anahtarları → RGBA (gölgeli) + kontur."""
        # 1px kenar payı: çerçeve kenarındaki boya silinir, kontur oraya düşer (kırpık kenar olmaz)
        for y in range(self.h):
            for x in range(self.w):
                if x in (0, self.w - 1) or y in (0, self.h - 1):
                    self.m[y][x] = None
        img = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0))
        px = img.load()
        M = self.m
        for y in range(self.h):
            for x in range(self.w):
                m = M[y][x]
                if m is None:
                    continue
                if isinstance(m, tuple):  # düz renk (göz, parıltı, iç çizgi)
                    px[x, y] = m + (255,)
                    continue
                r = pal.get(m) or STD.get(m.rstrip('0123456789'))
                if r is None:
                    raise KeyError(m)
                if len(r) == 3 and isinstance(r[0], int):  # tek renk
                    px[x, y] = r + (255,)
                    continue
                key = m.rstrip('0123456789')

                def same(xx, yy):
                    o = self.get(xx, yy)
                    return isinstance(o, str) and o.rstrip('0123456789') == key and o == m

                top = not same(x, y - 1)
                bot = not same(x, y + 1)
                rt = not same(x + 1, y)
                lf = not same(x - 1, y)
                if bot and not top:
                    c = r[2]
                elif rt and not lf and not top:
                    c = r[2]
                elif top and not bot:
                    c = r[0]
                elif lf and not rt:
                    c = r[0]
                else:
                    c = r[1]
                px[x, y] = c + (255,)
        # kontur: 4-komşu alfa genişletme
        out = img.copy()
        op = out.load()
        for y in range(self.h):
            for x in range(self.w):
                if px[x, y][3]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < self.w and 0 <= yy < self.h and px[xx, yy][3]:
                        op[x, y] = OUTLINE
                        break
        return out


# ---------------------------------------------------------------- animasyon parametreleri
class A:
    pass


def anim(kind, mode, f):
    a = A()
    a.f, a.run = f, mode == 'run'
    a.L = (0, 0)  # (dx, kalkış)
    a.R = (0, 0)
    a.yo = 0  # üst gövde dikey kayma (+ aşağı)
    a.sw = 0  # pelerin/saç salınımı (-1..1)
    a.arm = 0  # kol salınımı (-1..1)
    a.hv = 0  # süzülme yüksekliği (+ yukarı)
    a.hop = 0
    a.blink = False
    a.flick = f  # alev/parıltı titremesi
    if kind in ('walk', 'big'):
        if not a.run:
            a.yo = (0, 0, 1, 1)[f]
            a.sw = (0, 1, 1, 0)[f]
            a.blink = f == 3 and kind == 'walk'
        else:
            a.yo = (0, -1, 0, -1)[f] if kind == 'walk' else (0, 0, 1, 0)[f]
            a.L = ((1, 1), (0, 0), (-1, 0), (0, 0))[f]
            a.R = ((-1, 0), (0, 0), (1, 1), (0, 0))[f]
            a.arm = (1, 0, -1, 0)[f]
            a.sw = (1, 1, 0, 1)[f]
    elif kind == 'float':
        if not a.run:
            a.hv = (0, 1, 2, 1)[f]
            a.sw = (0, 1, 0, -1)[f]
        else:
            a.hv = (1, 2, 1, 0)[f]
            a.sw = (-1, -1, -1, -1)[f] if f % 2 else (-1, 0, -1, 0)[f]
            a.arm = (1, 0, -1, 0)[f]
    elif kind == 'hop':  # balçık/böcek: bekleme = ezilme, koşu = sıçrama + bacak çırpma
        if not a.run:
            a.yo = (0, 0, 1, 0)[f]
        else:
            a.hop = (0, 2, 3, 1)[f]
            a.L = ((1, 0), (0, 1), (-1, 0), (0, 1))[f]
            a.R = ((-1, 0), (0, 1), (1, 0), (0, 1))[f]
    elif kind == 'quad':
        if not a.run:
            a.yo = (0, 0, 1, 1)[f]
            a.sw = (0, 1, 1, 0)[f]
        else:
            a.yo = (0, -1, 0, -1)[f]
            a.L = ((2, 1), (0, 0), (-2, 0), (0, 0))[f]
            a.R = ((-2, 0), (0, 0), (2, 1), (0, 0))[f]
            a.sw = (1, 0, -1, 0)[f]
    return a


# ---------------------------------------------------------------- ortak parçalar
def legs(s, a, cx, G, top, gap, bw, m, foot=None, yo=0):
    """İki bacak; sol bacak cx-gap-bw, sağ bacak cx+gap. top: gövde altı (yo ile oynar)."""
    for (dx, lift), x in ((a.L, cx - gap - bw), (a.R, cx + gap)):
        t = top + yo
        b = G - lift
        s.rect(x + dx, t, bw, b - t + 1, m)
        if foot:
            s.rect(x + dx, b, bw + 1, 1, foot)


def eyes(s, x, y, col=(255, 255, 255), gap=2, blink=False, pupil=None, w=1):
    """3/4 ön görünüm, sağa bakan iki göz."""
    for i in (0, gap + w):
        if blink:
            s.rect(x + i, y, w, 1, INK)
        else:
            s.rect(x + i, y, w, 1, col)
            if pupil:
                s.p(x + i + w - 1, y + 1, pupil)


# ================================================================ KARAKTERLER
# Her çizim fonksiyonu: f(s, a) ; s: Spr, a: animasyon parametreleri. G = taban satırı (kontur için 1px boşluk).
C = []


def char(cid, w, h, kind, pal=None):
    def deco(fn):
        C.append(dict(id=cid, w=w, h=h, kind=kind, pal=pal or {}, draw=fn))
        return fn
    return deco


# ------------------------------------------------ harita düşmanları (16 genişlik)
@char('wolf', 16, 16, 'quad', {'fur': ramp('#6a7a8a'), 'fur2': ramp('#4e5a6a'), 'belly': ramp('#a8b4c0')})
def _wolf(s, a):
    G = s.h - 2
    yo = a.yo
    # arka bacaklar (koyu), ön bacaklar
    for (dx, lift), x, m in ((a.R, 3, 'fur2'), (a.L, 10, 'fur2'), (a.L, 4, 'fur'), (a.R, 11, 'fur')):
        s.rect(x + dx // 2, 11 + yo, 1, G - lift - 11 - yo + 1, m)
    s.ell(7, 9 + yo, 5, 2.5, 'fur')  # gövde
    s.rect(4, 11 + yo, 6, 1, 'belly')
    # kuyruk
    s.line(2, 8 + yo + a.sw, 0, 6 + yo + a.sw, 'fur2')
    s.p(1, 7 + yo + a.sw, 'fur2')
    # baş (sağa bakar)
    s.ell(12, 6 + yo, 2.5, 2.5, 'fur')
    s.rect(13, 7 + yo, 3, 2, 'fur')  # burun
    s.p(15, 7 + yo, INK)
    s.p(11, 3 + yo, 'fur2')
    s.p(13, 3 + yo, 'fur2')  # kulaklar
    s.p(13, 6 + yo, (255, 70, 70))  # kırmızı göz
    s.rect(13, 9 + yo, 2, 1, 'belly')


@char('treant', 32, 32, 'big', {'bark': ramp('#6a4a32'), 'bark2': ramp('#55392a'), 'moss': ramp('#5a7a3a'),
                                 'crown': ramp('#4f8a3a')})
def _treant(s, a):
    G = s.h - 2
    yo = a.yo
    # kök bacaklar
    legs(s, a, 16, G, 24, 2, 4, 'bark2', foot='bark2', yo=0)
    s.p(9, G, 'bark2')
    s.p(23, G, 'bark2')
    # gövde
    s.rect(10, 13 + yo, 12, 12, 'bark')
    s.rect(9, 15 + yo, 14, 8, 'bark')
    s.line(13, 15 + yo, 13, 23 + yo, 'bark2')  # kabuk çizgileri
    s.line(18, 16 + yo, 18, 22 + yo, 'bark2')
    s.rect(10, 22 + yo, 12, 2, 'moss')
    # dal kollar
    arm = a.arm
    s.line(9, 16 + yo, 5, 20 + yo + arm, 'bark', 2)
    s.line(5, 20 + yo + arm, 4, 24 + yo + arm, 'bark', 2)
    s.p(3, 25 + yo + arm, 'bark')
    s.line(22, 16 + yo, 26, 20 + yo - arm, 'bark', 2)
    s.line(26, 20 + yo - arm, 27, 24 + yo - arm, 'bark', 2)
    s.p(28, 25 + yo - arm, 'bark')
    # yaprak tacı (salınır)
    sw = a.sw
    s.ell(16 + sw * 0.5, 9 + yo, 10, 6, 'crown')
    s.ell(9 + sw, 7 + yo, 4, 3, 'crown')
    s.ell(23, 6 + yo, 4, 3, 'crown')
    s.ell(16, 3 + yo, 5, 2.5, 'crown')
    s.p(12, 5 + yo, (150, 210, 110))
    s.p(20, 9 + yo, (150, 210, 110))
    # yüz: oyuk gözler, ağız
    s.rect(15, 16 + yo, 2, 2, INK)
    s.rect(19, 16 + yo, 2, 2, INK)
    if not a.blink:
        s.p(16, 16 + yo, (255, 220, 90))
        s.p(20, 16 + yo, (255, 220, 90))
    s.rect(16, 20 + yo, 4, 1, INK)


@char('banshee', 16, 20, 'float', {'robe': ramp('#d0e8ff'), 'hair': ramp('#a8b8d8')})
def _banshee(s, a):
    G = s.h - 2
    hv = a.hv
    b = G - 2 - hv
    # yırtık etek kuyruğu
    s.poly([(4, 8 - hv), (12, 8 - hv), (13 + a.sw, b), (3 + a.sw, b)], 'robe')
    for i, x in enumerate((4, 7, 10)):
        s.p(x + a.sw + (i == 1), b + 1, 'robe')
    # saç (uzun, arkaya savrulur)
    s.poly([(4, 2 - hv), (10, 1 - hv), (8, 11 - hv), (2 - a.sw, 12 - hv)], 'hair')
    s.p(2 - a.sw, 13 - hv, 'hair')
    # yüz
    s.ell(9.5, 4 - hv, 2.5, 3, 'pale')
    s.rect(7, 1 - hv, 5, 1, 'hair')
    s.p(9, 4 - hv, INK)
    s.p(11, 4 - hv, INK)
    s.rect(10, 6 - hv, 1, 2, INK)  # çığlık atan ağız
    # kollar
    s.line(5, 9 - hv, 2, 12 - hv + a.sw, 'robe')
    s.line(12, 9 - hv, 14, 11 - hv - a.sw, 'robe')


@char('scorpion', 16, 16, 'hop', {'shell': ramp('#d0603a'), 'shell2': ramp('#a04a2e')})
def _scorpion(s, a):
    G = s.h - 2
    h = a.hop // 2 + a.yo * 0
    y0 = 10 - h
    # bacaklar
    for i, x in enumerate((4, 6, 8, 10)):
        dx, lift = a.L if i % 2 else a.R
        s.line(x, y0 + 1, x - 1 + (dx > 0), G - lift, 'shell2')
    # gövde
    s.ell(7, y0, 4.5, 2, 'shell')
    s.p(5, y0 - 1, 'shell2')
    s.p(8, y0 - 1, 'shell2')
    # kuyruk: sırttan kıvrılır
    ty = (0, 1, 0, -1)[a.f] if not a.run else 0
    s.line(3, y0 - 1, 2, y0 - 4, 'shell', 2)
    s.line(2, y0 - 5, 5, y0 - 8 + ty, 'shell', 2)
    s.rect(6, y0 - 8 + ty, 2, 2, 'shell2')
    s.p(8, y0 - 7 + ty, (255, 230, 120))  # iğne
    # kıskaçlar
    s.line(11, y0, 13, y0 - 2, 'shell')
    s.rect(13, y0 - 4, 2, 2, 'shell')
    s.p(15, y0 - 4, 'shell2')
    s.p(15, y0 - 2, 'shell2')
    s.p(10, y0 - 1, (20, 10, 10))
    s.p(9, y0 - 1, (255, 220, 120))


@char('sandwraith', 16, 20, 'float', {'sand': ramp('#e0c070'), 'sand2': ramp('#b89850'), 'hood': ramp('#9a7a40')})
def _sandwraith(s, a):
    G = s.h - 2
    hv = a.hv
    sw = a.sw
    # dönen kum kuyruğu
    s.ell(8 + sw, G - 3 - hv // 2, 3, 2, 'sand2')
    s.ell(7 - sw, G - 1 - hv // 2, 2, 1, 'sand2')
    s.p(4 - sw, G - 2, 'sand2')
    s.p(12 + sw, G - 4, 'sand2')
    # cüppe gövde
    s.poly([(5, 6 - hv), (11, 6 - hv), (12, 14 - hv), (4, 14 - hv)], 'sand')
    # kukuleta
    s.ell(8, 4 - hv, 3.5, 3, 'hood')
    s.p(8, 0 - hv + 1, 'hood')
    s.rect(8, 3 - hv, 3, 3, INK)  # karanlık yüz
    s.p(9, 4 - hv, (255, 200, 80))
    s.p(11 - 1, 4 - hv, (255, 200, 80))
    # kollar (rüzgar savurur)
    s.line(4, 8 - hv, 1, 7 - hv - a.arm, 'sand')
    s.line(12, 8 - hv, 15, 9 - hv + a.arm, 'sand')


@char('scarab', 16, 16, 'hop', {'shell': ramp('#3ad0a0'), 'shell2': ramp('#2a9a7a')})
def _scarab(s, a):
    G = s.h - 2
    h = a.hop // 2
    y0 = 9 - h + a.yo
    for i, x in enumerate((4, 7, 10)):
        dx, lift = a.L if i % 2 else a.R
        s.line(x, y0 + 3, x - 1 + dx, G - lift, INK)
        s.line(x + 1, y0 + 3, x + 2 + dx, G - lift, INK)
    s.ell(7.5, y0, 5, 4, 'shell')
    s.line(7, y0 - 4, 7, y0 + 4, 'shell2')
    s.p(5, y0 - 2, (200, 255, 230))
    s.p(10, y0 - 2, (200, 255, 230))
    # baş + boynuz + fitil kıvılcımı
    s.rect(12, y0 - 1, 3, 3, 'black')
    s.p(14, y0, (255, 230, 140))
    s.line(14, y0 - 2, 15, y0 - 4, 'gold')
    s.p(4, y0 - 6 + (a.f % 2), (255, 200, 60))


@char('voidling', 16, 16, 'hop', {'void': ramp('#a06aff'), 'void2': ramp('#6a40b0')})
def _voidling(s, a):
    G = s.h - 2
    h = a.hop
    sq = a.yo
    s.ell(8, G - 4 - h + sq, 5 + sq, 4 - sq, 'void')
    s.rect(4, G - 1 - h, 2, 2, 'void2')
    s.rect(10, G - 1 - h, 2, 2, 'void2')
    # boynuzcuklar
    s.p(5, G - 9 - h + sq, 'void2')
    s.p(11, G - 9 - h + sq, 'void2')
    # tek iri göz
    ey = G - 5 - h + sq
    s.rect(8, ey, 3, 2, (255, 255, 255))
    s.p(10, ey + 1, INK)
    s.rect(6, ey + 3, 4, 1, INK)
    s.p(2, G - 6 - h + (a.f % 2), (210, 170, 255))


@char('riftmage', 16, 24, 'walk', {'robe': ramp('#c06aff'), 'robe2': ramp('#8a48c0'), 'trim': ramp('#e0d0ff')})
def _riftmage(s, a):
    G = s.h - 2
    yo = a.yo
    legs(s, a, 8, G, G - 2, 0, 2, 'black')
    # cüppe
    s.poly([(5, 10 + yo), (11, 10 + yo), (13, G - 1), (3, G - 1)], 'robe')
    s.rect(7, 12 + yo, 2, G - 13 - yo, 'trim')
    # kukuleta (sivri)
    s.ell(8, 7 + yo, 3.5, 3.5, 'robe2')
    s.line(6, 4 + yo, 4 - a.sw, 1 + yo, 'robe2', 2)
    s.rect(8, 6 + yo, 3, 3, INK)
    s.p(9, 7 + yo, (255, 120, 255))
    s.p(10 - 0, 7 + yo, (255, 120, 255))
    # asa + yarık kristali
    sx = 13
    s.line(sx, 8 + yo + a.arm, sx, G, 'wood')
    s.rect(sx - 1, 5 + yo + a.arm, 3, 3, (180, 120, 255))
    s.p(sx, 6 + yo + a.arm, (255, 255, 255))
    s.rect(11, 12 + yo, 2, 2, 'skin')


@char('gazer', 16, 16, 'float', {'flesh': ramp('#ff4f9a'), 'flesh2': ramp('#c03a78')})
def _gazer(s, a):
    hv = a.hv
    cy = 6 - hv // 2
    # dokunaçlar
    for i, x in enumerate((4, 7, 10)):
        wig = ((a.f + i) % 2) * (1 if i != 1 else -1)
        s.line(x + 1, cy + 4, x + wig, cy + 9, 'flesh2')
    s.ell(7.5, cy, 6, 5, 'flesh')
    # göz akı + iris + bebek
    s.ell(8.5, cy, 3, 3, (240, 236, 230))
    s.rect(9, cy - 1, 2, 3, (60, 200, 220))
    s.rect(10, cy, 1, 1, INK)
    s.p(9, cy - 1, (255, 255, 255))
    if a.f == 3 and not a.run:  # göz kırpma
        s.ell(8.5, cy, 3, 3, 'flesh2')
        s.rect(6, cy, 6, 1, INK)
    # sivri tepeler
    s.p(3, cy - 4, 'flesh2')
    s.p(7, cy - 6, 'flesh2')
    s.p(12, cy - 4, 'flesh2')


@char('shade', 16, 24, 'walk', {'cloak': ramp('#4a3a72', 1.0, 1.0), 'cloak2': ramp('#2e2448', 1.0, 1.0)})
def _shade(s, a):
    G = s.h - 2
    yo = a.yo
    legs(s, a, 8, G, G - 3, 0, 2, 'cloak2')
    # yırtık pelerin
    s.poly([(4, 9 + yo), (12, 9 + yo), (13, G - 2), (3 - a.sw, G - 1)], 'cloak')
    s.p(4, G, 'cloak')
    s.p(11, G - 1, 'cloak')
    # kukuleta
    s.ell(8, 6 + yo, 3.5, 3.5, 'cloak2')
    s.p(6, 2 + yo, 'cloak2')
    s.rect(8, 5 + yo, 3, 3, INK)
    s.p(9, 6 + yo, (120, 255, 240))
    s.p(10, 6 + yo, (120, 255, 240))
    # kavisli kılıç
    by = 11 + yo + a.arm
    s.rect(12, by, 2, 2, 'cloak2')
    s.line(13, by, 15, by - 5, 'steel')
    s.p(14, by - 6, 'steel')


@char('shadowclone', 16, 22, 'walk', {'smoke': ramp('#9bb0c8'), 'smoke2': ramp('#6a7c94'), 'mask': ramp('#3a4458')})
def _shadowclone(s, a):
    G = s.h - 2
    yo = a.yo
    # dumanlı alt gövde
    legs(s, a, 8, G, G - 4, 0, 2, 'smoke2')
    s.p(4 + a.sw, G, (200, 210, 225))
    s.p(12 - a.sw, G - 1, (200, 210, 225))
    s.rect(5, 10 + yo, 6, 7, 'smoke')
    s.rect(4, 11 + yo, 8, 4, 'smoke')
    # baş: Kakaşi'ninki gibi sivri gri-mavi başlık, dumanlı yüz
    s.ell(9, 6 + yo, 3, 3, 'skin')
    s.poly([(4, 7 + yo), (12, 4 + yo), (7, 0 + yo), (4, 3 + yo)], 'smoke2')
    s.rect(4, 5 + yo, 2, 4, 'smoke2')
    s.p(9, 6 + yo, INK)
    s.p(11, 6 + yo, INK)
    s.rect(8, 9 + yo, 4, 1, 'mask')
    # kunai
    by = 13 + yo + a.arm
    s.rect(12, by, 2, 2, 'skin')
    s.line(14, by, 15, by - 2, 'steel')


# ------------------------------------------------ insansı yardımcı (32 genişlik boss/mini)
def hum(s, a, o):
    """Katmanlı insansı: pelerin → arka kol → bacaklar → gövde/etek → baş → ön kol.
    o: lh (bacak boyu), th (gövde boyu), tw (gövde eni), hr (baş yarıçapı), leg/foot/torso/arm/hand/head/cape/robe
    malzemeleri, aw (kol eni), al (kol boyu), robe_w (etek alt yarı genişliği), noarms, nolegs.
    Dönüş: çapa noktaları (el, arka el, baş merkezi, gövde üstü)."""
    cx = o.get('cx', 15)
    G = s.h - 2
    yo = a.yo
    lh, th, tw, hr = o['lh'], o['th'], o['tw'], o['hr']
    waist = G - lh + 1
    ttop = waist - th + yo
    tl = cx - tw // 2
    tr = tl + tw - 1
    hx_, hy_ = cx + o.get('hdx', 1), ttop - hr + o.get('neck', 1)
    aw, al = o.get('aw', 2), o.get('al', th - 1)
    arm = a.arm
    R = {'hc': (hx_, hy_), 'ttop': ttop, 'tl': tl, 'tr': tr, 'waist': waist + yo, 'G': G, 'cx': cx}
    if 'cape' in o:
        sw = a.sw
        cb = G - o.get('cape_up', 0)
        s.poly([(tl - 1, ttop + 1), (tr + 2, ttop + 1), (tr + 3 - sw, cb), (tl - 4 - sw, cb)], o['cape'])
    if 'pre' in o:
        o['pre'](s, a, R)
    # arka kol (sol)
    if not o.get('noarms'):
        ax = tl - aw
        s.rect(ax, ttop + 1, aw, al - arm, o.get('arm2', o.get('arm', o['torso'])))
        R['bh'] = (ax + aw // 2, ttop + al - arm)
        s.rect(ax, ttop + al - arm, aw, 2, o.get('hand', 'skin'))
    if not o.get('nolegs'):
        legs(s, a, cx, G, waist, o.get('gap', 1), o.get('lw', 3), o.get('leg', 'cloth'), foot=o.get('foot'), yo=0)
    s.rect(tl, ttop, tw, waist - ttop + (1 if o.get('robe') else 0), o['torso'])
    if o.get('robe'):
        rw = o.get('robe_w', tw // 2 + 2)
        s.poly([(tl, waist + yo - 1), (tr + 1, waist + yo - 1), (cx + rw + 1, G - o.get('robe_up', 0) + 1),
                (cx - rw, G - o.get('robe_up', 0) + 1)], o['robe'])
    if o.get('belt'):
        s.rect(tl, waist + yo - 2, tw, 2, o['belt'])
    if o.get('mid'):
        o['mid'](s, a, R)
    # baş
    if hr:
        s.ell(hx_, hy_, hr, hr, o.get('head', 'skin'))
    if o.get('face', True) and hr:
        eyes(s, hx_ + 1, hy_, o.get('eye', INK), gap=1, blink=a.blink and o.get('can_blink', True), w=1)
    # ön kol (sağ)
    if not o.get('noarms'):
        ax = tr + 1
        s.rect(ax, ttop + 1, aw, al + arm, o.get('arm', o['torso']))
        s.rect(ax, ttop + al + arm, aw, 2, o.get('hand', 'skin'))
        R['h'] = (ax + aw // 2, ttop + al + arm)
    return R


def blade(s, x, y, ln, m='steel', up=True, t=1, dx=1):
    """El konumundan yukarı-sağa uzanan kılıç (kabza dahil)."""
    s.rect(x - 1, y, 3, 1, 'gold')
    s.line(x, y - 1, x + dx * (ln // 3), y - ln, m, t)


# ------------------------------------------------ mini bosslar (32 genişlik)
@char('boneKnight', 32, 34, 'walk', {'main': ramp('#d8d0b8')})
def _boneKnight(s, a):
    R = hum(s, a, dict(lh=7, th=9, tw=9, hr=5, leg='bone', foot='iron', torso='iron', arm='bone', hand='bone',
                       head='bone', eye=(255, 90, 60), belt='leather', face=False))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.rect(R['tl'] + 2, t + 2, 5, 1, INK)  # kaburga ızgarası (göğüs plakası arası)
    s.rect(R['tl'] + 2, t + 4, 5, 1, INK)
    # kask: yarım miğfer + sorguç
    s.rect(hx_ - 5, hy_ - 5, 11, 4, 'steel')
    s.rect(hx_ - 5, hy_ - 1, 2, 4, 'steel')
    s.line(hx_ - 2, hy_ - 6, hx_ - 5, hy_ - 9 + a.sw, 'main', 2)
    s.rect(hx_ + 1, hy_, 4, 1, INK)
    s.p(hx_ + 2, hy_, (255, 90, 60))
    s.p(hx_ + 4, hy_, (255, 90, 60))
    s.rect(hx_ + 1, hy_ + 3, 4, 1, INK)  # dişler
    s.p(hx_ + 2, hy_ + 3, 'bone')
    # yuvarlak kalkan (arka el)
    bx, by = R['bh']
    s.ell(bx - 1, by - 3, 4, 5, 'steel')
    s.ell(bx - 1, by - 3, 1, 1, 'gold')
    hx2, hy2 = R['h']
    blade(s, hx2, hy2, 13)


@char('bombDwarf', 32, 30, 'walk', {'beard': ramp('#ff9a4a'), 'coat': ramp('#7a5238'), 'helm': ramp('#b08a4a')})
def _bombDwarf(s, a):
    R = hum(s, a, dict(lh=4, th=8, tw=12, hr=5, leg='leather', foot='iron', torso='coat', arm='coat',
                       belt='leather', cx=14, neck=2))
    hx_, hy_ = R['hc']
    # sakal (göğse iner)
    s.poly([(hx_ - 3, hy_ + 1), (hx_ + 5, hy_ + 1), (hx_ + 3, hy_ + 9 + a.sw), (hx_ - 1, hy_ + 8)], 'beard')
    s.p(hx_ + 1, hy_ + 9, 'beard')
    s.rect(hx_ + 2, hy_ + 2, 2, 1, (200, 90, 60))  # burun
    # miğfer + gözlük
    s.rect(hx_ - 5, hy_ - 5, 11, 4, 'helm')
    s.rect(hx_ - 6, hy_ - 2, 13, 1, 'helm')
    s.rect(hx_ + 1, hy_ - 1, 4, 2, (90, 200, 230))
    s.p(hx_ + 3, hy_ - 1, INK)
    # tepede taşınan bomba (ön kol yukarı)
    hx2, hy2 = R['h']
    by = R['ttop'] - 4 + a.arm
    s.rect(hx2 - 1, by + 1, 2, hy2 - by - 1, 'coat')
    s.ell(hx2 + 2, by - 3, 4, 4, 'black')
    s.p(hx2 + 1, by - 5, (150, 150, 180))
    s.line(hx2 + 4, by - 7, hx2 + 6, by - 9, 'leather')
    fl = [(255, 230, 120), (255, 150, 60)][a.flick % 2]
    s.p(hx2 + 6 + a.flick % 2, by - 10, fl)
    s.p(hx2 + 7, by - 11 + a.flick % 2, (255, 120, 40))


@char('venomSpider', 32, 26, 'hop', {'main': ramp('#6be04a'), 'dark': ramp('#3a6a30'), 'leg': ramp('#2e4a2a')})
def _venomSpider(s, a):
    G = s.h - 2
    h = a.hop // 2
    yo = a.yo
    cy = 14 - h + yo
    # 8 bacak (her yanda 4, eklemli)
    for i in range(4):
        dx, lift = a.L if i % 2 else a.R
        bx = 9 + i * 4
        s.line(bx, cy, bx - 4 + i, cy - 5, 'leg', 1)
        s.line(bx - 4 + i, cy - 5, bx - 6 + i + dx, G - lift, 'leg', 1)
        s.line(bx + 2, cy + 1, bx + 6 - i, cy - 3, 'leg', 1)
        s.line(bx + 6 - i, cy - 3, bx + 8 - i + dx, G - lift - 1, 'leg', 1)
    # karın (arka) + sırt deseni
    s.ell(10, cy - 1, 8, 6, 'main')
    s.ell(10, cy - 2, 3, 3, 'dark')
    s.p(10, cy - 6, 'dark')
    s.rect(7, cy + 2, 7, 1, 'dark')
    # baş (ön)
    s.ell(21, cy + 1, 5, 4, 'dark')
    for ex, ey in ((21, cy - 1), (23, cy - 1), (24, cy + 1), (22, cy + 1)):
        s.p(ex, ey, (255, 70, 70))
    # zehirli dişler
    s.p(25, cy + 4, 'pale')
    s.p(23, cy + 4, 'pale')
    s.p(25, cy + 5 + a.f % 2, (170, 255, 120))


@char('ghost', 32, 32, 'float', {'main': ramp('#cfd8ff', 0.7, 1.0)})
def _ghost(s, a):
    G = s.h - 2
    hv = a.hv
    top = 4 - hv + 2
    b = G - 2 - hv
    s.ell(15, top + 8, 9, 8, 'main')
    s.rect(6, top + 8, 19, b - top - 8, 'main')
    # dalgalı etek
    for i in range(5):
        x = 6 + i * 4 + a.sw
        s.rect(x, b, 3, 2 - (i + a.f) % 2, 'main')
    # kollar
    s.ell(4, top + 12 - a.arm, 2, 3, 'main')
    s.ell(26, top + 11 + a.arm, 2, 3, 'main')
    # yüz
    s.rect(15, top + 6, 3, 4, INK)
    s.rect(20, top + 6, 3, 4, INK)
    s.p(16, top + 7, (180, 200, 255))
    s.p(21, top + 7, (180, 200, 255))
    s.ell(19, top + 13, 2, 1 + (a.f % 2), INK)


@char('scytheWitch', 32, 36, 'walk', {'main': ramp('#c06090'), 'hat': ramp('#4a3058'), 'hair': ramp('#2a2038')})
def _scytheWitch(s, a):
    # kesik pelerin yerine uzun saç
    R = hum(s, a, dict(lh=5, th=8, tw=8, hr=4, leg='black', foot='black', torso='main', arm='main',
                       robe='main', robe_w=7, eye=(255, 220, 120), head='pale',
                       pre=lambda s, a, R: s.poly([(R['hc'][0] - 4, R['hc'][1] - 2), (R['hc'][0] + 1, R['hc'][1]),
                                                    (R['hc'][0] - 2, R['ttop'] + 10), (R['hc'][0] - 7 - a.sw, R['ttop'] + 11)],
                                                   'hair')))
    hx_, hy_ = R['hc']
    # sivri şapka (geniş kenar, uç geriye kıvrık)
    s.rect(hx_ - 7, hy_ - 3, 15, 2, 'hat')
    s.poly([(hx_ - 4, hy_ - 3), (hx_ + 4, hy_ - 3), (hx_ - 1, hy_ - 10), (hx_ - 3, hy_ - 10)], 'hat')
    s.line(hx_ - 3, hy_ - 10, hx_ - 6 - a.sw, hy_ - 13, 'hat', 2)
    s.rect(hx_ - 4, hy_ - 4, 8, 1, 'main')
    # tırpan
    hx2, hy2 = R['h']
    s.line(hx2, hy2 + 6, hx2 + 2, hy2 - 18, 'wood')
    s.line(hx2 + 1, hy2 - 18, hx2 - 6, hy2 - 17, (220, 226, 240), 2)
    s.line(hx2 - 6, hy2 - 17, hx2 - 9, hy2 - 13, (200, 206, 224), 2)
    s.p(hx2 - 10, hy2 - 12, (200, 206, 224))


@char('windGenie', 32, 34, 'float', {'main': ramp('#bfe8ff', 1.0, 0.95), 'skin': ramp('#7ab8e0'),
                                     'cloud': ramp('#e8f6ff', 0.5, 1.0), 'sash': ramp('#e8b84a')})
def _windGenie(s, a):
    G = s.h - 2
    hv = a.hv
    sw = a.sw
    # girdap kuyruk
    s.ell(15 + sw, G - 3, 3, 2, 'cloud')
    s.ell(14 - sw, G - 7 - hv // 2, 5, 2, 'cloud')
    s.ell(15 + sw, G - 11 - hv, 7, 3, 'cloud')
    s.p(9 - sw, G - 5, 'cloud')
    s.p(21 + sw, G - 9, 'cloud')
    t = 8 - hv
    # kaslı gövde
    s.ell(15, t + 8, 7, 5, 'skin')
    s.rect(9, t + 11, 13, 3, 'sash')
    # kollar kavuşturulmuş
    s.ell(7, t + 7, 2, 3, 'skin')
    s.ell(23, t + 7, 2, 3, 'skin')
    s.rect(9, t + 8, 13, 2, 'skin2' if False else 'main')
    # baş + tepe topuzu
    s.ell(16, t, 5, 5, 'skin')
    s.ell(15, t - 6, 2, 2, 'main')
    s.line(14, t - 7, 10 - sw, t - 9, 'main', 2)
    s.rect(17, t, 1, 2, (255, 255, 255))
    s.rect(20, t, 1, 2, (255, 255, 255))
    s.rect(17, t + 3, 4, 1, 'main')  # sakal çizgisi
    s.rect(12, t + 2, 1, 2, 'gold')  # küpe


# ------------------------------------------------ boss yardımcıları
FIRE = [(255, 240, 160), (255, 170, 60), (230, 80, 40)]


def flame(s, x, y, h, f, cols=FIRE):
    """Titreyen alev dili: tabanı (x, y), yüksekliği h; f karesine göre sallanır."""
    for i in range(h):
        w = 3 if i < h // 2 else (2 if i < h - 1 else 1)
        dx = ((f + i) % 3) - 1 if i > 1 else 0
        c = cols[2] if i < h // 3 else (cols[1] if i < 2 * h // 3 else cols[0])
        s.rect(x - w // 2 + dx, y - i, w, 1, c)


def sparks(s, pts, f, col):
    """Kare kare yanıp sönen kıvılcım pikselleri."""
    for i, (x, y) in enumerate(pts):
        if (i + f) % 2 == 0:
            s.p(x, y, col)


def wings(s, x, y, span, h, f, m, side=1, flap=None):
    """Yarasa/böcek kanadı: kökü (x, y), dışa doğru 'span'; flap ile uç yüksekliği değişir."""
    up = (flap if flap is not None else (0, 1, 2, 1)[f])
    tip = (x + side * span, y - h + up * 2)
    s.poly([(x, y), tip, (x + side * (span - 2), y + 3 - up), (x + side * (span // 2), y + 2), (x, y + 4)], m)


# ------------------------------------------------ bosslar (32 genişlik)
@char('shadowWarden', 32, 38, 'big', {'main': ramp('#8b3fd9'), 'plate': ramp('#3e3858'), 'cape': ramp('#5a2a90')})
def _shadowWarden(s, a):
    # ağır zırhlı bekçi: boynuzlu kapalı miğfer, mor yarık vizör, yırtık pelerin, hilal ağızlı teber
    R = hum(s, a, dict(lh=7, th=11, tw=12, hr=5, leg='plate', foot='plate', torso='plate', arm='plate', aw=3,
                       hand='plate', head='plate', cape='cape', face=False, belt='main'))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.rect(R['tl'] - 1, t, 4, 3, 'plate')  # omuzluklar
    s.rect(R['tr'] - 2, t, 4, 3, 'plate')
    s.rect(R['tl'] + 3, t + 3, 6, 4, 'main')  # göğüs arması (düz)
    s.rect(hx_ - 5, hy_ - 4, 11, 9, 'plate')
    s.rect(hx_ - 1, hy_, 7, 1, (200, 140, 255))  # T vizör
    s.rect(hx_ + 2, hy_, 1, 3, (200, 140, 255))
    s.line(hx_ - 5, hy_ - 4, hx_ - 8, hy_ - 9, 'bone', 2)  # geriye kıvrık boynuzlar
    s.line(hx_ + 4, hy_ - 4, hx_ + 6, hy_ - 9, 'bone', 2)
    hx2, hy2 = R['h']
    s.line(hx2 + 1, hy2 + 6, hx2 + 1, hy2 - 22, 'wood')
    s.poly([(hx2 + 1, hy2 - 22), (hx2 + 6, hy2 - 19), (hx2 + 6, hy2 - 13), (hx2 + 1, hy2 - 15)], 'steel')


@char('bloodPriest', 32, 38, 'walk', {'main': ramp('#ff4f6a'), 'robe': ramp('#8a1a30'), 'robe2': ramp('#b02a44')})
def _bloodPriest(s, a):
    # uzun kırmızı cüppe, sivri başlık, kemik maske yüz, kan küreli asa
    R = hum(s, a, dict(lh=5, th=9, tw=9, hr=4, leg='black', foot='black', torso='robe2', arm='robe2', robe='robe',
                       robe_w=8, head='bone', eye=(255, 60, 80), can_blink=False))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.poly([(hx_ - 5, hy_ + 1), (hx_ + 5, hy_ + 1), (hx_ + 1, hy_ - 13), (hx_ - 1, hy_ - 13)], 'robe')  # sivri başlık
    s.rect(hx_ - 1, hy_ - 2, 6, 5, 'bone')
    s.rect(hx_ + 1, hy_, 1, 1, (255, 60, 80))
    s.rect(hx_ + 3, hy_, 1, 1, (255, 60, 80))
    s.rect(hx_ - 1, hy_ - 9, 2, 3, 'gold')  # başlık nişanı
    s.rect(R['cx'] - 1, t + 1, 2, s.h - t - 4, 'gold')  # ön şerit
    hx2, hy2 = R['h']
    s.line(hx2, hy2 + 8, hx2, hy2 - 14, 'bone')
    s.ell(hx2, hy2 - 17, 2.5, 2.5, 'main')
    s.p(hx2 - 1, hy2 - 18, (255, 220, 230))
    s.p(hx2 + 3, hy2 - 13 + a.f % 2, 'main')  # damlayan kan


@char('nel', 32, 32, 'walk', {'main': ramp('#ff9ad5'), 'cloak': ramp('#e07ab8'), 'hair': ramp('#7ad0a0')})
def _nel(s, a):
    # küçük pembe kukuletalı mızrakçı: kısa boy, kocaman çift uçlu mızrak
    R = hum(s, a, dict(lh=4, th=7, tw=8, hr=5, leg='cloak', foot='leather', torso='main', arm='main', head='skin',
                       cape='cloak', cape_up=2, eye=(90, 60, 120)))
    hx_, hy_ = R['hc']
    s.ell(hx_, hy_ - 2, 6, 4, 'cloak')  # kukuleta
    s.rect(hx_ - 6, hy_ - 2, 3, 6, 'cloak')
    s.p(hx_ - 3, hy_ - 7, 'cloak')
    s.p(hx_ + 3, hy_ - 7, 'cloak')  # kulak gibi uçlar
    s.ell(hx_ + 1, hy_ + 1, 3, 2.5, 'skin')  # kukuleta içindeki yüz
    s.rect(hx_ + 1, hy_ + 1, 1, 2, (90, 60, 120))
    s.rect(hx_ + 3, hy_ + 1, 1, 2, (90, 60, 120))
    s.p(hx_ + 4, hy_ + 3, (255, 140, 160))  # yanak
    hx2, hy2 = R['h']
    s.line(hx2 - 9, hy2 + 4, hx2 + 6, hy2 - 13, 'gold')
    s.poly([(hx2 + 6, hy2 - 13), (hx2 + 9, hy2 - 17), (hx2 + 7, hy2 - 11)], 'steel')
    s.poly([(hx2 + 4, hy2 - 14), (hx2 + 10, hy2 - 19), (hx2 + 8, hy2 - 13)], 'steel')
    s.rect(hx2 - 10, hy2 + 4, 2, 2, 'steel')


@char('don', 32, 34, 'big', {'main': ramp('#6aa0ff'), 'belly': ramp('#b8d0ff', 0.6, 1.0), 'skin': ramp('#5a88d8'), 'pants': ramp('#3a4a7a')})
def _don(s, a):
    # mavi göbekli dev: kova miğfer, kocaman yumruklar
    R = hum(s, a, dict(lh=6, th=11, tw=14, hr=5, leg='pants', foot='iron', torso='skin', arm='skin', aw=3, al=9,
                       hand='skin', head='skin', belt='leather', face=False, neck=3))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.ell(R['cx'] + 1, t + 7, 5, 4, 'belly')  # göbek
    s.rect(hx_ - 5, hy_ - 5, 11, 7, 'iron')  # kova miğfer
    s.rect(hx_ - 6, hy_ + 1, 13, 1, 'iron')
    s.rect(hx_ + 1, hy_ - 2, 4, 1, INK)
    s.p(hx_ + 2, hy_ - 2, (255, 230, 120))
    s.p(hx_ + 4, hy_ - 2, (255, 230, 120))
    s.p(hx_ - 4, hy_ - 4, 'steel')
    for k in ('h', 'bh'):
        x, y = R[k]
        s.ell(x, y + 1, 3, 3, 'main')


@char('peshce', 32, 32, 'walk', {'main': ramp('#6affc0'), 'body': ramp('#3ab88a'), 'leg': ramp('#2a7a60')})
def _peshce(s, a):
    # sıska yeşil böcek-adam: uzun antenler, ince uzun kol/bacak, kambur
    G = s.h - 2
    yo = a.yo
    legs(s, a, 15, G, 20, 2, 1, 'leg', foot='leg')
    s.ell(14, 17 + yo, 5, 4, 'body')  # kambur gövde
    s.ell(12, 14 + yo, 4, 3, 'main')
    s.rect(11, 18 + yo, 7, 1, 'leg')
    s.ell(20, 12 + yo, 3.5, 3, 'main')  # öne uzanan baş
    s.p(22, 11 + yo, INK)
    s.p(22, 12 + yo, (255, 255, 200))
    s.line(19, 9 + yo, 15, 3 + yo + a.sw, 'leg')  # antenler
    s.line(21, 9 + yo, 24, 3 + yo - a.sw, 'leg')
    s.rect(23, 14 + yo, 2, 1, 'leg')  # çene
    s.line(17, 18 + yo, 23, 22 + yo + a.arm, 'leg')  # uzun kollar
    s.line(23, 22 + yo + a.arm, 26, 19 + yo + a.arm, 'main')
    s.line(10, 18 + yo, 7, 23 + yo - a.arm, 'leg')


@char('kaboom', 32, 34, 'big', {'main': ramp('#ff7a2a'), 'body': ramp('#3a3650', 1.0, 1.0)})
def _kaboom(s, a):
    # yürüyen bomba: demir küre gövde, turuncu çatlaklar, yanan fitil, öfkeli gözler
    G = s.h - 2
    yo = a.yo
    legs(s, a, 15, G, G - 5, 3, 3, 'iron', foot='iron')
    s.ell(15, 18 + yo, 11, 10, 'body')
    s.p(9, 12 + yo, (150, 150, 180))
    s.rect(8, 11 + yo, 2, 1, (150, 150, 180))
    s.rect(12, 7 + yo, 7, 3, 'iron')  # fitil ağzı
    s.line(15, 6 + yo, 17, 2 + yo, 'leather')
    flame(s, 18, 3 + yo, 4, a.flick)
    s.line(6, 20 + yo, 11, 23 + yo, 'main')  # çatlaklar
    s.line(22, 23 + yo, 25, 19 + yo, 'main')
    s.rect(16, 15 + yo, 3, 2, (255, 230, 120))  # öfkeli gözler
    s.rect(21, 15 + yo, 3, 2, (255, 230, 120))
    s.line(15, 13 + yo, 18, 14 + yo, INK)
    s.line(24, 13 + yo, 21, 14 + yo, INK)
    s.rect(17, 20 + yo, 6, 2, INK)
    s.rect(18, 20 + yo, 1, 1, 'main')
    s.rect(21, 20 + yo, 1, 1, 'main')
    s.ell(27, 22 + yo - a.arm, 2, 2, 'black')  # elde küçük bomba
    s.p(28, 19 + yo - a.arm, 'main')


@char('itsugo', 32, 36, 'walk', {'main': ramp('#e0e0f0', 0.8, 1.0), 'coat': ramp('#d8d8e8', 0.6, 1.0),
                                  'hair': ramp('#2a2434'), 'sash': ramp('#c03040')})
def _itsugo(s, a):
    # beyaz uzun paltolu kılıççı, siyah at kuyruğu, kırmızı kuşak, kınında katana (iaido duruşu)
    R = hum(s, a, dict(lh=6, th=10, tw=8, hr=5, leg='black', foot='black', torso='coat', arm='coat',
                       robe='coat', robe_w=6, robe_up=2, belt='sash',
                       pre=lambda s, a, R: s.line(R['hc'][0] - 4, R['hc'][1] - 1, R['hc'][0] - 9 - a.sw,
                                                 R['hc'][1] + 7, 'hair', 2)))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 5, hy_ - 5, 10, 3, 'hair')
    s.rect(hx_ - 5, hy_ - 3, 3, 4, 'hair')
    s.p(hx_ + 4, hy_ - 3, 'hair')
    s.p(hx_ - 6, hy_ - 1, 'sash')
    w = R['waist']
    s.line(R['cx'] - 8, w + 1, R['cx'] + 8, w - 4, 'black', 2)  # kın
    s.rect(R['cx'] + 8, w - 6, 2, 2, 'gold')
    s.line(R['cx'] + 9, w - 6, R['cx'] + 12, w - 8, 'leather')  # kabza (el üstünde)
    s.rect(R['cx'] - 4, R['ttop'] + 1, 1, w - R['ttop'] - 2, 'black')  # yaka çizgisi


@char('windLord', 32, 38, 'float', {'main': ramp('#bfe8ff'), 'robe': ramp('#8ab8d8'), 'cloud': ramp('#f0faff', 0.4, 1.0),
                                    'beard': ramp('#f4f4ff', 0.3, 1.0)})
def _windLord(s, a):
    # bağdaş kurmuş hava keşişi: bulut üstünde, uzun beyaz sakal, arkaya savrulan atkı
    G = s.h - 2
    hv = a.hv
    sw = a.sw
    b = G - 4 - hv
    for i, (x, r) in enumerate(((9, 4), (15, 5), (22, 4))):
        s.ell(x + (sw if i % 2 else -sw), b + 1, r, 2.5, 'cloud')
    s.ell(15, b - 3, 9, 3, 'robe')  # bağdaş
    s.rect(10, b - 14, 11, 11, 'robe')
    s.line(10, b - 13, 2 - sw, b - 17, 'main', 2)  # atkı
    s.line(2 - sw, b - 17, 0, b - 14 - sw, 'main', 2)
    s.ell(16, b - 18, 4.5, 4.5, 'skin')
    s.poly([(13, b - 16), (21, b - 16), (18, b - 6 + (a.f % 2)), (16, b - 7)], 'beard')
    s.rect(14, b - 23, 6, 2, 'beard')
    s.rect(17, b - 19, 1, 1, INK)
    s.rect(19, b - 19, 1, 1, INK)
    s.rect(17, b - 20, 3, 1, 'beard')  # kalın kaşlar
    for side, x in ((-1, 8), (1, 22)):  # açık kollar + rüzgar girdapları
        y = b - 12 + (a.arm if side > 0 else -a.arm)
        s.line(x, b - 13, x + side * 4, y, 'robe', 2)
        s.p(x + side * 6, y - 1, 'main')
        s.p(x + side * 7, y - 2 + a.f % 2, 'cloud')


@char('vesper', 32, 38, 'float', {'main': ramp('#cfd8ff', 0.8, 1.0), 'gown': ramp('#9aa4d8'), 'veil': ramp('#e8ecff', 0.5, 1.0)})
def _vesper(s, a):
    # peçeli ay hayaleti: hilal taç, incelen uzun etek, elde fener
    G = s.h - 2
    hv = a.hv
    sw = a.sw
    t = 8 - hv
    s.poly([(11, t + 8), (20, t + 8), (22 + sw, G - 4 - hv), (17 + sw, G - 1 - hv), (13, G - 6 - hv), (8 + sw, G - 4 - hv)], 'gown')
    s.poly([(10, t + 2), (21, t + 2), (22, t + 14), (9 - sw, t + 15)], 'veil')  # peçe
    s.ell(17, t + 4, 3.5, 4, (52, 44, 84))  # peçe altında karanlık yüz
    s.rect(16, t + 3, 5, 1, (52, 44, 84))
    s.p(17, t + 3, (160, 200, 255))
    s.p(19, t + 3, (160, 200, 255))
    s.rect(11, t - 1, 10, 2, 'veil')
    s.line(12, t - 2, 10, t - 6, 'gold')  # hilal taç
    s.line(20, t - 2, 22, t - 6, 'gold')
    s.rect(14, t - 3, 4, 1, 'gold')
    s.p(16, t - 4, (255, 255, 210))
    lx, ly = 24, t + 12 + a.arm
    s.line(21, t + 9, lx, ly - 2, 'veil')  # fener
    s.rect(lx - 1, ly, 3, 4, 'gold')
    s.p(lx, ly + 1 + a.f % 2, (200, 230, 255))


@char('venomQueen', 32, 36, 'float', {'main': ramp('#7bd94a'), 'chit': ramp('#2e4a2a'),
                                      'wing': ((230, 255, 230), (190, 230, 200), (140, 180, 160))})
def _venomQueen(s, a):
    # eşek arısı kraliçesi: çizgili karın + iğne, çırpan saydamımsı kanatlar, sivri taç
    G = s.h - 2
    hv = a.hv
    fl = (0, 2, 1, 2)[a.f] if a.run else (0, 1, 2, 1)[a.f]
    wings(s, 12, 14 - hv, 11, 9, a.f, 'wing', side=-1, flap=fl)
    wings(s, 19, 13 - hv, 11, 9, a.f, 'wing', side=1, flap=2 - fl)
    cy = 22 - hv
    s.ell(12, cy + 2, 5, 6, 'main')  # karın
    for k in (0, 3, 6):
        s.rect(8, cy - 1 + k, 9, 1, 'chit')
    s.line(10, cy + 8, 8, cy + 11, 'chit')
    s.p(8, cy + 12, (220, 255, 150))
    s.ell(18, cy - 5, 4, 3.5, 'main')  # göğüs
    s.ell(21, cy - 10, 3.5, 3.5, 'main')  # baş
    s.rect(21, cy - 11, 3, 2, INK)
    s.p(22, cy - 11, (255, 80, 80))
    s.p(24, cy - 11, (255, 80, 80))
    for x in (18, 20, 22):
        s.p(x, cy - 15, 'gold')
    s.rect(18, cy - 14, 5, 1, 'gold')
    for i in range(3):  # ince bacaklar
        s.line(17 + i * 2, cy - 2, 16 + i * 3, cy + 4 + (a.f + i) % 2, 'chit')


@char('kronos', 32, 38, 'walk', {'main': ramp('#6f7bff'), 'robe': ramp('#3a42a0'), 'beard': ramp('#e8e8f4', 0.3, 1.0)})
def _kronos(s, a):
    # zaman bekçisi: arkada dönen saat halkası, uzun sakal, kum saatli asa
    def halo(s, a, R):
        cx, cy = R['hc'][0] - 1, R['hc'][1] - 1
        s.ell(cx, cy, 9, 9, 'gold')
        s.ell(cx, cy, 7, 7, None)
        for i in range(8):  # kadranda dönen tik
            import math
            ang = (i / 8 + a.f / 32) * 2 * math.pi
            s.p(cx + round(math.cos(ang) * 8), cy + round(math.sin(ang) * 8), (255, 250, 200) if i == 0 else 'gold')
    R = hum(s, a, dict(lh=5, th=10, tw=10, hr=5, leg='black', foot='black', torso='main', arm='robe', robe='robe',
                       robe_w=8, head='skin', pre=halo))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 5, hy_ - 5, 10, 3, 'robe')  # başlık
    s.rect(hx_ - 5, hy_ - 2, 2, 4, 'robe')
    s.poly([(hx_ - 2, hy_ + 2), (hx_ + 6, hy_ + 2), (hx_ + 3, hy_ + 12 + a.sw), (hx_ + 1, hy_ + 11)], 'beard')
    s.rect(hx_ + 1, hy_ - 1, 4, 1, 'beard')
    for k in range(3):  # yıldız süsler
        s.p(R['cx'] - 4 + k * 4, s.h - 6 - k * 2, 'gold')
    hx2, hy2 = R['h']
    s.line(hx2 + 1, hy2 + 8, hx2 + 1, hy2 - 10, 'wood')
    s.rect(hx2 - 1, hy2 - 16, 5, 1, 'gold')
    s.rect(hx2 - 1, hy2 - 10, 5, 1, 'gold')
    s.poly([(hx2, hy2 - 15), (hx2 + 3, hy2 - 15), (hx2 + 2, hy2 - 13), (hx2 + 3, hy2 - 11), (hx2, hy2 - 11),
            (hx2 + 1, hy2 - 13)], (190, 220, 255))
    s.p(hx2 + 1, hy2 - 12 - (a.f // 2), (240, 210, 120))  # akan kum


@char('iceDragon', 32, 34, 'quad', {'main': ramp('#6fd3ff'), 'scale': ramp('#3a8ac0'), 'belly': ramp('#d8f4ff', 0.5, 1.0),
                                    'wing': ramp('#a8e4ff', 0.7, 1.0)})
def _iceDragon(s, a):
    # küçük buz wyverni: kalkık kanatlar, sırtta buz dikenleri, sağa uzanan boyun
    G = s.h - 2
    yo = a.yo
    fl = (0, 1, 2, 1)[a.f] if not a.run else (0, 2, 0, 2)[a.f]
    wings(s, 12, 16 + yo, 11, 12, a.f, 'scale', side=-1, flap=fl)
    s.line(10, 22 + yo, 2, 24 + yo + a.sw, 'main', 2)  # kuyruk
    s.p(1, 22 + yo + a.sw, 'belly')
    for (dx, lift), x, m in ((a.R, 9, 'scale'), (a.L, 18, 'scale'), (a.L, 11, 'main'), (a.R, 20, 'main')):
        s.rect(x + dx // 2, 24 + yo, 3, G - lift - 24 - yo + 1, m)
        s.rect(x + dx // 2 + 1, G - lift, 3, 1, 'belly')
    s.ell(15, 21 + yo, 8, 5, 'main')
    s.rect(11, 24 + yo, 9, 2, 'belly')
    s.line(20, 18 + yo, 24, 11 + yo, 'main', 3)  # boyun
    s.ell(25, 9 + yo, 4, 3, 'main')  # baş
    s.rect(27, 10 + yo, 4, 2, 'main')
    s.p(30, 10 + yo, INK)
    s.p(26, 8 + yo, (255, 255, 255))
    s.line(23, 6 + yo, 21, 2 + yo, 'belly')  # boynuzlar
    s.line(25, 6 + yo, 25, 2 + yo, 'belly')
    for x in (10, 13, 16, 19):  # sırt buz dikenleri
        s.p(x, 15 + yo, (230, 250, 255))
    wings(s, 18, 15 + yo, 12, 13, a.f, 'wing', side=1, flap=fl)


@char('fireLord', 32, 38, 'walk', {'main': ramp('#ff8a3d'), 'plate': ramp('#3a2e34'), 'ember': ramp('#c04a2a')})
def _fireLord(s, a):
    # alev taçlı kömür zırhlı lord: yanan pelerin, akkor gözler, alevli kılıç
    def firecape(s, a, R):
        for i, x in enumerate(range(R['tl'] - 3, R['tr'] + 2, 3)):
            flame(s, x - a.sw, s.h - 3 - (i % 2), 6 + (i + a.f) % 3, a.f + i)
        s.poly([(R['tl'] - 1, R['ttop'] + 1), (R['tr'] + 1, R['ttop'] + 1), (R['tr'] + 2, s.h - 7), (R['tl'] - 4, s.h - 7)], 'ember')
    R = hum(s, a, dict(lh=6, th=10, tw=10, hr=5, leg='plate', foot='plate', torso='plate', arm='plate', aw=3,
                       hand='plate', head='plate', face=False, belt='main', pre=firecape))
    hx_, hy_ = R['hc']
    s.rect(R['tl'] + 2, R['ttop'] + 2, 6, 1, 'main')
    s.rect(R['tl'] + 4, R['ttop'] + 2, 2, 5, 'main')
    s.rect(hx_ + 1, hy_, 4, 1, (255, 240, 160))
    s.p(hx_ + 1, hy_, (255, 170, 60))
    for i, x in enumerate(range(hx_ - 4, hx_ + 5, 2)):  # alev taç
        flame(s, x, hy_ - 4, 3 + (i % 2) * 2, a.f + i)
    hx2, hy2 = R['h']
    s.rect(hx2 - 1, hy2, 3, 1, 'gold')
    for i in range(12):
        c = FIRE[0] if i % 3 == (a.f % 3) else FIRE[1]
        s.p(hx2 + i // 3, hy2 - 1 - i, c)
        s.p(hx2 + 1 + i // 3, hy2 - 1 - i, FIRE[2] if i > 2 else c)


@char('raiden', 32, 38, 'walk', {'main': ramp('#ffe066'), 'plate': ramp('#c8a030'), 'cloth': ramp('#3a3a6a')})
def _raiden(s, a):
    # şimşek şövalyesi: altın zırh, zikzak sorguçlu miğfer, uçları çatırdayan mızrak
    R = hum(s, a, dict(lh=7, th=10, tw=10, hr=5, leg='cloth', foot='plate', torso='plate', arm='cloth', aw=2,
                       hand='plate', head='skin', belt='cloth', cape='cloth', face=False))
    hx_, hy_ = R['hc']
    s.rect(R['tl'] - 1, R['ttop'], 4, 3, 'main')
    s.rect(R['tr'] - 2, R['ttop'], 4, 3, 'main')
    s.rect(hx_ - 5, hy_ - 5, 11, 6, 'plate')  # miğfer
    s.rect(hx_ - 5, hy_ + 1, 2, 3, 'plate')
    s.rect(hx_ + 1, hy_ + 1, 5, 1, INK)
    s.p(hx_ + 2, hy_ + 1, (180, 240, 255))
    s.p(hx_ + 4, hy_ + 1, (180, 240, 255))
    for i, (x, y) in enumerate(((0, -6), (-2, -8), (0, -10), (-2, -12))):  # zikzak sorguç
        s.rect(hx_ - 2 + x - a.sw, hy_ + y, 3, 2, 'main')
    hx2, hy2 = R['h']
    s.line(hx2, hy2 + 7, hx2 + 2, hy2 - 20, 'iron')
    s.poly([(hx2 + 1, hy2 - 20), (hx2 + 3, hy2 - 25), (hx2 + 4, hy2 - 20)], 'main')
    sparks(s, [(hx2 + 5, hy2 - 24), (hx2, hy2 - 24), (hx2 + 4, hy2 - 27), (hx2 + 6, hy2 - 21), (hx2 - 1, hy2 - 21)],
           a.f, (220, 250, 255))


@char('crimsonGolem', 32, 36, 'big', {'main': ramp('#d94a3f'), 'rock': ramp('#8a3a34'), 'rock2': ramp('#a8443a')})
def _crimsonGolem(s, a):
    # kızıl kaya golemi: kocaman yumruklar yere yakın, gömük küçük baş, akkor çatlaklar
    G = s.h - 2
    yo = a.yo
    legs(s, a, 15, G, 26, 2, 4, 'rock', foot='rock')
    s.ell(15, 18 + yo, 10, 8, 'rock2')
    s.ell(15, 21 + yo, 7, 4, 'main')
    s.ell(17, 9 + yo, 4, 3.5, 'rock')  # gömük baş
    s.rect(17, 9 + yo, 4, 1, (255, 220, 90))
    s.line(10, 15 + yo, 13, 20 + yo, (255, 200, 80))  # akkor çatlaklar
    s.line(19, 22 + yo, 22, 18 + yo, (255, 200, 80))
    for side, x in ((-1, 3), (1, 27)):
        arm = a.arm * side
        s.rect(x - 2 if side < 0 else x - 1, 13 + yo, 4, 10 + arm, 'rock')
        s.ell(x, 25 + yo + arm, 4, 3.5, 'rock2')
        s.p(x - side, 25 + yo + arm, (255, 200, 80))
    s.rect(9, 11 + yo, 3, 2, 'rock')  # omuz taşları
    s.rect(20, 11 + yo, 3, 2, 'rock')

@char('ironTitan', 32, 40, 'big', {'main': ramp('#c0c8d8', 0.9, 1.0), 'hull': ramp('#7a8494'), 'joint': ramp('#4a5262')})
def _ironTitan(s, a):
    # kutu gövdeli demir otomat: tek mavi göz, omuz bacaları, pistonlu bacaklar, perçinler
    G = s.h - 2
    yo = a.yo
    legs(s, a, 15, G, 28, 3, 4, 'joint', foot='hull')
    for x in (11, 19):  # piston çizgisi
        s.rect(x, 30, 1, 4, 'main')
    s.rect(6, 12 + yo, 20, 16, 'main')
    s.rect(8, 14 + yo, 16, 4, 'hull')
    s.rect(9, 21 + yo, 14, 5, 'hull')
    for x, y in ((7, 13), (24, 13), (7, 26), (24, 26), (15, 23)):
        s.p(x, y + yo, 'joint')
    s.rect(11, 5 + yo, 11, 8, 'hull')  # kafa
    s.rect(13, 7 + yo, 8, 3, INK)
    s.rect(17 + (a.f % 2), 8 + yo, 2, 1, (120, 220, 255))
    s.rect(5, 6 + yo, 3, 6, 'joint')  # bacalar
    s.rect(24, 6 + yo, 3, 6, 'joint')
    if a.f % 2 == 0:
        s.p(6, 4 + yo, (150, 150, 170))
        s.p(25, 3 + yo, (150, 150, 170))
    for side, x in ((-1, 3), (1, 28)):  # kollar
        arm = a.arm * side
        s.rect(x - 1, 13 + yo, 3, 12 + arm, 'hull')
        s.rect(x - 2, 25 + yo + arm, 5, 4, 'joint')


@char('nefer', 32, 38, 'walk', {'main': ramp('#e0c070'), 'stripe': ramp('#3a5aa0'), 'dress': ramp('#f0ead8', 0.6, 1.0)})
def _nefer(s, a):
    # çöl kraliçesi büyücü: çizgili başlık, altın yaka, güneş diskli asa, beyaz elbise
    def headdress(s, a, R):
        hx_, hy_ = R['hc']
        s.poly([(hx_ - 5, hy_ - 5), (hx_ + 5, hy_ - 5), (hx_ + 3, hy_ + 7), (hx_ - 8, hy_ + 8)], 'main')
        for k in range(0, 12, 3):
            s.rect(hx_ - 7 + k // 4, hy_ - 3 + k, 6, 1, 'stripe')
    R = hum(s, a, dict(lh=5, th=10, tw=8, hr=5, leg='tan', foot='gold', torso='dress', arm='tan', hand='tan',
                       head='tan', robe='dress', robe_w=7, pre=headdress, eye=INK))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 5, hy_ - 5, 10, 2, 'main')
    s.rect(hx_ - 5, hy_ - 4, 10, 1, 'stripe')
    s.p(hx_ + 1, hy_ - 6, 'gold')  # alın süsü
    s.rect(hx_ + 1, hy_ - 1, 3, 1, 'stripe')  # sürmeli göz çizgisi
    t = R['ttop']
    s.rect(R['tl'], t, R['tr'] - R['tl'] + 1, 2, 'gold')  # yaka
    s.rect(R['tl'] + 1, t + 2, R['tr'] - R['tl'] - 1, 1, 'stripe')
    s.rect(R['cx'] - 1, R['waist'] - 1, 3, 8, 'stripe')
    hx2, hy2 = R['h']
    s.line(hx2 + 1, hy2 + 8, hx2 + 1, hy2 - 12, 'gold')
    s.ell(hx2 + 1, hy2 - 15, 2.5, 2.5, (255, 200, 80))
    s.line(hx2 - 2, hy2 - 13, hx2 - 2, hy2 - 17, 'gold')
    s.line(hx2 + 4, hy2 - 13, hx2 + 4, hy2 - 17, 'gold')
    sparks(s, [(hx2 + 1, hy2 - 19), (hx2 + 5, hy2 - 15), (hx2 - 3, hy2 - 15)], a.f, (255, 240, 180))


@char('magmor', 32, 32, 'big', {'main': ramp('#ff5a1a'), 'rock': ramp('#3a2a30'), 'rock2': ramp('#55383a')})
def _magmor(s, a):
    # kambur magma behemotu: alçak geniş gövde, sırtta obsidyen plakalar, iri ön kollar, lav damlası
    G = s.h - 2
    yo = a.yo
    for (dx, lift), x in ((a.R, 6), (a.L, 12)):
        s.rect(x + dx // 2, 24, 4, G - lift - 23, 'rock')
    s.ell(14, 18 + yo, 12, 7, 'rock2')
    for i, x in enumerate((6, 11, 16, 21)):  # sırt plakaları + lav çatlakları
        s.poly([(x - 3, 13 + yo), (x + 3, 13 + yo), (x, 6 + yo + (i % 2))], 'rock')
        s.p(x, 12 + yo, 'main')
    s.line(6, 19 + yo, 20, 21 + yo, 'main')
    s.line(10, 16 + yo, 13, 19 + yo, (255, 210, 90))
    s.ell(25, 18 + yo, 5, 4, 'rock2')  # baş
    s.line(25, 14 + yo, 28, 10 + yo, 'bone')
    s.p(29, 10 + yo, 'bone')
    s.rect(26, 17 + yo, 3, 1, (255, 220, 90))
    s.rect(25, 20 + yo, 5, 1, 'main')  # kor ağız
    for (dx, lift), x in ((a.L, 18), (a.R, 23)):  # iri ön kollar
        s.rect(x + dx // 2, 21 + yo, 4, G - lift - 21 - yo, 'rock')
        s.rect(x + dx // 2 - 1, G - lift, 6, 1, 'rock')
    s.p(9 + a.f, G - 1 - (a.f % 2), 'main')  # damlayan lav


@char('ancientSpirit', 32, 38, 'float', {'main': ramp('#ffd84f'), 'mask': ramp('#b8a070'), 'rib': ramp('#8a5ad0')})
def _ancientSpirit(s, a):
    # kadim totem ruhu: güneş ışınlı taç, iri taş maske, gövdesiz, yüzen eller ve kurdeleler
    import math
    hv = a.hv
    cx, cy = 15, 15 - hv
    for i in range(12):  # dönen ışın tacı
        ang = (i / 12 + a.f / 48) * 2 * math.pi
        r0, r1 = 10, 13 if i % 2 else 12
        s.line(cx + math.cos(ang) * r0, cy + math.sin(ang) * r0, cx + math.cos(ang) * r1, cy + math.sin(ang) * r1, 'main')
    s.ell(cx, cy, 9, 9, 'main')
    s.ell(cx + 1, cy + 1, 7, 8, 'mask')
    s.rect(cx - 3, cy - 1, 4, 3, INK)  # oyuk gözler
    s.rect(cx + 3, cy - 1, 4, 3, INK)
    s.rect(cx - 2, cy, 2, 1, (255, 250, 200))
    s.rect(cx + 4, cy, 2, 1, (255, 250, 200))
    s.rect(cx - 1, cy + 4, 6, 2, INK)
    s.rect(cx, cy + 4, 1, 1, 'main')
    s.rect(cx + 3, cy + 4, 1, 1, 'main')
    s.rect(cx - 1, cy - 6, 6, 2, 'rib')  # alın taşı
    for side in (-1, 1):  # kurdeleler
        x0 = cx + side * 4
        for k in range(3):
            s.p(x0 + side * (k // 2) + (a.sw if k == 2 else 0), cy + 10 + k * 3, 'rib')
            s.p(x0 + side * (k // 2), cy + 11 + k * 3, 'rib')
    for side, x in ((-1, 2), (1, 28)):  # yüzen eller
        y = cy + 9 + (a.arm * side) - (a.f % 2)
        s.ell(x, y, 2, 2, 'main')
        s.p(x, y - 3, (255, 250, 200))


@char('garu', 32, 34, 'walk', {'main': ramp('#d9a35a'), 'gi': ramp('#d9a35a', 0.8, 0.8), 'pants': ramp('#3a3448'),
                               'wrap': ramp('#e8e0cc', 0.5, 1.0)})
def _garu(s, a):
    # dövüşçü keşiş (tek özellik: sargılı yumruklar + darbe kıvılcımı): tıraşlı baş, renkli kolsuz üst, kalkık yumruk
    R = hum(s, a, dict(lh=7, th=9, tw=9, hr=5, leg='pants', foot='leather', torso='gi', arm='tan', aw=3, hand='wrap',
                       head='tan', belt='pants', al=7))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 3, hy_ - 5, 6, 1, (226, 170, 120))  # tıraşlı başta parlama
    s.rect(hx_ + 1, hy_ - 1, 3, 1, INK)  # çatık kaş
    s.p(hx_ - 4, hy_ + 1, 'gold')  # küpe
    hx2, hy2 = R['h']
    s.ell(hx2 + 2, hy2 - 7, 2.5, 2.5, 'wrap')  # kalkık yumruk
    s.rect(hx2, hy2 - 6, 2, 5, 'tan')
    s.rect(hx2, hy2 - 1, 3, 3, None)
    sparks(s, [(hx2 + 5, hy2 - 10), (hx2 + 6, hy2 - 6), (hx2 + 4, hy2 - 12)], a.f, (255, 240, 200))


@char('itachi', 32, 38, 'walk', {'main': ramp('#c01030'), 'cloak': ramp('#24202e', 1.0, 1.0), 'crow': ramp('#1e1a28')})
def _itachi(s, a):
    # karga çağıran gölge kılıççı (tek özellik: omzundaki karga): kukuletalı koyu pelerin, kızıl gözler
    R = hum(s, a, dict(lh=5, th=11, tw=10, hr=5, leg='black', foot='black', torso='cloak', arm='cloak', aw=3,
                       robe='cloak', robe_w=8, head='pale', eye=(255, 40, 60), can_blink=False, hand='pale', face=False))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.ell(hx_ - 1, hy_ - 1, 6, 5.5, 'cloak')  # kukuleta
    s.ell(hx_ + 2, hy_ + 1, 3, 3, (40, 34, 50))  # gölgeli yüz
    s.p(hx_ + 2, hy_ + 1, (255, 40, 60))
    s.p(hx_ + 4, hy_ + 1, (255, 40, 60))
    s.rect(R['cx'] - 5, s.h - 3, 11, 1, 'main')  # etek kenarı
    s.rect(R['tl'], t + 4, R['tr'] - R['tl'] + 1, 1, 'main')
    # omuzda karga
    cx, cy = R['tl'] - 1, t - 1 - (a.f % 2 if not a.run else 0)
    s.ell(cx, cy, 2, 1.5, 'crow')
    s.rect(cx + 1, cy - 2, 2, 1, 'crow')
    s.p(cx + 2, cy - 3, 'crow')
    s.p(cx + 3, cy - 2, 'gold')
    s.p(cx + 2, cy - 2, (255, 40, 60))
    s.line(cx - 2, cy, cx - 4, cy + 2, 'crow')
    hx2, hy2 = R['h']
    s.line(hx2 + 1, hy2 + 1, hx2 + 5, hy2 + 7, 'steel')  # aşağı tutulan kısa kılıç


@char('kakashi', 32, 36, 'walk', {'main': ramp('#9bb0c8'), 'cloth': ramp('#4a5a70'), 'dark': ramp('#2e3648'),
                                  'vest': ramp('#6a7a8a')})
def _kakashi(s, a):
    # fırtına avcısı (tek özellik: elde çatırdayan mavi şimşek): gri-mavi sivri başlık, açık yüz, kısa pelerin
    R = hum(s, a, dict(lh=7, th=9, tw=8, hr=5, leg='cloth', foot='dark', torso='vest', arm='cloth', hand='skin',
                       head='skin', belt='dark', eye=INK, cape='main', cape_up=8))
    hx_, hy_ = R['hc']
    s.poly([(hx_ - 6, hy_ + 1), (hx_ + 5, hy_ - 2), (hx_ - 2, hy_ - 9), (hx_ - 7, hy_ - 4)], 'main')  # sivri başlık
    s.rect(hx_ - 6, hy_ - 1, 3, 6, 'main')
    s.rect(R['tl'] + 1, R['ttop'] + 2, R['tr'] - R['tl'] - 1, 1, 'cloth')
    hx2, hy2 = R['h']
    c = [(230, 250, 255), (120, 200, 255)]
    s.ell(hx2 + 2, hy2 + 1, 2.5, 2.5, c[a.f % 2])
    for i, (x, y) in enumerate(((5, -2), (6, 2), (3, -4), (-1, 4), (6, -1), (4, 4))):
        if (i + a.f) % 3:
            s.p(hx2 + x, hy2 + y, c[(i + a.f) % 2])
    s.line(hx2 + 4, hy2 - 3, hx2 + 6, hy2 - 6 + a.f % 2, c[0])


@char('pain', 32, 38, 'float', {'main': ramp('#ff9a3a'), 'robe': ramp('#ff9a3a', 0.8, 0.75), 'hood': ramp('#2a2638', 1.0, 1.0)})
def _pain(s, a):
    # yerçekimi bilgesi (tek özellik: elinin üstündeki kara küre + yörüngedeki taşlar): turuncu cüppe, koyu kukuleta
    G = s.h - 2
    hv = a.hv
    t = 14 - hv
    s.poly([(10, t), (21, t), (24 + a.sw, G - 2 - hv), (7 + a.sw, G - 2 - hv)], 'robe')
    s.rect(15, t + 1, 2, G - t - 4 - hv, 'hood')
    s.rect(8, t + 1, 3, 9, 'robe')
    s.rect(21, t + 1, 3, 7 + a.arm, 'robe')
    s.rect(21, t + 8 + a.arm, 3, 2, 'pale')
    s.ell(16, t - 4, 5.5, 5.5, 'hood')  # kukuleta
    s.p(16, t - 10, 'hood')
    s.ell(18, t - 3, 3, 3, (40, 34, 52))
    s.p(18, t - 3, (255, 200, 120))
    s.p(20, t - 3, (255, 200, 120))
    ox, oy = 25, t - 3 + a.arm  # kara küre + turuncu halka
    s.ell(ox, oy, 3, 3, (30, 24, 40))
    s.p(ox - 1, oy - 1, (110, 90, 140))
    s.rect(ox - 4, oy, 9, 1, 'main')
    for i, (x, y) in enumerate(((3, 10), (27, 22), (5, 26), (26, 31))):  # yörüngedeki taşlar
        s.rect(x, y - hv - (i + a.f) % 2, 2, 2, 'stone')


@char('kenpachi', 32, 40, 'big', {'main': ramp('#e04a3a'), 'armor': ramp('#5a2a2a'), 'helm': ramp('#4a3a40'),
                                  'cloth': ramp('#3a3040')})
def _kenpachi(s, a):
    # dev savaş lordu (tek özellik: yere sürünen çentikli dev kılıç + kırmızı aura): boynuzlu kapalı miğfer, geniş zırh
    R = hum(s, a, dict(lh=8, th=12, tw=14, hr=6, leg='cloth', foot='black', torso='armor', arm='armor', aw=4,
                       hand='tan', head='helm', belt='main', face=False, neck=0, arm2='cloth'))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.rect(R['tl'] - 4, t, 5, 3, 'main')  # omuz plakaları
    s.rect(R['tr'], t, 5, 3, 'main')
    s.line(R['tl'] + 2, t + 4, R['tr'] - 2, t + 9, 'cloth')
    s.rect(hx_ + 1, hy_, 5, 2, INK)  # miğfer yarığı
    s.p(hx_ + 3, hy_, (255, 120, 90))
    s.p(hx_ + 5, hy_, (255, 120, 90))
    s.line(hx_ - 5, hy_ - 3, hx_ - 8, hy_ - 7, 'bone', 2)  # yana açılan boynuzlar
    s.line(hx_ + 5, hy_ - 3, hx_ + 8, hy_ - 7, 'bone', 2)
    hx2, hy2 = R['h']
    s.rect(hx2 - 1, hy2 + 1, 4, 1, 'gold')
    s.line(hx2 + 1, hy2 + 2, hx2 + 3, s.h - 2, 'steel', 2)  # aşağı sarkan çentikli kılıç
    s.p(hx2 + 3, hy2 + 7, None)
    s.p(hx2 + 4, hy2 + 11, None)
    sparks(s, [(2, 20), (29, 14), (3, 31), (29, 28), (6, 8), (27, 6)], a.f, (255, 90, 70))


@char('byakuro', 32, 38, 'walk', {'main': ramp('#ffb0d0'), 'coat': ramp('#ffb0d0', 0.45, 0.95), 'hat': ramp('#c8a070'),
                                  'cape': ramp('#ffb0d0', 1.0, 0.8)})
def _byakuro(s, a):
    # yaprak kılıççısı (tek özellik: sürüklenen pembe yapraklar): geniş hasır şapka, açık pembe giysi, ince kılıç
    R = hum(s, a, dict(lh=6, th=10, tw=8, hr=5, leg='black', foot='black', torso='coat', arm='coat', robe='coat',
                       robe_w=6, head='skin', eye=INK, cape='cape', cape_up=4))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 8, hy_ - 3, 17, 2, 'hat')  # geniş şapka kenarı
    s.poly([(hx_ - 4, hy_ - 3), (hx_ + 4, hy_ - 3), (hx_ + 1, hy_ - 7), (hx_ - 1, hy_ - 7)], 'hat')
    s.rect(hx_ - 3, hy_ - 4, 7, 1, 'main')
    hx2, hy2 = R['h']
    s.rect(hx2 - 1, hy2, 3, 1, 'gold')
    s.line(hx2 + 1, hy2 - 1, hx2 + 4, hy2 - 14, (230, 236, 250))
    for i, (x, y) in enumerate(((3, 8), (27, 4), (6, 22), (28, 20), (24, 30), (2, 30))):  # süzülen yapraklar
        yy = y + ((a.f + i) % 4)
        s.p(x + ((a.f + i) % 2), yy, (255, 176, 208))
        s.p(x + 1 + ((a.f + i) % 2), yy, (255, 220, 236))


@char('ulkiora', 32, 38, 'float', {'main': ramp('#37f08a'), 'robe': ramp('#4a5258'), 'wing': ramp('#2a2a3a'),
                                   'hood': ramp('#5a646a')})
def _ulkiora(s, a):
    # kanatlı boşluk hayaleti (tek özellik: koyu yarasa kanatları): gri kukuletalı cüppe, yeşil kenar, yeşil göz/küre
    G = s.h - 2
    hv = a.hv
    t = 13 - hv
    fl = (0, 1, 2, 1)[a.f]
    wings(s, 12, t + 3, 12, 12, a.f, 'wing', side=-1, flap=fl)
    wings(s, 20, t + 3, 11, 12, a.f, 'wing', side=1, flap=fl)
    s.poly([(11, t), (21, t), (23, G - 1 - hv), (9 - a.sw, G - 1 - hv)], 'robe')
    s.rect(15, t + 2, 1, G - t - 4 - hv, 'main')
    s.rect(10, G - 2 - hv, 13, 1, 'main')
    s.ell(16, t - 4, 5, 5, 'hood')  # kukuleta
    s.p(14, t - 10, 'hood')
    s.ell(18, t - 3, 3, 3, (30, 30, 40))
    s.p(17, t - 3, (55, 240, 138))
    s.p(19, t - 3, (55, 240, 138))
    ox, oy = 24, t + 9 + a.arm
    s.line(21, t + 2, ox - 1, oy - 1, 'robe', 2)
    s.ell(ox + 1, oy - 1, 2, 2, 'main')
    s.p(ox + 1, oy - 2, (220, 255, 230))


@char('grimmjow', 32, 34, 'quad', {'main': ramp('#4ac8ff'), 'fur': ramp('#3a90d0'), 'pants': ramp('#2a2a3a'),
                                   'claw': ramp('#f0f0f8', 0.3, 1.0)})
def _grimmjow(s, a):
    # vahşi kedi-savaşçı: öne eğik, mavi yele ve kulaklar, uzun pençeler, kuyruk
    G = s.h - 2
    yo = a.yo
    legs(s, a, 14, G, 24, 1, 3, 'pants', foot='fur')
    s.line(9, 23 + yo, 3, 18 + yo - a.sw, 'fur', 2)  # kuyruk
    s.p(2, 16 + yo - a.sw, 'main')
    s.poly([(9, 13 + yo), (20, 11 + yo), (21, 24 + yo), (10, 25 + yo)], 'fur')  # öne eğik gövde
    s.rect(14, 14 + yo, 4, 6, 'tan')
    s.rect(11, 22 + yo, 10, 2, 'pants')
    s.ell(21, 9 + yo, 5, 4.5, 'tan')  # baş
    s.poly([(15, 5 + yo), (25, 4 + yo), (24, 7 + yo), (16, 11 + yo), (13, 14 + yo + a.sw)], 'main')  # yele
    s.poly([(17, 5 + yo), (19, 0 + yo), (20, 5 + yo)], 'main')  # kulaklar
    s.poly([(22, 5 + yo), (25, 1 + yo), (25, 5 + yo)], 'main')
    s.rect(22, 9 + yo, 1, 1, (90, 220, 255))
    s.rect(24, 9 + yo, 1, 1, (90, 220, 255))
    s.rect(22, 12 + yo, 4, 1, INK)
    s.p(23, 12 + yo, 'claw')
    for side, x in ((1, 22), (-1, 8)):  # pençeli kollar
        y = 15 + yo + a.arm * side
        s.rect(x, y, 3, 6, 'tan')
        for k in range(3):
            s.line(x + k, y + 6, x + k + 2 * side, y + 9, 'claw')


@char('aizen', 32, 40, 'walk', {'main': ramp('#c08aff'), 'robe': ramp('#5a3a8a'), 'hood': ramp('#3a2a5a'),
                                'wing': ((236, 214, 255), (192, 138, 255), (122, 80, 190))})
def _aizen(s, a):
    # kelebek hükümdarı (tek özellik: arkada yavaşça çırpan mor kelebek-enerji kanatları): koyu mor cüppe, sivri taç
    def butterfly(s, a, R):
        hx_, hy_ = R['hc']
        fl = (0, 1, 1, 0)[a.f]
        y = R['ttop'] + 3
        for side in (-1, 1):
            x = R['cx'] + side
            s.ell(x + side * (7 - fl), y - 4 + fl, 6 - fl, 6, 'wing')
            s.ell(x + side * (6 - fl), y + 7, 4 - fl, 4, 'wing')
            s.p(x + side * (7 - fl), y - 5 + fl, (255, 255, 255))
    R = hum(s, a, dict(lh=6, th=12, tw=9, hr=5, leg='black', foot='black', torso='robe', arm='robe', robe='robe',
                       robe_w=7, head='skin', pre=butterfly, eye=(150, 90, 200), can_blink=False))
    hx_, hy_ = R['hc']
    s.rect(hx_ - 5, hy_ - 4, 10, 2, 'hood')  # koyu başlık
    s.rect(hx_ - 5, hy_ - 2, 3, 6, 'hood')
    for x in (-4, -1, 2):  # sivri taç
        s.rect(hx_ + x, hy_ - 6, 2, 2, 'gold')
        s.p(hx_ + x, hy_ - 7, 'gold')
    s.rect(hx_ - 4, hy_ - 5, 8, 1, 'gold')
    s.p(hx_ - 1, hy_ - 5, 'main')
    s.rect(R['tl'], R['ttop'] + 2, R['tr'] - R['tl'] + 1, 1, 'main')
    s.rect(R['cx'], R['ttop'] + 2, 1, s.h - R['ttop'] - 4, 'main')
    hx2, hy2 = R['h']
    sparks(s, [(hx2 + 3, hy2 - 1), (hx2 + 4, hy2 + 2), (hx2 + 2, hy2 - 3)], a.f, (230, 200, 255))


@char('frieza', 32, 32, 'walk', {'main': ramp('#d070ff'), 'body': ramp('#f0ecf8', 0.4, 1.0), 'armor': ramp('#3a3450'),
                                 'cape': ramp('#d070ff', 0.9, 0.8)})
def _frieza(s, a):
    # solgun boynuzlu tiran (tek özellik: solgun ten + öne kıvrık koç boynuzları): koyu zırh, mor pelerin, avuçta ışın küresi
    R = hum(s, a, dict(lh=5, th=8, tw=8, hr=5, leg='armor', foot='armor', torso='armor', arm='armor', hand='body',
                       head='body', eye=(255, 50, 70), can_blink=False, cape='cape', cape_up=2))
    hx_, hy_ = R['hc']
    s.line(hx_ - 3, hy_ - 4, hx_ - 6, hy_ - 5, 'bone', 2)  # koç boynuzları (yana-öne kıvrık)
    s.line(hx_ - 6, hy_ - 5, hx_ - 6, hy_ - 1, 'bone', 2)
    s.line(hx_ + 3, hy_ - 4, hx_ + 6, hy_ - 5, 'bone', 2)
    s.line(hx_ + 6, hy_ - 5, hx_ + 6, hy_ - 2, 'bone', 2)
    s.rect(R['tl'] - 1, R['ttop'], 3, 2, 'main')  # omuz uçları
    s.rect(R['tr'] - 1, R['ttop'], 3, 2, 'main')
    hx2, hy2 = R['h']
    c = (255, 200, 255) if a.f % 2 else (220, 120, 255)
    s.ell(hx2 + 2, hy2, 1.5, 1.5, c)  # avuçta ışın küresi
    sparks(s, [(hx2 + 4, hy2 - 2), (hx2 + 4, hy2 + 2), (hx2 + 1, hy2 - 3)], a.f, (255, 230, 255))


@char('sukuna', 32, 40, 'big', {'main': ramp('#ff3a5a'), 'robe': ramp('#2a2232', 1.0, 1.0), 'hair': ramp('#7a1a2a'),
                                'trim': ramp('#ff3a5a', 0.9, 0.9)})
def _sukuna(s, a):
    # dört kollu kızıl iblis kral: kırmızı boynuzlar, koyu cüppe kırmızı kenarlı, alttaki ikinci kol çifti
    def lower_arms(s, a, R):
        y = R['ttop'] + 7
        s.rect(R['tl'] - 3, y, 3, 6 + a.arm, 'skin')
        s.rect(R['tr'] + 1, y, 3, 6 - a.arm, 'skin')
    R = hum(s, a, dict(lh=7, th=12, tw=11, hr=5, leg='robe', foot='black', torso='robe', arm='robe', aw=3, al=6,
                       robe='robe', robe_w=8, head='skin', eye=(255, 40, 60), can_blink=False, mid=lower_arms))
    hx_, hy_ = R['hc']
    t = R['ttop']
    s.rect(hx_ - 5, hy_ - 5, 10, 3, 'hair')
    s.rect(hx_ - 5, hy_ - 3, 2, 3, 'hair')
    s.line(hx_ - 3, hy_ - 5, hx_ - 6, hy_ - 10, 'main', 2)  # boynuzlar
    s.line(hx_ + 3, hy_ - 5, hx_ + 5, hy_ - 10, 'main', 2)
    s.rect(hx_ + 1, hy_ + 3, 4, 1, INK)
    s.p(hx_ + 2, hy_ + 3, 'white')  # sivri diş
    s.line(R['tl'] + 1, t, R['cx'] + 1, t + 6, 'trim')  # çapraz yaka
    s.line(R['tr'], t, R['cx'] + 1, t + 6, 'trim')
    s.rect(R['cx'] - 7, s.h - 3, 16, 1, 'trim')
    sparks(s, [(3, 10), (28, 12), (2, 24), (29, 26)], a.f, (255, 70, 100))


# ------------------------------------------------ yoldaşlar (petler; data/pets.js id'leri 'pet' önekiyle)
@char('petFox', 22, 16, 'quad', {'fur': ramp('#ff8a3d', 1.0, 1.0), 'fur2': ramp('#c85a2a'), 'belly': ramp('#fff0dc', 0.5, 1.0),
                                  'sock': ramp('#3a2a2a', 1.0, 1.0)})
def _petFox(s, a):
    # alev tilkisi: gür kuyruğun ucunda titreyen alev
    G = s.h - 2
    yo = a.yo
    for (dx, lift), x in ((a.R, 6), (a.L, 13), (a.L, 7), (a.R, 14)):
        s.rect(x + dx // 2, 11 + yo, 1, G - lift - 11 - yo + 1, 'sock')
    s.ell(10, 9 + yo, 5.5, 2.5, 'fur')
    s.rect(12, 10 + yo, 4, 1, 'belly')
    sw = a.sw
    s.ell(4, 7 + yo + sw, 3, 2, 'fur')  # gür kuyruk
    s.ell(2, 5 + yo + sw, 1.5, 1.5, 'belly')  # beyaz uç
    flame(s, 2, 3 + yo + sw, 3, a.f)
    s.ell(16, 6 + yo, 2.5, 2.5, 'fur')  # baş
    s.rect(17, 7 + yo, 3, 2, 'fur')  # burun
    s.rect(17, 8 + yo, 3, 1, 'belly')
    s.p(20, 7 + yo, INK)
    s.rect(14, 2 + yo, 1, 2, 'fur2')  # sivri kulaklar
    s.rect(17, 2 + yo, 1, 2, 'fur2')
    s.p(17, 6 + yo, (60, 30, 20))


@char('petWolf', 16, 16, 'quad', {'fur': ramp('#d4ecfa', 0.6, 1.0), 'fur2': ramp('#7fa8c8'), 'belly': ramp('#ffffff', 0.3, 1.0)})
def _petWolf(s, a):
    # kış kurdu: harita kurdunun buz rengi, mavi göz ve kırağı pırıltıları
    _wolf(s, a)
    s.p(13, 6 + a.yo, (90, 220, 255))
    sparks(s, [(2, 3), (9, 3), (6, 1), (14, 12)], a.f, (230, 250, 255))


@char('petCat', 18, 16, 'quad', {'fur': ramp('#5a4680', 1.0, 1.0), 'fur2': ramp('#3a2e58', 1.0, 1.0)})
def _petCat(s, a):
    # gölge kedisi: koyu mor tüy, kıvrık kuyruk, parlayan mor gözler
    G = s.h - 2
    yo = a.yo
    for (dx, lift), x in ((a.R, 5), (a.L, 11), (a.L, 6), (a.R, 12)):
        s.rect(x + dx // 2, 11 + yo, 1, G - lift - 11 - yo + 1, 'fur2')
    s.ell(8.5, 9 + yo, 4.5, 2.5, 'fur')
    sw = a.sw
    s.line(4, 8 + yo, 2, 5 + yo, 'fur')  # kıvrık kuyruk
    s.line(2, 5 + yo, 3 + sw, 2 + yo, 'fur')
    s.p(4 + sw, 2 + yo, 'fur2')
    s.ell(13, 6 + yo, 2.5, 2.5, 'fur')  # baş
    s.rect(11, 2 + yo, 1, 2, 'fur')  # kulaklar
    s.rect(15, 2 + yo, 1, 2, 'fur')
    eye = (220, 160, 255) if not (a.f == 3 and not a.run) else (90, 60, 140)
    s.p(13, 6 + yo, eye)
    s.p(15, 6 + yo, eye)
    s.p(14, 8 + yo, (255, 170, 210))
    sparks(s, [(1, 11), (16, 12), (7, 3)], a.f, (170, 120, 255))


@char('petEagle', 22, 20, 'float', {'feather': ramp('#a8743a', 1.0, 1.0), 'wing': ramp('#8a5a2a', 1.0, 1.0),
                                     'wing2': ramp('#6a4222', 1.0, 1.0), 'head': ramp('#f4f0e4', 0.4, 1.0)})
def _petEagle(s, a):
    # fırtına kartalı: çırpan geniş kanatlar, beyaz baş, altın gaga, kanat uçlarında kıvılcım
    hv = a.hv
    cy = 12 - hv // 2
    fl = (0, 2, 4, 2)[a.f]
    wings(s, 10, cy - 1, 7, 10, a.f, 'wing2', side=-1, flap=(fl + 2) % 5)  # arka kanat
    s.poly([(5, cy), (1, cy - 1), (1, cy + 2), (5, cy + 2)], 'wing')  # kuyruk
    s.ell(9, cy, 4.5, 2.5, 'feather')
    s.ell(15, cy - 3, 2.5, 2, 'head')  # baş
    s.rect(17, cy - 3, 2, 1, (244, 190, 40))  # gaga
    s.p(19, cy - 2, (200, 140, 20))
    s.p(16, cy - 4, INK)
    s.p(8, cy + 3, (244, 190, 40))  # pençeler
    s.p(11, cy + 3, (244, 190, 40))
    wings(s, 11, cy - 1, 8, 12, a.f, 'wing', side=-1, flap=fl)  # ön kanat
    sparks(s, [(3, cy - 6 + fl), (20, cy + 3), (6, 2)], a.f, (255, 240, 110))


DRAGON_PAL = {'main': ramp('#ff6a2a', 1.0, 1.0), 'scale': ramp('#a8321a', 1.0, 1.0),
              'belly': ramp('#ffd08a', 0.7, 1.0), 'wing': ramp('#ff9a5a', 0.9, 1.0)}


@char('petDragon', 32, 34, 'quad', DRAGON_PAL)
def _petDragon(s, a):
    # kadim ejderha: buz ejderhasının ateş renkli yavrusu; sırt dikenleri kor, ağızda alev
    _iceDragon(s, a)
    for y in range(s.h):
        for x in range(s.w):
            if s.m[y][x] == (230, 250, 255):
                s.m[y][x] = (255, 210, 90)
    yo = a.yo
    for i, x in enumerate((29, 30)):
        if (i + a.f) % 2 == 0:
            s.p(x, 12 + yo, (255, 200, 60))
    sparks(s, [(4, 8), (27, 4), (8, 4)], a.f, (255, 170, 60))


# ================================================================ derleme
FRAMES = 4


# ------------------------------------------------ Hulud: parçalı kum solucanı (üstten görünüm, SAĞA bakar)
# Oyun her parçayı solucanın yönüne döndürerek çizer (render/entities.js drawWorm): baş + gövde halkaları + kuyruk.
HULUD = {'sand': ramp('#c9a23a'), 'sand2': ramp('#8a6a2a'), 'maw': ramp('#a8323e'), 'tooth': ramp('#f0e6c8', 0.5, 1.0)}


@char('huludHead', 32, 32, 'hop', HULUD)
def _huludHead(s, a):
    o = (0, 1, 2, 1)[a.f]  # ağız açılıp kapanır
    s.ell(13, 15, 11, 12, 'sand')  # zırhlı baş kubbesi
    s.line(5, 7, 5, 23, 'sand2')  # zırh halkaları
    s.line(9, 4, 9, 26, 'sand2')
    s.poly([(12, 3), (16, 3), (14, 0 + 1)], 'sand2')  # yan dikenler
    s.poly([(12, 27), (16, 27), (14, 30)], 'sand2')
    s.ell(23, 15, 6, 8 + o // 2, 'sand')  # ağız halkası
    s.ell(24, 15, 4, 5 + o, 'maw')  # kızıl iç
    s.ell(25, 15, 2, 2 + o, INK)  # boğaz
    for dy in (-6, -3, 0, 3, 6):  # diş halkası
        y = 15 + dy + (o if dy > 0 else -o if dy < 0 else 0) // 2
        s.p(20 + abs(dy) // 3, y, 'tooth')
        s.p(28 - abs(dy) // 3, y, 'tooth')
    s.p(16, 9, (255, 80, 60))  # küçük kor gözler
    s.p(16, 21, (255, 80, 60))


@char('huludBody', 20, 20, 'hop', HULUD)
def _huludBody(s, a):
    s.ell(9, 9, 8, 8, 'sand')
    s.line(5, 2, 5, 16, 'sand2')  # zırh halkası çizgileri
    s.line(12, 2, 12, 16, 'sand2')
    s.poly([(7, 2), (11, 2), (9, 1)], 'sand2')  # sırt dikenleri
    s.poly([(7, 16), (11, 16), (9, 18)], 'sand2')
    s.p(8 + (a.f % 2), 9, 'sand2')  # kabuk dokusu


@char('huludTail', 16, 16, 'hop', HULUD)
def _huludTail(s, a):
    s.poly([(14, 2), (14, 13), (1, 8)], 'sand')  # sola incelen kuyruk
    s.line(11, 4, 11, 12, 'sand2')
    s.line(7, 6, 7, 10, 'sand2')
    s.p(2 + (a.f % 2), 8, 'tooth')  # iğne uç


def build():
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(os.path.join(ROOT, 'assets', 'vendor', '0x72', 'tile_list.txt')) as fh:
        vendor = {ln.split()[0] for ln in fh if ln.strip()}
    sprites = []  # (ad, img)
    for c in C:
        for mode in ('idle', 'run'):
            for f in range(FRAMES):
                s = Spr(c['w'], c['h'])
                c['draw'](s, anim(c['kind'], mode, f))
                name = f"x_{c['id']}_{mode}_anim_f{f}"
                assert name not in vendor, name
                sprites.append((name, s.render(c['pal']), c['id']))
    # paketleme: her karakter bir satır (8 kare), satırlar raf yöntemiyle; 2px boşluk
    GAP = 2
    W = 1024
    x = y = GAP
    rowh = 0
    pos = []
    for name, img, _ in sprites:
        if x + img.width + GAP > W:
            x = GAP
            y += rowh + GAP
            rowh = 0
        pos.append((name, x, y, img))
        x += img.width + GAP
        rowh = max(rowh, img.height)
    H = y + rowh + GAP
    H = 1 << (H - 1).bit_length()
    atlas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    lines = []
    bad = set()
    for name, x, y, img in pos:
        # kenar kontrolü: konturu olmayan opak piksel çerçeve kenarına değmemeli (kırpılmış görünür)
        px = img.load()
        for yy in range(img.height):
            for xx in range(img.width):
                if (xx in (0, img.width - 1) or yy == 0) and px[xx, yy][3] and px[xx, yy] != OUTLINE:
                    bad.add(name.split('_')[1])
        atlas.paste(img, (x, y))
        lines.append(f'{name} {x} {y} {img.width} {img.height}')
    if bad:
        raise SystemExit('çerçeve kenarına değen (kırpılan) piksel: ' + ', '.join(sorted(bad)))
    atlas.save(os.path.join(OUT_DIR, 'custom.png'))
    with open(os.path.join(OUT_DIR, 'custom_list.txt'), 'w', newline='\n') as fh:
        fh.write('\n'.join(lines) + '\n')
    print(f'{len(C)} karakter, {len(sprites)} kare, atlas {W}x{H}')
    return sprites


def contact_sheet(sprites, path, scale=4):
    """Büyütülmüş kontrol sayfası: her karakter bir satır (idle 4 + run 4) + karşılaştırma için 0x72 örnekleri."""
    vendor_img = Image.open(os.path.join(ROOT, 'assets', 'vendor', '0x72', 'atlas.png')).convert('RGBA')
    vnames = {}
    with open(os.path.join(ROOT, 'assets', 'vendor', '0x72', 'tile_list.txt')) as fh:
        for ln in fh:
            p = ln.split()
            if len(p) == 5:
                vnames[p[0]] = tuple(map(int, p[1:]))
    refs = ['knight_m_idle_anim_f0', 'orc_warrior_idle_anim_f0', 'chort_idle_anim_f0', 'wizzard_m_idle_anim_f0',
            'big_demon_idle_anim_f0', 'ogre_idle_anim_f0', 'big_zombie_idle_anim_f0']
    by = {}
    for name, img, cid in sprites:
        by.setdefault(cid, []).append(img)
    cell_w, cell_h = 36, 42
    cols = 2 + 8  # 0x72 örneği + 8 kare (her satırda bir ref döner)
    rows = list(by.items())
    sheet = Image.new('RGBA', (cols * cell_w, len(rows) * cell_h), (52, 48, 64, 255))
    for r, (cid, imgs) in enumerate(rows):
        ref = refs[r % len(refs)]
        x, y, w, h = vnames[ref]
        crop = vendor_img.crop((x, y, x + w, y + h))
        sheet.paste(crop, ((cell_w - w) // 2, r * cell_h + cell_h - 2 - h), crop)
        for i, im in enumerate(imgs):
            cx = (2 + i) * cell_w + (cell_w - im.width) // 2
            sheet.paste(im, (cx, r * cell_h + cell_h - 2 - im.height), im)
    sheet = sheet.resize((sheet.width * scale, sheet.height * scale), Image.NEAREST)
    sheet.save(path)
    print('kontrol sayfası:', path)


if __name__ == '__main__':
    sp = build()
    if '--sheet' in sys.argv:
        contact_sheet(sp, sys.argv[sys.argv.index('--sheet') + 1])
