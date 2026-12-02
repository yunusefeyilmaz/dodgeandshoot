// Harita engellerinin piksel sprite'ları (taş, yıkık duvar, ağaç, kütük, kaktüs, sütun, kristal).
// pixelArt.js ile aynı stil: 3 ton + koyu kontur; tür+harita+varyant başına bir kez üretilir, harita tonuyla çarpılır
// (zemin karolarıyla aynı koyu fantastik görünüm). 1 sprite pikseli = 2 dünya birimi × nesne ölçeği.
import { state } from '../core/state.js';
import { g } from './canvas.js';
import { bake, tones } from './pixelArt.js';

const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// haritaya göre taş rengi ve ton (multiply)
const PAL = {
  forest: { stone: '#8a948c', moss: '#4f8a46', leaf: '#2f7a3c', bark: '#6a4630', tint: '#93a89a' },
  desert: { stone: '#c8905a', moss: null, leaf: '#5e8a3a', bark: '#7a5030', tint: '#e0b8a0' },
  void: { stone: '#6a5a9a', moss: null, leaf: '#5a4a8a', bark: '#4a3a5a', tint: '#c4b8f0', crystal: '#a070ff' },
};

// Her çizici: (P, v) → [w, h, fn(x, y)]; fn piksel rengi [r,g,b] ya da null döndürür. Ayak noktası: alt-orta.
const ART = {
  tree(P, v) {
    const [gl, li, ba, dk] = tones(P.leaf),
      [, bl, bb, bd] = tones(P.bark),
      blobs = [[15, 13, 11.5], [8, 18, 8], [22, 18, 8], [15, 6, 8], [10 + v, 10, 6]];
    return [30, 36, (x, y) => {
      const px = x + 0.5,
        py = y + 0.5;
      let inC = false;
      for (const [cx, cy, r] of blobs) if (Math.hypot(px - cx, py - cy) < r) inC = true;
      if (inC) {
        const l = px - 15 + (py - 12) * 1.2, // ışık sol üstten
          n = hash(x * 3 + v, y * 7);
        if (l < -16 && n > 0.75) return gl;
        if (l < -5) return n > 0.93 ? gl : li;
        if (l > 12 || py > 23) return dk;
        return n > 0.92 ? li : ba;
      }
      if (x >= 13 && x <= 16 && y >= 22) return x === 13 ? bl : x === 16 ? bd : bb; // gövde
      if (y === 35 && (x === 12 || x === 17)) return bd; // kök
      return null;
    }];
  },
  rock(P, v) {
    const [gl, li, ba, dk] = tones(P.stone),
      moss = P.moss && tones(P.moss);
    return [24, 17, (x, y) => {
      const dx = (x + 0.5 - 12) / 11.5,
        dy = (y + 0.5 - 10) / 7.2,
        edge = 1 + (hash(x + v * 5, 3) - 0.5) * 0.22;
      if (dx * dx + dy * dy > edge) return null;
      if (moss && y < 6 && hash(x, y + v) > 0.35) return hash(x + 1, y) > 0.6 ? moss[1] : moss[2];
      if (Math.abs(x - 9 - v) <= 0 && y > 5 && y < 12) return dk; // çatlak
      const l = dx + dy * 1.3;
      if (l < -0.9) return gl;
      if (l < -0.2) return li;
      if (l > 0.7) return dk;
      return ba;
    }];
  },
  stump(P, v) {
    const [, bl, bb, bd] = tones(P.bark),
      ring = tones('#c89a6a');
    return [16, 11, (x, y) => {
      const dx = (x + 0.5 - 8) / 7.5;
      if (Math.abs(dx) > 1) return null;
      if (y <= 3) {
        const e = (x + 0.5 - 8) ** 2 / 56 + (y + 0.5 - 2.5) ** 2 / 6;
        if (e > 1) return null;
        return e < 0.25 ? ring[3] : e < 0.6 ? ring[1] : ring[2];
      }
      if (y === 10 && (x === 0 || x === 15)) return bd;
      return x < 4 ? bl : x > 11 ? bd : bb;
    }];
  },
  cactus(P, v) {
    const [gl, li, ba, dk] = tones(P.leaf);
    const col = (x, x0) => (x === x0 ? li : x === x0 + 1 ? (v & 1 ? gl : ba) : x === x0 + 3 ? dk : ba);
    return [18, 26, (x, y) => {
      if (x >= 7 && x <= 10 && y >= 1) return y === 1 && (x === 7 || x === 10) ? null : col(x, 7); // gövde
      if (x >= 1 && x <= 3 && y >= 6 && y <= 13) return y === 6 && x !== 2 ? null : x === 1 ? li : x === 3 ? dk : ba; // sol kol
      if (y >= 12 && y <= 14 && x >= 2 && x <= 6) return y === 14 ? dk : ba;
      if (x >= 14 && x <= 16 && y >= 3 && y <= 10) return y === 3 && x !== 15 ? null : x === 14 ? li : x === 16 ? dk : ba; // sağ kol
      if (y >= 9 && y <= 11 && x >= 11 && x <= 15) return y === 11 ? dk : ba;
      return null;
    }];
  },
  pillar(P, v) {
    const [gl, li, ba, dk] = tones(P.stone),
      top = [6, 4, 7, 3, 5, 8, 6, 9, 5, 7, 4, 6];
    return [14, 30, (x, y) => {
      if (y >= 26) return x === 0 || x === 13 ? null : y === 26 ? li : y === 29 ? dk : ba; // kaide
      if (x < 2 || x > 11) return null;
      const t = top[(x + v * 3) % top.length];
      if (y < t) return null;
      if (y === t) return gl;
      if (x === 2) return li;
      if (x === 11) return dk;
      if ((x === 5 || x === 8) && y > t + 1) return dk; // yivler
      if (hash(x + v, y) > 0.93) return dk; // çatlak
      return ba;
    }];
  },
  ruin(P, v) {
    const [gl, li, ba, dk] = tones(P.stone),
      moss = P.moss && tones(P.moss);
    return [40, 26, (x, y) => {
      // kırık üst profil
      const h = 8 + Math.floor(hash(Math.floor(x / 3) + v * 11, 7) * 14) + (x > 10 && x < 30 ? 2 : 0),
        top = 26 - Math.min(24, h);
      if (y < top) return null;
      if (y >= 23) return y === 25 ? dk : ba; // temel
      if (y === top) return moss && hash(x, v) > 0.5 ? moss[1] : gl;
      if (moss && y === top + 1 && hash(x + 3, v) > 0.6) return moss[2];
      // tuğla dizisi: 3 piksel yüksek sıralar, kaydırmalı derzler
      const row = Math.floor((y - 2) / 3),
        bx = (x + (row % 2) * 3) % 6;
      if ((y - 2) % 3 === 0 || bx === 0) return dk;
      if (hash(x + v * 7, y * 3) > 0.94) return dk;
      return bx === 1 ? li : ba;
    }];
  },
  crystal(P, v) {
    const [gl, li, ba, dk] = tones(P.crystal || P.stone),
      shards = [[11, 1, 4.2], [5 + v, 9, 3.2], [17 - v, 7, 3.4]]; // [tepe x, tepe y, yarı genişlik]
    return [22, 28, (x, y) => {
      for (const [cx, ty, hw] of shards) {
        if (y < ty) continue;
        const k = Math.min(1, (y - ty) / 6), // tepeden aşağı genişler
          dx = x + 0.5 - cx;
        if (Math.abs(dx) > hw * k + 0.2) continue;
        if (y >= 25) return dk;
        if (Math.abs(dx) < 0.8) return gl; // parlak damar
        return dx < 0 ? li : dx > hw * 0.5 ? dk : ba;
      }
      return null;
    }];
  },
};

const cache = new Map();
function sprite(kind, mapId, v) {
  const key = kind + mapId + v;
  let c = cache.get(key);
  if (c) return c;
  const P = PAL[mapId] || PAL.forest,
    [w, h, fn] = ART[kind](P, v),
    raw = bake(w, h, fn);
  // harita tonu: multiply + saydamlığı geri getir (zemindeki karolarla aynı koyu ton)
  c = document.createElement('canvas');
  c.width = raw.width;
  c.height = raw.height;
  const x = c.getContext('2d');
  x.drawImage(raw, 0, 0);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = P.tint;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(raw, 0, 0);
  cache.set(key, c);
  return c;
}

// Ekranda görünen engeller (çizim listesine y'ye göre karışır: entities.js)
export function drawObstacle(o, p) {
  const mapId = (state.map && state.map.id) || 'forest',
    c = sprite(o.kind, mapId, o.v),
    k = 2 * o.s,
    w = c.width * k,
    h = c.height * k,
    x0 = o.x - w / 2,
    y0 = o.y - h + 2 * k; // kontur pikseli ayak çizgisinin altında
  // gölge
  g.fillStyle = '#0006';
  g.beginPath();
  g.ellipse(o.x, o.y - k, w * 0.38, Math.max(4, w * 0.11), 0, 0, 7);
  g.fill();
  // oyuncu arkasında kalırsa saydamlaşır (oyuncu hep görünür)
  const behind = p && p.y < o.y - 4 && p.x > x0 && p.x < x0 + w && p.y > y0 - 10;
  g.save();
  g.imageSmoothingEnabled = false;
  if (behind) g.globalAlpha = 0.45;
  if (o.flip) {
    g.translate(o.x * 2, 0);
    g.scale(-1, 1);
  }
  g.drawImage(c, Math.round(x0), Math.round(y0), w, h);
  g.restore();
  if (o.kind === 'crystal') {
    // boşluk kristali hafif parlar
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.12 + 0.08 * Math.sin(performance.now() / 500 + o.x);
    g.fillStyle = '#a070ff';
    g.beginPath();
    g.arc(o.x, o.y - h * 0.45, w * 0.55, 0, 7);
    g.fill();
    g.restore();
  }
}
// Kaba görünürlük sınırı (ekran dışı elemesi için)
export const obstacleTop = (o) => 2 * o.s * 32;
