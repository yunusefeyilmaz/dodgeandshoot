// Uyarı alanları (telegraph) ve görev bölgesi: koyu fantastik "rün çemberi" görünümü.
// Düşman saldırısı = kor kırmızısı, oyuncunun = gizem mavisi. Dolum, saldırının ne zaman ineceğini gösterir:
// iç alan kenara ulaştığında vuruş gelir; son anda çember parlar.
import { state } from '../core/state.js';
import { g, circle } from './canvas.js';

const PAL = {
  e: { fill: '120,20,10', edge: '255,90,40', hot: '255,210,120' },
  p: { fill: '20,50,110', edge: '110,200,255', hot: '220,245,255' },
};
const TAU = Math.PI * 2;

function runeRing(x, y, r, rot, n, col, a) {
  // kenar boyunca dönen küçük kare "rünler"
  g.fillStyle = `rgba(${col},${a})`;
  const s = r > 60 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const an = rot + (i * TAU) / n;
    g.fillRect(Math.round(x + Math.cos(an) * r - s / 2), Math.round(y + Math.sin(an) * r - s / 2), s, s);
  }
}

function teleCircle(t, c, k, now) {
  const { x, y, r } = t,
    hot = k > 0.8;
  // zemin: koyu, saydam
  g.fillStyle = `rgba(${c.fill},${0.18 + 0.12 * k})`;
  circle(x, y, r);
  g.fill();
  // dolum: merkezden kenara büyüyen alan (kenara değince vurur)
  g.fillStyle = `rgba(${c.edge},${0.16 + 0.22 * k})`;
  circle(x, y, r * k);
  g.fill();
  // dolum kenarı
  g.strokeStyle = `rgba(${hot ? c.hot : c.edge},${0.5 + 0.4 * k})`;
  g.lineWidth = 2;
  circle(x, y, Math.max(1, r * k));
  g.stroke();
  // dış çember: kesik çizgi, yavaşça döner
  g.setLineDash([8, 6]);
  g.lineDashOffset = -now / 40;
  g.strokeStyle = `rgba(${hot ? c.hot : c.edge},.9)`;
  g.lineWidth = hot ? 3 : 2;
  circle(x, y, r);
  g.stroke();
  g.setLineDash([]);
  // iç ince çember + rünler
  g.strokeStyle = `rgba(${c.edge},.35)`;
  g.lineWidth = 1;
  circle(x, y, r - 6);
  g.stroke();
  runeRing(x, y, r - 6, now / 900, Math.max(6, Math.round(r / 14)), hot ? c.hot : c.edge, 0.85);
}

function teleCone(t, c, k, now) {
  // koni (nefes): merkezden dışa dolar
  const { x, y, r, a, w } = t,
    hot = k > 0.8;
  const fan = (rr) => {
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, rr, a - w, a + w);
    g.closePath();
  };
  g.fillStyle = `rgba(${c.fill},${0.2 + 0.12 * k})`;
  fan(r);
  g.fill();
  g.fillStyle = `rgba(${c.edge},${0.14 + 0.22 * k})`;
  fan(r * k);
  g.fill();
  g.setLineDash([10, 6]);
  g.lineDashOffset = -now / 30;
  g.strokeStyle = `rgba(${hot ? c.hot : c.edge},.9)`;
  g.lineWidth = hot ? 3 : 2;
  fan(r);
  g.stroke();
  g.setLineDash([]);
}

function teleLine(t, c, k, now) {
  const dx = t.x2 - t.x1,
    dy = t.y2 - t.y1,
    len = Math.hypot(dx, dy) || 1,
    a = Math.atan2(dy, dx),
    w = t.w,
    hot = k > 0.8;
  g.save();
  g.translate(t.x1, t.y1);
  g.rotate(a);
  // şerit zemini
  g.fillStyle = `rgba(${c.fill},${0.2 + 0.12 * k})`;
  g.fillRect(0, -w / 2, len, w);
  // dolum: başlangıçtan ileri doğru dolar
  g.fillStyle = `rgba(${c.edge},${0.14 + 0.2 * k})`;
  g.fillRect(0, -w / 2, len * k, w);
  // kesik kenarlar
  g.setLineDash([10, 6]);
  g.lineDashOffset = -now / 30;
  g.strokeStyle = `rgba(${hot ? c.hot : c.edge},.9)`;
  g.lineWidth = hot ? 3 : 2;
  g.beginPath();
  g.moveTo(0, -w / 2);
  g.lineTo(len, -w / 2);
  g.moveTo(0, w / 2);
  g.lineTo(len, w / 2);
  g.stroke();
  g.setLineDash([]);
  // ilerleyen oklar (yön)
  const step = Math.max(28, w * 1.1),
    off = (now / 6) % step,
    h = Math.min(w * 0.32, 14);
  g.strokeStyle = `rgba(${hot ? c.hot : c.edge},.75)`;
  g.lineWidth = 2;
  g.beginPath();
  for (let d = off; d < Math.min(len, 900); d += step) {
    g.moveTo(d - h * 0.6, -h);
    g.lineTo(d, 0);
    g.lineTo(d - h * 0.6, h);
  }
  g.stroke();
  g.restore();
}

export function drawTelegraphs() {
  const now = performance.now();
  for (const t of state.teles) {
    if (t.quiet) continue;
    const k = Math.max(0, Math.min(1, 1 - t.t / t.max)),
      c = t.team === 'e' ? PAL.e : PAL.p;
    if (t.kind === 'circle') teleCircle(t, c, k, now);
    else if (t.kind === 'cone') teleCone(t, c, k, now);
    else teleLine(t, c, k, now);
  }
  g.lineWidth = 1;
}

// Görev bölgesi: içinde durdukça altın sarmal dışarıdan merkeze dolar.
export function drawZoneObjective(ob) {
  const now = performance.now(),
    { x, y, r } = ob,
    prog = Math.max(0, Math.min(1, ob.t / ob.need)),
    turns = 3.2,
    seg = 120;
  // zemin + kesik dış çember
  g.fillStyle = 'rgba(30,60,80,.22)';
  circle(x, y, r);
  g.fill();
  g.setLineDash([10, 6]);
  g.lineDashOffset = now / 60;
  g.strokeStyle = 'rgba(110,210,230,.85)';
  g.lineWidth = 3;
  circle(x, y, r);
  g.stroke();
  g.setLineDash([]);
  runeRing(x, y, r - 8, -now / 1400, Math.max(10, Math.round(r / 12)), '240,200,105', 0.8);
  // sarmal yolu (soluk) + dolan kısmı (altın)
  const rot = now / 2400;
  const pt = (i) => {
    const f = i / seg,
      rr = (r - 16) * (1 - f) + 6 * f,
      an = rot + f * turns * TAU;
    return [x + Math.cos(an) * rr, y + Math.sin(an) * rr];
  };
  const path = (n) => {
    g.beginPath();
    const [x0, y0] = pt(0);
    g.moveTo(x0, y0);
    for (let i = 1; i <= n; i++) {
      const [px, py] = pt(i);
      g.lineTo(px, py);
    }
  };
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(110,210,230,.22)';
  g.lineWidth = 6;
  path(seg);
  g.stroke();
  if (prog > 0) {
    const n = Math.max(1, Math.round(seg * prog));
    g.strokeStyle = 'rgba(120,60,10,.9)';
    g.lineWidth = 9;
    path(n);
    g.stroke();
    g.strokeStyle = '#f0c869';
    g.lineWidth = 5;
    path(n);
    g.stroke();
    // sarmalın ucu: parlayan kıvılcım
    const [hx, hy] = pt(n),
      pulse = 3 + Math.sin(now / 90) * 1.5;
    g.fillStyle = '#fff3c4';
    g.fillRect(Math.round(hx - pulse), Math.round(hy - pulse), pulse * 2, pulse * 2);
  }
  g.lineCap = 'butt';
  // merkez mührü: dolunca tamamen parlar
  g.fillStyle = `rgba(240,200,105,${0.25 + 0.6 * prog})`;
  g.fillRect(Math.round(x - 5), Math.round(y - 5), 10, 10);
  g.lineWidth = 1;
}
