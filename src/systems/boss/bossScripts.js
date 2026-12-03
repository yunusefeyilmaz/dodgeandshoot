import { state, dist, toast, rnd, W, H } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { addTele } from '../combat/telegraph.js';
import { burst, shake, ring } from '../fx.js';
import { dealDamage } from '../combat/damage.js';
import { make } from '../../core/entity.js';
import { ABILITIES } from '../../data/abilities.js';
import { phaseLook, MOVES, tickQ } from './patterns.js';
// Özel boss davranışları. custom:true => varsayılan AI yerine update() çalışır. tick() her karede ek davranış. onDeath() true dönerse ölüm iptal (yeniden doğuş).
// ——— HULUD (kum solucanı) ———
// Yüzeyde kovalar ve birkaç saniyede bir telegraph'lı bir saldırı yapar; sonra yer altına dalar ve çıkınca BİTKİN kalır.
// Saldırılar (faza göre açılır): kum püskürtme (koni), kuyruk savurma, baş hamlesi (çizgi), yer altı avı (toz izi seni kovalar),
// son fazda art arda üç çıkış + asit izi + yavrular.
const W_SAND = '#d9b25a';
function wormMoveTo(e, sp) {
  e.x = sp.x;
  e.y = sp.y;
  e.segs.forEach((g) => {
    g.x = sp.x;
    g.y = sp.y;
  });
}
function wormShot(e, a, sp) {
  state.projs.push({
    x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: 9 * stat(e, 'damage'), type: 'phys',
    team: 'e', src: e, tags: ['Projectile'], life: 2.6, col: W_SAND, size: 6, pierce: 0, hit: new Set(),
  });
}
// yerden çıkış: alanda duran vurulur, kum mermileri saçılır; son çıkışta Hulud bitkin kalır
function emerge(e, sp, last) {
  const ph = e.phaseIdx || 0,
    r = 100;
  if (dist(sp, state.player) < r + 10)
    dealDamage(e, state.player, 40 * stat(e, 'damage'), ['Area'], { type: 'phys' });
  state.fx.push({ x: sp.x, y: sp.y, r, t: 0.3 });
  burst(sp.x, sp.y, e.col, 30, 300, 0.7);
  shake(0.6);
  wormMoveTo(e, sp);
  const n = 8 + ph * 4;
  for (let j = 0; j < n; j++) wormShot(e, (j * Math.PI * 2) / n + rnd(0, 0.3), 200);
  if (!last) return;
  e.under = false;
  e.wstate = 'surface';
  e.wt = ph >= 1 ? 4.5 : 5.5;
  e.act = 1.6;
  e.nAct = 0; // her yüzey turunda en az 2 saldırı, sonra dalış
  e.exposed = ph >= 2 ? 1.4 : 1.8; // bitkinlik kısa (3.2 sn'ydi: çok uzun hareketsiz kalıyordu)
  toast('Hulud bitkin düştü! Başını vur! (hasar ×1.6)'); // BİTKİN penceresi: hareket yok, hasar x1.6
  if (ph >= 2)
    for (let k = 0; k < 4; k++)
      state.spawnAt && state.spawnAt('swarmer', sp.x + rnd(-60, 60), sp.y + rnd(-60, 60));
}
function dive(e, p) {
  // yer altına girer; çıkacağı alan(lar) önce gösterilir. Son fazda üç kez art arda çıkar.
  e.wstate = 'under';
  e.under = true;
  e.breach = (e.phaseIdx || 0) >= 2 ? 3 : 1;
  breach(e, p);
}
function breach(e, p) {
  const ph = e.phaseIdx || 0,
    last = e.breach <= 1,
    spots = [{ x: p.x, y: p.y }];
  if (ph >= 1) spots.push({ x: p.x + rnd(-280, 280), y: p.y + rnd(-280, 280) }); // faz 2: ikinci (sahte) çıkış
  spots.forEach((sp, i) =>
    addTele({
      kind: 'circle', x: sp.x, y: sp.y, r: 100, t: last ? 1.4 : 1.0, team: 'e', follow: e,
      onEnd: () => {
        if (i) {
          if (dist(sp, state.player) < 110) dealDamage(e, state.player, 30 * stat(e, 'damage'), ['Area'], { type: 'phys' });
          burst(sp.x, sp.y, W_SAND, 24, 260, 0.6);
          return;
        }
        emerge(e, sp, last);
        if (!last) {
          e.breach--;
          e.under = true;
          wormLater(e, 0.45, () => breach(e, state.player));
        }
      },
    }),
  );
}
const wormLater = (e, t, fn) => (e.patQ ||= []).push({ t, fn });
// yüzey saldırıları: süre döner (baş o süre durur)
const WORM_ACTS = {
  // kum püskürtme: koni uyarısı, sonra kum mermisi yağmuru
  spit(e, p) {
    return MOVES.breath(e, p, 1, { col: W_SAND, w: 0.45, r: 460, ph: e.phaseIdx || 0 });
  },
  // kum mühürü: çevresindeki dilimler kum fırtınasıyla kapanır (faz 3'te tek açık dilim)
  seal(e, p) {
    return MOVES.seal(e, p, 1, { col: W_SAND, ph: e.phaseIdx || 0 });
  },
  // kum duvarı: arena daralır
  shrink(e, p) {
    return MOVES.shrink(e, p, 1, { ph: e.phaseIdx || 0 });
  },
  // kuyruk savurma: kuyruğun çevresi kızarır, sonra yere vurur
  tail(e) {
    const t = e.segs[e.segs.length - 1],
      tp = { x: t.x, y: t.y };
    addTele({
      kind: 'circle', x: tp.x, y: tp.y, r: 130, t: 0.85, team: 'e', follow: e,
      onEnd: () => {
        if (dist(tp, state.player) < 140) dealDamage(e, state.player, 34 * stat(e, 'damage'), ['Area'], { type: 'phys' });
        state.fx.push({ x: tp.x, y: tp.y, r: 130, t: 0.3 });
        burst(tp.x, tp.y, W_SAND, 26, 300, 0.6);
        shake(0.5);
      },
    });
    return 1.0;
  },
  // baş hamlesi: çizgi uyarısı, sonra baş ileri fırlar; yere çakılınca kısa açık verir
  lunge(e, p) {
    const a = Math.atan2(p.y - e.y, p.x - e.x),
      L = 420;
    addTele({
      kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, w: 70, t: 0.8, team: 'e', follow: e, anchor: e,
      onEnd: () => {
        e.face = a;
        e.lunge = { t: L / 1300, a };
      },
    });
    wormLater(e, 0.8 + L / 1300 + 0.05, () => {
      shake(0.5);
      burst(e.x, e.y, W_SAND, 24, 280, 0.6);
      e.exposed = Math.max(e.exposed || 0, 0.9);
      state.texts.push({ x: e.x, y: e.y - 40, vy: -30, t: 1.2, col: '#ffd84f', text: 'BAŞ AÇIKTA! ×1.6' });
    });
    return 0.8 + L / 1300 + 0.2;
  },
  // yer altı avı: dalar, toz izi seni kovalar; durunca çıkacağı yer gösterilir
  hunt(e) {
    e.wstate = 'hunt';
    e.under = true;
    e.hm = { x: e.x, y: e.y, t: 2.4 };
    toast('Hulud yer altından seni kovalıyor! Toz izinden kaç!');
    return 0;
  },
};
const WORM_LIST = [['spit', 'tail'], ['spit', 'lunge', 'tail', 'hunt'], ['lunge', 'hunt', 'spit', 'tail', 'hunt']]; // kendine özgü: kum, kuyruk, baş hamlesi, yer altı avı
// Faz sistemi (tüm bosslar için ortak): script.phases = [{at: can oranı, text, enter(e)}]
export function checkPhase(e) {
  const S = SCRIPTS[e.script],
    ph = S && S.phases && S.phases[e.phaseIdx || 0];
  if (!ph || e.hp / e.hpMax > ph.at) return;
  e.phaseIdx = (e.phaseIdx || 0) + 1;
  e.phase = e.phaseIdx + 1;
  toast(typeof ph.text === 'function' ? ph.text(e) : ph.text);
  ring(e.x, e.y, 220, e.col);
  burst(e.x, e.y, e.col, 40, 380, 0.8);
  shake(0.8);
  ph.enter(e);
  phaseLook(e, e.phaseIdx);
}
export const SCRIPTS = {
  worm: {
    custom: true,
    // Gövde mermiyi emer (hasar vermez); sadece parlayan BAŞ hasar alır. Yer altından çıkınca BİTKİN kalır.
    phases: [
      {
        at: 0.66,
        text: 'Hulud öfkelendi! Daha hızlı ve iki yerden çıkıyor!',
        enter(e) {
          e.parts.push({ mods: [{ stat: 'speed', op: 'mul', value: 1.25 }] });
          e.wt = 0;
          e.nAct = 2;
        },
      },
      {
        at: 0.33,
        text: 'Hulud çıldırdı! Yolu asitle doluyor, yavrular çıkıyor!',
        enter(e) {
          e.acid = true;
          e.wt = 0;
          e.nAct = 2;
        },
      },
    ],
    init(e) {
      e.segs = Array.from({ length: 16 }, () => ({ x: e.x, y: e.y, r: 17 }));
      e.wstate = 'surface';
      e.wt = 6;
      e.act = 2.5;
      e.exposed = 0;
    },
    update(e, p, dt) {
      tickQ(e, dt); // zamanlı adımlar (çoklu çıkış, nefes, baş hamlesi)
      if (e.exposed > 0) {
        e.exposed -= dt;
        return;
      } // bitkin: kıpırdamaz, zararsız, ağır hasar alır
      if (e.wstate === 'hunt') {
        // toz izi oyuncuya doğru ilerler; süre bitince çıkış alanı gösterilir
        const h = e.hm,
          d = dist(h, p) || 1,
          sp = (230 + (e.phaseIdx || 0) * 40) * dt;
        h.x += ((p.x - h.x) / d) * Math.min(sp, d);
        h.y += ((p.y - h.y) / d) * Math.min(sp, d);
        e.x = h.x;
        e.y = h.y;
        if (Math.random() < 0.7) burst(h.x + rnd(-12, 12), h.y + rnd(-8, 8), W_SAND, 2, 90, 0.4);
        if ((h.t -= dt) <= 0) {
          e.wstate = 'under';
          e.breach = 1;
          const at = { x: h.x, y: h.y };
          addTele({ kind: 'circle', x: at.x, y: at.y, r: 100, t: 0.75, team: 'e', follow: e, onEnd: () => emerge(e, at, true) });
        }
        return;
      }
      if (e.wstate !== 'surface') return;
      if (e.lunge) {
        // baş hamlesi: hızla ileri
        e.x = Math.max(0, Math.min(W, e.x + Math.cos(e.lunge.a) * 1300 * dt));
        e.y = Math.max(0, Math.min(H, e.y + Math.sin(e.lunge.a) * 1300 * dt));
        if ((e.lunge.t -= dt) <= 0) e.lunge = null;
      } else if (!(e.hold > 0)) {
        const want = Math.atan2(p.y - e.y, p.x - e.x),
          da = ((want - e.face + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
          tr = 1.9 * dt;
        e.face += Math.max(-tr, Math.min(tr, da));
        const s = stat(e, 'speed') * (e.slow ? 1 - e.slow.v : 1) * dt;
        e.x += Math.cos(e.face) * s;
        e.y += Math.sin(e.face) * s;
      }
      if (e.hold > 0) e.hold -= dt;
      let px = e.x,
        py = e.y,
        touch = dist(e, p) < e.r + 10;
      for (const g of e.segs) {
        const d = Math.hypot(g.x - px, g.y - py) || 1,
          k = d - 26;
        if (k > 0) {
          g.x -= ((g.x - px) / d) * k;
          g.y -= ((g.y - py) / d) * k;
        }
        px = g.x;
        py = g.y;
        if (dist(g, p) < g.r + 10) touch = true;
      }
      if (e.acid && (e.acidT = (e.acidT || 0) - dt) <= 0) {
        e.acidT = 0.25;
        for (const g of [e, ...e.segs.filter((_, i) => i % 4 === 0)])
          state.zones.push({
            x: g.x,
            y: g.y,
            r: 22,
            t: 3,
            team: 'e',
            src: e,
            dps: 14 * stat(e, 'damage'),
            col: '#7bd94a',
            tick: 0,
          });
      }
      if (touch && !(p.invuln > 0)) {
        p.hp -=
          (12 * (e.contact || 1) * stat(e, 'damage') * dt * 100) /
          (100 + stat(p, 'armor'));
        p.hurt = 0.12;
        state.flash = Math.max(state.flash, 0.3);
        shake(0.12);
      }
      if (!(e.hold > 0) && !e.lunge && (e.act = (e.act ?? 2) - dt) <= 0) {
        // yüzey saldırısı (sırayla); sırasında baş durur
        const L = WORM_LIST[Math.min(2, e.phaseIdx || 0)],
          id = L[(e.actI = ((e.actI ?? -1) + 1) % L.length)];
        e.hold = WORM_ACTS[id](e, p);
        e.nAct = (e.nAct || 0) + 1;
        e.act = 2.4 - (e.phaseIdx || 0) * 0.4 + e.hold;
        if (id === 'hunt') {
          e.wt = 99; // av bitince emerge() yeni dalış sayacını kurar
          return;
        }
      }
      if ((e.wt -= dt) <= 0 && (e.nAct || 0) >= 2 && !(e.hold > 0) && !e.lunge) dive(e, p);
    },
  },
  nel: {
    tick(e) {
      // Nel: arkadaşı ölünce Cero ve yansıtma güçlenir
      const alive = state.ents.filter(
          (x) => x.group === e.group && x !== e && x.hp > 0,
        ).length,
        dead = e.groupN - 1 - alive;
      e.pw = 1 + dead * 0.7;
      if (dead < 1) return;
      e.reflectCd = (e.reflectCd || 0) - (state.dt || 1 / 60);
      if (e.reflectCd > 0) return;
      for (const pr of state.projs)
        if (pr.team === 'p' && dist(pr, e) < e.r + 14) {
          pr.team = 'e';
          pr.src = e;
          pr.vx *= -1.3;
          pr.vy *= -1.3;
          pr.dmg *= 1 + dead * 0.6;
          pr.hit = new Set();
          pr.life = 2.5;
          pr.col = '#ff9ad5';
          e.reflectCd = 6 - dead * 1.5;
          ring(e.x, e.y, 60, '#ff9ad5');
          burst(e.x, e.y, '#ff9ad5', 12, 200, 0.4);
          break;
        }
    },
  },
  itsugo: {
    tick(e, p, dt) {
      if (e.crimson && Math.random() < 0.6) {
        // Kızıl Mod: bedenden ve kılıçtan kıvılcımlar yükselir
        state.parts.push({ x: e.x + rnd(-e.r, e.r), y: e.y + rnd(-e.r, e.r * 0.6), vx: rnd(-20, 20), vy: rnd(-90, -40), t: 0.6, max: 0.6, col: Math.random() < 0.5 ? '#ff3a2a' : '#ffb040', r: 2 });
      }
      if (e.phase === 2 && e.dashV) {
        e.trail = (e.trail || 0) - dt;
        if (e.trail <= 0) {
          e.trail = 0.06;
          state.zones.push({
            x: e.x,
            y: e.y,
            r: 32,
            t: 4,
            team: 'e',
            src: e,
            dps: 22 * stat(e, 'damage'),
            col: '#ff7a2a',
            tick: 0,
          });
        }
      }
    },
    onDeath(e) {
      // ilk ölümde yeniden doğar: daha hızlı, güçlü, hilal dalgası + dash zinciri + yanan iz
      if (e.revived) return false;
      e.revived = true;
      e.phase = 2;
      e.hp = e.hpMax * 0.85;
      e.name = 'Itsugo · Kızıl Mod';
      e.col = '#ff5a3a';
      // görünüm: gerçekten kızıl (sprite kırmızı siluetle boyanır) ve kılıç/beden parlar
      e.crimson = true;
      e.tint = '#ff1a1a';
      e.tintA = 0.5;
      e.glow = '#ff2a1a';
      // yeni saldırı kalıbı: yanan çarpmalar, ışınlanıp kesme, kızıl süpürme
      if (e.patCrimson) {
        e.pat = e.patCrimson;
        e.patI = 0;
        e.patPh = 0;
        e.patQ = [];
        e.mvT = 0;
        e.under = false;
      }
      e.dashV = null;
      e.lock = 0;
      e.parts.push({
        mods: [
          { stat: 'damage', op: 'mul', value: 1.5 },
          { stat: 'speed', op: 'mul', value: 1.35 },
        ],
      });
      for (const id of ['crescent', 'iaido2']) {
        e.abilities.push(ABILITIES[id]);
        e.cd[id] = 1;
      }
      toast('Itsugo yeniden doğdu!');
      ring(e.x, e.y, 200, '#ff5a3a');
      burst(e.x, e.y, '#ff5a3a', 50, 400, 0.9);
      shake(0.9);
      return true;
    },
  },
};

// ORTAK BOSS ŞABLONU (özel scripti olmayan tüm bosslar): %66 ve %33 canda fazlar; her faz geçişinde boss BİTKİN düşer (hasar x1.6, hareket/skill yok)
SCRIPTS.generic = {
  phases: [
    {
      at: 0.66,
      text: (e) => e.name + ' öfkelendi! Bitkin düştü, şimdi vur!',
      enter(e) {
        e.parts.push({
          mods: [
            { stat: 'speed', op: 'mul', value: 1.15 },
            { stat: 'haste', op: 'add', value: 20 },
          ],
        });
        e.exposed = 2.5;
      },
    },
    {
      at: 0.33,
      text: (e) => e.name + ' çıldırdı! Yavrular çağrıldı!',
      enter(e) {
        e.parts.push({
          mods: [
            { stat: 'speed', op: 'mul', value: 1.15 },
            { stat: 'haste', op: 'add', value: 30 },
            { stat: 'damage', op: 'mul', value: 1.2 },
          ],
        });
        e.exposed = 2;
        for (let i = 0; i < 4; i++)
          state.spawnAt &&
            state.spawnAt('swarmer', e.x + rnd(-60, 60), e.y + rnd(-60, 60));
      },
    },
  ],
};
SCRIPTS.nel.phases = SCRIPTS.itsugo.phases = SCRIPTS.generic.phases;

// DEMİR TİTAN: 3 kalkan kristali varken hasarın %80'i emilir. Hepsi kırılınca kalkan düşer ve Titan BİTKİN kalır. Fazlarda kristaller yenilenir.
function spawnCrystals(e) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + rnd(0, 1),
      c = make({
        team: 'e',
        x: e.x + Math.cos(a) * 170,
        y: e.y + Math.sin(a) * 170,
        r: 16,
        col: '#6fe0ff',
        shape: 'diamond',
        base: { speed: 0, armor: 0, mr: 0, damage: 1, kbResist: 0.9 },
      });
    c.hpMax = c.hp = e.hpMax * 0.05;
    c.crystal = true;
    c.owner = e;
    c.name = 'Kristal';
    c.xp = 0;
    c.coin = 0;
    c.script = 'crystal';
    c.custom = true;
    c.res = { slow: 0.9, poison: 0.9, void: 0.9, chain: 0.9 };
    state.ents.push(c);
  }
  burst(e.x, e.y, '#6fe0ff', 24, 300, 0.6);
}
SCRIPTS.crystal = { custom: true, update() {} };
SCRIPTS.pat = {}; // saldırı kalıplı bosslar: fazları ve hamleleri boss/patterns.js yönetir
SCRIPTS.titan = {
  phases: [
    {
      at: 0.66,
      text: 'Titan kristalleri yeniledi!',
      enter(e) {
        spawnCrystals(e);
      },
    },
    {
      at: 0.33,
      text: 'Titan kristalleri yeniledi! Daha hızlı!',
      enter(e) {
        e.parts.push({ mods: [{ stat: 'speed', op: 'mul', value: 1.2 }] });
        spawnCrystals(e);
      },
    },
  ],
  init(e) {
    e.baseDr = e.dr;
    spawnCrystals(e);
    toast('Kalkan kristallerini kır!');
  },
  tick(e) {
    const n = state.ents.reduce(
      (a, c) => a + (c.crystal && c.owner === e && c.hp > 0 ? 1 : 0),
      0,
    );
    if (n > 0) {
      e.dr = 0.8;
      e.shielded = true;
    } else {
      e.dr = e.baseDr;
      if (e.shielded) {
        e.shielded = false;
        e.exposed = 3.5;
        toast('Kalkan kırıldı! Titan bitkin!');
      }
    }
  },
};

// ——— F3: anime bossları ———
const addAb = (e, ...ids) =>
  ids.forEach((id) => {
    e.abilities.push(ABILITIES[id]);
    e.cd[id] = 1;
  });
const bump = (e, mods) => e.parts.push({ mods });
const M = (stat, op, value) => ({ stat, op, value });
// Garu: arada KARŞI DURUŞA geçer (beyaz). O sırada vurursan hasarın %25'i işler ve sana karşılık verir: dur ve bekle!
SCRIPTS.garu = {
  phases: [
    {
      at: 0.66,
      text: 'Garu kendini ısıtıyor! Daha hızlı!',
      enter(e) {
        bump(e, [M('speed', 'mul', 1.2), M('attackSpeed', 'mul', 1.25)]);
        e.exposed = 2;
        e.stance = 0;
      },
    },
    {
      at: 0.33,
      text: 'Garu son hamlesinde! Karşı duruşlar sıklaşıyor!',
      enter(e) {
        bump(e, [M('damage', 'mul', 1.3), M('speed', 'mul', 1.15)]);
        e.stanceEvery = 4.5;
        e.exposed = 1.5;
        e.stance = 0;
      },
    },
  ],
  tick(e, p, dt) {
    e.counterCd = Math.max(0, (e.counterCd || 0) - dt);
    e.stanceT = (e.stanceT ?? 5) - dt;
    if (e.stance > 0) e.stance = Math.max(0, e.stance - dt);
    else if (e.stanceT <= 0 && !(e.exposed > 0) && !e.under) {
      e.stanceT = e.stanceEvery || 7;
      e.stance = 2;
      toast('Garu karşı duruşta! Saldırma, atılarak uzaklaş!');
      ring(e.x, e.y, 90, '#ffffff');
    }
    e.col = e.stance > 0 ? '#ffffff' : '#d9a35a';
  },
};
// Kenpaçi: gözbağını söker, ruhani baskı alanı büyür (arena: aura)
SCRIPTS.kenpachi = {
  phases: [
    {
      at: 0.5,
      text: 'Kenpaçi gözbağını söktü! Baskı alanı büyüdü!',
      enter(e) {
        bump(e, [M('damage', 'mul', 1.3), M('speed', 'mul', 1.2)]);
        e.exposed = 1.5;
        e.col = '#ff2a2a';
      },
    },
    {
      at: 0.25,
      text: 'Kenpaçi sınırsız güçte! Yaklaşma!',
      enter(e) {
        bump(e, [M('haste', 'add', 40), M('attackSpeed', 'mul', 1.25)]);
        e.exposed = 1;
      },
    },
  ],
};
// Ayzen: Kyoka Suigetsu — gerçek Ayzen'in kopyaları (1 can, dokununca/vurulunca patlar). Gerçeğini bul!
function decoys(e, n) {
  for (let i = 0; i < n; i++) {
    const c = make({
      team: 'e',
      x: e.x + rnd(-130, 130),
      y: e.y + rnd(-130, 130),
      r: e.r,
      col: e.col,
      shape: e.shape,
      base: { speed: 95, armor: 0, mr: 0, damage: 1.2, kbResist: 0.2 },
    });
    c.hpMax = c.hp = 1;
    c.name = e.name;
    c.decoy = true;
    c.xp = 0;
    c.coin = 0;
    c.contact = 1.5;
    c.deathBlast = { radius: 90, damage: 30 };
    c.res = {};
    state.ents.push(c);
  }
  burst(e.x, e.y, '#c08aff', 20, 260, 0.6);
}
SCRIPTS.ayzen = {
  phases: [
    {
      at: 0.7,
      text: 'Kyoka Suigetsu! Sahte Ayzenler belirdi — gerçeği bul!',
      enter(e) {
        decoys(e, 3);
        bump(e, [M('haste', 'add', 20)]);
        e.exposed = 2;
      },
    },
    {
      at: 0.4,
      text: 'Sahte Ayzen sürüsü! Gerçeğin canı çubukta!',
      enter(e) {
        decoys(e, 5);
        bump(e, [M('damage', 'mul', 1.25)]);
        addAb(e, 'senbon');
        e.exposed = 1.5;
      },
    },
  ],
  onDeath(e) {
    for (const c of state.ents) if (c.decoy) c.hp = 0;
    return false;
  },
};
// Frizo: 4 form. Her dönüşümde daha güçlü ve yeni skiller
const FORMS = [
  [
    'Frizo · 2. Form',
    '#ff8ae0',
    'deathball',
    'Frizo ikinci formuna dönüştü! Ölüm Topu geliyor!',
  ],
  [
    'Frizo · 3. Form',
    '#b0ff8a',
    'quake',
    'Frizo üçüncü formda! Yer sarsılıyor!',
  ],
  [
    'Frizo · Tam Güç',
    '#ffd84f',
    'ring',
    'FRİZO TAM GÜÇTE! Her şey daha hızlı!',
  ],
];
SCRIPTS.frizo = {
  phases: [0.75, 0.5, 0.25].map((at, i) => ({
    at,
    text: FORMS[i][3],
    enter(e) {
      e.name = FORMS[i][0];
      e.col = FORMS[i][1];
      e.r += 3;
      bump(e, [
        M('speed', 'mul', 1.15),
        M('damage', 'mul', 1.2),
        M('haste', 'add', 15),
      ]);
      addAb(e, FORMS[i][2]);
      e.exposed = 2;
    },
  })),
};
// Ulkiora: Segunda Etapa
SCRIPTS.ulkiora = {
  phases: [
    {
      at: 0.66,
      text: 'Ulkiora ciddileşti!',
      enter(e) {
        bump(e, [M('haste', 'add', 20)]);
        e.exposed = 2;
      },
    },
    {
      at: 0.4,
      text: 'SEGUNDA ETAPA! Ulkiora gerçek formunu açtı!',
      enter(e) {
        e.name = 'Ulkiora · Segunda Etapa';
        e.col = '#2a2a3a';
        e.r = Math.round(e.r * 1.15);
        bump(e, [M('damage', 'mul', 1.4), M('speed', 'mul', 1.15)]);
        addAb(e, 'lanza', 'fan');
        e.exposed = 2;
      },
    },
  ],
};
// Sukuno: Kutsal Mabet (arena: domain, 2. fazdan sonra iki kat çizgi) + Kesik Yelpazesi
SCRIPTS.sukuno = {
  phases: [
    {
      at: 0.66,
      text: 'KUTSAL MABET! Kesik çizgileri sıklaştı!',
      enter(e) {
        bump(e, [M('damage', 'mul', 1.2), M('haste', 'add', 25)]);
        e.exposed = 1.5;
      },
    },
    {
      at: 0.33,
      text: 'Sukuno son kozunu oynuyor! Yelpaze kesikleri başladı!',
      enter(e) {
        bump(e, [M('speed', 'mul', 1.2), M('haste', 'add', 40)]);
        addAb(e, 'cleavefan');
        e.exposed = 1;
      },
    },
  ],
};
