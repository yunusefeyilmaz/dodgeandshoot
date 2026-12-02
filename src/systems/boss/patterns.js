// BOSS SALDIRI KALIPLARI: okunur, telegraph'lı hamleler + "açık verme" pencereleri.
// Boss verisinde pat: [[faz1 hamleleri], [faz2], [faz3]] → bu hamleleri sırayla yapar (update.js her kare runPattern çağırır).
// Bir tur hamle bitince YORULUR (exposed: kıpırdamaz, hasar ×1.6). Bazı hamlelerin kendi açığı var (iniş sonrası sersemleme,
// duvara çarpma, kalkan çöküşü). İyi oynayan = açıklarda vuran = bossu çok daha hızlı öldürür.
// Hamle sırasında boss kilitlidir (lock): yetenek atmaz, yürümez. pat'lı bossun abilities listesi boş tutulur (tek saldırı kaynağı bu dosya).
import { state, dist, toast, rnd } from '../../core/state.js';
import { stat } from '../../core/stats.js';
import { addTele, setCaster } from '../combat/telegraph.js';
import { burst, shake, ring } from '../fx.js';
import { dealDamage } from '../combat/damage.js';
import { clampX, clampY, predict } from '../combat/helpers.js';
import { sfx } from '../../core/audio.js';
import { SCRIPTS } from './bossScripts.js';

const TAU = Math.PI * 2;
const D = (e, k) => k * stat(e, 'damage');
const P = () => state.player;
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
// hamle içindeki zamanlı adımlar (boss ölürse iptal)
const later = (e, t, fn) => (e.patQ ||= []).push({ t, fn });
const hitIn = (e, x, y, r, dmg) => {
  const p = P();
  if (Math.hypot(p.x - x, p.y - y) < r + p.r) dealDamage(e, p, dmg, ['Area'], { type: 'phys' });
};
function shot(e, a, sp, dmg, col, o = {}) {
  state.projs.push({
    x: o.x ?? e.x,
    y: o.y ?? e.y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    dmg,
    type: o.type || 'magic',
    team: 'e',
    src: e,
    tags: ['Projectile'],
    life: o.life || 3.5,
    col,
    size: o.size || 6,
    shape: o.shape,
    pierce: 0,
    hit: new Set(),
  });
}
// boss "açık veriyor": kıpırdamaz, ağır hasar alır (enemyAI exposed'ı düşürür)
export function openUp(e, t, text) {
  e.exposed = Math.max(e.exposed || 0, t);
  e.lock = 0;
  e.chg = null;
  state.texts.push({ x: e.x, y: e.y - e.r - 18, vy: -30, t: 1.2, col: '#ffd84f', text: text || 'AÇIK! ×1.6' });
  ring(e.x, e.y, e.r + 40, '#ffd84f');
}

// ——— HAMLELER: (e, p, k) → süre (sn). k = faz hız çarpanı (faz ilerledikçe telegraph kısalır) ———
export const MOVES = {
  // UÇUP ÇARPMA: havaya kalkar (hedeflenemez), oyuncunun gideceği yere iner. İnişte sersemler → açık.
  leap(e, p, k, o = {}) {
    const n = o.n || 1,
      tt = 1.25 * k;
    e.under = true;
    burst(e.x, e.y, e.col, 22, 260, 0.6);
    sfx('dash');
    for (let i = 0; i < n; i++)
      later(e, i * (tt * 0.75), () => {
        const sp = predict(P(), 0.5),
          r = o.r || 105;
        setCaster(e);
        addTele({
          kind: 'circle',
          x: sp.x,
          y: sp.y,
          r,
          t: tt,
          team: 'e',
          follow: e,
          onEnd: () => {
            e.x = sp.x;
            e.y = sp.y;
            hitIn(e, sp.x, sp.y, r, D(e, o.dmg || 34));
            state.fx.push({ x: sp.x, y: sp.y, r, t: 0.3 });
            burst(sp.x, sp.y, e.col, 34, 340, 0.8);
            shake(0.7);
            if (o.ring) for (let j = 0; j < o.ring; j++) shot(e, (j * TAU) / o.ring, 190, D(e, 10), e.col);
            if (i === n - 1) {
              e.under = false;
              openUp(e, o.stun ?? 1.8, 'İNDİ! AÇIK!');
            }
          },
        });
      });
    return (n - 1) * tt * 0.75 + tt + 0.1;
  },
  // HIZLI ÇARPMA: çizgi uyarısından sonra fırlar; sonunda duvara/yere çarpıp sersemler.
  charge(e, p, k, o = {}) {
    const n = o.n || 1,
      tt = 0.85 * k,
      step = tt + 0.45;
    for (let i = 0; i < n; i++)
      later(e, i * step, () => {
        const a = ang(e, P()),
          len = o.len || 560,
          w = 64;
        setCaster(e);
        addTele({
          kind: 'line',
          x1: e.x,
          y1: e.y,
          x2: e.x + Math.cos(a) * len,
          y2: e.y + Math.sin(a) * len,
          w,
          t: tt,
          team: 'e',
          follow: e,
          onEnd: () => {
            const sp = 1300;
            e.face = a;
            e.dashV = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: len / sp, dmg: D(e, o.dmg || 30), tags: ['Area'] };
            burst(e.x, e.y, e.col, 14, 220, 0.4);
            if (i === n - 1) later(e, len / sp + 0.05, () => { shake(0.5); openUp(e, o.stun ?? 1.6, 'ÇARPTI! AÇIK!'); });
          },
        });
      });
    return (n - 1) * step + tt + 0.6;
  },
  // NEFES: koni uyarısı, sonra o koniye 1.2 sn ateş/zehir püskürtür. Koninin dışına çık!
  breath(e, p, k, o = {}) {
    const tt = 1.0 * k,
      a = ang(e, P()),
      w = o.w || 0.5,
      r = o.r || 420,
      col = o.col || '#ff7a2a';
    setCaster(e);
    addTele({ kind: 'cone', x: e.x, y: e.y, r, a, w, t: tt, team: 'e', follow: e, anchor: e });
    e.face = a;
    const dur = 1.2;
    for (let s = 0; s < dur; s += 0.05)
      later(e, tt + s, () => {
        const aa = a + rnd(-w, w);
        shot(e, aa, rnd(330, 420), D(e, 5), col, { life: r / 360, size: 7, shape: 'petal' });
      });
    return tt + dur + 0.2;
  },
  // KALKAN: sarı kalkanla dokunulmaz olur, mermi dalgaları yollar; kalkan çökünce uzun açık verir.
  guard(e, p, k, o = {}) {
    const waves = o.waves || 3,
      gap = 0.8 * k,
      dur = waves * gap + 0.4;
    e.guard = dur;
    toast(e.name + ' kalkan açtı! Mermilerden kaç, kalkan çökünce vur!');
    for (let i = 0; i < waves; i++)
      later(e, 0.4 + i * gap, () => {
        const n = o.n || 14,
          off = i % 2 ? TAU / n / 2 : 0;
        for (let j = 0; j < n; j++) shot(e, off + (j * TAU) / n, o.sp || 170, D(e, 11), o.col || '#ffd84f', { size: 7 });
        ring(e.x, e.y, 60, '#ffd84f');
      });
    later(e, dur, () => {
      e.guard = 0;
      burst(e.x, e.y, '#ffd84f', 30, 300, 0.7);
      openUp(e, o.stun ?? 2.6, 'KALKAN ÇÖKTÜ!');
    });
    return dur + 0.1;
  },
  // YAĞMUR: oyuncunun çevresine sırayla düşen daireler (zehir havuzu bırakabilir).
  rain(e, p, k, o = {}) {
    const n = o.n || 5,
      r = o.r || 70;
    for (let i = 0; i < n; i++)
      later(e, i * 0.22, () => {
        const pp = P(),
          sp = i === 0 ? { x: pp.x, y: pp.y } : { x: clampX(pp.x + rnd(-200, 200)), y: clampY(pp.y + rnd(-200, 200)) };
        setCaster(e);
        addTele({
          kind: 'circle',
          x: sp.x,
          y: sp.y,
          r,
          t: 1.1 * k,
          team: 'e',
          onEnd: () => {
            hitIn(e, sp.x, sp.y, r, D(e, o.dmg || 22));
            state.fx.push({ x: sp.x, y: sp.y, r, t: 0.25 });
            burst(sp.x, sp.y, o.col || e.col, 14, 200, 0.5);
            if (o.pool)
              state.zones.push({ x: sp.x, y: sp.y, r: r * 0.8, t: 3, team: 'e', src: e, dps: D(e, 10), col: o.col || e.col, tick: 0 });
          },
        });
      });
    return n * 0.22 + 1.1 * k + 0.2;
  },
  // SARMAL: dönen mermi kolları; aralarındaki boşluktan geç.
  spiral(e, p, k, o = {}) {
    const dur = o.dur || 2.6,
      arms = o.arms || 3,
      base = rnd(0, TAU);
    charge0(e, 0.5);
    for (let s = 0; s < dur; s += 0.12)
      later(e, 0.5 + s, () => {
        for (let j = 0; j < arms; j++) shot(e, base + s * (o.spin || 1.6) + (j * TAU) / arms, 190, D(e, 9), o.col || e.col, { size: 6 });
      });
    return 0.5 + dur + 0.2;
  },
  // ÇAĞIRMA: birkaç küçük yardımcı (havuzdaki düşman türü).
  summon(e, p, k, o = {}) {
    charge0(e, 0.6);
    later(e, 0.6, () => {
      for (let i = 0; i < (o.n || 3); i++)
        state.spawnAt && state.spawnAt(o.kind || 'swarmer', e.x + rnd(-70, 70), e.y + rnd(-70, 70));
      ring(e.x, e.y, 120, e.col);
    });
    return 1.0;
  },
};
function charge0(e, t) {
  setCaster(e);
  e.chg = { t, max: t, col: e.col };
}

// Faz: can %66 ve %33 altında hamle listesi değişir, kısa açık verir.
const phaseOf = (e) => (e.hp / e.hpMax < 0.33 ? 2 : e.hp / e.hpMax < 0.66 ? 1 : 0);
export function tickQ(e, dt) {
  if (e.patQ && e.patQ.length) {
    for (const q of e.patQ) q.t -= dt;
    const due = e.patQ.filter((q) => q.t <= 0);
    e.patQ = e.patQ.filter((q) => q.t > 0);
    for (const q of due) if (e.hp > 0) q.fn();
  }
  if (e.guard > 0) e.guard -= dt;
}
export function runPattern(e, p, dt) {
  tickQ(e, dt);
  const ph = Math.min(phaseOf(e), e.pat.length - 1);
  if (ph !== (e.patPh || 0)) {
    e.patPh = ph;
    e.patI = 0;
    if (!(SCRIPTS[e.script] && SCRIPTS[e.script].phases)) toast(e.name + (ph === 2 ? ' son gücüyle saldırıyor!' : ' öfkelendi! Hamleleri hızlandı!'));
    ring(e.x, e.y, 220, e.col);
  }
  if (e.mvT > 0) {
    e.mvT -= dt;
    e.lock = Math.max(e.lock || 0, 0.05);
    return;
  }
  if (e.exposed > 0 || e.under) return;
  if ((e.patGap = (e.patGap ?? 1.5) - dt) > 0) return; // hamleler arası: boss yürür, nefes payı
  const list = e.pat[ph],
    i = e.patI || 0;
  if (i >= list.length) {
    // TUR BİTTİ: yorulur (en büyük açık)
    e.patI = 0;
    e.patGap = 0.6;
    openUp(e, ph === 2 ? 2.2 : 3, e.name.toUpperCase() + ' YORULDU! VUR!');
    return;
  }
  const [id, o] = Array.isArray(list[i]) ? list[i] : [list[i]];
  e.patI = i + 1;
  e.mvT = MOVES[id](e, p, 1 - 0.13 * ph, o || {});
  e.patGap = 1.1 - 0.25 * ph;
}

// ——— MİNİ BOSSLAR: dümdüz yürümezler. Her birinin bir İMZA hamlesi (birkaç saniyede bir) ve bir TEPKİSİ var:
// kısa sürede çok hasar yerlerse (canının %12'si / 1.5 sn) tepki verirler (yana kaçış, karşı darbe, kalkan, arkana ışınlanma).
// Tepkiler de telegraph'lıdır; sonrasında kısa açık verirler. Canı yarıya inince bir kez öfkelenir (daha hızlı).
const REACT = {
  // yana sıçrar ve kaçarken yelpaze mermi atar
  sidestep(e, p) {
    const a = ang(e, p) + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2,
      sp = 700;
    charge0(e, 0.3);
    later(e, 0.3, () => {
      e.dashV = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.25, dmg: 0, tags: ['Area'], hit: true };
      later(e, 0.28, () => {
        const b = ang(e, P());
        for (let i = -2; i <= 2; i++) shot(e, b + i * 0.18, 260, D(e, 8), e.col, { size: 5 });
        openUp(e, 0.8, 'AÇIK!');
      });
    });
    return 0.8;
  },
  // etrafına telegraph'lı karşı darbe; sonra kısa açık
  counter(e) {
    const r = 105;
    setCaster(e);
    addTele({
      kind: 'circle', x: e.x, y: e.y, r, t: 0.7, team: 'e', follow: e, anchor: e,
      onEnd: () => {
        hitIn(e, e.x, e.y, r, D(e, 22));
        state.fx.push({ x: e.x, y: e.y, r, t: 0.25, s: 'slash' });
        shake(0.3);
        openUp(e, 1.1, 'AÇIK!');
      },
    });
    return 0.8;
  },
  // kısa altın kalkan, sonra halka mermi
  shield(e) {
    e.guard = 1.4;
    later(e, 1.4, () => {
      for (let j = 0; j < 10; j++) shot(e, (j * TAU) / 10, 180, D(e, 8), '#ffd84f', { size: 6 });
      openUp(e, 1.0, 'AÇIK!');
    });
    return 1.5;
  },
  // arkana ışınlanır ve keser (yer önce gösterilir)
  blink(e, p) {
    const a = rnd(0, TAU),
      sp = { x: clampX(p.x + Math.cos(a) * 90), y: clampY(p.y + Math.sin(a) * 90) };
    setCaster(e);
    addTele({
      kind: 'circle', x: sp.x, y: sp.y, r: 80, t: 0.75, team: 'e', follow: e,
      onEnd: () => {
        burst(e.x, e.y, e.col, 14, 200, 0.4);
        e.x = sp.x;
        e.y = sp.y;
        hitIn(e, sp.x, sp.y, 80, D(e, 18));
        burst(sp.x, sp.y, e.col, 18, 260, 0.5);
        openUp(e, 0.9, 'AÇIK!');
      },
    });
    return 0.85;
  },
};
export function miniHit(e, amt) {
  // dealDamage'den: oyuncu mini bossa vurdu
  if (!e.react || e.hp <= 0) return;
  const w = (e.rxW ||= { t: state.clock, d: 0 });
  if (state.clock - w.t > 1.5) {
    w.t = state.clock;
    w.d = 0;
  }
  w.d += amt;
  if (w.d < e.hpMax * 0.12 || e.rxCd > 0 || e.mvT > 0 || e.exposed > 0) return;
  w.d = 0;
  e.rxCd = 4;
  e.mvT = REACT[e.react](e, P());
}
export function miniTick(e, p, dt) {
  tickQ(e, dt);
  if (e.rxCd > 0) e.rxCd -= dt;
  if (!e.enraged && e.hp < e.hpMax * 0.5) {
    e.enraged = true;
    e.parts.push({ mods: [{ stat: 'speed', op: 'mul', value: 1.25 }, { stat: 'haste', op: 'add', value: 25 }] });
    state.texts.push({ x: e.x, y: e.y - e.r - 18, vy: -30, t: 1.2, col: '#ff5f5f', text: 'ÖFKELENDİ!' });
    ring(e.x, e.y, 90, '#ff5f5f');
  }
  if (e.mvT > 0) {
    e.mvT -= dt;
    e.lock = Math.max(e.lock || 0, 0.05);
    return;
  }
  if (!e.sig || e.exposed > 0 || e.under) return;
  if ((e.sigT = (e.sigT ?? rnd(2.5, 4)) - dt) > 0) return;
  const [id, o] = e.sig;
  e.sigT = (e.enraged ? 4.5 : 6) + rnd(0, 1.5);
  if (dist(e, p) < 520) e.mvT = MOVES[id](e, p, 1, { ...o, stun: o.stun ?? 1 });
}
