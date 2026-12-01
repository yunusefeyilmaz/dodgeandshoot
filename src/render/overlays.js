// Ekran uzayı katmanları (kamera dönüşümünden sonra): vignette, arena katmanları, flaş, boss/olay okları.
import { state } from '../core/state.js';
import { stat } from '../core/stats.js';
import { T } from '../i18n/index.js';
import { g, v, circle, UI_FONT } from './canvas.js';
import { drawIcon } from '../ui/pixelIcons.js';

// Vignette: can düştükçe kırmızılaşır + hasar yiyince flaş
export function drawVignette(p) {
  const ratio = Math.max(0, p.hp) / stat(p, 'maxHp'),
    a = Math.min(0.92, Math.pow(1 - ratio, 1.3) * 0.85 + state.flash * 0.5);
  if (a > 0.01) {
    const gr = g.createRadialGradient(
      v.w / 2,
      v.h / 2,
      Math.min(v.w, v.h) * 0.3,
      v.w / 2,
      v.h / 2,
      Math.hypot(v.w, v.h) * 0.55,
    );
    gr.addColorStop(0, 'rgba(190,0,0,0)');
    gr.addColorStop(1, 'rgba(190,0,0,' + a + ')');
    g.fillStyle = gr;
    g.fillRect(0, 0, v.w, v.h);
  }
}

// Ekran katmanları: karanlık, daralan çember, rüzgar
export function drawArenaScreenLayers(p) {
  const A = state.arena;
  const hole = (x, y, rr) => {
    g.moveTo(x - v.x + rr, y - v.y);
    g.arc(x - v.x, y - v.y, rr, 0, 6.2832);
  };
  if (A.dark) {
    g.fillStyle = 'rgba(4,4,14,.82)';
    g.beginPath();
    g.rect(0, 0, v.w, v.h);
    hole(p.x, p.y, 80);
    for (const l of A.dark.lights) hole(l.x, l.y, l.r);
    g.fill('evenodd');
    g.strokeStyle = '#ffd84f';
    g.lineWidth = 3;
    for (const l of A.dark.lights) {
      g.beginPath();
      g.arc(l.x - v.x, l.y - v.y, l.r, 0, 6.2832);
      g.stroke();
    }
  }
  if (A.ring) {
    g.fillStyle = 'rgba(40,40,140,.38)';
    g.beginPath();
    g.rect(0, 0, v.w, v.h);
    hole(A.ring.x, A.ring.y, A.ring.r);
    g.fill('evenodd');
    g.strokeStyle = '#8f9bff';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(A.ring.x - v.x, A.ring.y - v.y, A.ring.r, 0, 6.2832);
    g.stroke();
  }
  if (A.wind) {
    g.save();
    g.translate(v.w / 2, v.h * 0.24);
    g.rotate(A.wind.a);
    g.globalAlpha = 0.85;
    g.fillStyle = '#cfeaff';
    g.beginPath();
    g.moveTo(28, 0);
    g.lineTo(-14, -15);
    g.lineTo(-6, 0);
    g.lineTo(-14, 15);
    g.closePath();
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  }
}

export function drawDamageFlash() {
  if (state.flash > 0.01) {
    g.fillStyle = 'rgba(255,0,0,' + state.flash * 0.1 + ')';
    g.fillRect(0, 0, v.w, v.h);
  }
}

export function drawBossArrows(p) {
  for (const e of state.ents) {
    // ekran dışı boss oku
    if (!e.boss) continue;
    const sx = e.x - v.x,
      sy = e.y - v.y;
    if (sx > 0 && sx < v.w && sy > 0 && sy < v.h) continue;
    const cx = v.w / 2,
      cy = v.h / 2,
      dx = sx - cx,
      dy = sy - cy,
      ang = Math.atan2(dy, dx);
    const k = Math.min(
        (cx - 50) / (Math.abs(dx) || 1e-6),
        (cy - 50) / (Math.abs(dy) || 1e-6),
      ),
      ax = cx + dx * k,
      ay = cy + dy * k;
    g.save();
    g.translate(ax, ay);
    g.rotate(ang);
    g.fillStyle = e.col;
    g.beginPath();
    g.moveTo(16, 0);
    g.lineTo(-10, -11);
    g.lineTo(-10, 11);
    g.closePath();
    g.fill();
    g.restore();
    g.fillStyle = '#e8e6df';
    g.font = '14px ' + UI_FONT;
    g.fillText(
      T(e.name) +
        ' · ' +
        Math.round(Math.hypot(e.x - p.x, e.y - p.y) / 10) +
        'm',
      ax - Math.cos(ang) * 50,
      ay - Math.sin(ang) * 40 + 4,
    );
  }
}

// Ekran dışı olaylar + hedefler için kenar işaretleri
export function drawEdgeMarkers(ob) {
  for (const q of [
    ...state.pois,
    ...(state.waypoint
      ? [
          {
            x: state.waypoint.x,
            y: state.waypoint.y,
            col: '#ffffff',
            glyph: '📍',
          },
        ]
      : []),
    ...(ob && ob.type === 'zone' && !ob.done && !ob.failed
      ? [{ x: ob.x, y: ob.y, col: '#5cc8ff', glyph: '🎯' }]
      : []),
    ...(ob && ob.type === 'hunt' && !ob.done && ob.target.hp > 0
      ? [{ x: ob.target.x, y: ob.target.y, col: '#ffd84f', glyph: '🎯' }]
      : []),
  ]) {
    // ekran dışı olaylar + hedefler için kenar işaretleri
    const sx = q.x - v.x,
      sy = q.y - v.y;
    if (sx > 24 && sx < v.w - 24 && sy > 24 && sy < v.h - 24) continue;
    const ax = Math.min(v.w - 30, Math.max(30, sx)),
      ay = Math.min(v.h - 30, Math.max(30, sy));
    g.globalAlpha = 0.75;
    g.fillStyle = '#000b';
    circle(ax, ay, 15);
    g.fill();
    g.strokeStyle = q.col;
    g.lineWidth = 2;
    g.stroke();
    g.font = '16px system-ui';
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    drawIcon(g, q.glyph, ax, ay + 6, 16);
    g.globalAlpha = 1;
  }
  g.textAlign = 'left';
}
