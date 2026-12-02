import { state, dist } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { foes } from '../../core/entity.js';
import { burst, shake } from '../fx.js';
import { addTele } from './telegraph.js';
import { sfx } from '../../core/audio.js';
import { dealDamage } from './damage.js';
import { EFFECTS } from './effects.js';
import { ccOn, clampX, clampY, reach, predict } from './helpers.js';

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
  if (!(e.lock > 0) && e.boss && bossMove(e, p, d, dt)) {
    // boss zekası hareketi üstlendi (aşağıda)
  } else if (!(e.lock > 0)) {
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

// ---------- BOSS ZEKASI ----------
// Boss türü yetenek setinden bir kez çıkarılır:
//  brute  (dash / yüksek temas / kılıç): oyuncunun gideceği yeri tahmin edip oraya koşar, canı azalınca hızlanır.
//  ranged (keep ≥ 200 ya da çoğu yeteneği menzilli): mesafe korur, oyuncunun etrafında yana kayar (strafe),
//         oyuncu yaklaşınca geri çekilir.
//  caster (ışınlanma / çağırma / yavaşlatma alanı): orta mesafede dolanır, canı azalınca kaçmaya çalışır.
// Oyuncu hızı (state.pv) combat/update.js'te her kare ölçülür; Dash yeteneği de bunu kullanıp önüne atılır.
const RANGED = new Set(['fan', 'frostfan', 'thunderbeams', 'spit', 'rain', 'gust', 'ring', 'bomb']),
  CASTER = new Set(['blink', 'summon', 'summonbomb', 'slowfield']),
  MELEE = new Set(['dash', 'katana', 'iaido']);
export function bossKind(e) {
  if (e._kind) return e._kind;
  const ids = e.abilities.map((a) => a.id);
  e._kind =
    (e.keep || 0) >= 200 ? 'ranged'
    : ids.some((i) => MELEE.has(i)) || (e.contact || 0) >= 2.5 ? 'brute'
    : ids.some((i) => CASTER.has(i)) ? 'caster'
    : ids.filter((i) => RANGED.has(i)).length * 2 >= ids.length ? 'ranged'
    : 'brute';
  return e._kind;
}
export function trackPlayer(p, dt) {
  const v = state.pv || (state.pv = { x: 0, y: 0, lx: p.x, ly: p.y });
  if (dt > 0) {
    let vx = (p.x - v.lx) / dt,
      vy = (p.y - v.ly) / dt;
    const m = Math.hypot(vx, vy);
    if (m > 700) (vx = 0), (vy = 0); // ışınlanma / yeni koşu: ölçme
    const k = Math.min(1, dt * 6);
    v.x += (vx - v.x) * k;
    v.y += (vy - v.y) * k;
  }
  v.lx = p.x;
  v.ly = p.y;
}
function bossMove(e, p, d, dt) {
  const kind = bossKind(e),
    low = e.hp / e.hpMax < 0.4,
    spd = stat(e, 'speed') * (e.slow ? 1 - e.slow.v : 1);
  let tx, ty, mx, my;
  if (kind === 'brute') {
    // önünü kes: oyuncuya varış süresi kadar ileriyi hedefle (en çok 0.7 sn)
    const q = predict(p, Math.min(0.7, d / Math.max(60, spd)));
    tx = q.x;
    ty = q.y;
    const a = Math.atan2(ty - e.y, tx - e.x);
    mx = Math.cos(a);
    my = Math.sin(a);
    if (e.keep && d <= e.keep * 0.6) mx = my = 0;
  } else {
    // menzilli / büyücü: istenen mesafede kal, etrafında dolan
    const R = kind === 'ranged' ? Math.max(e.keep || 0, 260) : low ? 320 : 220,
      ax = (p.x - e.x) / d,
      ay = (p.y - e.y) / d;
    if ((e._sdT = (e._sdT || 0) - dt) <= 0) {
      e._sd = Math.random() < 0.5 ? 1 : -1; // yana kayma yönü ara sıra değişir
      e._sdT = 1.8 + Math.random() * 2.2;
    }
    const radial = d < R * 0.8 ? -1 : d > R * 1.2 ? 1 : (d - R) / (R * 0.2) * 0.4,
      tang = d < R * 1.6 ? 0.75 : 0.25;
    mx = ax * radial - ay * e._sd * tang;
    my = ay * radial + ax * e._sd * tang;
    const m = Math.hypot(mx, my) || 1;
    mx /= m;
    my /= m;
    tx = p.x;
    ty = p.y;
  }
  // yüz her zaman oyuncuya döner (yetenekler face'e göre atılır)
  const want = Math.atan2(ty - e.y, tx - e.x),
    da = ((want - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
    tr = e.turn * dt;
  e.face += Math.max(-tr, Math.min(tr, da));
  const boost = low ? (kind === 'brute' ? 1.2 : kind === 'caster' && d < 200 ? 1.3 : 1.1) : 1,
    s = spd * boost * dt,
    ox = e.x,
    oy = e.y;
  if (kind === 'brute') {
    // dönüş hızı sınırlı: kolay kaçılabilir kalsın
    e.x += Math.cos(e.face) * s * Math.hypot(mx, my);
    e.y += Math.sin(e.face) * s * Math.hypot(mx, my);
  } else {
    e.x = clampX(e.x + mx * s);
    e.y = clampY(e.y + my * s);
    if (Math.abs(e.x - ox - mx * s) > 0.5 || Math.abs(e.y - oy - my * s) > 0.5) e._sd = -(e._sd || 1); // duvara dayandı: yön değiştir
  }
  return true;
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
