// Dünya uzayı katmanları: zemin, pickuplar, arena nesneleri, görev işaretleri, olaylar, bölgeler, uyarılar.
import { state, W, H } from '../core/state.js';
import { stat } from '../core/stats.js';
import { RARITIES } from '../core/rarity.js';
import { T } from '../i18n/index.js';
import { g, v, circle, UI_FONT } from './canvas.js';
import { drawIcon } from '../ui/pixelIcons.js';
import { drawPoiSprite, drawCoin, drawItemDrop, drawPillar } from './props.js';
import { decorIsTiled } from './decor.js';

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
  for (const w of state.arena.waves) {
    g.globalAlpha = 0.55;
    g.strokeStyle = w.col;
    g.lineWidth = w.w;
    circle(w.x, w.y, w.r);
    g.stroke();
    g.globalAlpha = 1;
    g.strokeStyle = '#fff8';
    g.lineWidth = 3;
    circle(w.x, w.y, w.r);
    g.stroke();
  }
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
  if (ob && ob.type === 'zone' && !ob.done && !ob.failed) {
    g.strokeStyle = '#5cc8ff';
    g.fillStyle = '#5cc8ff22';
    g.lineWidth = 3;
    circle(ob.x, ob.y, ob.r);
    g.fill();
    g.stroke();
    g.fillStyle = '#5cc8ff55';
    circle(ob.x, ob.y, ob.r * Math.min(1, ob.t / ob.need));
    g.fill();
  }
  if (ob && ob.type === 'hunt' && !ob.done && ob.target.hp > 0) {
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 3;
    circle(
      ob.target.x,
      ob.target.y,
      ob.target.r + 12 + Math.sin(performance.now() / 120) * 3,
    );
    g.stroke();
  }
}

// Haritadaki olaylar (POI) + etkileşim yazısı
export function drawPois() {
  const pr = state.prompt;
  for (const q of state.pois) {
    // haritadaki olaylar: sprite (props.js); yoksa renkli halka + ikon
    const near = !!pr && Math.abs(pr.x - q.x) < 2 && Math.abs(pr.y - q.y) < 2;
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
      g.strokeStyle = q.col;
      g.lineWidth = 2;
      circle(q.x, q.y, 120);
      g.stroke();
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
export function drawZones() {
  const spin = performance.now() / 180;
  for (const z of state.zones) {
    // yanan iz, hortum
    g.globalAlpha = Math.min(0.45, z.t / 2);
    g.fillStyle = z.col;
    circle(z.x, z.y, z.r);
    g.fill();
    if (z.tornado) {
      g.globalAlpha = 0.8;
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(z.x, z.y, z.r * (0.4 + i * 0.25), spin + i, spin + i + 2.2);
        g.stroke();
      }
    }
  }
  g.globalAlpha = 1;
}

export function drawTelegraphs() {
  for (const t of state.teles) {
    if (t.quiet) continue; // uyarı alanları: kırmızı = düşman saldırısı, mavi = senin
    const k = 1 - t.t / t.max,
      col = t.team === 'e' ? '255,60,40' : '90,200,255';
    if (t.kind === 'circle') {
      g.fillStyle = `rgba(${col},${0.08 + 0.12 * k})`;
      circle(t.x, t.y, t.r);
      g.fill();
      g.fillStyle = `rgba(${col},${0.25 + 0.3 * k})`;
      circle(t.x, t.y, t.r * k);
      g.fill();
      g.strokeStyle = `rgba(${col},.85)`;
      g.lineWidth = 2;
      circle(t.x, t.y, t.r);
      g.stroke();
    } else {
      g.lineCap = 'round';
      g.strokeStyle = `rgba(${col},${0.12 + 0.25 * k})`;
      g.lineWidth = t.w;
      g.beginPath();
      g.moveTo(t.x1, t.y1);
      g.lineTo(t.x2, t.y2);
      g.stroke();
      g.strokeStyle = `rgba(${col},.85)`;
      g.lineWidth = 2;
      g.stroke();
      g.lineCap = 'butt';
    }
  }
}

export function drawTargetMark() {
  if (state.target && state.target.hp > 0 && !state.target.under) {
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 2;
    circle(state.target.x, state.target.y, state.target.r + 8);
    g.stroke();
  }
}
