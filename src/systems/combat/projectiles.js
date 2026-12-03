import { state } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { foes } from '../../core/entity.js';
import { burst } from '../fx.js';
import { pillarBlocks } from '../boss/arena.js';
import { blocked } from '../run/obstacles.js';
import { dealDamage } from './damage.js';
import { EFFECTS } from './effects.js';
import { reach } from './helpers.js';

export function weaponExtras(e, ab, n) {
  // silah ağacının benzersiz mekanikleri: hilal dalgası, ok yağmuru
  const cr = stat(e, 'crescent', ab.tags),
    vo = stat(e, 'volley', ab.tags),
    f0 = ab.effects[0];
  if (cr > 0 && n % 3 === 0)
    EFFECTS.Projectile(
      e,
      {
        type: 'Projectile',
        damage: (f0.damage || 20) * 0.6 * cr,
        shape: 'crescent',
        size: 14,
        pierce: 3,
        speed: 520,
        count: 1,
        color: '#ffe0a0',
      },
      ab,
    );
  if (vo > 0 && n % 5 === 0)
    EFFECTS.Rain(
      e,
      {
        count: 5,
        radius: 45,
        delay: 0.5,
        damage: (f0.damage || 14) * 0.7 * vo,
        spread: 130,
      },
      ab,
    );
}
function nearestUnhit(pr, range) {
  let b = null,
    bd = range * range;
  for (const e of state.fc.enemies) {
    if (pr.hit.has(e) || e.hp <= 0) continue;
    const d = (e.x - pr.x) ** 2 + (e.y - pr.y) ** 2;
    if (d < bd) {
      bd = d;
      b = e;
    }
  }
  return b;
}
function steer(pr, dt) {
  // güdümlü mermi: yakındaki düşmana doğru döner
  const t = nearestUnhit(pr, 480);
  if (!t) return;
  const sp = Math.hypot(pr.vx, pr.vy),
    a = Math.atan2(pr.vy, pr.vx),
    da =
      ((Math.atan2(t.y - pr.y, t.x - pr.x) - a + Math.PI * 3) % (Math.PI * 2)) -
      Math.PI,
    tr = Math.max(-pr.homing * dt, Math.min(pr.homing * dt, da));
  pr.vx = Math.cos(a + tr) * sp;
  pr.vy = Math.sin(a + tr) * sp;
}
function bounce(pr) {
  // sekme: vurduktan sonra en yakın başka düşmana yönel
  const t = nearestUnhit(pr, 330);
  if (!t) return false;
  const sp = Math.hypot(pr.vx, pr.vy),
    a = Math.atan2(t.y - pr.y, t.x - pr.x);
  pr.vx = Math.cos(a) * sp;
  pr.vy = Math.sin(a) * sp;
  pr.ric--;
  pr.life = Math.max(pr.life, 1.2);
  return true;
}

// Mermi hareketi + çarpışma
export function updateProjectiles(dt) {
  // Mermi çarpışması: düşmanlar 64px'lik ızgaraya konur, mermi sadece komşu hücrelere bakar (300 mermi x 250 düşman taraması yerine)
  let grid = null,
    bigs = null;
  const tryHit = (pr, e) => {
    if (e.hp <= 0 || pr.hit.has(e)) return false;
    if (!reach(pr.x, pr.y, e, pr.size || 4)) {
      if (
        e.segs &&
        e.segs.some(
          (g) =>
            (pr.x - g.x) ** 2 + (pr.y - g.y) ** 2 < (g.r + (pr.size || 4)) ** 2,
        )
      ) {
        // zırhlı gövde mermiyi emer, hasar yok
        burst(pr.x, pr.y, '#d8d0b8', 3, 120, 0.25);
        pr.hit.add(e);
        if (pr.pierce-- <= 0) {
          pr.life = 0;
          return true;
        }
      }
      return false;
    }
    dealDamage(pr.src, e, pr.dmg, pr.tags, {
      dir: Math.atan2(pr.vy, pr.vx),
      type: pr.type,
      proc: pr.proc,
      ab: pr.ab,
    });
    pr.hit.add(e);
    if (pr.ric > 0 && bounce(pr)) return false; // sekme: başka düşmana yönelir
    if (pr.pierce-- <= 0) {
      pr.life = 0;
      return true;
    }
    return false;
  };
  for (const pr of state.projs) {
    pr.age = (pr.age || 0) + dt;
    if (pr.accel) {
      const k = 1 + pr.accel * dt;
      pr.vx *= k;
      pr.vy *= k;
    }
    if (pr.homing > 0 && pr.team === 'p') steer(pr, dt);
    if (pr.upd && pr.upd(pr, dt) === false) continue; // boss imza mermileri: kendi hareketi (geri dönen, yörüngede dönen, güdümlü...)
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (Math.random() < (pr.trail || 0.12) * (state.fxQ ?? 1) * dt * 60)
      burst(pr.x, pr.y, pr.tcol || pr.col || '#fff', 1, 10, 0.25);
    if (pr.team !== 'p') {
      if (pillarBlocks(pr)) continue;
      if (!(pr.src && pr.src.boss) && blocked(pr.x, pr.y, 2)) {
        // harita engelleri siper olur: sıradan düşman mermisi taşa/ağaca çarpıp söner (boss saldırıları geçer)
        burst(pr.x, pr.y, pr.col || '#9aa3b5', 4, 120, 0.25);
        pr.life = 0;
        continue;
      }
      for (const e of foes({ team: pr.team })) if (tryHit(pr, e)) break;
      continue;
    }
    if (!grid) {
      grid = new Map();
      bigs = [];
      for (const e of state.fc.enemies) {
        if (e.segs || e.r > 24) bigs.push(e);
        else {
          const k = ((e.x / 64) | 0) * 4096 + ((e.y / 64) | 0);
          let L = grid.get(k);
          if (!L) grid.set(k, (L = []));
          L.push(e);
        }
      }
    }
    const cx = (pr.x / 64) | 0,
      cy = (pr.y / 64) | 0;
    let done = false;
    for (let ix = cx - 1; ix <= cx + 1 && !done; ix++)
      for (let iy = cy - 1; iy <= cy + 1 && !done; iy++) {
        const L = grid.get(ix * 4096 + iy);
        if (L)
          for (const e of L)
            if (tryHit(pr, e)) {
              done = true;
              break;
            }
      }
    if (!done) for (const e of bigs) if (tryHit(pr, e)) break;
  }
}
