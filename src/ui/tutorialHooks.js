// ÖĞRETİCİ TETİKLERİ (oyun içi):
// - Kademeli HUD: Envanter / Yoldaşlar / Sınıflar / Yükseltmeler düğmeleri ilk kez gerekince belirir ve parlar
//   (ilk eşya, ilk yoldaş, ilk sınıf, ilk kez 20 altın). İlk tıklamada parlama gider, animasyonlu anlatım açılır.
//   Bir kez beliren düğme sonraki koşularda hep görünür (meta.settings.hudSeen).
// - Koşu başı arayüz turu, ilk kart / sınıf seçimi anlatımı.
// - Mükemmel kaçış: bir düşman mermisi ilk kez isabet etmek üzereyken oyun durur ve atılmayı öğretir.
import { state, toast } from '../core/state.js';
import { meta, save } from '../core/save.js';
import { sfx } from '../core/audio.js';
import { tryDash, perfectDodge, dashState } from '../systems/player/dash.js';
import { runTour, seenTut, tutOpen } from './tutorial.js';

const FEAT = {
  inv: { cond: () => state.inventory.some(Boolean) || !!state.relic, msg: 'Yeni: Envanter açıldı!' },
  pet: { cond: () => state.pets.length > 0, msg: 'Yeni: Yoldaşlar açıldı!' },
  cls: { cond: () => state.player.classes.length > 0, msg: 'Yeni: Sınıflar açıldı!' },
  shop: { cond: () => state.coins >= 20 || Object.keys(state.upgradeLevels).length > 0, msg: 'Yeni: Yükseltmeler açıldı!' },
};
if (!meta.settings.hudSeen)
  meta.settings.hudSeen = (meta.stats.runs || 0) >= 3 ? Object.fromEntries(Object.keys(FEAT).map((k) => [k, 1])) : {};
export const hudRevealed = (k) => !FEAT[k] || !!meta.settings.hudSeen[k];

let btns = null;
// HUD her güncellemede (ui/hud/index.js)
export function updateReveal() {
  btns ??= Object.fromEntries(Object.keys(FEAT).map((k) => [k, document.querySelector('#tr [data-p=' + k + ']')]));
  const R = meta.settings.hudSeen,
    run = state.mode === 'run' && !state.replaying;
  for (const k in FEAT) {
    if (run && !R[k] && FEAT[k].cond()) {
      R[k] = 1;
      save(true);
      toast('✨ ' + FEAT[k].msg);
      sfx('level');
    }
    btns[k].classList.toggle('tut-hide', !R[k]);
    btns[k].classList.toggle('tut-new', !!R[k] && !seenTut(k));
  }
  // koşu başı tanıtımı (ilk koşu; kayıttan devamda değil)
  if (run && state.wave.n === 0 && !state.over && !seenTut('run')) runTour('run');
}

// HUD düğmesine (veya kısayola) ilk basış: panel/ekran açıldıktan SONRA çağrılır
export function featureTour(k) {
  if (FEAT[k] && !seenTut(k)) setTimeout(() => runTour(k, { now: true }), 30); // panel yerleşsin
}
export const cardTour = (kind) => runTour(kind === 'class' ? 'classpick' : 'cards', { now: true });

// ——— Mükemmel kaçış anlatımı ———
// Her simülasyon adımında (main.js): oyuncuya 0.3 sn içinde çarpacak bir düşman mermisi var mı?
export function dodgeCheck() {
  if (seenTut('dodge') || !seenTut('run') || tutOpen() || state.replaying) return;
  const p = state.player;
  if (state.wave.phase !== 'active' || p.dashV || p.invuln > 0 || p.stun > 0 || dashState(p).charges < 1) return;
  for (const pr of state.projs) {
    if (pr.team === 'p' || !(pr.life > 0)) continue;
    const dx = pr.x - p.x,
      dy = pr.y - p.y,
      v2 = pr.vx * pr.vx + pr.vy * pr.vy;
    if (!v2) continue;
    const t = -(dx * pr.vx + dy * pr.vy) / v2; // en yakın geçiş anı
    if (t <= 0.05 || t > 0.3) continue;
    const cx = dx + pr.vx * t,
      cy = dy + pr.vy * t;
    if (Math.hypot(cx, cy) > p.r + (pr.size || 4) + 4) continue;
    startDodgeTour(pr);
    return;
  }
}
function startDodgeTour(pr) {
  const p = state.player,
    rect = () => {
      // oyuncu + mermi çevresi (ekran koordinatı: dünya - kamera)
      const x0 = Math.min(p.x, pr.x) - state.view.x,
        y0 = Math.min(p.y, pr.y) - state.view.y,
        x1 = Math.max(p.x, pr.x) - state.view.x,
        y1 = Math.max(p.y, pr.y) - state.view.y,
        m = 22;
      return { left: x0 - m, top: y0 - m, right: x1 + m, bottom: y1 + m, width: x1 - x0 + 2 * m, height: y1 - y0 + 2 * m };
    };
  runTour('dodge', {
    now: true,
    rect,
    dash: () => {
      if (tryDash()) {
        perfectDodge(); // öğretici anı: atılma isabet anına denk getirildi
        toast('💨 Mükemmel kaçış! 4 sn: saldırı hızı +%25, hareket hızı +%15');
      }
    },
  });
}
