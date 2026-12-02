import { state, dist } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { foes } from '../../core/entity.js';
import { burst, shake } from '../fx.js';
import { addTele } from './telegraph.js';
import { sfx } from '../../core/audio.js';
import { dealDamage } from './damage.js';
import { EFFECTS } from './effects.js';
import { ccOn, clampX, clampY, reach } from './helpers.js';

// Etrafında dönen tırpanlar (düşman, boss ve oyuncu kartı için ortak)
export function updateOrbits(e, dt) {
  for (const o of e.orbits) {
    const tags = o.tags || ['Orbit'],
      sc = stat(e, 'area', tags),
      dmg =
        (o.dmg + stat(e, o.type === 'magic' ? 'ap' : 'ad')) *
        stat(e, 'damage', tags),
      fs = foes(e);
    // adet ve dönüş hızı kartlardan artar (orbitCount / orbitSpeed); ters dönen halka yönünü korur
    const n = o.n + Math.round(stat(e, 'orbitCount', tags));
    o.a = (o.a || 0) + o.speed * stat(e, 'orbitSpeed', tags) * dt;
    for (const [f, t] of o.hit)
      t - dt <= 0 ? o.hit.delete(f) : o.hit.set(f, t - dt);
    o.pos.length = n;
    for (let i = 0; i < n; i++) {
      const a = o.a + (i * 6.283) / n,
        x = e.x + Math.cos(a) * o.r * sc,
        y = e.y + Math.sin(a) * o.r * sc;
      o.pos[i] = { x, y, a };
      for (const f of fs)
        if (!o.hit.has(f) && reach(x, y, f, o.size)) {
          o.hit.set(f, 0.45);
          dealDamage(e, f, dmg, tags, {
            type: o.type || 'phys',
            dir: a + 1.57,
            ab: o.ab || 'orbit',
          });
        }
    }
  }
}
export function tryDodge(e, dt) {
  // dodge: yaklaşan mermiden yana sıçrar
  if ((e.dodgeCd = (e.dodgeCd || 0) - dt) > 0) return;
  for (const pr of state.projs)
    if (pr.team !== e.team && Math.hypot(pr.x - e.x, pr.y - e.y) < e.r + 80) {
      const a =
        Math.atan2(pr.vy, pr.vx) + (Math.random() < 0.5 ? 1 : -1) * 1.57;
      e.kx = (e.kx || 0) + Math.cos(a) * 700;
      e.ky = (e.ky || 0) + Math.sin(a) * 700;
      e.dodgeCd = 2.2;
      burst(e.x, e.y, e.col, 8, 120, 0.3);
      return;
    }
}
export function enemyAI(e, p, dt) {
  if (e.exposed > 0) {
    e.exposed -= dt;
    return;
  } // bitkin boss: kıpırdamaz
  const d = dist(e, p) || 1;
  if (e.dashV) {
    const v = e.dashV;
    e.x = clampX(e.x + v.vx * dt);
    e.y = clampY(e.y + v.vy * dt);
    v.t -= dt;
    if (!v.hit && d < e.r + 12) {
      v.hit = true;
      dealDamage(e, p, v.dmg, v.tags, { type: 'phys' });
      if (v.stun && ccOn(p)) p.stun = Math.max(p.stun || 0, v.stun);
    }
    if (v.t <= 0) {
      e.dashV = null;
      if (v.chain > 0)
        EFFECTS.Dash(e, { ...v.fx, windup: 0.3, chain: v.chain - 1 }, v.ab);
    }
    return;
  }
  if (!(e.lock > 0)) {
    const want = Math.atan2(p.y - e.y, p.x - e.x),
      da = ((want - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
      tr = e.turn * dt;
    e.face += Math.max(-tr, Math.min(tr, da));
    if (!e.keep || d > e.keep) {
      const s = stat(e, 'speed') * (e.slow ? 1 - e.slow.v : 1) * dt;
      e.x += Math.cos(e.face) * s;
      e.y += Math.sin(e.face) * s;
    }
  }
  if (d < e.r + 10 && !(p.invuln > 0)) {
    const ctd =
      (12 * (e.contact || 1) * stat(e, 'damage') * dt * 100) /
      (100 + stat(p, 'armor'));
    p.hp -= ctd;
    state.waveHurt = (state.waveHurt || 0) + ctd;
    state.hitsTaken++;
    p.hurt = 0.12;
    state.flash = Math.max(state.flash, 0.3);
    shake(0.12);
    sfx('hurt');
  }
}

export function deathBlast(e) {
  // ölünce patlar: önce uyarı halkası
  const b = e.deathBlast,
    x = e.x,
    y = e.y,
    dmg = b.damage * stat(e, 'damage');
  addTele({
    kind: 'circle',
    x,
    y,
    r: b.radius,
    t: 0.7,
    team: 'e',
    onEnd: () => {
      for (const f of foes({ team: 'e' }))
        if (reach(x, y, f, b.radius))
          dealDamage(e, f, dmg, ['Area'], { type: 'phys' });
      state.fx.push({ x, y, r: b.radius, t: 0.3 });
      burst(x, y, '#ff7a3a', 24, 300, 0.6);
      shake(0.3);
    },
  });
}
