import { state, dist, rnd } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { foes, nearest } from '../../core/entity.js';
import { burst, shake } from '../fx.js';
import { addTele } from './telegraph.js';
import { addBuff } from './buffs.js';
import { dealDamage } from './damage.js';
import { clampX, clampY, reach, power, fxStyle, predict } from './helpers.js';

export const EFFECTS = {
  Projectile(c, fx, ab) {
    const t = nearest(c);
    if (!t) return;
    const n = (fx.count || 1) + Math.round(stat(c, 'multishot', ab.tags)),
      base = Math.atan2(t.y - c.y, t.x - c.x);
    const spread = fx.spread || Math.min(0.6, 0.2 * (n - 1)),
      sp = fx.speed * stat(c, 'projSpeed', ab.tags);
    for (let i = 0; i < n; i++) {
      const a = fx.radial
        ? base + (i * 6.283) / n
        : base + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
      state.projs.push({
        x: c.x,
        y: c.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        dmg: power(c, fx, ab),
        type: ab.dmgType,
        proc: fx.proc,
        ab: ab.id,
        team: c.team,
        src: c,
        tags: ab.tags,
        life: 2.5,
        col: fx.color,
        size: (fx.size || 4) * (c.surging ? 1.4 : 1),
        shape: fx.shape,
        trail: fx.trail,
        tcol: fx.tcol,
        accel: fx.accel,
        homing: (fx.homing || 0) + stat(c, 'homing', ab.tags),
        ric: Math.round(stat(c, 'ricochet', ab.tags)),
        pierce:
          (fx.pierce || 0) +
          Math.round(stat(c, 'pierce', ab.tags)) +
          (c.surging ? 1 : 0),
        hit: new Set(),
      });
    }
  },
  Nova(c, fx, ab) {
    const r =
      fx.radius *
      stat(c, 'area', ab.tags) *
      (c.team === 'e' && !c.boss ? 0.7 : 1) *
      (c.surging ? 1 + 0.35 * c.surging : 1); // düşman yakın dövüş alanı oyuncununkinden küçük
    const pl = stat(c, 'pull', ab.tags);
    for (const e of foes(c))
      if (reach(c.x, c.y, e, r)) {
        dealDamage(c, e, power(c, fx, ab), ab.tags, {
          dir: Math.atan2(e.y - c.y, e.x - c.x),
          type: ab.dmgType,
          proc: fx.proc,
          ab: ab.id,
        });
        if (pl > 0 && e.hp > 0) {
          const d = dist(c, e) || 1,
            im = pl * 8 * (1 - Math.min(0.95, stat(e, 'kbResist')));
          e.kx = (e.kx || 0) + ((c.x - e.x) / d) * im;
          e.ky = (e.ky || 0) + ((c.y - e.y) / d) * im;
        }
      }
    state.fx.push({ x: c.x, y: c.y, r, t: 0.25, s: fxStyle(ab) });
  },
  Rain(c, fx, ab) {
    // rastgele alanlara uyarılı vuruş (düşmanda kırmızı, oyuncuda mavi alan)
    const t = nearest(c);
    if (!t) return;
    const r = fx.radius * stat(c, 'area', ab.tags),
      team = c.team,
      dmg = power(c, fx, ab);
    for (
      let i = 0, N = fx.count + Math.round(stat(c, 'multishot', ab.tags));
      i < N;
      i++
    ) {
      const a = rnd(0, 6.28),
        d = i === 0 ? 0 : rnd(0, fx.spread || 240),
        x = t.x + Math.cos(a) * d,
        y = t.y + Math.sin(a) * d;
      addTele({
        kind: 'circle',
        x,
        y,
        r,
        t: fx.delay + i * 0.08,
        team,
        onEnd: () => {
          for (const e of foes({ team }))
            if (reach(x, y, e, r))
              dealDamage(c, e, dmg, ab.tags, {
                type: ab.dmgType,
                proc: fx.proc,
                ab: ab.id,
              });
          state.fx.push({ x, y, r, t: 0.25, s: fxStyle(ab) });
          burst(x, y, team === 'e' ? '#ff6a4a' : '#9be0ff', 10, 200, 0.5);
          for (let j = 0; j < (fx.cluster || 0); j++) {
            // bomba: patlayınca küçük bombalara bölünür
            const a2 = rnd(0, 6.28),
              x2 = x + Math.cos(a2) * r * 1.5,
              y2 = y + Math.sin(a2) * r * 1.5,
              r2 = r * 0.5;
            addTele({
              kind: 'circle',
              x: x2,
              y: y2,
              r: r2,
              t: 0.6 + j * 0.08,
              team,
              onEnd: () => {
                for (const e of foes({ team }))
                  if (reach(x2, y2, e, r2))
                    dealDamage(c, e, dmg * 0.5, ab.tags, {
                      type: ab.dmgType,
                      ab: ab.id,
                    });
                state.fx.push({ x: x2, y: y2, r: r2, t: 0.25 });
                burst(x2, y2, '#ff9a4a', 6, 160, 0.4);
              },
            });
          }
        },
      });
    }
  },
  Dash(c, fx, ab) {
    // atılacak yer önce çizgiyle gösterilir
    const t0 = nearest(c);
    if (!t0) return;
    // boss: oyuncunun hazırlanma süresi sonunda nerede olacağını tahmin edip oraya atılır (yarı yarıya: kaçılabilir kalsın)
    const t = c.boss && t0 === state.player ? predict(t0, fx.windup * 0.55) : t0,
      a = Math.atan2(t.y - c.y, t.x - c.x),
      len = fx.speed * fx.dur,
      dmg = power(c, fx, ab);
    c.lock = fx.windup + fx.dur;
    addTele({
      kind: 'line',
      x1: c.x,
      y1: c.y,
      x2: c.x + Math.cos(a) * len,
      y2: c.y + Math.sin(a) * len,
      w: (c.r + 6) * 2,
      t: fx.windup,
      team: c.team,
      follow: c,
      anchor: c,
      onEnd: () => {
        c.dashV = {
          vx: Math.cos(a) * fx.speed,
          vy: Math.sin(a) * fx.speed,
          t: fx.dur,
          dmg,
          tags: ab.tags,
          hit: false,
          stun: fx.stun,
          chain: fx.chain || 0,
          fx,
          ab,
        };
      },
    });
  },
  Heal(c, fx) {
    c.hp = Math.min(
      stat(c, 'maxHp'),
      c.hp + fx.amount + stat(c, 'ap') * (fx.ratio || 0),
    );
    state.fx.push({ x: c.x, y: c.y, r: 45, t: 0.25, s: 'heal' });
  }, // kendini iyileştirir (Şifa Çiçeği)
  HealAllies(c, fx) {
    for (const e of state.ents)
      if (
        e.team === c.team &&
        e !== c &&
        e.hp > 0 &&
        e.hpMax &&
        dist(e, c) < fx.radius
      )
        e.hp = Math.min(e.hpMax, e.hp + e.hpMax * fx.pct);
    state.fx.push({ x: c.x, y: c.y, r: fx.radius, t: 0.25, s: 'heal' });
  },
  Buff(c, fx) {
    addBuff(c.owner || c, fx);
  },
  Beam(c, fx, ab) {
    // uyarı çizgisi -> delip geçen büyük ışın. Güçlenince (c.pw) çoğalır
    const t = nearest(c);
    if (!t) return;
    const a = Math.atan2(t.y - c.y, t.x - c.x),
      dmg = power(c, fx, ab),
      n = fx.n || 1 + Math.min(2, Math.floor(((c.pw || 1) - 1) / 0.7));
    c.lock = fx.windup;
    for (let i = 0; i < n; i++) {
      const aa = a + (i - (n - 1) / 2) * (fx.fan || 0.35);
      addTele({
        kind: 'line',
        x1: c.x,
        y1: c.y,
        x2: c.x + Math.cos(aa) * 1400,
        y2: c.y + Math.sin(aa) * 1400,
        w: 26,
        t: fx.windup,
        team: c.team,
        follow: c,
        anchor: c,
        onEnd: () => {
          state.projs.push({
            x: c.x,
            y: c.y,
            vx: Math.cos(aa) * fx.speed,
            vy: Math.sin(aa) * fx.speed,
            dmg,
            type: ab.dmgType,
            team: c.team,
            src: c,
            tags: ab.tags,
            life: 2.2,
            col: fx.color,
            size: 12,
            pierce: 99,
            hit: new Set(),
          });
          burst(c.x, c.y, fx.color, 14, 260, 0.4);
          shake(0.3);
        },
      });
    }
  },
  Gust(c, fx) {
    // rüzgar patlaması: önce uyarı halkası, sonra iter + hasar
    const team = c.team,
      r = fx.radius;
    addTele({
      kind: 'circle',
      x: c.x,
      y: c.y,
      r,
      t: fx.delay,
      team,
      follow: c,
      anchor: c,
      onEnd: () => {
        for (const e of foes({ team }))
          if (dist(c, e) < r + e.r) {
            const a = Math.atan2(e.y - c.y, e.x - c.x);
            e.kx = (e.kx || 0) + Math.cos(a) * fx.force;
            e.ky = (e.ky || 0) + Math.sin(a) * fx.force;
            dealDamage(c, e, fx.damage * stat(c, 'damage'), ['Area'], {
              type: 'magic',
            });
          }
        state.fx.push({ x: c.x, y: c.y, r, t: 0.3, s: 'gust' });
        burst(c.x, c.y, '#bfe8ff', 24, 360, 0.6);
        shake(0.4);
      },
    });
  },
  Tornado(c, fx) {
    // oyuncuyu kovalayan hortumlar
    for (let i = 0; i < fx.count; i++) {
      const a = rnd(0, 6.28);
      state.zones.push({
        x: c.x + Math.cos(a) * 60,
        y: c.y + Math.sin(a) * 60,
        r: fx.radius,
        t: fx.life,
        team: c.team,
        src: c,
        dps: fx.dps * stat(c, 'damage'),
        col: '#bfe8ff',
        chase: fx.speed,
        pull: fx.pull,
        tick: 0,
        tornado: true,
      });
    }
  },
  Blink(c, fx, ab) {
    // uyarılı ışınlanma: hedefin yakınına gidip alan hasarı verir
    const t = nearest(c);
    if (!t) return;
    const a = rnd(0, 6.28),
      d = rnd(60, 140),
      x = t.x + Math.cos(a) * d,
      y = t.y + Math.sin(a) * d,
      r = fx.radius,
      team = c.team,
      dmg = power(c, fx, ab);
    c.lock = fx.delay;
    addTele({
      kind: 'circle',
      x,
      y,
      r,
      t: fx.delay,
      team,
      follow: c,
      onEnd: () => {
        burst(c.x, c.y, c.col, 14, 200, 0.4);
        c.x = clampX(x);
        c.y = clampY(y);
        for (const e of foes({ team }))
          if (reach(x, y, e, r))
            dealDamage(c, e, dmg, ab.tags, { type: ab.dmgType, ab: ab.id });
        state.fx.push({ x, y, r, t: 0.3, s: 'dark' });
        burst(x, y, c.col, 24, 300, 0.6);
        shake(0.3);
      },
    });
  },
  Slowfield(c, fx) {
    // içindekileri yavaşlatan zaman alanları
    const t = nearest(c);
    if (!t) return;
    for (let i = 0; i < fx.count; i++) {
      const a = rnd(0, 6.28),
        d = i ? rnd(80, 200) : 0;
      state.zones.push({
        x: t.x + Math.cos(a) * d,
        y: t.y + Math.sin(a) * d,
        r: fx.radius,
        t: fx.life,
        team: c.team,
        src: c,
        dps: 0,
        col: '#6f7bff',
        slow: fx.slow,
        tick: 0,
      });
    }
  },
  Fuse(c, fx, ab) {
    // fitil: sabit uyarı alanı, süre dolunca kendini patlatır
    const x = c.x,
      y = c.y,
      r = fx.radius,
      team = c.team,
      dmg = power(c, fx, ab);
    c.lock = fx.delay;
    addTele({
      kind: 'circle',
      x,
      y,
      r,
      t: fx.delay,
      team,
      follow: c,
      onEnd: () => {
        for (const e of foes({ team }))
          if (reach(x, y, e, r))
            dealDamage(c, e, dmg, ab.tags, { type: ab.dmgType });
        state.fx.push({ x, y, r, t: 0.3 });
        burst(x, y, '#ff9a4a', 26, 320, 0.6);
        shake(0.35);
        c.hp = 0;
      },
    });
  },
  Summon(c, fx) {
    for (let i = 0; i < fx.count; i++) {
      const a = rnd(0, 6.28);
      state.spawnAt &&
        state.spawnAt(
          fx.id,
          c.x + Math.cos(a) * fx.radius,
          c.y + Math.sin(a) * fx.radius,
        );
    }
    burst(c.x, c.y, c.col, 16, 200, 0.6);
  },
};
