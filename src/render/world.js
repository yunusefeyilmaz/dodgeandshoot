// Dünya uzayı katmanları: zemin, pickuplar, arena nesneleri, görev işaretleri, olaylar, bölgeler, uyarılar.
import { state, W, H } from '../core/state.js';
import { stat } from '../core/stats.js';
import { RARITIES } from '../core/rarity.js';
import { T } from '../i18n/index.js';
import { g, v, circle, UI_FONT } from './canvas.js';
import { drawIcon } from '../ui/pixelIcons.js';
import { drawPoiSprite, drawCoin, drawItemDrop, drawPillar } from './props.js';
import { decorIsTiled } from './decor.js';
import { drawZoneObjective } from './telegraphs.js';
import { drawShockwave } from './bossFx.js';

// Zemin ızgarası + harita sınırı
export function drawGround(th) {
  if (decorIsTiled()) {
    // karo zeminde ızgara yok; yalnız harita sınırı
    g.strokeStyle = th.border;
    g.lineWidth = 4;
    g.strokeRect(0, 0, W, H);
    return;
  }
  g.strokeStyle = th.grid;
  g.lineWidth = 1;
  g.beginPath();
  for (let x = Math.floor(v.x / 100) * 100; x <= v.x + v.w; x += 100) {
    g.moveTo(x, v.y);
    g.lineTo(x, v.y + v.h);
  }
  for (let y = Math.floor(v.y / 100) * 100; y <= v.y + v.h; y += 100) {
    g.moveTo(v.x, y);
    g.lineTo(v.x + v.w, y);
  }
  g.stroke();
  g.strokeStyle = th.border;
  g.lineWidth = 4;
  g.strokeRect(0, 0, W, H);
}

export function drawMagnetRange(p) {
  if (state.showMagnet) {
    g.strokeStyle = '#e0b04033';
    circle(p.x, p.y, stat(p, 'magnet'));
    g.stroke();
  }
}

export function drawPickups() {
  for (const k of state.pickups) {
    if (
      k.x < v.x - 20 ||
      k.x > v.x + v.w + 20 ||
      k.y < v.y - 20 ||
      k.y > v.y + v.h + 20
    )
      continue; // ekran dışı çizilmez
    if (k.type === 'coin') {
      if (drawCoin(k)) continue;
      g.fillStyle = '#e0b040';
      circle(k.x, k.y, 4);
      g.fill();
    } else {
      if (drawItemDrop(k)) continue;
      const c = RARITIES[k.def.rarity].col;
      g.globalAlpha = 0.25;
      g.fillStyle = c;
      circle(k.x, k.y, 12);
      g.fill();
      g.globalAlpha = 1;
      g.fillRect(k.x - 6, k.y - 6, 12, 12);
    }
  }
}

// Arena: şok dalgaları, mayınlar, sütunlar
export function drawArenaObjects() {
  for (const w of state.arena.waves) drawShockwave(w);
  for (const m of state.arena.mines || []) {
    const bl = Math.sin(performance.now() / 160 + m.x) > 0;
    g.fillStyle = '#2a1010';
    circle(m.x, m.y, m.r);
    g.fill();
    g.fillStyle = bl ? '#ff3a3a' : '#7a1a1a';
    circle(m.x, m.y, 6);
    g.fill();
    g.strokeStyle = '#ff3a3a66';
    g.lineWidth = 2;
    circle(m.x, m.y, m.r + 3);
    g.stroke();
  }
  for (const q of state.arena.pillars) {
    if (!drawPillar(q)) {
      g.fillStyle = '#6a7080';
      circle(q.x, q.y, q.r);
      g.fill();
      g.strokeStyle = '#cfd3dc';
      g.lineWidth = 3;
      g.stroke();
    }
    g.fillStyle = '#000a';
    g.fillRect(q.x - 20, q.y - q.r - 12, 40, 5);
    g.fillStyle = '#ffd84f';
    g.fillRect(q.x - 20, q.y - q.r - 12, (40 * Math.max(0, q.hp)) / q.max, 5);
  }
}

export function drawWaypoint(p) {
  const wp = state.waypoint; // görev listesinden işaretlenen konum
  if (wp && Math.hypot(wp.x - p.x, wp.y - p.y) > 110) {
    // oyuncudan hedefe YOL: akan kesikli çizgi + ilerleyen oklar + mesafe
    const dx = wp.x - p.x,
      dy = wp.y - p.y,
      d = Math.hypot(dx, dy),
      ux = dx / d,
      uy = dy / d,
      ang = Math.atan2(dy, dx);
    g.save();
    g.setLineDash([12, 12]);
    g.lineDashOffset = -performance.now() / 30;
    g.strokeStyle = '#ffffffb0';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(p.x + ux * 24, p.y + uy * 24);
    g.lineTo(wp.x - ux * 34, wp.y - uy * 34);
    g.stroke();
    g.restore();
    for (let t = 70 + ((performance.now() / 8) % 170); t < d - 60; t += 170) {
      g.save();
      g.translate(p.x + ux * t, p.y + uy * t);
      g.rotate(ang);
      g.fillStyle = '#ffd84f';
      g.beginPath();
      g.moveTo(12, 0);
      g.lineTo(-8, -9);
      g.lineTo(-3, 0);
      g.lineTo(-8, 9);
      g.closePath();
      g.fill();
      g.restore();
    }
    g.font = 'bold 15px ' + UI_FONT;
    g.textAlign = 'center';
    g.lineWidth = 3;
    g.strokeStyle = '#000';
    g.fillStyle = '#fff';
    const lab = T(wp.label || '') + ' · ' + Math.round(d / 10) + ' m';
    g.strokeText(lab, p.x + ux * 100, p.y + uy * 100 - 16);
    g.fillText(lab, p.x + ux * 100, p.y + uy * 100 - 16);
    g.textAlign = 'left';
  }
  if (wp) {
    g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 150);
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    circle(wp.x, wp.y, 32 + Math.sin(performance.now() / 200) * 6);
    g.stroke();
    g.globalAlpha = 1;
    g.font = '24px system-ui';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    drawIcon(g, '📍', wp.x, wp.y - 38, 32);
    g.textAlign = 'left';
  }
}

// Görev hedefi: bölge ve av işaretleri
export function drawObjective(ob) {
  if (ob && ob.type === 'zone' && !ob.done && !ob.failed) drawZoneObjective(ob);
  if (ob && ob.type === 'hunt' && !ob.done && ob.target.hp > 0)
    markRing(ob.target.x, ob.target.y, ob.target.r + 14 + Math.sin(performance.now() / 120) * 3, '#ffd84f', true);
}

// Haritadaki olaylar (POI) + etkileşim yazısı
export function drawPois() {
  const pr = state.prompt;
  for (const q of state.pois) {
    // haritadaki olaylar: sprite (props.js); yoksa renkli halka + ikon
    const near = !!pr && Math.abs(pr.x - q.x) < 2 && Math.abs(pr.y - q.y) < 2;
    if (q.type === 'chest' && !q.cost) freeMark(q);
    if (drawPoiSprite(q, near)) {
      if (q.type === 'camp') {
        g.strokeStyle = q.col;
        g.lineWidth = 2;
        circle(q.x, q.y, 120);
        g.stroke();
      }
      continue;
    }
    g.globalAlpha = 0.25;
    g.fillStyle = q.col;
    circle(q.x, q.y, 34 * (1 + Math.sin(performance.now() / 300 + q.x) * 0.08));
    g.fill();
    g.globalAlpha = 1;
    g.font = '26px system-ui';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    drawIcon(g, q.glyph, q.x, q.y + 9, 32);
    if (q.type === 'camp') {
      g.setLineDash([12, 8]);
      g.lineDashOffset = performance.now() / 80;
      g.strokeStyle = q.col;
      g.lineWidth = 2;
      circle(q.x, q.y, 120);
      g.stroke();
      g.setLineDash([]);
    }
  }
  if (state.prompt) {
    g.font = 'bold 16px ' + UI_FONT;
    g.textAlign = 'center';
    g.lineWidth = 4;
    g.strokeStyle = '#000';
    g.strokeText(T(state.prompt.text), state.prompt.x, state.prompt.y - 44);
    g.fillStyle = '#ffd84f';
    g.fillText(T(state.prompt.text), state.prompt.x, state.prompt.y - 44);
  }
  g.textAlign = 'left';
}

// Yanan iz, hortum
export { drawZones } from './zones.js';

export { drawTelegraphs } from './telegraphs.js';

// Hedef işareti: dönen kesik halka + 4 köşe çentiği (av hedefinde aşağı bakan ok da var)
function markRing(x, y, r, col, arrow) {
  const now = performance.now();
  g.strokeStyle = col;
  g.lineWidth = 2;
  g.setLineDash([6, 5]);
  g.lineDashOffset = -now / 50;
  circle(x, y, r);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = col;
  const rot = now / 700;
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2;
    g.save();
    g.translate(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5));
    g.rotate(a);
    g.fillRect(-2, -4, 4, 8);
    g.restore();
  }
  if (arrow) {
    const by = y - r - 14 + Math.sin(now / 160) * 3;
    g.fillStyle = '#000';
    g.beginPath();
    g.moveTo(x - 9, by - 9);
    g.lineTo(x + 9, by - 9);
    g.lineTo(x, by + 3);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - 6, by - 7);
    g.lineTo(x + 6, by - 7);
    g.lineTo(x, by);
    g.fill();
  }
}

export function drawTargetMark() {
  if (state.target && state.target.hp > 0 && !state.target.under)
    markRing(state.target.x, state.target.y, state.target.r + 8, '#ffd84f', false);
}

// Bedava sandık (kamp ödülü vb.): yeşil ışık sütunu + zıplayan "BEDAVA" rozeti, uzaktan ayırt edilsin
function freeMark(q) {
  const t = performance.now() / 1000,
    bob = Math.sin(t * 4) * 4,
    y = q.y - 46 + bob;
  g.save();
  const gr = g.createLinearGradient(0, q.y + 14, 0, q.y - 120);
  gr.addColorStop(0, '#5aff8a66');
  gr.addColorStop(1, '#5aff8a00');
  g.fillStyle = gr;
  g.fillRect(q.x - 14, q.y - 120, 28, 134);
  g.font = 'bold 13px ' + UI_FONT;
  g.textAlign = 'center';
  g.lineWidth = 4;
  g.strokeStyle = '#000';
  g.strokeText(T('BEDAVA'), q.x, y);
  g.fillStyle = '#7dff9a';
  g.fillText(T('BEDAVA'), q.x, y);
  // aşağı bakan ok
  g.beginPath();
  g.moveTo(q.x - 7, y + 6);
  g.lineTo(q.x + 7, y + 6);
  g.lineTo(q.x, y + 14);
  g.closePath();
  g.fill();
  g.restore();
}
