// Oyuncunun elindeki silah (0x72 atlası) + saldırı animasyonu: kılıç savrulur (iz yayıyla), yay geri teper,
// asa ileri itilip ucunda parıldar. Saldırı anı, silah yeteneğinin bekleme süresinin yeniden dolmasından
// anlaşılır (sprites.js lastAttack) — oyun mantığına dokunulmaz.
import { state } from '../core/state.js';
import { stat } from '../core/stats.js';
import { g } from './canvas.js';
import { atlasFrame, atlasImage, frameImage, lastAttack } from './sprites.js';
import { spawnVfx } from './vfx.js';
import { weaponLook } from '../systems/player/abProgress.js';

// silah → sprite, ölçek, savurma tipi
const WEAPON = {
  sword: { name: 'weapon_knight_sword', k: 1.35, swing: 'slash', ms: 220 },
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
  const w = WEAPON[state.weapon],
    look = state.picked ? weaponLook() : null; // silah evrimi: yeni sprite + renkli parıltı/iz
  const f = w && atlasFrame((look && look.sprite) || w.name);
  if (!f) return;
  const glow = look && (look.glow || look.col);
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
    // Kılıç çevresindeki HER yöne vurur (Nova): animasyon da tam 360° döner; iz, gerçek vuruş yarıçapında
    // çizilir (oyuncu neyin vurulduğunu görür). Bekleme: hafif yukarı kalkık.
    const side = Math.cos(a) < 0 ? -1 : 1;
    if (acting) {
      const s = ease(t),
        start = a - side * 0.6,
        cur = start + side * Math.PI * 2 * s;
      rot = cur + Math.PI / 2;
      const R = 52 * stat(p, 'area', ['Weapon', 'Sword', 'Area']); // ABILITIES.sword Nova yarıçapı × alan
      drawSmear(p.x, p.y, R, start, cur, 1 - t, look && look.smear);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(cur + Math.PI / 2);
      g.imageSmoothingEnabled = false;
      if (glow) {
        g.shadowColor = glow;
        g.shadowBlur = 12;
      }
      // savrulan kılıç: kabza oyuncuda, uç vuruş yarıçapına doğru
      const L = Math.min(R * 0.95, sh * k * 1.4),
        kk = L / sh;
      g.drawImage(atlasImage(), sx, sy, sw, sh, (-sw * kk) / 2, -L, sw * kk, L);
      g.restore();
      return;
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
  if (glow) {
    g.shadowColor = glow;
    g.shadowBlur = 8 + Math.sin(now / 180) * 3;
  }
  const W = sw * k,
    H = sh * k;
  if (w.swing === 'recoil') g.drawImage(atlasImage(), sx, sy, sw, sh, -W / 2, -H / 2, W, H);
  else g.drawImage(atlasImage(), sx, sy, sw, sh, -W / 2, -H * 0.85, W, H); // kabzadan tutulur
  g.restore();
}

// Kılıç izi: savurma yayı boyunca sönen şerit (R: vuruş yarıçapı). Dış kenar = vuruş sınırı.
function drawSmear(x, y, R, a0, a1, alpha, col) {
  const lo = Math.min(a0, a1),
    hi = Math.max(a0, a1);
  if (hi - lo < 0.05) return;
  g.save();
  g.globalAlpha = 0.35 * alpha;
  g.strokeStyle = col || '#fff3c4';
  g.lineCap = 'butt';
  g.lineWidth = R * 0.5;
  g.beginPath();
  g.arc(x, y, R * 0.72, lo, hi, false);
  g.stroke();
  g.globalAlpha = 0.95 * alpha;
  g.lineWidth = 3;
  g.strokeStyle = '#ffffff';
  if (col) {
    g.shadowColor = col;
    g.shadowBlur = 10;
  }
  g.beginPath();
  g.arc(x, y, R, lo, hi, false);
  g.stroke();
  g.restore();
}

// Düşmanın elindeki silah: oyuncuya nişan alır; saldırı anında (bekleme süresi yeniden dolunca) yakın dövüş
// silahı oyuncuya doğru savrulur, yay geri teper, asa ileri itilip ucunda parıldar.
export function drawEnemyWeapon(e, name, p) {
  const f = atlasFrame(name);
  if (!f || !p) return;
  const kind = name.includes('bow') ? 'bow' : name.includes('staff') ? 'staff' : 'melee',
    now = performance.now(),
    [atkAt] = lastAttack(e),
    t = (now - atkAt) / (kind === 'melee' ? 260 : 180),
    acting = t >= 0 && t < 1,
    aim = Math.atan2(p.y - e.y, p.x - e.x),
    side = Math.cos(aim) < 0 ? -1 : 1,
    [sx, sy, sw, sh] = f,
    k = Math.min(2.6, (e.r / 11) * 1.25),
    hx = e.x + side * e.r * 0.55,
    hy = e.y + e.r * 0.3;
  let rot,
    push = 0;
  if (kind === 'melee') {
    // bekleme: kabza elde, bıçak hafif dışa eğik ve nefes alır gibi sallanır; saldırı: 150° savurma
    rot = side * (0.55 + Math.sin(now / 400 + (e._ph || 0)) * 0.08);
    if (acting) rot = aim + Math.PI / 2 + side * (-1.3 + 2.6 * ease(t));
  } else if (kind === 'bow') {
    rot = aim;
    if (acting) push = -Math.sin(t * Math.PI) * 4;
  } else {
    rot = side * 0.18;
    if (acting) {
      rot = rot + (aim + Math.PI / 2 - rot) * Math.sin(t * Math.PI) * 0.6;
      push = Math.sin(t * Math.PI) * 5;
    }
  }
  const W = sw * k,
    H = sh * k;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(Math.round(hx + Math.cos(aim) * push), Math.round(hy + Math.sin(aim) * push));
  g.rotate(rot);
  if (kind === 'bow') g.drawImage(frameImage(f), sx, sy, sw, sh, -W / 2, -H / 2, W, H);
  else g.drawImage(frameImage(f), sx, sy, sw, sh, -W / 2, -H * 0.85, W, H);
  g.restore();
}
