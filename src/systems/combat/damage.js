import { state } from '../../core/state.js';
import { dist, rnd } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { emit } from '../../core/events.js';
import { foes } from '../../core/entity.js';
import { burst, shake } from '../fx.js';
import { addTele } from './telegraph.js';
import { sfx } from '../../core/audio.js';
import { BAL } from '../../data/balance.js';
import { SCRIPTS, checkPhase } from '../boss/bossScripts.js';
import { miniHit } from '../boss/patterns.js';
import { perfectDodge } from '../player/dash.js';
import { ccOn, reach, resistFactor } from './helpers.js';
import { shortNum } from '../../i18n/index.js';

export const DMG_COL = {
  phys: '#ffffff',
  magic: '#6fb4ff',
  poison: '#6be04a',
  void: '#c05bff',
  true: '#ffd84f',
};

// Tüm hasar buradan geçer: backstab -> kritik -> savunma (+void aşındırma) -> hasar azaltma (dr) -> knockback -> on-hit efektleri.
// tags'te 'Status' varsa kritik ve yeni efekt tetiklenmez. o: {dir, type, trueDmg, proc}
export function dealDamage(src, t, amt, tags = [], o = {}) {
  if (t.hp <= 0 || !Number.isFinite(amt)) return 0;
  if (t.absorb && t.absorb.some((g) => tags.includes(g))) {
    // emilim: ateşten can yenileyen ejderha vb.
    const h = amt * 0.5;
    t.hp = Math.min(t.hpMax || t.hp, t.hp + h);
    state.texts.push({
      x: t.x,
      y: t.y - t.r - 4,
      vy: -45,
      t: 0.8,
      col: '#6fd36f',
      text: '+' + Math.round(h) + ' ♥',
    });
    return 0;
  }
  if (t.guard > 0 && src.team === 'p') {
    // boss kalkanı (patterns.js guard): hiç hasar almaz, vuruş sekmesi gösterilir
    if (!(t.guardTxt > state.clock)) {
      t.guardTxt = state.clock + 0.4;
      state.texts.push({ x: t.x, y: t.y - t.r - 6, vy: -40, t: 0.6, col: '#ffd84f', text: 'KALKAN' });
    }
    return 0;
  }
  if (t.invuln > 0) {
    if (!tags.includes('Status') && src !== t) perfectDodge();
    return 0;
  }
  if (t.stance > 0 && src.team === 'p' && !tags.includes('Status')) {
    amt *= 0.25;
    if (!(t.counterCd > 0)) {
      t.counterCd = 0.6;
      state.fx.push({ x: t.x, y: t.y, r: 90, t: 0.25, s: 'slash' });
      dealDamage(t, src, 34 * stat(t, 'damage'), ['Area'], { type: 'phys' });
    }
  } // Baran: karşı duruş   // dash dokunulmazlığı; saldırı değerse mükemmel kaçış
  const status = tags.includes('Status');
  if (
    o.dir !== undefined &&
    t.face !== undefined &&
    Math.cos(o.dir - t.face) > 0.3
  )
    amt *= stat(src, 'backstab', tags);
  if (
    src === state.player &&
    state.cp &&
    state.cp.shadowT > 0 &&
    tags.includes('Weapon')
  ) {
    amt *= 1 + stat(src, 'shadowDmg');
    state.cp.shadowT = 0;
  } // Suikastçı: dash sonrası ilk vuruş
  const fo =
    tags.includes('Weapon') && src.team === 'p' ? stat(src, 'focus', tags) : 0; // odak: aynı hedefe art arda vuruş
  if (fo > 0) {
    const f = (src.fcs ??= { t: null, n: 0 });
    if (f.t === t) f.n = Math.min(5, f.n + 1);
    else {
      f.t = t;
      f.n = 0;
    }
    amt *= 1 + fo * f.n;
  }
  const crit =
    !status && Math.random() < Math.min(1, stat(src, 'critChance', tags));
  if (crit) amt *= stat(src, 'critDmg', tags);
  if (!o.trueDmg) {
    const m = o.type === 'magic',
      shred = 1 - (t.shred ? t.shred.v : 0);
    const pct = Math.min(0.9, stat(src, m ? 'magicPen' : 'armorPen', tags)),
      flat = stat(src, m ? 'magicFlat' : 'lethality', tags);
    amt *=
      100 /
      (100 +
        Math.max(0, stat(t, m ? 'mr' : 'armor') * shred * (1 - pct) - flat));
  }
  if (t.exposed > 0) amt *= 1.6; // bitkin boss daha çok hasar alır
  if (t.dr) amt *= 1 - Math.min(0.8, t.dr);
  if (src.team === 'e' && t === state.player) {
    const cap =
      stat(t, 'maxHp') * (src.boss ? BAL.bossHitCap : BAL.enemyHitCap);
    if (amt > cap) amt = cap;
  } // düşman tek vuruşta öldüremez
  if (t.boss && !t.decoy && t.hpMax > 0) {
    const w = t.dw || (t.dw = { t: -9, s: 0 });
    if (state.clock - w.t >= 1) {
      w.t = state.clock;
      w.s = 0;
    }
    const room = Math.max(0, t.hpMax * ((state.wave?.n || 0) > 20 ? BAL.bossDpsCapLate : BAL.bossDpsCap) - w.s);
    if (amt > room) amt = room;
    w.s += amt;
  } // boss saniyede en çok canının %12'sini (20. turdan sonra %6) kaybeder: tek vuruşta / birkaç saniyede düşmez
  if (t === state.player) state.waveHurt = (state.waveHurt || 0) + amt; // uyarlanabilir zorluk: tur boyunca alınan hasar
  t.hp -= amt;
  if (t.team === 'e' && src.team === 'p' && !t.boss) {
    // uyarlanabilir zorluk: tek vuruşta mı öldü? (waves.js adaptWave)
    const first = !t.hitN;
    t.hitN = (t.hitN || 0) + 1;
    if (t.hp <= 0) {
      state.waveKillsA = (state.waveKillsA || 0) + 1;
      if (first) state.waveOne = (state.waveOne || 0) + 1;
    }
  }
  if (t.mini && src.team === 'p') miniHit(t, amt); // mini boss tepkisi
  t.hurt = 0.12;
  t.barT = 2.5;
  if (o.ab && src.team === 'p')
    (state.abStats[o.ab] ??= { dmg: 0, kills: 0 }).dmg += amt; // skill başına toplam hasar
  const kind = o.type || (o.trueDmg ? 'true' : 'phys');
  if (t.team === 'e') {
    if (state.texts.length > 60) state.texts.shift();
    state.texts.push({
      x: t.x + rnd(-8, 8),
      y: t.y - t.r - 4,
      vy: -45,
      t: 0.7,
      big: crit,
      col: crit ? '#ff3b3b' : DMG_COL[kind] || '#fff',
      text: shortNum(amt), // 1234 → 1,2B (TR) / 1.2K (EN)
    });
    burst(
      t.x,
      t.y,
      DMG_COL[kind] || '#fff',
      crit ? 8 : 3,
      crit ? 230 : 120,
      0.35,
    );
    sfx(crit ? 'crit' : 'hit');
    if (crit) shake(0.18);
  } else {
    state.hitsTaken++;
    state.flash = Math.min(1, state.flash + 0.5);
    shake(0.3);
    sfx('hurt');
    burst(t.x, t.y, '#ff3b3b', 6, 130, 0.4);
  }
  const vamp =
    stat(src, 'omnivamp') +
    (tags.includes('Weapon') ? stat(src, 'lifesteal', tags) : 0);
  if (vamp > 0) src.hp = Math.min(stat(src, 'maxHp'), src.hp + amt * vamp);
  if (o.dir !== undefined && !status) {
    const kb =
      stat(src, 'knockback', tags) * (1 - Math.min(0.95, stat(t, 'kbResist')));
    if (kb > 0) {
      t.kx = (t.kx || 0) + Math.cos(o.dir) * kb;
      t.ky = (t.ky || 0) + Math.sin(o.dir) * kb;
    }
  }
  if (t.script && t.hp > 0) checkPhase(t); // boss fazları
  emit('DamageDealt', {
    source: src,
    target: t,
    amount: amt,
    tags,
    crit,
    type: kind,
  });
  if (!status && !tags.includes('Combo') && t.hp > 0)
    applyStatus(src, t, amt, tags, o);
  if (t.hp <= 0 && !t.dead) {
    const S = t.script && SCRIPTS[t.script];
    if (S && S.onDeath && S.onDeath(t)) return amt;
    t.dead = true;
    if (o.ab && src.team === 'p')
      (state.abStats[o.ab] ??= { dmg: 0, kills: 0 }).kills++;
    if (!tags.includes('Status')) killFx(src, t, amt, tags);
    emit('Kill', { source: src, target: t, tags });
  }
  return amt;
}

// On-hit efektleri (stat + skilin kendi proc'u). effPower güçlendirir, hedefin direnci (res) azaltır, resPen direnci deler.
export function applyStatus(src, t, amt, tags, o) {
  const pow = stat(src, 'effPower'),
    rp = stat(src, 'resPen'),
    px = o.proc || {},
    k = (n) => (stat(src, n, tags) + (px[n] || 0)) * pow;
  const ps = k('poison') * resistFactor(t, 'poison', rp); // ZEHİR: 3 sn DoT
  if (ps > 0) {
    const z = t.poison;
    t.poison = {
      ab: o.ab,
      dps: Math.max((amt * ps) / 3, z ? z.dps : 0),
      t: 3,
      src,
      tick: z ? z.tick : 0.5,
      acc: z ? z.acc : 0,
    };
  }
  const cn = k('chain'); // BÜYÜ: yakındaki 2 düşmana zincir şimşek
  if (cn > 0)
    for (const e of state.ents
      .filter(
        (e) =>
          e.team === t.team &&
          e !== t &&
          e.hp > 0 &&
          !e.isPet &&
          !e.under &&
          dist(e, t) < 170,
      )
      .sort((a, b) => dist(a, t) - dist(b, t))
      .slice(0, 2)) {
      state.lines.push({ x1: t.x, y1: t.y, x2: e.x, y2: e.y, t: 0.18 });
      dealDamage(src, e, amt * cn * resistFactor(e, 'chain', rp), ['Status'], {
        type: 'magic',
        ab: o.ab,
      });
    }
  const sl = k('slow') * resistFactor(t, 'slow', rp); // YAVAŞLATMA
  if (sl > 0.02 && ccOn(t) && (!t.slow || sl >= t.slow.v))
    t.slow = { v: Math.min(0.7, sl), t: 1.5 };
  const vs = k('voidShred') * resistFactor(t, 'void', rp); // VOID: zırh/MR aşındırma + void hasarı
  if (vs > 0.02) {
    t.shred = { v: Math.min(0.6, vs), t: 4 };
    dealDamage(src, t, amt * vs * 0.5, ['Status'], {
      trueDmg: true,
      type: 'void',
      ab: o.ab,
    });
  }
  const bc = stat(src, 'blast', tags) + (px.blast || 0); // PATLAMA: vuruş ihtimalle patlar (hasarın bir kısmı, alan)
  if (bc > 0 && Math.random() < bc) {
    const n = 1 + Math.round(stat(src, 'blastCount', tags)),
      r = 70 * stat(src, 'blastRadius', tags),
      bd = amt * stat(src, 'blastPower', tags);
    const boom = (x, y) => {
      for (const e of foes(src))
        if (reach(x, y, e, r))
          dealDamage(src, e, bd, ['Status', 'Blast'], {
            type: o.type,
            ab: o.ab,
          });
      state.fx.push({ x, y, r, t: 0.25 });
      burst(x, y, '#ffb050', 14, 260, 0.5);
      shake(0.1);
    };
    boom(t.x, t.y);
    for (let i = 1; i < n; i++) {
      const a = rnd(0, 6.28),
        d = rnd(30, 70),
        x = t.x + Math.cos(a) * d,
        y = t.y + Math.sin(a) * d;
      addTele({
        kind: 'circle',
        x,
        y,
        r,
        t: 0.1 + i * 0.1,
        team: src.team,
        quiet: true,
        onEnd: () => boom(x, y),
      });
    }
  }
}

function killFx(src, t, amt, tags) {
  // öldürme efektleri: ölüm patlaması (Asa), dash yenileme (Kılıç)
  if (src.team !== 'p') return;
  const kn = stat(src, 'killNova', tags);
  if (kn > 0) {
    for (const e of foes(src))
      if (e !== t && reach(t.x, t.y, e, 110))
        dealDamage(src, e, amt * kn, ['Status', 'Area'], { type: 'magic' });
    state.fx.push({ x: t.x, y: t.y, r: 110, t: 0.25, s: 'bolt' });
    burst(t.x, t.y, '#c9a8ff', 12, 260, 0.5);
  }
  if (
    tags.includes('Sword') &&
    stat(src, 'refreshDash', tags) > 0 &&
    src.dash &&
    src.dash.charges < Math.round(stat(src, 'dashCharges'))
  )
    src.dash.charges++;
}
