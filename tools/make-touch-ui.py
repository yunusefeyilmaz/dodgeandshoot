# Dokunmatik kontrollerin piksel görselleri (joystick tabanı/topu, ATIL ve etkileşim düğmesi) -> assets/ui/*.svg
# Tema: koyu panel + bronz çerçeve (HUD panelleriyle aynı renkler), altın vurgu. Çalıştır: python tools/make-touch-ui.py
import math, os

OUT, IN = '#120c08', '#2a2016'
BRONZE = ('#d0a868', '#9a7442', '#6b4e2a')  # ışık, ana, gölge
GOLD = ('#f6d985', '#d8a840', '#9a6a1c')


def write(name, N, colorfn):
    rects = []
    for y in range(N):
        x = 0
        while x < N:
            c = colorfn(x, y)
            if c is None:
                x += 1
                continue
            x2 = x
            while x2 + 1 < N and colorfn(x2 + 1, y) == c:
                x2 += 1
            col, op = c
            rects.append(f'<rect x="{x}" y="{y}" width="{x2 - x + 1}" height="1" fill="{col}"'
                         + (f' fill-opacity="{op}"' if op < 1 else '') + '/>')
            x = x2 + 1
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" shape-rendering="crispEdges">\n'
           + '\n'.join(rects) + '\n</svg>\n')
    p = os.path.join(os.path.dirname(__file__), '..', 'assets', 'ui', name)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(svg)


def arrows(N):
    # dört yöne bakan küçük altın üçgenler (uç kenara dönük)
    m, s = N // 2, set()
    for k in range(3):  # k=0 uç satırı (2 piksel), sonra 4, 6
        d = 3 + k
        for w in range(m - 1 - k, m + 1 + k):
            s |= {(w, d), (w, N - 1 - d), (d, w), (N - 1 - d, w)}
    return s


def disc(N, fill, op, ramp=BRONZE, marks=frozenset()):
    c, R = (N - 1) / 2, N / 2 - 0.3

    def f(x, y):
        d = math.hypot(x - c, y - c)
        if d > R:
            return None
        if d > R - 1:
            return (OUT, 1)
        if d > R - 2.1:  # çerçeve: sol üst ışık, sağ alt gölge
            t = (x - c) + (y - c)
            return (ramp[0], 1) if t < -c * 0.6 else (ramp[2], 1) if t > c * 0.6 else (ramp[1], 1)
        if d > R - 3:
            return (IN, 1)
        if (x, y) in marks:
            return ('#f0c869', 0.75)
        return (fill, op)

    return f


def knob(N):
    c, R = (N - 1) / 2, N / 2 - 0.3

    def f(x, y):
        d = math.hypot(x - c, y - c)
        if d > R:
            return None
        if d > R - 1:
            return (OUT, 1)
        t = (x - c) + (y - c)
        if t < -c * 0.9 and d < R - 1.5:
            return ('#fff2c0', 1)
        if t < -c * 0.2:
            return (GOLD[0], 1)
        if t > c * 0.8:
            return (GOLD[2], 1)
        return ('#c8963c', 1)

    return f


write('joy-base.svg', 24, disc(24, '#0b0910', 0.5, marks=arrows(24)))
write('joy-knob.svg', 12, knob(12))
write('btn-dash.svg', 16, disc(16, '#16202e', 0.9))
write('btn-act.svg', 16, disc(16, '#2e2210', 0.92, ramp=GOLD))
print('ok')
