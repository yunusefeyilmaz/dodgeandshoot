import { state, dist } from '../../core/state.js';
import { foes, nearest } from '../../core/entity.js';
import { dealDamage } from './damage.js';
import { ccOn } from './helpers.js';

// Yer bölgeleri: Itsugo'nun yanan izi, hortumlar
export function updateZones(dt) {
  for (const z of state.zones) {
    z.t -= dt;
    if (z.grow) z.r = Math.min(z.maxR || 999, z.r + z.grow * dt); // büyüyen zehir bulutu
    if (z.chase) {
      const tg = nearest({ team: z.team, x: z.x, y: z.y });
      if (tg) {
        const d = dist(z, tg) || 1;
        z.x += ((tg.x - z.x) / d) * z.chase * dt;
        z.y += ((tg.y - z.y) / d) * z.chase * dt;
      }
    }
    if (z.pull)
      for (const f of foes({ team: z.team })) {
        const d = dist(z, f);
        if (d < z.r * 3 && d > 5) {
          f.x += ((z.x - f.x) / d) * z.pull * dt;
          f.y += ((z.y - f.y) / d) * z.pull * dt;
        }
      }
    if (z.slow)
      for (const f of foes({ team: z.team }))
        if (ccOn(f) && dist(z, f) < z.r + f.r) f.slow = { v: z.slow, t: 0.4 };
    if ((z.tick -= dt) <= 0) {
      z.tick = 0.35;
      if (z.dps)
        for (const f of foes({ team: z.team }))
          if (dist(z, f) < z.r + f.r)
            dealDamage(z.src, f, z.dps * 0.35, ['Status', 'Zone'], {
              type: 'magic',
            });
    }
  }
  state.zones = state.zones.filter((z) => z.t > 0);
}
