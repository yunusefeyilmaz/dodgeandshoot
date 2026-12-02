// Yerdeki tehlike alanları (state.zones): türe göre koyu fantastik görünüm.
// Zehir = kabarcıklı yeşil gölet, ateş = korlu alev, kan = koyu gölet, çekim (pull) = içe dönen girdap,
// yavaşlatma alanı = buz rünleri, hortum = dönen rüzgar halkaları. Hepsinde kenar net (hasar sınırı).
import { state } from '../core/state.js';
import { g, circle } from './canvas.js';

const TAU = Math.PI * 2;
const hexRgb = (h) => {
  const n = parseInt(h.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function kindOf(z) {
  if (z.tornado) return 'tornado';
  if (z.pull) return 'vortex';
  if (z.slow && !z.dps) return 'frost';
  const [r, gg, b] = hexRgb(z.col || '#ff6a4a');
  if (gg > r && gg > b) return 'poison';
  if (r > 150 && gg < 60) return 'blood';
  if (r > 200 && gg > 70) return 'fire';
  return 'plain';
}
// konuma bağlı sabit sözde rastgele (her karede aynı)
const hash = (x, y, i) => {
  const s = Math.sin(x * 12.9898 + y * 78.233 + i * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

function pool(z, c, a, now) {
  // zemin: merkez koyu-dolgun, kenara doğru açılan gölet + net kenar
  const gr = g.createRadialGradient(z.x, z.y, z.r * 0.1, z.x, z.y, z.r);
  gr.addColorStop(0, rgba(c, 0.5 * a));
  gr.addColorStop(0.75, rgba(c, 0.3 * a));
  gr.addColorStop(1, rgba(c, 0.12 * a));
  g.fillStyle = gr;
  circle(z.x, z.y, z.r);
  g.fill();
  g.setLineDash([7, 5]);
  g.lineDashOffset = now / 90;
  g.strokeStyle = rgba(c, 0.85 * a);
  g.lineWidth = 2;
  circle(z.x, z.y, z.r);
  g.stroke();
  g.setLineDash([]);
}

function particles(z, c, a, now, n, rise, size, hot) {
  for (let i = 0; i < n; i++) {
    const ang = hash(z.x, z.y, i) * TAU,
      d = Math.sqrt(hash(z.y, z.x, i)) * z.r * 0.85,
      per = 0.9 + hash(i, z.x, z.y) * 0.8,
      ph = (now / 1000 / per + hash(z.x, i, z.y)) % 1,
      px = z.x + Math.cos(ang) * d,
      py = z.y + Math.sin(ang) * d - ph * rise,
      s = Math.max(1, Math.round(size * (1 - ph * 0.6)));
    g.fillStyle = i % 3 === 0 && hot ? rgba(hot, a * (1 - ph)) : rgba(c, a * (1 - ph) * 0.95);
    g.fillRect(Math.round(px - s / 2), Math.round(py - s / 2), s, s);
  }
}

function drawZone(z, now) {
  const a = Math.min(1, z.t / 0.6), // biterken söner
    c = hexRgb(z.col || '#ff6a4a'),
    k = kindOf(z),
    n = Math.max(4, Math.min(18, Math.round(z.r / 7)));
  if (k === 'tornado') {
    pool(z, c, a * 0.6, now);
    const spin = now / 160;
    g.strokeStyle = rgba([255, 255, 255], 0.75 * a);
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(z.x, z.y, z.r * (0.35 + i * 0.25), spin + i * 2, spin + i * 2 + 2.4);
      g.stroke();
    }
    particles(z, [235, 245, 255], a, now, n, 0, 3);
    return;
  }
  if (k === 'vortex') {
    // içe doğru dönen girdap kolları (çeker)
    pool(z, c, a, now);
    const rot = -now / 500;
    g.strokeStyle = rgba(c.map((v) => Math.min(255, v + 90)), 0.7 * a);
    g.lineWidth = 3;
    for (let arm = 0; arm < 3; arm++) {
      g.beginPath();
      for (let s = 0; s <= 24; s++) {
        const f = s / 24,
          an = rot + arm * (TAU / 3) + f * 4.2,
          rr = z.r * (0.95 - f * 0.85);
        const x = z.x + Math.cos(an) * rr,
          y = z.y + Math.sin(an) * rr;
        s ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
    }
    g.fillStyle = rgba([10, 5, 20], 0.7 * a);
    circle(z.x, z.y, z.r * 0.14);
    g.fill();
    return;
  }
  if (k === 'frost') {
    pool(z, c, a * 0.8, now);
    // saat/rün çentikleri: zaman yavaşlar
    g.strokeStyle = rgba([200, 230, 255], 0.8 * a);
    g.lineWidth = 2;
    const rot = now / 3000;
    for (let i = 0; i < 12; i++) {
      const an = rot + (i * TAU) / 12,
        r1 = z.r * 0.78,
        r2 = z.r * (i % 3 ? 0.86 : 0.92);
      g.beginPath();
      g.moveTo(z.x + Math.cos(an) * r1, z.y + Math.sin(an) * r1);
      g.lineTo(z.x + Math.cos(an) * r2, z.y + Math.sin(an) * r2);
      g.stroke();
    }
    particles(z, [220, 240, 255], a * 0.8, now, Math.round(n / 2), 6, 2);
    return;
  }
  pool(z, c, a, now);
  if (k === 'poison') particles(z, c.map((v) => Math.min(255, v + 60)), a, now, n, 14, 4, [230, 255, 160]);
  else if (k === 'fire') particles(z, [255, 150, 40], a, now, n, 22, 3, [255, 235, 140]);
  else if (k === 'blood') particles(z, [120, 0, 20], a, now, Math.round(n / 2), 4, 4);
  else particles(z, c, a, now, Math.round(n / 2), 10, 3);
}

export function drawZones() {
  const now = performance.now();
  for (const z of state.zones) drawZone(z, now);
  g.globalAlpha = 1;
  g.lineWidth = 1;
}
