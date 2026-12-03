// Alan efektleri ve kısa ömürlü görsel katmanlar (ölüm, halka, parçacık, çizgi, hasar sayıları).
import { state } from '../core/state.js';
import { T } from '../i18n/index.js';
import { g, v, circle, UI_FONT } from './canvas.js';
import { drawDeathSprite } from './sprites.js';
import { drawBigDeath } from './bossFx.js';
import { fxSprite } from './vfx.js';

export function drawFx(f) {
  // alan efektleri: ateş patlaması, buz kristalleri, yıldırım, zehir, kılıç savurması...
  // oyuncunun kendi kılıç vuruşu: savurma animasyonu (weapon.js) çiziyor, eski vektör yay çizilmez
  const p = state.player;
  // (ilk karede karar verilir: oyuncu sonra yürüse de bu efekt "kendi vuruşu" olarak kalır)
  f._own ??= f.s === 'slash' && !!p && Math.abs(f.x - p.x) < 1 && Math.abs(f.y - p.y) < 1 && state.weapon === 'sword';
  if (f._own) return;
  if (fxSprite(f)) return; // sprite efekti başlatıldı (vfx.js çizer); yoksa aşağıdaki vektör çizim
  const k = 1 - f.t / 0.25,
    a = Math.min(1, f.t * 4),
    r = f.r * (0.5 + 0.5 * k),
    seed = f.x * 0.013 + f.y * 0.007;
  g.globalAlpha = a;
  g.lineWidth = 3;
  switch (f.s) {
    case 'fire':
      g.fillStyle = '#ff7a2a66';
      circle(f.x, f.y, r);
      g.fill();
      g.strokeStyle = '#ffd36a';
      circle(f.x, f.y, r);
      g.stroke();
      g.strokeStyle = '#ff5a1a';
      for (let i = 0; i < 8; i++) {
        const an = i * 0.785 + seed;
        g.beginPath();
        g.moveTo(f.x + Math.cos(an) * r * 0.5, f.y + Math.sin(an) * r * 0.5);
        g.lineTo(f.x + Math.cos(an) * r * 1.15, f.y + Math.sin(an) * r * 1.15);
        g.stroke();
      }
      break;
    case 'ice':
      g.strokeStyle = '#bff0ff';
      circle(f.x, f.y, r);
      g.stroke();
      g.fillStyle = '#9be0ff44';
      g.fill();
      for (let i = 0; i < 8; i++) {
        const an = i * 0.785 + 0.39;
        g.beginPath();
        g.moveTo(f.x + Math.cos(an) * r * 0.35, f.y + Math.sin(an) * r * 0.35);
        g.lineTo(f.x + Math.cos(an) * r * 1.1, f.y + Math.sin(an) * r * 1.1);
        g.stroke();
      }
      break;
    case 'bolt':
      g.strokeStyle = '#fff6a0';
      g.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const an = i * 1.57 + seed;
        g.beginPath();
        g.moveTo(f.x, f.y);
        for (let j = 1; j <= 4; j++)
          g.lineTo(
            f.x + (Math.cos(an + (j % 2 ? 0.35 : -0.35)) * r * j) / 4,
            f.y + (Math.sin(an + (j % 2 ? 0.35 : -0.35)) * r * j) / 4,
          );
        g.stroke();
      }
      g.strokeStyle = '#ffe066';
      circle(f.x, f.y, r * 0.6);
      g.stroke();
      break;
    case 'poison':
      g.fillStyle = '#7bd94a44';
      circle(f.x, f.y, r);
      g.fill();
      g.fillStyle = '#7bd94a';
      for (let i = 0; i < 6; i++) {
        const an = i * 1.05 + seed;
        circle(
          f.x + Math.cos(an) * r * 0.6,
          f.y + Math.sin(an) * r * 0.6 - k * 12,
          4 + (i % 3),
        );
        g.fill();
      }
      break;
    case 'slash':
      g.strokeStyle = '#fff3c4';
      g.lineWidth = 7 * a + 1;
      g.lineCap = 'round';
      {
        const a0 = (seed * 40) % 6.28;
        g.beginPath();
        g.arc(f.x, f.y, r, a0, a0 + 2.2 + k * 1.2);
        g.stroke();
        g.strokeStyle = '#ffffffaa';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(f.x, f.y, r * 0.85, a0 + 0.2, a0 + 2 + k);
        g.stroke();
      }
      g.lineCap = 'butt';
      break;
    case 'quake':
      g.strokeStyle = '#b08a5a';
      circle(f.x, f.y, r);
      g.stroke();
      g.strokeStyle = '#5a4630';
      for (let i = 0; i < 7; i++) {
        const an = i * 0.9 + seed;
        g.beginPath();
        g.moveTo(f.x, f.y);
        g.lineTo(f.x + Math.cos(an) * r * 0.6, f.y + Math.sin(an) * r * 0.6);
        g.lineTo(f.x + Math.cos(an + 0.2) * r, f.y + Math.sin(an + 0.2) * r);
        g.stroke();
      }
      break;
    case 'dark':
      g.fillStyle = '#4a1f7a55';
      circle(f.x, f.y, r);
      g.fill();
      g.strokeStyle = '#b04fff';
      circle(f.x, f.y, r);
      g.stroke();
      circle(f.x, f.y, r * 0.55);
      g.stroke();
      break;
    case 'heal':
      g.strokeStyle = '#7bff9b';
      circle(f.x, f.y, r);
      g.stroke();
      g.fillStyle = '#7bff9b';
      for (let i = 0; i < 5; i++) {
        const an = i * 1.26 + seed;
        g.font = '14px system-ui';
        g.fillText(
          '+',
          f.x + Math.cos(an) * r * 0.7 - 4,
          f.y + Math.sin(an) * r * 0.7 - k * 14,
        );
      }
      break;
    default:
      g.strokeStyle = '#9be0ff';
      g.lineWidth = 2;
      circle(f.x, f.y, r);
      g.stroke();
  }
  g.globalAlpha = 1;
}

export function drawDeaths() {
  for (const d of state.deaths) {
    if (d.kind) {
      drawBigDeath(d); // boss / mini boss / Itsugo
      continue;
    }
    if (drawDeathSprite(d)) continue;
    // ölüm: yassılıp yayılarak kaybolur (ezilme)
    const k = 1 - d.t / (d.dur || 0.4);
    g.save();
    g.translate(d.x, d.y + d.r * k * 0.7);
    g.scale(1 + k * 0.9, 1 - k * 0.8);
    g.globalAlpha = 1 - k;
    g.fillStyle = d.col;
    circle(0, 0, d.r);
    g.fill();
    g.restore();
  }
  g.globalAlpha = 1;
}

export function drawRings() {
  for (const r of state.rings) {
    g.strokeStyle = r.col;
    g.lineWidth = 3;
    g.globalAlpha = r.t / 0.4;
    circle(r.x, r.y, r.r);
    g.stroke();
  }
}

export function drawParticles() {
  for (const q of state.parts) {
    if (
      q.x < v.x - 10 ||
      q.x > v.x + v.w + 10 ||
      q.y < v.y - 10 ||
      q.y > v.y + v.h + 10
    )
      continue;
    const al = q.t / q.max;
    if (al < 0.06) continue;
    g.globalAlpha = al;
    g.fillStyle = q.col;
    g.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2);
  }
  g.globalAlpha = 1;
}

export function drawBeamLines() {
  for (const l of state.lines) {
    g.strokeStyle = l.col || '#8fd0ff'; // col/w/max: kan bağı gibi renkli bağlar (boss/patterns.js siphon)
    g.lineWidth = l.w || 3;
    g.globalAlpha = Math.min(1, l.t / (l.max || 0.18));
    g.beginPath();
    g.moveTo(l.x1, l.y1);
    g.lineTo(l.x2, l.y2);
    g.stroke();
    g.globalAlpha = 1;
  }
}

export function drawDamageTexts() {
  g.textAlign = 'center'; // hasar sayıları: kontur yerine 1px gölge (strokeText pahalı), font yalnız boyut değişince atanır
  let lastFont = '',
    drawn = 0;
  const maxTexts = (state.fxQ ?? 1) < 1 ? 14 : 40;
  for (
    let i = state.texts.length - 1;
    i >= 0 && drawn < maxTexts;
    i--, drawn++
  ) {
    const x = state.texts[i];
    if (
      x.x < v.x - 40 ||
      x.x > v.x + v.w + 40 ||
      x.y < v.y - 40 ||
      x.y > v.y + v.h + 40
    )
      continue;
    const grow = x.big ? 1 + Math.max(0, x.t - 0.5) * 7 : 1,
      font = 'bold ' + Math.round((x.big ? 23 : 15) * grow) + 'px ' + UI_FONT;
    if (font !== lastFont) {
      g.font = font;
      lastFont = font;
    }
    const s = /^[\d+\-.,%x× ]/.test(x.text) ? x.text : T(x.text);
    g.globalAlpha = Math.min(1, x.t * 3);
    g.fillStyle = '#000c';
    g.fillText(s, x.x + 1, x.y + 1);
    g.fillStyle = x.col;
    g.fillText(s, x.x, x.y);
  }
  g.globalAlpha = 1;
}

// KONUŞMA BALONU (bossların son sözleri): yazı harf harf belirir, sonda söner
export function drawBubbles() {
  if (!state.bubbles || !state.bubbles.length) return;
  g.font = 'bold 13px ' + UI_FONT;
  g.textAlign = 'center';
  for (const b of state.bubbles) {
    const age = b.max - b.t,
      full = T(b.text),
      txt = full.slice(0, Math.ceil(Math.min(1, age / 1.2) * full.length)),
      w = Math.max(60, g.measureText(full).width + 20),
      h = 26,
      x = b.x - w / 2,
      y = b.y - h - Math.min(1, age * 3) * 8;
    g.globalAlpha = Math.min(1, b.t / 0.5, age * 4);
    g.fillStyle = '#f4ecd8';
    g.strokeStyle = '#1a1020';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect ? g.roundRect(x, y, w, h, 6) : g.rect(x, y, w, h);
    g.fill();
    g.stroke();
    g.beginPath(); // kuyruk
    g.moveTo(b.x - 6, y + h - 1);
    g.lineTo(b.x, y + h + 9);
    g.lineTo(b.x + 6, y + h - 1);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(b.x - 6, y + h);
    g.lineTo(b.x, y + h + 9);
    g.lineTo(b.x + 6, y + h);
    g.stroke();
    g.fillStyle = '#2a1830';
    g.fillText(txt, b.x, y + 17);
  }
  g.globalAlpha = 1;
}
