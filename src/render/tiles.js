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
    // harita dışı: girilemeyen sık orman
    edge: { props: [[T('town', 4), 4], [T('town', 16), 4], [T('town', 28), 4], [T('town', 5), 2], [B('town', 6, 3, 3), 1.2], [T('town', 3), 0.5], [T('town', 29), 0.4]], gap: 10, dark: 0.4 },
  },
  desert: {
    ground: [[T('dungeon', 48), 10], [T('dungeon', 49), 3], [T('dungeon', 53), 1]],
    props: [[B('town', 9, 3, 3), 2], [T('town', 15), 2], [T('town', 27), 2], [T('dungeon', 65), 1.5], [T('dungeon', 64), 1], [A('skull'), 3], [T('town', 10), 1.5]],
    tint: '#6e4038',
    glow: '#ffb070',
    // harita dışı: kaya ve moloz yığınları, kuru çalılar
    edge: { rocks: '#b0703e', props: [[T('town', 15), 2], [T('town', 27), 2], [A('skull'), 1.5], [T('dungeon', 65), 0.6]], gap: 34, dark: 0.38 },
  },
  void: {
    ground: [[T('floor', 0), 8], [T('floor', 8), 6], [T('floor', 1), 1], [T('floor', 2), 1], [T('floor', 7), 1], [T('floor', 9), 1], [T('floor', 14), 0.6], [T('floor', 15), 0.6]],
    props: [[A('column'), 2], [A('skull'), 2], [T('dungeon', 65), 1], [A('crate'), 1]],
    tint: '#6a5ab0',
    glow: '#b08aff',
    crystals: true,
    edge: { abyss: true }, // harita dışı: dipsiz boşluk (yıldızlar ve süzülen kristaller)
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
// play: oynanabilir alan {x0,y0,x1,y1} (önbellek pikseli); dışı haritaya özel manzarayla doldurulur.
export function drawTiledMap(c, decor, cw, ch, density, play = { x0: 0, y0: 0, x1: cw, y1: ch }) {
  const inPlay = (x, y, pad = 0) => x >= play.x0 + pad && x <= play.x1 - pad && y >= play.y0 + pad && y <= play.y1 - pad;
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
        if (hash(bx + 11, by + 5) > th.patch.chance || !inPlay(bx * 16, by * 16) || !inPlay((bx + 8) * 16, (by + 8) * 16)) continue;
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
      if (hash(cx, cy) > density || !inPlay(cx * S, cy * S, 6) || !inPlay((cx + 1) * S, (cy + 1) * S, 6)) continue;
      const n = 1 + Math.floor(hash(cx + 3, cy + 8) * 2.4);
      for (let k = 0; k < n; k++) {
        const x = cx * S + hash(cy + k * 13, cx) * S,
          y = cy * S + hash(cx + 7 + k, cy + 3) * S;
        prop(c, pickW(th.props, hash(cx + 5 + k * 31, cy + 5)), x, y);
        if (hash(x | 0, y | 0) > 0.82) glows.push([x + hash(y | 0, 1) * 30 - 15, y - 10 - hash(1, x | 0) * 20]);
      }
    }
  // 3b) harita dışı manzara: sık dekor (ayak noktasına göre sıralı, öndeki arkadakini örter)
  const ed = th.edge;
  if (ed && ed.rocks) drawBoulders(c, ed.rocks, cw, ch, inPlay);
  if (ed && ed.props) {
    const L = [],
      G = ed.gap;
    for (let y = 0; y < ch + 24; y += G)
      for (let x = 0; x < cw + 16; x += G) {
        const jx = x + (hash(x, y + 1) - 0.5) * G * 1.4,
          jy = y + (hash(x + 2, y) - 0.5) * G * 1.4;
        if (inPlay(jx, jy, -3)) continue; // oynanabilir alanın dışı (sınırın hemen dibinden başlar)
        L.push([jx, jy, pickW(ed.props, hash(x + 9, y + 4))]);
      }
    L.sort((a, b) => a[1] - b[1]);
    for (const [x, y, pr] of L) prop(c, pr, x, y);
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
  drawOutside(c, th, cw, ch, play, density);
  return true;
}

// Kayalık: iç içe geçmiş iri kayalar (çöl dışı). Piksel elipsler, sol üstten ışık, koyu kontur.
function drawBoulders(c, col, cw, ch, inPlay) {
  const n = parseInt(col.slice(1), 16),
    base = [(n >> 16) & 255, (n >> 8) & 255, n & 255],
    sh = (k) => 'rgb(' + base.map((v) => Math.min(255, Math.round(v * k))).join(',') + ')',
    L = [];
  for (let y = 0; y < ch + 20; y += 13)
    for (let x = 0; x < cw + 20; x += 15) {
      const jx = Math.round(x + (hash(x + 3, y) - 0.5) * 14),
        jy = Math.round(y + (hash(x, y + 3) - 0.5) * 12);
      if (inPlay(jx, jy, -6) || hash(x + 8, y + 8) > 0.8) continue;
      L.push([jx, jy, 5 + Math.floor(hash(x + 1, y + 2) * 6), hash(x + 4, y + 6)]);
    }
  L.sort((a, b) => a[1] - b[1]);
  const ell = (x, y, rx, ry) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  };
  for (const [x, y, r, k] of L) {
    const ry = r * (0.7 + k * 0.2);
    c.fillStyle = '#1a1220';
    ell(x, y, r + 1, ry + 1);
    c.fillStyle = sh(0.55);
    ell(x, y, r, ry);
    c.fillStyle = sh(0.85);
    ell(x - r * 0.15, y - ry * 0.2, r * 0.8, ry * 0.7);
    c.fillStyle = sh(1.08);
    ell(x - r * 0.35, y - ry * 0.45, r * 0.35, ry * 0.25);
  }
}

// Harita dışı: karartma (girilemez olduğu belli olsun) + sınırda yumuşak gölge; boşlukta dipsiz uçurum.
function drawOutside(c, th, cw, ch, play) {
  const ed = th.edge || {},
    rects = [
      [0, 0, cw, play.y0],
      [0, play.y1, cw, ch - play.y1],
      [0, play.y0, play.x0, play.y1 - play.y0],
      [play.x1, play.y0, cw - play.x1, play.y1 - play.y0],
    ];
  if (ed.abyss) {
    c.fillStyle = '#06040d';
    for (const r of rects) c.fillRect(...r);
    // mor bulutsu lekeleri (yalnız dışarıda)
    c.save();
    c.beginPath();
    for (const r of rects) c.rect(...r);
    c.clip();
    for (let y = 0; y < ch; y += 160)
      for (let x = 0; x < cw; x += 160) {
        if (hash(x + 13, y + 29) > 0.55) continue;
        const nx = x + hash(x, y + 13) * 160,
          ny = y + hash(x + 13, y) * 160,
          rr = 60 + hash(x + 5, y + 5) * 110,
          gr = c.createRadialGradient(nx, ny, 0, nx, ny, rr);
        gr.addColorStop(0, hash(x, y) > 0.5 ? 'rgba(120,70,220,0.22)' : 'rgba(70,40,160,0.2)');
        gr.addColorStop(1, 'rgba(40,20,90,0)');
        c.fillStyle = gr;
        c.fillRect(nx - rr, ny - rr, rr * 2, rr * 2);
      }
    c.restore();
    // yıldızlar
    for (let y = 0; y < ch; y += 9)
      for (let x = 0; x < cw; x += 9) {
        if (x >= play.x0 - 2 && x <= play.x1 + 2 && y >= play.y0 - 2 && y <= play.y1 + 2) continue;
        const h = hash(x + 77, y + 31);
        if (h > 0.09) continue;
        const sx = x + Math.floor(hash(x, y + 5) * 9),
          sy = y + Math.floor(hash(x + 5, y) * 9);
        c.fillStyle = h < 0.015 ? '#f0e6ff' : h < 0.04 ? '#c0a0ff' : '#7060a8';
        c.fillRect(sx, sy, h < 0.008 ? 2 : 1, h < 0.008 ? 2 : 1);
      }
    // süzülen kaya parçaları ve kristaller
    for (let y = 0; y < ch; y += 46)
      for (let x = 0; x < cw; x += 46) {
        const jx = Math.round(x + hash(x, y + 9) * 40),
          jy = Math.round(y + hash(x + 9, y) * 40);
        if (jx > play.x0 - 30 && jx < play.x1 + 30 && jy > play.y0 - 30 && jy < play.y1 + 30) continue;
        if (hash(x + 3, y + 3) > 0.4) continue;
        const s = 0.6 + hash(x + 1, y + 7) * 1.1;
        c.fillStyle = '#2a2244';
        c.beginPath();
        c.moveTo(jx - 9 * s, jy);
        c.lineTo(jx + 9 * s, jy);
        c.lineTo(jx + 3 * s, jy + 8 * s);
        c.lineTo(jx - 4 * s, jy + 6 * s);
        c.closePath();
        c.fill();
        c.fillStyle = hash(x, y) > 0.5 ? '#6a4ab8' : '#4a3490';
        c.beginPath();
        c.moveTo(jx, jy - 12 * s);
        c.lineTo(jx + 4 * s, jy);
        c.lineTo(jx - 4 * s, jy);
        c.closePath();
        c.fill();
        c.fillStyle = '#d0b0ffaa';
        c.fillRect(jx, jy - 9 * s, 1, 8 * s);
      }
    // sınır: uçurum kenarı (zemin kırık kenarı + mor parıltı)
    c.fillStyle = '#b08aff33';
    c.fillRect(play.x0 - 3, play.y0 - 3, play.x1 - play.x0 + 6, 3);
    c.fillRect(play.x0 - 3, play.y1, play.x1 - play.x0 + 6, 3);
    c.fillRect(play.x0 - 3, play.y0, 3, play.y1 - play.y0);
    c.fillRect(play.x1, play.y0, 3, play.y1 - play.y0);
    c.fillStyle = '#120c22';
    c.fillRect(play.x0, play.y1, play.x1 - play.x0, 6); // kayalık alt kenar (derinlik)
    return;
  }
  c.fillStyle = 'rgba(0,0,0,' + (ed.dark ?? 0.4) + ')';
  for (const r of rects) c.fillRect(...r);
  // sınırdan dışarı doğru koyulaşan şerit
  const B = 18;
  const side = (x, y, w, h, x0, y0, x1, y1) => {
    const gr = c.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, 'rgba(0,0,0,0.35)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr;
    c.fillRect(x, y, w, h);
  };
  side(play.x0, play.y0, play.x1 - play.x0, B, 0, play.y0, 0, play.y0 + B);
  side(play.x0, play.y1 - B, play.x1 - play.x0, B, 0, play.y1, 0, play.y1 - B);
  side(play.x0, play.y0, B, play.y1 - play.y0, play.x0, 0, play.x0 + B, 0);
  side(play.x1 - B, play.y0, B, play.y1 - play.y0, play.x1, 0, play.x1 - B, 0);
}
