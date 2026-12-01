// Oyuncunun elindeki silah (0x72 atlası) + saldırı animasyonu: kılıç savrulur (iz yayıyla), yay geri teper,
// asa ileri itilip ucunda parıldar. Saldırı anı, silah yeteneğinin bekleme süresinin yeniden dolmasından
// anlaşılır (sprites.js lastAttack) — oyun mantığına dokunulmaz.
import { state } from '../core/state.js';
import { g } from './canvas.js';
import { atlasFrame, atlasImage, lastAttack } from './sprites.js';
import { spawnVfx } from './vfx.js';

// silah → sprite, ölçek, savurma tipi
const WEAPON = {
  sword: { name: 'weapon_knight_sword', k: 1.35, swing: 'slash', ms: 170 },
  bow: { name: 'weapon_bow', k: 1.4, swing: 'recoil', ms: 140 },
  staff: { name: 'weapon_red_magic_staff', k: 1.3, swing: 'thrust', ms: 160 },
};
const ease = (t) => 1 - (1 - t) * (1 - t);

// Nişan: menzildeki en yakın düşman; yoksa baktığı yön.
function aimOf(p) {
  let best = null,
    bd = 420 * 420;
  for (const e of state.ents) {
    if (e.team === p.team || e.hp <= 0 || e.under) continue;
    const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best ? Math.atan2(best.y - p.y, best.x - p.x) : p._flip ? Math.PI : 0;
}

export function drawHeldWeapon(p) {
  const w = WEAPON[state.weapon];
  const f = w && atlasFrame(w.name);
  if (!f) return;
  const now = performance.now(),
    [atkAt, atkId] = lastAttack(p),
    t = atkId === state.weapon ? (now - atkAt) / w.ms : 1, // 0..1 saldırı ilerlemesi
    acting = t >= 0 && t < 1;
  // nişan yumuşak döner (titreme olmasın)
  const target = aimOf(p);
  let a = p._aim ?? target;
  a += Math.atan2(Math.sin(target - a), Math.cos(target - a)) * 0.25;
  p._aim = a;

  const [sx, sy, sw, sh] = f,
    k = w.k * (p.r / 11) * 2 * 0.62,
    handX = p.x + Math.cos(a) * p.r * 0.55,
    handY = p.y + p.r * 0.25 + Math.sin(a) * p.r * 0.4;
  let rot = a + Math.PI / 2, // atlas silahları yukarı bakar → nişana çevir
    push = 0;
  if (w.swing === 'slash') {
    // bekleme: hafif yukarı kalkık; vuruş: nişanın bir yanından öbür yanına 200° savurma
    const side = Math.cos(a) < 0 ? -1 : 1;
    if (acting) {
      const s = ease(t);
      rot = a + Math.PI / 2 + side * (-1.75 + 3.5 * s);
      drawSmear(handX, handY, sh * k * 0.95, a - side * 1.75, a - side * 1.75 + side * 3.5 * s, 1 - t);
    } else rot = a + Math.PI / 2 - side * 0.9;
  } else if (w.swing === 'recoil') {
    rot = a; // yayın gövdesi nişana dik
    if (acting) push = -Math.sin(t * Math.PI) * 5;
  } else if (acting) {
    push = Math.sin(t * Math.PI) * 6;
    if (!p._tipFx || p._tipFx !== atkAt) {
      p._tipFx = atkAt;
      spawnVfx('hitArcane', handX + Math.cos(a) * sh * k * 0.8, handY + Math.sin(a) * sh * k * 0.8, 12, { over: true });
    }
  }
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(handX + Math.cos(a) * push), Math.round(handY + Math.sin(a) * push));
  g.rotate(rot);
  const W = sw * k,
    H = sh * k;
  if (w.swing === 'recoil') g.drawImage(atlasImage(), sx, sy, sw, sh, -W / 2, -H / 2, W, H);
  else g.drawImage(atlasImage(), sx, sy, sw, sh, -W / 2, -H * 0.85, W, H); // kabzadan tutulur
  g.restore();
}

// Kılıç izi: savurma yayı boyunca sönen beyaz/altın şerit
function drawSmear(x, y, len, a0, a1, alpha) {
  const lo = Math.min(a0, a1),
    hi = Math.max(a0, a1);
  if (hi - lo < 0.05) return;
  g.save();
  g.globalAlpha = 0.55 * alpha;
  g.strokeStyle = '#fff3c4';
  g.lineCap = 'butt';
  g.lineWidth = len * 0.45;
  g.beginPath();
  g.arc(x, y, len * 0.72, lo, hi, false);
  g.stroke();
  g.globalAlpha = 0.9 * alpha;
  g.lineWidth = 2;
  g.strokeStyle = '#ffffff';
  g.beginPath();
  g.arc(x, y, len * 0.95, lo, hi, false);
  g.stroke();
  g.restore();
}
