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
import { damageObstacle } from '../run/obstacles.js';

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
// haritayla etkileşim: büyük darbeler yakındaki engelleri (taş, ağaç, sütun) sarsar/kırar
function smash(x, y, r, n = 2) {
  for (const o of state.obstacles || []) if (Math.hypot(o.x - x, o.y - y) < r + (o.R || 30)) damageObstacle(o, n);
}
// boss "açık veriyor": kıpırdamaz, ağır hasar alır (enemyAI exposed'ı düşürür)
export function openUp(e, t, text) {
  e.exposed = Math.max(e.exposed || 0, t);
  e.lock = 0;
  e.chg = null;
  state.texts.push({ x: e.x, y: e.y - e.r - 18, vy: -30, t: 1.2, col: '#ffd84f', text: text || 'AÇIK! ×1.6' });
  ring(e.x, e.y, e.r + 40, '#ffd84f');
}

// ——— HAMLELER: (e, p, k, o) → süre (sn). k = faz hız çarpanı (faz ilerledikçe telegraph kısalır).
// o.ph = faz (0-2): her hamle fazla GÜÇLENİR (daha çok yön, ikinci dalga, iz bırakma...). Faz 3'te nefes 3 yöne birden atılır vb. ———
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
            const ph = o.ph || 0,
              nr = o.ring || ph * 6; // faz 2+: inişte halka mermi
            for (let j = 0; j < nr; j++) shot(e, (j * TAU) / nr, 190, D(e, 10), e.col);
            if (ph >= 2) state.arena.waves.push({ x: sp.x, y: sp.y, r: 20, speed: 330, w: 28, dmg: 24, col: e.col, hit: false, src: e }); // faz 3: şok dalgası (atılarak geç)
            smash(sp.x, sp.y, r);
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
            const ph = o.ph || 0,
              x0 = e.x,
              y0 = e.y;
            later(e, len / sp, () => {
              if (ph >= 1)
                // faz 2+: geçtiği yerde yanan iz bırakır
                for (let d = 40; d < Math.hypot(e.x - x0, e.y - y0); d += 48)
                  state.zones.push({ x: x0 + Math.cos(a) * d, y: y0 + Math.sin(a) * d, r: 26, t: 2.6 + ph * 0.6, team: 'e', src: e, dps: D(e, 12), col: e.col, tick: 0 });
              smash(e.x, e.y, 70);
              if (ph >= 2) for (let j = 0; j < 10; j++) shot(e, (j * TAU) / 10, 200, D(e, 9), e.col); // faz 3: çarpınca halka mermi
            });
            if (i === n - 1) later(e, len / sp + 0.05, () => { shake(0.5); openUp(e, o.stun ?? 1.6, 'ÇARPTI! AÇIK!'); });
          },
        });
      });
    return (n - 1) * step + tt + 0.6;
  },
  // NEFES: koni uyarısı, sonra o koniye 1.2 sn ateş/zehir püskürtür. Koninin dışına çık!
  // Faz 2: önüne + arkasına. Faz 3: DÖRT yönden ÜÇÜNE birden (tek bir çeyrek açık kalır → oraya kaç!).
  breath(e, p, k, o = {}) {
    const ph = o.ph || 0,
      nd = o.dirs ?? (ph >= 2 ? 3 : ph >= 1 ? 2 : 1),
      tt = (1.0 + (nd > 1 ? 0.25 : 0)) * k,
      a = ang(e, P()),
      r = o.r || 420,
      col = o.col || '#ff7a2a';
    let w = o.w || 0.5,
      dirs = [a];
    if (nd === 2) dirs = [a, a + Math.PI];
    else if (nd >= 3) {
      const skip = 1 + Math.floor(Math.random() * 3); // oyuncuya bakan koni hep var; diğer üç çeyrekten biri açık
      dirs = [0, 1, 2, 3].filter((j) => j !== skip).map((j) => a + (j * TAU) / 4);
      w = Math.max(w, TAU / 8);
    }
    setCaster(e);
    for (const d of dirs) addTele({ kind: 'cone', x: e.x, y: e.y, r, a: d, w, t: tt, team: 'e', follow: e, anchor: e });
    if (nd >= 3) toast(e.name + ' her yöne püskürtüyor! Açık kalan tarafa kaç!');
    e.face = a;
    const dur = 1.2,
      step = nd > 1 ? 0.07 : 0.05;
    for (let s = 0; s < dur; s += step)
      later(e, tt + s, () => {
        for (const d of dirs) shot(e, d + rnd(-w, w), rnd(330, 420), D(e, 5), col, { life: r / 360, size: 7, shape: 'petal' });
      });
    return tt + dur + 0.2;
  },
  // KALKAN: sarı kalkanla dokunulmaz olur, mermi dalgaları yollar; kalkan çökünce uzun açık verir.
  guard(e, p, k, o = {}) {
    const waves = (o.waves || 3) + (o.ph || 0),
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
    const n = (o.n || 5) + 2 * (o.ph || 0),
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
      arms = (o.arms || 3) + (o.ph || 0),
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
      for (let i = 0; i < (o.n || 3) + (o.ph || 0); i++)
        state.spawnAt && state.spawnAt(o.kind || 'swarmer', e.x + rnd(-70, 70), e.y + rnd(-70, 70));
      ring(e.x, e.y, 120, e.col);
    });
    return 1.0;
  },
  // IŞINLANMA: gideceği yer önce gösterilir. away: oyuncudan uzağa kaçar (geride kan havuzu bırakabilir),
  // değilse oyuncunun arkasına çıkıp keser. nova: varınca halka mermi.
  blink(e, p, k, o = {}) {
    const tt = (o.t || 0.7) * k,
      pp = P(),
      a = o.away ? ang(pp, e) + rnd(-0.9, 0.9) : rnd(0, TAU),
      d = o.away ? rnd(300, 420) : 100,
      sp = { x: clampX(pp.x + Math.cos(a) * d), y: clampY(pp.y + Math.sin(a) * d) },
      col = o.col || e.col;
    setCaster(e);
    addTele({ kind: 'circle', x: sp.x, y: sp.y, r: o.away ? 60 : 85, t: tt, team: 'e', follow: e });
    burst(e.x, e.y, col, 20, 240, 0.5);
    if (o.pool)
      state.zones.push({ x: e.x, y: e.y, r: 70, t: 5, team: 'e', src: e, dps: D(e, 14), col, tick: 0 });
    e.under = true; // ışınlanırken hedeflenemez
    later(e, tt, () => {
      e.under = false;
      e.x = sp.x;
      e.y = sp.y;
      burst(sp.x, sp.y, col, 24, 280, 0.5);
      if (!o.away) {
        hitIn(e, sp.x, sp.y, 85, D(e, o.dmg || 24));
        state.fx.push({ x: sp.x, y: sp.y, r: 85, t: 0.25, s: 'slash' });
      }
      const nn = o.nova || (o.ph || 0) * 6; // faz 2+: varınca halka mermi
      for (let j = 0; j < nn; j++) shot(e, (j * TAU) / nn, 200, D(e, 9), col, { size: 6 });
      if (!o.away) openUp(e, o.stun ?? 0.9, 'AÇIK!');
    });
    return tt + 0.25;
  },
  // PATLAMA HALKASI: bossun çevresi önce kızarır → içeride kalan vurulur, dışarı halka mermi. Uzaklaş!
  nova(e, p, k, o = {}) {
    const r = o.r || 200,
      tt = (o.t || 1.1) * k,
      col = o.col || e.col;
    setCaster(e);
    addTele({
      kind: 'circle', x: e.x, y: e.y, r, t: tt, team: 'e', follow: e, anchor: e,
      onEnd: () => {
        hitIn(e, e.x, e.y, r, D(e, o.dmg || 32));
        state.fx.push({ x: e.x, y: e.y, r, t: 0.3 });
        burst(e.x, e.y, col, 40, 380, 0.7);
        shake(0.5);
        const ph = o.ph || 0,
          n = Math.round((o.n || 16) * (1 + 0.25 * ph));
        for (let j = 0; j < n; j++) shot(e, (j * TAU) / n, 210, D(e, 9), col, { size: 6 });
        if (ph >= 1)
          // faz 2+: ikinci (kaydırılmış) halka
          later(e, 0.35, () => {
            for (let j = 0; j < n; j++) shot(e, ((j + 0.5) * TAU) / n, 180, D(e, 9), col, { size: 6 });
          });
        smash(e.x, e.y, r * 0.7, 1);
        if (o.pool) state.zones.push({ x: e.x, y: e.y, r: r * 0.6, t: 4, team: 'e', src: e, dps: D(e, 12), col, tick: 0 });
      },
    });
    e.chg = { t: tt, max: tt, col };
    return tt + 0.3;
  },
  // KAN BAĞI: boss menzildeyken oyuncuya bağ kurar, canını emip kendini iyileştirir. Kırmızı çemberden ÇIK.
  siphon(e, p, k, o = {}) {
    const dur = o.dur || 2.6,
      R = (o.range || 340) + (o.ph || 0) * 40,
      col = o.col || '#ff2a4a';
    setCaster(e);
    addTele({ kind: 'circle', x: e.x, y: e.y, r: R, t: dur, team: 'e', follow: e, anchor: e });
    toast(e.name + ' kan bağı kuruyor! Çemberden çık!');
    for (let s = 0; s < dur; s += 0.25)
      later(e, s, () => {
        const q = P();
        if (Math.hypot(q.x - e.x, q.y - e.y) > R) return;
        state.lines.push({ x1: e.x, y1: e.y, x2: q.x, y2: q.y, t: 0.26, max: 0.26, col, w: 4 });
        const got = dealDamage(e, q, D(e, o.dmg || 5), ['Status', 'Area'], { trueDmg: true, type: 'magic' });
        if (got > 0) e.hp = Math.min(e.hpMax, e.hp + got * (o.heal || 3));
      });
    later(e, dur, () => openUp(e, o.stun ?? 1.6, 'BAĞ KOPTU! AÇIK!'));
    return dur + 0.2;
  },
  // ÇAPRAZ KESİK: oyuncunun olduğu yerden geçen X kesikleri (n kez, her seferinde döner)
  slashX(e, p, k, o = {}) {
    const n = o.n || 1,
      tt = (o.t || 0.85) * k,
      step = tt * 0.7;
    for (let i = 0; i < n; i++)
      later(e, i * step, () => {
        const q = P(),
          base = rnd(0, Math.PI);
        setCaster(e);
        for (const off of (o.ph || 0) >= 2 ? [0, Math.PI / 3, (2 * Math.PI) / 3] : [0, Math.PI / 2]) {
          const a = base + off,
            L = 520;
          addTele({
            kind: 'line', x1: q.x - Math.cos(a) * L, y1: q.y - Math.sin(a) * L, x2: q.x + Math.cos(a) * L, y2: q.y + Math.sin(a) * L,
            w: o.w || 48, t: tt, team: 'e', follow: e,
            onEnd: () => {
              const pp = P(),
                dx = Math.cos(a),
                dy = Math.sin(a),
                perp = Math.abs((pp.x - q.x) * dy - (pp.y - q.y) * dx);
              if (perp < (o.w || 48) / 2 + pp.r) dealDamage(e, pp, D(e, o.dmg || 26), ['Area'], { type: 'phys' });
              state.fx.push({ x: q.x, y: q.y, r: 70, t: 0.25, s: 'slash' });
              shake(0.15);
            },
          });
        }
      });
    return (n - 1) * step + tt + 0.3;
  },
  // SÜPÜRME: bossun önünde yay boyunca sırayla patlayan ışınlar (bir yandan öbür yana kayar → ters yöne kaç)
  sweep(e, p, k, o = {}) {
    const n = o.n || 7,
      spread = o.spread || 1.4,
      tt = (o.t || 0.9) * k,
      a0 = ang(e, P()),
      dir = Math.random() < 0.5 ? 1 : -1,
      col = o.col || e.col;
    const ph = o.ph || 0,
      mir = ph >= 1 && !o.noMir ? [0, Math.PI] : [0]; // faz 2+: arkasına da süpürür
    setCaster(e);
    if (ph >= 2 && !o.second)
      // faz 3: ters yönde ikinci süpürme
      later(e, tt + n * 0.12 + 0.15, () => MOVES.sweep(e, P(), k, { ...o, ph: 1, second: true, noMir: true }));
    for (const m of mir)
    for (let i = 0; i < n; i++) {
      const a = m + a0 + dir * (o.second ? -1 : 1) * (-spread / 2 + (spread * i) / (n - 1)),
        L = o.len || 900;
      addTele({
        kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, w: o.w || 40,
        t: tt + i * 0.12, team: 'e', follow: e, anchor: e,
        onEnd: () => {
          const pp = P(),
            dx = Math.cos(a),
            dy = Math.sin(a),
            along = (pp.x - e.x) * dx + (pp.y - e.y) * dy,
            perp = Math.abs((pp.x - e.x) * dy - (pp.y - e.y) * dx);
          if (along > 0 && along < L && perp < (o.w || 40) / 2 + pp.r) dealDamage(e, pp, D(e, o.dmg || 22), ['Area'], { type: 'magic' });
          burst(e.x + dx * 120, e.y + dy * 120, col, 6, 200, 0.3);
        },
      });
    }
    return tt + n * 0.12 + 0.3 + (ph >= 2 && !o.second ? tt + n * 0.12 : 0);
  },
  // GİRDAP: oyuncuyu bossa doğru çeker (atılarak kurtul), sonunda patlama halkası
  vortex(e, p, k, o = {}) {
    const dur = o.dur || 2.2;
    toast(e.name + ' seni çekiyor! Atılarak kurtul!');
    for (let s = 0; s < dur; s += 1 / 30)
      later(e, s, () => {
        const q = P(),
          d = Math.hypot(e.x - q.x, e.y - q.y) || 1;
        if (q.dashV || d < 40) return;
        const f = (o.force || 150) * (1 + 0.15 * (o.ph || 0));
        q.x = clampX(q.x + ((e.x - q.x) / d) * f / 30);
        q.y = clampY(q.y + ((e.y - q.y) / d) * f / 30);
      });
    later(e, dur * 0.45, () => (e.mvT = Math.max(e.mvT || 0, MOVES.nova(e, p, k, { r: (o.r || 170) + (o.ph || 0) * 30, col: o.col, n: o.n || 12, t: dur * 0.55, ph: o.ph }))));
    return dur + 0.4;
  },
  // MÜHÜR (bölge kapatma): boss çevresindeki alanı 6 dilime böler; bazı dilimler uyarıdan sonra birkaç saniye
  // kapanır (içinde duran can kaybeder). Faz 1: 2 dilim, faz 2: 3 dilim, faz 3: 6'dan 5'i kapanır, TEK açık dilim kalır.
  seal(e, p, k, o = {}) {
    const ph = o.ph || 0,
      N = 6,
      sw = TAU / N,
      cx = e.x,
      cy = e.y,
      R = o.r || 1400,
      a0 = rnd(0, TAU),
      pa = ang({ x: cx, y: cy }, P()),
      pi = Math.floor(((((pa - a0) % TAU) + TAU) % TAU) / sw),
      col = o.col || e.col,
      tt = ph >= 2 ? 2.3 : 1.7;
    let shut;
    if (ph >= 2) {
      const open = (pi + (Math.random() < 0.5 ? 1 : -1) * (1 + Math.floor(Math.random() * 2)) + N) % N; // 1-2 dilim ötede
      shut = [...Array(N).keys()].filter((i) => i !== open);
    } else if (ph >= 1) shut = [0, 2, 4].map((j) => (pi + j) % N);
    else shut = [pi, (pi + 3) % N];
    setCaster(e);
    charge0(e, tt);
    for (const i of shut) addTele({ kind: 'cone', x: cx, y: cy, r: R, a: a0 + (i + 0.5) * sw, w: sw / 2, t: tt, team: 'e', follow: e });
    toast(ph >= 2 ? e.name + ' alanı mühürlüyor! TEK açık bölgeye koş!' : e.name + ' bölgeleri mühürlüyor! Kızaran dilimlerden çık!');
    later(e, tt, () => {
      const dur = o.dur || 5 - ph * 0.5;
      for (const i of shut) {
        const s = { x: cx, y: cy, a: a0 + (i + 0.5) * sw, w: sw / 2, r: R, t: dur, max: dur, col, src: e, tk: 0 };
        state.arena.seals.push(s);
        if (inSeal(s, P())) dealDamage(e, P(), D(e, 22), ['Area'], { type: 'magic' });
      }
      shake(0.5);
      ring(cx, cy, 140, col);
    });
    return tt + 0.3;
  },
  // DARALMA: arena boss ile oyuncunun ortasında bir çembere küçülür; dışarıda kalan can kaybeder. Bir süre sonra açılır.
  shrink(e, p, k, o = {}) {
    const A = state.arena;
    if (A.ring) return 0.1; // zaten daralmış (Kronos vb.)
    const ph = o.ph || 0,
      q = P(),
      r0 = Math.max(720, Math.hypot(e.x - q.x, e.y - q.y) / 2 + 420);
    A.ring = { x: clampX((e.x + q.x) / 2), y: clampY((e.y + q.y) / 2), r: r0, maxR: r0, minR: (o.minR || 330) - ph * 40, ph: 'shrink', t: 0, temp: o.dur || 11 + ph * 2, sp: 70 + ph * 20, src: e };
    toast(e.name + ' arenayı daraltıyor! Çemberin içinde kal!');
    charge0(e, 0.8);
    shake(0.4);
    return 0.9;
  },
};
// imza hamleleri (boss/signatures.js) bu yardımcıları kullanır
export { later, hitIn, shot, smash, D, P, ang, charge0 };
// oyuncu mühürlü dilimin içinde mi?
export const inSeal = (s, q) => {
  const d = Math.hypot(q.x - s.x, q.y - s.y);
  if (d > s.r) return false;
  if (d < 24) return true;
  const da = Math.abs(((Math.atan2(q.y - s.y, q.x - s.x) - s.a + Math.PI * 3) % TAU) - Math.PI);
  return da <= s.w;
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
    phaseLook(e, ph);
    if (!(SCRIPTS[e.script] && SCRIPTS[e.script].phases)) toast(e.name + (ph === 2 ? ' son gücüyle saldırıyor!' : ' öfkelendi! Hamleleri hızlandı!'));
    ring(e.x, e.y, 220, e.col);
  }
  if (e.mvT > 0) {
    e.mvT -= dt;
    e.lock = Math.max(e.lock || 0, 0.05);
    return;
  }
  if (e.exposed > 0 || e.under) return;
  if (e.fleeCd > 0) e.fleeCd -= dt;
  if (e.flee && !(e.fleeCd > 0) && dist(e, p) < 150) {
    // kaçan boss (Kan Rahibi): fazla yaklaşınca geride kan havuzu bırakıp uzağa ışınlanır
    e.fleeCd = 5 - ph;
    e.mvT = MOVES.blink(e, p, 0.8, { away: true, pool: true, col: e.col, nova: ph >= 1 ? 10 : 0 });
    return;
  }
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
  e.mvT = MOVES[id](e, p, 1 - 0.13 * ph, { ...(o || {}), ph: (o && o.ph) ?? ph });
  // kendi yetenekleri de olan bosslarda hamleler arası daha uzun (yetenekler bu arada atılır)
  e.patGap = (e.abilities.length ? 2.2 : 1.1) - 0.25 * ph;
}
// Faz görünümü: faz 2'de boss kendi renginde parlar, son fazda kızıllaşır (render/sprites.js glow/tint)
export function phaseLook(e, ph) {
  if (ph >= 1) e.glow = e.glow || e.col;
  if (ph >= 2) {
    e.tint = e.tint || '#ff3030';
    e.tintA = e.tintA ?? 0.3;
  }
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
