// BOSS İMZA HAMLELERİ: her bossun adına/temasına özel, başka hiçbir bossta olmayan hamleler (en az 3'er).
// Ortak hamleler (leap, charge, breath...) artık sadece ara dolgu; her bossun kalıbı (data/bossPatterns.js) bunlarla döner.
// Hepsi (e, p, k, o) → süre döndürür; o.ph = faz (0-2) ile güçlenir. Tehlikeler telegraph'lıdır (kırmızı uyarı).
// Oyuncu kontrol etkileri (yavaşlatma/sersemletme) ayarla kapalı olabildiği için mekanikler konum üzerinedir:
// itme/çekme, kaçılacak/girilecek alan, kırılacak nesne, saklanılacak sütun, kovalayan tehlike...
import { state, toast, rnd, W, H } from '../../core/state.js';
import { addTele, setCaster } from '../combat/telegraph.js';
import { burst, shake, ring } from '../fx.js';
import { dealDamage } from '../combat/damage.js';
import { clampX, clampY, predict } from '../combat/helpers.js';
import { make } from '../../core/entity.js';
import { MOVES, later, hitIn, shot, smash, D, P, ang, charge0, openUp } from './patterns.js';

const TAU = Math.PI * 2;
const say = (t) => toast(t);
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// oyuncu [x1,y1]-[x2,y2] çizgisine w genişlikte değiyor mu?
const onLine = (q, x1, y1, x2, y2, w) => {
  const dx = x2 - x1,
    dy = y2 - y1,
    L2 = dx * dx + dy * dy || 1,
    t = Math.max(0, Math.min(1, ((q.x - x1) * dx + (q.y - y1) * dy) / L2));
  return Math.hypot(q.x - (x1 + dx * t), q.y - (y1 + dy * t)) < w / 2 + (q.r || 12);
};
const hurt = (e, dmg, type = 'magic') => dealDamage(e, P(), dmg, ['Area'], { type });
// çizgi uyarısı → vurur
function lineT(e, x1, y1, x2, y2, w, t, dmg, o = {}) {
  setCaster(e);
  addTele({
    kind: 'line', x1, y1, x2, y2, w, t, team: 'e', follow: e,
    onEnd: () => {
      if (onLine(P(), x1, y1, x2, y2, w)) hurt(e, dmg, o.type);
      state.lines.push({ x1, y1, x2, y2, t: 0.3, max: 0.3, col: o.col || e.col, w: Math.min(w * 0.6, 26) });
      if (o.end) o.end();
    },
  });
}
// daire uyarısı → vurur
function circT(e, x, y, r, t, dmg, o = {}) {
  setCaster(e);
  addTele({
    kind: 'circle', x, y, r, t, team: 'e', follow: e,
    onEnd: () => {
      hitIn(e, x, y, r, dmg);
      state.fx.push({ x, y, r, t: 0.25, s: o.s });
      burst(x, y, o.col || e.col, o.nb || 12, 220, 0.5);
      if (o.end) o.end();
    },
  });
}
// dur sn boyunca her karede (1/30) fn
function each(e, dur, fn, from = 0, dt = 1 / 30) {
  for (let s = 0; s < dur; s += dt) later(e, from + s, () => fn(s));
}
const zone = (e, o) => {
  const z = { team: 'e', src: e, tick: 0, col: e.col, dps: 0, ...o };
  state.zones.push(z);
  return z;
};
const move = (q, dx, dy) => {
  q.x = clampX(q.x + dx);
  q.y = clampY(q.y + dy);
};
// sabit duran yardımcı nesne (totem, yumurta, sütun): yürümez, saldırmaz, kırılabilir
function prop(e, x, y, o) {
  const c = make({
    team: 'e', x: clampX(x), y: clampY(y), r: o.r || 16, col: o.col || e.col, shape: o.shape || 'diamond',
    base: { speed: 0, armor: 0, mr: 0, damage: 1, kbResist: 1 },
  });
  c.hpMax = c.hp = Math.max(30, e.hpMax * (o.hp || 0.03));
  c.name = o.name;
  c.xp = 0;
  c.coin = 0;
  c.script = 'crystal';
  c.custom = true;
  c.owner = e;
  c.res = { slow: 0.9, poison: 0.5, void: 0.9, chain: 0.5 };
  state.ents.push(c);
  burst(c.x, c.y, c.col, 14, 200, 0.5);
  return c;
}
const alive = (c) => c.hp > 0 && state.ents.includes(c);

export const SIG = {
  // ——————————— GÖLGE BEKÇİ ———————————
  // GÖLGE ELLERİ: yerden sırayla fışkıran eller oyuncuya doğru yürür (yana kaç). Faz arttıkça yelpaze olur.
  shadowGrasp(e, p, k, o) {
    const ph = o.ph || 0,
      rows = 1 + ph,
      x0 = e.x,
      y0 = e.y,
      a0 = ang(e, P());
    say('Gölge Elleri yerden yükseliyor! Yana kaç!');
    for (let r = 0; r < rows; r++) {
      const a = a0 + (r - (rows - 1) / 2) * 0.42;
      for (let i = 0; i < 9; i++)
        later(e, i * 0.11, () => circT(e, x0 + Math.cos(a) * (70 + i * 72), y0 + Math.sin(a) * (70 + i * 72), 44, 0.65 * k, D(e, 22), { col: '#8b3fd9' }));
    }
    return 9 * 0.11 + 0.65 * k + 0.3;
  },
  // GÖLGE AYNASI: oyuncunun bossa göre ayna görüntüsü belirir ve onu taklit eder. Ona değme: bossun tam karşısından geçme!
  shadowMirror(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 5 + ph * 1.5,
      z = zone(e, { x: e.x, y: e.y, r: 40 + ph * 8, t: dur + 1, col: '#3a1060' });
    say('Gölge Aynası! Gölgen seni taklit ediyor — ona değme!');
    each(e, dur + 1, (s) => {
      const q = P();
      z.x = clampX(2 * e.x - q.x);
      z.y = clampY(2 * e.y - q.y);
      if (s > 1) z.dps = D(e, 40);
      if (Math.random() < 0.3) burst(z.x, z.y, '#8b3fd9', 2, 60, 0.4);
    });
    return 1.0;
  },
  // GÖLGE KAFESİ: oyuncunun çevresinde mermi halkası belirir, sonra merkeze çöker. Halkanın dışına atıl!
  shadowCage(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      cx = q.x,
      cy = q.y,
      R = 240,
      n = 22 + ph * 6,
      tt = 1.1 * k;
    setCaster(e);
    addTele({ kind: 'circle', x: cx, y: cy, r: R, t: tt, team: 'e', follow: e });
    say('Gölge Kafesi kapanıyor! Halkadan dışarı çık!');
    const wave = (off, sp) => {
      for (let j = 0; j < n; j++) {
        const a = off + (j * TAU) / n;
        shot(e, a + Math.PI, sp, D(e, 14), '#8b3fd9', { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, life: R / sp, size: 7 });
      }
    };
    later(e, tt, () => wave(0, 260));
    if (ph >= 1) later(e, tt + 0.45, () => wave(TAU / n / 2, 300));
    return tt + 0.5;
  },

  // ——————————— KAN RAHİBİ ———————————
  // KAN TOTEMLERİ: çevresine totemler diker; yaşayan her totem rahibi iyileştirir. Totemleri kır!
  bloodTotems(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      a0 = rnd(0, TAU),
      tot = [];
    charge0(e, 0.7);
    say('Kan Totemleri! Totemleri kır yoksa rahip iyileşir!');
    later(e, 0.7, () => {
      for (let i = 0; i < n; i++) {
        const a = a0 + (i * TAU) / n;
        tot.push(prop(e, e.x + Math.cos(a) * 220, e.y + Math.sin(a) * 220, { name: 'Kan Totemi', col: '#ff2a4a', hp: 0.025 }));
      }
    });
    for (let s = 1.7; s < 14; s += 1)
      later(e, s, () => {
        for (const c of tot)
          if (alive(c)) {
            e.hp = Math.min(e.hpMax, e.hp + e.hpMax * 0.008);
            state.lines.push({ x1: c.x, y1: c.y, x2: e.x, y2: e.y, t: 0.5, max: 0.5, col: '#ff2a4a', w: 3 });
          }
      });
    later(e, 14, () => tot.forEach((c) => alive(c) && (c.hp = 0)));
    return 1.0;
  },
  // KAN İZİ: birkaç saniye boyunca bastığın her yer kanla işaretlenir ve patlar. Durma, geri dönme!
  bloodTrail(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 3.2 + ph;
    say('Kan izi! Bastığın yer patlıyor — durmadan koş!');
    for (let s = 0; s < dur; s += 0.28 - ph * 0.04)
      later(e, s, () => {
        const q = P();
        circT(e, q.x, q.y, 48, 0.75, D(e, 16), { col: '#b01030', end: ph >= 1 ? () => zone(e, { x: q.x, y: q.y, r: 34, t: 2.5, dps: D(e, 8), col: '#b01030' }) : null });
      });
    return 0.8;
  },
  // KALP ATIŞI: rahibin kalbi atar; her atışta kan halkası yayılır. Halkadaki AÇIKLIĞI bul ve oradan geç.
  heartbeat(e, p, k, o) {
    const ph = o.ph || 0,
      beats = 4 + ph,
      n = 30;
    charge0(e, 0.6);
    say('Kalp atışı! Halkalardaki açıklıktan geç!');
    let t = 0.6;
    for (let b = 0; b < beats; b++) {
      const gap = rnd(0, n) | 0;
      later(e, t, () => {
        ring(e.x, e.y, 90, '#ff2a4a');
        shake(0.15);
        for (let j = 0; j < n; j++) if (Math.abs(j - gap) > 2 && Math.abs(j - gap) < n - 2) shot(e, (j * TAU) / n, 210, D(e, 11), '#ff2a4a', { size: 7, life: 3 });
      });
      t += 0.75 - b * 0.07;
    }
    return t + 0.2;
  },

  // ——————————— KABOOM ———————————
  // ZIPLAYAN BOMBALAR: duvarlardan seken bombalar; süre dolunca patlar (son yerlerine bak).
  bounceBombs(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      q = P(),
      bx = [q.x - 480, q.x + 480],
      by = [q.y - 360, q.y + 360];
    say('Zıplayan bombalar! Durdukları yerde patlar!');
    for (let i = 0; i < n; i++) {
      const a = ang(e, q) + (i - (n - 1) / 2) * 0.5;
      state.projs.push({
        x: e.x, y: e.y, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, dmg: D(e, 10), type: 'phys', team: 'e', src: e, tags: ['Projectile'],
        life: 3.2, col: '#ff7a2a', size: 11, pierce: 99, hit: new Set(),
        upd(pr, dt) {
          if (pr.x < bx[0] || pr.x > bx[1]) pr.vx *= -1;
          if (pr.y < by[0] || pr.y > by[1]) pr.vy *= -1;
          pr.vx *= 1 - 0.35 * dt;
          pr.vy *= 1 - 0.35 * dt;
          if (pr.life < 0.75 && !pr.armed) {
            pr.armed = 1;
            circT(e, pr.x, pr.y, 95, 0.7, D(e, 30), { col: '#ff7a2a', nb: 20 });
          }
        },
      });
    }
    return 1.0;
  },
  // MEGA BOMBA: dev bir bomba düşer; uzun fitil, kocaman patlama. Uzaklaş! (faz 2+: parçaları saçılır)
  megaBomb(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      x = q.x,
      y = q.y,
      R = 260 + ph * 30;
    say('MEGA BOMBA! Çok uzaklaş!');
    circT(e, x, y, R, 2.6 * k, D(e, 60), {
      col: '#ff7a2a', nb: 50,
      end: () => {
        shake(1);
        if (ph >= 1) for (let j = 0; j < 14 + ph * 4; j++) shot(e, (j * TAU) / (14 + ph * 4), 240, D(e, 10), '#ffb030', { x, y, size: 7 });
        zone(e, { x, y, r: R * 0.5, t: 4, dps: D(e, 10), col: '#ff5a1a' });
      },
    });
    return 1.2;
  },
  // HALI BOMBARDIMANI: sıra sıra bombalar arenayı süpürür; her sırada bir boşluk var, o boşluğa gir.
  carpetBomb(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      a = ang(e, q),
      ca = Math.cos(a),
      sa = Math.sin(a),
      rows = 6 + ph * 2;
    let gap = rnd(-2, 2) | 0;
    say('Halı bombardımanı! Her sıradaki boşluğa gir!');
    for (let r = 0; r < rows; r++) {
      const g = gap;
      later(e, r * 0.32, () => {
        const cx = q.x + ca * (r - 2) * 110,
          cy = q.y + sa * (r - 2) * 110;
        for (let j = -5; j <= 5; j++) if (j !== g && j !== g + 1) circT(e, cx - sa * j * 100, cy + ca * j * 100, 58, 0.8 * k, D(e, 22), { col: '#ff7a2a' });
      });
      gap = Math.max(-4, Math.min(3, gap + (Math.random() < 0.5 ? -1 : 1)));
    }
    return rows * 0.32 + 0.9;
  },

  // ——————————— ITSUGO ———————————
  // GETSUGA: kılıçtan dev hilal dalgası fırlar (geniş, yavaş) — yana kaç ya da atılarak içinden geç.
  getsuga(e, p, k, o) {
    const ph = o.ph || 0,
      waves = 1 + ph;
    charge0(e, 0.55);
    for (let w = 0; w < waves; w++)
      later(e, 0.55 + w * 0.5, () => {
        const a = ang(e, P());
        for (let j = -6; j <= 6; j++) {
          const off = j * 0.11;
          shot(e, a + off, 430 - Math.abs(j) * 14, D(e, 20), w % 2 ? '#ff3a2a' : '#cfe8ff', { size: 10, life: 2.2 });
        }
        state.fx.push({ x: e.x, y: e.y, r: 70, t: 0.25, s: 'slash' });
      });
    return 0.55 + waves * 0.5 + 0.2;
  },
  // YANKI KESİKLERİ: art arda üç ışınlanarak kesik; yarım saniye sonra kesiklerin YANKISI aynı çizgilerde tekrar patlar.
  echoSlash(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      segs = [];
    let x = e.x,
      y = e.y,
      t = 0;
    say('Yankı kesikleri! Kesik çizgilerine geri dönme!');
    for (let i = 0; i < n; i++) {
      later(e, t, () => {
        const q = predict(P(), 0.3),
          a = Math.atan2(q.y - y, q.x - x) + rnd(-0.3, 0.3),
          x2 = clampX(q.x + Math.cos(a) * 140),
          y2 = clampY(q.y + Math.sin(a) * 140),
          x1 = x,
          y1 = y;
        segs.push([x1, y1, x2, y2]);
        lineT(e, x1, y1, x2, y2, 54, 0.5 * k, D(e, 24), { type: 'phys', end: () => { e.x = x2; e.y = y2; burst(x2, y2, e.col, 12, 220, 0.4); } });
        x = x2;
        y = y2;
      });
      t += 0.5 * k + 0.08;
    }
    later(e, t + 0.15, () => segs.forEach(([a, b, c, d]) => lineT(e, a, b, c, d, 54, 0.55, D(e, 18), { col: '#ff3a2a' })));
    return t + 0.8;
  },
  // İAİDO: kılıcını kınına koyar; arenanın bir ucundan öbürüne, senin içinden geçen tek bir kesik. Sonra kesik izi patlar.
  iaido(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      a = ang(e, q),
      x1 = e.x,
      y1 = e.y,
      x2 = clampX(q.x + Math.cos(a) * 380),
      y2 = clampY(q.y + Math.sin(a) * 380);
    charge0(e, 0.9 * k);
    say('İaido! Kesik çizgisinden çekil!');
    lineT(e, x1, y1, x2, y2, 70, 0.9 * k, D(e, 40), {
      type: 'phys',
      end: () => {
        e.x = x2;
        e.y = y2;
        shake(0.4);
        later(e, 0.4, () => lineT(e, x1, y1, x2, y2, 90 + ph * 20, 0.5, D(e, 22), { col: '#ff3a2a' }));
        later(e, 0.5, () => openUp(e, 1.2, 'KINA SOKTU! AÇIK!'));
      },
    });
    return 0.9 * k + 1.1;
  },

  // ——————————— RÜZGAR EFENDİSİ ———————————
  // HORTUMLAR: arenada dolaşan hortumlar seni içine çeker ve hırpalar. Uzak dur.
  tornadoes(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    charge0(e, 0.6);
    say('Hortumlar! İçine çekilme!');
    later(e, 0.6, () => {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          z = zone(e, { x: e.x + Math.cos(a) * 120, y: e.y + Math.sin(a) * 120, r: 48, t: 7 + ph, dps: D(e, 22), pull: 28, col: '#bfe8ff' }); // çekim hafif: yürüyerek kurtulabilmelisin
        let h = rnd(0, TAU);
        each(e, 7 + ph, () => {
          h += rnd(-0.25, 0.25);
          const q = P(),
            d = dist2(z, q) || 1;
          z.x = clampX(z.x + (Math.cos(h) * 60 + ((q.x - z.x) / d) * 25) / 30);
          z.y = clampY(z.y + (Math.sin(h) * 60 + ((q.y - z.y) / d) * 25) / 30);
          if (Math.random() < 0.5) burst(z.x + rnd(-20, 20), z.y + rnd(-30, 10), '#e0f6ff', 1, 80, 0.4);
        }, 0, 1 / 30);
      }
    });
    return 1.0;
  },
  // RÜZGAR SELİ: güçlü rüzgar seni bir yöne sürükler; rüzgarla gelen dikenlerin arasından geç.
  gale(e, p, k, o) {
    const ph = o.ph || 0,
      a = ang(e, P()) + (Math.random() < 0.5 ? 1 : -1) * Math.PI / 2,
      ca = Math.cos(a),
      sa = Math.sin(a),
      dur = 2.8 + ph * 0.6;
    setCaster(e);
    const q0 = P();
    addTele({ kind: 'line', x1: q0.x - ca * 500, y1: q0.y - sa * 500, x2: q0.x + ca * 500, y2: q0.y + sa * 500, w: 160, t: 0.8, team: 'e', follow: e });
    say('Rüzgar seli! Sürükleniyorsun — rüzgara karşı koş!');
    each(e, dur, () => {
      const q = P();
      if (!q.dashV) move(q, (ca * (85 + ph * 15)) / 30, (sa * (85 + ph * 15)) / 30); // rüzgara karşı koşulabilsin
    }, 0.8);
    for (let s = 0.8; s < 0.8 + dur; s += 0.35)
      later(e, s, () => {
        const q = P(),
          lane = rnd(-4, 4) | 0;
        for (let j = -5; j <= 5; j++) if (Math.abs(j - lane) > 1) shot(e, a, 380, D(e, 10), '#bfe8ff', { x: q.x - ca * 560 - sa * j * 70, y: q.y - sa * 560 + ca * j * 70, size: 6, life: 3 });
      });
    return 1.0;
  },
  // FIRTINANIN GÖZÜ: arena fırtınaya döner; TEK güvenli yer Rüzgar Efendisi'nin yanı. Ona yaklaş!
  stormEye(e, p, k, o) {
    const ph = o.ph || 0,
      R = 230 - ph * 20,
      dur = 4 + ph;
    charge0(e, 1.2);
    say('Fırtınanın Gözü! Rüzgar Efendisinin YANINA gel!');
    each(e, 1.2 + dur, (s) => {
      if (Math.random() < 0.5) {
        const a = rnd(0, TAU);
        burst(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, s < 1.2 ? '#ffd84f' : '#bfe8ff', 1, 40, 0.5);
      }
    });
    for (let s = 1.2; s < 1.2 + dur; s += 0.4)
      later(e, s, () => {
        const q = P();
        if (dist2(q, e) > R) {
          dealDamage(e, q, D(e, 9), ['Status', 'Area'], { trueDmg: true, type: 'magic' });
          for (let j = 0; j < 3; j++) burst(q.x + rnd(-40, 40), q.y + rnd(-40, 40), '#bfe8ff', 2, 160, 0.3);
        }
      });
    later(e, 1.2, () => ring(e.x, e.y, R, '#ffd84f'));
    return 1.2 + dur;
  },

  // ——————————— VESPER ———————————
  // YARASA SÜRÜSÜ: dalgalanarak akan yarasa seli; dalganın tepe noktalarını izle.
  batSwarm(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 2 + ph * 0.5;
    charge0(e, 0.5);
    say('Yarasa sürüsü!');
    for (let s = 0; s < dur; s += 0.07)
      later(e, 0.5 + s, () => {
        const a = ang(e, P()),
          f = rnd(0, TAU);
        state.projs.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, dmg: D(e, 9), type: 'magic', team: 'e', src: e, tags: ['Projectile'],
          life: 3, col: '#cfd8ff', size: 6, pierce: 0, hit: new Set(), shape: 'petal',
          upd(pr) {
            const w = Math.sin(pr.age * 7 + f) * 220;
            pr.vx = Math.cos(a) * 300 - Math.sin(a) * w;
            pr.vy = Math.sin(a) * 300 + Math.cos(a) * w;
          },
        });
      });
    return 0.5 + dur + 0.2;
  },
  // GECE AVI: Vesper karanlığa karışır; dört bir yandan senin içinden geçen saldırılarla avlanır.
  nightHunt(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    e.under = true;
    burst(e.x, e.y, '#cfd8ff', 24, 260, 0.6);
    say('Gece avı! Vesper her yandan saldıracak!');
    let t = 0.3;
    for (let i = 0; i < n; i++) {
      later(e, t, () => {
        const q = P(),
          a = rnd(0, TAU),
          x1 = clampX(q.x + Math.cos(a) * 420),
          y1 = clampY(q.y + Math.sin(a) * 420),
          x2 = clampX(q.x - Math.cos(a) * 420),
          y2 = clampY(q.y - Math.sin(a) * 420);
        lineT(e, x1, y1, x2, y2, 60, 0.6 * k, D(e, 26), { type: 'phys', col: '#cfd8ff', end: () => { e.x = x2; e.y = y2; burst(x2, y2, '#cfd8ff', 12, 200, 0.4); } });
      });
      t += 0.6 * k + 0.12;
    }
    later(e, t, () => {
      e.under = false;
      openUp(e, 1.3, 'AV BİTTİ! AÇIK!');
    });
    return t + 0.2;
  },
  // AY IŞINI: ay ışığı çemberi seni takip eder, sonra çakılır. Faz 2+: iki ışın.
  moonbeam(e, p, k, o) {
    const ph = o.ph || 0,
      n = ph >= 1 ? 2 : 1;
    say('Ay ışığı seni izliyor! Son anda kaç!');
    for (let i = 0; i < n; i++) {
      const q = P(),
        pr = { x: q.x + rnd(-150, 150), y: q.y + rnd(-150, 150) },
        tt = 2.4 + i * 0.6;
      setCaster(e);
      addTele({ kind: 'circle', x: pr.x, y: pr.y, r: 85, t: tt, team: 'e', follow: e, anchor: pr, onEnd: () => {
        hitIn(e, pr.x, pr.y, 85, D(e, 34));
        state.fx.push({ x: pr.x, y: pr.y, r: 85, t: 0.3 });
        burst(pr.x, pr.y, '#e8eeff', 26, 300, 0.6);
      } });
      each(e, tt - 0.5, () => {
        const qq = P(),
          d = dist2(qq, pr) || 1,
          sp = 175 + ph * 25;
        pr.x += ((qq.x - pr.x) / d) * Math.min(d, sp / 30);
        pr.y += ((qq.y - pr.y) / d) * Math.min(d, sp / 30);
      });
    }
    return 1.0;
  },

  // ——————————— ZEHİR KRALİÇE ———————————
  // ZEHİR YUMURTALARI: yumurtalar bırakır; kırılmayanlar birkaç saniye sonra yavru böcekler olarak çatlar.
  venomEggs(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      eggs = [];
    charge0(e, 0.6);
    say('Zehir yumurtaları! Çatlamadan kır!');
    later(e, 0.6, () => {
      for (let i = 0; i < n; i++) eggs.push(prop(e, e.x + rnd(-260, 260), e.y + rnd(-260, 260), { name: 'Zehir Yumurtası', col: '#9bff6a', shape: 'circle', r: 14, hp: 0.018 }));
    });
    later(e, 6.5 - ph * 0.5, () => {
      for (const c of eggs)
        if (alive(c)) {
          c.hp = 0;
          burst(c.x, c.y, '#7bd94a', 20, 240, 0.5);
          for (let j = 0; j < 2 + ph; j++) state.spawnAt && state.spawnAt('swarmer', c.x + rnd(-20, 20), c.y + rnd(-20, 20));
          zone(e, { x: c.x, y: c.y, r: 50, t: 3, dps: D(e, 8), col: '#7bd94a' });
        }
    });
    return 1.0;
  },
  // ASİT ÇİÇEKLERİ: çevrende açan asit bulutları büyür ve alanı daraltır.
  acidBloom(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      q = P();
    say('Asit çiçekleri açıyor! Büyümeden uzaklaş!');
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + rnd(-0.3, 0.3),
        x = clampX(q.x + Math.cos(a) * rnd(110, 220)),
        y = clampY(q.y + Math.sin(a) * rnd(110, 220));
      circT(e, x, y, 50, 0.9 * k, D(e, 14), { col: '#7bd94a', end: () => zone(e, { x, y, r: 40, grow: 28, maxR: 150, t: 6 + ph, dps: D(e, 14), col: '#7bd94a' }) });
    }
    return 1.1;
  },
  // DİKEN HALKALARI: kraliçeden dışarı doğru sırayla diken halkaları fışkırır (faz 2+: sonra içeri doğru).
  spikeRings(e, p, k, o) {
    const ph = o.ph || 0,
      rings = 5;
    charge0(e, 0.5);
    say('Diken halkaları! Halkalar arasında zamanla!');
    const fire = (i, t) =>
      later(e, t, () => {
        const R = 90 + i * 95,
          n = Math.round((TAU * R) / 70);
        for (let j = 0; j < n; j++) {
          const a = (j * TAU) / n;
          circT(e, e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, 36, 0.6 * k, D(e, 18), { col: '#9bff6a', nb: 3 });
        }
      });
    for (let i = 0; i < rings; i++) fire(i, 0.5 + i * 0.45);
    if (ph >= 1) for (let i = rings - 1; i >= 0; i--) fire(i, 0.5 + rings * 0.45 + 0.4 + (rings - 1 - i) * 0.45);
    return 0.5 + rings * 0.45 * (ph >= 1 ? 2 : 1) + 1;
  },

  // ——————————— KRONOS ———————————
  // ZAMAN DURDU: mermi yağdırır, sonra ZAMANI DURDURUR — mermiler havada asılı kalır; boşluk bul, zaman akınca hızlanırlar.
  timeStop(e, p, k, o) {
    const ph = o.ph || 0,
      n = 26 + ph * 6;
    charge0(e, 0.5);
    later(e, 0.5, () => {
      for (let j = 0; j < n; j++) shot(e, (j * TAU) / n, 230, D(e, 11), '#6f7bff', { size: 7, life: 6 });
      MOVES.spiral(e, P(), k, { arms: 3, dur: 0.6, col: '#6f7bff' });
    });
    later(e, 1.0, () => {
      say('ZAMAN DURDU! Mermilerin arasında güvenli yer bul!');
      shake(0.4);
      for (const pr of state.projs)
        if (pr.team === 'e') {
          pr._v = [pr.vx, pr.vy];
          pr.vx = pr.vy = 0;
          pr.life += 2;
          pr._upd = pr.upd;
          pr.upd = (q) => { q.vx = q.vy = 0; };
        }
    });
    later(e, 2.6 + ph * 0.3, () => {
      for (const pr of state.projs)
        if (pr._v) {
          pr.vx = pr._v[0] * 1.35;
          pr.vy = pr._v[1] * 1.35;
          pr.upd = pr._upd;
          pr._v = null;
        }
      ring(e.x, e.y, 200, '#6f7bff');
    });
    return 2.8 + ph * 0.3;
  },
  // SAAT KOLLARI: Kronos'tan uzanan iki dev akrep-yelkovan dönerek alanı tarar. Kolların önünden kaç.
  clockHands(e, p, k, o) {
    const ph = o.ph || 0,
      hands = [
        { L: 640, w: 34, sp: 0.9 + ph * 0.2, a: ang(e, P()) + 0.9 },
        { L: 420, w: 44, sp: -(1.6 + ph * 0.3), a: ang(e, P()) - 1.4 },
      ],
      dur = 4.2 + ph;
    if (ph >= 2) hands.push({ L: 520, w: 30, sp: 1.3, a: ang(e, P()) + Math.PI });
    charge0(e, 1.0);
    say('Saat kolları dönüyor! Kollardan uzak dur!');
    for (const h of hands) {
      setCaster(e);
      addTele({ kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(h.a) * h.L, y2: e.y + Math.sin(h.a) * h.L, w: h.w, t: 1.0, team: 'e', follow: e, anchor: e });
    }
    each(e, dur, () => {
      const q = P();
      for (const h of hands) {
        h.a += h.sp / 30;
        const x2 = e.x + Math.cos(h.a) * h.L,
          y2 = e.y + Math.sin(h.a) * h.L;
        state.lines.push({ x1: e.x, y1: e.y, x2, y2, t: 1 / 30 + 0.01, max: 0.05, col: '#6f7bff', w: h.w * 0.5 });
        h.cd = (h.cd || 0) - 1 / 30;
        if (h.cd <= 0 && onLine(q, e.x, e.y, x2, y2, h.w)) {
          h.cd = 0.5;
          hurt(e, D(e, 18));
        }
      }
    }, 1.0);
    return 1.0 + dur;
  },
  // GERİ SAR: Kronos seni 2 saniye önceki yerine geri çeker — oraya bomba bırakmıştır. Çekilince hemen kaç!
  rewind(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      mark = { x: q.x, y: q.y };
    say('Zaman damgası! 2 sn sonra BURAYA geri çekileceksin!');
    burst(mark.x, mark.y, '#6f7bff', 20, 200, 0.6);
    each(e, 2, () => Math.random() < 0.4 && burst(mark.x + rnd(-30, 30), mark.y + rnd(-30, 30), '#9aa4ff', 1, 40, 0.5));
    for (let s = 0; s < 2; s += 0.5) later(e, s, () => ring(mark.x, mark.y, 60, '#6f7bff'));
    later(e, 2, () => {
      const qq = P();
      state.lines.push({ x1: qq.x, y1: qq.y, x2: mark.x, y2: mark.y, t: 0.4, max: 0.4, col: '#9aa4ff', w: 6 });
      qq.x = mark.x;
      qq.y = mark.y;
      shake(0.3);
      circT(e, mark.x, mark.y, 140 + ph * 20, 0.7, D(e, 34), { col: '#6f7bff', nb: 24 });
    });
    return 1.0;
  },

  // ——————————— BUZ EJDERİ ———————————
  // BUZ ZEMİNİ: zemin buzlanır; buzun üstünde KAYARSIN (durmak zor), üstüne buz sarkıtları düşer.
  iceFloor(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      pads = [],
      dur = 7;
    say('Zemin buzlandı! Buzda kayarsın!');
    for (let i = 0; i < 3; i++) pads.push(zone(e, { x: clampX(q.x + rnd(-220, 220)), y: clampY(q.y + rnd(-220, 220)), r: 150, t: dur, col: '#bfefff' }));
    let lx = q.x,
      ly = q.y,
      vx = 0,
      vy = 0;
    each(e, dur, () => {
      const qq = P(),
        on = pads.some((z) => dist2(z, qq) < z.r);
      const dx = qq.x - lx,
        dy = qq.y - ly;
      if (on && !qq.dashV) {
        vx = vx * 0.94 + dx * 0.12;
        vy = vy * 0.94 + dy * 0.12;
        move(qq, vx, vy);
      } else vx = vy = 0;
      lx = qq.x;
      ly = qq.y;
    });
    for (let s = 0.6; s < dur; s += 0.7 - ph * 0.12)
      later(e, s, () => {
        const z = pads[(Math.random() * 3) | 0];
        circT(e, z.x + rnd(-110, 110), z.y + rnd(-110, 110), 46, 0.8, D(e, 18), { col: '#8fd8ff' });
      });
    return 1.0;
  },
  // MUTLAK SIFIR: buz sütunları belirir, sonra ejder her yöne dondurucu dalga salar. SÜTUNUN ARKASINA SAKLAN!
  absoluteZero(e, p, k, o) {
    const ph = o.ph || 0,
      cols = [],
      tt = 2.6 - ph * 0.2;
    say('Mutlak Sıfır! Buz sütununun ARKASINA saklan!');
    for (let i = 0; i < 3; i++) {
      const a = ang(e, P()) + (i - 1) * 0.9,
        d = rnd(200, 300);
      cols.push(prop(e, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, { name: 'Buz Sütunu', col: '#bfefff', r: 24, hp: 0.04 }));
    }
    charge0(e, tt);
    each(e, tt, () => Math.random() < 0.6 && burst(e.x + rnd(-60, 60), e.y + rnd(-60, 60), '#bfefff', 1, 120, 0.4));
    later(e, tt, () => {
      const q = P(),
        safe = cols.some((c) => alive(c) && dist2(c, e) < dist2(q, e) && onLine(c, e.x, e.y, q.x, q.y, c.r * 2.4));
      ring(e.x, e.y, 400, '#bfefff');
      burst(e.x, e.y, '#e8fbff', 60, 600, 0.9);
      shake(0.8);
      if (!safe) dealDamage(e, q, D(e, 55), ['Area'], { type: 'magic' });
      for (const c of cols) if (alive(c)) c.hp = 0;
    });
    return tt + 0.4;
  },
  // ÇIĞ: sıra sıra buz sarkıtları arenayı süpürür; her sırada iki kişilik boşluk var.
  avalanche(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      a = ang(e, q),
      ca = Math.cos(a),
      sa = Math.sin(a),
      rows = 7 + ph;
    let gap = 0;
    say('Çığ! Boşluğu takip et!');
    for (let r = 0; r < rows; r++) {
      const g = gap,
        cx = e.x + ca * (120 + r * 95),
        cy = e.y + sa * (120 + r * 95);
      later(e, r * 0.22, () => {
        for (let j = -6; j <= 6; j++) if (j < g - 1 || j > g + 1) circT(e, cx - sa * j * 80, cy + ca * j * 80, 44, 0.7 * k, D(e, 20), { col: '#8fd8ff', nb: 4 });
      });
      gap = Math.max(-4, Math.min(4, gap + (rnd(-2, 2) | 0)));
    }
    return rows * 0.22 + 0.8;
  },

  // ——————————— ATEŞ LORDU ———————————
  // ALEV DUVARI: tek açıklığı olan ateş duvarı üzerine yürür (faz 2+: iki duvar karşıdan).
  flameWall(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      walls = ph >= 1 ? 2 : 1,
      dur = 4.5;
    say('Alev duvarı! Duvardaki açıklıktan geç!');
    for (let wI = 0; wI < walls; wI++) {
      const a = ang(e, q) + wI * Math.PI,
        ca = Math.cos(a),
        sa = Math.sin(a),
        sx = q.x - ca * 420,
        sy = q.y - sa * 420,
        gap = rnd(-4, 4) | 0,
        zs = [];
      for (let j = -8; j <= 8; j++) if (Math.abs(j - gap) > 1) zs.push([j, zone(e, { x: sx - sa * j * 62, y: sy + ca * j * 62, r: 34, t: dur + 0.8, col: '#ff7a2a' })]);
      each(e, dur + 0.8, (s) => {
        const d = s < 0.8 ? 0 : (s - 0.8) * 200;
        for (const [j, z] of zs) {
          z.x = sx + ca * d - sa * j * 62;
          z.y = sy + sa * d + ca * j * 62;
          z.dps = s < 0.8 ? 0 : D(e, 40);
          if (Math.random() < 0.08) burst(z.x, z.y, '#ffb030', 1, 90, 0.4);
        }
      });
    }
    return 1.2;
  },
  // METEOR: gökten dev meteor düşer; çarptığı yer yanar. Faz 3: üç meteor.
  meteor(e, p, k, o) {
    const ph = o.ph || 0,
      n = ph >= 2 ? 3 : 1;
    charge0(e, 0.8);
    say('METEOR! Gölgesinden çık!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.7, () => {
        const q = predict(P(), 0.4),
          R = 210 + ph * 20;
        circT(e, q.x, q.y, R, 2.0 * k, D(e, 55), { col: '#ff5a1a', nb: 50, end: () => { shake(0.9); zone(e, { x: q.x, y: q.y, r: R * 0.55, t: 5, dps: D(e, 14), col: '#ff5a1a' }); } });
      });
    return 1.0 + (n - 1) * 0.7;
  },
  // ANKA DALIŞI: Ateş Lordu havalanır, arenanın ucundan senin içinden geçerek dalar; geçtiği yer yanar.
  phoenixDive(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    e.under = true;
    burst(e.x, e.y, '#ff8a3d', 30, 320, 0.7);
    say('Anka dalışı! Dalış çizgisinden çekil!');
    let t = 0.3;
    for (let i = 0; i < n; i++) {
      later(e, t, () => {
        const q = P(),
          a = rnd(0, TAU),
          x1 = clampX(q.x + Math.cos(a) * 520),
          y1 = clampY(q.y + Math.sin(a) * 520),
          x2 = clampX(q.x - Math.cos(a) * 520),
          y2 = clampY(q.y - Math.sin(a) * 520);
        lineT(e, x1, y1, x2, y2, 80, 0.75 * k, D(e, 30), {
          col: '#ff8a3d',
          end: () => {
            e.x = x2;
            e.y = y2;
            for (let d = 0; d <= 1; d += 0.1) zone(e, { x: x1 + (x2 - x1) * d, y: y1 + (y2 - y1) * d, r: 30, t: 3, dps: D(e, 12), col: '#ff5a1a' });
          },
        });
      });
      t += 0.75 * k + 0.25;
    }
    later(e, t, () => {
      e.under = false;
      openUp(e, 1.4, 'İNDİ! AÇIK!');
    });
    return t + 0.2;
  },

  // ——————————— RAİDEN ———————————
  // PARATONERLER: çevrene paratonerler diker; aralarında şimşek köprüleri çakar. İki direğin ARASINDA durma.
  rods(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      a0 = rnd(0, TAU),
      R = 230,
      pts = [];
    for (let i = 0; i < 4; i++) pts.push({ x: clampX(q.x + Math.cos(a0 + (i * TAU) / 4) * R), y: clampY(q.y + Math.sin(a0 + (i * TAU) / 4) * R) });
    for (const pt of pts) zone(e, { x: pt.x, y: pt.y, r: 16, t: 7, col: '#ffe066' });
    say('Paratonerler! Direklerin arasındaki çizgilerden uzak dur!');
    const pairs = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    for (let c = 0; c < 4 + ph; c++)
      later(e, 0.5 + c * 1.3, () => {
        const pick = ph >= 2 ? pairs : c % 2 ? [pairs[0], pairs[2], pairs[4]] : [pairs[1], pairs[3], pairs[5]];
        for (const [i, j] of pick) lineT(e, pts[i].x, pts[i].y, pts[j].x, pts[j].y, 40, 0.8 * k, D(e, 22), { col: '#ffe066' });
      });
    return 1.0;
  },
  // FIRTINA BULUTU: başının üstünde bir kara bulut seni kovalar, durmadan yıldırım düşürür.
  stormCloud(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      c = { x: e.x, y: e.y },
      dur = 6 + ph;
    say('Fırtına bulutu seni kovalıyor! Durma!');
    each(e, dur, () => {
      const qq = P(),
        d = dist2(qq, c) || 1,
        sp = (125 + ph * 25) / 30;
      c.x += ((qq.x - c.x) / d) * Math.min(d, sp);
      c.y += ((qq.y - c.y) / d) * Math.min(d, sp);
      if (Math.random() < 0.4) burst(c.x + rnd(-50, 50), c.y - 30 + rnd(-15, 15), '#4a4a66', 1, 30, 0.6);
    });
    for (let s = 0.5; s < dur; s += 0.85 - ph * 0.12) later(e, s, () => circT(e, c.x, c.y, 70, 0.6, D(e, 22), { col: '#ffe066', nb: 16 }));
    void q;
    return 1.0;
  },
  // YILDIRIM HIZI: Raiden şimşek gibi zikzak çizer; geçtiği noktalar arasında kalan şimşek çizgileri sonra patlar.
  lightningStep(e, p, k, o) {
    const ph = o.ph || 0,
      n = 4 + ph,
      pts = [{ x: e.x, y: e.y }];
    say('Yıldırım hızı! Zikzak çizgileri patlayacak!');
    for (let i = 0; i < n; i++) {
      later(e, i * 0.22, () => {
        const q = P(),
          a = rnd(0, TAU),
          pt = { x: clampX(q.x + Math.cos(a) * rnd(120, 220)), y: clampY(q.y + Math.sin(a) * rnd(120, 220)) },
          lp = pts[pts.length - 1];
        pts.push(pt);
        e.x = pt.x;
        e.y = pt.y;
        burst(pt.x, pt.y, '#ffe066', 12, 220, 0.3);
        state.lines.push({ x1: lp.x, y1: lp.y, x2: pt.x, y2: pt.y, t: 0.3, max: 0.3, col: '#fff6b0', w: 3 });
        lineT(e, lp.x, lp.y, pt.x, pt.y, 42, 0.9 * k, D(e, 22), { col: '#ffe066' });
      });
    }
    later(e, n * 0.22 + 0.9 * k, () => openUp(e, 1.2, 'AŞIRI YÜKLENDİ! AÇIK!'));
    return n * 0.22 + 0.9 * k + 0.2;
  },

  // ——————————— KIZIL GOLEM ———————————
  // KAYA YUVARLAMA: dev kayalar arenada yuvarlanır (çizgi uyarısı); yana çekil.
  boulder(e, p, k, o) {
    const ph = o.ph || 0,
      n = 1 + ph;
    charge0(e, 0.7);
    say('Kaya yuvarlanıyor!');
    for (let i = 0; i < n; i++)
      later(e, 0.7 + i * 0.6, () => {
        const q = P(),
          a = ang(e, q) + (i ? rnd(-0.5, 0.5) : 0),
          L = 1300;
        setCaster(e);
        addTele({ kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, w: 110, t: 0.8 * k, team: 'e', follow: e });
        later(e, 0.8 * k, () =>
          state.projs.push({
            x: e.x, y: e.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, dmg: D(e, 36), type: 'phys', team: 'e', src: e, tags: ['Projectile'],
            life: L / 520, col: '#8a5a3a', size: 48, pierce: 99, hit: new Set(),
            upd(pr) {
              if (Math.random() < 0.5) burst(pr.x, pr.y + 30, '#8a6a4a', 1, 80, 0.4);
              smash(pr.x, pr.y, 40, 1);
            },
          }),
        );
      });
    return 0.7 + n * 0.6 + 0.6;
  },
  // KAYA YÖRÜNGESİ: golemin çevresinde dönen kayalar gittikçe açılır; dönerken aralarından geç.
  orbitRocks(e, p, k, o) {
    const ph = o.ph || 0,
      n = 6 + ph * 2,
      dur = 4,
      cx = e.x,
      cy = e.y;
    charge0(e, 0.5);
    say('Kaya yörüngesi! Dönen kayaların arasından geç!');
    later(e, 0.5, () => {
      for (let j = 0; j < n; j++) {
        const a0 = (j * TAU) / n;
        state.projs.push({
          x: cx, y: cy, vx: 0, vy: 0, dmg: D(e, 16), type: 'phys', team: 'e', src: e, tags: ['Projectile'], life: dur, col: '#d94a3f', size: 16, pierce: 99, hit: new Set(),
          upd(pr) {
            const R = 60 + pr.age * 130,
              a = a0 + pr.age * (1.4 + ph * 0.2);
            pr.x = cx + Math.cos(a) * R;
            pr.y = cy + Math.sin(a) * R;
            pr.vx = pr.vy = 0;
          },
        });
      }
    });
    return 1.2;
  },
  // YER YARIKLARI: golemden yarıklar açılır; içinden lav fışkırır ve bir süre yanar.
  fissures(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph,
      a0 = ang(e, P()),
      x0 = e.x,
      y0 = e.y;
    charge0(e, 0.6);
    say('Yer yarılıyor! Yarıklardan uzak dur!');
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * TAU) / n,
        x2 = x0 + Math.cos(a) * 700,
        y2 = y0 + Math.sin(a) * 700;
      lineT(e, x0, y0, x2, y2, 56, 1.0 * k, D(e, 28), {
        type: 'phys', col: '#d94a3f',
        end: () => {
          for (let d = 0.08; d <= 1; d += 0.08) zone(e, { x: x0 + (x2 - x0) * d, y: y0 + (y2 - y0) * d, r: 26, t: 3 + ph, dps: D(e, 12), col: '#ff5a1a' });
        },
      });
    }
    later(e, 1.0 * k + 0.1, () => shake(0.6));
    return 1.0 * k + 0.4;
  },

  // ——————————— DEMİR TİTAN ———————————
  // ROKET YUMRUK: yumruğu fırlatır, sana gider ve GERİ DÖNER (dönüş yolunda da vurur).
  rocketFist(e, p, k, o) {
    const ph = o.ph || 0,
      n = 1 + ph;
    charge0(e, 0.6);
    say('Roket yumruk! Geri dönüşüne dikkat!');
    for (let i = 0; i < n; i++)
      later(e, 0.6 + i * 0.45, () => {
        const q = predict(P(), 0.5),
          a = Math.atan2(q.y - e.y, q.x - e.x) + (i ? rnd(-0.4, 0.4) : 0);
        state.projs.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, dmg: D(e, 30), type: 'phys', team: 'e', src: e, tags: ['Projectile'],
          life: 3, col: '#c0c8d8', size: 20, pierce: 99, hit: new Set(),
          upd(pr, dt) {
            if (pr.age < 0.6) return;
            if (!pr.back) {
              pr.back = 1;
              pr.hit.clear();
            }
            const d = Math.hypot(e.x - pr.x, e.y - pr.y) || 1;
            pr.vx = ((e.x - pr.x) / d) * 760;
            pr.vy = ((e.y - pr.y) / d) * 760;
            if (d < 30) pr.life = 0;
            void dt;
          },
        });
      });
    return 0.6 + n * 0.45 + 0.8;
  },
  // HİDROLİK PRES: iki çelik duvar seni ortalarına alır ve kapanır. Duvarların açık uçlarından kaç!
  press(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      a = rnd(0, Math.PI),
      ca = Math.cos(a),
      sa = Math.sin(a),
      L = 360,
      tt = 1.3 * k;
    say('Hidrolik pres! Duvarların açık uçlarından çık!');
    setCaster(e);
    addTele({ kind: 'line', x1: q.x - ca * L, y1: q.y - sa * L, x2: q.x + ca * L, y2: q.y + sa * L, w: 260, t: tt, team: 'e', follow: e,
      onEnd: () => {
        if (onLine(P(), q.x - ca * L, q.y - sa * L, q.x + ca * L, q.y + sa * L, 260)) hurt(e, D(e, 42), 'phys');
        shake(0.6);
        burst(q.x, q.y, '#c0c8d8', 40, 300, 0.5);
      } });
    each(e, tt, (s) => {
      const off = 170 - (s / tt) * 140;
      for (const sg of [1, -1])
        state.lines.push({ x1: q.x - ca * L - sa * off * sg, y1: q.y - sa * L + ca * off * sg, x2: q.x + ca * L - sa * off * sg, y2: q.y + sa * L + ca * off * sg, t: 0.04, max: 0.04, col: '#c0c8d8', w: 12 });
    });
    if (ph >= 1) later(e, tt + 0.3, () => MOVES.nova(e, P(), k, { r: 160, col: '#c0c8d8', n: 12, ph }));
    return tt + 0.4;
  },
  // ÇELİK KASIRGA: Titan dönerek üzerine yürür, çevresine mermi saçar; durunca başı döner (açık).
  steelSpin(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 3 + ph * 0.5;
    charge0(e, 0.6);
    say('Çelik kasırga! Titan dönerek geliyor — uzak dur!');
    each(e, dur, (s) => {
      const q = P(),
        d = dist2(q, e) || 1,
        sp = (150 + ph * 20) / 30;
      e.x = clampX(e.x + ((q.x - e.x) / d) * sp);
      e.y = clampY(e.y + ((q.y - e.y) / d) * sp);
      e.face = s * 14;
      if (Math.random() < 0.5) burst(e.x + rnd(-80, 80), e.y + rnd(-80, 80), '#c0c8d8', 1, 160, 0.3);
    }, 0.6);
    for (let s = 0.6; s < 0.6 + dur; s += 0.4)
      later(e, s, () => {
        hitIn(e, e.x, e.y, 110, D(e, 16));
        ring(e.x, e.y, 110, '#c0c8d8');
        const b = s * 3;
        for (let j = 0; j < 6; j++) shot(e, b + (j * TAU) / 6, 230, D(e, 9), '#c0c8d8', { size: 6 });
      });
    later(e, 0.6 + dur, () => openUp(e, 2.2, 'BAŞI DÖNDÜ! AÇIK!'));
    return 0.6 + dur + 0.1;
  },

  // ——————————— NEFER ———————————
  // MUMYALAR: lahitlerden mumyalar kalkar ve yavaşça sana yürür; ölünce lanet tozu bırakır.
  mummies(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    charge0(e, 0.8);
    say('Mumyalar uyandı!');
    later(e, 0.8, () => {
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n + rnd(-0.3, 0.3),
          m = make({ team: 'e', x: clampX(e.x + Math.cos(a) * 200), y: clampY(e.y + Math.sin(a) * 200), r: 15, col: '#d8c8a0', shape: 'square', base: { speed: 70 + ph * 10, armor: 10, mr: 0, damage: 1, kbResist: 0.6 } });
        m.hpMax = m.hp = e.hpMax * 0.025;
        m.name = 'Mumya';
        m.xp = 0;
        m.coin = 0;
        m.contact = 1.2;
        m.deathBlast = { radius: 80, damage: 20 };
        m.res = {};
        state.ents.push(m);
        burst(m.x, m.y, '#e0c070', 16, 200, 0.6);
      }
    });
    return 1.2;
  },
  // KUM MEZARI: ayağının altında bataklık kum açılır, seni merkezine çeker. Atılarak çık!
  quicksand(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      x = q.x,
      y = q.y,
      R = 150 + ph * 20;
    say('Kum mezarı! Merkeze çekiliyorsun — atıl!');
    setCaster(e);
    addTele({ kind: 'circle', x, y, r: R, t: 0.9 * k, team: 'e', follow: e,
      onEnd: () => {
        zone(e, { x, y, r: R, t: 4 + ph, dps: D(e, 10), col: '#c9a560' });
        each(e, 4 + ph, () => {
          const qq = P(),
            d = Math.hypot(qq.x - x, qq.y - y) || 1;
          if (d < R && d > 8 && !qq.dashV) move(qq, ((x - qq.x) / d) * (95 + ph * 20) / 30, ((y - qq.y) / d) * (95 + ph * 20) / 30);
          if (Math.random() < 0.3) burst(x + rnd(-R, R) * 0.7, y + rnd(-R, R) * 0.7, '#e0c070', 1, 40, 0.5);
        });
        later(e, 4 + ph, () => hitIn(e, x, y, 60, D(e, 30)));
      } });
    return 1.0;
  },
  // RA'NIN IŞINLARI: Nefer'den çarpı şeklinde dört ışın çıkar; her seferinde 45° dönerek yeniden yanar.
  raRays(e, p, k, o) {
    const ph = o.ph || 0,
      steps = 4 + ph,
      a0 = ang(e, P());
    charge0(e, 0.5);
    say("Ra'nın ışınları! Işınların arasında kal, dönüşü izle!");
    for (let s = 0; s < steps; s++)
      later(e, 0.5 + s * 0.75, () => {
        for (let j = 0; j < 4; j++) {
          const a = a0 + (s * Math.PI) / 4 + (j * Math.PI) / 2;
          lineT(e, e.x, e.y, e.x + Math.cos(a) * 900, e.y + Math.sin(a) * 900, 46, 0.65 * k, D(e, 22), { col: '#ffd84f' });
        }
      });
    return 0.5 + steps * 0.75 + 0.4;
  },

  // ——————————— MAGMOR ———————————
  // LAV DAMALARI: zemin dama tahtası gibi bölünür; beyaz kareler sonra siyahlar patlar. Doğru kareye geç!
  lavaChecker(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      S = 120,
      N = 3,
      cx = q.x,
      cy = q.y,
      rounds = 3 + ph;
    say('Lav damaları! Patlamayan karelere geç!');
    for (let r = 0; r < rounds; r++)
      later(e, r * 1.0, () => {
        for (let i = -N; i <= N; i++)
          for (let j = -N; j <= N; j++)
            if ((i + j + r) % 2 === 0) circT(e, cx + i * S, cy + j * S, S * 0.55, 0.85 * k, D(e, 22), { col: '#ff5a1a', nb: 4 });
      });
    return rounds * 1.0 + 0.5;
  },
  // MAGMA YÜKSELİŞİ: lav yükselir; sadece birkaç TAŞ ADACIK güvenli. Adacıklara koş!
  magmaRise(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      isl = [],
      R = 650,
      tt = 2.2,
      dur = 2.6 + ph * 0.5;
    const lava = zone(e, { x: q.x, y: q.y, r: R, t: tt + dur, col: '#5a1a0a' });
    for (let i = 0; i < 3 - (ph >= 2 ? 1 : 0); i++) {
      const a = rnd(0, TAU),
        d = rnd(140, 300);
      isl.push(zone(e, { x: clampX(q.x + Math.cos(a) * d), y: clampY(q.y + Math.sin(a) * d), r: 70, t: tt + dur, col: '#6a6a6a' }));
    }
    say('Magma yükseliyor! TAŞ ADACIKLARA çık!');
    each(e, tt, (s) => {
      if (Math.random() < 0.4) burst(lava.x + rnd(-R, R) * 0.7, lava.y + rnd(-R, R) * 0.7, '#ff5a1a', 1, 60, 0.5);
      for (const z of isl) if (Math.random() < 0.2) ring(z.x, z.y, z.r, '#ffd84f');
      void s;
    });
    later(e, tt, () => {
      lava.col = '#ff5a1a';
      shake(0.6);
    });
    for (let s = tt; s < tt + dur; s += 0.35)
      later(e, s, () => {
        const qq = P();
        if (dist2(qq, lava) < R && !isl.some((z) => dist2(z, qq) < z.r)) dealDamage(e, qq, D(e, 12), ['Status', 'Area'], { trueDmg: true, type: 'magic' });
      });
    return 1.0;
  },
  // MAGMA ÇEKİRDEKLERİ: kızgın çekirdekler fırlatır; yere düşünce kabarır ve her yöne lav damlası saçıp göl bırakır.
  magmaCores(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    charge0(e, 0.6);
    say('Magma çekirdekleri! Patlamadan uzaklaş!');
    for (let i = 0; i < n; i++) {
      const q = P(),
        x = clampX(q.x + rnd(-200, 200)),
        y = clampY(q.y + rnd(-200, 200));
      later(e, 0.6 + i * 0.3, () => {
        zone(e, { x, y, r: 26, t: 2.2, col: '#ffb030' });
        circT(e, x, y, 120, 2.0, D(e, 30), {
          col: '#ff5a1a', nb: 24,
          end: () => {
            for (let j = 0; j < 12; j++) shot(e, (j * TAU) / 12 + i, 220, D(e, 10), '#ff5a1a', { x, y, size: 7 });
            zone(e, { x, y, r: 85, t: 5, dps: D(e, 12), col: '#ff5a1a' });
          },
        });
      });
    }
    return 1.2;
  },

  // ——————————— KADİM RUH ———————————
  // YARGI IŞIKLARI: ışık sütunları dışarıdan içeriye sarmal çizerek iner.
  judgement(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      n = 12 + ph * 4,
      a0 = rnd(0, TAU);
    say('Yargı ışıkları! Sarmalın dışına çık!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.12, () => {
        const a = a0 + i * 0.75,
          d = 320 * (1 - i / n);
        circT(e, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 60, 0.7 * k, D(e, 22), { col: '#ffd84f' });
      });
    return n * 0.12 + 0.8;
  },
  // RUH ALEVLERİ: etrafında dönen ruh alevleri birer birer merkeze (sana) dalar.
  wisps(e, p, k, o) {
    const ph = o.ph || 0,
      n = 6 + ph * 2,
      q = P(),
      cx = q.x,
      cy = q.y;
    say('Ruh alevleri seni çevreledi! Dalıştan önce yer değiştir!');
    for (let j = 0; j < n; j++) {
      const a0 = (j * TAU) / n;
      state.projs.push({
        x: cx, y: cy, vx: 0, vy: 0, dmg: D(e, 16), type: 'magic', team: 'e', src: e, tags: ['Projectile'], life: 1.2 + j * 0.25 + 1.2, col: '#ffd84f', size: 9, pierce: 0, hit: new Set(),
        upd(pr) {
          const go = 1.2 + j * 0.25;
          if (pr.age < go) {
            const a = a0 + pr.age * 1.5;
            pr.x = cx + Math.cos(a) * 210;
            pr.y = cy + Math.sin(a) * 210;
            pr.vx = pr.vy = 0;
          } else if (!pr.dive) {
            pr.dive = 1;
            const t = P(),
              d = Math.hypot(t.x - pr.x, t.y - pr.y) || 1;
            pr.vx = ((t.x - pr.x) / d) * 520;
            pr.vy = ((t.y - pr.y) / d) * 520;
          }
        },
      });
    }
    return 1.0;
  },
  // KADİM HAFIZA: Kadim Ruh, başka bir bossun imza hamlesini altın renkte taklit eder.
  mimic(e, p, k, o) {
    const pool = ['shadowCage', 'clockHands', 'flameWall', 'rods', 'getsuga', 'lavaChecker', 'avalanche', 'heartbeat', 'raRays', 'kurohitsugi'],
      id = pool[(Math.random() * pool.length) | 0];
    say('Kadim Ruh eski bir savaşçının hamlesini hatırlıyor!');
    return SIG[id](e, p, k, o);
  },

  // ——————————— GARU ———————————
  // Kİ DALGASI: ellerinde enerji toplar, kilitlendiği yöne geniş, uzun süren bir ışın salar. Yana çekil!
  kiBeam(e, p, k, o) {
    const ph = o.ph || 0,
      a = ang(e, P()),
      L = 1000,
      w = 100 + ph * 20,
      tt = 1.1 * k;
    setCaster(e);
    addTele({ kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, w, t: tt, team: 'e', follow: e });
    say('Ki dalgası! Işının önünden çekil!');
    each(e, 1.0, () => {
      state.lines.push({ x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, t: 0.05, max: 0.05, col: '#9ad0ff', w: w * 0.7 });
    }, tt);
    for (let s = 0; s < 1.0; s += 0.25) later(e, tt + s, () => onLine(P(), e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L, w) && hurt(e, D(e, 14)));
    later(e, tt + 1.0, () => openUp(e, 1.4, 'NEFES NEFESE! AÇIK!'));
    return tt + 1.1;
  },
  // ŞİMŞEK TEKMELER: art arda kısa sıçramalarla tam üstüne iner.
  hops(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    say('Şimşek tekmeler!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.55 * k, () => {
        const q = predict(P(), 0.35);
        circT(e, q.x, q.y, 72, 0.5 * k, D(e, 24), { col: '#d9a35a', end: () => { e.x = q.x; e.y = q.y; shake(0.2); } });
      });
    later(e, n * 0.55 * k + 0.1, () => openUp(e, 1.2, 'İNDİ! AÇIK!'));
    return n * 0.55 * k + 0.2;
  },
  // YÜZ EL: önüne yumruk yağmuru; koni boyunca seri vuruş. Önünde durma, arkasına geç!
  flurry(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 1.4 + ph * 0.3,
      a = ang(e, P());
    setCaster(e);
    addTele({ kind: 'cone', x: e.x, y: e.y, r: 200, a, w: 0.75, t: 0.6 * k, team: 'e', follow: e, anchor: e });
    say('Yüz el! Önünden çekil!');
    for (let s = 0; s < dur; s += 0.12)
      later(e, 0.6 * k + s, () => {
        const q = P(),
          d = dist2(q, e),
          da = Math.abs(((Math.atan2(q.y - e.y, q.x - e.x) - a + Math.PI * 3) % TAU) - Math.PI);
        burst(e.x + Math.cos(a + rnd(-0.6, 0.6)) * rnd(40, 180), e.y + Math.sin(a + rnd(-0.6, 0.6)) * rnd(40, 180), '#ffe0a0', 2, 120, 0.2);
        if (d < 200 + q.r && da < 0.75) hurt(e, D(e, 6), 'phys');
      });
    later(e, 0.6 * k + dur, () => openUp(e, 1.0, 'AÇIK!'));
    return 0.6 * k + dur + 0.1;
  },

  // ——————————— NEL · DON · PESHCE ———————————
  // CERO DOBLE (Nel): MERMİLERİNİ YUTAR; ne kadar çok yutarsa o kadar büyük Cero'yla geri tükürür. Bu sırada ateş etme!
  ceroDoble(e, p, k, o) {
    let got = 0;
    e.guard = 2.2;
    say('Nel mermilerini yutuyor! ATEŞ ETME — geri tükürecek!');
    each(e, 2.2, () => {
      for (const pr of state.projs)
        if (pr.team === 'p' && pr.life > 0 && dist2(pr, e) < 240) {
          pr.life = 0;
          got++;
          burst(pr.x, pr.y, '#ff9ad5', 2, 80, 0.3);
        }
    });
    later(e, 2.2, () => {
      const a = ang(e, P()),
        w = 60 + Math.min(120, got * 4);
      lineT(e, e.x, e.y, e.x + Math.cos(a) * 1000, e.y + Math.sin(a) * 1000, w, 0.6, D(e, 18 + Math.min(40, got * 2)), { col: '#ff9ad5' });
      state.texts.push({ x: e.x, y: e.y - e.r - 20, vy: -30, t: 1.2, col: '#ff9ad5', text: 'CERO DOBLE ×' + got });
    });
    return 3.0;
  },
  // GÖBEK ŞOKU (Don): yere göbekle çakılır, şok dalgası seni GERİ İTER ve taşlar saçılır.
  bellyShock(e, p, k, o) {
    const ph = o.ph || 0,
      R = 260;
    setCaster(e);
    addTele({ kind: 'circle', x: e.x, y: e.y, r: R, t: 0.9 * k, team: 'e', follow: e, anchor: e,
      onEnd: () => {
        const q = P(),
          d = dist2(q, e) || 1;
        if (d < R) {
          hurt(e, D(e, 20), 'phys');
          move(q, ((q.x - e.x) / d) * 220, ((q.y - e.y) / d) * 220);
        }
        shake(0.6);
        for (let j = 0; j < 10 + ph * 4; j++) shot(e, rnd(0, TAU), rnd(160, 260), D(e, 9), '#6aa0ff', { size: 8 });
      } });
    return 0.9 * k + 0.4;
  },
  // SÜMÜK HALKASI (Peshce): koşarak etrafında yapışkan iz bırakır; bir boşluğu olan çember oluşur.
  slimeRing(e, p, k, o) {
    const q = P(),
      cx = q.x,
      cy = q.y,
      R = 200,
      gap = rnd(0, TAU);
    say('Peshce çevreni sümükle kaplıyor! Boşluktan çık!');
    for (let i = 0; i < 20; i++) {
      const a = gap + 0.5 + (i / 20) * (TAU - 1.0);
      later(e, i * 0.06, () => {
        e.x = clampX(cx + Math.cos(a) * R);
        e.y = clampY(cy + Math.sin(a) * R);
        zone(e, { x: e.x, y: e.y, r: 34, t: 5, dps: D(e, 14), col: '#6affc0' });
      });
    }
    later(e, 1.4, () => circT(e, cx, cy, R - 30, 0.7, D(e, 22), { col: '#6affc0' }));
    return 1.6;
  },

  // ——————————— İTAÇİ ———————————
  // AMATERASU: kara alev senin olduğun yerde tutuşur ve SANA DOĞRU yayılır; söndürülemez, birikir.
  amaterasu(e, p, k, o) {
    const ph = o.ph || 0,
      q = P();
    let fx = q.x,
      fy = q.y;
    say('Amaterasu! Kara alev peşinde — sürekli yer değiştir!');
    for (let i = 0; i < 9 + ph * 3; i++)
      later(e, i * 0.4, () => {
        const qq = P(),
          d = Math.hypot(qq.x - fx, qq.y - fy) || 1,
          st = Math.min(d, 70);
        if (i) {
          fx += ((qq.x - fx) / d) * st;
          fy += ((qq.y - fy) / d) * st;
        }
        const x = fx,
          y = fy;
        circT(e, x, y, 42, 0.45, D(e, 14), { col: '#201018', end: () => zone(e, { x, y, r: 38, t: 5, dps: D(e, 16), col: '#1a0a12' }) });
      });
    return 1.0;
  },
  // KARGA BÖLÜNMESİ: Itaçi kargalara dağılır; kargalar çevrende döner ve birer birer sana dalar.
  crowSplit(e, p, k, o) {
    const ph = o.ph || 0,
      n = 10 + ph * 4,
      q = P(),
      cx = q.x,
      cy = q.y;
    e.under = true;
    burst(e.x, e.y, '#201018', 30, 300, 0.7);
    say('Itaçi kargalara dağıldı! Kargalar dalacak!');
    for (let j = 0; j < n; j++) {
      const a0 = (j * TAU) / n,
        go = 1.0 + j * 0.13;
      state.projs.push({
        x: cx, y: cy, vx: 0, vy: 0, dmg: D(e, 12), type: 'magic', team: 'e', src: e, tags: ['Projectile'], life: go + 1.4, col: '#301018', size: 8, pierce: 0, hit: new Set(), shape: 'petal',
        upd(pr) {
          if (pr.age < go) {
            const a = a0 - pr.age * 2;
            pr.x = cx + Math.cos(a) * 280;
            pr.y = cy + Math.sin(a) * 280;
            pr.vx = pr.vy = 0;
          } else if (!pr.dive) {
            pr.dive = 1;
            const t = P(),
              d = Math.hypot(t.x - pr.x, t.y - pr.y) || 1;
            pr.vx = ((t.x - pr.x) / d) * 560;
            pr.vy = ((t.y - pr.y) / d) * 560;
          }
        },
      });
    }
    const end = 1.0 + n * 0.13 + 0.3;
    later(e, end, () => {
      e.under = false;
      const a = rnd(0, TAU);
      e.x = clampX(cx + Math.cos(a) * 260);
      e.y = clampY(cy + Math.sin(a) * 260);
      burst(e.x, e.y, '#c01030', 24, 260, 0.6);
      openUp(e, 1.2, 'AÇIK!');
    });
    return end + 0.1;
  },
  // SUSANOO: hayalet zırh (dokunulmaz) — dev kılıçla iki yanından yay şeklinde biçer; zırh düşünce açık.
  susanoo(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph,
      gap = 0.95 * k;
    e.guard = n * gap + 0.6;
    say('SUSANOO! Dev kılıcın biçtiği yaydan uzak dur!');
    for (let i = 0; i < n; i++)
      later(e, 0.3 + i * gap, () => {
        const a = ang(e, P()) + (i % 2 ? 0.6 : -0.6);
        setCaster(e);
        addTele({ kind: 'cone', x: e.x, y: e.y, r: 380, a, w: 0.95, t: 0.75 * k, team: 'e', follow: e, anchor: e,
          onEnd: () => {
            const q = P(),
              da = Math.abs(((Math.atan2(q.y - e.y, q.x - e.x) - a + Math.PI * 3) % TAU) - Math.PI);
            if (dist2(q, e) < 380 + q.r && da < 0.95) hurt(e, D(e, 34), 'phys');
            state.fx.push({ x: e.x + Math.cos(a) * 160, y: e.y + Math.sin(a) * 160, r: 160, t: 0.3, s: 'slash' });
            burst(e.x + Math.cos(a) * 200, e.y + Math.sin(a) * 200, '#c01030', 24, 300, 0.4);
            shake(0.3);
          } });
      });
    later(e, n * gap + 0.6, () => openUp(e, 1.8, 'SUSANOO DAĞILDI! AÇIK!'));
    return n * gap + 0.7;
  },

  // ——————————— KAKAŞİ ———————————
  // RAİKİRİ AVI: Kakaşi şimşek bıçağıyla her seferinde FARKLI yönden sana atılır (3+ kez).
  raikiri(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    say('Raikiri! Her atılış farklı yönden!');
    let t = 0;
    for (let i = 0; i < n; i++) {
      later(e, t, () => {
        const q = P(),
          a = rnd(0, TAU),
          sx = clampX(q.x + Math.cos(a) * 360),
          sy = clampY(q.y + Math.sin(a) * 360),
          ex = clampX(q.x - Math.cos(a) * 200),
          ey = clampY(q.y - Math.sin(a) * 200);
        burst(e.x, e.y, '#9bd8ff', 10, 200, 0.3);
        e.x = sx;
        e.y = sy;
        burst(sx, sy, '#9bd8ff', 16, 240, 0.4);
        lineT(e, sx, sy, ex, ey, 56, 0.55 * k, D(e, 30), { type: 'phys', col: '#9bd8ff', end: () => { e.x = ex; e.y = ey; state.fx.push({ x: ex, y: ey, r: 60, t: 0.2, s: 'slash' }); } });
      });
      t += 0.55 * k + 0.25;
    }
    later(e, t, () => openUp(e, 1.2, 'ÇAKRASI BİTTİ! AÇIK!'));
    return t + 0.1;
  },
  // KAMUİ: Kakaşi başka boyuta geçer (dokunulmaz); bulunduğun yerde bir girdap açılır ve içinden çıkar.
  kamui(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      pt = { x: q.x, y: q.y },
      tt = 1.8 - ph * 0.2;
    e.under = true;
    burst(e.x, e.y, '#9bb0c8', 20, 200, 0.6);
    say('Kamui! Girdabın içinden çıkacak!');
    each(e, tt, (s) => {
      const qq = P(),
        d = dist2(qq, pt) || 1;
      if (s < tt * 0.6) {
        pt.x += ((qq.x - pt.x) / d) * Math.min(d, 3);
        pt.y += ((qq.y - pt.y) / d) * Math.min(d, 3);
      }
      const a = s * 9;
      burst(pt.x + Math.cos(a) * 60, pt.y + Math.sin(a) * 60, '#9bb0c8', 1, 30, 0.4);
    });
    setCaster(e);
    addTele({ kind: 'circle', x: pt.x, y: pt.y, r: 110, t: tt, team: 'e', follow: e, anchor: pt,
      onEnd: () => {
        e.under = false;
        e.x = pt.x;
        e.y = pt.y;
        hitIn(e, pt.x, pt.y, 110, D(e, 34));
        burst(pt.x, pt.y, '#9bb0c8', 30, 300, 0.6);
        for (let j = 0; j < 8 + ph * 4; j++) shot(e, (j * TAU) / (8 + ph * 4), 260, D(e, 10), '#9bd8ff', { x: pt.x, y: pt.y, size: 6 });
        openUp(e, 1.0, 'AÇIK!');
      } });
    return tt + 0.2;
  },
  // SU EJDERHASI: kıvrılarak sana doğru gelen su ejderhası (mermi zinciri yılan gibi kıvrılır ve seni izler).
  waterDragon(e, p, k, o) {
    const ph = o.ph || 0,
      n = 16 + ph * 4;
    charge0(e, 0.7);
    say('Su ejderhası! Kıvrılarak geliyor!');
    for (let i = 0; i < n; i++)
      later(e, 0.7 + i * 0.05, () => {
        const a = ang(e, P());
        state.projs.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: D(e, 10), type: 'magic', team: 'e', src: e, tags: ['Projectile'], life: 3.2, col: i ? '#4aa8ff' : '#bfe8ff', size: i ? 8 : 13, pierce: 0, hit: new Set(),
          upd(pr, dt) {
            const t = P(),
              cur = Math.atan2(pr.vy, pr.vx),
              want = Math.atan2(t.y - pr.y, t.x - pr.x),
              da = ((want - cur + Math.PI * 3) % TAU) - Math.PI,
              tr = Math.max(-1.6 * dt, Math.min(1.6 * dt, da)) + Math.sin(pr.age * 6) * 2.2 * dt;
            pr.vx = Math.cos(cur + tr) * 340;
            pr.vy = Math.sin(cur + tr) * 340;
          },
        });
      });
    return 0.7 + n * 0.05 + 0.3;
  },

  // ——————————— PEYN ———————————
  // SHİNRA TENSEİ: her şeyi İTER — seni savurur, yakındaki mermileri geri yollar. Arkanda duvar varsa ezilirsin!
  shinraTensei(e, p, k, o) {
    const ph = o.ph || 0,
      R = 320 + ph * 40;
    setCaster(e);
    addTele({ kind: 'circle', x: e.x, y: e.y, r: R, t: 1.0 * k, team: 'e', follow: e, anchor: e,
      onEnd: () => {
        const q = P(),
          d = dist2(q, e) || 1;
        if (d < R) {
          hurt(e, D(e, 22));
          const f = 300 * (1 - d / R) + 120,
            nx = q.x + ((q.x - e.x) / d) * f,
            ny = q.y + ((q.y - e.y) / d) * f;
          if (nx < 0 || nx > W || ny < 0 || ny > H) hurt(e, D(e, 18), 'phys'); // duvara çarptı
          move(q, nx - q.x, ny - q.y);
        }
        // yakındaki mermilerini geri savurur (yenileri düşman mermisi olur)
        for (const pr of state.projs)
          if (pr.team === 'p' && pr.life > 0 && dist2(pr, e) < R) {
            pr.life = 0;
            shot(e, Math.atan2(pr.y - e.y, pr.x - e.x), 320, D(e, 8), '#ffd0a0', { x: pr.x, y: pr.y, size: 6 });
          }
        state.fx.push({ x: e.x, y: e.y, r: R, t: 0.35 });
        burst(e.x, e.y, '#ffd0a0', 50, 500, 0.6);
        shake(0.8);
      } });
    say('Shinra Tensei! İtileceksin — duvardan uzak dur!');
    return 1.0 * k + 0.3;
  },
  // CHİBAKU TENSEİ: gökte kara bir çekirdek; seni ve kayaları kendine çeker, kayalar her yönden ona uçar.
  chibakuTensei(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      c = { x: clampX((e.x + q.x) / 2 + rnd(-80, 80)), y: clampY((e.y + q.y) / 2 + rnd(-80, 80)) },
      dur = 3.6 + ph * 0.5;
    zone(e, { x: c.x, y: c.y, r: 30, t: dur + 0.5, col: '#1a1010' });
    say('Chibaku Tensei! Çekirdeğe çekiliyorsun, uçan kayalardan kaç!');
    each(e, dur, () => {
      const qq = P(),
        d = dist2(qq, c) || 1;
      if (!qq.dashV && d > 40) move(qq, ((c.x - qq.x) / d) * (85 + ph * 15) / 30, ((c.y - qq.y) / d) * (85 + ph * 15) / 30);
      if (Math.random() < 0.4) burst(c.x + rnd(-120, 120), c.y + rnd(-120, 120), '#8a6a4a', 1, 50, 0.5);
    });
    for (let s = 0.4; s < dur; s += 0.3)
      later(e, s, () => {
        const a = rnd(0, TAU),
          x = c.x + Math.cos(a) * 560,
          y = c.y + Math.sin(a) * 560;
        shot(e, a + Math.PI, 380, D(e, 14), '#8a6a4a', { x, y, size: 13, life: 560 / 380 });
      });
    later(e, dur, () => circT(e, c.x, c.y, 160, 0.6, D(e, 40), { col: '#ff9a3a', nb: 40 }));
    return 1.0;
  },
  // ASURA FÜZELERİ: Asura Yolu bedeni füze yağdırır; füzeler yavaşça dönerek seni izler.
  asuraMissiles(e, p, k, o) {
    const ph = o.ph || 0,
      n = 5 + ph * 2;
    charge0(e, 0.6);
    say('Asura füzeleri! Keskin dönüşlerle atlat!');
    for (let i = 0; i < n; i++)
      later(e, 0.6 + i * 0.15, () => {
        const a = ang(e, P()) + (i - (n - 1) / 2) * 0.35 + Math.PI;
        state.projs.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, dmg: D(e, 18), type: 'phys', team: 'e', src: e, tags: ['Projectile'], life: 4.5, col: '#ff9a3a', size: 8, pierce: 0, hit: new Set(),
          upd(pr, dt) {
            const t = P(),
              cur = Math.atan2(pr.vy, pr.vx),
              want = Math.atan2(t.y - pr.y, t.x - pr.x),
              da = ((want - cur + Math.PI * 3) % TAU) - Math.PI,
              sp = Math.min(520, Math.hypot(pr.vx, pr.vy) + 220 * dt),
              tr = Math.max(-2.2 * dt, Math.min(2.2 * dt, da));
            pr.vx = Math.cos(cur + tr) * sp;
            pr.vy = Math.sin(cur + tr) * sp;
            if (Math.random() < 0.5) burst(pr.x, pr.y, '#a0a0a0', 1, 20, 0.4);
          },
        });
      });
    return 0.6 + n * 0.15 + 0.3;
  },

  // ——————————— KENPAÇİ ———————————
  // KENPAÇİ KESİĞİ: engellenemez, arenayı ikiye bölen dev kesik (çok geniş); ardında yarık kalır.
  bigCut(e, p, k, o) {
    const ph = o.ph || 0,
      a = ang(e, P()),
      x1 = e.x - Math.cos(a) * 200,
      y1 = e.y - Math.sin(a) * 200,
      x2 = e.x + Math.cos(a) * 1100,
      y2 = e.y + Math.sin(a) * 1100;
    charge0(e, 1.0 * k);
    say('Kenpaçi kılıcını kaldırdı! Kesik hattından çekil!');
    lineT(e, x1, y1, x2, y2, 150 + ph * 20, 1.0 * k, D(e, 55), {
      type: 'phys', col: '#e04a3a',
      end: () => {
        shake(1);
        for (let d = 0.05; d <= 1; d += 0.06) zone(e, { x: x1 + (x2 - x1) * d, y: y1 + (y2 - y1) * d, r: 30, t: 4, dps: D(e, 12), col: '#e04a3a' });
      },
    });
    later(e, 1.0 * k + 0.1, () => openUp(e, 1.4, 'KILICI SAPLANDI! AÇIK!'));
    return 1.0 * k + 0.2;
  },
  // ÇILGIN HÜCUM: Kenpaçi kana susar, durmadan peşine düşer; yakınındaki herkes yaralanır. Kaç!
  berserk(e, p, k, o) {
    const ph = o.ph || 0,
      dur = 3 + ph * 0.6;
    charge0(e, 0.5);
    say('Kenpaçi kana susadı! Peşinde — yakalanma!');
    each(e, dur, () => {
      const q = P(),
        d = dist2(q, e) || 1,
        sp = (215 + ph * 25) / 30;
      e.x = clampX(e.x + ((q.x - e.x) / d) * Math.min(d, sp));
      e.y = clampY(e.y + ((q.y - e.y) / d) * Math.min(d, sp));
      if (Math.random() < 0.5) burst(e.x + rnd(-30, 30), e.y + rnd(-30, 30), '#ffe066', 1, 100, 0.4);
    }, 0.5);
    for (let s = 0.5; s < 0.5 + dur; s += 0.3) later(e, s, () => hitIn(e, e.x, e.y, 80, D(e, 12)));
    later(e, 0.5 + dur, () => openUp(e, 1.6, 'SOLUKLANIYOR! AÇIK!'));
    return 0.5 + dur + 0.1;
  },
  // RUHANİ BASKI: sarı ruhani baskı sütunu; üç şok dalgası yayılır (atılarak içinden geç).
  reiatsuWaves(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    charge0(e, 0.9);
    say('Ruhani baskı! Dalgaların içinden atıl!');
    for (let i = 0; i < n; i++)
      later(e, 0.9 + i * 0.7, () => {
        state.arena.waves.push({ x: e.x, y: e.y, r: 20, speed: 300 + i * 20, w: 30, dmg: 22, col: '#ffe066', hit: false, src: e });
        burst(e.x, e.y, '#ffe066', 30, 300, 0.5);
        shake(0.3);
      });
    return 0.9 + n * 0.7;
  },

  // ——————————— BYAKURO ———————————
  // SENBONZAKURA KAGEYOSHİ: binlerce yaprak bıçak çevresinde döner, dışa açılıp içe kapanır.
  kageyoshi(e, p, k, o) {
    const ph = o.ph || 0,
      arms = 4 + ph,
      per = 8,
      dur = 4,
      cx = e.x,
      cy = e.y;
    charge0(e, 0.6);
    say('Senbonzakura Kageyoshi! Yaprak kollarının arasında kal!');
    later(e, 0.6, () => {
      for (let a = 0; a < arms; a++)
        for (let j = 0; j < per; j++) {
          const a0 = (a * TAU) / arms + j * 0.06,
            r0 = 60 + j * 34;
          state.projs.push({
            x: cx, y: cy, vx: 0, vy: 0, dmg: D(e, 10), type: 'phys', team: 'e', src: e, tags: ['Projectile'], life: dur, col: '#ffb0d0', size: 6, pierce: 99, hit: new Set(), shape: 'petal',
            upd(pr) {
              const R = r0 * (1 + Math.sin((pr.age / dur) * Math.PI) * 1.2),
                an = a0 + pr.age * (1.1 + ph * 0.15);
              pr.x = cx + Math.cos(an) * R;
              pr.y = cy + Math.sin(an) * R;
              pr.vx = pr.vy = 0;
            },
          });
        }
    });
    return 1.4;
  },
  // SENKEİ: kılıç halkası seni hapseder (çemberin kenarı keser); içeride yaprak yağar. Çıkmak yok, hayatta kal!
  senkei(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      cx = q.x,
      cy = q.y,
      R = 280,
      dur = 5 + ph;
    say('SENKEİ! Kılıç halkasından çıkamazsın — içeride yağmura dikkat!');
    for (let j = 0; j < 28; j++) {
      const a = (j * TAU) / 28;
      zone(e, { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, r: 26, t: dur, dps: D(e, 30), col: '#ffb0d0' });
    }
    each(e, dur, () => {
      const qq = P(),
        d = Math.hypot(qq.x - cx, qq.y - cy) || 1;
      if (d > R - 30) move(qq, ((cx - qq.x) / d) * 6, ((cy - qq.y) / d) * 6);
    });
    for (let s = 0.6; s < dur; s += 0.45 - ph * 0.06) later(e, s, () => circT(e, cx + rnd(-R, R) * 0.7, cy + rnd(-R, R) * 0.7, 55, 0.7, D(e, 18), { col: '#ffb0d0', nb: 6 }));
    return 1.2;
  },
  // GŌKEİ: yapraklar seni dört yandan saran bir küre olur ve aynı anda üzerine kapanır (sadece atılış kurtarır).
  gokei(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      cx = q.x,
      cy = q.y,
      R = 170,
      n = 36,
      tt = 1.3 * k;
    say('Gōkei! Yaprak küresi kapanıyor — tam kapanırken ATIL!');
    for (let j = 0; j < n; j++) {
      const a = (j * TAU) / n;
      state.projs.push({
        x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, vx: 0, vy: 0, dmg: D(e, 8), type: 'phys', team: 'e', src: e, tags: ['Projectile'], life: tt + 0.6, col: '#ffb0d0', size: 6, pierce: 99, hit: new Set(), shape: 'petal',
        upd(pr) {
          const rr = pr.age < tt ? R : Math.max(0, R * (1 - (pr.age - tt) / 0.5)),
            an = a + pr.age * 2;
          pr.x = cx + Math.cos(an) * rr;
          pr.y = cy + Math.sin(an) * rr;
          pr.vx = pr.vy = 0;
        },
      });
    }
    setCaster(e);
    addTele({ kind: 'circle', x: cx, y: cy, r: R, t: tt + 0.45, team: 'e', follow: e,
      onEnd: () => {
        const qq = P();
        if (Math.hypot(qq.x - cx, qq.y - cy) < R && !qq.dashV) hurt(e, D(e, 40), 'phys');
        burst(cx, cy, '#ffb0d0', 50, 260, 0.6);
      } });
    return tt + 0.6;
  },

  // ——————————— ULKİORA ———————————
  // LANZA DEL RELÁMPAGO: yeşil mızrak fırlatır; düştüğü yerde gecikmeli DEV patlama.
  lanza(e, p, k, o) {
    const ph = o.ph || 0,
      q = predict(P(), 0.4),
      R = 200 + ph * 25;
    charge0(e, 0.7);
    say('Lanza del Relámpago! Mızrağın düştüğü yerden çok uzaklaş!');
    later(e, 0.7, () => {
      state.lines.push({ x1: e.x, y1: e.y, x2: q.x, y2: q.y, t: 0.4, max: 0.4, col: '#37f08a', w: 6 });
      zone(e, { x: q.x, y: q.y, r: 18, t: 1.6, col: '#37f08a' });
      circT(e, q.x, q.y, R, 1.5 * k, D(e, 55), { col: '#37f08a', nb: 60, end: () => { shake(1); smash(q.x, q.y, R); } });
    });
    return 1.2;
  },
  // CERO OSCURAS: kara-yeşil ışın SANA DÖNEREK takip eder (yavaş döner); dönüşünü geç.
  ceroTrack(e, p, k, o) {
    const ph = o.ph || 0,
      L = 950,
      w = 70,
      dur = 2.4 + ph * 0.4;
    let a = ang(e, P()) + (Math.random() < 0.5 ? 0.8 : -0.8);
    setCaster(e);
    addTele({ kind: 'line', x1: e.x, y1: e.y, x2: e.x + Math.cos(a) * L, y2: e.y + Math.sin(a) * L, w, t: 0.9 * k, team: 'e', follow: e, anchor: e });
    say('Cero Oscuras seni takip ediyor! Işının dönüşünü geç!');
    let cd = 0;
    each(e, dur, () => {
      const want = ang(e, P()),
        da = ((want - a + Math.PI * 3) % TAU) - Math.PI;
      a += Math.max(-(0.75 + ph * 0.15) / 30, Math.min((0.75 + ph * 0.15) / 30, da));
      const x2 = e.x + Math.cos(a) * L,
        y2 = e.y + Math.sin(a) * L;
      state.lines.push({ x1: e.x, y1: e.y, x2, y2, t: 0.05, max: 0.05, col: '#1a3a2a', w: w * 0.8 });
      state.lines.push({ x1: e.x, y1: e.y, x2, y2, t: 0.05, max: 0.05, col: '#37f08a', w: w * 0.3 });
      cd -= 1 / 30;
      if (cd <= 0 && onLine(P(), e.x, e.y, x2, y2, w)) {
        cd = 0.35;
        hurt(e, D(e, 14));
      }
    }, 0.9 * k);
    return 0.9 * k + dur;
  },
  // KARA KANATLAR: kanatlarını açar; iki yanını büyük yaylarla süpürür — önü ve arkası açık kalır.
  wings(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    say('Kara kanatlar! Önünde ya da arkasında dur!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.85 * k, () => {
        const a = ang(e, P());
        for (const s of [1, -1]) {
          const d = a + s * Math.PI / 2;
          setCaster(e);
          addTele({ kind: 'cone', x: e.x, y: e.y, r: 330, a: d, w: 0.95, t: 0.7 * k, team: 'e', follow: e, anchor: e,
            onEnd: () => {
              const q = P(),
                da = Math.abs(((Math.atan2(q.y - e.y, q.x - e.x) - d + Math.PI * 3) % TAU) - Math.PI);
              if (dist2(q, e) < 330 + q.r && da < 0.95) hurt(e, D(e, 26), 'phys');
              burst(e.x + Math.cos(d) * 180, e.y + Math.sin(d) * 180, '#1a3a2a', 20, 260, 0.4);
            } });
        }
      });
    return n * 0.85 * k + 0.3;
  },

  // ——————————— GRİMJO ———————————
  // DESGARRÓN: beş dev pençe izi senin üzerinden paralel olarak geçer; izlerin ARASINDA kal.
  desgarron(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    say('Desgarrón! Pençe izlerinin arasına gir!');
    for (let c = 0; c < n; c++)
      later(e, c * 0.8 * k, () => {
        const q = P(),
          a = ang(e, q) + rnd(-0.4, 0.4),
          ca = Math.cos(a),
          sa = Math.sin(a),
          off = rnd(-40, 40);
        for (let j = -2; j <= 2; j++) {
          const ox = -sa * (j * 95 + off),
            oy = ca * (j * 95 + off);
          lineT(e, q.x - ca * 420 + ox, q.y - sa * 420 + oy, q.x + ca * 420 + ox, q.y + sa * 420 + oy, 46, 0.7 * k, D(e, 24), { type: 'phys', col: '#4ac8ff' });
        }
      });
    return n * 0.8 * k + 0.4;
  },
  // GRAN REY CERO: uzun dolum, dev mavi ışın; ardından parça parça dağılan küreler.
  granRey(e, p, k, o) {
    const ph = o.ph || 0,
      a = ang(e, P()),
      L = 1100,
      tt = 1.5 * k;
    charge0(e, tt);
    say('GRAN REY CERO! Işın hattından çekil!');
    lineT(e, e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L, 140, tt, D(e, 50), {
      col: '#4ac8ff',
      end: () => {
        shake(0.8);
        for (let d = 200; d < L; d += 200) for (const s of [1, -1]) shot(e, a + s * (Math.PI / 2 + rnd(-0.4, 0.4)), 200 + ph * 30, D(e, 10), '#4ac8ff', { x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, size: 7 });
      },
    });
    later(e, tt + 0.2, () => openUp(e, 1.4, 'CERO SONRASI! AÇIK!'));
    return tt + 0.3;
  },
  // PANTER HÜCUMU: üç sıçrayış; her inişte önüne pençe konisi savurur.
  pounce(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    say('Panter hücumu!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.75 * k, () => {
        const q = P(),
          a = ang(e, q),
          x2 = clampX(q.x - Math.cos(a) * 90),
          y2 = clampY(q.y - Math.sin(a) * 90);
        lineT(e, e.x, e.y, x2, y2, 50, 0.4 * k, D(e, 18), {
          type: 'phys', col: '#4ac8ff',
          end: () => {
            e.x = x2;
            e.y = y2;
            setCaster(e);
            addTele({ kind: 'cone', x: x2, y: y2, r: 170, a, w: 0.7, t: 0.3, team: 'e', follow: e,
              onEnd: () => {
                const qq = P(),
                  da = Math.abs(((Math.atan2(qq.y - y2, qq.x - x2) - a + Math.PI * 3) % TAU) - Math.PI);
                if (Math.hypot(qq.x - x2, qq.y - y2) < 170 + qq.r && da < 0.7) hurt(e, D(e, 22), 'phys');
                state.fx.push({ x: x2 + Math.cos(a) * 80, y: y2 + Math.sin(a) * 80, r: 80, t: 0.2, s: 'slash' });
              } });
          },
        });
      });
    later(e, n * 0.75 * k + 0.2, () => openUp(e, 1.2, 'AÇIK!'));
    return n * 0.75 * k + 0.3;
  },

  // ——————————— AYZEN ———————————
  // KUROHİTSUGİ: etrafında kara bir tabut kurulur (kare); içinde kalan delinir. Kareden çık!
  kurohitsugi(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      S = 150,
      cx = q.x,
      cy = q.y,
      tt = 1.5 * k;
    say('Kurohitsugi! Kara tabuttan dışarı çık!');
    setCaster(e);
    addTele({ kind: 'circle', x: cx, y: cy, r: S * 1.05, t: tt, team: 'e', follow: e,
      onEnd: () => {
        const qq = P();
        if (Math.abs(qq.x - cx) < S && Math.abs(qq.y - cy) < S) hurt(e, D(e, 50));
        for (let j = 0; j < 14; j++) burst(cx + rnd(-S, S), cy + rnd(-S, S), '#2a0a3a', 3, 200, 0.4);
        shake(0.6);
      } });
    each(e, tt + 0.2, (s) => {
      const f = Math.min(1, s / tt),
        c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = c[i],
          [bx, by] = c[(i + 1) % 4];
        state.lines.push({ x1: cx + ax * S, y1: cy + ay * S, x2: cx + (ax + (bx - ax) * f) * S, y2: cy + (ay + (by - ay) * f) * S, t: 0.04, max: 0.04, col: '#2a0a3a', w: 10 });
      }
    });
    if (ph >= 1) later(e, tt + 0.3, () => MOVES.slashX(e, P(), k, { n: 1, ph }));
    return tt + 0.4;
  },
  // RAİKŌHŌ: yavaş süzülen dev şimşek küresi; yakınından geçince patlar. Uzaktan dolaş!
  raikoho(e, p, k, o) {
    const ph = o.ph || 0,
      n = 1 + (ph >= 1 ? 1 : 0);
    charge0(e, 0.8);
    say('Hadō #63 Raikōhō! Şimşek küresinden uzak dur!');
    for (let i = 0; i < n; i++)
      later(e, 0.8 + i * 0.6, () => {
        const b = { x: e.x, y: e.y };
        let boom = false;
        const z = zone(e, { x: b.x, y: b.y, r: 34, t: 6, col: '#ffe066' });
        each(e, 6, () => {
          if (boom) return;
          const q = P(),
            d = dist2(q, b) || 1;
          b.x += ((q.x - b.x) / d) * (95 + ph * 15) / 30;
          b.y += ((q.y - b.y) / d) * (95 + ph * 15) / 30;
          z.x = b.x;
          z.y = b.y;
          if (Math.random() < 0.5) burst(b.x, b.y, '#fff6b0', 1, 90, 0.3);
          if (d < 120) {
            boom = true;
            z.t = 0;
            circT(e, b.x, b.y, 150, 0.45, D(e, 40), { col: '#ffe066', nb: 30 });
          }
        });
      });
    return 1.4;
  },
  // KYŌKA SUİGETSU: yanılsama — Ayzen seninle YER DEĞİŞTİRİR ve az önce durduğun yeri keser.
  kyokaSwap(e, p, k, o) {
    const ph = o.ph || 0,
      tt = 1.2 * k;
    charge0(e, tt);
    say('Kyōka Suigetsu! Yerlerimiz değişecek — hemen kaç!');
    each(e, tt, () => Math.random() < 0.5 && burst(e.x + rnd(-40, 40), e.y + rnd(-40, 40), '#c08aff', 1, 60, 0.4));
    later(e, tt, () => {
      const q = P(),
        qx = q.x,
        qy = q.y;
      state.lines.push({ x1: e.x, y1: e.y, x2: qx, y2: qy, t: 0.3, max: 0.3, col: '#c08aff', w: 4 });
      q.x = e.x;
      q.y = e.y;
      e.x = qx;
      e.y = qy;
      burst(qx, qy, '#c08aff', 30, 300, 0.6);
      circT(e, q.x, q.y, 120 + ph * 20, 0.6, D(e, 34), { col: '#c08aff', s: 'slash' });
    });
    return tt + 0.8;
  },

  // ——————————— FRİZO ———————————
  // ÖLÜM IŞINI: parmağından ince, çok hızlı ışınlar; her biri ayrı nişan. Durmadan hareket et.
  deathBeam(e, p, k, o) {
    const ph = o.ph || 0,
      n = 5 + ph * 2;
    say('Ölüm ışınları! Durma!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.28, () => {
        const q = predict(P(), i % 2 ? 0.35 : 0),
          a = Math.atan2(q.y - e.y, q.x - e.x);
        lineT(e, e.x, e.y, e.x + Math.cos(a) * 1000, e.y + Math.sin(a) * 1000, 22, 0.42, D(e, 18), { col: '#d070ff' });
      });
    return n * 0.28 + 0.5;
  },
  // SÜPERNOVA: başının üstünde büyüyen dev küre; yavaşça sana iner, çok geniş patlar. Ekranın öbür ucuna kaç!
  supernova(e, p, k, o) {
    const ph = o.ph || 0,
      b = { x: e.x, y: e.y - 60 },
      R = 300 + ph * 30,
      tt = 3.2 * k;
    charge0(e, 1.0);
    say('SÜPERNOVA! Çok çok uzaklaş!');
    const z = zone(e, { x: b.x, y: b.y, r: 20, t: tt + 0.1, col: '#ffb030' });
    each(e, tt, (s) => {
      const q = P(),
        d = dist2(q, b) || 1;
      z.r = 20 + (s / tt) * 70;
      b.x += ((q.x - b.x) / d) * Math.min(d, 45 / 30);
      b.y += ((q.y - b.y) / d) * Math.min(d, 45 / 30);
      z.x = b.x;
      z.y = b.y;
    });
    setCaster(e);
    addTele({ kind: 'circle', x: b.x, y: b.y, r: R, t: tt, team: 'e', follow: e, anchor: b,
      onEnd: () => {
        hitIn(e, b.x, b.y, R, D(e, 60));
        state.fx.push({ x: b.x, y: b.y, r: R, t: 0.4 });
        burst(b.x, b.y, '#ffb030', 80, 600, 1);
        shake(1.2);
        zone(e, { x: b.x, y: b.y, r: R * 0.4, t: 4, dps: D(e, 14), col: '#ff5a1a' });
      } });
    return 1.2;
  },
  // ÖLÜM DİSKLERİ (Kienzan): kesici diskler seni yavaşça takip eder; birbirine çarptırmaya çalış, sürekli dolaş.
  deathDiscs(e, p, k, o) {
    const ph = o.ph || 0,
      n = 2 + ph;
    charge0(e, 0.6);
    say('Ölüm diskleri peşinde!');
    for (let i = 0; i < n; i++)
      later(e, 0.6 + i * 0.3, () => {
        const a = ang(e, P()) + (i - (n - 1) / 2) * 0.8;
        state.projs.push({
          x: e.x, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, dmg: D(e, 22), type: 'phys', team: 'e', src: e, tags: ['Projectile'], life: 5, col: '#ffd84f', size: 14, pierce: 99, hit: new Set(),
          upd(pr, dt) {
            const t = P(),
              cur = Math.atan2(pr.vy, pr.vx),
              want = Math.atan2(t.y - pr.y, t.x - pr.x),
              da = ((want - cur + Math.PI * 3) % TAU) - Math.PI,
              tr = Math.max(-1.3 * dt, Math.min(1.3 * dt, da));
            pr.vx = Math.cos(cur + tr) * 260;
            pr.vy = Math.sin(cur + tr) * 260;
            if (pr.hit.size && !pr.hc) pr.hc = pr.age;
            if (pr.hc && pr.age - pr.hc > 0.8) {
              pr.hit.clear();
              pr.hc = 0;
            }
          },
        });
      });
    return 1.2;
  },

  // ——————————— SUKUNO ———————————
  // PARÇALA (Dismantle): görünmez kesikler arenayı ızgara gibi böler — sadece kare boşluklar güvenli.
  dismantle(e, p, k, o) {
    const ph = o.ph || 0,
      q = P(),
      S = 130,
      ox = rnd(-S / 2, S / 2),
      oy = rnd(-S / 2, S / 2);
    say('Parçala! Izgaranın boşluklarına gir!');
    for (let i = -3; i <= 3; i++) {
      lineT(e, q.x + i * S + ox, q.y - 450, q.x + i * S + ox, q.y + 450, 36, 0.9 * k, D(e, 24), { type: 'phys', col: '#ff3a5a' });
      lineT(e, q.x - 450, q.y + i * S + oy, q.x + 450, q.y + i * S + oy, 36, 0.9 * k, D(e, 24), { type: 'phys', col: '#ff3a5a' });
    }
    if (ph >= 1) later(e, 1.1 * k, () => SIG.dismantle(e, P(), k, { ph: 0 }));
    return 1.1 * k + (ph >= 1 ? 1.1 * k : 0);
  },
  // AYIR (Cleave): tam bulunduğun noktaya peş peşe üç ayırma — her an hareket hâlinde ol.
  cleave(e, p, k, o) {
    const ph = o.ph || 0,
      n = 3 + ph;
    say('Ayır! Hedef SENSİN — durma!');
    for (let i = 0; i < n; i++)
      later(e, i * 0.42, () => {
        const q = P();
        circT(e, q.x, q.y, 70, 0.55, D(e, 26), { col: '#ff3a5a', s: 'slash' });
      });
    return n * 0.42 + 0.6;
  },
  // FUGA: ateş yayı gerilir; ok çok uzağa gider, çarptığı hatta alev koridoru kalır.
  fuga(e, p, k, o) {
    const ph = o.ph || 0,
      a = ang(e, P()),
      L = 1100,
      tt = 1.3 * k;
    charge0(e, tt);
    say('FUGA! Ateş okunun hattından çekil!');
    lineT(e, e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L, 60, tt, D(e, 50), {
      col: '#ff7a2a',
      end: () => {
        shake(0.9);
        for (let d = 0.05; d <= 1; d += 0.05) {
          const x = e.x + Math.cos(a) * L * d,
            y = e.y + Math.sin(a) * L * d;
          zone(e, { x: x + Math.cos(a + Math.PI / 2) * rnd(-40, 40), y: y + Math.sin(a + Math.PI / 2) * rnd(-40, 40), r: 46, t: 4 + ph, dps: D(e, 14), col: '#ff7a2a' });
        }
      },
    });
    later(e, tt + 0.2, () => openUp(e, 1.4, 'YAY BOŞALDI! AÇIK!'));
    return tt + 0.3;
  },
};
// patterns.js'deki hamle tablosuna eklenir (bu dosya combat/update.js'ten yüklenir)
Object.assign(MOVES, SIG);
