// ÖZEL EŞYA ANİMASYONU: boss'a özel eşya (Solucan Dişi gibi) ya da özel eşya yuvasına giren kalıntı (Itsugo'nun Kılıcı)
// alınınca ekranın ortasında büyük bir gösteri: dönen ışınlar, eşya simgesi yükselir, adı nadirlik renginde parlar.
// Oyunu DURDURMAZ, tıklamayı engellemez; ~2.8 sn sonra kendiliğinden söner.
import { state } from '../core/state.js';
import { RARITIES } from '../core/rarity.js';
import { itemIconHtml } from './pixelIcons.js';
import { sfx } from '../core/audio.js';
import { burst, ring, shake } from '../systems/fx.js';

let cur = null;
export function specialGet(def, o = {}) {
  if (typeof document === 'undefined') return;
  const r = RARITIES[def.rarity] || RARITIES.legendary,
    p = state.player;
  if (cur) cur.remove();
  const el = document.createElement('div');
  el.className = 'spGet';
  el.style.setProperty('--c', r.col);
  el.innerHTML =
    '<div class="sg-rays"></div><div class="sg-glow"></div>' +
    '<div class="sg-icon">' + (o.glyph ? '<span class="sg-glyph">' + o.glyph + '</span>' : itemIconHtml(def)) + '</div>' +
    '<div class="sg-tag">' + (o.tag || 'ÖZEL EŞYA') + '</div>' +
    '<div class="sg-name">' + def.name + '</div>' +
    '<div class="sg-rar">' + r.name + '</div>';
  document.body.appendChild(el);
  cur = el;
  sfx('level');
  if (p) {
    ring(p.x, p.y, 220, r.col);
    ring(p.x, p.y, 140, '#ffffff');
    burst(p.x, p.y, r.col, 50, 380, 0.9);
    shake(0.4);
  }
  state.flash = Math.max(state.flash || 0, 0.35);
  setTimeout(() => el.classList.add('out'), 2400);
  setTimeout(() => {
    el.remove();
    if (cur === el) cur = null;
  }, 3000);
}
