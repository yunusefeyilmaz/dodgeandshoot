// Kod içinde üretilen küçük piksel sprite'lar: dönen tırpanlar, büyü küreleri, buz kıymığı, yıldırım, yaprak.
// Her biri düşük çözünürlüklü bir tuvale piksel piksel çizilir (3 ton + 1px koyu kontur, 0x72 stiliyle aynı),
// renk başına bir kez üretilip önbelleğe alınır; çizimde yalnız drawImage yapılır.
import { g } from './canvas.js';

const INK = [26, 18, 32];
const hexRgb = (h) => {
  const s = (h || '#ffffff').replace('#', '');
  const n = parseInt(s.length === 3 ? s.replace(/./g, '$&$&') : s.slice(0, 6), 16);
  return Number.isNaN(n) ? [255, 255, 255] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; // hex olmayan renk: beyaz
};
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// taban renkten 4 ton: 0 parıltı, 1 açık, 2 taban, 3 koyu (gölgeler mora kayar)
export function tones(col) {
  const c = hexRgb(col);
  return [mix(c, [255, 255, 255], 0.75), mix(c, [255, 255, 240], 0.35), c, mix(c, [40, 20, 70], 0.55)];
}

// w x h piksel; fn(x, y) → renk [r,g,b] ya da null. Ardından boş piksellere 4-komşu kontur eklenir.
export function bake(w, h, fn, outline = true) {
  const c = document.createElement('canvas');
  c.width = w + 2;
  c.height = h + 2;
  const x = c.getContext('2d'),
    img = x.createImageData(w + 2, h + 2),
    d = img.data,
    on = new Uint8Array((w + 2) * (h + 2));
  for (let yy = 0; yy < h; yy++)
    for (let xx = 0; xx < w; xx++) {
      const col = fn(xx, yy);
      if (!col) continue;
      const i = (yy + 1) * (w + 2) + xx + 1;
      on[i] = 1;
      d.set([col[0], col[1], col[2], 255], i * 4);
    }
  if (outline)
    for (let yy = 0; yy < h + 2; yy++)
      for (let xx = 0; xx < w + 2; xx++) {
        const i = yy * (w + 2) + xx;
        if (on[i]) continue;
        if ((xx > 0 && on[i - 1]) || (xx < w + 1 && on[i + 1]) || (yy > 0 && on[i - w - 2]) || (yy < h + 1 && on[i + w + 2]))
          d.set([...INK, 255], i * 4);
      }
  x.putImageData(img, 0, 0);
  return c;
}

const cache = new Map();
function get(key, make) {
  let c = cache.get(key);
  if (!c) cache.set(key, (c = make()));
  return c;
}

// ---- tırpan: hilal biçimli ağız + kısa sap. Ağız sağa-yukarı bakar; döndürülerek çizilir.
const SCYTHE = {
  steel: { blade: '#b8c8ec', handle: '#6a4632' }, // oyuncu kartı: hayalet çelik
  blood: { blade: '#e04848', handle: '#3a2430' }, // düşman ve boss: kanlı demir
};
function scytheSprite(kind) {
  return get('scy' + kind, () => {
    const P = SCYTHE[kind],
      [glint, lite, base, dark] = tones(P.blade),
      [, hl, hb, hd] = tones(P.handle);
    return bake(16, 16, (x, y) => {
      const px = x + 0.5,
        py = y + 0.5;
      // ağız: dış daire içinde, iç dairenin dışında, üst yarıda
      const dO = Math.hypot(px - 8, py - 9.5),
        dI = Math.hypot(px - 9.2, py - 12.2);
      if (dO <= 7.4 && dI > 6.4 && py < 10.5 && px > 1) {
        if (dO > 6.6) return glint; // keskin dış kenar parlar
        if (dI < 7.3) return dark; // iç sırt gölgede
        return py < 5 ? lite : base;
      }
      // sap: ağzın sağ ucundan aşağı-sola çapraz
      const t = (px - 14.5) / -6, // 0 (üst) → 1 (alt)
        sy = 7 + t * 8.5;
      if (t >= 0 && t <= 1 && Math.abs(py - sy) < 0.9) return t < 0.15 ? hl : t > 0.85 ? hd : hb;
      return null;
    });
  });
}
export const scytheKind = (o, e) => (o.kind === 'scythe' && e.team === 'p' ? 'steel' : 'blood');

// ---- büyü küresi: parlak çekirdek, renkli halka, alt-sağ gölge
function orbSprite(col, r) {
  return get('orb' + col + r, () => {
    const [glint, lite, base, dark] = tones(col),
      n = r * 2 + 1;
    return bake(n, n, (x, y) => {
      const dx = x - r,
        dy = y - r,
        d = Math.hypot(dx, dy);
      if (d > r + 0.3) return null;
      const lx = dx + r * 0.35,
        ly = dy + r * 0.35; // ışık sol üstten
      const ld = Math.hypot(lx, ly);
      if (ld < r * 0.35) return glint;
      if (d > r - 1 && dx + dy > 0) return dark;
      return ld < r * 0.8 ? lite : base;
    });
  });
}
// yumuşak hale (kürenin arkasında, ışık hissi)
function glowSprite(col) {
  return get('glow' + col, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d'),
      gr = x.createRadialGradient(16, 16, 0, 16, 16, 16),
      [r, gg, b] = hexRgb(col);
    gr.addColorStop(0, `rgba(${r},${gg},${b},0.55)`);
    gr.addColorStop(0.5, `rgba(${r},${gg},${b},0.18)`);
    gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 32, 32);
    return c;
  });
}

// ---- buz kıymığı: sağa bakan uzun elmas, üst yarı açık, ortada parlak damar
function shardSprite(col) {
  return get('shard' + col, () => {
    const [glint, lite, base, dark] = tones(col);
    return bake(15, 7, (x, y) => {
      const dx = x - 9,
        dy = y - 3,
        k = dx >= 0 ? Math.abs(dx) / 5.6 : Math.abs(dx) / 9.4;
      if (k + Math.abs(dy) / 3.4 > 1) return null;
      if (dy === 0 && dx > -6) return glint;
      return dy < 0 ? lite : dy === 1 ? base : dark;
    });
  });
}

// ---- yıldırım: sağa giden zikzak, beyaz çekirdek
const BOLT = [
  [0, 4], [3, 2], [6, 5], [9, 1], [12, 4], [15, 3],
];
function boltSprite(col) {
  return get('bolt' + col, () => {
    const [glint, lite, , dark] = tones(col);
    const on = (x, y, w) => {
      for (let i = 0; i < BOLT.length - 1; i++) {
        const [x0, y0] = BOLT[i],
          [x1, y1] = BOLT[i + 1];
        if (x < x0 || x > x1) continue;
        const yy = y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
        if (Math.abs(y - yy) <= w) return true;
      }
      return false;
    };
    return bake(16, 7, (x, y) => (on(x, y, 0.5) ? glint : on(x, y, 1.2) ? lite : on(x, y, 1.7) ? dark : null));
  });
}

// ---- yaprak (yaprak fırtınası): pembe damla, koyu sap ucu
function petalSprite(col) {
  return get('petal' + col, () => {
    const [glint, lite, base, dark] = tones(col);
    return bake(9, 5, (x, y) => {
      const dx = (x - 4.5) / 4.5,
        dy = (y - 2) / (2.4 - Math.abs(dx) * 0.6);
      if (dx * dx + dy * dy > 1) return null;
      if (x <= 1) return dark;
      if (y === 1 && x > 3 && x < 7) return glint;
      return y < 2 ? lite : base;
    });
  });
}

function blitC(c, x, y, scale, rot, alpha = 1) {
  const w = c.width * scale,
    h = c.height * scale;
  g.save();
  g.imageSmoothingEnabled = false;
  if (alpha !== 1) g.globalAlpha *= alpha;
  g.translate(x, y);
  if (rot) g.rotate(rot);
  g.drawImage(c, -w / 2, -h / 2, w, h);
  g.restore();
}

// Dönen tırpan: kendi ekseninde hızla döner, arkasında soluk savrulma izi. size: çarpışma yarıçapı.
export function drawScythe(x, y, a, size, kind) {
  const c = scytheSprite(kind),
    k = (size * 2.3) / 16,
    spin = a * 3;
  g.save();
  g.globalAlpha = 0.28;
  g.strokeStyle = kind === 'steel' ? '#c8dcff' : '#ff6060';
  g.lineWidth = Math.max(2, size * 0.5);
  g.beginPath();
  g.arc(x, y, size * 1.05, spin - 1.9, spin - 0.2); // savrulma yayı
  g.stroke();
  g.restore();
  blitC(c, x, y, k, spin);
}

// Büyü küresi (asa saldırısı, asa yörüngesi, düşman mermileri). size: yarıçap.
export function drawOrb(x, y, size, col) {
  const R = size >= 6 ? 5 : size >= 4 ? 4 : 3,
    k = (size * 2.2) / (R * 2 + 3);
  blitC(glowSprite(col), x, y, (size * 4.2) / 32, 0);
  blitC(orbSprite(col, R), x, y, k, 0);
}

const VECTOR = new Set(['arrow', 'fire', 'dagger', 'blade', 'crescent', 'glob']);
// Uzun mermiler: yönüne döndürülür. true → çizildi.
export function drawPixelProj(pr) {
  const s = pr.size || 4,
    a = Math.atan2(pr.vy, pr.vx),
    col = pr.col || '#ffffff';
  switch (pr.shape) {
    case 'shard':
      blitC(shardSprite(col), pr.x, pr.y, (s * 5.2) / 17, a);
      return true;
    case 'bolt':
      blitC(glowSprite(col), pr.x, pr.y, (s * 5) / 32, 0, 0.8);
      blitC(boltSprite(col), pr.x, pr.y, (s * 6) / 18, a);
      return true;
    case 'petal':
      blitC(petalSprite(col), pr.x, pr.y, (s * 4.4) / 11, a + Math.sin((pr.age || 0) * 14) * 0.5);
      return true;
  }
  if (VECTOR.has(pr.shape)) return false; // sprite'ı yüklenmemiş ok/ateş/bıçak: eski vektör çizim
  drawOrb(pr.x, pr.y, s, col); // küre ve şekilsiz (düşman) mermiler
  return true;
}
