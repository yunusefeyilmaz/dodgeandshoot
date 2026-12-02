// Boss görselleri (piksel stil): şok dalgaları, yetenek öncesi hazırlanma, boss/mini boss ölüm animasyonları,
// yere saplanan kılıç gibi kalıcı dünya nesneleri ve çevre görevi işaretleri.
// Hepsi pixelArt.js'deki 4 tonlu paleti kullanır; halkalar 4 birimlik ızgaraya oturan kare hücrelerden çizilir.
import { state } from '../core/state.js';
import { g, v } from './canvas.js';
import { bake, tones } from './pixelArt.js';
import { spriteOf, drawSprite } from './sprites.js';

const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const toneCss = new Map();
const T4 = (col) => {
  let t = toneCss.get(col);
  if (!t) toneCss.set(col, (t = tones(col).map(css)));
  return t;
};
const inView = (x, y, m = 40) => x > v.x - m && x < v.x + v.w + m && y > v.y - m && y < v.y + v.h + m;
const snap = (n) => Math.round(n / 4) * 4;

// Hücre kovaları: aynı tondaki kareler tek path ile doldurulur (binlerce hücre, tek fill)
const buckets = [[], [], [], []];
function cell(tone, x, y, s) {
  buckets[tone].push(snap(x) - s / 2, snap(y) - s / 2, s);
}
function flush(cols, alpha) {
  g.globalAlpha = alpha;
  for (let t = 0; t < 4; t++) {
    const b = buckets[t];
    if (!b.length) continue;
    g.fillStyle = cols[t];
    g.beginPath();
    for (let i = 0; i < b.length; i += 3) g.rect(b[i], b[i + 1], b[i + 2], b[i + 2]);
    g.fill();
    b.length = 0;
  }
  g.globalAlpha = 1;
}

// ---- ŞOK DALGASI: yerden kopan taş/enerji halkası. Hasar bandı w.r ± w.w/2 (arena.js) → çizim de tam orada.
export function drawShockwave(w) {
  const cols = T4(w.col),
    r = w.r,
    half = w.w / 2,
    S = 6, // hücre boyu
    n = Math.max(16, Math.floor((6.283 * r) / S)),
    spin = r * 0.004,
    life = Math.max(0, 1 - r / 1300);
  // kaba görünürlük: halka ekranla kesişmiyorsa çizme
  const cx = Math.max(v.x, Math.min(w.x, v.x + v.w)),
    cy = Math.max(v.y, Math.min(w.y, v.y + v.h)),
    near = Math.hypot(w.x - cx, w.y - cy),
    far = Math.max(Math.hypot(w.x - v.x, w.y - v.y), Math.hypot(w.x - v.x - v.w, w.y - v.y - v.h), Math.hypot(w.x - v.x - v.w, w.y - v.y), Math.hypot(w.x - v.x, w.y - v.y - v.h));
  if (r + half + 30 < near || r - half - 30 > far) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      ca = Math.cos(a),
      sa = Math.sin(a),
      px = w.x + ca * r,
      py = w.y + sa * r;
    if (!inView(px, py, half + 30)) continue;
    const h = hash(i, Math.floor(w.x)),
      jag = (h - 0.5) * 6; // kırık kenar
    // dış kenar koyu, taç açık, iç taraf taban + soluk iz
    cell(3, px + ca * (half - 2 + jag), py + sa * (half - 2 + jag), S);
    cell(2, px + ca * half * 0.45, py + sa * half * 0.45, S);
    cell(h > 0.82 ? 0 : 1, px, py, S);
    cell(2, px - ca * half * 0.45, py - sa * half * 0.45, S);
    if (h > 0.35) cell(3, px - ca * (half - 3), py - sa * (half - 3), S - 2);
    // önden fırlayan moloz: halkanın önünde zıplayan küçük taşlar
    if (h > 0.72) {
      const hop = Math.abs(Math.sin(r * 0.05 + i)) * 10,
        d = half + 8 + ((r * 0.6 + i * 13) % 16);
      cell(h > 0.9 ? 1 : 3, px + ca * d, py + sa * d - hop, 4);
    }
    // arkada kalan çatlak izi (zemin yarığı)
    if (hash(i + 7, Math.floor(r / 40)) > 0.86) {
      const d = half + 10 + h * 18;
      cell(3, px - ca * d, py - sa * d, 4);
      cell(3, px - ca * (d + 5) + sa * 3, py - sa * (d + 5) - ca * 3, 4);
    }
  }
  flush(cols, (0.45 + 0.5 * life) * (w.hit ? 0.55 : 1));
  // çıkış anı: merkezde yer yarılması parlaması
  if (r < 90) {
    g.globalAlpha = (1 - r / 90) * 0.7;
    g.fillStyle = cols[0];
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + spin;
      g.fillRect(snap(w.x + Math.cos(a) * r * 0.6) - 3, snap(w.y + Math.sin(a) * r * 0.6) - 3, 6, 6);
    }
    g.globalAlpha = 1;
  }
}

// ---- HAZIRLANMA: boss/mini boss özel yetenek ya da saldırı öncesi güç toplar (e.chg = {t, max, col}).
// Yerde daralan rün halkası + içeri çekilen piksel kıvılcımlar + ayak altı parıltı. Gövdenin çömelmesi sprites.js'de.
export function drawCharge(e) {
  const c = e.chg;
  if (!c || !inView(e.x, e.y, 200)) return;
  const k = Math.min(1, 1 - c.t / c.max), // 0 → 1
    cols = T4(c.col || e.col),
    now = performance.now() / 1000,
    fy = e.y + e.r * 0.8,
    R = e.r * (3.2 - 1.8 * k);
  // ayak altı parıltı
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.15 + 0.3 * k;
  g.fillStyle = cols[1];
  g.beginPath();
  g.ellipse(e.x, fy, e.r * (1.4 + k), e.r * (0.55 + k * 0.3), 0, 0, 7);
  g.fill();
  g.restore();
  // daralan rün halkası (yer düzleminde elips)
  const n = 28;
  for (let i = 0; i < n; i++) {
    if ((i + Math.floor(now * 8)) % 4 === 0) continue; // kesikli, dönen görünüm
    const a = (i / n) * 6.283 + now * 1.6;
    cell(i % 2 ? 2 : 1, e.x + Math.cos(a) * R, fy + Math.sin(a) * R * 0.45, 5);
  }
  // içeri akan kıvılcımlar
  for (let i = 0; i < 12; i++) {
    const ph = (now * 1.4 + i / 12) % 1,
      a = i * 2.39 + Math.floor(now * 1.4 + i / 12) * 1.7,
      d = e.r * (0.6 + 2.6 * (1 - ph)),
      y = e.y - e.r * 0.4 + Math.sin(a) * d * 0.6 - ph * e.r * 0.6;
    cell(ph > 0.7 ? 0 : 1, e.x + Math.cos(a) * d, y, ph > 0.7 ? 5 : 4);
  }
  flush(cols, 0.55 + 0.4 * k);
  // son an: parlak yıldız patlaması uyarısı
  if (k > 0.75) {
    const f = (k - 0.75) / 0.25,
      s = 4 + f * 8,
      x = snap(e.x),
      y = snap(e.y - e.r * 1.6);
    g.globalAlpha = 0.5 + 0.5 * Math.sin(now * 40);
    g.fillStyle = cols[0];
    g.fillRect(x - s, y - 2, s * 2, 4);
    g.fillRect(x - 2, y - s, 4, s * 2);
    g.globalAlpha = 1;
  }
}

// ---- KILIÇ (Itsugo): yere saplı katana. Dikey: uç aşağıda toprağa gömülü.
let swordC = null;
function swordSprite() {
  if (swordC) return swordC;
  const [gl, li, ba, dk] = tones('#d8e0f0'),
    [, hl, hb, hd] = tones('#3a2a4a'),
    wrap = tones('#c03030'),
    gold = tones('#e0b040');
  swordC = bake(9, 38, (x, y) => {
    if (y <= 1) return x >= 3 && x <= 5 ? (y === 0 && x !== 4 ? null : gold[2]) : null; // kabza başı
    if (y <= 10) {
      if (x < 3 || x > 5) return null; // sap: çapraz sargı
      return (x + y) % 3 === 0 ? wrap[1] : x === 3 ? hl : x === 5 ? hd : hb;
    }
    if (y <= 12) return x === 0 || x === 8 ? (y === 11 ? gold[3] : null) : y === 11 ? gold[1] : gold[2]; // tsuba
    if (x < 3 || x > 5) return null; // ağız
    if (x === 3) return y % 5 === 0 ? gl : li;
    if (x === 4) return y > 33 ? dk : ba;
    return dk;
  });
  return swordC;
}
// Yere saplı kılıç (state.props öğesi). y'ye göre sıralanarak varlıklarla birlikte çizilir (entities.js).
export function drawSwordProp(o) {
  const c = swordSprite(),
    k = 2,
    w = c.width * k,
    h = c.height * k,
    now = performance.now() / 1000;
  let lift = 0,
    shakeX = 0;
  if (o.pull) {
    const t = o.pull.t;
    lift = t < 0.9 ? t * t * 30 : 24 + (t - 0.9) * 260; // önce zorla çıkar, sonra havalanır
    shakeX = t < 0.9 ? Math.sin(t * 90) * 2 * (1 - t) : 0;
  }
  // toprak yarığı + gölge
  g.fillStyle = '#0007';
  g.beginPath();
  g.ellipse(o.x, o.y, 16, 5, 0, 0, 7);
  g.fill();
  g.fillStyle = '#1a1220';
  g.fillRect(snap(o.x) - 10, snap(o.y) - 1, 6, 3);
  g.fillRect(snap(o.x) + 4, snap(o.y) - 2, 8, 3);
  // ölen savaşçının ruhu: soluk, yükselen kızıl kıvılcımlar
  for (let i = 0; i < 5; i++) {
    const ph = (now * 0.5 + i / 5) % 1;
    g.globalAlpha = (1 - ph) * 0.7;
    g.fillStyle = i % 2 ? '#ff7a5a' : '#ffd0a0';
    g.fillRect(snap(o.x + Math.sin(i * 2.3 + now) * 10) - 2, snap(o.y - 20 - ph * 70) - 2, 4, 4);
  }
  g.globalAlpha = 1;
  g.save();
  g.imageSmoothingEnabled = false;
  const sink = o.pull ? 0 : 10; // uç toprağa gömülü
  g.beginPath();
  g.rect(o.x - 40, o.y - h - 200, 80, h + 200 - sink + 6 + lift); // gömülü kısım görünmez
  g.clip();
  g.drawImage(c, Math.round(o.x - w / 2 + shakeX), Math.round(o.y - h + sink - lift), w, h);
  g.restore();
  // ağızda kayan parıltı
  const gy = o.y - h * 0.45 + Math.sin(now * 1.3) * h * 0.25 - lift;
  g.globalAlpha = 0.6 + 0.4 * Math.sin(now * 3);
  g.fillStyle = '#fff';
  g.fillRect(snap(o.x) - 2, snap(gy), 4, 4);
  g.globalAlpha = 1;
  if (o.pull && o.pull.t > 0.5) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = Math.min(0.6, (o.pull.t - 0.5) * 1.2);
    g.fillStyle = '#ffd0a0';
    g.beginPath();
    g.arc(o.x, o.y - h * 0.5 - lift, 30, 0, 7);
    g.fill();
    g.restore();
  }
}

// ---- ÖLÜM: boss ve mini bosslar için uzun animasyon (state.deaths öğesi, d.kind = 'boss' | 'mini' | 'itsugo').
// boss: titrer, beyaz yanıp söner, ışık sütunları yükselir, sonra parçalara ayrılıp söner.
// itsugo: diz çöker, kılıcını yere saplar; gövde kül olup savrulur, kılıç yerinde kalır (systems/boss/deathFx.js).
export function drawBigDeath(d) {
  const s = d.spriteId && spriteOf({ spriteId: d.spriteId });
  const k = 1 - d.t / d.dur, // 0 → 1
    cols = T4(d.col || '#ffffff'),
    now = performance.now() / 1000;
  const body = (alpha, qx, qy, white, dx = 0, dy = 0) => {
    const fake = { x: d.x + dx, y: d.y + dy, r: d.r, spriteId: d.spriteId, cd: {}, hurt: white ? 0.12 : 0, _flip: d.flip, _ph: 0, _deathQ: [qx, qy] };
    g.save();
    g.globalAlpha = alpha;
    if (s) drawSprite(fake, s);
    else {
      g.fillStyle = d.col;
      g.beginPath();
      g.ellipse(d.x + dx, d.y + dy, d.r * qx, d.r * qy, 0, 0, 7);
      g.fill();
    }
    g.restore();
  };
  if (d.kind === 'itsugo') {
    // 0-0.3 sendeler · 0.3-0.45 diz çöker · sonra kül olur
    const kneel = Math.min(1, Math.max(0, (k - 0.2) / 0.25)),
      fade = Math.max(0, (k - 0.45) / 0.55),
      sway = k < 0.3 ? Math.sin(k * 40) * 3 * (1 - k / 0.3) : 0;
    body(1 - fade, 1 + kneel * 0.12, 1 - kneel * 0.32, k < 0.3 && Math.sin(now * 30) > 0.3, sway - (d.flip ? -1 : 1) * 0, kneel * d.r * 0.25);
    // kül: yukarı ve rüzgâr yönüne savrulan kızıl/gri pikseller
    if (fade > 0)
      for (let i = 0; i < 26; i++) {
        const ph = Math.min(1, fade * 1.4 - (i / 26) * 0.4);
        if (ph <= 0) continue;
        const x = d.x + (hash(i, 3) - 0.5) * d.r * 1.6 + ph * (40 + hash(i, 5) * 60),
          y = d.y - hash(i, 7) * d.r * 1.8 - ph * (40 + hash(i, 9) * 50);
        cell(i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3, x, y, 4);
      }
    flush(T4('#ff7a5a'), Math.max(0, 1 - fade));
    return;
  }
  const big = d.kind === 'boss',
    trem = k < 0.6 ? (Math.random() - 0.5) * (big ? 6 : 3) * (k / 0.6) : 0,
    pop = big ? 0.62 : 0.5;
  if (k < pop) {
    const flick = Math.sin(now * (20 + k * 60)) > 0.2;
    body(1, 1 + k * 0.08, 1 + k * 0.05, flick, trem, 0);
    // yükselen ışık sütunları (gövdenin içinden)
    if (big)
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + now * 0.8,
          len = d.r * (1 + k * 4) * (0.6 + hash(i, 1) * 0.6);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.35 * (k / pop);
        g.fillStyle = cols[0];
        g.translate(d.x, d.y - d.r * 0.3);
        g.rotate(a);
        g.fillRect(-3, -len, 6, len);
        g.restore();
      }
  } else {
    // parçalanma: gövde sprite'ı söner, piksel parçacıkları dışarı saçılır
    const f = (k - pop) / (1 - pop);
    body(Math.max(0, 1 - f * 2.5), 1 + f * 0.4, 1 - f * 0.7, true);
    const N = big ? 48 : 22;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.283 + hash(i, 2),
        sp = (0.5 + hash(i, 4)) * d.r * (big ? 5 : 3.2),
        x = d.x + Math.cos(a) * sp * f,
        y = d.y - d.r * 0.4 + Math.sin(a) * sp * f * 0.7 + f * f * d.r * 2; // yerçekimi
      cell(i % 4, x, y, i % 3 ? 4 : 6);
    }
    flush(cols, 1 - f);
    // genişleyen piksel halka
    const R = d.r * (1.5 + f * (big ? 7 : 4)),
      n = Math.floor((R * 6.283) / 10);
    for (let i = 0; i < n; i++) {
      if (hash(i, 11) > 0.7) continue;
      const a = (i / n) * 6.283;
      cell(i % 2 ? 0 : 1, d.x + Math.cos(a) * R, d.y + Math.sin(a) * R * 0.5, 5);
    }
    flush(cols, (1 - f) * 0.8);
  }
}

// ---- Çevre görevi işareti: hedef nesnenin üstünde zıplayan "!" ve kanal halkası
export function drawQuestMark(q) {
  if (!inView(q.x, q.y, 80)) return;
  const now = performance.now() / 1000,
    cols = T4(q.col || '#ffd84f'),
    top = q.y - (q.h || 60) - 14 + Math.sin(now * 4) * 4;
  // ünlem: 3 hücre gövde + nokta
  g.fillStyle = '#1a1220';
  g.fillRect(snap(q.x) - 5, snap(top) - 17, 10, 24);
  g.fillStyle = cols[1];
  g.fillRect(snap(q.x) - 3, snap(top) - 15, 6, 12);
  g.fillRect(snap(q.x) - 3, snap(top) + 1, 6, 4);
  // yerde kanal alanı (kesikli piksel elips)
  const R = q.r || 55,
    n = 26;
  for (let i = 0; i < n; i++) {
    if ((i + Math.floor(now * 6)) % 3 === 0) continue;
    const a = (i / n) * 6.283;
    cell(2, q.x + Math.cos(a) * R, q.cy + Math.sin(a) * R * 0.5, 4);
  }
  flush(cols, 0.7);
  if (q.t > 0) {
    // ilerleme yayı (üstte)
    const f = Math.min(1, q.t / q.need),
      m = 20;
    for (let i = 0; i < m; i++) {
      const a = -1.57 + (i / m) * 6.283;
      cell(i / m <= f ? 0 : 3, q.x + Math.cos(a) * 18, top - 34 + Math.sin(a) * 18, 5);
    }
    flush(cols, 1);
  }
}
