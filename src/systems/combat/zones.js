import { state, dist } from '../../core/state.js';
import { foes, nearest } from '../../core/entity.js';
import { dealDamage } from './damage.js';
import { ccOn } from './helpers.js';

const PULL_CAP = 70; // oyuncuya bölgelerden gelen toplam çekim üst sınırı (px/sn)

// Yer bölgeleri: Ren'in yanan izi, hortumlar
export function updateZones(dt) {
  const pl = state.player;
  let px = 0,
    py = 0; // oyuncuya etki eden toplam çekim (üst üste binen çukurlar toplanmasın diye sınırlanır)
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
        if (f === pl) {
          // oyuncu: yalnız bölgenin biraz dışına kadar çeker, uzaklaştıkça zayıflar; atılırken hiç çekmez
          const R = z.r * 1.4;
          if (pl.dashV || d >= R || d <= 5) continue;
          const k = (z.pull * (1 - d / R)) / d;
          px += (z.x - f.x) * k;
          py += (z.y - f.y) * k;
        } else if (d < z.r * 3 && d > 5) {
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
  if (pl && (px || py)) {
    const m = Math.hypot(px, py),
      c = Math.min(m, PULL_CAP) / m; // birden çok çukur olsa da oyuncu her zaman yürüyerek kurtulabilsin
    pl.x += px * c * dt;
    pl.y += py * c * dt;
  }
  state.zones = state.zones.filter((z) => z.t > 0);
}
