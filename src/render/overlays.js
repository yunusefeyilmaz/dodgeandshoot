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

// Karanlık: yarı saydam gölge (dışarısı seçilebilir ama tehlikeli), ışık çemberleri yumuşak kenarlı delik +
// altın rün halkası; oyuncunun çevresinde küçük soluk bir ışık. Düşük çözünürlüklü ara tuvalde çizilir.
let dk = null;
function drawDarkness(D, p) {
  const S = 0.5,
    w = Math.ceil(v.w * S),
    h = Math.ceil(v.h * S);
  if (!dk) dk = document.createElement('canvas');
  if (dk.width !== w || dk.height !== h) {
    dk.width = w;
    dk.height = h;
  }
  const c = dk.getContext('2d'),
    now = performance.now(),
    hole = (x, y, r, a) => {
      const sx = (x - v.x) * S,
        sy = (y - v.y) * S,
        rr = r * S,
        gr = c.createRadialGradient(sx, sy, rr * 0.55, sx, sy, rr * 1.12);
      gr.addColorStop(0, 'rgba(0,0,0,' + a + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr;
      c.beginPath();
      c.arc(sx, sy, rr * 1.12, 0, 6.2832);
      c.fill();
    };
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  // gölge: mor-siyah, nefes alır gibi hafifçe dalgalanır
  c.fillStyle = 'rgba(8,3,20,' + (0.7 + Math.sin(now / 420) * 0.04) + ')';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-out';
  for (const l of D.lights) hole(l.x, l.y, l.r * (1 + Math.sin(now / 160 + l.x) * 0.015), 1);
  hole(p.x, p.y, 70, 0.55); // oyuncu kendini görür (ama güvende değildir)
  c.globalCompositeOperation = 'source-over';
  g.imageSmoothingEnabled = true;
  g.drawImage(dk, 0, 0, v.w, v.h);
  // ışık çemberleri: altın kesik halka + iç parıltı + yükselen korlar
  for (const l of D.lights) {
    const x = l.x - v.x,
      y = l.y - v.y;
    g.strokeStyle = 'rgba(255,200,110,.22)';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(x, y, l.r - 2, 0, 6.2832);
    g.stroke();
    g.setLineDash([10, 7]);
    g.lineDashOffset = -now / 70;
    g.strokeStyle = '#f0c869';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, l.r, 0, 6.2832);
    g.stroke();
    g.setLineDash([]);
    for (let i = 0; i < 10; i++) {
      const an = i * 0.628 + l.x,
        ph = (now / 1400 + i * 0.137) % 1,
        rr = l.r * (0.3 + ((i * 7) % 10) / 15);
      g.fillStyle = 'rgba(255,210,120,' + (1 - ph) * 0.8 + ')';
      g.fillRect(Math.round(x + Math.cos(an) * rr), Math.round(y + Math.sin(an) * rr * 0.6 - ph * 26), 3, 3);
    }
  }
  // kalan süre: üstte ince çubuk
  if (D.t > 0) {
    const bw = 220,
      k = Math.max(0, Math.min(1, D.t / 6));
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(v.w / 2 - bw / 2 - 2, 128, bw + 4, 8);
    g.fillStyle = '#f0c869';
    g.fillRect(v.w / 2 - bw / 2, 130, bw * k, 4);
  }
}

// Ekran katmanları: karanlık, daralan çember, rüzgar
export function drawArenaScreenLayers(p) {
  const A = state.arena;
  const hole = (x, y, rr) => {
    g.moveTo(x - v.x + rr, y - v.y);
    g.arc(x - v.x, y - v.y, rr, 0, 6.2832);
  };
  if (A.dark) drawDarkness(A.dark, p);
  if (A.ring) {
    g.fillStyle = 'rgba(40,40,140,.38)';
    g.beginPath();
    g.rect(0, 0, v.w, v.h);
    hole(A.ring.x, A.ring.y, A.ring.r);
    g.fill('evenodd');
    g.strokeStyle = 'rgba(143,155,255,.25)';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(A.ring.x - v.x, A.ring.y - v.y, A.ring.r - 3, 0, 6.2832);
    g.stroke();
    g.setLineDash([12, 8]);
    g.lineDashOffset = performance.now() / 60;
    g.strokeStyle = '#aab4ff';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(A.ring.x - v.x, A.ring.y - v.y, A.ring.r, 0, 6.2832);
    g.stroke();
    g.setLineDash([]);
  }
  // MÜHÜRLÜ dilimler (boss bölge kapatma): renkli yelpaze + kayan kesik kenar
  for (const sl of A.seals || []) {
    const now = performance.now(),
      k = Math.max(0, Math.min(1, sl.t / 0.4)),
      x = sl.x - v.x,
      y = sl.y - v.y;
    g.save();
    g.fillStyle = sl.col;
    g.globalAlpha = (0.22 + 0.06 * Math.sin(now / 120)) * k;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, sl.r, sl.a - sl.w, sl.a + sl.w);
    g.closePath();
    g.fill();
    g.globalAlpha = 0.85 * k;
    g.strokeStyle = sl.col;
    g.lineWidth = 3;
    g.setLineDash([14, 8]);
    g.lineDashOffset = -now / 40;
    g.stroke();
    g.setLineDash([]);
    g.restore();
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

// Turun sonunda az düşman kaldıysa (≤ 6) ekran dışındakileri kenarda küçük kırmızı oklarla gösterir:
// ağaç arkasında/uzakta kalan son düşmanlar kolay bulunur.
function drawStragglerArrows(p) {
  if (state.wave.phase !== 'active') return;
  const left = state.ents.filter((e) => e.team === 'e' && e.hp > 0 && !e.boss && !e.isPet && !e.crystal && !e.dormant);
  if (!left.length || left.length > 6) return;
  const cx = v.w / 2,
    cy = v.h / 2,
    pulse = 0.65 + 0.35 * Math.sin(performance.now() / 180);
  for (const e of left) {
    const sx = e.x - v.x,
      sy = e.y - v.y;
    if (sx > 0 && sx < v.w && sy > 0 && sy < v.h) continue;
    const dx = sx - cx,
      dy = sy - cy,
      ang = Math.atan2(dy, dx),
      k = Math.min((cx - 34) / (Math.abs(dx) || 1e-6), (cy - 34) / (Math.abs(dy) || 1e-6));
    g.save();
    g.translate(cx + dx * k, cy + dy * k);
    g.rotate(ang);
    g.globalAlpha = pulse;
    g.fillStyle = '#000a';
    g.beginPath();
    g.moveTo(13, 0);
    g.lineTo(-8, -10);
    g.lineTo(-8, 10);
    g.closePath();
    g.fill();
    g.fillStyle = '#ff5a4a';
    g.beginPath();
    g.moveTo(10, 0);
    g.lineTo(-6, -7);
    g.lineTo(-6, 7);
    g.closePath();
    g.fill();
    g.restore();
  }
}
export function drawBossArrows(p) {
  drawStragglerArrows(p);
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
