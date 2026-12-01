// Harita arka plan süsleri (ağaç, kaktüs, kristal); harita başına bir kez önbelleğe çizilir.
import { state, W, H } from '../core/state.js';
import { g as mainCtx, v } from './canvas.js';
import { loadTiles, tilesReady, drawTiledMap } from './tiles.js';

// Dekor kendi tuvaline çizilirken context değişir; bu yüzden yerel `g` ve yerel `circle` kullanılır.
let g = mainCtx;
const circle = (x, y, r) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
};
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
let decorKey = null,
  decorCv = null;
const DS = 0.5;

export function drawDecorCached(th) {
  // dekor harita başına BİR kez ayrı tuvale çizilir; her karede tek drawImage.
  // Karo setleri yüklenince (tilesReady) önbellek karo zeminle yeniden kurulur; o zamana dek vektör dekor.
  loadTiles();
  const tiled = tilesReady(),
    key = state.map.id + (tiled ? ':tiles' : ':vec');
  if (decorKey !== key) {
    decorKey = key;
    decorCv = document.createElement('canvas');
    decorCv.width = W * DS;
    decorCv.height = H * DS;
    const keep = g;
    g = decorCv.getContext('2d');
    if (!(tiled && drawTiledMap(g, th.decor, decorCv.width, decorCv.height, th.density))) {
      g.setTransform(DS, 0, 0, DS, 0, 0);
      drawDecor(th, 0, 0, W, H, 0);
    }
    g = keep;
  }
  g.imageSmoothingEnabled = false; // karo pikselleri keskin kalsın
  g.drawImage(
    decorCv,
    v.x * DS,
    v.y * DS,
    v.w * DS,
    v.h * DS,
    v.x,
    v.y,
    v.w,
    v.h,
  );
  g.imageSmoothingEnabled = true;
}

// Önbellek karo zemin mi? (world.js ızgara çizgilerini o zaman atlar)
export const decorIsTiled = () => !!decorKey && decorKey.endsWith(':tiles');

function drawDecor(th, x0, y0, x1, y1, t) {
  // haritaya özel zemin süsleri (ağaç, kaktüs, kristal): hücre başına sabit
  const S = 170;
  for (let cx = Math.floor(x0 / S) - 1; cx <= x1 / S; cx++)
    for (let cy = Math.floor(y0 / S) - 1; cy <= y1 / S; cy++) {
      if (hash(cx, cy) > th.density) continue;
      const x = cx * S + hash(cy, cx) * S,
        y = cy * S + hash(cx + 7, cy + 3) * S,
        s = 0.7 + hash(cx + 1, cy + 9) * 0.8,
        k = hash(cx + 5, cy + 5);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      if (th.decor === 'forest') {
        g.fillStyle = '#2a1f14';
        g.fillRect(x - 3 * s, y, 6 * s, 16 * s);
        g.fillStyle = k > 0.5 ? '#16301d' : '#1c3a22';
        circle(x, y - 6 * s, 22 * s);
        g.fill();
        circle(x - 12 * s, y + 2 * s, 15 * s);
        g.fill();
        circle(x + 12 * s, y + 2 * s, 15 * s);
        g.fill();
        if (k > 0.8) {
          g.fillStyle = '#9bffd0';
          g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 2 + x);
          circle(x + Math.sin(t + y) * 20, y - 24 * s, 2);
          g.fill();
          g.globalAlpha = 1;
        }
      } else if (th.decor === 'desert') {
        if (k > 0.55) {
          g.fillStyle = '#2f5a2a';
          g.fillRect(x - 3 * s, y - 20 * s, 6 * s, 30 * s);
          g.fillRect(x - 12 * s, y - 12 * s, 9 * s, 4 * s);
          g.fillRect(x - 12 * s, y - 20 * s, 4 * s, 12 * s);
          g.fillRect(x + 3 * s, y - 8 * s, 9 * s, 4 * s);
          g.fillRect(x + 8 * s, y - 16 * s, 4 * s, 12 * s);
        } else {
          g.strokeStyle = '#5a3a1e';
          g.lineWidth = 3;
          g.beginPath();
          g.arc(x, y + 30 * s, 40 * s, 3.6, 5.8);
          g.stroke();
          g.fillStyle = '#4a3220';
          circle(x + 30 * s, y + 8 * s, 8 * s);
          g.fill();
        }
      } else {
        g.fillStyle = k > 0.5 ? '#3a2a6a' : '#2a1f55';
        const fl = Math.sin(t + x * 0.01) * 6;
        g.beginPath();
        g.moveTo(x, y - 30 * s + fl);
        g.lineTo(x + 10 * s, y + fl);
        g.lineTo(x, y + 22 * s + fl);
        g.lineTo(x - 10 * s, y + fl);
        g.closePath();
        g.fill();
        g.fillStyle = '#b08aff';
        g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.5 + y);
        circle(x + 40 * s, y - 20 * s, 2);
        g.fill();
        g.globalAlpha = 1;
      }
    }
}
