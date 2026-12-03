import { state, dist } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { nearest } from '../../core/entity.js';
import { burst, shake, updateFx } from '../fx.js';
import { updateTele, setCaster, charge } from './telegraph.js';
import { pushDeath, updateDeaths } from '../boss/deathFx.js';
import { sfx } from '../../core/audio.js';
import { BAL, tempoAt } from '../../data/balance.js';
import { SCRIPTS } from '../boss/bossScripts.js';
import { runPattern, miniTick } from '../boss/patterns.js';
import '../boss/signatures.js'; // boss imza hamleleri MOVES tablosuna eklenir
import { updateBuffs } from './buffs.js';
import { reviveIfPossible } from '../meta/campaign.js';
import { charCast } from '../player/characters.js';
import { EFFECTS } from './effects.js';
import { dealDamage } from './damage.js';
import { tryDodge, enemyAI, updateOrbits, deathBlast, trackPlayer } from './enemyAI.js';
import { weaponExtras, updateProjectiles } from './projectiles.js';
import { updateZones } from './zones.js';
import { clampX, clampY, power } from './helpers.js';
import { foes } from '../../core/entity.js';

export function updateCombat(dt) {
  state.fc = {
    enemies: state.ents.filter((e) => e.team === 'e' && e.hp > 0 && !e.under),
    friends: state.ents.filter((e) => e.team === 'p' && e.hp > 0 && !e.isPet),
  };
  const p = state.player;
  trackPlayer(p, dt); // boss zekası için oyuncu hızı
  for (const e of state.ents) {
    if (e.crystal && e.owner.hp <= 0) e.hp = 0; // kristaller boss ile birlikte yok olur
    e.hurt = Math.max(0, (e.hurt || 0) - dt);
    if (e.chg && (e.chg.t -= dt) <= 0) e.chg = null;
    e.barT = Math.max(0, (e.barT || 0) - dt);
    if (e.slow && (e.slow.t -= dt) <= 0) e.slow = null;
    if (e.shred && (e.shred.t -= dt) <= 0) e.shred = null;
    if (e.lock > 0) e.lock -= dt;
    if (e.poison) {
      const z = e.poison;
      z.acc += z.dps * dt;
      z.tick -= dt;
      z.t -= dt;
      if (z.tick <= 0 || z.t <= 0) {
        if (z.acc > 0)
          dealDamage(z.src, e, z.acc, ['Status', 'Poison'], {
            trueDmg: true,
            type: 'poison',
            ab: z.ab,
          });
        z.acc = 0;
        z.tick = 0.5;
      }
      if (z.t <= 0) e.poison = null;
    }
    if (e.kx || e.ky) {
      e.x = clampX(e.x + e.kx * dt);
      e.y = clampY(e.y + e.ky * dt);
      const f = Math.exp(-9 * dt);
      e.kx *= f;
      e.ky *= f;
      if (Math.hypot(e.kx, e.ky) < 5) e.kx = e.ky = 0;
    }
    if (e.buffs.length) updateBuffs(e, dt);
    if (e.stun > 0) {
      e.stun -= dt;
      if (e.team === 'e') continue;
    }
    if (e.dormant) {
      if (dist(e, p) < 420 || e.hp < e.hpMax) e.dormant = false;
      else continue;
    } // elit kampı: oyuncu yaklaşana kadar uyur
    const S = e.script && SCRIPTS[e.script];
    if (e.dodge) tryDodge(e, dt);
    setCaster(e);
    if (e.team === 'e') {
      if (S && S.custom) S.update(e, p, dt);
      else enemyAI(e, p, dt);
      if (S && S.tick) S.tick(e, p, dt);
      if (e.pat) runPattern(e, p, dt); // boss saldırı kalıpları (boss/patterns.js)
      else if (e.mini) miniTick(e, p, dt);
    }
    if (!(e.lock > 0) && !e.under && !(e.stun > 0) && !(e.exposed > 0))
      for (const ab of e.abilities) {
        if (e.off && e.off[ab.id]) continue; // oyuncu bu skili kapattı
        e.cd[ab.id] = Math.max(-dt, (e.cd[ab.id] || 0) - dt);
        const t = nearest(e);
        if (
          (e.boss || e.mini) &&
          !e.chg &&
          e.cd[ab.id] > 0 &&
          e.cd[ab.id] < 0.5 &&
          !ab.tags.includes('Weapon') &&
          t &&
          dist(e, t) < (ab.range || 340) * stat(e, 'area', ab.tags)
        )
          charge(e, e.cd[ab.id]); // özel yetenek gelmek üzere: kısa hazırlanma
        if (
          e.cd[ab.id] <= 0 &&
          t &&
          dist(e, t) < (ab.range || 340) * stat(e, 'area', ab.tags)
        ) {
          const n = (e.wc[ab.id] = (e.wc[ab.id] || 0) + 1),
            sg = stat(e, 'surge', ab.tags);
          e.surging = sg > 0 && n % 3 === 0 ? sg : 0; // üçleme: her 3. saldırı güçlü
          for (const fx of ab.effects) EFFECTS[fx.type](e, fx, ab);
          weaponExtras(e, ab, n);
          if (ab.tags.includes('Weapon') && n % 5 === 0) fifthBlast(e, ab, t);
          e.surging = 0;
          if (e === state.player) charCast(e);
          const as = ab.tags.includes('Weapon')
            ? stat(e, 'attackSpeed', ab.tags)
            : 1;
          const cdv = Math.max(
            ab.tags.includes('Weapon') ? BAL.minCd.weapon : BAL.minCd.skill,
            (ab.cooldown * 100) /
              (100 + stat(e, 'haste', ab.tags)) /
              Math.min(3, as),
          ) * tempoAt(state.wave.n); // erken turlarda her şey biraz yavaş (balance.js tempoStart)
          e.cd[ab.id] += cdv;
          e.cdMax[ab.id] = cdv;
          if (ab.suicide) e.hp = 0;
          if (e.lock > 0) break;
        }
      }
    if (e.orbits.length) updateOrbits(e, dt);
  }
  setCaster(null);
  updateProjectiles(dt);
  for (const e of state.ents)
    if (e.hp <= 0 && e !== p) {
      pushDeath(e);
      if (!e.boss && !e.mini) burst(e.x, e.y, e.col, 8, 160, 0.6);
      sfx('kill');
      if (e.deathBlast) deathBlast(e);
      else if (state.mut.explode && e.team === 'e' && !e.boss) {
        e.deathBlast = { radius: 70, damage: 18 };
        deathBlast(e);
      }
    }
  state.projs = state.projs.filter((x) => x.life > 0);
  state.ents = state.ents.filter((e) => e === p || e.hp > 0);
  state.fx = state.fx.filter((f) => (f.t -= dt) > 0);
  updateDeaths(dt);
  state.lines = state.lines.filter((l) => (l.t -= dt) > 0);
  for (const x of state.texts) {
    x.t -= dt;
    x.y += x.vy * dt;
  }
  state.texts = state.texts.filter((x) => x.t > 0);
  state.flash = Math.max(0, state.flash - dt * 2.5);
  p.hp = Math.min(stat(p, 'maxHp'), p.hp + stat(p, 'regen') * dt);
  updateZones(dt);
  updateTele(dt);
  updateFx(dt);
  state.fc = null;
  if (p.hp <= 0 && !reviveIfPossible(p, stat(p, 'maxHp'))) state.over = true;
}

// HER 5. SALDIRI PATLAR (Altın Çağ / Kozmik Güç kartları): hedefin çevresinde silah hasarı × fifthBlast alan patlaması
function fifthBlast(e, ab, t) {
  const fb = stat(e, 'fifthBlast', ab.tags);
  if (!(fb > 0) || !t || !ab.effects[0]) return;
  const r = 120,
    d = power(e, ab.effects[0], ab) * fb;
  for (const f of foes(e))
    if (dist(f, t) < r + (f.r || 0))
      dealDamage(e, f, d, ['Area', 'Status', 'Blast'], { type: ab.dmgType === 'magic' ? 'magic' : 'phys', ab });
  state.fx.push({ x: t.x, y: t.y, r, t: 0.3 });
  burst(t.x, t.y, '#ffd060', 22, 320, 0.6);
  shake(0.15);
}
