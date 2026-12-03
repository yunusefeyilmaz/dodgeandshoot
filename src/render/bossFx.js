// Boss görselleri (piksel stil): şok dalgaları, yetenek öncesi hazırlanma, boss/mini boss ölüm animasyonları,
// yere saplanan kılıç gibi kalıcı dünya nesneleri ve çevre görevi işaretleri.
// Hepsi pixelArt.js'deki 4 tonlu paleti kullanır; halkalar 4 birimlik ızgaraya oturan kare hücrelerden çizilir.
import { state } from '../core/state.js';
import { g, v } from './canvas.js';
import { bake, tones } from './pixelArt.js';
import { spriteOf, drawSprite } from './sprites.js';

const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const toneCss = new Map();
const T4 = (col) => {
  let t = toneCss.get(col);
  if (!t) toneCss.set(col, (t = tones(col).map(css)));
  return t;
};
const inView = (x, y, m = 40) => x > v.x - m && x < v.x + v.w + m && y > v.y - m && y < v.y + v.h + m;
const snap = (n) => Math.round(n / 4) * 4;

// Hücre kovaları: aynı tondaki kareler tek path ile doldurulur (binlerce hücre, tek fill)
const buckets = [[], [], [], []];
function cell(tone, x, y, s) {
  buckets[tone].push(snap(x) - s / 2, snap(y) - s / 2, s);
}
function flush(cols, alpha) {
  g.globalAlpha = alpha;
  for (let t = 0; t < 4; t++) {
    const b = buckets[t];
    if (!b.length) continue;
    g.fillStyle = cols[t];
    g.beginPath();
    for (let i = 0; i < b.length; i += 3) g.rect(b[i], b[i + 1], b[i + 2], b[i + 2]);
    g.fill();
    b.length = 0;
  }
  g.globalAlpha = 1;
}

// ---- ŞOK DALGASI: yerden kopan taş/enerji halkası. Hasar bandı w.r ± w.w/2 (arena.js) → çizim de tam orada.
export function drawShockwave(w) {
  const cols = T4(w.col),
    r = w.r,
    half = w.w / 2,
    S = 6, // hücre boyu
    n = Math.max(16, Math.floor((6.283 * r) / S)),
    spin = r * 0.004,
    life = Math.max(0, 1 - r / 1300);
  // kaba görünürlük: halka ekranla kesişmiyorsa çizme
  const cx = Math.max(v.x, Math.min(w.x, v.x + v.w)),
    cy = Math.max(v.y, Math.min(w.y, v.y + v.h)),
    near = Math.hypot(w.x - cx, w.y - cy),
    far = Math.max(Math.hypot(w.x - v.x, w.y - v.y), Math.hypot(w.x - v.x - v.w, w.y - v.y - v.h), Math.hypot(w.x - v.x - v.w, w.y - v.y), Math.hypot(w.x - v.x, w.y - v.y - v.h));
  if (r + half + 30 < near || r - half - 30 > far) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      ca = Math.cos(a),
      sa = Math.sin(a),
      px = w.x + ca * r,
      py = w.y + sa * r;
    if (!inView(px, py, half + 30)) continue;
    const h = hash(i, Math.floor(w.x)),
      jag = (h - 0.5) * 6; // kırık kenar
    // dış kenar koyu, taç açık, iç taraf taban + soluk iz
    cell(3, px + ca * (half - 2 + jag), py + sa * (half - 2 + jag), S);
    cell(2, px + ca * half * 0.45, py + sa * half * 0.45, S);
    cell(h > 0.82 ? 0 : 1, px, py, S);
    cell(2, px - ca * half * 0.45, py - sa * half * 0.45, S);
    if (h > 0.35) cell(3, px - ca * (half - 3), py - sa * (half - 3), S - 2);
    // önden fırlayan moloz: halkanın önünde zıplayan küçük taşlar
    if (h > 0.72) {
      const hop = Math.abs(Math.sin(r * 0.05 + i)) * 10,
        d = half + 8 + ((r * 0.6 + i * 13) % 16);
      cell(h > 0.9 ? 1 : 3, px + ca * d, py + sa * d - hop, 4);
    }
    // arkada kalan çatlak izi (zemin yarığı)
    if (hash(i + 7, Math.floor(r / 40)) > 0.86) {
      const d = half + 10 + h * 18;
      cell(3, px - ca * d, py - sa * d, 4);
      cell(3, px - ca * (d + 5) + sa * 3, py - sa * (d + 5) - ca * 3, 4);
    }
  }
  flush(cols, (0.45 + 0.5 * life) * (w.hit ? 0.55 : 1));
  // çıkış anı: merkezde yer yarılması parlaması
  if (r < 90) {
    g.globalAlpha = (1 - r / 90) * 0.7;
    g.fillStyle = cols[0];
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + spin;
      g.fillRect(snap(w.x + Math.cos(a) * r * 0.6) - 3, snap(w.y + Math.sin(a) * r * 0.6) - 3, 6, 6);
    }
    g.globalAlpha = 1;
  }
}

// ---- BOSSA ÖZEL HAZIRLANMA GÖRÜNÜMLERİ: her boss güç toplarken kendi temasına göre farklı görünür.
// (e, k: 0→1 dolum, now: sn, fy: ayak hizası, cols: bossun 4 tonu). Kendi renkleriyle çizenler flush'ı kendisi çağırır.
const CAST_BY_ID = {
  shadowWarden: 'shadow', hulud: 'sand', bloodPriest: 'blood', nel: 'cero', don: 'stone', peshce: 'venom',
  kaboom: 'fuse', itsugo: 'blade', windLord: 'wind', vesper: 'moon', venomQueen: 'venom', kronos: 'clock',
  iceDragon: 'frost', fireLord: 'flame', raiden: 'bolt', crimsonGolem: 'stone', ironTitan: 'gear', nefer: 'sand',
  magmor: 'flame', ancientSpirit: 'halo', garu: 'ki', itachi: 'sharingan', kakashi: 'bolt', pain: 'gravity',
  kenpachi: 'reiatsu', byakuro: 'petals', ulkiora: 'wings', grimmjow: 'cero', aizen: 'mirror', frieza: 'orb', sukuna: 'domain',
};
// tek renkli stillerin sabit rengi (yoksa bossun rengi)
const CAST_COL = { shadow: '#6a2aa8', blood: '#d0203a', flame: '#ff7a2a', frost: '#9fe4ff', sand: '#d8b060', halo: '#ffd84f', reiatsu: '#ffe066', petals: '#ffb0d0', bolt: '#ffe066', fuse: '#ffb030', venom: '#7bd94a' };
const fl = (col, a) => flush(T4(col), a);
const CAST = {
  // kara dokunaçlar ayak altından kıvrılarak yükselir
  shadow(e, k, now, fy) {
    for (let i = 0; i < 7; i++) {
      const bx = e.x + (i - 3) * e.r * 0.45,
        h = e.r * (0.8 + k * 1.6) * (0.7 + 0.3 * Math.sin(i * 1.7 + now * 3));
      for (let s = 0; s < h; s += 5) cell(s > h - 6 ? 1 : 3 - (s / h > 0.5 ? 1 : 0), bx + Math.sin(s * 0.08 + now * 5 + i) * 6, fy - s, 5);
    }
  },
  // yukarıdan damlayan kan, yerde dönen kan mührü (beşgen)
  blood(e, k, now, fy) {
    const R = e.r * 2.2;
    for (let j = 0; j < 5; j++) {
      const a1 = now * 0.8 + (j * 6.283) / 5,
        a2 = now * 0.8 + ((j + 2) * 6.283) / 5;
      for (let t = 0; t <= 1; t += 0.08) cell(2, e.x + (Math.cos(a1) * (1 - t) + Math.cos(a2) * t) * R, fy + (Math.sin(a1) * (1 - t) + Math.sin(a2) * t) * R * 0.45, 4);
    }
    for (let i = 0; i < 8; i++) {
      const ph = (now * 1.6 + i / 8) % 1;
      cell(ph > 0.8 ? 0 : 1, e.x + Math.sin(i * 3.1) * e.r * 1.6, e.y - e.r * 2.6 + ph * e.r * 2.6, 5);
    }
  },
  // gövdeden yükselen alev dilleri
  flame(e, k, now, fy) {
    for (let i = 0; i < 16; i++) {
      const ph = (now * 2 + i / 16) % 1,
        x = e.x + Math.sin(i * 2.3) * e.r * (1.2 - ph * 0.6) + Math.sin(now * 9 + i) * 4,
        y = fy - ph * e.r * (2.2 + k * 1.6);
      cell(ph < 0.3 ? 3 : ph < 0.6 ? 2 : ph < 0.85 ? 1 : 0, x, y, ph < 0.5 ? 7 : 5);
    }
  },
  // fitil kıvılcımı başının üstünde, tik-tak halkası
  fuse(e, k, now) {
    const x = e.x,
      y = e.y - e.r * 1.5;
    for (let i = 0; i < 10; i++) {
      const a = i * 0.63 + now * 12;
      cell(i % 3 ? 1 : 0, x + Math.cos(a) * (4 + (i % 4) * 3), y + Math.sin(a) * (4 + (i % 4) * 3), 4);
    }
    if (Math.floor(now * (4 + k * 10)) % 2) for (let i = 0; i < 20; i++) cell(2, e.x + Math.cos(i * 0.314) * e.r * 1.8, e.y + Math.sin(i * 0.314) * e.r * 1.8, 4);
  },
  // kılıç parıltısı: gövdeyi dikey kesen ışık çizgisi + çapraz pırıltılar
  blade(e, k, now, fy, cols) {
    const sx = e.x + Math.sin(now * 3) * e.r;
    for (let y = fy - e.r * 2.4; y < fy; y += 5) cell(1, sx, y, 3);
    const g2 = 6 + k * 10,
      x = e.x + e.r * 0.8,
      y = e.y - e.r;
    for (let d = -g2; d <= g2; d += 4) {
      cell(0, x + d, y, 4);
      cell(0, x, y + d, 4);
    }
    fl('#e8f0ff', 0.8);
    void cols;
  },
  // yükselen rüzgar sarmalı
  wind(e, k, now, fy) {
    for (let i = 0; i < 30; i++) {
      const t = i / 30,
        a = t * 12 + now * 6,
        R = e.r * (2.2 - t * 1.2);
      cell(t > 0.7 ? 0 : 1, e.x + Math.cos(a) * R, fy - t * e.r * 3 + Math.sin(a) * R * 0.3, 4);
    }
  },
  // başının üstünde büyüyen hilal ay
  moon(e, k, now) {
    const cx = e.x,
      cy = e.y - e.r * 2,
      R = 8 + k * 12;
    for (let a = -1.8; a <= 1.8; a += 0.18) {
      cell(0, cx + Math.cos(a + Math.PI) * R, cy + Math.sin(a + Math.PI) * R, 5);
      cell(1, cx + Math.cos(a + Math.PI) * (R - 5), cy + Math.sin(a + Math.PI) * (R - 5), 4);
    }
    for (let i = 0; i < 6; i++) {
      const a = now * 2 + i;
      cell(2, cx + Math.cos(a) * e.r * 1.8, cy + Math.sin(a * 1.3) * e.r * 0.8, 4);
    }
  },
  // yerden kaynayan zehir baloncukları
  venom(e, k, now, fy) {
    for (let i = 0; i < 14; i++) {
      const ph = (now * 0.9 + i / 14) % 1,
        x = e.x + Math.sin(i * 4.1) * e.r * 1.7,
        y = fy - ph * e.r * 2;
      cell(ph > 0.85 ? 0 : 2, x, y, ph > 0.85 ? 7 : 4 + (i % 3));
    }
  },
  // dönen saat kadranı ve iki kol
  clock(e, k, now, fy) {
    const R = e.r * 2.1,
      cy = fy - 4;
    for (let i = 0; i < 12; i++) cell(i % 3 ? 2 : 0, e.x + Math.cos((i * 6.283) / 12) * R, cy + Math.sin((i * 6.283) / 12) * R * 0.45, i % 3 ? 4 : 6);
    for (const [sp, L] of [[6, 0.9], [-1.5, 0.6]]) {
      const a = now * sp;
      for (let t = 0; t < L; t += 0.1) cell(1, e.x + Math.cos(a) * R * t, cy + Math.sin(a) * R * t * 0.45, 4);
    }
  },
  // içeri süzülen buz kristalleri (elmas)
  frost(e, k, now) {
    for (let i = 0; i < 10; i++) {
      const ph = (now * 1.2 + i / 10) % 1,
        a = i * 0.628 + now * 0.5,
        d = e.r * (0.8 + 2.4 * (1 - ph)),
        x = e.x + Math.cos(a) * d,
        y = e.y + Math.sin(a) * d * 0.7;
      cell(0, x, y - 4, 3);
      cell(1, x - 3, y, 3);
      cell(1, x + 3, y, 3);
      cell(2, x, y + 4, 3);
    }
  },
  // çevresinde çatırdayan kırık şimşekler
  bolt(e, k, now) {
    const seed = Math.floor(now * 14);
    for (let b = 0; b < 3; b++) {
      let a = hash(seed, b) * 6.283,
        x = e.x + Math.cos(a) * e.r * 0.6,
        y = e.y + Math.sin(a) * e.r * 0.6;
      for (let s = 0; s < 6; s++) {
        a += (hash(seed + s, b + 9) - 0.5) * 1.6;
        x += Math.cos(a) * 9;
        y += Math.sin(a) * 9;
        cell(s % 2 ? 0 : 1, x, y, 4);
      }
    }
    void k;
  },
  // havada dönen kayalar
  stone(e, k, now, fy) {
    for (let i = 0; i < 6; i++) {
      const a = now * 1.5 + i * 1.05,
        lift = k * e.r * 1.2 + Math.sin(now * 3 + i) * 4,
        x = e.x + Math.cos(a) * e.r * 1.8,
        y = fy - lift + Math.sin(a) * e.r * 0.6;
      cell(2, x, y, 8);
      cell(1, x - 2, y - 2, 4);
    }
  },
  // dönen dişli halkası (Titan)
  gear(e, k, now, fy) {
    const R = e.r * 1.9;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283 + now * 2.5,
        tooth = i % 3 === 0 ? 6 : 0;
      cell(i % 3 === 0 ? 1 : 2, e.x + Math.cos(a) * (R + tooth), fy - 6 + Math.sin(a) * (R + tooth) * 0.45, 5);
    }
    void k;
  },
  // alçak kum girdabı
  sand(e, k, now, fy) {
    for (let i = 0; i < 26; i++) {
      const t = i / 26,
        a = t * 18 - now * 5,
        R = e.r * (0.6 + t * 1.8);
      cell(t > 0.8 ? 3 : t > 0.4 ? 2 : 1, e.x + Math.cos(a) * R, fy + Math.sin(a) * R * 0.4 - (1 - t) * 6, 4);
    }
    void k;
  },
  // başının üstünde altın hale + aşağı inen ışın
  halo(e, k, now) {
    const cy = e.y - e.r * 1.9;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283 + now;
      cell(i % 2 ? 0 : 1, e.x + Math.cos(a) * e.r * 0.9, cy + Math.sin(a) * e.r * 0.3, 4);
    }
    for (let y = cy; y < e.y + e.r; y += 6) if (hash(Math.floor(y), Math.floor(now * 10)) > 0.4) cell(1, e.x + (hash(Math.floor(y), 3) - 0.5) * e.r * 1.5, y, 3);
    void k;
  },
  // ki aurası: gövde çevresinde yukarı tutuşan ince alev çizgisi (bossun renginde)
  ki(e, k, now, fy) {
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.283,
        ph = (now * 2.5 + hash(i, 1)) % 1,
        x = e.x + Math.cos(a) * e.r * 1.25,
        y = e.y + Math.sin(a) * e.r * 1.1 - ph * e.r * 1.2;
      cell(ph > 0.6 ? 0 : 1, x, y, 4);
    }
    void k;
    void fy;
  },
  // başının üstünde dönen üç tomoe (kırmızı göz)
  sharingan(e, k, now) {
    const cx = e.x,
      cy = e.y - e.r * 2,
      R = 10 + k * 6;
    for (let i = 0; i < 16; i++) cell(2, cx + Math.cos((i / 16) * 6.283) * (R + 5), cy + Math.sin((i / 16) * 6.283) * (R + 5), 3);
    fl('#c01030', 0.95);
    for (let j = 0; j < 3; j++) {
      const a = now * (3 + k * 6) + (j * 6.283) / 3;
      cell(3, cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6);
      cell(3, cx + Math.cos(a - 0.35) * (R + 3), cy + Math.sin(a - 0.35) * (R + 3), 3);
    }
    cell(3, cx, cy, 5);
    fl('#100008', 0.95);
  },
  // dışa yayılan yerçekimi halkaları + yükselen molozlar
  gravity(e, k, now, fy) {
    for (let r = 0; r < 3; r++) {
      const ph = (now * 0.8 + r / 3) % 1,
        R = e.r * (0.8 + ph * 2.6);
      for (let i = 0; i < 24; i++) if ((i + r) % 2) cell(ph > 0.7 ? 3 : 2, e.x + Math.cos((i / 24) * 6.283) * R, fy + Math.sin((i / 24) * 6.283) * R * 0.45, 4);
    }
    for (let i = 0; i < 6; i++) {
      const ph = (now * 0.6 + i / 6) % 1;
      cell(1, e.x + Math.sin(i * 2.7) * e.r * 2, fy - ph * e.r * 3, 6);
    }
    void k;
  },
  // gökyüzüne çıkan sarı ruhani baskı sütunu
  reiatsu(e, k, now, fy) {
    const w = e.r * (0.9 + k * 0.6);
    for (let y = fy; y > fy - e.r * 6; y -= 6)
      for (const s of [-1, 1]) cell(hash(Math.floor(y), Math.floor(now * 12)) > 0.5 ? 0 : 1, e.x + s * w * (0.8 + 0.2 * Math.sin(y * 0.1 + now * 8)), y, 5);
  },
  // sarmal çizen kiraz yaprakları
  petals(e, k, now) {
    for (let i = 0; i < 24; i++) {
      const t = (i / 24 + now * 0.4) % 1,
        a = t * 14 + now * 2,
        R = e.r * (0.5 + t * 2.2);
      cell(i % 4 ? 1 : 0, e.x + Math.cos(a) * R, e.y - e.r * 0.4 + Math.sin(a) * R * 0.6, 4);
    }
    void k;
  },
  // sırtında açılan kara kanatlar
  wings(e, k, now) {
    const sp = e.r * (1 + k * 1.6),
      flap = Math.sin(now * 6) * 4;
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        for (let j = 0; j < 4; j++) cell(j ? 3 : 2, e.x + s * (e.r * 0.4 + t * sp), e.y - e.r * 0.8 - Math.sin(t * 3) * e.r * 0.6 + j * 6 + flap * t, 5);
      }
    fl('#1a1a24', 0.95);
    for (const s of [-1, 1]) cell(1, e.x + s * 6, e.y - e.r * 0.6, 4);
    fl('#37f08a', 0.9);
  },
  // önünde toplanan cero küresi (ağız/el hizasında)
  cero(e, k, now, fy, cols) {
    const x = e.x + Math.cos(e.face || 0) * e.r * 1.2,
      y = e.y - e.r * 0.3,
      R = 4 + k * 12;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283 + now * 4;
      cell(1, x + Math.cos(a) * R, y + Math.sin(a) * R, 4);
    }
    cell(0, x, y, Math.max(4, R * 0.8));
    for (let i = 0; i < 6; i++) {
      const ph = (now * 2 + i / 6) % 1,
        a = i * 1.05;
      cell(2, x + Math.cos(a) * R * 3 * (1 - ph), y + Math.sin(a) * R * 3 * (1 - ph), 3);
    }
    void fy;
    void cols;
  },
  // etrafında dönen ayna kırıkları (yanılsama)
  mirror(e, k, now) {
    for (let i = 0; i < 8; i++) {
      const a = now * 1.2 + (i * 6.283) / 8,
        R = e.r * (1.6 + 0.3 * Math.sin(now * 3 + i)),
        x = e.x + Math.cos(a) * R,
        y = e.y - e.r * 0.4 + Math.sin(a) * R * 0.6,
        f = Math.floor(now * 8 + i) % 3 === 0;
      cell(f ? 0 : 1, x, y, 6);
      cell(2, x + 3, y + 3, 3);
    }
    void k;
  },
  // parmak ucunda büyüyen ölüm küresi
  orb(e, k, now) {
    const x = e.x,
      y = e.y - e.r * 1.6 - k * 14,
      R = 3 + k * 14;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283 + now * 3;
      cell(i % 2 ? 1 : 2, x + Math.cos(a) * R, y + Math.sin(a) * R, 4);
    }
    cell(0, x, y, Math.max(4, R));
  },
  // yerde kırmızı kesik ızgarası + el işareti (mabet)
  domain(e, k, now, fy) {
    const R = e.r * 2.6;
    for (let i = -2; i <= 2; i++)
      for (let t = -1; t <= 1; t += 0.12) {
        cell(2, e.x + i * R * 0.4, fy + t * R * 0.45, 3);
        cell(2, e.x + t * R, fy + i * R * 0.18, 3);
      }
    const s = 6 + k * 8,
      x = e.x,
      y = e.y - e.r * 1.7;
    for (let d = -s; d <= s; d += 3) {
      cell(0, x + d, y + d, 3);
      cell(0, x - d, y + d, 3);
    }
    void now;
  },
};

// ---- HAZIRLANMA: boss/mini boss özel yetenek ya da saldırı öncesi güç toplar (e.chg = {t, max, col}).
// Yerde daralan rün halkası + içeri çekilen piksel kıvılcımlar + ayak altı parıltı. Gövdenin çömelmesi sprites.js'de.
export function drawCharge(e) {
  const c = e.chg;
  if (!c || !inView(e.x, e.y, 200)) return;
  const k = Math.min(1, 1 - c.t / c.max), // 0 → 1
    cols = T4(c.col || e.col),
    now = performance.now() / 1000,
    fy = e.y + e.r * 0.8,
    R = e.r * (3.2 - 1.8 * k);
  // ayak altı parıltı
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.15 + 0.3 * k;
  g.fillStyle = cols[1];
  g.beginPath();
  g.ellipse(e.x, fy, e.r * (1.4 + k), e.r * (0.55 + k * 0.3), 0, 0, 7);
  g.fill();
  g.restore();
  const st = CAST_BY_ID[e.spriteId];
  if (st && CAST[st]) CAST[st](e, k, now, fy, cols);
  else {
    // daralan rün halkası (yer düzleminde elips)
    const n = 28;
    for (let i = 0; i < n; i++) {
      if ((i + Math.floor(now * 8)) % 4 === 0) continue; // kesikli, dönen görünüm
      const a = (i / n) * 6.283 + now * 1.6;
      cell(i % 2 ? 2 : 1, e.x + Math.cos(a) * R, fy + Math.sin(a) * R * 0.45, 5);
    }
    // içeri akan kıvılcımlar
    for (let i = 0; i < 12; i++) {
      const ph = (now * 1.4 + i / 12) % 1,
        a = i * 2.39 + Math.floor(now * 1.4 + i / 12) * 1.7,
        d = e.r * (0.6 + 2.6 * (1 - ph)),
        y = e.y - e.r * 0.4 + Math.sin(a) * d * 0.6 - ph * e.r * 0.6;
      cell(ph > 0.7 ? 0 : 1, e.x + Math.cos(a) * d, y, ph > 0.7 ? 5 : 4);
    }
  }
  flush(st && CAST_COL[st] ? T4(CAST_COL[st]) : cols, 0.55 + 0.4 * k);
  // son an: parlak yıldız patlaması uyarısı
  if (k > 0.75) {
    const f = (k - 0.75) / 0.25,
      s = 4 + f * 8,
      x = snap(e.x),
      y = snap(e.y - e.r * 1.6);
    g.globalAlpha = 0.5 + 0.5 * Math.sin(now * 40);
    g.fillStyle = cols[0];
    g.fillRect(x - s, y - 2, s * 2, 4);
    g.fillRect(x - 2, y - s, 4, s * 2);
    g.globalAlpha = 1;
  }
}

// ---- KILIÇ (Itsugo): yere saplı katana. Dikey: uç aşağıda toprağa gömülü.
let swordC = null;
function swordSprite() {
  if (swordC) return swordC;
  const [gl, li, ba, dk] = tones('#d8e0f0'),
    [, hl, hb, hd] = tones('#3a2a4a'),
    wrap = tones('#c03030'),
    gold = tones('#e0b040');
  swordC = bake(9, 38, (x, y) => {
    if (y <= 1) return x >= 3 && x <= 5 ? (y === 0 && x !== 4 ? null : gold[2]) : null; // kabza başı
    if (y <= 10) {
      if (x < 3 || x > 5) return null; // sap: çapraz sargı
      return (x + y) % 3 === 0 ? wrap[1] : x === 3 ? hl : x === 5 ? hd : hb;
    }
    if (y <= 12) return x === 0 || x === 8 ? (y === 11 ? gold[3] : null) : y === 11 ? gold[1] : gold[2]; // tsuba
    if (x < 3 || x > 5) return null; // ağız
    if (x === 3) return y % 5 === 0 ? gl : li;
    if (x === 4) return y > 33 ? dk : ba;
    return dk;
  });
  return swordC;
}
// Yere saplı kılıç (state.props öğesi). y'ye göre sıralanarak varlıklarla birlikte çizilir (entities.js).
export function drawSwordProp(o) {
  const c = swordSprite(),
    k = 2,
    w = c.width * k,
    h = c.height * k,
    now = performance.now() / 1000;
  let lift = 0,
    shakeX = 0;
  if (o.pull) {
    const t = o.pull.t;
    lift = t < 0.9 ? t * t * 30 : 24 + (t - 0.9) * 260; // önce zorla çıkar, sonra havalanır
    shakeX = t < 0.9 ? Math.sin(t * 90) * 2 * (1 - t) : 0;
  }
  // toprak yarığı + gölge
  g.fillStyle = '#0007';
  g.beginPath();
  g.ellipse(o.x, o.y, 16, 5, 0, 0, 7);
  g.fill();
  g.fillStyle = '#1a1220';
  g.fillRect(snap(o.x) - 10, snap(o.y) - 1, 6, 3);
  g.fillRect(snap(o.x) + 4, snap(o.y) - 2, 8, 3);
  // ölen savaşçının ruhu: soluk, yükselen kızıl kıvılcımlar
  for (let i = 0; i < 5; i++) {
    const ph = (now * 0.5 + i / 5) % 1;
    g.globalAlpha = (1 - ph) * 0.7;
    g.fillStyle = i % 2 ? '#ff7a5a' : '#ffd0a0';
    g.fillRect(snap(o.x + Math.sin(i * 2.3 + now) * 10) - 2, snap(o.y - 20 - ph * 70) - 2, 4, 4);
  }
  g.globalAlpha = 1;
  g.save();
  g.imageSmoothingEnabled = false;
  const sink = o.pull ? 0 : 10; // uç toprağa gömülü
  g.beginPath();
  g.rect(o.x - 40, o.y - h - 200, 80, h + 200 - sink + 6 + lift); // gömülü kısım görünmez
  g.clip();
  g.drawImage(c, Math.round(o.x - w / 2 + shakeX), Math.round(o.y - h + sink - lift), w, h);
  g.restore();
  // ağızda kayan parıltı
  const gy = o.y - h * 0.45 + Math.sin(now * 1.3) * h * 0.25 - lift;
  g.globalAlpha = 0.6 + 0.4 * Math.sin(now * 3);
  g.fillStyle = '#fff';
  g.fillRect(snap(o.x) - 2, snap(gy), 4, 4);
  g.globalAlpha = 1;
  if (o.pull && o.pull.t > 0.5) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(0.6, (o.pull.t - 0.5) * 1.2);
    g.fillStyle = '#ffd0a0';
    g.beginPath();
    g.arc(o.x, o.y - h * 0.5 - lift, 30, 0, 7);
    g.fill();
    g.restore();
  }
}

// ---- ÖLÜM: boss ve mini bosslar için uzun animasyon (state.deaths öğesi, d.kind = 'boss' | 'mini' | 'itsugo').
// boss: titrer, beyaz yanıp söner, ışık sütunları yükselir, sonra parçalara ayrılıp söner.
// itsugo: diz çöker, kılıcını yere saplar; gövde kül olup savrulur, kılıç yerinde kalır (systems/boss/deathFx.js).
export function drawBigDeath(d) {
  const s = d.spriteId && spriteOf({ spriteId: d.spriteId });
  const k = 1 - d.t / d.dur, // 0 → 1
    cols = T4(d.col || '#ffffff'),
    now = performance.now() / 1000;
  const body = (alpha, qx, qy, white, dx = 0, dy = 0) => {
    const fake = { x: d.x + dx, y: d.y + dy, r: d.r, spriteId: d.spriteId, cd: {}, hurt: white ? 0.12 : 0, _flip: d.flip, _ph: 0, _deathQ: [qx, qy] };
    g.save();
    g.globalAlpha = alpha;
    if (s) drawSprite(fake, s);
    else {
      g.fillStyle = d.col;
      g.beginPath();
      g.ellipse(d.x + dx, d.y + dy, d.r * qx, d.r * qy, 0, 0, 7);
      g.fill();
    }
    g.restore();
  };
  if (d.kind === 'itsugo') {
    // 0-0.3 sendeler · 0.3-0.45 diz çöker · sonra kül olur
    const kneel = Math.min(1, Math.max(0, (k - 0.2) / 0.25)),
      fade = Math.max(0, (k - 0.45) / 0.55),
      sway = k < 0.3 ? Math.sin(k * 40) * 3 * (1 - k / 0.3) : 0;
    body(1 - fade, 1 + kneel * 0.12, 1 - kneel * 0.32, k < 0.3 && Math.sin(now * 30) > 0.3, sway - (d.flip ? -1 : 1) * 0, kneel * d.r * 0.25);
    // kül: yukarı ve rüzgâr yönüne savrulan kızıl/gri pikseller
    if (fade > 0)
      for (let i = 0; i < 26; i++) {
        const ph = Math.min(1, fade * 1.4 - (i / 26) * 0.4);
        if (ph <= 0) continue;
        const x = d.x + (hash(i, 3) - 0.5) * d.r * 1.6 + ph * (40 + hash(i, 5) * 60),
          y = d.y - hash(i, 7) * d.r * 1.8 - ph * (40 + hash(i, 9) * 50);
        cell(i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3, x, y, 4);
      }
    flush(T4('#ff7a5a'), Math.max(0, 1 - fade));
    return;
  }
  const big = d.kind === 'boss',
    trem = k < 0.6 ? (Math.random() - 0.5) * (big ? 6 : 3) * (k / 0.6) : 0,
    pop = big ? 0.62 : 0.5;
  if (k < pop) {
    const flick = Math.sin(now * (20 + k * 60)) > 0.2;
    body(1, 1 + k * 0.08, 1 + k * 0.05, flick, trem, 0);
    // yükselen ışık sütunları (gövdenin içinden)
    if (big)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + now * 0.8,
          len = d.r * (1 + k * 4) * (0.6 + hash(i, 1) * 0.6);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.35 * (k / pop);
        g.fillStyle = cols[0];
        g.translate(d.x, d.y - d.r * 0.3);
        g.rotate(a);
        g.fillRect(-3, -len, 6, len);
        g.restore();
      }
  } else {
    // parçalanma: gövde sprite'ı söner, piksel parçacıkları dışarı saçılır
    const f = (k - pop) / (1 - pop);
    body(Math.max(0, 1 - f * 2.5), 1 + f * 0.4, 1 - f * 0.7, true);
    const N = big ? 48 : 22;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + hash(i, 2),
        sp = (0.5 + hash(i, 4)) * d.r * (big ? 5 : 3.2),
        x = d.x + Math.cos(a) * sp * f,
        y = d.y - d.r * 0.4 + Math.sin(a) * sp * f * 0.7 + f * f * d.r * 2; // yerçekimi
      cell(i % 4, x, y, i % 3 ? 4 : 6);
    }
    flush(cols, 1 - f);
    // genişleyen piksel halka
    const R = d.r * (1.5 + f * (big ? 7 : 4)),
      n = Math.floor((R * 6.283) / 10);
    for (let i = 0; i < n; i++) {
      if (hash(i, 11) > 0.7) continue;
      const a = (i / n) * 6.283;
      cell(i % 2 ? 0 : 1, d.x + Math.cos(a) * R, d.y + Math.sin(a) * R * 0.5, 5);
    }
    flush(cols, (1 - f) * 0.8);
  }
}

// ---- Çevre görevi işareti: hedef nesnenin üstünde zıplayan "!" ve kanal halkası
export function drawQuestMark(q) {
  if (!inView(q.x, q.y, 80)) return;
  const now = performance.now() / 1000,
    cols = T4(q.col || '#ffd84f'),
    top = q.y - (q.h || 60) - 14 + Math.sin(now * 4) * 4;
  // ünlem: 3 hücre gövde + nokta
  g.fillStyle = '#1a1220';
  g.fillRect(snap(q.x) - 5, snap(top) - 17, 10, 24);
  g.fillStyle = cols[1];
  g.fillRect(snap(q.x) - 3, snap(top) - 15, 6, 12);
  g.fillRect(snap(q.x) - 3, snap(top) + 1, 6, 4);
  // yerde kanal alanı (kesikli piksel elips)
  const R = q.r || 55,
    n = 26;
  for (let i = 0; i < n; i++) {
    if ((i + Math.floor(now * 6)) % 3 === 0) continue;
    const a = (i / n) * 6.283;
    cell(2, q.x + Math.cos(a) * R, q.cy + Math.sin(a) * R * 0.5, 4);
  }
  flush(cols, 0.7);
  if (q.t > 0) {
    // ilerleme yayı (üstte)
    const f = Math.min(1, q.t / q.need),
      m = 20;
    for (let i = 0; i < m; i++) {
      const a = -1.57 + (i / m) * 6.283;
      cell(i / m <= f ? 0 : 3, q.x + Math.cos(a) * 18, top - 34 + Math.sin(a) * 18, 5);
    }
    flush(cols, 1);
  }
}
