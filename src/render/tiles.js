// Karo zemin + dekor sprite'ları (CC0: Kenney Tiny Town / Tiny Dungeon, 0x72 zemin ve atlası).
// Harita bir kez, karo başına 16 piksel olacak şekilde dekor önbelleğine çizilir (decor.js, ölçek 0.5:
// 1 karo pikseli = 2 dünya birimi, karakter sprite'larıyla aynı piksel yoğunluğu).
// Karolar parlak paletli; harita temasının "multiply" tonuyla koyu fantastik görünüme çekilir.
import { atlasFrame, atlasImage } from './sprites.js';

const SHEETS = {
  town: 'assets/vendor/kenney-tiny-town/tilemap_packed.png', // 12 sütun
  dungeon: 'assets/vendor/kenney-tiny-dungeon/tilemap_packed.png', // 12 sütun
  floor: 'assets/vendor/0x72/atlas_floor-16x16.png', // 7 sütun
};
const COLS = { town: 12, dungeon: 12, floor: 7 };
const img = {};
let started = false,
  loaded = 0;

export function loadTiles() {
  if (started || typeof Image === 'undefined') return;
  started = true;
  for (const [k, src] of Object.entries(SHEETS)) {
    const i = new Image();
    i.onload = () => {
      img[k] = i;
      loaded++;
    };
    i.onerror = () => console.warn('Karo seti yüklenemedi:', src);
    i.src = src;
  }
}
// Tek karo kaynağı (harita objeleri için): {img, sx, sy} ya da null.
export const sheetTile = (sheet, i) =>
  img[sheet] ? { img: img[sheet], sx: (i % COLS[sheet]) * 16, sy: Math.floor(i / COLS[sheet]) * 16 } : null;

// Zemin çizilebilir mi? (dekor önbelleği bu değişince yeniden kurulur)
export const tilesReady = () => loaded === 3 && !!atlasImage();

// Harita temaları. ground: [karo, ağırlık] listesi; patch: 3x3 kenarlı yama karoları (sol-üst köşeden satır satır);
// props: [çizici, ağırlık]; tint: multiply rengi; glow: tonlamadan sonra çizilen parıltı rengi.
const T = (sheet, i) => ({ sheet, i }); // tek karo
const B = (sheet, i, w, h) => ({ sheet, i, w, h }); // w×h karoluk blok (sol-üst karo i)
const A = (name) => ({ atlas: name }); // 0x72 atlas sprite'ı
const THEMES = {
  forest: {
    ground: [[T('town', 0), 10], [T('town', 1), 3], [T('town', 2), 0.6]],
    patch: { sheet: 'town', rows: [[12, 13, 14], [24, 25, 26], [36, 37, 38]], chance: 0.3 },
    props: [[B('town', 6, 3, 3), 3], [T('town', 16), 3], [T('town', 28), 3], [T('town', 4), 2], [T('town', 5), 3], [T('town', 29), 1.5], [T('town', 17), 1]],
    tint: '#33473f',
    glow: '#9bffd0',
  },
  desert: {
    ground: [[T('dungeon', 48), 10], [T('dungeon', 49), 3], [T('dungeon', 53), 1]],
    props: [[B('town', 9, 3, 3), 2], [T('town', 15), 2], [T('town', 27), 2], [T('dungeon', 65), 1.5], [T('dungeon', 64), 1], [A('skull'), 3], [T('town', 10), 1.5]],
    tint: '#6e4038',
    glow: '#ffb070',
  },
  void: {
    ground: [[T('floor', 0), 8], [T('floor', 8), 6], [T('floor', 1), 1], [T('floor', 2), 1], [T('floor', 7), 1], [T('floor', 9), 1], [T('floor', 14), 0.6], [T('floor', 15), 0.6]],
    props: [[A('column'), 2], [A('skull'), 2], [T('dungeon', 65), 1], [A('crate'), 1]],
    tint: '#6a5ab0',
    glow: '#b08aff',
    crystals: true,
  },
};

const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pickW = (list, r) => {
  let tot = 0;
  for (const [, w] of list) tot += w;
  r *= tot;
  for (const [v, w] of list) if ((r -= w) < 0) return v;
  return list[0][0];
};

function tile(c, sheet, i, x, y, w = 1, h = 1) {
  const n = COLS[sheet];
  c.drawImage(img[sheet], (i % n) * 16, Math.floor(i / n) * 16, 16 * w, 16 * h, x, y, 16 * w, 16 * h);
}

function prop(c, p, x, y) {
  // (x, y): dekorun ayak noktası (alt-orta)
  if (p.atlas) {
    const f = atlasFrame(p.atlas);
    if (f) c.drawImage(atlasImage(), f[0], f[1], f[2], f[3], Math.round(x - f[2] / 2), Math.round(y - f[3]), f[2], f[3]);
  } else {
    const w = p.w || 1,
      h = p.h || 1;
    tile(c, p.sheet, p.i, Math.round(x - 8 * w), Math.round(y - 16 * h), w, h);
  }
}

// c: önbellek context'i (kimlik dönüşümlü), cw×ch: önbellek piksel boyutu. Tema bilinmiyorsa false.
export function drawTiledMap(c, decor, cw, ch, density) {
  const th = THEMES[decor];
  if (!th) return false;
  c.imageSmoothingEnabled = false;
  const cols = Math.ceil(cw / 16),
    rows = Math.ceil(ch / 16);
  // 1) zemin
  for (let ty = 0; ty < rows; ty++)
    for (let tx = 0; tx < cols; tx++) {
      const t = pickW(th.ground, hash(tx * 3 + 1, ty * 7 + 2));
      tile(c, t.sheet, t.i, tx * 16, ty * 16);
    }
  // 2) yamalar (toprak/kum lekeleri): 8x8 karoluk bloklarda olasılıkla, blok içinde rastgele konumda
  // 3..6 karoluk kenarlı dikdörtgenler
  if (th.patch)
    for (let by = 0; by < rows; by += 8)
      for (let bx = 0; bx < cols; bx += 8) {
        if (hash(bx + 11, by + 5) > th.patch.chance) continue;
        const pw = 3 + Math.floor(hash(bx, by + 1) * 4),
          ph = 3 + Math.floor(hash(bx + 2, by) * 3),
          tx = bx + Math.floor(hash(bx + 9, by + 2) * (8 - pw)),
          ty = by + Math.floor(hash(bx + 1, by + 9) * (8 - ph));
        for (let y = 0; y < ph; y++)
          for (let x = 0; x < pw; x++) {
            const r = th.patch.rows[y === 0 ? 0 : y === ph - 1 ? 2 : 1],
              i = r[x === 0 ? 0 : x === pw - 1 ? 2 : 1];
            tile(c, th.patch.sheet, i, (tx + x) * 16, (ty + y) * 16);
          }
      }
  // 3) dekor: eski vektör dekorla aynı hücre düzeni (85 px = 170 dünya birimi), hücre başına bir obje,
  // kümeler halinde 1-3 kopya
  const S = 85,
    glows = [];
  for (let cy = 0; cy * S < ch; cy++)
    for (let cx = 0; cx * S < cw; cx++) {
      if (hash(cx, cy) > density) continue;
      const n = 1 + Math.floor(hash(cx + 3, cy + 8) * 2.4);
      for (let k = 0; k < n; k++) {
        const x = cx * S + hash(cy + k * 13, cx) * S,
          y = cy * S + hash(cx + 7 + k, cy + 3) * S;
        prop(c, pickW(th.props, hash(cx + 5 + k * 31, cy + 5)), x, y);
        if (hash(x | 0, y | 0) > 0.82) glows.push([x + hash(y | 0, 1) * 30 - 15, y - 10 - hash(1, x | 0) * 20]);
      }
    }
  // 4) koyu fantastik ton
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = th.tint;
  c.fillRect(0, 0, cw, ch);
  c.globalCompositeOperation = 'source-over';
  // 5) boşluk kristalleri + parıltılar (tondan sonra: koyu zeminde parlasınlar)
  if (th.crystals)
    for (let cy = 0; cy * S < ch; cy++)
      for (let cx = 0; cx * S < cw; cx++) {
        if (hash(cx + 40, cy + 17) > density * 0.5) continue;
        const x = Math.round(cx * S + hash(cy, cx + 9) * S),
          y = Math.round(cy * S + hash(cx + 4, cy) * S),
          s = 0.6 + hash(cx, cy + 40) * 0.6;
        c.fillStyle = hash(cx + 1, cy + 1) > 0.5 ? '#3a2a6a' : '#2a1f55';
        c.beginPath();
        c.moveTo(x, y - 15 * s);
        c.lineTo(x + 5 * s, y);
        c.lineTo(x, y + 11 * s);
        c.lineTo(x - 5 * s, y);
        c.closePath();
        c.fill();
        c.fillStyle = '#b08aff55';
        c.fillRect(x - 1, y - 9 * s, 2, 9 * s);
      }
  c.fillStyle = th.glow;
  for (const [x, y] of glows) {
    c.globalAlpha = 0.25;
    c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    c.globalAlpha = 0.8;
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  c.globalAlpha = 1;
  return true;
}
